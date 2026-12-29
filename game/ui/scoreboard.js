// The words and numbers over the ice. Everything here is read from the game; nothing is typed in.
import { FAMILIES } from '../lab/drill-goals.js';
import { DRILLS } from '../lab/drills.js';
import { powerOf } from '../physics/aim-weight.js';
import { endingsOf, takenOut } from '../replay/shot-verdict.js';
import { TEAMS } from '../rules/match.js';
import { runsHigh } from '../view/oblique-camera.js';

const HAMMER = '<svg class="hammer" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h11l4 3v3h-5v10H8V11H3z"/></svg>';
const TURN = (handle) => `<svg class="turn" viewBox="0 0 24 24" aria-hidden="true"><g ${handle > 0 ? '' : 'transform="matrix(-1 0 0 1 24 0)"'}><path d="M4.5 13a7.5 7.5 0 1 0 3-6" fill="none" stroke="currentColor" stroke-width="3.4"/><path d="M10.8 1.6 4.2 8.2l8.4 1.8z"/></g></svg>`;
/** The name with its stone, wherever it stands. */
export const LOGO = '<svg viewBox="0 0 40 34" aria-hidden="true"><ellipse cx="20" cy="23" rx="18" ry="10" fill="#142c47"/><path d="M8 18c0-5 24-5 24 0 0 4-24 4-24 0z" fill="#e94b48"/><path d="M13 16V8q0-4 4-4h13" fill="none" stroke="#e94b48" stroke-width="5" stroke-linecap="round"/></svg><span>INKCURL</span>';
const button = (act, text, main = false) => `<button type="button" data-act="${act}"${main ? ' class="main"' : ''}>${text}</button>`;

/** What kind of match this is, in the menu's own words. Two captains playing each other get no second label. */
const modeOf = ({ ends, players }) => [`${ends > 4 ? 'FULL' : 'QUICK'} MATCH ${ends} ENDS`, ...(players[0] === 'human' ? [players[1] === 'human' ? '2P LOCAL' : 'VS CPU'] : [])];

/** One heading per end. Ends past the last are X, as on a club scoreboard. */
const endNames = (match) => Array.from({ length: Math.max(match.ends, match.history.length) }, (_, i) => (i < match.ends ? i + 1 : i > match.ends ? `X${i - match.ends + 1}` : 'X'));

function linescore(match) {
  const names = endNames(match);
  const row = (team) => `<tr class="team${team}"><th scope="row">${TEAMS[team]}</th>${names.map((_, i) => `<td${i === match.end - 1 ? ' class="now"' : ''}>${match.history[i] ? (match.history[i].team === team ? match.history[i].points : 0) : ''}</td>`).join('')}<td class="total">${match.score[team]}</td></tr>`;
  return `<table><tr><th scope="col">End</th>${names.map((name) => `<th scope="col">${name}</th>`).join('')}<th scope="col">All</th></tr>${row(0)}${row(1)}</table>`;
}

function band(game) {
  const { match, last } = game;
  if (!match) return '';
  const tag = (team) => (match.over ? (match.score[team] > match.score[1 - team] ? '<span class="last">WINS</span>' : '') : match.hammer === team ? `<span class="last">${HAMMER}HAMMER</span>` : '');
  const reviewing = game.reviewing && last, end = reviewing ? last.end : match.end, shot = reviewing || game.phase === 'rest' ? last.shot : match.shot;
  const side = (team) => `<div class="side team${team}${game.phase !== 'over' && game.team === team ? ' up' : ''}"><div class="name"><b>${TEAMS[team]}</b>${tag(team)}</div><output>${match.score[team]}</output></div>`;
  const count = match.over ? ['FINAL', match.extra ? 'AFTER EXTRA END' : `AFTER ${match.ends} ENDS`] : [end > match.ends ? 'EXTRA END' : `END ${end}/${match.ends}`, `SHOT ${shot}/16`];
  return `<b class="mark logo">${LOGO}</b>${side(0)}<div class="count">${count.map((part) => `<span>${part}</span>`).join('')}</div>${side(1)}`;
}

/** What each line on the ice is, and where it ended. */
function legend({ thrown, twin, parting, lifted }) {
  const row = (kind, text, end) => `<span class="${kind}"><i>${text}</i><b>${end}</b></span>`;
  const { real, hit, twin: end } = endingsOf({ thrown, twin });
  if (thrown.knocks.length) return row('real', TEAMS[thrown.stone.team], real) + takenOut(thrown).map(({ team }) => row(`out team${team}`, TEAMS[team], 'OUT OF PLAY')).join('');
  if (!parting || lifted < 0) return '';
  return row('real', 'SWEPT', real) + row('twin', 'NO SWEEP', hit ? `HITS ${TEAMS[hit.team]} ${end}` : end);
}

function call(game) {
  const { phase, last, sweep } = game;
  if (game.reviewing) return `<strong>${(game.drill && !game.passed && last.label !== 'SWEEP SAVE' ? 'NOT YET' : last.label).split(' ').join('<br> ')}</strong>${legend(last)}`;
  if (phase === 'slide' && !game.thrown.knocks.length && game.thrown.stone.moving) return sweep > 0.05 ? '<strong>SWEEP ON</strong>' : '';
  return phase === 'rest' ? `<strong>${last.label}</strong>` : '';
}

function lab(game) {
  if (!game.drill) return '';
  const cell = (family) => ({ id, family: own }, i) => (own === family ? `<li class="${i === game.drillIndex ? 'here' : ''}${game.solved.has(id) ? ' done' : ''}">${i + 1}</li>` : '');
  // While a stone runs the goal is what counts; once it rests, where this drill sits among the twelve.
  const shelves = Object.keys(FAMILIES).map((family) => `<div${family === game.drill.family ? ' class="here"' : ''}><h3>${family}</h3><ol>${DRILLS.map(cell(family)).join('')}</ol></div>`).join('');
  return `<b>BRUSH LAB</b><i>DRILL ${game.drillIndex + 1} OF ${DRILLS.length}</i><i class="done">${game.solved.size} SOLVED</i>${game.reviewing || game.phase === 'rest' ? `<div class="shelves">${shelves}</div>` : `<span>${game.drill.family}. ${FAMILIES[game.drill.family]}</span>`}`;
}

function plate(game) {
  if (game.phase !== 'slide') return '';
  const { speed, handle } = game.thrown.release;
  return `<b>${game.called}</b><span>POWER ${Math.round(Math.max(0, powerOf(speed)) * 100)}%</span><span aria-label="${handle > 0 ? 'Clockwise' : 'Counter-clockwise'}">TURN${TURN(handle)}</span>`;
}

function tools(game) {
  const { phase, reviewing } = game;
  if (reviewing) return game.drill ? button('retry', 'Throw it again') + button('next', 'Next drill', true) + button('menu', 'Menu') : '';
  if (phase === 'aim') {
    const handles = game.aimable ? `<span class="handles">${[-1, 1].map((handle) => `<button type="button" data-act="handle" data-handle="${handle}" aria-pressed="${game.aim.handle === handle}" aria-label="${handle > 0 ? 'Clockwise handle, E' : 'Counter-clockwise handle, Q'}">${TURN(handle)}${handle > 0 ? 'E' : 'Q'}</button>`).join('')}</span>` : '';
    return handles + (game.drill ? button('release', 'Let go', true) : '') + (game.last ? button('review', 'Review') : '') + button('menu', 'Menu');
  }
  if (phase === 'rest') return button('next', game.match?.endDone ? 'Count the end' : 'Next stone', true) + button('review', 'Review');
  return '';
}

/** The bar under a match review: what is being played, what else there is to play, and the way back. */
function facts(game) {
  if (!game.reviewing || !game.match) return '';
  const [match, ...who] = modeOf(game.setup);
  return `<p>${match}</p>${who.map((label) => `<p>${label}</p>`).join('')}<p class="lab">BRUSH LAB <b>${DRILLS.length}</b> DRILLS TO PLAY</p>${button('review', 'Close (R)')}`;
}

/** The match is won: who, by how much, and what the last end was worth. */
function victory(match, { team, points }, setup) {
  const winner = match.score[0] > match.score[1] ? 0 : 1, last = match.end > match.ends ? 'THE EXTRA END' : `END ${match.end}`;
  return `<p class="mark"><b class="logo">${LOGO}</b><span>${modeOf(setup)[0]}</span></p><p class="win team${winner}"><b>${TEAMS[winner]}</b><b>WINS</b></p>
    <p class="score" aria-label="Score, red ${match.score[0]}, blue ${match.score[1]}"><b class="team0">${match.score[0]}</b><i>-</i><b class="team1">${match.score[1]}</b></p>
    ${linescore(match)}
    <p class="next">${team === null ? `NOBODY SCORED IN ${last}` : `${TEAMS[team]} +${points} IN ${last}`}</p>
    <div class="acts">${button('rematch', 'Rematch', true) + button('menu', 'Menu') + button('review', 'Review')}</div>`;
}

function card(game) {
  const { phase, match, result, setup } = game;
  if ((phase !== 'end' && phase !== 'over') || game.reviewing) return '';
  const [red, blue] = match.score;
  if (phase === 'over') return victory(match, result, setup);
  const headline = result.team === null ? '<p class="points">BLANK</p>' : `<p class="points team${result.team}">${TEAMS[result.team]} <b>+${result.points}</b></p>`;
  return `<p class="mark"><b class="logo">${LOGO}</b><span>${modeOf(setup)[0]}</span></p><p class="which">${match.end > match.ends ? 'EXTRA END' : `END ${match.end}/${match.ends}`}</p>
    ${headline}<p class="score" aria-label="Score, red ${red}, blue ${blue}"><b class="team0">${red}</b><i>-</i><b class="team1">${blue}</b></p>
    ${linescore(match)}
    <p class="next">${HAMMER}NEXT HAMMER: ${TEAMS[match.hammer]}</p>
    <div class="acts">${button('next', 'Next end', true)}${button('review', 'Review')}</div>`;
}

function final(game) {
  return game.phase === 'over' && game.reviewing ? linescore(game.match) : '';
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
    this.parts = Object.entries({ band, call, lab, plate, tools, card, final, facts, hint }).map(([id, write]) => ({ node: root.querySelector(`#${id}`), write, was: null }));
    this.power = root.querySelector('#power');
  }

  /** Where the big lettering stands right now. */
  words() { return [...document.querySelectorAll('#call, #final, #lab')].map((node) => node.getBoundingClientRect()); }

  show(game) {
    document.body.dataset.phase = game.phase;
    document.body.classList.toggle('reviewing', Boolean(game.reviewing));
    document.body.classList.toggle('lab', Boolean(game.drill));
    document.body.classList.toggle('high', Boolean(game.last && runsHigh(game.last)));
    document.body.classList.toggle('brushed', game.sweep > 0.05 || game.last?.label === 'SWEEP SAVE');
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
