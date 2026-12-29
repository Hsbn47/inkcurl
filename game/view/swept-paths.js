// The marks a throw leaves: the real path as one brush stroke, broad where it was swept, and the unswept twin beside it.
import { STONE_RADIUS } from '../physics/sheet-measures.js';
import { SWEPT } from '../physics/sweeping.js';
import { INK, TONES, disc, polyline } from './ink.js';

/** Metres of ice the drawn path covers, swept and unswept, and how far the brush marks reach to each side. */
const RIBBON = 0.2, LINE = 0.085, SCRUB = 0.25;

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

/** What the pads left on the ice to either side of a swept stretch: it is wiped clean, and the wipes go back and forth. */
export function paintScrub(ctx, track) { for (const { swept, points } of spellsOf(track)) if (swept && points.length > 2) wipe(ctx, points); }

function wipe(ctx, points) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  stroke(ctx, points, 'rgb(255 255 255 / 0.85)', SCRUB * 2);
  ctx.strokeStyle = 'rgb(0 159 178 / 0.6)'; ctx.lineWidth = 0.05; ctx.beginPath();
  let since = 0, lean = 0.07;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], long = Math.hypot(b.x - a.x, b.y - a.y);
    since += long;
    if (since < 0.17 || !long) continue;
    since = 0; lean = -lean;
    const x = (b.x - a.x) / long, y = (b.y - a.y) / long, at = (along, aside) => [b.x + x * along - y * aside, b.y + y * along + x * aside];
    ctx.moveTo(...at(-lean, -SCRUB * 0.92)); ctx.lineTo(...at(lean, SCRUB * 0.92));
  }
  ctx.stroke();
}

/** The same line, moved sideways by `aside` metres. */
function beside(track, aside) {
  // Points that nearly touch have no direction worth following.
  const points = [];
  for (const point of track) if (!points.length || Math.hypot(point.x - points.at(-1).x, point.y - points.at(-1).y) > 0.03) points.push(point);
  return points.map((point, i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], long = Math.hypot(b.x - a.x, b.y - a.y) || 1, by = aside * (point.wide ?? 1);
    return { x: point.x - (b.y - a.y) / long * by, y: point.y + (b.x - a.x) / long * by };
  });
}

/** Fill the path as one stroke whose breadth swells while the brush works and thins out when it lifts. */
function broad(ctx, points, color, extra) {
  const line = points.map((point) => ({ ...point, wide: point.wide / 2 + extra }));
  polyline(ctx, [...beside(line, 1), ...beside(line, -1).reverse()]); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}

/** What makes the ribbon a brush stroke: a lit edge, a worn one, and two broken streaks between. */
function bristles(ctx, points) {
  ctx.lineCap = 'round';
  stroke(ctx, beside(points, -RIBBON * 0.36), '#ffe58f', 0.026);
  stroke(ctx, beside(points, RIBBON * 0.38), '#e39d00', 0.03);
  ctx.setLineDash([0.5, 0.22, 0.16, 0.3]); stroke(ctx, beside(points, RIBBON * 0.17), '#eeb000', 0.018);
  ctx.setLineDash([0.24, 0.4, 0.7, 0.18]); stroke(ctx, beside(points, -RIBBON * 0.12), '#ffdc6b', 0.02);
  ctx.setLineDash([]); ctx.lineCap = 'butt';
}

export function paintPath(ctx, track) {
  let wide = track[0].sweep >= SWEPT ? RIBBON : LINE;
  const stroked = track.map((point) => ({ x: point.x, y: point.y, wide: wide += ((point.sweep >= SWEPT ? RIBBON : LINE) - wide) * 0.2 }));
  const swept = spellsOf(track).filter((run) => run.swept).map(({ points }) => points.map(({ x, y }) => ({ x, y })));
  broad(ctx, stroked, INK.line, 0.027); broad(ctx, stroked, INK.sun, 0);
  ctx.lineJoin = 'round';
  for (const points of swept) bristles(ctx, points);
}

/** The path a struck stone took, in its team's ink. */
export function paintStruck(ctx, track, team) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  stroke(ctx, track, INK.line, 0.17); stroke(ctx, track, INK.team[team], 0.11); stroke(ctx, beside(track, -0.026), TONES.team[team][0], 0.022);
}

export function paintTwin(ctx, { path }) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
  stroke(ctx, path, INK.white, 0.24);
  ctx.setLineDash([0.3, 0.15]); stroke(ctx, path, INK.twin, 0.165); stroke(ctx, beside(path, -0.045), '#a779f2', 0.026); ctx.setLineDash([]);
}

/** The spot where the two paths part. */
export function paintParting(ctx, { x, y }) { disc(ctx, x, y, 0.13, INK.white, INK.line, 0.05); }

/** The twin as it lay against the stone it hit, crossed out. It stands beside that stone, never over it. */
export function paintCross(ctx, { x, y }) {
  const arm = 0.16;
  disc(ctx, x, y, STONE_RADIUS, INK.white, INK.twin, 0.05);
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK.twin; ctx.lineWidth = 0.12; ctx.beginPath();
  ctx.moveTo(x - arm, y - arm); ctx.lineTo(x + arm, y + arm); ctx.moveTo(x + arm, y - arm); ctx.lineTo(x - arm, y + arm); ctx.stroke();
}

export function paintArrow(ctx, { x, y, vx, vy }, color) {
  const angle = Math.atan2(vy, vx);
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.beginPath(); ctx.moveTo(0.62, 0); ctx.lineTo(0.3, -0.24); ctx.lineTo(0.3, 0.24); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.strokeStyle = INK.line; ctx.lineWidth = 0.06; ctx.stroke(); ctx.fillStyle = color; ctx.fill();
  ctx.restore();
}

/** Where a struck stone went: itself at the edge of play, and fainter copies of it back along its way. */
export function paintLeaving(ctx, stone, track, paintStone) {
  const start = track[0], long = Math.hypot(stone.x - start.x, stone.y - start.y);
  for (const [back, faint] of [[0.86, 0.3], [0.5, 0.5]]) {
    const at = track.findLast((point) => Math.hypot(stone.x - point.x, stone.y - point.y) >= long * back) ?? start;
    ctx.globalAlpha = faint; paintStone(ctx, { ...stone, x: at.x, y: at.y });
  }
  ctx.globalAlpha = 1; paintStone(ctx, stone);
}

/** A short burst where two stones met. It fades with `age`, in seconds. */
export function paintBurst(ctx, { x, y, closing }, age = 0, size = 1) {
  const reach = STONE_RADIUS * (1.1 + Math.min(1.3, closing / 4)) * (1 - age * 1.6) * size;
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
