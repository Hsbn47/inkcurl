// The marks a throw leaves: the real path in gold over ice the brooms polished, and the unswept twin in dashes beside it.
import { STONE_RADIUS } from '../physics/sheet-measures.js';
import { SWEPT } from '../physics/sweeping.js';
import { INK, disc, polyline } from './ink.js';

/** Metres of ice the drawn path covers, swept and unswept, and how far the brush marks reach to each side. */
const RIBBON = 0.135, LINE = 0.078, SCRUB = 0.25;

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

/** What the pads left on the ice: scuffed, frosted marks across the way, brushed over each other, with crumbs along both edges. */
export function paintScrub(ctx, track) { for (const { swept, points } of spellsOf(track)) if (swept && points.length > 2) wipe(ctx, points); }

const chance = (i, k) => { const v = Math.sin(i * 91.17 + k * 47.53) * 15731.743; return v - Math.floor(v); };
/** Each kind of mark: its colour, how broad, and how many of a hundred are of it. */
const SCUFFS = [['rgb(255 255 255 / 0.8)', 0.03, 38], ['rgb(38 128 170 / 0.4)', 0.016, 70], ['rgb(255 255 255 / 0.95)', 0.012, 100]];

function wipe(ctx, points) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // The frosted ground under the marks narrows to nothing where the brushes came down and where they lifted.
  const run = points.map(({ x, y }, i) => ({ x, y, far: i && Math.hypot(x - points[i - 1].x, y - points[i - 1].y) })), all = run.reduce((sum, { far }) => sum + far, 0); let gone = 0;
  const ground = run.map(({ x, y, far }) => { gone += far; return { x, y, wide: SCRUB * 1.8 * Math.sin(Math.min(1, gone / 0.5, (all - gone) / 0.3) * Math.PI / 2) }; });
  broad(ctx, ground, 'rgb(120 200 226 / 0.22)', 0.03); broad(ctx, ground, 'rgb(214 243 251 / 0.7)', 0);
  const marks = SCUFFS.map(() => []), crumbs = [];
  let since = 0, i = 0;
  for (let k = 1; k < points.length; k++) {
    const a = points[k - 1], b = points[k], long = Math.hypot(b.x - a.x, b.y - a.y);
    if (!long) continue;
    const x = (b.x - a.x) / long, y = (b.y - a.y) / long;
    for (since += long; since >= 0.034; since -= 0.034, i++) {
      const at = (along, aside) => [b.x - x * since + x * along - y * aside, b.y - y * since + y * along + x * aside], lean = (chance(i, 1) - 0.5) * 0.12, pick = chance(i, 2) * 100;
      marks[SCUFFS.findIndex(([, , upTo]) => pick < upTo)].push([at(-lean, -SCRUB * (0.5 + chance(i, 3) * 0.62)), at(lean, SCRUB * (0.5 + chance(i, 4) * 0.62))]);
      if (chance(i, 5) < 0.6) crumbs.push([...at(0, (i % 2 ? 1 : -1) * SCRUB * (0.98 + chance(i, 6) * 0.5)), 0.006 + chance(i, 7) ** 2 * 0.016]);
    }
  }
  SCUFFS.forEach(([color, width], n) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); for (const [from, to] of marks[n]) { ctx.moveTo(...from); ctx.lineTo(...to); } ctx.stroke(); });
  for (const [color, off] of [['rgb(40 104 144 / 0.4)', 0.008], ['#ffffff', 0]]) { ctx.fillStyle = color; ctx.beginPath(); for (const [x, y, r] of crumbs) { ctx.moveTo(x + off + r, y + off); ctx.arc(x + off, y + off, r, 0, Math.PI * 2); } ctx.fill(); }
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

export function paintPath(ctx, track) {
  let wide = track[0].sweep >= SWEPT ? RIBBON : LINE;
  const stroked = track.map((point) => ({ x: point.x, y: point.y, wide: wide += ((point.sweep >= SWEPT ? RIBBON : LINE) - wide) * 0.2 }));
  broad(ctx, stroked, INK.line, 0.022); broad(ctx, stroked, INK.sun, 0);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  stroke(ctx, beside(stroked.map((point) => ({ ...point, wide: point.wide / LINE })), -LINE * 0.24), 'rgb(255 244 200 / 0.9)', 0.018);
}

/** The path a struck stone took, in its team's ink. */
export function paintStruck(ctx, track, team) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  stroke(ctx, track, INK.line, 0.135); stroke(ctx, track, INK.team[team], 0.095); stroke(ctx, beside(track, -0.022), 'rgb(255 255 255 / 0.5)', 0.016);
}

export function paintTwin(ctx, { path: whole }, parting) {
  // Up to the parting it is the same line, so only what comes after needs dashes.
  const path = parting ? whole.filter(({ x }) => x >= parting.x) : whole;
  ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
  stroke(ctx, path, 'rgb(255 255 255 / 0.9)', 0.225);
  ctx.setLineDash([0.25, 0.13]); stroke(ctx, path, INK.twin, 0.155); ctx.setLineDash([]);
}

/** The spot where the two paths part. */
export function paintParting(ctx, { x, y }) { disc(ctx, x, y, 0.115, INK.white, INK.line, 0.04); disc(ctx, x, y, 0.045, INK.line); }

/** A ring in the twin's ink under the unswept stone, where its path ends. */
export function paintTwinEnd(ctx, stone) {
  disc(ctx, stone.x, stone.y, STONE_RADIUS + 0.035, 'rgb(146 85 217 / 0.2)', INK.white, 0.1); disc(ctx, stone.x, stone.y, STONE_RADIUS + 0.035, null, INK.twin, 0.06);
}

/** A cross where the unswept stone strikes another. */
export function paintContact(ctx, contact) {
  const arm = 0.13;
  ctx.lineCap = 'round';
  for (const [color, width] of [[INK.white, 0.13], [INK.twin, 0.075]]) {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
    for (const lean of [-1, 1]) { ctx.moveTo(contact.x - arm, contact.y - arm * lean); ctx.lineTo(contact.x + arm, contact.y + arm * lean); }
    ctx.stroke();
  }
}

export function paintArrow(ctx, { x, y, vx, vy }, color) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(vy, vx));
  ctx.beginPath(); ctx.moveTo(0.6, 0); ctx.lineTo(0.34, -0.17); ctx.lineTo(0.4, 0); ctx.lineTo(0.34, 0.17); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.strokeStyle = INK.line; ctx.lineWidth = 0.045; ctx.stroke(); ctx.fillStyle = color; ctx.fill();
  ctx.restore();
}

/** Where a struck stone went: two spots back along its way, the further one fainter. */
export function trailOf(stone, track) {
  const start = track[0], long = Math.hypot(stone.x - start.x, stone.y - start.y);
  return [[0.86, 0.26], [0.5, 0.42]].map(([back, faint]) => { const { x, y } = track.findLast((point) => Math.hypot(stone.x - point.x, stone.y - point.y) >= long * back) ?? start; return { ...stone, x, y, faint }; });
}

/** A flash where two stones met: a pale bloom, a ripple and short sparks. Harder knocks reach further. It fades with `age`, in seconds. */
export function paintBurst(ctx, { x, y, closing }, age = 0, size = 1) {
  const left = 1 - age * 1.6, reach = STONE_RADIUS * (1.1 + Math.min(1.3, closing / 4)) * size;
  if (left <= 0) return;
  const bloom = ctx.createRadialGradient(x, y, 0, x, y, reach);
  bloom.addColorStop(0, `rgb(255 255 255 / ${left})`); bloom.addColorStop(0.4, `rgb(255 224 140 / ${0.75 * left})`); bloom.addColorStop(1, 'rgb(255 198 66 / 0)');
  disc(ctx, x, y, reach, bloom);
  const ring = reach * (0.72 + age * 1.2);
  ctx.globalAlpha = left; disc(ctx, x, y, ring, null, INK.line, 0.05); disc(ctx, x, y, ring, null, INK.sun, 0.032);
  ctx.lineCap = 'round';
  for (const [color, width] of [[INK.line, 0.075], [INK.sun, 0.045]]) {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2, far = ring + 0.16 + (i % 2) * 0.07; ctx.moveTo(x + (ring + 0.07) * Math.cos(a), y + (ring + 0.07) * Math.sin(a)); ctx.lineTo(x + far * Math.cos(a), y + far * Math.sin(a)); }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
