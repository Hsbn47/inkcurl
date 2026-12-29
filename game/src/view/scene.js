// Puts one frame together: ice, trails, stones, brooms, labels, and the strip along the bottom.
import { STONE_RADIUS, distanceToButton } from '../physics/sheet.js';
import { paintBrooms } from './brooms.js';
import { paintIce } from './ice.js';
import { INK, TYPE, disc, paintTag } from './ink.js';
import { paintCount, paintGone, paintStone } from './stones.js';
import { paintStrip } from './strip.js';
import { paintArrow, paintBurst, paintCross, paintPath, paintStruck, paintTwin } from './trails.js';

function paintLiveThrow(ctx, game) {
  const { thrown } = game, path = game.track.get(thrown.stone.id) ?? [];
  if (path.length > 1) paintPath(ctx, [...path, { ...thrown.stone, sweep: path.at(-1).sweep }]);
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
function paintDrawReview(ctx, { thrown, twin, track }) {
  const path = track.get(thrown.stone.id);
  paintTwin(ctx, twin);
  paintPath(ctx, path);
}

/** A collision in review: in, bump, and both ways out. No twin here: it would only add a third line. */
function paintKnockReview(ctx, { thrown, track }) {
  const [first] = thrown.knocks, path = track.get(thrown.stone.id) ?? [];
  const before = path.filter((point) => point.time <= first.time);
  if (before.length > 1) paintPath(ctx, before, { ribbon: 0.24 });
  for (const [id, points] of track) {
    const stone = [...thrown.stones, ...thrown.exits].find((each) => each.id === id);
    const after = points.filter((point) => point.time >= first.time);
    if (stone && after.length > 1) paintStruck(ctx, after, stone.team);
  }
  for (const gone of thrown.exits.filter((stone) => stone.id !== thrown.stone.id)) { paintGone(ctx, gone); paintArrow(ctx, gone, INK.team[gone.team]); }
  paintBurst(ctx, first);
}

function labelDraw(ctx, camera, { thrown, twin }) {
  const size = Math.round(camera.frame * 0.05);
  if (twin.contact) {
    const cross = camera.toScreen(twin.contact), path = thrown.stone.y > twin.contact.y ? -1 : 1;
    paintTag(ctx, 'NO SWEEP', { x: Math.max(cross.x + size * 2.1, size * 3.6), y: cross.y + path * size * 2.3, size, fill: INK.twin, color: INK.white });
  }
  if (!thrown.exits.includes(thrown.stone) && distanceToButton(thrown.stone) < 2.1) {
    const rest = camera.toScreen(thrown.stone);
    paintTag(ctx, 'DRAW', { x: rest.x + size * 3.2, y: rest.y, size, fill: INK.sun, color: INK.line });
  }
}

export function paintScene(ctx, game, camera, clock) {
  const { width, height } = camera, reviewing = game.reviewing && game.last;
  ctx.save();
  camera.enter(ctx);
  const from = camera.now.x - camera.now.at[0] / camera.now.scale, to = from + width / camera.now.scale;
  paintIce(ctx, from, to);
  const knocked = reviewing && game.last.thrown.knocks.length > 0;
  if (game.drill?.ring) paintRing(ctx, game.drill.ring);
  if (reviewing) (knocked ? paintKnockReview : paintDrawReview)(ctx, game.last);
  if (game.phase === 'slide') paintLiveThrow(ctx, game);
  const board = reviewing ? game.last.thrown.stones : game.stones;
  const marked = game.drill?.marked && board.find((stone) => stone.id === game.drill.marked);
  if (marked) paintMark(ctx, marked);
  for (const stone of board) paintStone(ctx, stone);
  if (reviewing && !knocked && game.last.twin.contact) paintCross(ctx, game.last.twin.contact);
  if (game.aimable) paintSkipMark(ctx, game.aim.spot);
  if (game.phase === 'slide') {
    const { thrown } = game, knock = thrown.knocks.at(-1);
    if (thrown.stone.moving && !knock) { paintBrooms(ctx, thrown.stone, game.sweep ?? 0, clock); paintStone(ctx, thrown.stone); }
    if (knock) paintBurst(ctx, knock, thrown.time - knock.time);
  }
  if ((game.phase === 'end' || game.phase === 'over') && !reviewing) {
    game.result.counting.forEach((id, i) => paintCount(ctx, board.find((stone) => stone.id === id), i + 1, TYPE));
  }
  ctx.restore();
  if (reviewing && !knocked) labelDraw(ctx, camera, game.last);
  if (game.phase === 'aim' || (width > 700 && !reviewing && (game.phase === 'slide' || game.phase === 'rest'))) {
    const mover = game.phase === 'aim' ? { x: -22, y: 0, team: game.team } : null;
    const aiming = game.phase === 'aim', long = Math.min(width * (aiming ? 0.72 : 0.5), 1100);
    paintStrip(ctx, { x: aiming ? width / 2 : width - long / 2 - 24, bottom: height - 18, width: long },
      { stones: game.stones, mover, aim: aiming && !game.byCaptain ? game.aim : null, flipped: (game.match?.end ?? 1) % 2 === 0 });
  }
}
