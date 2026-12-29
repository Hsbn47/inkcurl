// Turning a called spot into a release. Ice is the same everywhere, so one unswept path can be swung to any angle.
import { launch, glide } from './friction-curl.js';
import { makeStone } from './throw-simulation.js';
import { HOUSE_RADIUS, RELEASE, STEP, STONE_RADIUS } from './sheet-measures.js';

export const SLOWEST = 4.4, FASTEST = 7.6;
export const powerOf = (speed) => (speed - SLOWEST) / (FASTEST - SLOWEST);
export const speedAt = (power) => SLOWEST + power * (FASTEST - SLOWEST);

/** What a skip calls this weight, by where a stone let go with it stops on clear ice: short of the house, in it, or through it. */
export const weightOf = (() => {
  let house = null;
  return (speed) => {
    house ??= [-1, 1].map((side) => releaseToStop({ x: side * (HOUSE_RADIUS + STONE_RADIUS), y: 0 }, 1).speed);
    return speed < house[0] ? 'GUARD' : speed <= house[1] ? 'DRAW' : 'HIT';
  };
})();

/** Where a stone let go straight ahead travels on empty ice, relative to its release. */
function straightPath(speed, handle) {
  const stone = makeStone('trial', 0, 0, 0), path = [{ x: 0, y: 0 }];
  launch(stone, { speed, angle: 0, handle });
  while (stone.moving) { glide(stone, 0, STEP); path.push({ x: stone.x, y: stone.y }); }
  return path;
}

const reach = (point) => Math.hypot(point.x, point.y);
const bearing = (point) => Math.atan2(point.y, point.x);

/** The release that stops on `spot` with no sweeping. */
export function releaseToStop(spot, handle) {
  const goal = { x: spot.x - RELEASE.x, y: spot.y - RELEASE.y };
  let slow = 2, fast = FASTEST, end;
  for (let i = 0; i < 22; i++) {
    const speed = (slow + fast) / 2;
    end = straightPath(speed, handle).at(-1);
    if (reach(end) < reach(goal)) slow = speed; else fast = speed;
  }
  return { speed: slow, angle: bearing(goal) - bearing(end), handle };
}

/** The release at `speed` that runs at `spot`: through it, or as far towards it as that speed goes. */
export function releaseToward(spot, handle, speed) {
  const goal = { x: spot.x - RELEASE.x, y: spot.y - RELEASE.y }, path = straightPath(speed, handle);
  const passing = path.find((point) => reach(point) >= reach(goal));
  return { speed, angle: bearing(goal) - bearing(passing ?? path.at(-1)), handle, gets: Boolean(passing) };
}

/** The same, or null when it stops before getting there. */
export function releaseThrough(spot, handle, speed) {
  const release = releaseToward(spot, handle, speed);
  return release.gets ? release : null;
}
