// Counting, hammer, turns and the end of a match.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../game/game-flow.js';
import { HOUSE_RADIUS, STONE_RADIUS } from '../game/physics/sheet-measures.js';
import { Throw, makeStone, playOut } from '../game/physics/throw-simulation.js';
import { releaseThrough } from '../game/physics/aim-weight.js';
import { brokeGuardZone } from '../game/rules/free-guard-zone.js';
import { Match } from '../game/rules/match.js';
import { scoreEnd } from '../game/rules/end-scoring.js';

const RED = 0, BLUE = 1;
const lie = (...stones) => stones.map(([team, x], i) => makeStone(`s${i}`, team, x, 0));
const endWith = (match, stones) => { match.thrown = 16; match.stones = stones; return match.closeEnd(); };

test('blue, blue, red counts two', () => {
  assert.deepEqual(scoreEnd(lie([BLUE, 0.2], [BLUE, 0.7], [RED, 1.1], [BLUE, 1.4])), { team: BLUE, points: 2, counting: ['s0', 's1'] });
});

test('a stone that only touches the outer ring counts, one just off it does not', () => {
  assert.equal(scoreEnd(lie([RED, HOUSE_RADIUS + STONE_RADIUS - 0.01])).points, 1);
  assert.equal(scoreEnd(lie([RED, HOUSE_RADIUS + STONE_RADIUS + 0.01])).team, null);
});

test('scoring gives up the hammer, a blank end keeps it', () => {
  const match = new Match({ hammer: BLUE });
  endWith(match, []);
  assert.equal(match.hammer, BLUE);
  match.startNextEnd(); endWith(match, lie([BLUE, 0.1]));
  assert.equal(match.hammer, RED);
  match.startNextEnd(); endWith(match, lie([BLUE, 0.1]));
  assert.equal(match.hammer, RED, 'a steal leaves the hammer where it was');
});

test('the hammer side throws last, eight stones each', () => {
  const match = new Match({ hammer: BLUE }), order = [];
  while (!match.endDone) { order.push(match.team); match.settle([]); }
  assert.deepEqual(order, Array.from({ length: 16 }, (_, i) => (i % 2 ? BLUE : RED)));
});

test('a tie goes to an extra end, and the extra end settles it', () => {
  const match = new Match({ ends: 1 });
  endWith(match, []);
  assert.equal(match.over, false);
  match.startNextEnd();
  assert.equal(match.extra, true);
  endWith(match, lie([RED, 0.1]));
  assert.deepEqual([match.over, ...match.score], [true, 1, 0]);
});

test('a rival guard knocked out before the sixth stone breaks the guard zone', () => {
  const guard = { x: -3.5, y: 0 }, hit = playOut(new Throw([makeStone('guard', BLUE, guard.x, guard.y)], { id: 'me', team: RED, release: releaseThrough(guard, 1, 7.4) }));
  assert.ok(hit.left('guard'));
  assert.equal(brokeGuardZone(hit, 4), true);
  assert.equal(brokeGuardZone(hit, 5), false);
});

test('two captains play a match to a winner, and a rematch starts clean', () => {
  const game = new Game();
  game.startMatch({ ends: 2, seed: 3, players: ['captain', 'captain'] });
  const shots = new Map();
  while (game.phase !== 'over') {
    if (game.phase === 'end') game.next(); else game.update(game.phase === 'slide' ? 1 / 30 : 1);
    if (game.phase === 'rest') shots.set(game.match.end, game.match.thrown);
  }
  const [red, blue] = game.match.score;
  assert.notEqual(red, blue);
  assert.ok([...shots.values()].every((count) => count === 16) && shots.size === game.match.history.length);
  game.rematch();
  assert.deepEqual([game.phase, game.match.end, game.match.thrown, game.board.length, game.last, ...game.match.score], ['aim', 1, 0, 0, null, 0, 0]);
});
