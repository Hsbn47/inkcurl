// A drill only ships once this has played it: brushing must matter, timing must matter, and a person must be able to do it.
import { brushThrough } from '../physics/sweeping.js';
import { Throw, makeStone, playOut } from '../physics/throw-simulation.js';
import { unsweptTwin } from '../replay/unswept-twin.js';
import { passes } from './drill-goals.js';

/** How early or late a person may start and stop and still pass, in seconds. */
export const SLACK = 0.15;

export const boardOf = (drill) => drill.stones.map(({ id, team, x, y, turn = 0 }) => makeStone(id, team, x, y, turn));
export const throwOf = (drill) => new Throw(boardOf(drill), { id: 'you', team: 0, release: drill.release });
export const playDrill = (drill, spells) => playOut(throwOf(drill), brushThrough(spells));

/** The reasons a drill is not good enough. Empty means proven. */
export function faultsOf(drill) {
  const faults = [], [from, to] = drill.sweep;
  if (passes(drill, playDrill(drill, []))) faults.push('passes without sweeping');
  if (passes(drill, playDrill(drill, [[0, 99]]))) faults.push('passes by sweeping all the way');
  for (const early of [-SLACK, 0, SLACK]) for (const late of [-SLACK, 0, SLACK]) {
    if (!passes(drill, playDrill(drill, [[from + early, to + late]]))) faults.push(`fails at ${early} and ${late}`);
  }
  if (drill.family === 'THREAD' && unsweptTwin(throwOf(drill)).contact?.id !== drill.marked) faults.push('the unswept stone misses the guard');
  return faults;
}
