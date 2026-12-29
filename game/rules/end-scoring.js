// Counting an end once all sixteen stones are at rest.
import { distanceToButton, touchesHouse } from '../physics/sheet-measures.js';

/** `{ team, points, counting }`. A blank end, or two stones measuring level, scores nothing: team is null. */
export function scoreEnd(stones) {
  const eligible = stones.filter(touchesHouse).sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (!eligible.length) return { team: null, points: 0, counting: [] };
  const [shot] = eligible;
  const rival = eligible.find((stone) => stone.team !== shot.team);
  const limit = rival ? distanceToButton(rival) : Infinity;
  const counting = eligible.filter((stone) => stone.team === shot.team && distanceToButton(stone) < limit);
  return { team: counting.length ? shot.team : null, points: counting.length, counting: counting.map((stone) => stone.id) };
}
