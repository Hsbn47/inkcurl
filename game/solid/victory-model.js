// The end of a match: the winners on the ice with the cup, and paper in their colours that falls once and comes to rest, never on the house.
import { HALF_WIDTH, HOUSE_RADIUS } from '../physics/sheet-measures.js';
import { LEAN } from './arena-model.js';
import { Clay, add, ink, through } from './clay.js';
import { broom, kitOf, person } from './people.js';
import { cheering } from './poses.js';

/** Where the pair stands, beside the house, and how large. */
export const PODIUM = { x: -3.62, y: 1.45, size: 1.95 };
const GOLD = ink('#ffb70f', 0.86), PALE = ink('#ffe08a', 0.9), BASE = ink('#17305c', 0.6);

/** A two-handled cup on a plinth, foot at `foot`. */
function cup(clay, foot, size) {
  const at = ([x, y, z]) => add(foot, [x * size, y * size, z * size]), turned = (profile, color, cols = 24) => clay.lathe(foot, profile.map(([r, z]) => [r * size, z * size]), cols, color);
  turned([[0, 0], [0.19, 0], [0.19, 0.1], [0.165, 0.12], [0, 0.12]], BASE); turned([[0.15, 0.12], [0.13, 0.15], [0.045, 0.19], [0.036, 0.27], [0.06, 0.3], [0.045, 0.32]], GOLD);
  turned([[0.045, 0.32], [0.13, 0.36], [0.2, 0.46], [0.23, 0.6], [0.24, 0.72], [0.258, 0.735], [0.258, 0.76], [0.225, 0.755], [0.2, 0.6], [0.1, 0.45], [0, 0.42]], (i) => (i === 5 || i === 6 ? PALE : GOLD));
  for (const s of [-1, 1]) clay.limb(through(at([s * 0.215, 0, 0.68]), at([s * 0.36, 0, 0.7]), at([s * 0.37, 0, 0.55]), at([s * 0.27, 0, 0.45]), at([s * 0.17, 0, 0.43])), 14, 8, () => [0.022 * size, 0.022 * size], GOLD, [0, 1, 0]);
}

/** The winners, `age` seconds after the last stone was counted. They leap, then hold the pose. */
export function winnersSolids(team, age) {
  const ease = Math.min(1, age / 0.5), hop = Math.abs(Math.sin(Math.min(age, 2.2) / 0.55 * Math.PI)) * 0.16 * Math.max(0, 1 - age / 2.2);
  return [0, 1].map((look) => {
    const pose = cheering({ lead: look === 0, raise: ease, hop: look ? hop : hop * 0.6 });
    const [clay, shade] = [1, 0.4].map((detail) => {
      const grown = new Clay(detail); grown.live = true; person(grown, team, look, pose);
      if (look === 0) cup(grown, pose.cup, 0.84); else broom(grown, pose.pad, pose.tip, [0, 0, 1], kitOf(team), [0, 1, 0]);
      return grown.settle(PODIUM.x + (look ? 0.5 : -0.5) * PODIUM.size, PODIUM.y - (look ? 0.12 : 0), PODIUM.size, LEAN);
    });
    return { clay, shade, name: `winner${look}${team}${Math.min(age, 2.2).toFixed(2)}` };
  });
}

const share = (i, k) => { const v = Math.sin(i * 41.31 + k * 17.77) * 24634.633; return v - Math.floor(v); };
/** Paper over the winners' end of the sheet. Every piece has a fixed start, sway and landing place. */
export function paperSolids(team, age) {
  const clay = new Clay(), colors = [kitOf(team).coat, '#ffc21f', '#27c4e2', '#ffffff', kitOf(team).coat].map((hex) => ink(hex, 0.3)); clay.live = true;
  for (let i = 0; i < 260; i++) {
    const x = -7.6 + share(i, 1) * 10.4, y = -HALF_WIDTH + 0.15 + share(i, 2) * (HALF_WIDTH * 2 - 0.3);
    // None on the house, and none between us and the winners' faces.
    if (Math.hypot(x, y) < HOUSE_RADIUS + 0.34 || (Math.abs(x - PODIUM.x) < 2 && y > PODIUM.y - 0.5)) continue;
    const down = Math.max(0, 1.1 + share(i, 3) * 4.6 - age * (1 + share(i, 4) * 0.7)), landed = down === 0, wave = landed ? share(i, 5) * 9 : age * 3.2 + share(i, 5) * 9;
    const heart = [x + (landed ? 0 : Math.sin(wave) * 0.16), y, Math.max(0.012, down)], tip = landed ? 0.08 : wave * 1.3, spin = share(i, 6) * 6.3, [a, b] = [[Math.cos(spin), Math.sin(spin), 0], [-Math.sin(spin) * Math.cos(tip), Math.cos(spin) * Math.cos(tip), Math.sin(tip)]];
    const [w, h] = share(i, 7) > 0.5 ? [0.036, 0.085] : [0.055, 0.05]; let n = [Math.sin(spin) * Math.sin(tip), -Math.cos(spin) * Math.sin(tip), Math.cos(tip)]; if (n[1] * 0.8 + n[2] < 0) n = n.map((v) => -v);
    clay.grid(1, 1, (r, c) => add(add(heart, a, (r * 2 - 1) * w), b, (c * 2 - 1) * h), () => colors[i % 5], () => n);
  }
  return [{ clay, shade: null, name: `paper${team}${Math.min(age, 6).toFixed(2)}` }];
}
