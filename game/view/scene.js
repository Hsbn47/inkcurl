// Puts one frame together: ice, trails, stones, brooms, labels, and the strip along the bottom.
import { HALF_WIDTH, HOUSE_RADIUS, RELEASE, RINGS, STONE_RADIUS } from '../physics/sheet-measures.js';
import { paintArena } from '../solid/arena-model.js';
import { paintSolids } from '../solid/solids-layer.js';
import { stoneSolid } from '../solid/stone-model.js';
import { PODIUM, paperSolids, winnersSolids } from '../solid/victory-model.js';
import { paintIce, paintLight, paintMovingIce, paintName } from './ice.js';
import { INK, disc, paintTag } from './ink.js';
import { paintCount, paintHalo } from './stones.js';
import { paintStrip, setOff } from './sheet-map.js';
import { boxesOf, chipSolids, liftOf, pairSolids, paintMelt, paintMist, workingPair } from './sweepers.js';
import { paintArrow, paintBurst, paintContact, paintParting, paintPath, paintScrub, paintStruck, paintTwin, paintTwinEnd, trailOf } from './swept-paths.js';

function paintLiveThrow(ctx, game) {
  const { thrown } = game, path = game.track.get(thrown.stone.id) ?? [];
  if (path.length < 2) return;
  const run = [...path, { ...thrown.stone, sweep: path.at(-1).sweep }];
  paintScrub(ctx, run); paintPath(ctx, run);
}

/** The skip's mark: where the line will run through. It promises nothing about where the stone stops. */
function paintSkipMark(ctx, { x, y }) {
  for (const [color, width] of [[INK.line, 0.1], [INK.sun, 0.055]]) {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.beginPath();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(x + dx * 0.13, y + dy * 0.13); ctx.lineTo(x + dx * 0.36, y + dy * 0.36); }
    ctx.stroke();
  }
}

function paintRing(ctx, { x, y, r }) {
  disc(ctx, x, y, r + STONE_RADIUS * 0.4, 'rgb(255 198 66 / 0.14)', INK.line, 0.085);
  ctx.setLineDash([0.16, 0.1]); disc(ctx, x, y, r + STONE_RADIUS * 0.4, null, INK.sun, 0.055); ctx.setLineDash([]);
}

function paintMark(ctx, { x, y }) { disc(ctx, x, y, STONE_RADIUS + 0.09, null, INK.line, 0.08); disc(ctx, x, y, STONE_RADIUS + 0.09, null, INK.sun, 0.05); }

/** A draw in review: the real path, and the twin that nobody swept. */
function paintDrawReview(ctx, { thrown, twin, parting, track }) {
  const path = track.get(thrown.stone.id);
  paintScrub(ctx, path);
  paintTwin(ctx, twin, parting);
  paintPath(ctx, path);
  if (parting) paintParting(ctx, parting);
}

/** A collision in review: in, bump, and both ways out. No twin here: it would only add a third line. */
function paintKnockReview(ctx, { thrown, track }) {
  const [first] = thrown.knocks, path = track.get(thrown.stone.id) ?? [];
  const before = path.filter((point) => point.time <= first.time);
  if (before.length > 1) { paintScrub(ctx, before); paintPath(ctx, before); }
  for (const [id, points] of track) {
    const stone = [...thrown.stones, ...thrown.exits].find((each) => each.id === id);
    const after = points.filter((point) => point.time >= first.time);
    if (stone && after.length > 1) paintStruck(ctx, after, stone.team);
  }
  paintBurst(ctx, first, 0, 0.9);
  for (const gone of struckOut(thrown)) paintArrow(ctx, gone, INK.team[gone.team]);
}

const struckOut = ({ exits, stone }) => exits.filter(({ id }) => id !== stone.id);

/** Points around each stone as it shows in the window, handle included. */
const rimsOf = (camera, stones) => stones.flatMap(({ x, y }) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1.7], [0.7, -1], [-0.7, -1]].map(([dx, dy]) => camera.toScreen({ x: x + dx * STONE_RADIUS, y: y + dy * STONE_RADIUS })));

/** Name the dashed line. What the stone itself did already stands at the top of the screen. */
function labelTwin(ctx, camera, { thrown, twin, track }, words) {
  const stones = rimsOf(camera, thrown.stones);
  const [fence, dashes] = [track.get(thrown.stone.id) ?? [], twin.path].map((path) => path.map((point) => camera.toScreen(point)));
  const common = { stones, lines: [...fence, ...dashes], width: camera.width, size: Math.round(camera.frame * 0.042) };
  const first = paintTag(ctx, 'NO SWEEP', { ...common, near: dashes.at(-1), words, fence, fill: INK.twin, color: INK.white });
  paintTag(ctx, 'SWEPT', { ...common, near: camera.toScreen(thrown.stone), words: [...words, first], fill: INK.sun, color: INK.line });
}

/** Say what became of each stone knocked out. */
function labelGone(ctx, camera, { thrown, track }, words) {
  const points = (list) => list.map((point) => camera.toScreen(point));
  for (const gone of struckOut(thrown)) {
    const { id, x, y, vx, vy, team } = gone, speed = Math.hypot(vx, vy) || 1;
    const near = camera.toScreen({ x, y });
    paintTag(ctx, 'OUT', { near, stones: [...rimsOf(camera, [gone, ...thrown.stones]), ...points([0.3, 0.6].map((far) => ({ x: x + far * vx / speed, y: y + far * vy / speed })))], lines: points(track.get(id)), words, width: camera.width, size: Math.round(camera.frame * 0.046), fill: INK.team[team], color: INK.white });
  }
}

let seenLast = '', baked = '', backdrop = null;
/** The rink with nobody in it. While the camera rests one finished picture of it serves every frame. */
function paintRink(ctx, camera, from, to, match) {
  const { width, height, now } = camera, dense = ctx.getTransform().a, name = [width, height, dense, now.at[0] - now.x * now.scale, now.at[1] - now.y * now.scale, now.scale * 20].map((part) => part.toFixed(2)).join() + (match ? [match.end, match.over, ...match.score] : '');
  const rink = (pen, ice) => {
    pen.save(); camera.enter(pen); ice(pen, from, to); paintArena(pen, from, to, camera.toIce(0, 0).y, match);
    // The stands step back into the dark, so the ice carries the picture.
    const dusk = pen.createLinearGradient(0, -HALF_WIDTH - 2.6, 0, -HALF_WIDTH - 0.4); dusk.addColorStop(0, 'rgb(12 28 62 / 0.5)'); dusk.addColorStop(1, 'rgb(12 28 62 / 0)');
    pen.fillStyle = dusk; pen.fillRect(from, -HALF_WIDTH - 9, to - from, 9); pen.restore();
    paintLight(pen, width, height);
  };
  if (name !== seenLast) { seenLast = name; rink(ctx, paintMovingIce); return; }
  if (name !== baked) {
    backdrop ??= document.createElement('canvas'); backdrop.width = width * dense; backdrop.height = height * dense; baked = name;
    const pen = backdrop.getContext('2d'); pen.scale(dense, dense); rink(pen, paintIce);
  }
  ctx.drawImage(backdrop, 0, 0, backdrop.width / dense, backdrop.height / dense);
}

/** The pair where the brooms last worked: on the side that leaves the unswept path free, on the other side if it does not fit there, or not at all. */
function standing(camera, last) {
  const fits = (lift) => lift && boxesOf(lift).every(({ top, bottom }) => camera.toScreen({ x: 0, y: top }).y > Math.min(60, camera.height * 0.08) && camera.toScreen({ x: 0, y: bottom }).y < camera.height * 0.93) && lift.poses.every(({ hip }) => camera.toScreen(hip).x > 0);
  if (!last.thrown.knocks.length) return [liftOf(last), liftOf(last, true)].find(fits) ?? null;
  // After a takeout every stone tells part of the story, so the pair is shown at the latest spot it swept where it covers none of them, nor the heart of the house.
  const clear = ({ left, right, top, bottom }) => right < -RINGS[2] && last.thrown.stones.every(({ x, y }) => x < left - STONE_RADIUS || x > right + STONE_RADIUS || y < top - STONE_RADIUS || y - STONE_RADIUS * 2 > bottom);
  for (let back = 0.4; back < 7; back += 0.2) { const lift = liftOf(last, false, back); if (fits(lift) && boxesOf(lift).every(clear)) return lift; }
  return null;
}

const wins = new WeakMap();
/** Seconds since this result first showed. A still picture for anyone who asked for less motion. */
function sinceWin({ result, clock }) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 6;
  if (!wins.has(result)) wins.set(result, clock);
  return clock - wins.get(result);
}

/** The hall goes dim, and two beams find the winners. The house keeps its light, so the count can still be read. */
function paintFinale(ctx, camera) {
  const { width, height } = camera;
  const { x, y } = camera.toScreen({ x: PODIUM.x * 0.55, y: 0.3 }), scale = camera.now.scale, dusk = ctx.createRadialGradient(0, 0, 0.45, 0, 0, 1.25);
  for (const [at, color] of [[0, 'rgb(12 30 72 / 0)'], [0.45, 'rgb(12 30 72 / 0.22)'], [1, 'rgb(10 24 60 / 0.72)']]) dusk.addColorStop(at, color);
  ctx.save(); ctx.translate(x, y); ctx.scale(5.2 * scale, 3 * scale); ctx.fillStyle = dusk; ctx.fillRect(-x / scale, -y / scale, width * 2 / scale, height * 2 / scale); ctx.restore();
  const foot = camera.toScreen(PODIUM);
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (const [lamp, aim, wide] of [[-1.6, -0.35, 1.5], [1.4, 0.4, 1.7]]) {
    const from = foot.x + lamp * scale, to = foot.x + aim * scale, beam = ctx.createLinearGradient(0, 0, 0, foot.y);
    beam.addColorStop(0, 'rgb(255 226 140 / 0.75)'); beam.addColorStop(0.75, 'rgb(255 226 140 / 0.26)'); beam.addColorStop(1, 'rgb(255 226 140 / 0)');
    ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(from - 0.12 * scale, 0); ctx.lineTo(from + 0.12 * scale, 0); ctx.lineTo(to + wide * scale, foot.y); ctx.lineTo(to - wide * scale, foot.y); ctx.fill();
  }
  ctx.restore();
}

/** `words` holds the boxes of the lettering over the ice, so no label lands under it. */
export function paintScene(ctx, game, camera, clock, words = []) {
  const { width, height } = camera, reviewing = game.reviewing && game.last;
  const from = camera.now.x - camera.now.at[0] / camera.now.scale, to = from + width / camera.now.scale;
  paintRink(ctx, camera, from, to, game.match);
  const won = game.phase === 'over' && !reviewing;
  const knocked = reviewing && game.last.thrown.knocks.length > 0, parted = reviewing && !knocked && (game.last.twin.contact || (game.last.parting && game.last.lifted >= 0));
  const brushed = game.phase === 'slide' && game.thrown.stone.moving && !game.thrown.knocks.length, work = brushed ? game.sweep ?? 0 : 0;
  const lift = reviewing && (!knocked || game.drill) ? standing(camera, game.last) : null, pair = lift ?? (brushed ? workingPair(game.thrown.stone, { work, beat: clock, others: game.stones }) : null), beat = lift ? 0.4 : clock;
  // With the winners on the ice only the rings matter, so guards are off the sheet. The review still has them.
  const board = reviewing ? game.last.thrown.stones : won ? game.stones.filter(({ x, y }) => Math.hypot(x, y) < HOUSE_RADIUS + STONE_RADIUS) : game.stones, twinEnd = parted && { ...game.last.thrown.stone, ...game.last.twin.path.at(-1) };
  const marked = game.drill?.marked && board.find((stone) => stone.id === game.drill.marked);
  const counting = game.phase === 'end' || game.phase === 'over' ? game.result.counting.map((id) => board.find((stone) => stone.id === id)) : [];

  const team = won && game.match.score[0] > game.match.score[1] ? 0 : 1, age = won ? sinceWin(game) : 0;

  // What lies on the ice.
  if (won && !camera.tall) paintFinale(ctx, camera);
  ctx.save(); camera.enter(ctx);
  // A match review steps back and leaves open ice beside the house: the name goes there, as a sheet's own paint would.
  if (lift && game.match) paintName(ctx, -4.1, 1.22, 3.7);
  if (game.drill?.ring) paintRing(ctx, game.drill.ring);
  if (reviewing) (knocked ? paintKnockReview : paintDrawReview)(ctx, game.last);
  if (game.phase === 'slide') paintLiveThrow(ctx, game);
  if (pair) paintMelt(ctx, pair, beat);
  if (marked) paintMark(ctx, marked);
  counting.forEach((stone) => paintHalo(ctx, stone));
  if (parted) { paintTwinEnd(ctx, twinEnd); paintHalo(ctx, game.last.thrown.stone); }
  ctx.restore();

  // What stands on it.
  const ghosts = [...(lift?.stone ? [{ ...lift.stone, faint: 0.6 }] : []), ...(parted ? [{ ...twinEnd, faint: 0.5 }] : []), ...(knocked ? struckOut(game.last.thrown).flatMap((gone) => trailOf(gone, game.last.track.get(gone.id))) : [])];
  const solids = [...board, ...(knocked ? struckOut(game.last.thrown) : [])].map((stone) => stoneSolid(stone)).concat(ghosts.map((stone) => stoneSolid(stone, stone.faint)), pair ? [...pairSolids(pair), ...chipSolids(pair, beat)] : [], won ? [...paperSolids(team, age), ...(camera.tall ? [] : winnersSolids(team, age))] : []);
  paintSolids(ctx, camera, solids);

  // What floats over it.
  ctx.save(); camera.enter(ctx);
  if (pair) paintMist(ctx, pair, beat);
  if (parted && game.last.twin.contact) paintContact(ctx, game.last.twin.contact);
  if (game.aimable) paintSkipMark(ctx, game.aim.spot);
  if (game.phase === 'slide') {
    const { thrown } = game, knock = thrown.knocks.at(-1);
    if (knock) paintBurst(ctx, knock, thrown.time - knock.time);
  }
  counting.forEach((stone, i) => paintCount(ctx, stone, i + 1, board));
  ctx.restore();
  if (parted) {
    const taken = lift ? boxesOf(lift).map(({ left, right, top, bottom }) => { const [a, b] = [camera.toScreen({ x: left, y: top }), camera.toScreen({ x: right, y: bottom })]; return { left: a.x, right: b.x, top: a.y, bottom: b.y }; }) : [];
    labelTwin(ctx, camera, game.last, [...words, ...taken]);
  }
  if (reviewing && knocked) labelGone(ctx, camera, game.last, words);
  if (!reviewing && ['aim', 'slide', 'rest'].includes(game.phase)) {
    const aiming = game.phase === 'aim', mover = aiming ? { x: RELEASE.x, y: RELEASE.y, team: game.team } : null, long = Math.min(width * (camera.tall ? 0.92 : aiming ? 0.72 : 0.41), 1000);
    const way = aiming ? (game.byCaptain ? null : setOff(game.aim)) : [...((game.phase === 'slide' ? game.track : game.last.track).get((game.thrown ?? game.last.thrown).stone.id) ?? [])];
    paintStrip(ctx, { x: aiming || camera.tall ? (width - long) / 2 : 16, bottom: height - 14, width: long },
      { stones: game.stones, mover, way, target: aiming && game.byCaptain ? null : aiming ? game.aim.spot : game.target, seen: aiming ? null : [from, to] });
  }
}

/** The front page: a pair at work in the rink behind the words. It holds still. */
export function paintFront(ctx, width, height) {
  const scale = Math.max(96, height / 7.4), at = { x: width * 0.56, y: height * 0.455 }, stone = { x: 0, y: 0, vx: 1, vy: 0.06, team: 0, turn: -0.7 };
  const path = Array.from({ length: 70 }, (_, i) => ({ x: (i - 69) * 0.18, y: (i - 69) * 0.012, sweep: i > 40 ? 1 : 0 }));
  const from = -at.x / scale - 11, to = from + width / scale;
  const pair = workingPair(stone, { work: 1, beat: 0.4 });
  ctx.save(); ctx.translate(at.x, at.y); ctx.scale(scale, scale);
  // The pair is far from the house, so nothing on the ice stands behind the words.
  ctx.save(); ctx.translate(11, 0.5); paintIce(ctx, from, to); paintArena(ctx, from, to, -at.y / scale - 1); ctx.restore();
  paintScrub(ctx, path); paintPath(ctx, path); paintMelt(ctx, pair, 0.4);
  ctx.restore();
  paintSolids(ctx, { width, height, now: { x: 0, y: 0, at: [at.x, at.y], scale } }, [stoneSolid(stone), ...pairSolids(pair), ...chipSolids(pair, 0.4)]);
  ctx.save(); ctx.translate(at.x, at.y); ctx.scale(scale, scale); paintMist(ctx, pair, 0.4); ctx.restore();
  paintLight(ctx, width, height);
}
