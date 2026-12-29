// What a throw must do: slide, curl, answer the brush, and hit what it touches.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../game/game-flow.js';
import { DRILLS } from '../game/lab/drills.js';
import { releaseToStop, speedAt, weightOf } from '../game/physics/aim-weight.js';
import { brushThrough } from '../game/physics/sweeping.js';
import { resolveContacts } from '../game/physics/stone-contact.js';
import { STEP, STONE_RADIUS, distanceToButton } from '../game/physics/sheet-measures.js';
import { Throw, makeStone, playOut } from '../game/physics/throw-simulation.js';
import { unsweptTwin } from '../game/replay/unswept-twin.js';

const draw = releaseToStop({ x: 0, y: 0 }, 1);
const thrown = (release, stones = []) => new Throw(stones, { id: 'me', team: 0, release });

test('a draw aimed at the button rests on it', () => {
  assert.ok(distanceToButton(playOut(thrown(draw)).stone) < 0.05);
});

test('a weight is named after where its stone stops', () => {
  for (const [x, name] of [[-3.5, 'GUARD'], [-1.5, 'DRAW'], [1.5, 'DRAW'], [2.6, 'HIT']]) assert.equal(weightOf(releaseToStop({ x, y: 0 }, 1).speed), name);
  assert.equal(weightOf(speedAt(1)), 'HIT');
});

test('without a brush the stone and its twin share one path', () => {
  const real = thrown(draw), path = [{ x: real.stone.x, y: real.stone.y }];
  while (!real.done) { real.step(0); path.push({ x: real.stone.x, y: real.stone.y }); }
  assert.deepEqual(unsweptTwin(real).path, path);
});

test('the marked parting is where the brush pulled the two paths apart', () => {
  const game = new Game();
  game.startDrill(4); game.release();
  const [from, to] = game.drill.sweep;
  while (game.phase === 'slide') { game.held = game.thrown.time >= from && game.thrown.time < to; game.update(STEP); }
  const { parting, twin, track, thrown } = game.last, path = track.get(thrown.stone.id);
  const beside = ({ x }) => twin.path.reduce((near, point) => (Math.abs(point.x - x) < Math.abs(near.x - x) ? point : near));
  assert.ok(parting.time > from && parting.x < twin.contact.x);
  for (const point of path.filter(({ time }) => time < parting.time)) assert.ok(Math.abs(point.y - beside(point).y) < 0.035);
});

test('an unswept stone never parts from its twin', () => {
  const game = new Game();
  game.startDrill(4); game.release();
  while (game.phase === 'slide') game.update(STEP);
  assert.equal(game.last.parting, null);
});

test('the twin meets the same guard the real stone met', () => {
  const on = unsweptTwin(thrown(draw)).path.find(({ x }) => x > -3);
  const real = playOut(thrown(draw, [makeStone('guard', 1, on.x, on.y)])), { contact } = unsweptTwin(real);
  assert.equal(contact.id, 'guard');
  assert.deepEqual([contact.x, contact.y], [real.knocks[0].x, real.knocks[0].y]);
});

test('turning the handle over mirrors the curl', () => {
  const release = { speed: 5.2, angle: 0 };
  const one = playOut(thrown({ ...release, handle: 1 })).stone, two = playOut(thrown({ ...release, handle: -1 })).stone;
  assert.ok(one.y * two.y < 0);
  assert.ok(Math.abs(one.y + two.y) < 1e-9 && Math.abs(one.x - two.x) < 1e-9);
});

test('sweeping carries a stone further and holds it straighter', () => {
  const release = { speed: 4.9, angle: 0, handle: 1 };
  const bare = playOut(thrown(release)).stone, swept = playOut(thrown(release), brushThrough([[3, 6]])).stone;
  assert.ok(swept.x > bare.x + 1);
  assert.ok(Math.abs(Math.atan2(swept.y, swept.x + 22)) < Math.abs(Math.atan2(bare.y, bare.x + 22)));
});

test('stones touch at exactly one diameter between centres', () => {
  const pair = (gap) => [{ ...makeStone('a', 0, 0, 0), vx: 1, moving: true }, makeStone('b', 1, gap, 0)];
  assert.equal(resolveContacts(pair(STONE_RADIUS * 2 + 1e-6)).length, 0);
  assert.equal(resolveContacts(pair(STONE_RADIUS * 2 - 1e-6)).length, 1);
});

test('a knock neither makes nor loses momentum', () => {
  const stones = [{ ...makeStone('a', 0, 0, 0), vx: 3, vy: 0.4, moving: true }, makeStone('b', 1, 0.4, 0.15)];
  resolveContacts(stones);
  assert.ok(Math.abs(stones[0].vx + stones[1].vx - 3) < 1e-9 && Math.abs(stones[0].vy + stones[1].vy - 0.4) < 1e-9);
});

test('a stone short of the hog line comes off', () => {
  const short = playOut(thrown(releaseToStop({ x: -8, y: 0 }, 1)));
  assert.ok(short.exits[0].short && !short.stones.length);
});

test('the frame rate does not change where a stone rests', () => {
  const finish = (fps) => {
    const game = new Game();
    game.startDrill(4); game.release();
    while (game.phase === 'slide') game.update(1 / fps);
    return game.last.thrown.stones.map(({ x, y }) => [x, y]);
  };
  assert.deepEqual(finish(30), finish(144));
  assert.deepEqual(finish(60), finish(144));
});

test('opening and closing the review leaves the board alone', () => {
  const game = new Game();
  game.startMatch(); game.release();
  while (game.phase === 'slide') game.update(1 / 60);
  const board = JSON.stringify(game.board);
  for (let i = 0; i < 4; i++) { game.toggleReview(); game.update(1 / 60); }
  assert.equal(JSON.stringify(game.board), board);
  assert.equal(DRILLS.length, 12);
});
