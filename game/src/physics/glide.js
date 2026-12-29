// How one stone slides: steady friction, and a curl that grows as the stone slows. Sweeping eases both.
const FRICTION = 0.62;
const CURL = 0.33;
const CURL_SOFTNESS = 0.55;
const SETTLE_SPEED = 0.3;
export const SWEEP_CARRY = 0.3;
export const SWEEP_HOLD = 0.92;

export const speedOf = (stone) => Math.hypot(stone.vx, stone.vy);

export function launch(stone, { speed, angle, handle }) {
  Object.assign(stone, { vx: speed * Math.cos(angle), vy: speed * Math.sin(angle), handle, moving: true });
}

/** Radians per second the heading turns. It fades out at a crawl, so a stone never spins on the spot. */
export function curlRate(speed, handle, sweep) {
  return handle * CURL / (speed + CURL_SOFTNESS) * Math.min(1, speed / SETTLE_SPEED) * (1 - SWEEP_HOLD * sweep);
}

/** Move one stone by one step. `sweep` runs from 0, brush up, to 1, brushing hard. */
export function glide(stone, sweep, dt) {
  const speed = speedOf(stone), slower = speed - FRICTION * (1 - SWEEP_CARRY * sweep) * dt;
  if (slower <= 0) { Object.assign(stone, { vx: 0, vy: 0, handle: 0, moving: false }); return; }
  const angle = Math.atan2(stone.vy, stone.vx) + curlRate(speed, stone.handle, sweep) * dt;
  stone.vx = slower * Math.cos(angle);
  stone.vy = slower * Math.sin(angle);
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  stone.turn += stone.handle * 1.1 * dt;
}
