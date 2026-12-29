// The marks that go with a stone: the ring under one that counts, and its number.
import { STONE_RADIUS as R } from '../physics/sheet-measures.js';
import { INK, TYPE, disc } from './ink.js';
import { soft } from './oblique-view.js';

/** The ring on the ice round a stone that counts. It goes down before the stone does. */
export function paintHalo(ctx, { x, y }) {
  disc(ctx, x, y + 0.02, R + 0.1, 'rgb(255 198 66 / 0.35)');
  disc(ctx, x, y + 0.02, R + 0.075, null, INK.line, 0.066); disc(ctx, x, y + 0.02, R + 0.075, null, INK.sun, 0.044);
}

/** Its count, on a badge at the edge, on the side with most room, so the cap and handle stay in view. */
export function paintCount(ctx, stone, number, others) {
  const { x, y } = Array.from({ length: 12 }, (_, i) => ({ x: stone.x + Math.cos(i * Math.PI / 6) * R * 1.62, y: stone.y + Math.sin(i * Math.PI / 6) * R * 1.62 }))
    .map((spot) => ({ ...spot, room: Math.min(9, ...others.filter((other) => other !== stone).map((other) => Math.hypot(other.x - spot.x, other.y - spot.y))) }))
    .reduce((best, spot) => (spot.room > best.room ? spot : best));
  soft(ctx, (path, extra) => path.arc(x + 0.02, y + 0.035, 0.18 + extra, 0, Math.PI * 2), 0.35, 0.05);
  disc(ctx, x, y, 0.2, INK.sun, INK.line, 0.03);
  ctx.save();
  ctx.translate(x, y); ctx.scale(0.01, 0.01);
  ctx.font = `900 32px ${TYPE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK.line;
  ctx.fillText(String(number), 0, 1.6);
  ctx.restore();
}
