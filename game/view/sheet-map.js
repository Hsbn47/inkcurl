// The whole sheet in miniature, both houses in view, lying the same way as the big picture: stones run to the right.
import { BACK_X, HALF_WIDTH, HOG_X, RELEASE, RINGS, STONE_RADIUS, TEE_TO_TEE } from '../physics/sheet-measures.js';
import { INK, TYPE, disc, polyline } from './ink.js';

const FROM = -TEE_TO_TEE - 2.4, TO = 2.4;
/** The key above the sheet and the frame round both, in pixels. */
const KEY = 36, RIM = 6;
export const stripHeight = (width) => (width - RIM * 2) / (TO - FROM) * HALF_WIDTH * 2 + KEY + RIM * 2;

/** The skip's target: a ring and a cross. */
function paintTarget(ctx, { x, y }, size) {
  for (const [color, width] of [[INK.line, 0.5], [INK.sun, 0.24]]) {
    ctx.strokeStyle = color; ctx.lineWidth = width * size; ctx.lineCap = 'round'; ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(x + dx * size * 0.7, y + dy * size * 0.7); ctx.lineTo(x + dx * size * 1.6, y + dy * size * 1.6); }
    ctx.stroke();
  }
}

/** A line with a head on it, so it says which way the stone goes. */
function paintWay(ctx, points, width) {
  const tip = points.at(-1), back = points.findLast((point) => Math.hypot(point.x - tip.x, point.y - tip.y) > width) ?? points[0], angle = Math.atan2(tip.y - back.y, tip.x - back.x);
  for (const [color, wide] of [[INK.line, width * 1.9], [INK.sun, width]]) {
    ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = wide; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; polyline(ctx, points); ctx.stroke();
    ctx.save(); ctx.translate(tip.x, tip.y); ctx.rotate(angle); ctx.beginPath(); ctx.moveTo(width * 2.6, 0); ctx.lineTo(-width * 0.6, -width * 1.9); ctx.lineTo(-width * 0.6, width * 1.9); ctx.closePath();
    ctx.lineWidth = wide - width * 0.9; if (ctx.lineWidth > 0 && color === INK.line) ctx.stroke(); ctx.fill(); ctx.restore();
  }
}

/** The key: a sample of each mark and its word. */
function paintKey(ctx, width) {
  ctx.font = `800 24px ${TYPE}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const y = (KEY + RIM) / 2 + 1, target = width - 126;
  paintWay(ctx, [{ x: 14, y }, { x: 40, y }], 7); ctx.fillStyle = INK.white; ctx.fillText('THROW', 64, y);
  paintTarget(ctx, { x: target, y }, 8); ctx.fillStyle = INK.white; ctx.fillText('TARGET', target + 22, y);
}

/**
 * Draw the strip with its left edge at `x` and its bottom edge at `bottom`. `way` is the line being thrown, `target` what the skip wants,
 * and `seen` the stretch of ice in the big picture.
 */
export function paintStrip(ctx, { x, bottom, width }, { stones, mover, way, target, seen }) {
  const scale = (width - RIM * 2) / (TO - FROM), tall = stripHeight(width);
  ctx.save();
  ctx.translate(x, bottom - tall);
  ctx.shadowColor = 'rgb(8 22 50 / 0.4)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
  ctx.fillStyle = INK.line; ctx.beginPath(); ctx.roundRect(0, 0, width, tall, 12); ctx.fill(); ctx.shadowColor = 'transparent';
  paintKey(ctx, width);
  ctx.translate(RIM, KEY + RIM); ctx.scale(scale, scale); ctx.translate(-FROM, HALF_WIDTH);
  ctx.beginPath(); ctx.roundRect(FROM, -HALF_WIDTH, TO - FROM, HALF_WIDTH * 2, 7 / scale); ctx.clip();
  ctx.fillStyle = INK.shade; ctx.fillRect(FROM, -HALF_WIDTH, TO - FROM, HALF_WIDTH * 2);
  if (seen) { ctx.fillStyle = INK.ice; ctx.fillRect(seen[0], -HALF_WIDTH, seen[1] - seen[0], HALF_WIDTH * 2); }
  for (const tee of [0, -TEE_TO_TEE]) [INK.ring, INK.white, INK.deep, INK.white].forEach((color, i) => disc(ctx, tee, 0, RINGS[i], color, 'rgb(20 44 71 / 0.5)', 0.05));
  ctx.fillStyle = 'rgb(20 44 71 / 0.62)';
  for (const at of [HOG_X, -TEE_TO_TEE - HOG_X]) ctx.fillRect(at - 0.09, -HALF_WIDTH, 0.18, HALF_WIDTH * 2);
  ctx.fillStyle = INK.line;
  for (const at of [0, BACK_X, -TEE_TO_TEE, -TEE_TO_TEE - BACK_X]) ctx.fillRect(at - 0.03, -HALF_WIDTH, 0.06, HALF_WIDTH * 2);
  if (seen) { ctx.strokeStyle = INK.line; ctx.lineWidth = 0.22; ctx.strokeRect(Math.max(seen[0], FROM) + 0.11, 0.11 - HALF_WIDTH, Math.min(seen[1], TO) - Math.max(seen[0], FROM) - 0.22, HALF_WIDTH * 2 - 0.22); }
  if (way?.length > 1) paintWay(ctx, way, 0.24);
  for (const stone of [...stones, ...(mover ? [mover] : [])]) disc(ctx, stone.x, stone.y, STONE_RADIUS * 1.75, INK.team[stone.team], INK.line, 0.13);
  if (target) paintTarget(ctx, target, 0.5);
  ctx.restore();
}

/** The line a release sets off on, as far as the skip's side can see it. */
export const setOff = ({ angle }, far = 7.5) => [RELEASE, { x: RELEASE.x + far * Math.cos(angle), y: RELEASE.y + far * Math.sin(angle) }];
