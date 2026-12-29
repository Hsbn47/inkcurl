// Two sweepers' brooms, one from each side. They scrub ahead of the stone while sweeping and stand clear when not.
import { STONE_RADIUS } from '../physics/sheet.js';
import { INK } from './ink.js';

const HANDLE = 1.75;

function paintBroom(ctx, head, lean, team) {
  ctx.save();
  ctx.translate(head.x, head.y); ctx.rotate(lean);
  const bar = (color, width, from, to) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(from, 0); ctx.lineTo(to, 0); ctx.stroke(); };
  ctx.lineCap = 'round';
  bar('rgb(11 33 70 / 0.18)', 0.09, 0.08, HANDLE);
  bar(INK.line, 0.105, 0, HANDLE); bar(INK.white, 0.058, 0, HANDLE);
  for (const at of [0.78, 1.22]) { bar(INK.line, 0.25, at, at + 0.13); bar(INK.team[team], 0.19, at, at + 0.13); }
  // The head: an ink pad with a yellow back.
  ctx.lineJoin = 'round'; ctx.fillStyle = INK.sun; ctx.strokeStyle = INK.line; ctx.lineWidth = 0.035;
  ctx.beginPath(); ctx.rect(-0.085, -0.21, 0.17, 0.42); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK.line; ctx.fillRect(-0.085, -0.21, 0.055, 0.42);
  ctx.restore();
}

/** `strength` is how hard the brush works, 0 to 1. `beat` is the clock that swings the heads. */
export function paintBrooms(ctx, stone, strength, beat) {
  const speed = Math.hypot(stone.vx, stone.vy) || 1, ahead = { x: stone.vx / speed, y: stone.vy / speed }, across = { x: -ahead.y, y: ahead.x };
  const clear = (1 - strength) * 0.75;
  if (strength > 0.05) {
    ctx.strokeStyle = `rgb(255 255 255 / ${0.95 * strength})`; ctx.lineWidth = 0.42; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(stone.x + ahead.x * 0.2, stone.y + ahead.y * 0.2); ctx.lineTo(stone.x + ahead.x * 0.95, stone.y + ahead.y * 0.95); ctx.stroke();
    ctx.strokeStyle = `rgb(0 190 203 / ${0.75 * strength})`; ctx.lineWidth = 0.035;
    for (const at of [-0.16, 0.16]) {
      ctx.beginPath(); ctx.moveTo(stone.x + ahead.x * 0.3 + across.x * at, stone.y + ahead.y * 0.3 + across.y * at);
      ctx.lineTo(stone.x + ahead.x * 1.05 + across.x * at, stone.y + ahead.y * 1.05 + across.y * at); ctx.stroke();
    }
  }
  for (const [side, reach] of [[-1, 0.34], [1, 0.62]]) {
    const swing = Math.sin(beat * 24 + side) * 0.13 * strength + side * clear;
    const head = { x: stone.x + ahead.x * (STONE_RADIUS + reach) + across.x * swing, y: stone.y + ahead.y * (STONE_RADIUS + reach) + across.y * swing };
    paintBroom(ctx, head, Math.atan2(ahead.y, ahead.x) + side * 1.02, stone.team);
  }
}
