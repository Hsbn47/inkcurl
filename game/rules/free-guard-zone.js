// The five-rock rule: until five stones have been thrown, a rival guard may be moved but not knocked out of play.
import { isGuard } from '../physics/sheet-measures.js';

export const SAFE_STONES = 5;

export function brokeGuardZone(thrown, thrownBefore) {
  if (thrownBefore >= SAFE_STONES) return false;
  return thrown.before.some((stone) => stone.team !== thrown.stone.team && isGuard(stone) && thrown.left(stone.id));
}
