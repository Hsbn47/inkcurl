// The ice and all that is painted in it: two houses, the lines, a halftone edge, and the frost that lies over the paint.
import { BACK_X, HALF_WIDTH, HOG_X, RINGS, TEE_TO_TEE } from '../physics/sheet-measures.js';
import { INK, disc } from './ink.js';
import { frost } from './ice-texture.js';
import { RISE } from './oblique-view.js';

const LEFT = -TEE_TO_TEE - 3.6, RIGHT = BACK_X + 1.9;
/** Each ring from its lit corner to its far one. */
const RING_INKS = [['#1fd3dc', '#009fb2'], ['#ffffff', '#e2eef7'], ['#0a7f8b', '#004d59'], ['#ffffff', '#e2eef7']];
/** The foam boards along the sheet, in metres. */
const BOARD = { high: 0.24, thick: 0.2 };

function paintHouse(ctx, x) {
  RINGS.forEach((radius, i) => {
    const fill = ctx.createLinearGradient(x - radius * 0.8, -radius * 0.65, x + radius * 0.8, radius * 0.65);
    RING_INKS[i].forEach((color, at) => fill.addColorStop(at, color));
    disc(ctx, x, 0, radius, fill, INK.line, 0.026);
    // A lit lip inside each line sets the ring down into the ice.
    ctx.strokeStyle = 'rgb(255 255 255 / 0.5)'; ctx.lineWidth = 0.02;
    ctx.beginPath(); ctx.arc(x, 0, radius - 0.026, Math.PI * 0.06, Math.PI * 0.82); ctx.stroke();
    ctx.strokeStyle = 'rgb(3 40 70 / 0.2)'; ctx.lineWidth = 0.034;
    ctx.beginPath(); ctx.arc(x, 0, radius - 0.03, Math.PI * 1.02, Math.PI * 1.86); ctx.stroke();
  });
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
      const y = side * (HALF_WIDTH - 0.05 - row * gap * 0.82) - (side > 0 ? BOARD.high * RISE : 0);
      ctx.moveTo(x + radius, y); ctx.arc(x, y, radius, 0, Math.PI * 2);
    }
  }
  ctx.fill();
}

/** The walkway beyond a board, striped at the slant of the score band. */
function paintWalkway(ctx, x, wide, y, tall) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, wide, tall); ctx.clip();
  ctx.fillStyle = INK.sun; ctx.fillRect(x, y, wide, tall); ctx.fillStyle = '#f9bd17'; ctx.beginPath();
  const lean = tall * 0.26;
  for (let at = Math.floor((x - lean) / 1.1) * 1.1; at < x + wide + lean; at += 1.1) { ctx.moveTo(at + lean, y); ctx.lineTo(at + lean + 0.5, y); ctx.lineTo(at + 0.5, y + tall); ctx.lineTo(at, y + tall); ctx.closePath(); }
  ctx.fill(); ctx.restore();
}

/** Two foam boards with a lit top and a dark side. The near one hides a little ice, as a board would. */
export function paintBoards(ctx, from, to) {
  const lean = BOARD.high * RISE, x = from - 1, wide = to - from + 2, far = -HALF_WIDTH - lean, near = HALF_WIDTH - lean;
  const slab = (color, y, tall) => { ctx.fillStyle = color; ctx.fillRect(x, y, wide, tall); };
  slab('rgb(9 48 92 / 0.2)', -HALF_WIDTH, 0.16);
  paintWalkway(ctx, x, wide, far - 14, 14); paintWalkway(ctx, x, wide, near + BOARD.thick, 14);
  for (const top of [far - BOARD.thick, near]) {
    slab('#fff0b8', top, BOARD.thick); slab('#0f3a78', top + BOARD.thick, lean); slab(INK.ring, top + BOARD.thick + lean * 0.36, lean * 0.26);
    for (const y of [top, top + BOARD.thick, top + BOARD.thick + lean]) slab(INK.line, y - 0.014, 0.028);
  }
  slab('rgb(150 92 0 / 0.3)', near + BOARD.thick + lean, 0.12);
}

/** Paint the part of the sheet between `from` and `to`, in metres. */
export function paintIce(ctx, from, to) {
  const start = Math.max(from, LEFT);
  ctx.fillStyle = INK.line; ctx.fillRect(from - 1, -HALF_WIDTH, to - from + 2, HALF_WIDTH * 2);
  ctx.fillStyle = INK.ice; ctx.fillRect(start - 1, -HALF_WIDTH, to - start + 2, HALF_WIDTH * 2);
  for (const tee of [0, -TEE_TO_TEE]) if (tee + 2 > from && tee - 2 < to) paintHouse(ctx, tee);
  paintLines(ctx);
  ctx.fillStyle = frost(ctx); ctx.fillRect(start - 1, -HALF_WIDTH, to - start + 2, HALF_WIDTH * 2);
  paintHalftone(ctx, start, to);
}

/** The lamp over the top left and the dusk at the far corner, in screen pixels. */
export function paintLight(ctx, width, height) {
  const glow = ctx.createRadialGradient(width * 0.2, height * 0.12, 0, width * 0.2, height * 0.12, width * 0.72);
  glow.addColorStop(0, 'rgb(255 255 255 / 0.26)'); glow.addColorStop(1, 'rgb(255 255 255 / 0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height);
  const dusk = ctx.createRadialGradient(width * 0.3, height * 0.25, width * 0.4, width * 0.3, height * 0.25, width);
  dusk.addColorStop(0, 'rgb(12 74 130 / 0)'); dusk.addColorStop(1, 'rgb(12 74 130 / 0.26)');
  ctx.fillStyle = dusk; ctx.fillRect(0, 0, width, height);
}
