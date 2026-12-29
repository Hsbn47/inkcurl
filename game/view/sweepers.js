// Two sweepers and their brooms, one behind the other on one side of the path. They scrub ahead of the stone while the brush works and stand clear when it does not.
import { STONE_RADIUS } from '../physics/sheet-measures.js';
import { SWEPT } from '../physics/sweeping.js';
import { paintFigure, paintFigureShadow } from './sweeper-figure.js';
import { INK } from './ink.js';
import { SWEEPER_SIZE as SIZE, seen } from './oblique-view.js';

/** From one broom to the next, in metres. */
const GAP = 1.14 * SIZE;

const middle = (a, b, share) => a + (b - a) * share;

/**
 * Bend one sweeper to the work: walking with the stone, leaning ahead over the broom. `at` is where the pad meets the ice, `ahead` the way the
 * stone runs, `side` the side they walk on. `work` is how hard the brush works, 0 to 1, and `beat` the clock that swings it.
 */
function poseOf({ at, ahead, side, work, beat, plait }) {
  const across = { x: -ahead.y * side, y: ahead.x * side }, rub = Math.sin(beat * 24 + side) * 0.1 * work, stride = Math.sin(beat * 7 + side * 1.6), lifted = 1 - work;
  // Height hides what lies behind it, so whoever walks on the near side keeps further off to leave the path in view.
  const off = across.y > 0 ? 0.86 : 0;
  const spot = (u, v, z) => ({ x: at.x + ahead.x * u + across.x * v, y: at.y + ahead.y * u + across.y * v, z });
  const pad = spot(-0.1 * lifted, rub + 0.3 * lifted, 0.4 * lifted), tip = spot(-0.8, 0.46 + off * 0.8, 1.2);
  const hold = (share) => ({ x: middle(pad.x, tip.x, share), y: middle(pad.y, tip.y, share), z: middle(pad.z, tip.z, share) });
  const bob = rub * 0.25, foot = (u, v, swing) => spot(u + swing * 0.12, v, Math.max(0, swing) * 0.05);
  return {
    at, pad, tip, across, ahead, plait,
    hip: spot(-1.12, 0.62 + off, 0.84), neck: spot(-0.76, 0.58 + off + bob, 1.27), head: spot(-0.58, 0.56 + off + bob, 1.52),
    shoulders: [spot(-0.75, 0.46 + off + bob, 1.24), spot(-0.71, 0.7 + off + bob, 1.24)],
    elbows: [spot(-0.68, 0.36 + off * 0.9, 0.86), spot(-0.4, 0.6 + off * 0.9, 1.0)], hands: [hold(0.76), hold(0.46)],
    knees: [spot(-0.78 + stride * 0.05, 0.5 + off, 0.5), spot(-1.3 - stride * 0.05, 0.74 + off, 0.46)], feet: [foot(-0.8, 0.48 + off, stride), foot(-1.62, 0.78 + off, -stride)],
  };
}

/** Poses are life size. They are drawn larger from the spot where the pad meets the ice, so the broom stays true. */
function enlarged(ctx, pose, paint) {
  const { x, y } = pose.at;
  ctx.save(); ctx.translate(x, y); ctx.scale(SIZE, SIZE); ctx.translate(-x, -y); paint(pose); ctx.restore();
}
const paintPairShadow = (ctx, poses) => poses.forEach((pose) => enlarged(ctx, pose, () => paintFigureShadow(ctx, pose)));
const paintPair = (ctx, team, poses) => poses.forEach((pose) => enlarged(ctx, pose, () => paintFigure(ctx, team, pose)));

const headingOf = (stone) => { const speed = Math.hypot(stone.vx, stone.vy) || 1; return { x: stone.vx / speed, y: stone.vy / speed }; };

/** The melt and the spray in front of a brushed stone. It lies on the ice, under everything that stands. */
export function paintMelt(ctx, stone, work, beat) {
  if (work <= 0.05) return;
  const ahead = headingOf(stone);
  const at = (u, v) => ({ x: stone.x + ahead.x * u - ahead.y * v, y: stone.y + ahead.y * u + ahead.x * v });
  const bar = (color, width, from, to, v = 0) => { const a = at(from, v), b = at(to, v); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); };
  bar(`rgb(255 255 255 / ${0.9 * work})`, 0.46, 0.2, 1.06);
  for (const v of [-0.17, 0, 0.15]) bar(`rgb(0 159 178 / ${0.6 * work})`, 0.026, 0.3, 1.16 - Math.abs(v), v);
  ctx.fillStyle = INK.white; ctx.strokeStyle = 'rgb(0 99 110 / 0.7)'; ctx.lineWidth = 0.012;
  for (let i = 0; i < 16; i++) {
    const age = (beat * 3.1 + i * 0.381) % 1, side = i % 2 ? 1 : -1, spot = at(0.86 + age * 0.5 + (i % 5) * 0.05, side * (0.12 + age * (0.2 + (i % 4) * 0.09))), size = 0.036 * (1 - age) * work;
    if (size < 0.008) continue;
    ctx.beginPath(); ctx.moveTo(spot.x + size * 1.5, spot.y); ctx.lineTo(spot.x, spot.y + size); ctx.lineTo(spot.x - size * 1.5, spot.y); ctx.lineTo(spot.x, spot.y - size); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

/** One behind the other on one side of the path. Whoever is further from us is drawn first. */
const pairOf = (spots, common) => spots.map(({ work = common.work, ...at }, i) => poseOf({ ...common, at, work, beat: common.beat + i * 0.4, plait: i + 1 }));

/** The pair working on a live stone, on its far side so they never hide it. Near the next stone in the way the front broom comes up and the back one stays short of it. */
export function paintSweepers(ctx, stone, { work, beat, others = [] }) {
  const ahead = headingOf(stone), inWay = others.map((other) => ({ x: other.x - stone.x, y: other.y - stone.y }))
    .filter(({ x, y }) => Math.abs(y * ahead.x - x * ahead.y) < STONE_RADIUS * 2).map(({ x, y }) => x * ahead.x + y * ahead.y).filter((far) => far > 0);
  const room = Math.min(...inWay) - STONE_RADIUS * 2 - 0.16, reach = (far) => ({ x: stone.x + ahead.x * (STONE_RADIUS + far), y: stone.y + ahead.y * (STONE_RADIUS + far) });
  const front = 0.24 + GAP, poses = pairOf([reach(Math.min(0.24, Math.max(0.16, room))), { ...reach(front), ...(room < front && { work: 0 }) }], { ahead, side: -1, work, beat });
  paintPairShadow(ctx, poses); paintPair(ctx, stone.team, poses);
}

/** Where the brooms last touched the ice in a finished throw, with the free side to stand on: away from the unswept path. */
export function liftOf({ thrown, twin, track, lifted }) {
  const path = track.get(thrown.stone.id) ?? [], before = path[lifted - 3];
  if (!before || twin.path.length < 2) return null;
  const at = path[lifted], long = Math.hypot(at.x - before.x, at.y - before.y) || 1, ahead = { x: (at.x - before.x) / long, y: (at.y - before.y) / long };
  const end = twin.path.at(-1), side = end.y > (path.find((point) => point.x >= end.x) ?? path.at(-1)).y ? -1 : 1, clear = thrown.stones.every((stone) => Math.hypot(stone.x - at.x + 0.9 * SIZE, stone.y - at.y - side * 1.05 * SIZE) > 1.15 * SIZE);
  const behind = (far) => path.findLast((point) => point.x <= at.x - far) ?? at, spots = [GAP + 0.12, 0.12].map(behind), stone = behind(GAP + 0.36 + STONE_RADIUS);
  return clear ? { stone: stone.sweep >= SWEPT && { ...thrown.stone, x: stone.x, y: stone.y }, team: thrown.stone.team, poses: pairOf(spots, { ahead, side, work: 1, beat: 0.4 }) } : null;
}
/** The ground a pair covers on the screen, as boxes in metres. */
export const boxesOf = ({ poses }) => poses.map(({ at, feet, head, pad }) => {
  const box = { left: feet[1].x - 0.2, right: pad.x + 0.2, top: seen(head).y - 0.2, bottom: Math.max(feet[0].y, pad.y) + 0.15 };
  return Object.fromEntries(Object.entries(box).map(([edge, where]) => { const from = edge === 'left' || edge === 'right' ? at.x : at.y; return [edge, from + (where - from) * SIZE]; }));
});
export const paintLiftShadow = (ctx, { poses }) => paintPairShadow(ctx, poses);
/** The pair at its last work, with a faint copy of the stone it was sweeping for. */
export function paintLift(ctx, { stone, team, poses }, paintStone) {
  if (stone) { ctx.save(); ctx.globalAlpha = 0.6; paintStone(ctx, stone); ctx.restore(); }
  paintPair(ctx, team, poses);
}
