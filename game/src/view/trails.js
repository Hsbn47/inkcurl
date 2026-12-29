// The marks a throw leaves: the real path, wide and hatched where it was swept, and the unswept twin beside it.
import { STONE_RADIUS } from '../physics/sheet.js';
import { INK, disc, polyline } from './ink.js';

const SWEPT = 0.35;

/** Split a track into runs that were swept and runs that were not. Neighbouring runs share a point. */
export function spellsOf(track) {
  const runs = [];
  for (const point of track) {
    const swept = point.sweep >= SWEPT, run = runs.at(-1);
    if (run?.swept === swept) run.points.push(point);
    else runs.push({ swept, points: run ? [run.points.at(-1), point] : [point] });
  }
  return runs;
}

function stroke(ctx, points, color, width) {
  ctx.strokeStyle = color; ctx.lineWidth = width; polyline(ctx, points); ctx.stroke();
}

/** Brush strokes across the swept ribbon. */
function hatch(ctx, points, width) {
  ctx.strokeStyle = INK.line; ctx.lineWidth = 0.03; ctx.beginPath();
  let since = 0, side = 1;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], long = Math.hypot(b.x - a.x, b.y - a.y);
    since += long;
    if (since < 0.13 || !long) continue;
    since = 0; side *= -1;
    const nx = -(b.y - a.y) / long, ny = (b.x - a.x) / long, half = width * 0.36, lean = side * 0.05;
    const tx = (b.x - a.x) / long, ty = (b.y - a.y) / long;
    ctx.moveTo(b.x + nx * half + tx * lean, b.y + ny * half + ty * lean);
    ctx.lineTo(b.x - nx * half - tx * lean, b.y - ny * half - ty * lean);
  }
  ctx.stroke();
}

export function paintPath(ctx, track, { ribbon = 0.34, line = 0.11 } = {}) {
  const runs = spellsOf(track);
  ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
  for (const { swept, points } of runs) stroke(ctx, points, INK.line, (swept ? ribbon : line) + 0.055);
  for (const { swept, points } of runs) stroke(ctx, points, INK.sun, swept ? ribbon : line);
  for (const { swept, points } of runs) if (swept) hatch(ctx, points, ribbon);
}

/** The path a struck stone took, in its team's ink. */
export function paintStruck(ctx, track, team) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  stroke(ctx, track, INK.line, 0.14); stroke(ctx, track, INK.team[team], 0.085);
}

export function paintTwin(ctx, { path }) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
  stroke(ctx, path, INK.white, 0.2);
  ctx.setLineDash([0.24, 0.13]); stroke(ctx, path, INK.twin, 0.13); ctx.setLineDash([]);
}

/** Where the twin first touched a stone. */
export function paintCross(ctx, { x, y }) {
  const arm = 0.23;
  ctx.lineCap = 'round';
  for (const [color, width] of [[INK.white, 0.25], [INK.twin, 0.15]]) {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
    ctx.moveTo(x - arm, y - arm); ctx.lineTo(x + arm, y + arm); ctx.moveTo(x + arm, y - arm); ctx.lineTo(x - arm, y + arm); ctx.stroke();
  }
}

export function paintArrow(ctx, { x, y, vx, vy }, color) {
  const angle = Math.atan2(vy, vx);
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.beginPath(); ctx.moveTo(0.62, 0); ctx.lineTo(0.3, -0.24); ctx.lineTo(0.3, 0.24); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.strokeStyle = INK.line; ctx.lineWidth = 0.06; ctx.stroke(); ctx.fillStyle = color; ctx.fill();
  ctx.restore();
}

/** A short burst where two stones met. It fades with `age`, in seconds. */
export function paintBurst(ctx, { x, y, closing }, age = 0) {
  const reach = STONE_RADIUS * (1.1 + Math.min(1.3, closing / 4)) * (1 - age * 1.6);
  if (reach <= 0) return;
  ctx.beginPath();
  for (let i = 0; i < 18; i++) {
    const long = i % 2 ? reach * 0.5 : reach * (i % 4 ? 0.85 : 1.1), angle = i / 18 * Math.PI * 2;
    ctx[i ? 'lineTo' : 'moveTo'](x + long * Math.cos(angle), y + long * Math.sin(angle));
  }
  ctx.closePath(); ctx.lineJoin = 'round';
  ctx.strokeStyle = INK.line; ctx.lineWidth = 0.06; ctx.stroke(); ctx.fillStyle = INK.sun; ctx.fill();
  disc(ctx, x, y, reach * 0.24, INK.white);
}
