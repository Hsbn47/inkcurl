// What a finished throw may be called. Every label on screen comes from here, so none can be claimed by hand.
import { HOUSE_RADIUS, isGuard, touchesHouse } from '../physics/sheet-measures.js';

/**
 * SWEEP SAVE needs all three: the twin hits a guard, the real stone touched nothing, and the draw came off.
 * In the lab `guard` is the marked stone and `drawn` the drill's own goal. In a match any guard counts, and the house is the goal.
 */
export function isSweepSave(thrown, twin, { guard = null, drawn = touchesHouse(thrown.stone) } = {}) {
  if (!twin.contact || thrown.knocks.length || thrown.left(thrown.stone.id) || !drawn) return false;
  if (guard) return twin.contact.id === guard;
  return isGuard(thrown.before.find((stone) => stone.id === twin.contact.id));
}

/** Rival stones this throw knocked out of play. A stone only moved off the button does not count. */
export function takenOut(thrown) {
  return thrown.exits.filter((stone) => stone.team !== thrown.stone.team && !stone.short);
}

export function describe(thrown, twin, goal) {
  if (isSweepSave(thrown, twin, goal)) return 'SWEEP SAVE';
  const out = takenOut(thrown).length;
  if (out) return out > 1 ? 'DOUBLE TAKEOUT' : 'TAKEOUT';
  if (thrown.exits.some((stone) => stone.id === thrown.stone.id)) return thrown.exits.some((stone) => stone.short) ? 'HOGGED' : 'THROUGH';
  if (thrown.knocks.length) return 'CONTACT';
  return touchesHouse(thrown.stone) ? 'DRAW' : 'GUARD';
}

const placeOf = (spot) => (touchesHouse(spot) ? 'IN THE HOUSE' : spot.x < -HOUSE_RADIUS ? 'SHORT OF THE HOUSE' : 'OUTSIDE THE HOUSE');

/** Where the two paths of an untouched stone ended, in words. `hit` is the stone the unswept twin ran into, or null. */
export function endingsOf({ thrown, twin }) {
  const hit = twin.contact && thrown.before.find((stone) => stone.id === twin.contact.id);
  return { real: thrown.left(thrown.stone.id) ? 'OUT OF PLAY' : placeOf(thrown.stone), hit, twin: hit ? (isGuard(hit) ? 'GUARD' : 'STONE') : placeOf(twin.path.at(-1)) };
}
