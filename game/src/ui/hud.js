// The words and numbers over the ice. Everything here is read from the game; nothing is typed in.
import { FAMILIES } from '../lab/goals.js';
import { DRILLS } from '../lab/drills.js';
import { powerOf } from '../physics/aim.js';
import { TEAMS } from '../rules/match.js';

const HAMMER = '<svg class="hammer" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h11l4 3v3h-5v10H8V11H3z"/></svg>';
const TURN = (handle) => `<svg class="turn" viewBox="0 0 24 24" aria-hidden="true"><g ${handle > 0 ? '' : 'transform="matrix(-1 0 0 1 24 0)"'}><path d="M4.5 13a7.5 7.5 0 1 0 3-6" fill="none" stroke="currentColor" stroke-width="3.4"/><path d="M10.8 1.6 4.2 8.2l8.4 1.8z"/></g></svg>`;
const button = (act, text, main = false) => `<button type="button" data-act="${act}"${main ? ' class="main"' : ''}>${text}</button>`;

function band(game) {
  const { match, last } = game;
  if (!match) return '';
  const reviewing = game.reviewing && last, end = reviewing ? last.end : match.end, shot = reviewing || game.phase === 'rest' ? last.shot : match.shot;
  const side = (team) => `<div class="side team${team}${game.phase !== 'over' && game.team === team ? ' up' : ''}"><div class="name"><b>${TEAMS[team]}</b>${match.hammer === team && !match.over ? `<span class="last">${HAMMER}HAMMER</span>` : ''}</div><output>${match.score[team]}</output></div>`;
  return `${side(0)}<div class="count"><span>${end > match.ends ? 'EXTRA END' : `END ${end}/${match.ends}`}</span><span>SHOT ${shot}/16</span></div>${side(1)}`;
}

function call(game) {
  const { phase, last, sweep } = game;
  if (game.reviewing) return game.drill && !game.passed && last.label !== 'SWEEP SAVE' ? 'NOT YET' : last.label;
  if (phase === 'slide' && !game.thrown.knocks.length && game.thrown.stone.moving) return sweep > 0.05 ? 'SWEEP ON' : '';
  return phase === 'rest' ? last.label : '';
}

function lab(game) {
  if (!game.drill) return '';
  const number = `<b>LAB ${String(game.drillIndex + 1).padStart(2, '0')}/${DRILLS.length}</b>`;
  return `${number}<span>${game.reviewing ? game.drill.family : `${game.drill.family}. ${FAMILIES[game.drill.family]}`}</span>`;
}

function plate(game) {
  if (game.phase !== 'slide') return '';
  const { speed, handle } = game.thrown.release;
  return `<span>POWER ${Math.round(Math.max(0, powerOf(speed)) * 100)}%</span>${TURN(handle)}`;
}

function tools(game) {
  const { phase, reviewing } = game;
  if (reviewing) return game.drill ? button('retry', 'Throw it again') + button('next', 'Next drill', true) + button('menu', 'Menu') : button('review', 'Close review', true);
  if (phase === 'aim') {
    const handles = game.aimable ? `<span class="handles">${[-1, 1].map((handle) => `<button type="button" data-act="handle" data-handle="${handle}" aria-pressed="${game.aim.handle === handle}" aria-label="${handle > 0 ? 'Clockwise handle, E' : 'Counter-clockwise handle, Q'}">${TURN(handle)}${handle > 0 ? 'E' : 'Q'}</button>`).join('')}</span>` : '';
    return handles + (game.drill ? button('release', 'Let go', true) : '') + (game.last ? button('review', 'Review') : '') + button('menu', 'Menu');
  }
  if (phase === 'rest') return button('next', game.match?.endDone ? 'Count the end' : 'Next stone', true) + button('review', 'Review');
  return '';
}

function card(game) {
  const { phase, match, result } = game;
  if ((phase !== 'end' && phase !== 'over') || game.reviewing) return '';
  const [red, blue] = match.score, columns = Math.max(match.ends, match.history.length);
  const row = (team) => `<tr class="team${team}"><th scope="row">${TEAMS[team]}</th>${Array.from({ length: columns }, (_, i) => `<td${i === match.end - 1 ? ' class="now"' : ''}>${match.history[i] ? (match.history[i].team === team ? match.history[i].points : 0) : ''}</td>`).join('')}<td class="total">${match.score[team]}</td></tr>`;
  const headline = result.team === null ? '<p class="points">BLANK</p>' : `<p class="points team${result.team}">${TEAMS[result.team]} <b>+${result.points}</b></p>`;
  return `<p class="which">${phase === 'over' ? 'FINAL' : match.end > match.ends ? 'EXTRA END' : `END ${match.end}/${match.ends}`}</p>
    ${headline}<p class="score" aria-label="Score, red ${red}, blue ${blue}"><b class="team0">${red}</b><i>-</i><b class="team1">${blue}</b></p>
    <table><tr><th scope="col">End</th>${Array.from({ length: columns }, (_, i) => `<th scope="col">${i + 1}</th>`).join('')}<th scope="col">All</th></tr>${row(0)}${row(1)}</table>
    <p class="next">${phase === 'over' ? `${TEAMS[red > blue ? 0 : 1]} WINS` : `${HAMMER}Hammer: ${TEAMS[match.hammer]}`}</p>
    <div class="acts">${phase === 'over' ? button('rematch', 'Rematch', true) + button('menu', 'Menu') : button('next', 'Next end', true)}${button('review', 'Review last stone')}</div>`;
}

function final(game) {
  return game.phase === 'over' && game.reviewing ? `FINAL ${game.match.score.join('-')}` : '';
}

function hint(game) {
  if (game.reviewing) return '';
  if (game.phase === 'aim' && game.byCaptain) return `${TEAMS[game.team]} is choosing`;
  if (game.phase === 'aim') return game.drill ? 'The release is locked. Press Enter, then hold Space to sweep.' : 'Point at a spot. Drag back for power, let go to throw. Q and E turn the handle.';
  if (game.phase === 'slide' && !game.byCaptain && !game.thrown.knocks.length && !(game.sweep > 0.05)) return 'Hold Space or the mouse to sweep: straighter and further.';
  return '';
}

export class Hud {
  constructor(root) {
    this.parts = Object.entries({ band, call, lab, plate, tools, card, final, hint }).map(([id, write]) => ({ node: root.querySelector(`#${id}`), write, was: null }));
    this.power = root.querySelector('#power');
  }

  show(game) {
    document.body.dataset.phase = game.phase;
    document.body.classList.toggle('reviewing', Boolean(game.reviewing));
    document.body.classList.toggle('lab', Boolean(game.drill));
    for (const part of this.parts) {
      const html = game.phase === 'menu' ? '' : part.write(game);
      if (html === part.was) continue;
      part.was = html; part.node.innerHTML = html; part.node.hidden = !html;
    }
    this.power.hidden = !game.aimable;
    if (game.aimable) {
      this.power.style.setProperty('--power', game.aim.power);
      this.power.querySelector('output').textContent = `${Math.round(game.aim.power * 100)}%`;
    }
  }
}
