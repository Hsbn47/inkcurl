// One stone from above: granite, a team cap, and a U handle. Red wears one stripe, blue wears two.
import { STONE_RADIUS as R } from '../physics/sheet.js';
import { INK, disc } from './ink.js';

export function paintStone(ctx, stone) {
  ctx.save();
  ctx.translate(stone.x, stone.y);
  disc(ctx, 0.05, 0.06, R, 'rgb(11 33 70 / 0.26)');
  disc(ctx, 0, 0, R - 0.012, INK.granite, INK.line, 0.026);
  ctx.strokeStyle = INK.graniteLight; ctx.lineWidth = 0.028;
  ctx.beginPath(); ctx.arc(0, 0, R - 0.042, Math.PI * 0.95, Math.PI * 1.65); ctx.stroke();
  ctx.rotate(stone.turn);
  disc(ctx, 0, 0, R * 0.7, INK.team[stone.team], INK.line, 0.02);
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, R * 0.66, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = INK.white;
  for (const at of stone.team ? [-0.052, 0.052] : [0]) ctx.fillRect(-R, at - (stone.team ? 0.019 : 0.034), R * 2, stone.team ? 0.038 : 0.068);
  ctx.restore();
  // The handle: a short U standing on the cap.
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [color, width] of [[INK.line, 0.074], [INK.team[stone.team], 0.04]]) {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R * 0.86, 0); ctx.stroke();
  }
  disc(ctx, 0, 0, 0.03, INK.white, INK.line, 0.016);
  ctx.restore();
}

/** An empty outline where a stone left play. */
export function paintGone(ctx, stone) {
  ctx.setLineDash([0.09, 0.06]);
  disc(ctx, stone.x, stone.y, R, 'rgb(255 255 255 / 0.75)', INK.team[stone.team], 0.045);
  ctx.setLineDash([]);
}

/** The count on a scoring stone. */
export function paintCount(ctx, stone, number, font) {
  disc(ctx, stone.x, stone.y, R + 0.055, null, INK.line, 0.11);
  disc(ctx, stone.x, stone.y, R + 0.055, null, INK.sun, 0.07);
  disc(ctx, stone.x, stone.y, R, INK.team[stone.team], INK.line, 0.026);
  ctx.save();
  ctx.translate(stone.x, stone.y); ctx.scale(0.01, 0.01);
  ctx.font = `900 30px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK.white;
  ctx.fillText(String(number), 0, 1.6);
  ctx.restore();
}
