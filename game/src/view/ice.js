// The ice: a pale sheet, two houses, the lines, and a halftone edge. Colour sits a hair off its outline, like a two-ink print.
import { BACK_X, HALF_WIDTH, HOG_X, RINGS, TEE_TO_TEE } from '../physics/sheet.js';
import { INK, disc } from './ink.js';

const OFF_REGISTER = { x: 0.028, y: 0.022 };
const LEFT = -TEE_TO_TEE - 3.6, RIGHT = BACK_X + 1.9;
const RING_INKS = [INK.ring, INK.white, INK.deep, INK.white];

function paintHouse(ctx, x) {
  RINGS.forEach((radius, i) => disc(ctx, x + OFF_REGISTER.x, OFF_REGISTER.y, radius, RING_INKS[i]));
  RINGS.forEach((radius) => disc(ctx, x, 0, radius, null, INK.line, 0.022));
}

function paintLines(ctx) {
  ctx.strokeStyle = INK.line;
  const line = (x1, y1, x2, y2, width) => { ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  line(LEFT, 0, RIGHT, 0, 0.018);
  for (const [tee, side] of [[0, 1], [-TEE_TO_TEE, -1]]) {
    line(tee, -HALF_WIDTH, tee, HALF_WIDTH, 0.018);
    line(tee + side * BACK_X, -HALF_WIDTH, tee + side * BACK_X, HALF_WIDTH, 0.03);
    line(tee + side * HOG_X, -HALF_WIDTH, tee + side * HOG_X, HALF_WIDTH, 0.1);
  }
}

/** Dots that shrink away from each side board. */
function paintHalftone(ctx, from, to) {
  ctx.fillStyle = INK.ring;
  const gap = 0.13;
  ctx.beginPath();
  for (let row = 0; row < 4; row++) for (let i = Math.floor(from / gap); i <= to / gap; i++) {
    const radius = 0.052 - row * 0.012, x = (i + (row % 2) / 2) * gap;
    for (const side of [-1, 1]) {
      const y = side * (HALF_WIDTH - 0.05 - row * gap * 0.82);
      ctx.moveTo(x + radius, y); ctx.arc(x, y, radius, 0, Math.PI * 2);
    }
  }
  ctx.fill();
}

/** Faint skate-fine scratches, the same ones every time. */
function paintScratches(ctx, from, to) {
  ctx.strokeStyle = '#cdeef4'; ctx.lineWidth = 0.016; ctx.beginPath();
  for (let i = Math.floor(from * 5); i < to * 5; i++) {
    const wander = Math.sin(i * 12.9898) * 43758.5453, y = ((wander - Math.floor(wander)) * 2 - 1) * (HALF_WIDTH - 0.6);
    ctx.moveTo(i / 5, y); ctx.lineTo(i / 5 + 0.5 + (i % 3) * 0.22, y + Math.sin(i) * 0.05);
  }
  ctx.stroke();
}

/** Paint the part of the sheet between `from` and `to`, in metres. */
export function paintIce(ctx, from, to) {
  ctx.fillStyle = INK.line; ctx.fillRect(from - 1, -HALF_WIDTH - 9, to - from + 2, HALF_WIDTH * 2 + 18);
  ctx.fillStyle = INK.sun; ctx.fillRect(from - 1, -HALF_WIDTH - 9, to - from + 2, 8.88); ctx.fillRect(from - 1, HALF_WIDTH + 0.12, to - from + 2, 9);
  ctx.fillStyle = INK.ice; ctx.fillRect(Math.max(from, LEFT) - 1, -HALF_WIDTH, to - Math.max(from, LEFT) + 2, HALF_WIDTH * 2);
  paintScratches(ctx, Math.max(from, LEFT), to);
  for (const tee of [0, -TEE_TO_TEE]) if (tee + 2 > from && tee - 2 < to) paintHouse(ctx, tee);
  paintLines(ctx);
  paintHalftone(ctx, Math.max(from, LEFT), to);
}
