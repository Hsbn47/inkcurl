// The hall round the sheet: yellow boards, thick glass, the team corner with its stone rack and brooms, and stands full of people. One bay is built, lit and drawn once, then repeated.
import { HALF_WIDTH } from '../physics/sheet-measures.js';
import { TYPE } from '../view/ink.js';
import { RISE, stamp } from '../view/oblique-view.js';
import { Clay, ink, read, through } from './clay.js';
import { theLamps } from './lamps.js';
import { kitOf } from './people.js';
import { stoneShape } from './stone-model.js';

/** Things that stand are drawn this much less deep and high than wide, which is how a slanted camera sees them. */
export const LEAN = 0.78;
const BAY = 12, HIGH = 5.6, BOARD = 0.66, GLASS = 0.5, CORNER = 4.3;
const NAVY = ink('#17305c', 0.2), STEEL = ink('#b9c9d8', 0.75), CYAN = ink('#12a5c6', 0.35), SUN = ink('#ffc21f', 0.45), WHITE = ink('#f4f8fc', 0.4), WOOD = ink('#d69a55', 0.35);
const COATS = ['#e5302d', '#1f5df0', '#ffc21f', '#27b9d8', '#f4f8fc', '#1c2f55', '#ef7d2e', '#5a6f96'].map((hex) => ink(hex, 0.12)), SKINS = ['#f4bd92', '#d99768', '#9a5f3c', '#f7cba6'].map((hex) => ink(hex, 0.25)), HAIR = ['#2b1a16', '#7a4524', '#d9a441', '#c4652a', '#3b3f4a'].map((hex) => ink(hex, 0.3));
const LEGS = ['#1c2f55', '#39455c', '#5a4636', '#24456f'].map((hex) => ink(hex, 0.12));
const box = (clay, x0, x1, y0, y1, z0, z1, color, round = 0.02) => clay.brick([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], color, { round, bend: 1 });
/** The same number for the same seat, every time. */
const draw = (seed) => { const v = Math.sin(seed * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

/** Ways to sit and stand in the stands: where each hand and elbow goes, for the left side (-1) and the right (1), from the seat up. */
const MOODS = [
  { hand: (s) => [s * 0.12, 0.26, 0.12], elbow: (s) => [s * 0.25, 0.12, 0.24] },
  { hand: (s) => [s * 0.045, 0.27, 0.42], elbow: (s) => [s * 0.25, 0.12, 0.24] },
  { hand: (s) => [s * 0.24, 0.1, 0.94 + s * 0.05], elbow: (s) => [s * 0.31, 0.05, 0.6], up: 0.1 },
  { hand: (s) => (s > 0 ? [0.26, 0.12, 1.0] : [-0.06, 0.2, 0.3]), elbow: (s) => (s > 0 ? [0.33, 0.06, 0.62] : [-0.26, 0.08, 0.24]), holds: 'bell' },
  { hand: (s) => (s > 0 ? [0.12, 0.24, 0.4] : [-0.13, 0.26, 0.1]), elbow: (s) => [s * 0.25, 0.1, 0.2], holds: 'mug' },
  { hand: (s) => [s * 0.27, 0.14, 0.86], elbow: (s) => [s * 0.33, 0.08, 0.52], holds: 'scarf', up: 0.06 },
  { hand: (s) => (s < 0 ? [-0.28, 0.1, 0.92] : [0.1, 0.26, 0.14]), elbow: (s) => (s < 0 ? [-0.32, 0.05, 0.58] : [0.25, 0.12, 0.24]), holds: 'flag' },
];
/** Someone in the stands. Each seat draws its own build, coat, headwear, hair, face and mood, and children sit lower. */
function fan(clay, x, y, z, seed) {
  const pick = (list, k) => list[Math.floor(draw(seed + k) * list.length)], coat = pick(COATS, 1), trim = pick(COATS, 2), skin = pick(SKINS, 3), hair = pick(HAIR, 4), mood = pick(MOODS, 5), cut = Math.floor(draw(seed + 9) * 4), wear = Math.floor(draw(seed + 8) * 6);
  const size = draw(seed + 10) < 0.16 ? 0.74 : 0.94 + draw(seed + 11) * 0.14, wide = 0.9 + draw(seed + 12) * 0.28, lean = (draw(seed + 6) - 0.5) * 0.16, up = mood.up ?? 0;
  const at = (dx, dy, dz) => [x + (dx + lean * Math.max(0, dz) * 1.4) * size, y + dy * size, z + (dz + up) * size], sized = (list) => list.map((v) => v * size), heart = at(0, 0.04, 0.66), rib = [0.17, 0.19, 0.185, 0.19, 0.2, 0.17, 0.09, 0.06];
  // Coats: plain, in two halves, with a band across, or quilted.
  clay.limb(through(at(0, 0, -0.02), at(0, 0, 0.22), at(0, 0.02, 0.5)), 9, 14, (t) => { const r = read(rib, t) * size * (cut === 3 ? 1.04 + 0.07 * Math.sin(t * 28) : 1); return [r * wide, r * 0.78]; },
    (t, a) => (Math.abs(a - 0.25) < 0.04 ? NAVY : cut === 1 && a > 0.25 && a < 0.75 ? trim : cut === 2 && t > 0.42 && t < 0.62 ? trim : coat), [1, 0, 0]);
  clay.limb(through(at(0, 0.02, 0.44), at(0, 0.02, 0.53)), 3, 12, (t) => { const r = (0.1 + 0.03 * Math.sin(t * Math.PI)) * size; return [r, r]; }, trim, [1, 0, 0]);
  if (cut !== 3) clay.limb(through(at(0.06, 0.13, 0.46), at(0.08, 0.19, 0.34), at(0.07, 0.19, 0.18)), 4, 6, () => sized([0.036, 0.018]), (t) => (t > 0.5 && t < 0.75 ? WHITE : trim), [1, 0, 0]);
  clay.egg(heart, sized([0.128, 0.132, 0.148]), skin, undefined, 9, 14);
  clay.egg(at(0, 0.17, 0.645), sized([0.02, 0.022, 0.018]), skin, undefined, 4, 6);
  for (const s of [-1, 1]) {
    clay.egg(at(s * 0.047, 0.16, 0.672), sized([0.017, 0.012, 0.024]), ink('#14203a', 0.8), undefined, 4, 6);
    const hand = at(...mood.hand(s)), root = at(s * 0.17 * wide, 0.03, 0.42);
    clay.limb(through(root, at(...mood.elbow(s)), hand), 7, 8, (t) => sized([0.06 - 0.012 * t, 0.06 - 0.012 * t]), cut === 1 && s < 0 ? trim : coat, [0, 1, 0.1]);
    clay.egg(hand, sized([0.05, 0.05, 0.05]), trim, undefined, 5, 7);
    clay.limb(through(at(s * 0.09, 0.05, 0.02 - up), at(s * 0.1, 0.3, 0.03 - up), at(s * 0.1, 0.32, -0.24 - up)), 6, 7, () => sized([0.068, 0.066]), LEGS[Math.floor(draw(seed + 13) * LEGS.length)], [1, 0, 0]);
  }
  if (mood.up) clay.egg(at(0, 0.165, 0.605), sized([0.034, 0.014, 0.026]), ink('#5c1420', 0.2), undefined, 4, 8);
  // On the head: a bobble hat, a plain beanie, a cap with a peak, ear muffs, long hair, or a bun.
  const dome = (low, tall, color, r = 0.146) => clay.limb((t) => at(0, 0.028, low + t * tall), 6, 14, (t) => { const w = r * size * Math.sqrt(1 - t ** 2.2); return [w, w]; }, color, [1, 0, 0]);
  if (wear < 3) {
    dome(0.705, 0.15, (t) => (t < 0.3 ? trim : wear === 1 && t > 0.5 && t < 0.72 ? WHITE : coat));
    if (wear === 0) clay.egg(at(0, 0.028, 0.875), sized([0.045, 0.045, 0.045]), trim, undefined, 5, 8);
    if (wear === 2) clay.brick(at(0, 0.2, 0.715), sized([0.1, 0.075, 0.012]), trim, { round: 0.01, bend: 2 });
  } else {
    dome(0.672, 0.16, hair); clay.egg(at(0, -0.005, 0.66), sized([0.142, 0.115, 0.14]), hair, undefined, 6, 10);
    if (wear === 3) for (const s of [-1, 1]) clay.egg(at(s * 0.142, 0.04, 0.66), sized([0.034, 0.054, 0.058]), trim, undefined, 5, 8);
    if (wear === 4) for (const s of [-1, 1]) clay.limb(through(at(s * 0.1, 0.02, 0.72), at(s * 0.15, 0.03, 0.56), at(s * 0.14, 0.08, 0.38)), 5, 7, (t) => sized([0.055 - 0.02 * t, 0.05 - 0.02 * t]), hair, [0, 1, 0]);
    if (wear === 5) clay.egg(at(0, 0, 0.86), sized([0.062, 0.062, 0.056]), hair, undefined, 5, 8);
  }
  const [px, py, pz] = at(...mood.hand(mood.holds === 'flag' ? -1 : 1));
  if (mood.holds === 'bell') clay.lathe([px, py, pz + 0.04], [[0, 0], [0.055, 0], [0.05, 0.03], [0.034, 0.1], [0, 0.11]], 8, SUN);
  if (mood.holds === 'mug') clay.lathe([px, py + 0.02, pz + 0.02], [[0, 0], [0.034, 0], [0.04, 0.09], [0, 0.085]], 8, WHITE);
  if (mood.holds === 'scarf') { const [lx, ly, lz] = at(...mood.hand(-1)); for (let i = 0; i < 6; i++) box(clay, lx + (px - lx) * i / 6, lx + (px - lx) * (i + 1) / 6, ly - 0.012, ly + 0.012, lz - 0.075, lz + 0.05, i % 2 ? WHITE : trim, 0.006); }
  if (mood.holds === 'flag') { clay.limb(through([px, py, pz - 0.08], [px, py, pz + 0.42]), 2, 5, () => [0.011, 0.011], WHITE, [1, 0, 0]); clay.grid(3, 6, (i, j) => [px + j * 0.055, py + 0.03 * Math.sin(j * 1.3), pz + 0.2 + i * 0.07 + 0.015 * Math.sin(j)], (i) => (i === 1 ? WHITE : trim), () => [0, 0.9, 0.3]); }
}

/** Boards and the steel that holds the glass, along the whole bay. */
function boards(clay) {
  for (let x = 0; x < BAY; x += 2) box(clay, x + 0.012, x + 1.988, -0.16, 0, 0.09, BOARD - 0.05, x % 4 ? NAVY : SUN, 0.02);
  box(clay, 0, BAY, -0.17, 0.016, 0, 0.1, NAVY, 0.01); box(clay, 0, BAY, -0.18, 0.022, BOARD - 0.055, BOARD, CYAN, 0.018);
  for (let x = 0; x <= BAY; x += 2) { box(clay, x - 0.035, x + 0.035, -0.125, -0.045, BOARD, BOARD + GLASS + 0.04, STEEL, 0.02); box(clay, x - 0.06, x + 0.06, -0.15, -0.02, BOARD, BOARD + 0.05, STEEL, 0.015); }
  // The cut edge of thick glass is the part that shows: bright and a little green.
  const edge = ink('#c8f7f4', 0.9);
  for (let x = 0; x < BAY; x += 2) { box(clay, x + 0.045, x + 1.955, -0.11, -0.06, BOARD + GLASS - 0.022, BOARD + GLASS, edge, 0.008); for (const at of [x + 0.045, x + 1.94]) box(clay, at, at + 0.015, -0.11, -0.06, BOARD, BOARD + GLASS, edge, 0.004); }
}

const panes = () => { const clay = new Clay(), pane = ink('#9fdcee', 0.95); for (let x = 0; x < BAY; x += 2) box(clay, x + 0.05, x + 1.95, -0.11, -0.06, BOARD, BOARD + GLASS, pane, 0.008); return clay; };

/** Where the teams keep their things: a rack of stones, brooms, a bench with bags and bottles, and a wall with their colours. */
function corner(clay) {
  const wall = -1.62;
  box(clay, 0, CORNER, wall - 0.2, -0.17, -0.1, 0.0, ink('#3f5f8c', 0.2), 0.01); box(clay, 0, CORNER, wall - 0.16, wall, 0, 2.1, ink('#21427a', 0.25), 0.02); box(clay, 0, CORNER, wall - 0.02, wall + 0.03, 1.98, 2.1, CYAN);
  // Eight stones on two shelves.
  const [left, right] = [0.45, 2.15];
  for (const x of [left, right]) for (const y of [-1.42, -0.72]) box(clay, x - 0.03, x + 0.03, y - 0.03, y + 0.03, 0, y < -1 ? 1.02 : 0.62, STEEL);
  for (const [shelf, y] of [[0.24, -0.86], [0.66, -1.28]]) {
    box(clay, left - 0.06, right + 0.06, y - 0.24, y + 0.24, shelf - 0.05, shelf, WOOD, 0.015); box(clay, left - 0.06, right + 0.06, y + 0.22, y + 0.25, shelf - 0.06, shelf + 0.05, STEEL, 0.01);
    for (let i = 0; i < 4; i++) clay.take(stoneShape((i + (y < -1 ? 1 : 0)) % 2, 18), [left + 0.2 + i * 0.435, y, shelf], 0.82, -0.5 + i * 0.3);
  }
  // Brooms on the wall, heads up.
  box(clay, 2.42, 3.02, wall, wall + 0.09, 0.62, 0.7, STEEL); box(clay, 2.42, 3.02, wall, wall + 0.09, 1.28, 1.36, STEEL);
  for (let i = 0; i < 3; i++) { const x = 2.53 + i * 0.19; clay.limb(through([x, wall + 0.11, 0.2], [x, wall + 0.11, 1.5]), 3, 8, () => [0.02, 0.02], WHITE, [1, 0, 0]); clay.brick([x, wall + 0.13, 1.56], [0.075, 0.05, 0.15], [SUN, ink(kitOf(0).coat, 0.4), ink(kitOf(1).coat, 0.4)][i], { round: 0.03 }); }
  // A bench with two bags, a towel and bottles.
  box(clay, 2.4, 4.1, -1.02, -0.6, 0.3, 0.36, WOOD, 0.02); for (const x of [2.55, 3.95]) box(clay, x - 0.03, x + 0.03, -0.96, -0.66, 0, 0.3, STEEL);
  for (const [x, color] of [[2.8, kitOf(0).coat], [3.44, kitOf(1).coat]]) {
    clay.egg([x, -0.82, 0.5], [0.28, 0.17, 0.16], ink(color, 0.3), undefined, 8, 14); box(clay, x - 0.045, x + 0.045, -1, -0.64, 0.37, 0.668, WHITE, 0.03);
    clay.limb(through([x - 0.13, -0.82, 0.62], [x, -0.82, 0.8], [x + 0.13, -0.82, 0.62]), 8, 6, () => [0.016, 0.016], NAVY, [0, 1, 0]);
  }
  for (const [x, y, color] of [[3.82, -0.74, CYAN], [3.95, -0.84, SUN], [3.83, -0.92, WHITE]]) clay.lathe([x, y, 0.36], [[0, 0], [0.045, 0], [0.047, 0.15], [0.02, 0.19], [0.022, 0.23], [0, 0.23]], 10, (i) => (i > 2 ? NAVY : color));
}

/** The electronic board stands on two legs before the stair: its middle, half its width, and where its face starts and ends in height. */
const SCREEN = { x: 8.47, half: 0.98, low: 1.3, high: 2.16, y: -0.3 };
function screen(clay) {
  const { x, half, low, high, y } = SCREEN;
  for (const s of [-1, 1]) box(clay, x + s * (half - 0.16) - 0.035, x + s * (half - 0.16) + 0.035, y - 0.1, y - 0.03, 0, low, STEEL, 0.015);
  box(clay, x - half - 0.05, x + half + 0.05, y - 0.13, y, low - 0.05, high + 0.05, ink('#0d1c36', 0.6), 0.03); box(clay, x - half - 0.05, x + half + 0.05, y - 0.14, y + 0.012, high + 0.05, high + 0.085, CYAN, 0.012);
}

/** Rows of seats that climb away from the ice, with a stair through them. */
function stands(clay) {
  const [from, to] = [CORNER + 0.12, BAY - 0.12], stair = [8.1, 8.85];
  for (let row = 0; row < 6; row++) {
    const front = -0.42 - row * 0.66, floor = 0.16 + row * 0.36, shade = ink(row % 2 ? '#2b4c86' : '#325693', 0.15);
    box(clay, from, to, front - 0.9, front, floor - 0.7, floor, shade, 0.01); box(clay, from, to, front - 0.05, front + 0.008, floor - 0.05, floor + 0.006, row ? WHITE : CYAN, 0.01);
    for (let i = row ? 0 : 1; i < 2; i++) box(clay, ...stair, front + 0.1 - i * 0.28, front + 0.36 - i * 0.28, floor - 0.4, floor - 0.16 + i * 0.16, i ? ink('#8fa9c9', 0.2) : SUN, 0.01);
    for (let k = 0, x = from + 0.34; x < to - 0.2; x += 0.5, k++) {
      if (x > stair[0] - 0.26 && x < stair[1] + 0.26) continue;
      const seed = row * 31 + k * 7.3, block = ink(['#e5302d', '#ffc21f', '#1f5df0', '#27b9d8'][Math.floor((x - from) / 1.9 + row) % 4], 0.35), y = front - 0.36;
      box(clay, x - 0.2, x + 0.2, y - 0.16, y + 0.18, floor + 0.2, floor + 0.26, block, 0.03); box(clay, x - 0.2, x + 0.2, y - 0.23, y - 0.17, floor + 0.22, floor + 0.62, block, 0.03);
      if (draw(seed) > 0.14) fan(clay, x, y, floor + 0.27, seed);
    }
  }
}

/** What carries the roof: a braced post on each side of the stands, with a pennant. */
function posts(clay) {
  for (const [x, team] of [[CORNER, 1], [0, 0], [BAY, 0]]) {
    for (const [dx, dy] of [[-0.09, 0], [0.09, 0], [-0.09, -0.18], [0.09, -0.18]]) box(clay, x + dx - 0.022, x + dx + 0.022, -0.3 + dy - 0.022, -0.3 + dy + 0.022, 0, 5.4, STEEL, 0.012);
    for (let i = 0; i < 18; i++) { const up = i * 0.3, s = i % 2 ? 1 : -1; clay.limb(through([x - 0.09 * s, -0.3, up], [x + 0.09 * s, -0.3, up + 0.3]), 3, 5, () => [0.012, 0.012], STEEL, [0, 1, 0]); }
    box(clay, x - 0.17, x + 0.17, -0.26, -0.235, 1.9, 3, ink(kitOf(team).coat, 0.2), 0.01); box(clay, x - 0.17, x + 0.17, -0.232, -0.228, 2.14, 2.26, WHITE, 0.002);
  }
}

/** The name on the boards, in the slant of the face it stands on. */
function lettering(pen) {
  pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillStyle = '#142c47';
  for (let x = 1; x < BAY; x += 2) {
    pen.save(); pen.translate(x, -(0.09 + (BOARD - 0.14) / 2) * RISE * LEAN); pen.transform(1, 0, -0.14, 0.86, 0, 0); pen.scale(0.01, 0.01);
    if (x % 4 === 1) { pen.font = `900 42px ${TYPE}`; pen.fillText('INKCURL', 0, 1, 184); }
    // Between two names, the team colours on either side of the brush yellow, leaning like a throw.
    else [['#e5302d', -52], ['#ffc21f', -8], ['#1f7bf0', 36]].forEach(([color, at]) => { pen.fillStyle = color; pen.beginPath(); pen.moveTo(at - 14, 18); pen.lineTo(at + 2, -18); pen.lineTo(at + 30, -18); pen.lineTo(at + 14, 18); pen.fill(); });
    pen.fillStyle = '#142c47'; pen.restore();
  }
}

/** Long slanted glints across the panes. */
function shine(pen) {
  const up = (z) => -z * RISE * LEAN - 0.05;
  for (let x = 0; x < BAY; x += 2) for (const [from, wide, white] of [[0.35, 0.2, 0.3], [0.66, 0.07, 0.22], [1.45, 0.3, 0.16]]) {
    pen.fillStyle = `rgb(226 250 255 / ${white})`; pen.beginPath(); pen.moveTo(x + from, up(BOARD)); pen.lineTo(x + from + 0.22, up(BOARD + GLASS)); pen.lineTo(x + from + 0.22 + wide, up(BOARD + GLASS)); pen.lineTo(x + from + wide, up(BOARD)); pen.fill();
  }
}

/** Draw a set of shapes into a stamp whose top left corner is at `left`, `top` metres. */
function shoot(pen, left, top, solids, mood) {
  const scale = pen.getTransform().a, { width, height } = pen.canvas;
  theLamps().shown = '';
  pen.drawImage(theLamps().draw(solids, { width, height, scale, left: -left * scale, top: -top * scale, floor: false, mood }), left, top, width / scale, height / scale);
}

const far = stamp({ left: 0, top: -HIGH, wide: BAY, tall: HIGH + 0.06 }, (pen) => {
  const crowd = new Clay(), front = new Clay(), glass = panes();
  for (const clay of [crowd, front, glass]) clay.live = true;
  corner(crowd); stands(crowd); posts(crowd); screen(front); boards(front);
  for (const clay of [crowd, front, glass]) clay.settle(0, 0, 1, LEAN);
  shoot(pen, 0, -HIGH, [{ clay: crowd }], [0.68, 0.74, 0.86]);
  // Haze over the crowd, thicker towards the back, keeps the eye on the ice.
  const haze = pen.createLinearGradient(0, -3.6, 0, -0.6); haze.addColorStop(0, 'rgb(17 36 68 / 0.62)'); haze.addColorStop(1, 'rgb(22 48 90 / 0.2)');
  pen.globalCompositeOperation = 'source-atop'; pen.fillStyle = haze; pen.fillRect(0, -HIGH, BAY, HIGH); pen.globalCompositeOperation = 'source-over';
  shoot(pen, 0, -HIGH, [{ clay: front }, { clay: glass, faint: 0.26 }]); shine(pen);
  lettering(pen);
}, 256);

const DEEP = 1.1;
/** The boards once more, upside down in the wet ice: soft, pale and gone within a metre. */
const mirrored = stamp({ left: 0, top: 0, wide: BAY, tall: DEEP }, (pen) => {
  const dots = pen.getTransform().a, copy = document.createElement('canvas'), ink_ = copy.getContext('2d'); copy.width = pen.canvas.width; copy.height = pen.canvas.height;
  ink_.scale(dots, dots); ink_.filter = `blur(${(dots * 0.034).toFixed(1)}px)`; ink_.scale(1, -1); far(ink_); ink_.setTransform(1, 0, 0, 1, 0, 0); ink_.filter = 'none';
  const fade = ink_.createLinearGradient(0, 0, 0, copy.height); for (const [at, seen] of [[0, 0.44], [0.3, 0.26], [0.62, 0.1], [1, 0]]) fade.addColorStop(at, `rgb(0 0 0 / ${seen})`);
  ink_.globalCompositeOperation = 'destination-in'; ink_.fillStyle = fade; ink_.fillRect(0, 0, copy.width, copy.height);
  pen.drawImage(copy, 0, 0, BAY, DEEP);
}, 128);

/** The kerb on our side of the ice, low enough to hide nothing. */
const near = stamp({ left: 0, top: -0.1, wide: BAY, tall: 0.5 }, (pen) => {
  const clay = new Clay(); clay.live = true;
  for (let x = 0; x < BAY; x += 2) box(clay, x + 0.01, x + 1.99, 0, 0.16, 0, 0.1, SUN, 0.025);
  box(clay, 0, BAY, -0.03, 0.02, 0, 0.07, CYAN, 0.015); box(clay, 0, BAY, 0.15, 0.6, 0, 0.02, NAVY, 0.005);
  shoot(pen, 0, -0.1, [{ clay: clay.settle(0, 0, 1, LEAN) }]);
}, 256);

/** What the electronic board says: the score and the end of the match being played, or the name when there is none. */
function lit(pen, match) {
  const { x, half, low, high, y } = SCREEN, up = (z) => y - z * RISE * LEAN, tall = up(low) - up(high), glow = (text, dx, dy, size, color) => { pen.font = `900 ${size}px ${TYPE}`; pen.fillStyle = color; pen.fillText(text, dx, dy); };
  pen.save(); pen.translate(x, up(high)); pen.fillStyle = '#071226'; pen.fillRect(-half, 0, half * 2, tall); pen.scale(0.01, 0.01); pen.textAlign = 'center'; pen.textBaseline = 'middle';
  if (match) {
    glow(match.over ? 'FINAL' : match.end > match.ends ? 'EXTRA END' : `END ${match.end}`, 0, 11, 13, '#ffc94d');
    for (const [team, dx, color] of [[0, -50, '#ff5a4e'], [1, 50, '#5c97ff']]) glow(String(match.score[team]), dx, 34, 38, color);
    glow('-', 0, 33, 26, '#dcecf6');
  } else glow('INKCURL', 0, 28, 38, '#ffc94d');
  // The rows of lamps show as fine dark lines.
  pen.fillStyle = 'rgb(3 10 24 / 0.34)'; for (let row = 0; row < tall * 100; row += 2) pen.fillRect(-half * 100, row, half * 200, 0.6);
  pen.restore();
}

/** Paint the hall behind and before the sheet between `from` and `to`, up to `top`, in metres. */
export function paintArena(ctx, from, to, top, match) {
  const dusk = ctx.createLinearGradient(0, -HALF_WIDTH - HIGH, 0, -HALF_WIDTH); dusk.addColorStop(0, '#0f2038'); dusk.addColorStop(1, '#1b3357');
  ctx.fillStyle = dusk; ctx.fillRect(from - 1, Math.min(top, -HALF_WIDTH - HIGH) - 1, to - from + 2, HIGH + 1 + Math.max(0, -HALF_WIDTH - HIGH - top));
  ctx.fillStyle = '#14294a'; ctx.fillRect(from - 1, HALF_WIDTH + 0.3, to - from + 2, 30);
  for (let bay = Math.floor((from - SHIFT) / BAY); bay * BAY + SHIFT < to; bay++) {
    ctx.save(); ctx.translate(bay * BAY + SHIFT, -HALF_WIDTH); mirrored(ctx); far(ctx); lit(ctx, match); ctx.translate(0, HALF_WIDTH * 2); near(ctx); ctx.restore();
  }
}
/** Where a bay starts, so that the stands and not the wall face the house. */
const SHIFT = 2.6;
