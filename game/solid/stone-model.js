// One stone: a granite body turned on a lathe with its rough striking band, a team cap, and a gooseneck handle. Red wears one stripe, blue wears two.
import { STONE_RADIUS as R } from '../physics/sheet-measures.js';
import { Clay, GRANITE as ROCK, ink, through } from './clay.js';

const TEAM = ['#e2322f', '#1f5fe8'], TOP = 0.222;
const GRANITE = ink('#8d98a6', ROCK + 0.62), BAND = ink('#d3dae1', ROCK + 0.08), FOOT = ink('#5c6877', ROCK + 0.3);
const BODY = [[0, 0.004], [0.6, 0.004], [0.72, 0.01], [0.85, 0.028], [0.945, 0.054], [0.99, 0.076], [1, 0.094], [0.99, 0.112], [0.955, 0.136], [0.9, 0.156], [0.83, 0.17], [0.78, 0.176]].map(([r, z]) => [r * (R - 0.004), z]);
const CAP = [[0.79, 0.172], [0.8, 0.186], [0.79, 0.2], [0.755, 0.212], [0.69, 0.219], [0.4, TOP], [0, TOP]].map(([r, z]) => [r * R, z]);

export function stoneShape(team, around) {
  const clay = new Clay(), paint = ink(TEAM[team], 0.78), white = ink('#ffffff', 0.6);
  clay.lathe([0, 0, 0], BODY, around, (i) => (i < 3 ? FOOT : i > 4 && i < 7 ? BAND : GRANITE)).lathe([0, 0, 0], CAP, around, paint);
  for (const aside of team ? [-0.07, 0.07] : [0]) clay.brick([0, aside, TOP], [Math.sqrt((0.74 * R) ** 2 - aside ** 2) - 0.012, team ? 0.02 : 0.034, 0.003], white, { round: 0.003, bend: 1 });
  const neck = through([-0.1, 0, TOP - 0.01], [-0.112, 0, TOP + 0.05], [-0.075, 0, TOP + 0.092], [0, 0, TOP + 0.1], [0.17, 0, TOP + 0.096]);
  clay.egg([-0.1, 0, TOP + 0.004], [0.05, 0.042, 0.016], paint);
  clay.limb(neck, 14, 10, (t) => { const r = (0.03 + 0.006 * Math.sin(t * Math.PI)) * (t > 0.94 ? 0.8 : 1); return [r, r * 0.86]; }, (t) => (t > 0.93 ? white : paint), [0, 1, 0]);
  clay.egg([0.17, 0, TOP + 0.096], [0.012, 0.024, 0.021], white, undefined, 6, 10);
  return clay;
}

/** The same outline with few corners, to cast the shadow. */
function outline() {
  const clay = new Clay(), plain = ink('#000000'), rod = through([-0.1, 0, TOP - 0.02], [-0.1, 0, TOP + 0.09], [0.18, 0, TOP + 0.096]);
  return clay.lathe([0, 0, 0], [[0.7, 0.004], [0.97, 0.06], [1, 0.1], [0.8, 0.18], [0.74, TOP], [0, TOP]].map(([r, z]) => [r * R, z]), 16, plain).limb(rod, 5, 5, () => [0.03, 0.03], plain, [0, 1, 0]);
}

let made = null;
/** What the lamps need to draw a stone. Its widest band shows on its true spot, so stones that touch look it. */
export function stoneSolid({ x, y, team, turn = 0 }, faint = 1) {
  made ??= { teams: [stoneShape(0, 40), stoneShape(1, 40)], shade: outline() };
  return { clay: made.teams[team], shade: made.shade, x, y: y + 0.07, turn, faint };
}
