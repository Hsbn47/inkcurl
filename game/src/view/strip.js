// The whole sheet in miniature, both houses in view. It turns round each end, as play does.
import { BACK_X, HALF_WIDTH, HOG_X, RELEASE, RINGS, STONE_RADIUS, TEE_TO_TEE } from '../physics/sheet.js';
import { INK, disc } from './ink.js';

const FROM = -TEE_TO_TEE - 2.6, TO = 2.6;

/** Draw the strip centred on `x` with its bottom edge at `bottom`. `aim` is the release being lined up, if any. */
export function paintStrip(ctx, { x, bottom, width }, { stones, mover, aim, flipped }) {
  const scale = width / (TO - FROM), tall = HALF_WIDTH * 2 * scale;
  ctx.save();
  ctx.translate(x, bottom - tall / 2); ctx.scale(flipped ? -scale : scale, scale); ctx.translate(-(FROM + TO) / 2, 0);
  ctx.fillStyle = INK.white; ctx.strokeStyle = INK.line; ctx.lineWidth = 4 / scale;
  ctx.beginPath(); ctx.rect(FROM, -HALF_WIDTH, TO - FROM, HALF_WIDTH * 2); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.clip();
  for (const tee of [0, -TEE_TO_TEE]) [INK.ring, INK.white, INK.deep, INK.white].forEach((color, i) => disc(ctx, tee, 0, RINGS[i], color));
  ctx.fillStyle = INK.line;
  for (const at of [HOG_X, -TEE_TO_TEE - HOG_X]) ctx.fillRect(at - 0.08, -HALF_WIDTH, 0.16, HALF_WIDTH * 2);
  for (const at of [0, BACK_X, -TEE_TO_TEE, -TEE_TO_TEE - BACK_X]) ctx.fillRect(at - 0.02, -HALF_WIDTH, 0.04, HALF_WIDTH * 2);
  if (aim) {
    const far = 7.5;
    ctx.strokeStyle = INK.line; ctx.lineWidth = 0.34; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(RELEASE.x, RELEASE.y); ctx.lineTo(RELEASE.x + far * Math.cos(aim.angle), RELEASE.y + far * Math.sin(aim.angle)); ctx.stroke();
    ctx.strokeStyle = INK.sun; ctx.lineWidth = 0.18; ctx.stroke();
  }
  for (const stone of [...stones, ...(mover ? [mover] : [])]) disc(ctx, stone.x, stone.y, STONE_RADIUS * 1.7, INK.team[stone.team], INK.line, 0.09);
  ctx.restore();
  ctx.restore();
}
