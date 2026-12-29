// Puts one frame together: ice, trails, stones, brooms, labels, and the strip along the bottom.
import { RELEASE, STONE_RADIUS } from '../physics/sheet-measures.js';
import { paintBoards, paintIce, paintLight } from './ice.js';
import { INK, TYPE, disc, paintTag } from './ink.js';
import { paintCount, paintHalo, paintStone } from './stones.js';
import { paintStrip, setOff } from './sheet-map.js';
import { boxesOf, liftOf, paintLift, paintLiftShadow, paintMelt, paintSweepers } from './sweepers.js';
import { frost } from './ice-texture.js';
import { paintArrow, paintBurst, paintCross, paintLeaving, paintParting, paintPath, paintScrub, paintStruck, paintTwin } from './swept-paths.js';

function paintLiveThrow(ctx, game) {
  const { thrown } = game, path = game.track.get(thrown.stone.id) ?? [];
  if (path.length < 2) return;
  const run = [...path, { ...thrown.stone, sweep: path.at(-1).sweep }];
  paintScrub(ctx, run); paintPath(ctx, run);
}

/** The skip's mark: where the line will run through. It promises nothing about where the stone stops. */
function paintSkipMark(ctx, { x, y }) {
  for (const [color, width] of [[INK.line, 0.13], [INK.sun, 0.07]]) {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.beginPath();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(x + dx * 0.13, y + dy * 0.13); ctx.lineTo(x + dx * 0.36, y + dy * 0.36); }
    ctx.stroke();
  }
}

function paintRing(ctx, { x, y, r }) {
  disc(ctx, x, y, r + STONE_RADIUS * 0.4, null, INK.line, 0.1);
  ctx.setLineDash([0.16, 0.1]); disc(ctx, x, y, r + STONE_RADIUS * 0.4, null, INK.sun, 0.055); ctx.setLineDash([]);
}

function paintMark(ctx, { x, y }) { disc(ctx, x, y, STONE_RADIUS + 0.09, null, INK.line, 0.09); disc(ctx, x, y, STONE_RADIUS + 0.09, null, INK.sun, 0.05); }

/** A draw in review: the real path, and the twin that nobody swept. */
function paintDrawReview(ctx, { thrown, twin, parting, track }, lift) {
  const path = track.get(thrown.stone.id);
  paintScrub(ctx, path);
  if (lift) paintLiftShadow(ctx, lift);
  paintTwin(ctx, twin);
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
  paintBurst(ctx, first, 0, 0.72);
  for (const gone of thrown.exits.filter((stone) => stone.id !== thrown.stone.id)) { paintArrow(ctx, gone, INK.team[gone.team]); paintLeaving(ctx, gone, track.get(gone.id), paintStone); }
}

/** Points around each stone as it shows in the window, handle included. */
const rimsOf = (camera, stones) => stones.flatMap(({ x, y }) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1.7], [0.7, -1], [-0.7, -1]].map(([dx, dy]) => camera.toScreen({ x: x + dx * STONE_RADIUS, y: y + dy * STONE_RADIUS })));

/** Name the dashed line. What the stone itself did already stands at the top of the screen. */
function labelTwin(ctx, camera, { thrown, twin, track }, words) {
  const stones = rimsOf(camera, thrown.stones);
  const [fence, dashes] = [track.get(thrown.stone.id) ?? [], twin.path].map((path) => path.map((point) => camera.toScreen(point)));
  paintTag(ctx, 'NO SWEEP', { near: camera.toScreen(twin.path.at(-1)), stones, lines: [...fence, ...dashes], words, fence, width: camera.width, size: Math.round(camera.frame * 0.047), fill: INK.twin, color: INK.white });
}

/** Say what became of each stone knocked out. */
function labelGone(ctx, camera, { thrown, track }, words) {
  const points = (list) => list.map((point) => camera.toScreen(point));
  for (const gone of thrown.exits.filter((stone) => stone.id !== thrown.stone.id)) {
    const { id, x, y, vx, vy, team } = gone, speed = Math.hypot(vx, vy) || 1;
    const near = camera.toScreen({ x, y });
    paintTag(ctx, 'OUT', { near, stones: [...rimsOf(camera, [gone, ...thrown.stones]), ...points([0.3, 0.6].map((far) => ({ x: x + far * vx / speed, y: y + far * vy / speed })))], lines: points(track.get(id)), words, width: camera.width, size: Math.round(camera.frame * 0.055), fill: INK.team[team], color: INK.white });
  }
}

/** `words` holds the boxes of the lettering over the ice, so no label lands under it. */
export function paintScene(ctx, game, camera, clock, words = []) {
  const { width, height } = camera, reviewing = game.reviewing && game.last;
  const from = camera.now.x - camera.now.at[0] / camera.now.scale, to = from + width / camera.now.scale;
  ctx.save(); camera.enter(ctx); paintIce(ctx, from, to); ctx.restore();
  paintLight(ctx, width, height);
  ctx.save(); camera.enter(ctx); paintBoards(ctx, from, to);
  const knocked = reviewing && game.last.thrown.knocks.length > 0;
  if (game.drill?.ring) paintRing(ctx, game.drill.ring);
  // The pair stands where the brooms last worked, unless the score band would cut into them.
  let lift = reviewing && !knocked && game.match ? liftOf(game.last) : null;
  if (lift && boxesOf(lift).some(({ top, bottom }) => camera.toScreen({ x: 0, y: top }).y < Math.min(92, height * 0.12) || camera.toScreen({ x: 0, y: bottom }).y > height * 0.9)) lift = null;
  if (reviewing) (knocked ? paintKnockReview : paintDrawReview)(ctx, game.last, lift);
  const brushed = game.phase === 'slide' && game.thrown.stone.moving && !game.thrown.knocks.length;
  if (game.phase === 'slide') paintLiveThrow(ctx, game);
  if (brushed) paintMelt(ctx, game.thrown.stone, game.sweep ?? 0, clock);
  const board = reviewing ? game.last.thrown.stones : game.stones;
  const marked = game.drill?.marked && board.find((stone) => stone.id === game.drill.marked);
  if (marked) paintMark(ctx, marked);
  const counting = game.phase === 'end' || game.phase === 'over' ? game.result.counting.map((id) => board.find((stone) => stone.id === id)) : [];
  counting.forEach((stone) => paintHalo(ctx, stone));
  if (lift) paintLift(ctx, lift, paintStone);
  // Nearer stones stand in front of farther ones.
  const walking = brushed ? game.thrown.stone.y - 0.3 : -Infinity, rows = board.toSorted((a, b) => a.y - b.y);
  for (const stone of rows) if (stone.y < walking) paintStone(ctx, stone);
  if (brushed) paintSweepers(ctx, game.thrown.stone, { work: game.sweep ?? 0, beat: clock, others: game.stones });
  for (const stone of rows) if (stone.y >= walking) paintStone(ctx, stone);
  if (reviewing && !knocked && game.last.twin.contact) paintCross(ctx, game.last.twin.path.at(-1));
  if (game.aimable) paintSkipMark(ctx, game.aim.spot);
  if (game.phase === 'slide') {
    const { thrown } = game, knock = thrown.knocks.at(-1);
    if (knock) paintBurst(ctx, knock, thrown.time - knock.time);
  }
  counting.forEach((stone, i) => paintCount(ctx, stone, i + 1, TYPE, board));
  ctx.restore();
  if (reviewing && !knocked && game.last.twin.contact) {
    const taken = lift ? boxesOf(lift).map(({ left, right, top, bottom }) => { const [a, b] = [camera.toScreen({ x: left, y: top }), camera.toScreen({ x: right, y: bottom })]; return { left: a.x, right: b.x, top: a.y, bottom: b.y }; }) : [];
    labelTwin(ctx, camera, game.last, [...words, ...taken]);
  }
  if (reviewing && knocked) labelGone(ctx, camera, game.last, words);
  if (!reviewing && ['aim', 'slide', 'rest'].includes(game.phase)) {
    const aiming = game.phase === 'aim', mover = aiming ? { x: RELEASE.x, y: RELEASE.y, team: game.team } : null, long = Math.min(width * (camera.tall ? 0.92 : aiming ? 0.72 : 0.44), 1000);
    const way = aiming ? (game.byCaptain ? null : setOff(game.aim)) : [...((game.phase === 'slide' ? game.track : game.last.track).get((game.thrown ?? game.last.thrown).stone.id) ?? [])];
    paintStrip(ctx, { x: aiming || camera.tall ? (width - long) / 2 : 38, bottom: height - 10, width: long },
      { stones: game.stones, mover, way, target: aiming && game.byCaptain ? null : aiming ? game.aim.spot : game.target, seen: aiming ? null : [from, to] });
  }
}

/** The front page: a pair at work on the ice below the words. It holds still. */
export function paintFront(ctx, width, height) {
  const scale = height / 8.6, at = { x: width * 0.4, y: Math.max(height * 0.85, Math.min(height - 40, 690)) }, stone = { x: 0, y: 0, vx: 1, vy: 0.06, team: 0, turn: -0.7 };
  const path = Array.from({ length: 50 }, (_, i) => ({ x: (i - 49) * 0.18, y: (i - 49) * 0.012, sweep: i > 22 ? 1 : 0 }));
  ctx.fillStyle = INK.ice; ctx.fillRect(0, 0, width, height);
  ctx.save(); ctx.translate(at.x, at.y); ctx.scale(scale, scale);
  ctx.fillStyle = frost(ctx); ctx.fillRect(-at.x / scale, -at.y / scale, width / scale, height / scale);
  paintScrub(ctx, path); paintPath(ctx, path); paintMelt(ctx, stone, 1, 0.4); paintStone(ctx, stone); paintSweepers(ctx, stone, { work: 1, beat: 0.4 });
  ctx.restore();
}
