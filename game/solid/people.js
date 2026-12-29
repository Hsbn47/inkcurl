// The people on the ice. A pose is a set of joints; the body is grown over them each frame, so sleeves and trousers bend instead of breaking.
import { CLOTH, HAIR, HIDE, KNIT, SKIN, add, axes, cross, dot, ink, mix, read, through, unit } from './clay.js';

const UP = [0, 0, 1], NAVY = '#1c2f55', SUN = '#ffc21f', WHITE = '#f4f8fc';
/** Jacket, its shaded parts, and the bright trim, for each team. */
const TEAM = [{ coat: '#dd2b28', deep: '#8e1318', trim: WHITE }, { coat: '#1c58e6', deep: '#10328c', trim: WHITE }];
/** Four athletes, two to a team. Each has a face, hair, a build and a cut of jacket of their own, so nobody on the ice is a copy. */
const ATHLETES = [[
  { skin: '#eeb68a', blush: '#dd8763', hair: '#7a431f', gear: 'beanie', beard: true, wide: 1.07, jacket: 'yoke', shoe: '#8e1318', glove: '#1a2440' },
  { skin: '#8a5232', blush: '#9a4a30', hair: '#211614', gear: 'band', style: 'puff', wide: 0.98, jacket: 'split', shoe: WHITE, glove: '#f0b41c' },
], [
  { skin: '#f4bf97', blush: '#ec8d72', hair: '#c4652a', gear: 'beanie', style: 'braid', freckles: true, wide: 0.99, jacket: 'yoke', shoe: '#27407a', glove: '#1a2440' },
  { skin: '#b9764a', blush: '#a95a38', hair: '#2b1a16', gear: 'band', style: 'tail', wide: 1.03, jacket: 'split', shoe: WHITE, glove: '#f0b41c' },
]];
const cloth = (hex, gloss = 0.12) => ink(hex, CLOTH + gloss), knit = (hex) => ink(hex, KNIT), hide = (hex, gloss = 0.3) => ink(hex, HIDE + gloss);

/** The joint between two bones that reach from `a` to `b`, bent towards `way`. */
export function bend(a, b, first, second, way) {
  const line = add(b, a, -1), far = Math.min(Math.hypot(...line), (first + second) * 0.998), along = unit(line), reach = (first ** 2 - second ** 2 + far ** 2) / (2 * far);
  return add(add(a, along, reach), unit(add(way, along, -dot(way, along))), Math.sqrt(Math.max(0, first ** 2 - reach ** 2)));
}

const tuck = (t, share = 0.12) => Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - Math.min(t, 1 - t) / share) ** 2));
/** How far round a part `a` is from `at`, both as shares of the way round. */
const apart = (a, at) => Math.abs(((a - at + 1.5) % 1) - 0.5);

function body(clay, { hip, neck, facing, right }, team, { wide, jacket }) {
  const { coat, deep, trim } = TEAM[team], lean = unit(add(neck, hip, -1)), back = add([0, 0, 0], facing, -1), long = Math.hypot(...add(neck, hip, -1)), up = (share, out = 0) => add(add(hip, lean, long * share), back, out);
  const main = cloth(coat), dark = cloth(deep), bright = cloth(trim), band = knit(NAVY), sun = cloth(SUN);
  // The seat of the trousers, and the jacket over it with a ribbed hem.
  clay.limb(through(add(hip, lean, -0.13), up(0), up(0.28)), 8, 20, (t) => { const r = read([[0.1, 0.09], [0.175, 0.15], [0.19, 0.158], [0.18, 0.15], [0.17, 0.14]], t); return [r[0] * wide, r[1]]; }, cloth(NAVY), right);
  const shape = [[0.202, 0.168], [0.206, 0.172], [0.196, 0.162], [0.2, 0.163], [0.216, 0.17], [0.232, 0.176], [0.238, 0.176], [0.222, 0.16], [0.165, 0.128], [0.1, 0.094]];
  const spine = through(up(0.1), up(0.34, 0.02), up(0.66, 0.035), up(0.92, 0.012), add(neck, lean, 0.035));
  // The mark on the back is the one on the team's stones: one stripe or two.
  const marked = (a) => (team ? Math.abs(apart(a, 0.75) - 0.047) < 0.016 : apart(a, 0.75) < 0.032);
  clay.limb(spine, 30, 32, (t) => { const [w, d] = read(shape, t); return [w * wide, d]; }, (t, a) => {
    if (t < 0.07) return band;
    if (apart(a, 0.25) < 0.016) return bright;
    if (jacket === 'yoke') return t > 0.68 ? dark : t > 0.635 ? bright : t > 0.3 && t < 0.6 && marked(a) ? bright : main;
    if (t > 0.7) return bright;
    return t > 0.665 ? sun : t > 0.28 && t < 0.62 && marked(a) ? bright : Math.min(apart(a, 0), apart(a, 0.5)) < 0.085 ? dark : main;
  }, right, 0.3);
  clay.limb(through(add(neck, lean, 0), add(neck, lean, 0.05), add(neck, lean, 0.1)), 6, 22, (t) => { const r = 0.09 + 0.016 * Math.sin(t * Math.PI); return [r, r]; }, knit(jacket === 'yoke' ? SUN : NAVY), right);
}

/** A sleeve set in from the collar, so the shoulder is one slope from the neck to the arm. */
function arm(clay, neck, shoulder, elbow, hand, team, { wide, jacket }) {
  const { coat, deep, trim } = TEAM[team], wrist = mix(elbow, hand, 0.8), side = unit(add(cross(add(elbow, shoulder, -1), add(hand, elbow, -1)), UP, 0.02)), cap = cloth(jacket === 'yoke' ? deep : trim), piping = cloth(jacket === 'yoke' ? trim : SUN), main = cloth(coat), fore = cloth(jacket === 'yoke' ? coat : deep), band = knit(NAVY);
  clay.limb(through(add(mix(neck, shoulder, 0.4), UP, -0.035), add(shoulder, UP, 0.012), mix(shoulder, elbow, 0.5), elbow, mix(elbow, wrist, 0.5), wrist), 26, 16, (t) => {
    const r = read([0.09, 0.112, 0.122, 0.116, 0.108, 0.104, 0.101, 0.096, 0.09, 0.085, 0.07], t) * (0.5 + wide * 0.5); return [r, r];
  }, (t) => (t > 0.94 ? band : t < 0.34 ? cap : t < 0.385 ? piping : t > 0.66 ? fore : main), side, 0.6);
}

/** A glove closed round whatever runs `along`: a palm, four fingers over the top, a thumb and a strapped cuff. */
function glove(clay, elbow, hand, along, { glove: color }) {
  const [a, b, t] = axes(along, add(hand, elbow, -1)), palm = hide(color), strap = ink(color === '#1a2440' ? SUN : NAVY, 0.3), at = (x, y, z) => add(add(add(hand, a, x), b, y), t, z), wrist = mix(elbow, hand, 0.84);
  clay.egg(at(0, 0, -0.022), [0.064, 0.056, 0.062], palm, [a, b, t], 8, 12);
  if (clay.detail > 0.5) for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.034; clay.limb(through(at(x, 0.05, -0.03), at(x, 0.05, 0.028), at(x, 0.012, 0.062), at(x, -0.034, 0.04), at(x * 0.9, -0.04, 0.004)), 7, 7, (s) => { const r = 0.0215 * tuck(s, 0.12); return [r, r]; }, palm, a); }
  else clay.egg(at(0, 0, 0.03), [0.066, 0.056, 0.04], palm, [a, b, t], 5, 8);
  clay.limb(through(at(0.05, -0.03, -0.04), at(0.07, -0.05, 0), at(0.045, -0.056, 0.036)), 6, 8, (s) => { const r = 0.024 * tuck(s, 0.2); return [r, r]; }, palm, a);
  clay.limb(through(mix(elbow, hand, 0.68), wrist, mix(elbow, hand, 0.95)), 8, 16, (s) => { const r = read([0.09, 0.086, 0.07, 0.064, 0.06], s); return [r, r]; }, (s) => (s > 0.5 && s < 0.78 ? strap : palm), a);
}

function leg(clay, hip, top, knee, ankle, right, out, team, { jacket }) {
  const main = cloth(NAVY), stripe = cloth(jacket === 'yoke' ? WHITE : TEAM[team].coat), pad = hide('#2b4478', 0.12), side = out > 0 ? right : add([0, 0, 0], right, -1), front = out > 0 ? 0.75 : 0.25;
  clay.limb(through(add(mix(hip, top, 0.55), UP, 0.05), mix(top, knee, 0.45), knee, mix(knee, ankle, 0.5), ankle), 26, 18, (t) => {
    const r = read([0.12, 0.138, 0.134, 0.122, 0.112, 0.112, 0.106, 0.098, 0.09, 0.088, 0.096], t); return [r, r];
  }, (t, a) => (jacket === 'split' && t > 0.43 && t < 0.6 && apart(a, front) < 0.17 ? pad : apart(a, 0) < 0.05 ? stripe : main), side, 0.5);
}

function shoe(clay, ankle, way, { shoe: color }, slides) {
  const heel = add([ankle[0], ankle[1], ankle[2] - 0.075], way, -0.1), side = cross(UP, way), spine = (t) => add(heel, way, t * 0.33), tall = (t) => read([0.1, 0.13, 0.135, 0.1, 0.078, 0.068, 0.047], t);
  const wide = (t) => read([0.062, 0.072, 0.07, 0.076, 0.086, 0.082, 0.062], t) * tuck(t, 0.16), upper = hide(color, 0.35), sole = ink(slides ? '#a9b8c6' : WHITE, 0.4), sun = hide(SUN, 0.3), lace = ink(color === WHITE ? NAVY : WHITE, 0.1);
  clay.limb(spine, 12, 14, (t, a) => [wide(t) * 1.12, Math.sin(a) > 0 ? 0.036 : 0.004], sole, side);
  clay.limb((t) => add(spine(t), UP, 0.028), 18, 18, (t, a) => [wide(t), Math.sin(a) > 0 ? tall(t) * tuck(t, 0.14) : 0.004], (t, a) => (t > 0.86 || t < 0.12 ? sun : t > 0.4 && t < 0.74 && apart(a, 0.25) < 0.08 ? hide(NAVY, 0.15) : upper), side);
  clay.limb(through(add(ankle, UP, -0.02), add(ankle, UP, 0.03)), 3, 14, () => [0.076, 0.08], knit(NAVY), side);
  if (clay.detail > 0.5) for (const t of [0.42, 0.51, 0.6, 0.69]) clay.limb((s) => add(add(spine(t), side, (s - 0.5) * 0.1), UP, 0.028 + tall(t) - 0.006 + 0.008 * Math.sin(s * Math.PI)), 4, 6, () => [0.0085, 0.0085], lace, way);
}

function head(clay, { neck, head: heart, face, calls, smiles }, team, { skin, blush, hair, gear, beard, freckles }) {
  // `face` is where the nose points. The skull stands square to it.
  const f = unit(face), r = unit(cross(f, UP)), u = cross(r, f), at = (x, y, z) => add(add(add(heart, r, x), f, y), u, z), pale = ink(skin, SKIN + 0.22), dark = ink('#14203a', 0.92), locks = ink(hair, HAIR + 0.3), fine = clay.detail > 0.5, { coat, trim } = TEAM[team];
  clay.limb(through(neck, heart), 4, 12, () => [0.066, 0.066], pale, r);
  clay.limb((t) => at(0, 0.012 * Math.sin(t * Math.PI), (t - 0.5) * 0.385), 18, 26, (t) => { const s = Math.sin(t * Math.PI) ** 0.72; return [0.17 * s * read([0.72, 0.9, 1.02, 1.03, 0.97], t), 0.18 * s * read([0.92, 0.98, 1, 1, 0.98], t)]; }, pale, r);
  if (fine) {
    for (const s of [-1, 1]) {
      clay.egg(at(s * 0.17, -0.005, -0.02), [0.022, 0.034, 0.044], pale, [r, f, u], 7, 10);
      // Eyes: a white, a dark iris and a spark of the roof lamps.
      clay.egg(at(s * 0.064, 0.152, 0.008), [0.034, 0.022, 0.036], ink('#fbfdff', 0.55), [r, f, u], 8, 12);
      clay.egg(at(s * 0.061, 0.168, 0.004), [0.021, 0.013, 0.029], dark, [r, f, u], 8, 12);
      clay.egg(at(s * 0.061 - 0.008, 0.1795, 0.016), [0.0075, 0.004, 0.0085], ink('#ffffff', 1), [r, f, u], 5, 8);
      clay.egg(at(s * 0.104, 0.134, -0.056), [0.032, 0.013, 0.021], ink(blush, SKIN + 0.2), [unit(add(r, f, -s * 0.75)), unit(add(f, r, s * 0.75)), u], 6, 10);
      clay.limb(through(at(s * 0.03, 0.182, calls || smiles ? 0.072 : 0.056), at(s * 0.068, 0.182, 0.076), at(s * 0.104, 0.16, 0.064)), 7, 6, (t) => { const w = 0.0125 * tuck(t, 0.4) + 0.001; return [w, w]; }, locks, u);
      if (freckles) for (const [x, z] of [[0.05, -0.034], [0.072, -0.04], [0.09, -0.032]]) clay.egg(at(s * x, 0.172 - x * 0.22, z), [0.005, 0.004, 0.005], ink('#c9764c', SKIN), [r, f, u], 3, 6);
    }
    clay.egg(at(0, 0.186, -0.028), [0.023, 0.027, 0.022], pale, [r, f, u], 8, 12);
    // One athlete calls the sweep, the other grits through it, and winners beam.
    if (smiles) for (const [low, wide, color] of [[0, 0.026, ink('#5c1420', 0.3)], [0.012, 0.013, ink('#ffffff', 0.4)]]) clay.limb(through(at(-0.056, 0.146 + low * 0.9, -0.066 + low * 0.4), at(0, 0.166 + low * 0.9, -0.1 + low), at(0.056, 0.146 + low * 0.9, -0.066 + low * 0.4)), 9, 8, (t) => { const w = wide * tuck(t, 0.5) + 0.001; return [w, w]; }, color, u);
    else if (calls) { clay.egg(at(0, 0.158, -0.094), [0.036, 0.02, 0.03], ink('#5c1420', 0.3), [r, f, u], 7, 12); clay.egg(at(0, 0.169, -0.078), [0.027, 0.011, 0.009], ink('#ffffff', 0.4), [r, f, u], 5, 10); }
    else clay.limb(through(at(-0.045, 0.162, -0.084), at(0, 0.174, -0.098), at(0.045, 0.162, -0.084)), 8, 6, (t) => { const w = 0.0115 * tuck(t, 0.4) + 0.001; return [w, w]; }, ink('#7c2430', 0.5), u);
  }
  if (beard) clay.limb((t) => at(0, 0.014, -0.196 + t * 0.17), 9, 26, (t) => { const s = Math.sin((0.02 + t * 0.44) * Math.PI) ** 0.66; return [0.182 * s, 0.194 * s]; }, (t, a) => (apart(a, 0.25) > 0.27 || (t > 0.5 && t < 0.78 && apart(a, 0.25) < 0.06) || (t > 0.78 && apart(a, 0.25) < 0.12) ? null : locks), r);

  const tilt = unit(add(u, f, gear === 'beanie' ? -0.3 : -0.22)), over = cross(tilt, r), cap = (x, y, z) => add(add(add(heart, r, x), over, y), tilt, z);
  // Hair hugs the skull behind the face.
  if (fine) clay.limb((t) => at(0, -0.014, (t - 0.5) * 0.395 + 0.012), 16, 30, (t) => { const s = Math.sin(t * Math.PI) ** 0.66; return [0.187 * s, 0.194 * s]; }, (t, a) => (Math.sin(a * Math.PI * 2) > (gear === 'beanie' ? -0.12 : t > 0.76 ? 9 : 0.16) || t < 0.2 ? null : locks), r);
  if (gear === 'beanie') {
    clay.limb((t) => cap(0, 0, 0.055 + t * 0.195), 14, 28, (t) => { const s = Math.sqrt(Math.max(0, 1 - t ** 2.3)); return [0.19 * s, 0.196 * s]; }, (t) => (t > 0.34 && t < 0.5 ? knit(trim) : knit(beard && t > 0.5 && t < 0.62 ? SUN : coat)), r);
    clay.limb((t) => cap(0, 0, 0.024 + t * 0.088), 8, 36, (t) => { const w = 0.191 + 0.021 * tuck(t, 0.5); return [w, w + 0.004]; }, knit(beard ? NAVY : SUN), r);
    if (!beard) for (let i = fine ? 0 : 12; i < 13; i++) { const a = i / 12 * Math.PI * 2 * 5, ring = i === 12 ? 0 : 0.036, z = 0.288 + (i % 3) * 0.02; clay.egg(cap(Math.cos(a) * ring, Math.sin(a) * ring, z), [0.036, 0.036, 0.036], knit(WHITE), undefined, 4, 7); }
  } else clay.limb((t) => cap(0, 0, 0.02 + t * 0.082), 8, 28, (t) => { const w = 0.182 + 0.017 * tuck(t, 0.5); return [w, w + 0.004]; }, (t) => knit(t > 0.36 && t < 0.64 ? trim : coat), r);
  return { at, f, locks };
}

/** What hangs or stands behind the head, swinging with the work. */
function locksOf(clay, { at, f, locks }, { style, gear }, sway) {
  if (!style) return;
  if (style === 'puff') { clay.egg(at(0, -0.075, 0.2), [0.125, 0.12, 0.105], locks, undefined, 10, 16); for (let i = 0; i < (clay.detail > 0.5 ? 9 : 0); i++) { const a = i * 2.4, z = 0.2 + 0.075 * Math.sin(i * 1.7), w = 0.105; clay.egg(at(Math.cos(a) * w, -0.075 + Math.sin(a) * w, z), [0.05, 0.05, 0.05], locks, undefined, 5, 8); } return; }
  const root = at(0, -0.185, gear === 'beanie' ? -0.07 : 0.05), fall = through(root, add(add(root, f, -0.1), [sway * 0.06, 0, 0]), add(add(root, f, -0.15), [sway * 0.14, 0, -0.13]), add(add(root, f, -0.13), [sway * 0.2, 0, -0.29]));
  clay.egg(root, [0.038, 0.038, 0.038], knit(SUN), undefined, 6, 10);
  if (style === 'braid' && clay.detail > 0.5) {
    for (let i = 0; i < 7; i++) { const t = 0.1 + i * 0.125, w = 0.05 - i * 0.0035, way = unit(add(fall(t + 0.05), fall(t - 0.05), -1)), [a, b] = axes(way, [1, 0, 0]); for (const s of [-1, 1]) clay.egg(add(fall(t), a, s * w * 0.55), [w * 0.78, w * 0.9, w * 1.25], locks, axes(add(way, a, s * 0.7), b), 6, 9); }
    clay.egg(fall(0.93), [0.026, 0.026, 0.02], knit(SUN), undefined, 5, 8); clay.egg(fall(1), [0.024, 0.024, 0.04], locks, undefined, 5, 8);
  } else clay.limb(fall, 16, 14, (t) => { const w = read([0.03, 0.062, 0.066, 0.056, 0.036, 0.004], t); return [w, w * 0.85]; }, locks, f);
}

/** The head of a broom, `heading` first. `up` is the way its back faces: the roof, unless the broom is held high. */
export function brush(clay, pad, heading, { coat }, up = UP) {
  const side = cross(up, heading), at = (z) => add(pad, up, z), frame = [heading, side, up];
  clay.brick(at(0.016), [0.088, 0.212, 0.016], ink('#dfeaf2', CLOTH), { round: 0.012, frame, bend: 2 });
  clay.brick(at(0.036), [0.097, 0.225, 0.009], ink(NAVY, 0.25), { round: 0.009, frame, bend: 2 });
  clay.brick(at(0.06), [0.09, 0.216, 0.022], ink(SUN, 0.42), { round: 0.021, frame });
  for (const s of [-1, 1]) clay.brick(add(at(0.083), side, s * 0.14), [0.054, 0.032, 0.006], ink(NAVY, 0.3), { round: 0.005, frame, bend: 1 });
  clay.brick(at(0.086), [0.05, 0.078, 0.014], ink(coat, 0.45), { round: 0.012, frame, bend: 2 });
}

/** A broom with its pad at `pad` and the end of its shaft at `tip`. */
export function broom(clay, pad, tip, heading, kit, up = UP) {
  const way = unit(add(tip, pad, -1)), neck = add(add(pad, up, 0.03), way, 0.09), side = cross(up, heading), white = ink('#eef3f8', 0.55), grip = ink(NAVY, HIDE + 0.1), team = ink(kit.coat, 0.5);
  brush(clay, pad, heading, kit, up);
  clay.egg(add(neck, way, 0.01), [0.036, 0.036, 0.05], ink('#42536e', 0.8), axes(way, side), 7, 12);
  clay.limb((t) => add(neck, add(tip, neck, -1), t), 24, 10, (t) => { const w = t > 0.88 ? 0.023 : t < 0.1 ? 0.021 : 0.0175; return [w, w]; }, (t) => (t > 0.88 ? grip : t < 0.1 ? grip : t > 0.27 && t < 0.4 ? team : white), side);
  clay.egg(tip, [0.024, 0.024, 0.02], grip, axes(way, side), 5, 8);
}

/** Grow one athlete over a pose. */
export function person(clay, team, look, pose) {
  const { hip, neck, facing, hands, elbows, knees, ankles, toes, grips, sway = 0 } = pose, who = ATHLETES[team][look % 2], right = unit(cross(facing, UP));
  body(clay, { hip, neck, facing, right }, team, who);
  shouldersOf(pose).forEach((shoulder, i) => { arm(clay, neck, shoulder, elbows[i], hands[i], team, who); glove(clay, elbows[i], hands[i], grips[i], who); });
  hipsOf(pose).forEach((top, i) => { leg(clay, hip, top, knees[i], ankles[i], right, i ? 1 : -1, team, who); shoe(clay, ankles[i], toes[i], who, !i); });
  locksOf(clay, head(clay, pose, team, who), who, sway);
}
export const kitOf = (team) => TEAM[team];

/** Left and right by the picture for someone who faces us. */
const pair = (heart, facing, wide, lean = [0, 0, 0]) => [-1, 1].map((s) => add(add(heart, unit(cross(facing, UP)), s * wide), lean));
export const shouldersOf = ({ hip, neck, facing }) => pair(neck, facing, 0.21, add([0, 0, 0], unit(add(neck, hip, -1)), -0.075));
export const hipsOf = ({ hip, facing }) => pair(hip, facing, 0.1);
