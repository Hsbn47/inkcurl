// How a sweeper stands: bent over the broom while the brush works, and up on their feet with it when the match is won.
import { add, cross, mix, unit } from './clay.js';
import { bend, hipsOf, shouldersOf } from './people.js';

const UP = [0, 0, 1], ARM = [0.36, 0.36], LEG = [0.43, 0.42];

/** Fill in elbows and knees from where the hands and feet are. */
function jointed({ hip, neck, facing, hands, ankles, toes, elbowsOut = 1, ...rest }) {
  const right = unit(cross(facing, UP)), out = (s) => add(add([0, 0, -1.25 * elbowsOut], right, s * 0.75), facing, -0.35 * elbowsOut);
  return {
    ...rest, hip, neck, facing, hands, ankles, toes,
    elbows: shouldersOf({ hip, neck, facing }).map((shoulder, i) => bend(shoulder, hands[i], ...ARM, out(i ? 1 : -1))),
    knees: hipsOf({ hip, facing }).map((top, i) => bend(top, ankles[i], ...LEG, add(add(toes[i], right, (i ? 1 : -1) * 0.35), UP, 0.2))),
  };
}

/**
 * Two ways to sweep, each a stance measured from the pad: metres `u` along the path, `v` away from it and `z` up.
 * The first athlete drives from a deep lunge with the weight on the broom and the back leg stretched far behind. The second runs higher beside the path, looks down the ice and calls.
 */
const STANCES = [
  { tip: [-0.6, 0.9, 1.2], hip: [-0.52, 1.2, 0.65], neck: [-0.2, 0.8, 1.07], head: [0.12, -0.1, 0.25], front: [0.1, 1.06], rear: [-1.16, 1.36], step: 0.06, holds: [0.46, 0.8], turn: 0.5, look: 0, lift: 0.02 },
  { tip: [-0.2, 0.92, 1.4], hip: [-0.26, 1.2, 0.79], neck: [-0.02, 0.92, 1.29], head: [0.09, -0.07, 0.27], front: [0.24, 1.0], rear: [-0.52, 1.32], step: 0.12, holds: [0.56, 0.86], turn: 0.62, look: 0.3, lift: 0.14, calls: true },
];
/**
 * Bent to the work. The pad is at the origin, `ahead` is the way the stone runs and `away` the side the sweeper stands on, both flat.
 * `work` is how hard the brush works, 0 to 1, and `beat` the clock that swings it. `room` under 1 brings the feet closer to the path, off the boards.
 */
export function atWork({ ahead, away, work, beat, near, look, room = 1 }) {
  const stance = STANCES[look % 2], rub = Math.sin(beat * 24) * 0.12 * work, stride = Math.sin(beat * 7), lifted = 1 - work, off = near ? 0.85 : 0;
  const spot = (u, v, z) => add(add([0, 0, z], ahead, u), away, v), stand = ([u, v, z], by = 0) => spot(u, v * room + off, z + by), bob = rub * 0.3;
  const pad = spot(0.06 * lifted, rub + 0.34 * lifted, 0.34 * lifted), tip = add(stand(stance.tip, 0.05 * lifted), away, near ? -0.17 : 0);
  const hip = stand(stance.hip, 0.06 * lifted), neck = add(stand(stance.neck, 0.08 * lifted), away, bob), facing = unit(add(add([0, 0, 0], ahead, near ? 0.75 : stance.turn), away, -1));
  const step = ([u, v], swing) => stand([u + swing * stance.step, v, 0.085 + Math.max(0, swing) * 0.05]), grips = [0, 1].map(() => unit(add(tip, pad, -1)));
  // Whoever leads with the hand nearer the stone's way holds the shaft low.
  const low = cross(facing, UP)[0] * ahead[0] > 0 ? 1 : 0, hands = [0, 1].map((i) => mix(pad, tip, stance.holds[i === low ? 0 : 1]));
  const feet = [step(stance.front, stride), step(stance.rear, -stride)], toes = [unit(add(ahead, away, -0.8)), unit(add(ahead, away, -0.2))], gaze = add(add(facing, ahead, stance.look), UP, near ? -0.2 : stance.lift);
  return {
    pad, tip, ahead,
    ...jointed({ hip, neck, facing, hands, grips, calls: stance.calls && work > 0.3, ankles: low ? feet.toReversed() : feet, toes: low ? toes.toReversed() : toes, head: add(neck, spot(...stance.head)), face: unit(gaze), sway: -1 - Math.sin(beat * 12) * 0.35 * work }),
  };
}

/** On their feet and facing us: `lead` lifts the cup over their head, the other holds a broom up and a fist out. `raise` runs from 0 to 1, `hop` is metres off the ice. */
export function cheering({ lead, raise, hop }) {
  const facing = unit([lead ? 0.16 : -0.2, 1, 0]), lift = (low, high) => mix(low, high, raise), up = (x, y, z) => [x, y, z + hop];
  const hip = up(0, 0, 0.84), neck = up(0, 0.03, 1.36), ankles = [up(-0.2, 0.02, 0.085), up(0.2, 0.06, 0.085 + (lead ? 0 : hop * 0.6))], toes = [unit([-0.35, 1, 0]), unit([0.35, 1, 0])];
  const hands = lead ? [lift(up(-0.2, 0.3, 1.0), up(-0.23, 0.0, 2.04)), lift(up(0.2, 0.3, 1.0), up(0.23, 0.0, 2.04))] : [lift(up(-0.42, 0.25, 1.05), up(-0.5, 0.18, 1.62)), lift(up(0.4, 0.2, 1.0), up(0.44, 0.1, 1.92))];
  const shaft = unit([0.16, 0.02, 1]), pose = jointed({ hip, neck, facing, hands, ankles, toes, elbowsOut: -0.35, grips: lead ? [[1, 0, 0], [1, 0, 0]] : [[0.2, 1, 0], shaft], head: up(0, 0.08, 1.64), face: unit(add(facing, UP, 0.3)), smiles: true, sway: 0.4 });
  return { ...pose, cup: mix(hands[0], hands[1], 0.5), pad: add(hands[1], shaft, 0.62), tip: add(hands[1], shaft, -0.75) };
}
