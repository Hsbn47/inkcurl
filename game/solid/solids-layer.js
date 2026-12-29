// Lays the lit solids over the painted ice. While nothing moves one finished picture serves every frame.
import { theLamps } from './lamps.js';

/** How long a frame takes while things move, eased. A machine without a graphics card gets a smaller, plainer picture until they stop. */
let pace = 16, slow = false, then = 0, before = '';
/** How finely to build what changes shape every frame. */
export const fineness = () => (slow ? 0.7 : 1);

export function paintSolids(ctx, { now, width, height }, solids) {
  const lamps = theLamps(), dense = ctx.getTransform().a, at = [now.at[0] - now.x * now.scale, now.at[1] - now.y * now.scale, now.scale];
  const name = at.map((part) => part.toFixed(2)).join() + solids.map(({ name, x, y, turn = 0, faint }) => name ?? [x.toFixed(3), y.toFixed(3), turn.toFixed(2), faint, solids.length].join()).join(';'), moving = name !== before;
  if (moving) { const time = performance.now(); if (time - then < 600) pace += (time - then - pace) * 0.15; then = time; before = name; slow = pace > (slow ? 24 : 60); }
  const sharp = Math.min(moving ? (slow ? dense / 2 : dense) : Math.max(2, dense), 4096 / Math.max(width, height));
  const [w, h] = [Math.round(width * sharp), Math.round(height * sharp)], shown = `${name}/${w}x${h}`;
  if (shown !== lamps.shown) { lamps.draw(solids, { width: w, height: h, scale: at[2] * sharp, left: at[0] * sharp, top: at[1] * sharp, plain: moving && slow, rounds: moving || slow ? 1 : 4 }); lamps.shown = shown; }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(lamps.canvas, 0, 0, width, height);
}
