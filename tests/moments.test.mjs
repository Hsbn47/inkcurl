// The four pictures: one match, told in order, with every number read from the game.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../game/game-flow.js';
import { MOMENTS, reach } from '../game/picture-moments.js';
import { liftOf } from '../game/view/sweepers.js';
import { brushThrough } from '../game/physics/sweeping.js';
import { touchesHouse } from '../game/physics/sheet-measures.js';
import { Throw, playOut } from '../game/physics/throw-simulation.js';
import { seen } from '../game/view/oblique-view.js';

const at = (name) => { const game = new Game(); reach(game, MOMENTS[name]); return game; };

test('the pictures show one match, and its score follows on', () => {
  const [end, sweep, cover, final] = ['end', 'sweep', 'cover', 'final'].map(at);
  assert.equal(new Set([end, sweep, cover, final].map((game) => game.setup.seed)).size, 1);
  assert.deepEqual([end, sweep, cover, final].map((game) => game.match.score.join('-')), ['2-2', '2-2', '2-2', '4-3']);
  assert.deepEqual(final.match.history.slice(0, 2), end.match.history);
  assert.ok(sweep.match.end === cover.last.end && sweep.match.shot < cover.last.shot);

  assert.ok(sweep.sweep > 0.9 && sweep.thrown.stone.moving);
  assert.equal(sweep.called, 'DRAW');
  assert.equal(end.result.points, 2);
  assert.ok(end.board.filter(touchesHouse).length >= 8);
  assert.equal(cover.last.label, 'SWEEP SAVE');
  assert.equal(final.last.label, 'TAKEOUT');
  assert.equal(final.result.points, 2);
  assert.deepEqual(final.last.thrown.exits.map(({ team }) => team === final.last.team), [false]);
});

test('the one throw made by hand ends where its release and its brush time put it', () => {
  const { last } = at('cover'), { brush: [from, to] } = MOMENTS.cover.hand;
  const again = playOut(new Throw(last.thrown.before, { id: 'again', team: last.team, release: last.thrown.release }), brushThrough([[from, to]]));
  assert.ok(Math.hypot(again.stone.x - last.thrown.stone.x, again.stone.y - last.thrown.stone.y) < 0.05);
});

test('in a review the brooms stand where they last touched the ice, off the unswept path', () => {
  const { last } = at('cover'), path = last.track.get(last.thrown.stone.id), lifted = path.findLast((point) => point.sweep >= 0.35);
  const { poses } = liftOf(last), { pad } = poses.at(-1);
  assert.ok(Math.hypot(pad.x - lifted.x, pad.y - lifted.y) < 0.35);
  for (const { pad: { x, y } } of poses) assert.ok(path.some((point) => Math.hypot(point.x - x, point.y - y) < 0.2));
  const side = Math.sign(last.twin.path.at(-1).y - lifted.y);
  assert.ok(path.find((point) => point.sweep >= 0.35).x > -9, 'the picture reaches back to -11.6 m and shows the stone curling before the brush works');
  for (const { head, hip } of poses) for (const joint of [head, hip]) assert.equal(Math.sign(joint.y - lifted.y), -side);
});

test('the slanted view never moves a spot on the ice', () => {
  assert.deepEqual(seen({ x: -3.2, y: 1.4 }), { x: -3.2, y: 1.4 });
  assert.ok(seen({ x: 0, y: 0, z: 1 }).y < 0);
});
