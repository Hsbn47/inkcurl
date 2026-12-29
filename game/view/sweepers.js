// Two sweepers and their brooms, one behind the other on one side of the path. They scrub ahead of the stone while the brush works and stand clear when it does not.
import { HALF_WIDTH, STONE_RADIUS } from '../physics/sheet-measures.js';
import { SWEPT } from '../physics/sweeping.js';
import { LEAN } from '../solid/arena-model.js';
import { Clay, add, axes, ink, unit } from '../solid/clay.js';
import { broom, brush, kitOf, person } from '../solid/people.js';
import { atWork } from '../solid/poses.js';
import { fineness } from '../solid/solids-layer.js';
import { SWEEPER_SIZE as SIZE, seen } from './oblique-view.js';

/** From one broom to the next, in metres. */
const GAP = 1.22 * SIZE;
/** How far short of the unswept stone the front broom stands in a review. */
const CLEAR = 1.75;

const headingOf = (stone) => { const speed = Math.hypot(stone.vx, stone.vy) || 1; return { x: stone.vx / speed, y: stone.vy / speed }; };
/** A joint of a pose as a spot in the rink. */
const placed = (at, [x, y, z]) => ({ x: at.x + x * SIZE, y: at.y + y * SIZE * LEAN, z: z * SIZE * LEAN });

/** One sweeper with the pad on the ice at `at`, on `side` of a path that runs `ahead`. */
function poseOf({ at, ahead, side, work, beat, look }) {
  const long = Math.hypot(ahead.x, ahead.y / LEAN), way = [ahead.x / long, ahead.y / LEAN / long, 0], free = (HALF_WIDTH - 0.12 + at.y * -side) / (1.36 * SIZE * LEAN);
  const pose = atWork({ ahead: way, away: [-way[1] * side, way[0] * side, 0], work, beat, near: side > 0, look, room: Math.min(1, Math.max(0.62, free)) });
  return { at, look, work, beat, pose, pad: placed(at, pose.pad), head: placed(at, pose.head), hip: placed(at, pose.hip), feet: pose.ankles.map((foot) => placed(at, foot)) };
}
const pairOf = (spots, common) => spots.map(({ work = common.work, ...at }, i) => poseOf({ ...common, at, work, beat: common.beat + i * 0.4, look: i }));

/** The pair for a live stone, on its far side so they never hide it. Near the next stone in the way the front broom comes up and the back one stays short of it. */
export function workingPair(stone, { work, beat, others = [] }) {
  const ahead = headingOf(stone), inWay = others.map((other) => ({ x: other.x - stone.x, y: other.y - stone.y }))
    .filter(({ x, y }) => Math.abs(y * ahead.x - x * ahead.y) < STONE_RADIUS * 2).map(({ x, y }) => x * ahead.x + y * ahead.y).filter((far) => far > 0);
  const room = Math.min(...inWay) - STONE_RADIUS * 2 - 0.16, reach = (far) => ({ x: stone.x + ahead.x * (STONE_RADIUS + far), y: stone.y + ahead.y * (STONE_RADIUS + far) });
  const front = 0.24 + GAP;
  return { team: stone.team, ahead, poses: pairOf([reach(Math.min(0.24, Math.max(0.18, room))), { ...reach(front), ...(room < front && { work: 0 }) }], { ahead, side: -1, work, beat }) };
}

/** Where the two brooms and the stone behind them were on a finished path: short enough of the unswept stone to leave the dashes in full view, as long as that stretch was swept. `back` is how many metres before the brushes came up to look instead. */
export function sweptAt({ thrown: { stone, knocks }, twin, track, lifted }, back = 0) {
  const path = track.get(stone.id) ?? [], at = path[lifted];
  if (!path[lifted - 3] || twin.path.length < 2) return null;
  const behind = (far) => path.findLast((point) => point.x <= at.x - far) ?? at, short = knocks.length ? back : at.x - twin.path.at(-1).x + CLEAR, off = short > 0.3 && behind(short + GAP).sweep >= SWEPT ? short : 0.3;
  return { back: behind(off + GAP), front: behind(off), stone: behind(off + GAP + 0.24 + STONE_RADIUS) };
}

/** The pair where it worked in a finished throw, short enough of the unswept stone to leave the dashes in full view, with the free side to stand on: away from the unswept path, or the other side when `turned`. */
export function liftOf(last, turned = false, back = 0) {
  const { thrown, twin, track, lifted } = last, worked = sweptAt(last, back);
  if (!worked) return null;
  const path = track.get(thrown.stone.id), before = path[lifted - 3], at = path[lifted], long = Math.hypot(at.x - before.x, at.y - before.y) || 1, ahead = { x: (at.x - before.x) / long, y: (at.y - before.y) / long };
  const end = twin.path.at(-1), side = (thrown.knocks.length || end.y > (path.find((point) => point.x >= end.x) ?? path.at(-1)).y ? -1 : 1) * (turned ? -1 : 1);
  const { stone } = worked, poses = pairOf([worked.back, worked.front], { ahead, side, work: 1, beat: 0.4 }), clear = thrown.stones.every((other) => poses.every(({ hip }) => Math.hypot(other.x - hip.x, other.y - hip.y) > 0.6 * SIZE));
  return clear ? { stone: stone.sweep >= SWEPT && { ...thrown.stone, x: stone.x, y: stone.y }, team: thrown.stone.team, ahead, poses } : null;
}
/** The ground a pair covers on the screen, as boxes in metres. */
export const boxesOf = ({ poses }) => poses.map(({ feet, head, pad }) => ({
  left: Math.min(...feet.map(({ x }) => x)) - 0.4, right: Math.max(pad.x, ...feet.map(({ x }) => x)) + 0.3, top: seen(head).y - 0.26 * SIZE, bottom: Math.max(pad.y, ...feet.map(({ y }) => y)) + 0.3,
}));

let last = { name: '', solids: [] };
/** What the lamps need to draw a pair. The same poses give the same shapes back. */
export function pairSolids({ team, poses }) {
  const finest = fineness(), name = finest + poses.map(({ at, look, work, beat }) => [at.x.toFixed(3), at.y.toFixed(3), look, work.toFixed(2), beat.toFixed(3)].join()).join() + team;
  if (name !== last.name) last = { name, solids: poses.map(({ at, look, pose }) => {
    const [clay, shade] = [finest, 0.4].map((detail) => { const grown = new Clay(detail); grown.live = true; person(grown, team, look, pose); broom(grown, pose.pad, pose.tip, pose.ahead, kitOf(team)); return grown.settle(at.x, at.y, SIZE, LEAN); });
    return { clay, shade, name };
  }) };
  return last.solids;
}

const spread = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
/**
 * Ice the pads scrape loose, and a smear of the pad at each end of its stroke. The crumbs are small, leave with the stroke, stay low and land.
 * Each has its own place in the beat, so the same moment always looks the same.
 */
export function chipSolids({ team, ahead, poses }, beat) {
  const clay = new Clay(), white = ink('#ffffff', 0.35), blue = ink('#bfe6f4', 0.6), across = [-ahead.y, ahead.x * LEAN, 0], along = [ahead.x, ahead.y, 0], busy = poses.filter(({ work }) => work > 0.3); clay.live = true;
  for (const { at, work, look } of busy) for (let k = 0; k < 110; k++) {
    const i = k + look * 200, age = (beat * 2.3 + i * 0.137) % 1, side = k % 2 ? 1 : -1, out = side * (0.36 + age * (0.18 + spread(i, 1) ** 2 * 1.05)), on = (spread(i, 2) - 0.4) * (0.24 + age * 0.75), high = 0.012 + (0.05 + spread(i, 3) ** 2 * 0.62) * age * (1 - age) * 3, r = (0.009 + spread(i, 4) ** 3 * 0.034) * (1 - age * 0.4) * work, tip = unit([spread(i, 5) - 0.5, spread(i, 6) - 0.5, 0.4]);
    clay.egg(add(add([at.x, at.y, high], along, on), across, out), [r * 0.7, r * 0.8, r], k % 3 ? white : blue, axes(tip, [1, 0, 0]), 2, 4);
  }
  if (!clay.length) return [];
  const name = `chips${beat.toFixed(3)}${poses[0].at.x.toFixed(3)}`, ghosts = busy.flatMap(({ at, pose }) => [-0.3, 0.3].map((off) => {
    const pad = new Clay(); pad.live = true; brush(pad, pose.pad, pose.ahead, kitOf(team));
    return { clay: pad.settle(at.x + across[0] * off, at.y + across[1] * off, SIZE, LEAN), shade: null, faint: 0.24, name };
  }));
  return [{ clay, shade: null, name }, ...ghosts];
}

/** What the brushes do to the ice: a polished patch as long as the stroke, and the streaks the pad drags over it. It lies on the ice, under everything that stands. */
export function paintMelt(ctx, { ahead, poses }, beat) {
  ctx.save(); ctx.lineCap = 'round';
  for (const { at, work, look } of poses) if (work > 0.05) {
    ctx.save(); ctx.translate(at.x, at.y); ctx.rotate(Math.atan2(ahead.y, ahead.x));
    ctx.save(); ctx.scale(0.42, 0.86);
    const wet = ctx.createRadialGradient(0, 0, 0.2, 0, 0, 1); wet.addColorStop(0, `rgb(255 255 255 / ${0.7 * work})`); wet.addColorStop(0.6, `rgb(214 243 251 / ${0.45 * work})`); wet.addColorStop(1, 'rgb(190 232 246 / 0)');
    ctx.fillStyle = wet; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    for (let k = 0; k < 34; k++) {
      const i = k + look * 90, fresh = (beat * 3 + i * 0.29) % 1, x = (spread(i, 7) - 0.5) * 0.5, from = (spread(i, 8) - 0.5) * 0.9, long = 0.25 + spread(i, 9) * 0.6, bow = (spread(i, 10) - 0.5) * 0.09;
      ctx.strokeStyle = k % 3 ? `rgb(255 255 255 / ${0.85 * (1 - fresh * 0.6) * work})` : `rgb(58 142 180 / ${0.5 * (1 - fresh * 0.6) * work})`; ctx.lineWidth = 0.008 + spread(i, 11) * 0.016;
      ctx.beginPath(); ctx.moveTo(x, from - long / 2); ctx.quadraticCurveTo(x + bow, from, x, from + long / 2); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

/** Ice dust that rolls off both ends of a stroke, low and thin. None of it hangs over the stone or its way. */
export function paintMist(ctx, { ahead, poses }, beat) {
  const lie = Math.atan2(ahead.y, ahead.x);
  for (const { at, work, look } of poses) if (work > 0.3) for (let k = 0; k < 14; k++) {
    const i = k + look * 40, age = (beat * 1.5 + i * 0.211) % 1, side = k % 2 ? 1 : -1, out = side * (0.46 + age * (0.22 + spread(i, 5) * 0.42)), on = (spread(i, 12) - 0.45) * 0.5 + age * 0.2, r = 0.07 + age * 0.17;
    ctx.save(); ctx.translate(at.x + ahead.x * on - ahead.y * out, at.y + ahead.y * on + ahead.x * out - age * 0.06); ctx.rotate(lie); ctx.scale(0.8, 1.35);
    const puff = ctx.createRadialGradient(0, 0, 0, 0, 0, r); puff.addColorStop(0, `rgb(255 255 255 / ${0.5 * (1 - age) * work})`); puff.addColorStop(1, 'rgb(255 255 255 / 0)');
    ctx.fillStyle = puff; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
}
