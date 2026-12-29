// One stone: a granite wheel with a team cap and a handle that stands clear of it. Red wears one stripe, blue wears two.
import { STONE_RADIUS as R } from '../physics/sheet-measures.js';
import { INK, TONES, disc } from './ink.js';
import { granite } from './ice-texture.js';
import { dome, limb } from './oblique-view.js';

/** Where the parts sit up the screen from the stone's true spot. Its widest band stays on that spot, so touching stones touch. */
const FOOT = 0.055, TOP = -0.05, CAP = -0.07, GRIP = -0.128;

function shadow(ctx) {
  const fall = ctx.createLinearGradient(0, FOOT, 0.27, FOOT + 0.22);
  fall.addColorStop(0, 'rgb(6 34 74 / 0.62)'); fall.addColorStop(0.45, 'rgb(6 34 74 / 0.4)'); fall.addColorStop(1, 'rgb(6 34 74 / 0.02)');
  ctx.fillStyle = fall; ctx.beginPath(); limb(ctx, { x: 0.01, y: FOOT + 0.02 }, R * 0.95, { x: 0.22, y: FOOT + 0.17 }, R * 0.9); ctx.fill();
}

function body(ctx) {
  const shape = () => { limb(ctx, { x: 0, y: FOOT }, R * 0.82, { x: 0, y: 0 }, R - 0.012); limb(ctx, { x: 0, y: 0 }, R - 0.012, { x: 0, y: TOP }, R * 0.9); };
  const side = ctx.createLinearGradient(-R, -R * 0.6, R * 0.8, R * 1.1);
  TONES.granite.forEach((color, i) => side.addColorStop([0.08, 0.5, 0.95][i], color));
  ctx.beginPath(); shape();
  ctx.lineJoin = 'round'; ctx.strokeStyle = INK.line; ctx.lineWidth = 0.034; ctx.stroke();
  ctx.fillStyle = side; ctx.fill(); ctx.fillStyle = granite(ctx); ctx.fill();
  // The worn band round the waist catches the light.
  ctx.strokeStyle = 'rgb(255 255 255 / 0.5)'; ctx.lineWidth = 0.024; ctx.beginPath(); ctx.arc(0, 0.012, R - 0.034, Math.PI * 0.3, Math.PI * 0.94); ctx.stroke();
  disc(ctx, 0, TOP, R * 0.86, 'rgb(255 255 255 / 0.34)', 'rgb(11 33 70 / 0.4)', 0.01);
}

function cap(ctx, team, turn) {
  const radius = R * 0.78, tones = TONES.team[team];
  disc(ctx, 0, CAP + 0.026, radius, tones[2], INK.line, 0.022);
  disc(ctx, 0, CAP, radius, dome(ctx, { x: 0, y: CAP }, radius, tones));
  ctx.save();
  ctx.beginPath(); ctx.arc(0, CAP, radius, 0, Math.PI * 2); ctx.clip();
  ctx.translate(0, CAP); ctx.rotate(turn); ctx.fillStyle = INK.white;
  for (const at of team ? [-0.07, 0.07] : [0]) ctx.fillRect(-R, at - (team ? 0.018 : 0.034), R * 2, team ? 0.036 : 0.068);
  ctx.restore();
}

/** A gooseneck: it rises from the middle of the cap and runs out to the rim. */
function handle(ctx, team, turn) {
  const way = { x: Math.cos(turn), y: Math.sin(turn) }, at = (out, y) => ({ x: way.x * out, y: way.y * out + y });
  const [lit, plain, dark] = TONES.team[team], line = (color, width, dx, dy, from, to) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(from.x + dx, from.y + dy); ctx.lineTo(to.x + dx, to.y + dy); ctx.stroke();
  };
  const root = at(-0.05, CAP), neck = at(-0.05, GRIP), end = at(R * 0.68, GRIP);
  ctx.lineCap = 'round';
  line('rgb(5 20 48 / 0.42)', 0.08, 0.035, 0.04, root, at(R * 0.6, CAP));
  for (const [color, width] of [[INK.line, 0.112], [dark, 0.074]]) { line(color, width, 0, 0, root, neck); line(color, width, 0, 0, neck, end); }
  line(plain, 0.06, -0.004, -0.007, neck, end); line(lit, 0.018, -0.008, -0.018, neck, end);
}

export function paintStone(ctx, { x, y, team, turn }) {
  ctx.save();
  ctx.translate(x, y);
  shadow(ctx); body(ctx); cap(ctx, team, turn); handle(ctx, team, turn);
  ctx.restore();
}

/** The ring on the ice round a stone that counts. It goes down before the stone does. */
export function paintHalo(ctx, { x, y }) {
  disc(ctx, x, y + 0.012, R + 0.085, INK.sun, INK.line, 0.034);
}

/** Its count, on a badge at the edge, on the side with most room, so the cap and handle stay in view. */
export function paintCount(ctx, stone, number, font, others) {
  const { x, y } = Array.from({ length: 12 }, (_, i) => ({ x: stone.x + Math.cos(i * Math.PI / 6) * R * 1.62, y: stone.y + Math.sin(i * Math.PI / 6) * R * 1.62 }))
    .map((spot) => ({ ...spot, room: Math.min(9, ...others.filter((other) => other !== stone).map((other) => Math.hypot(other.x - spot.x, other.y - spot.y))) }))
    .reduce((best, spot) => (spot.room > best.room ? spot : best));
  disc(ctx, x + 0.03, y + 0.045, 0.21, 'rgb(6 34 74 / 0.4)');
  disc(ctx, x, y, 0.21, INK.sun, INK.line, 0.045);
  ctx.save();
  ctx.translate(x, y); ctx.scale(0.01, 0.01);
  ctx.font = `900 34px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK.line;
  ctx.fillText(String(number), 0, 1.6);
  ctx.restore();
}
