// Moments worth a picture. Each is reached by playing: a proven lab drill, or a whole match between two captains from its seed.
import { STEP } from './physics/sheet-measures.js';

/** Every match picture comes from this one match, so its scores follow on from picture to picture. */
const seed = 120400;
/** One throw of it is not the captain's: it is aimed, let go and brushed through the controls a player has. `brush` is in seconds after release. */
const hand = { end: 3, shot: 14, aim: { spot: { x: 0, y: -0.2 }, power: 0.19, handle: 1 }, brush: [3.57, 5.57] };

export const MOMENTS = {
  sweep: { seed, hand, end: 3, shot: 12, phase: 'slide', past: -3.9 },
  cover: { seed, hand, end: 3, shot: 14, phase: 'rest', review: true },
  end: { seed, hand, end: 2, phase: 'end' },
  final: { seed, hand, phase: 'over' },
  lab: { drill: 10 },
};

function playDrill(game, index) {
  game.startDrill(index);
  const [from, to] = game.drill.sweep;
  game.release();
  while (game.phase === 'slide') { game.held = game.thrown.time >= from && game.thrown.time < to; game.update(STEP); }
}

function playByHand(game, { aim, brush: [from, to] }) {
  const { players, team } = game;
  game.players = players.map((who, side) => (side === team ? 'human' : who));
  game.setAim(aim); game.release();
  while (game.phase === 'slide') { game.held = game.thrown.time >= from && game.thrown.time < to; game.update(STEP); }
  game.players = players;
}

function playMatch(game, { seed, hammer, hand, end, shot, phase, past, review }) {
  game.startMatch({ seed, hammer, players: ['captain', 'captain'] });
  const there = () => game.phase === phase && (!end || game.match.end === end)
    && (!shot || (phase === 'slide' ? game.match.shot : game.last.shot) === shot) && (past === undefined || game.thrown.stone.x >= past);
  while (!there()) {
    if (game.phase === 'over') throw new Error('This match ended before its moment came.');
    if (game.phase === 'end') game.next();
    else if (hand && game.phase === 'aim' && game.match.end === hand.end && game.match.shot === hand.shot) playByHand(game, hand);
    else game.update(game.phase === 'slide' ? STEP : 1);
  }
  if (review) game.reviewing = true;
}

export function reach(game, moment) {
  // The drills before it are solved on the way there, each with its own proven sweep, as a player who works through the lab would.
  if ('drill' in moment) for (let index = 0; index <= moment.drill; index++) playDrill(game, index);
  else playMatch(game, moment);
}
