// Stones knocking into stones: equal weights, a lively granite bounce, and no overlap left behind.
import { STONE_RADIUS } from './sheet-measures.js';

const BOUNCE = 0.9;
/** Spin a struck or striking stone keeps. */
const SPIN_KEPT = 0.25;

/** Settle every touching pair. Returns the knocks, each with its place, its two stones and how hard they closed. */
export function resolveContacts(stones) {
  const knocks = [];
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
    const a = stones[i], b = stones[j];
    if (!a.moving && !b.moving) continue;
    const dx = b.x - a.x, dy = b.y - a.y, gap = Math.hypot(dx, dy);
    if (gap >= STONE_RADIUS * 2 || gap === 0) continue;
    const nx = dx / gap, ny = dy / gap, overlap = STONE_RADIUS * 2 - gap;
    a.x -= nx * overlap / 2; a.y -= ny * overlap / 2;
    b.x += nx * overlap / 2; b.y += ny * overlap / 2;
    const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (closing <= 0) continue;
    const push = closing * (1 + BOUNCE) / 2;
    a.vx -= push * nx; a.vy -= push * ny;
    b.vx += push * nx; b.vy += push * ny;
    for (const stone of [a, b]) Object.assign(stone, { moving: true, handle: stone.handle * SPIN_KEPT, touched: true });
    knocks.push({ x: a.x + nx * STONE_RADIUS, y: a.y + ny * STONE_RADIUS, a: a.id, b: b.id, closing });
  }
  return knocks;
}
