// The computer captain: picks a throw by playing candidates ahead, then calls the brush on and off the same way.
import { FASTEST, releaseThrough, releaseToStop } from '../physics/aim-weight.js';
import { brushThrough } from '../physics/sweeping.js';
import { STEP, distanceToButton, touchesHouse } from '../physics/sheet-measures.js';
import { Throw, playOut } from '../physics/throw-simulation.js';
import { brokeGuardZone } from '../rules/free-guard-zone.js';
import { STONES_EACH } from '../rules/match.js';
import { scoreEnd } from '../rules/end-scoring.js';
import { slipped } from './release-slip.js';

/** Early in an end a captain would rather build than hit. This much worth fades to nothing by the last stone. */
const PATIENCE = 2.6;
/** How often one of the first four stones goes up as a guard. */
const OPENING_STONES = 4, OPENING_GUARDS = 0.7;
/** A draw can be let go this many metres light, to be brought in by this spell of brushing. */
const LIGHT = 2.5, CARRY = [[3.3, 7]];
const LOOK_EVERY = 0.4;
const SPELLS = [0, 0.5, 1.3, 2.6, 4.4];

/** What a board is worth to `team`: the count if the end stopped now, and how near everyone lies. */
function worth(stones, team, last) {
  const { team: scoring, points } = scoreEnd(stones);
  const count = scoring === null ? 0 : scoring === team ? points : -points;
  if (last) return count;
  const near = stones.reduce((sum, stone) => sum + (stone.team === team ? 1 : -1) * Math.max(0, 1 - distanceToButton(stone) / 3.6), 0);
  return count + near * 0.5;
}

export class Captain {
  constructor(random) { this.random = random; }

  /** The best of a handful of draws, guards and hits, let go with a human slip. */
  chooseRelease(match) {
    const { team, stones, thrown } = match, last = thrown === STONES_EACH * 2 - 1;
    const spot = (x, y, spread) => ({ x: x + (this.random() - 0.5) * spread, y: y + (this.random() - 0.5) * spread });
    const guarding = thrown < OPENING_STONES && this.random() < OPENING_GUARDS;
    const spots = guarding ? [spot(-3.1, 0, 1)] : [spot(0, 0, 0.3), spot(0, 0, 1.6), spot(-0.2, 0, 2.2)];
    const called = guarding ? 'GUARD' : 'DRAW', calls = spots.flatMap((target) => [1, -1].flatMap((handle) => [
      { called, target, release: releaseToStop(target, handle), spells: [] },
      { called, target, release: releaseToStop({ x: target.x - LIGHT, y: target.y }, handle), spells: CARRY },
    ]));
    const rivals = stones.filter((stone) => stone.team !== team && touchesHouse(stone)).sort((a, b) => distanceToButton(a) - distanceToButton(b));
    for (const rival of guarding ? [] : rivals.slice(0, 3)) for (const handle of [1, -1]) for (const speed of [6.3, FASTEST - 0.3]) {
      const release = releaseThrough({ x: rival.x, y: rival.y + (this.random() - 0.5) * 0.2 }, handle, speed);
      if (release) calls.push({ called: 'HIT', target: { x: rival.x, y: rival.y }, release, spells: [] });
    }
    this.guarding = guarding;
    let best = null;
    for (const { called, target, release, spells } of calls) {
      const played = playOut(new Throw(stones, { id: 'trial', team, release }), brushThrough(spells));
      const hitting = played.exits.length ? PATIENCE * (1 - thrown / (STONES_EACH * 2 - 1)) : 0;
      const value = brokeGuardZone(played, thrown) ? -99 : worth(played.stones, team, last) - hitting + this.random() * 0.25;
      if (!best || value > best.value) best = { value, called, target, release };
    }
    Object.assign(this, { called: best.called, target: best.target });
    return slipped(best.release, this.random);
  }

  /** Whether to brush now. Looks again every so often, playing a few spells ahead and keeping the shortest good one. */
  wantsBrush(thrown, match) {
    if (thrown.time < STEP) Object.assign(this, { nextLook: 0, brushing: false });
    if (this.guarding) return false;
    if (!thrown.stone.moving || thrown.knocks.length) return false;
    if (thrown.time >= this.nextLook) {
      this.nextLook = thrown.time + LOOK_EVERY;
      const last = match.thrown === STONES_EACH * 2 - 1;
      const values = SPELLS.map((seconds) => {
        const ahead = thrown.fork(), until = thrown.time + seconds;
        return worth(playOut(ahead, ({ time }) => (time < until ? 1 : 0)).stones, thrown.stone.team, last) - seconds * 0.01;
      });
      this.brushing = values.indexOf(Math.max(...values)) > 0;
    }
    return this.brushing;
  }
}
