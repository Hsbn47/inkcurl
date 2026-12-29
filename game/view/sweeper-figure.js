// A sweeper built from limbs, seen from the side as they walk with the stone. Joints are metres: `x` along the throw, `y` across the ice, `z` up.
import { INK, TONES, disc } from './ink.js';
import { dome, limb, seen, shadowOf, tones } from './oblique-view.js';

const EDGE = 0.036;

function outlined(ctx, shape, fill) {
  ctx.beginPath(); shape();
  ctx.lineJoin = 'round'; ctx.strokeStyle = INK.line; ctx.lineWidth = EDGE * 2; ctx.stroke();
  ctx.fillStyle = fill; ctx.fill();
}
/** A bent limb in one piece: both bones share one outline, so no line cuts across the joint. */
function bent(ctx, [a, b, c], [ra, rb, rc], shades) {
  const [from, mid, to] = [a, b, c].map(seen);
  outlined(ctx, () => { limb(ctx, from, ra, mid, rb); limb(ctx, mid, rb, to, rc); }, shades[1]);
  for (const [p, rp, q, rq] of [[from, ra, mid, rb], [mid, rb, to, rc]]) { ctx.beginPath(); limb(ctx, p, rp, q, rq); ctx.fillStyle = tones(ctx, p, q, Math.max(rp, rq), shades); ctx.fill(); }
}
const between = (a, b, share) => ({ x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share, z: a.z + (b.z - a.z) * share });

/** Everything casts one shadow, so no part of it is darker than another. */
export function paintFigureShadow(ctx, { hip, neck, head, elbows, hands, knees, feet, pad, tip }) {
  const fall = (a, ra, b, rb) => limb(ctx, shadowOf(a), ra, shadowOf(b), rb);
  ctx.fillStyle = 'rgb(6 34 74 / 0.3)'; ctx.beginPath();
  fall(hip, 0.17, neck, 0.2); fall(neck, 0.12, head, 0.15); fall(pad, 0.04, tip, 0.03);
  for (const i of [0, 1]) { fall(hip, 0.13, knees[i], 0.1); fall(knees[i], 0.1, feet[i], 0.08); fall(neck, 0.1, elbows[i], 0.07); fall(elbows[i], 0.07, hands[i], 0.06); }
  ctx.fill();
}

function paintLeg(ctx, hip, knee, foot, ahead) {
  const heel = { x: foot.x - ahead.x * 0.08, y: foot.y - ahead.y * 0.08, z: foot.z }, toe = { x: foot.x + ahead.x * 0.17, y: foot.y + ahead.y * 0.17, z: foot.z };
  const [back, front] = [heel, toe].map((spot) => seen({ ...spot, z: spot.z + 0.05 })), sole = [heel, toe].map((spot) => seen({ ...spot, z: spot.z + 0.01 }));
  outlined(ctx, () => limb(ctx, sole[0], 0.072, sole[1], 0.066), INK.white);
  outlined(ctx, () => limb(ctx, back, 0.074, front, 0.058), TONES.glove[1]);
  outlined(ctx, () => limb(ctx, sole[0], 0.066, sole[1], 0.06), INK.white);
  ctx.beginPath(); limb(ctx, back, 0.074, front, 0.058); ctx.fillStyle = TONES.glove[1]; ctx.fill();
  bent(ctx, [hip, knee, { ...foot, z: foot.z + 0.15 }], [0.15, 0.112, 0.075], TONES.cloth);
}

/** The jacket: hem to shoulders, with the team's one stripe or two down its side, as on its stones. */
function paintJacket(ctx, team, hip, neck) {
  const [low, high] = [hip, neck].map(seen), shades = TONES.team[team], shape = () => limb(ctx, low, 0.175, high, 0.2);
  outlined(ctx, shape, tones(ctx, low, high, 0.2, shades));
  ctx.save(); ctx.beginPath(); shape(); ctx.clip();
  const long = Math.hypot(high.x - low.x, high.y - low.y) || 1, x = (high.x - low.x) / long, y = (high.y - low.y) / long;
  ctx.transform(x, y, -y, x, low.x, low.y);
  ctx.fillStyle = INK.white;
  for (const at of team ? [-0.045, 0.045] : [0]) ctx.fillRect(-0.3, at - (team ? 0.02 : 0.036), long + 0.6, team ? 0.04 : 0.072);
  ctx.fillStyle = INK.line; ctx.fillRect(-0.3, -0.5, 0.185, 1);
  ctx.restore();
}

function paintArm(ctx, team, shoulder, elbow, hand) {
  bent(ctx, [shoulder, elbow, hand], [0.105, 0.085, 0.066], TONES.team[team]);
  const from = seen(between(elbow, hand, 0.72)), to = seen(between(elbow, hand, 0.86));
  ctx.strokeStyle = INK.white; ctx.lineWidth = 0.135; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
}

function paintGlove(ctx, hand) {
  const spot = seen(hand);
  disc(ctx, spot.x, spot.y, 0.082, dome(ctx, spot, 0.082, TONES.glove), INK.line, 0.026);
}

/** A head in profile under a team cap: the crown carries the stone's stripes and the peak points along the throw. */
function paintHead(ctx, team, neck, head, way, plait) {
  const spot = seen(head), base = seen(neck), radius = 0.155, [lit, plain, dark] = TONES.team[team];
  ctx.save(); ctx.translate(spot.x, spot.y); ctx.scale(way, 1); ctx.rotate(0.2);
  if (plait) outlined(ctx, () => limb(ctx, { x: -0.11, y: 0.03 }, 0.07, { x: -0.36, y: 0.15 }, 0.034), TONES.hair[plait - 1]);
  ctx.save(); ctx.rotate(-0.2); outlined(ctx, () => limb(ctx, { x: (base.x - spot.x) * way, y: base.y - spot.y }, 0.09, { x: 0, y: 0.02 }, 0.09), TONES.skin[1]); ctx.restore();
  // The face, then the hair behind the ear.
  outlined(ctx, () => { ctx.arc(0, 0, radius, 0, Math.PI * 2); limb(ctx, { x: 0.1, y: 0.04 }, 0.075, { x: 0.15, y: 0.035 }, 0.028); }, TONES.skin[0]);
  ctx.beginPath(); ctx.arc(0, 0, radius, Math.PI * 0.62, Math.PI * 1.2); ctx.lineTo(-0.02, -0.02); ctx.closePath(); ctx.fillStyle = TONES.hair[(plait || 1) - 1]; ctx.fill();
  disc(ctx, 0.085, 0.012, 0.02, INK.line);
  // The peak goes on before the crown, so the crown sits over its root.
  outlined(ctx, () => limb(ctx, { x: 0.08, y: -0.052 }, 0.036, { x: 0.28, y: -0.028 }, 0.022), dark);
  const crown = () => { ctx.arc(0, -0.03, radius + 0.018, Math.PI, 0); ctx.lineTo(radius + 0.018, -0.03); ctx.closePath(); };
  outlined(ctx, crown, plain);
  ctx.save(); ctx.beginPath(); crown(); ctx.clip();
  disc(ctx, -0.05, -0.12, 0.1, lit); ctx.fillStyle = dark; ctx.fillRect(-0.3, -0.055, 0.6, 0.05);
  ctx.fillStyle = INK.white;
  for (const at of team ? [-0.052, 0.052] : [0]) { ctx.beginPath(); ctx.ellipse(at, -0.06, team ? 0.02 : 0.034, 0.2, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  ctx.restore();
}

/** The broom: a pole down to a yellow head on a dark pad that lies flat on the ice, across the path. */
function paintBroom(ctx, pad, tip, across) {
  const low = seen(pad), high = seen(tip), way = Math.atan2(across.y, across.x);
  const block = (rise, color, long, wide) => {
    ctx.save(); ctx.translate(low.x, low.y - rise); ctx.rotate(way); ctx.beginPath(); ctx.roundRect(-long / 2, -wide / 2, long, wide, 0.045);
    ctx.strokeStyle = INK.line; ctx.lineWidth = EDGE * 1.6; ctx.stroke(); ctx.fillStyle = color; ctx.fill(); ctx.restore();
  };
  block(-0.02, '#38507a', 0.5, 0.21); block(0.012, TONES.sun[2], 0.48, 0.19); block(0.045, TONES.sun[1], 0.48, 0.19);
  ctx.lineCap = 'round';
  for (const [color, width, aside] of [[INK.line, 0.105, 0], [TONES.pole[1], 0.058, 0], [TONES.pole[0], 0.02, -0.01]]) {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(low.x + aside, low.y - 0.05 + aside); ctx.lineTo(high.x + aside, high.y + aside); ctx.stroke();
  }
}

/** Paint one sweeper from back to front. The broom is on the path's side of them: in front of the body from across the ice, behind it from here. */
export function paintFigure(ctx, team, pose) {
  const { hip, neck, head, shoulders, elbows, hands, knees, feet, pad, tip, ahead, across, plait } = pose;
  const body = () => { paintJacket(ctx, team, hip, neck); paintHead(ctx, team, neck, head, Math.sign(ahead.x) || 1, plait); };
  const arm = (i) => paintArm(ctx, team, shoulders[i], elbows[i], hands[i]);
  if (across.y < 0) {
    arm(1); paintLeg(ctx, hip, knees[1], feet[1], ahead); paintLeg(ctx, hip, knees[0], feet[0], ahead);
    body(); paintBroom(ctx, pad, tip, across); arm(0); hands.forEach((hand) => paintGlove(ctx, hand));
  } else {
    paintBroom(ctx, pad, tip, across); arm(1); hands.forEach((hand) => paintGlove(ctx, hand));
    paintLeg(ctx, hip, knees[1], feet[1], ahead); paintLeg(ctx, hip, knees[0], feet[0], ahead); body(); arm(0); paintGlove(ctx, hands[0]);
  }
}
