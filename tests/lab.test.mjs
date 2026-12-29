// Every lab drill, and every label, must be earned.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DRILLS } from '../game/lab/drills.js';
import { passes } from '../game/lab/drill-goals.js';
import { faultsOf, playDrill } from '../game/lab/drill-proof.js';
import { releaseThrough, releaseToStop } from '../game/physics/aim-weight.js';
import { Throw, makeStone, playOut } from '../game/physics/throw-simulation.js';
import { unsweptTwin } from '../game/replay/unswept-twin.js';
import { describe, endingsOf, isSweepSave, takenOut } from '../game/replay/shot-verdict.js';

for (const drill of DRILLS) test(`drill ${drill.id}, ${drill.family}, needs the right sweep and forgives a slow hand`, () => assert.deepEqual(faultsOf(drill), []));

test('there are four drills of each family', () => {
  for (const family of ['LAND', 'THREAD', 'STICK']) assert.equal(DRILLS.filter((drill) => drill.family === family).length, 4);
});

const thread = DRILLS.find((drill) => drill.family === 'THREAD');
const verdict = (played) => describe(played, unsweptTwin(played), { guard: thread.marked, drawn: passes(thread, played) });

test('SWEEP SAVE needs the save: not without a brush, not with too much', () => {
  assert.equal(verdict(playDrill(thread, [thread.sweep])), 'SWEEP SAVE');
  assert.notEqual(verdict(playDrill(thread, [])), 'SWEEP SAVE');
  assert.notEqual(verdict(playDrill(thread, [[0, 99]])), 'SWEEP SAVE');
});

test('the words beside the two lines say where each stone really ended', () => {
  const played = playDrill(thread, [thread.sweep]), words = endingsOf({ thrown: played, twin: unsweptTwin(played) });
  assert.deepEqual([words.real, words.twin, words.hit.id], ['IN THE HOUSE', 'GUARD', thread.marked]);
  const alone = (speed) => { const thrown = playOut(new Throw([], { id: 'me', team: 0, release: { ...releaseToStop({ x: 0, y: 0 }, 1), ...speed } })); return endingsOf({ thrown, twin: unsweptTwin(thrown) }); };
  assert.deepEqual(alone({}), { real: 'IN THE HOUSE', hit: null, twin: 'IN THE HOUSE' });
  assert.equal(alone({ speed: 9 }).real, 'OUT OF PLAY');
});

test('no SWEEP SAVE when the unswept stone would have missed the guard as well', () => {
  const played = playOut(new Throw([makeStone('far', 1, -3, 1.9)], { id: 'me', team: 0, release: releaseToStop({ x: 0, y: 0 }, 1) }));
  assert.equal(isSweepSave(played, unsweptTwin(played)), false);
  assert.equal(describe(played, unsweptTwin(played)), 'DRAW');
});

test('TAKEOUT means a rival left play, not that it was moved', () => {
  const at = { x: 0, y: 0 }, hit = (team, release) => playOut(new Throw([makeStone('target', team, at.x, at.y)], { id: 'me', team: 0, release }));
  const full = releaseThrough(at, 1, 7.3), hard = hit(1, full), soft = hit(1, releaseToStop({ x: 0.4, y: 0 }, 1)), own = hit(0, full);
  assert.equal(describe(hard, unsweptTwin(hard)), 'TAKEOUT');
  assert.ok(hard.left('target') && !hard.stones.some((stone) => stone.id === 'target'));
  assert.ok(soft.knocks.length && !soft.left('target'));
  assert.equal(describe(soft, unsweptTwin(soft)), 'CONTACT');
  assert.equal(takenOut(own).length, 0);
});
