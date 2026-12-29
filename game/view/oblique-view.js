// One viewpoint and one lamp for everything that stands on the ice.
// An oblique view: the ground stays to scale, so every path is true, and height stands straight up the screen.

/** How far up the screen one metre of height goes, in metres of ice. */
export const RISE = 0.8;
/** How much larger than life the sweepers are drawn. The stones are drawn larger still. */
export const SWEEPER_SIZE = 1.4;
/** Where the shadow of one metre of height falls. The lamp hangs over the top left. */
export const FALL = { x: 0.5, y: 0.4 };
const LIGHT = { x: 0.78, y: 0.625 };

export const seen = ({ x, y, z = 0 }) => ({ x, y: y - z * RISE });
export const shadowOf = ({ x, y, z = 0 }) => ({ x: x + z * FALL.x, y: y + z * FALL.y });

/** Add a limb to the current path: two circles and the straight sides between them. */
export function limb(ctx, a, ra, b, rb) {
  const long = Math.hypot(b.x - a.x, b.y - a.y);
  if (long <= Math.abs(ra - rb)) { const [c, r] = ra > rb ? [a, ra] : [b, rb]; ctx.moveTo(c.x + r, c.y); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); return; }
  const way = Math.atan2(b.y - a.y, b.x - a.x), open = Math.acos((ra - rb) / long);
  ctx.moveTo(a.x + ra * Math.cos(way + open), a.y + ra * Math.sin(way + open));
  ctx.arc(a.x, a.y, ra, way + open, way - open + Math.PI * 2);
  ctx.arc(b.x, b.y, rb, way - open, way + open);
  ctx.closePath();
}

/** Two flat tones across a limb: lit on the lamp's side, dark on the other, with a crisp edge between them. */
export function tones(ctx, a, b, radius, [lit, base, dark]) {
  const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  let nx = -(b.y - a.y) / long, ny = (b.x - a.x) / long;
  if (nx * LIGHT.x + ny * LIGHT.y < 0) { nx = -nx; ny = -ny; }
  const fill = ctx.createLinearGradient(a.x - nx * radius, a.y - ny * radius, a.x + nx * radius, a.y + ny * radius);
  for (const [at, color] of [[0, lit], [0.24, lit], [0.28, base], [0.64, base], [0.68, dark], [1, dark]]) fill.addColorStop(at, color);
  return fill;
}

/** The same lamp on something round. */
export function dome(ctx, { x, y }, radius, [lit, base, dark]) {
  const fill = ctx.createRadialGradient(x - radius * 0.38, y - radius * 0.38, radius * 0.1, x - radius * 0.1, y - radius * 0.1, radius * 1.12);
  for (const [at, color] of [[0, lit], [0.34, lit], [0.5, base], [0.78, base], [1, dark]]) fill.addColorStop(at, color);
  return fill;
}
