// The ice and all that is painted under it: two houses and the lines, then the pebble, the lamps it mirrors, and frost along the boards.
import { BACK_X, HALF_WIDTH, HOG_X, RINGS, TEE_TO_TEE } from '../physics/sheet-measures.js';
import { INK, TYPE, disc } from './ink.js';
import { frost } from './ice-texture.js';
import { stamp } from './oblique-view.js';

const LEFT = -TEE_TO_TEE - 3.6;
export const RIGHT = BACK_X + 1.9;
/** Each ring from its lit corner to its far one. */
const RING_INKS = [['#35cde4', '#0a9dbf'], ['#ffffff', '#dfeef7'], ['#2a7fa6', '#0d4a78'], ['#ffffff', '#e6f2f9']];
/** From one strip lamp in the roof to the next, in metres. */
const LAMPS = 3.4;

function paintHouse(ctx, x) {
  RINGS.forEach((radius, i) => {
    const fill = ctx.createLinearGradient(x - radius * 0.8, -radius * 0.7, x + radius * 0.8, radius * 0.7);
    RING_INKS[i].forEach((color, at) => fill.addColorStop(at, color));
    disc(ctx, x, 0, radius, fill, 'rgb(20 44 71 / 0.4)', 0.016);
  });
}

function paintLines(ctx) {
  const line = (x1, y1, x2, y2, width, color) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  const thin = 'rgb(20 44 71 / 0.55)';
  line(LEFT, 0, RIGHT, 0, 0.018, thin);
  for (const [tee, side] of [[0, 1], [-TEE_TO_TEE, -1]]) {
    line(tee, -HALF_WIDTH, tee, HALF_WIDTH, 0.018, thin);
    line(tee + side * BACK_X, -HALF_WIDTH, tee + side * BACK_X, HALF_WIDTH, 0.03, thin);
    line(tee + side * HOG_X, -HALF_WIDTH, tee + side * HOG_X, HALF_WIDTH, 0.1, 'rgb(20 44 71 / 0.62)');
    // The hack the throwers push off from, at the end of the centre line.
    ctx.fillStyle = INK.line; for (const y of [-0.21, 0.07]) { ctx.beginPath(); ctx.roundRect(tee + side * 3.64 - 0.09, y, 0.18, 0.14, 0.03); ctx.fill(); }
  }
}

/** The name under the ice, round `x`, `y` and `wide` metres long. */
export function paintName(ctx, x, y, wide) {
  ctx.save(); ctx.translate(x, y); ctx.transform(1, 0, -0.16, 1, 0, 0); ctx.scale(0.01, 0.01);
  ctx.font = `900 100px ${TYPE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const size = wide * 100 / ctx.measureText('INKCURL').width; ctx.scale(size, size);
  ctx.fillStyle = 'rgb(38 112 168 / 0.5)'; ctx.fillText('INKCURL', 0, 0); ctx.restore();
}

/** The roof lamps as the wet ice mirrors them: long, soft and pale, over the paint. */
function paintMirror(ctx, from, to) {
  for (let i = Math.floor(from / LAMPS); i <= Math.ceil(to / LAMPS); i++) {
    const x = (i + 0.35) * LAMPS;
    ctx.save(); ctx.translate(x, -0.3); ctx.transform(1, 0, -0.16, 1, 0, 0); ctx.scale(0.62, HALF_WIDTH * 1.08);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [at, white] of [[0, 0.5], [0.35, 0.34], [0.7, 0.1], [1, 0]]) glow.addColorStop(at, `rgb(255 255 255 / ${white})`);
    ctx.fillStyle = glow; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
  }
}

/** Paint the part of the sheet between `from` and `to`, in metres. */
export function paintIce(ctx, from, to) {
  const start = Math.max(from, LEFT) - 1, wide = to - start + 1, sheet = (fill) => { ctx.fillStyle = fill; ctx.fillRect(start, -HALF_WIDTH, wide, HALF_WIDTH * 2); };
  ctx.fillStyle = INK.back; ctx.fillRect(from - 1, -HALF_WIDTH, to - from + 2, HALF_WIDTH * 2);
  sheet(INK.ice);
  for (const tee of [0, -TEE_TO_TEE]) if (tee + 2 > from && tee - 2 < to) paintHouse(ctx, tee);
  paintName(ctx, 4.1 - TEE_TO_TEE, 1.22, 3.7); paintLines(ctx);
  // The paint lies under a skin of ice, so everything over it is a little paler and bluer.
  sheet('rgb(214 236 247 / 0.08)');
  paintMirror(ctx, from, to);
  sheet(frost(ctx));
  const edge = ctx.createLinearGradient(0, -HALF_WIDTH, 0, HALF_WIDTH);
  for (const [at, color] of [[0, 'rgb(70 122 160 / 0.62)'], [0.03, 'rgb(96 152 188 / 0.4)'], [0.1, 'rgb(150 196 220 / 0.2)'], [0.24, 'rgb(179 212 229 / 0)'], [0.72, 'rgb(179 212 229 / 0)'], [1, 'rgb(120 172 204 / 0.42)']]) edge.addColorStop(at, color);
  sheet(edge);
}

const whole = stamp({ left: LEFT - 1, top: -HALF_WIDTH, wide: RIGHT - LEFT + 2, tall: HALF_WIDTH * 2 }, (pen) => paintIce(pen, LEFT - 1, RIGHT + 1));
/** The same ice while the camera moves: one finished picture of the whole sheet, unless the screen is so dense that it would grow too large. */
export function paintMovingIce(ctx, from, to) {
  if (ctx.getTransform().a > 256 || from < LEFT - 1 || to > RIGHT + 1) paintIce(ctx, from, to); else whole(ctx);
}

let light = null;
/** The key lamp over the top left and the dusk at the far corner, in screen pixels. Painted once for each window size. */
export function paintLight(ctx, width, height) {
  if (light?.width !== width || light.height !== height) {
    light = document.createElement('canvas'); light.width = width; light.height = height;
    const pen = light.getContext('2d'), wash = (x, y, from, to, stops) => { const fill = pen.createRadialGradient(width * x, height * y, width * from, width * x, height * y, width * to); stops.forEach((color, at) => fill.addColorStop(at, color)); pen.fillStyle = fill; pen.fillRect(0, 0, width, height); };
    wash(0.24, 0.2, 0, 0.7, ['rgb(255 255 255 / 0.24)', 'rgb(255 255 255 / 0)']);
    wash(0.36, 0.36, 0.42, 0.98, ['rgb(20 62 104 / 0)', 'rgb(20 62 104 / 0.3)']);
  }
  ctx.drawImage(light, 0, 0, width, height);
}
