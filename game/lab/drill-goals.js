// What each family of lab drill asks for.
import { touchesHouse } from '../physics/sheet-measures.js';

export const FAMILIES = {
  LAND: 'Stop inside the ring without touching a stone.',
  THREAD: 'Slip past the marked guard, then stop inside the ring.',
  STICK: 'Knock the marked stone out and keep yours in the house.',
};

const inRing = ({ stone }, { x, y, r }) => Math.hypot(stone.x - x, stone.y - y) <= r;

export function passes(drill, thrown) {
  if (thrown.left(thrown.stone.id)) return false;
  if (drill.family === 'STICK') return thrown.left(drill.marked) && touchesHouse(thrown.stone);
  return !thrown.knocks.length && inRing(thrown, drill.ring);
}
