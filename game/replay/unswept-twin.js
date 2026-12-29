// The unswept twin: the same stone, let go the same way onto the same board, with nobody sweeping.
import { Throw } from '../physics/throw-simulation.js';

/** Metres apart before two paths read as two. */
const CLEAR = 0.03;

/**
 * Follow the twin until it first touches a stone or comes to rest. Nothing past that point is claimed.
 * `contact` is the stone it would have hit, or null.
 */
export function unsweptTwin({ before, stone: { id, team }, release }) {
  const twin = new Throw(before, { id, team, release });
  const path = [{ x: twin.stone.x, y: twin.stone.y }];
  while (twin.stone.moving && !twin.knocks.length && !twin.left(id)) {
    twin.step(0);
    path.push({ x: twin.stone.x, y: twin.stone.y });
  }
  const [knock] = twin.knocks;
  return { path, contact: knock ? { x: knock.x, y: knock.y, id: knock.a === id ? knock.b : knock.a } : null };
}

/** Where the swept path leaves the unswept one: the first point of the track that lies clear of the twin's. */
export function partingOf(track, { path }) {
  let i = 0;
  return track.find(({ x, y }) => {
    while (i < path.length - 1 && path[i + 1].x <= x) i++;
    return Math.abs(path[i].y - y) > CLEAR;
  }) ?? null;
}
