// Moments worth a picture. Each is reached by playing: a proven lab drill, or a whole match between two captains from its seed.
import { STEP } from './physics/sheet.js';

export const MOMENTS = {
  cover: { seed: 19, end: 3, shot: 16, phase: 'rest', review: true },
  sweep: { seed: 2003, end: 4, shot: 16, phase: 'slide', past: -3.2 },
  end: { seed: 1008, end: 3, phase: 'end' },
  final: { seed: 2016, phase: 'over', review: true },
  lab: { drill: 4 },
};

function playDrill(game, index) {
  game.startDrill(index);
  const [from, to] = game.drill.sweep;
  game.release();
  while (game.phase === 'slide') { game.held = game.thrown.time >= from && game.thrown.time < to; game.update(STEP); }
}

function playMatch(game, { seed, end, shot, phase, past, review }) {
  game.startMatch({ seed, players: ['captain', 'captain'] });
  const there = () => game.phase === phase && (!end || game.match.end === end)
    && (!shot || (phase === 'slide' ? game.match.shot : game.last.shot) === shot) && (past === undefined || game.thrown.stone.x >= past);
  while (!there()) {
    if (game.phase === 'over') throw new Error('This match ended before its moment came.');
    if (game.phase === 'end') game.next(); else game.update(game.phase === 'slide' ? STEP : 1);
  }
  if (review) game.reviewing = true;
}

export function reach(game, moment) {
  if ('drill' in moment) playDrill(game, moment.drill);
  else playMatch(game, moment);
}
