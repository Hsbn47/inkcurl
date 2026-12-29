// The front page: set up a match, or pick a lab drill.
import { DRILLS } from '../lab/drills.js';
import { FAMILIES } from '../lab/drill-goals.js';
import { LOGO } from './scoreboard.js';

const choice = (name, value, text, chosen) => `<button type="button" data-set="${name}" data-value="${value}" aria-pressed="${chosen}">${text}</button>`;

export class Menu {
  constructor(node, { play, drill }) {
    this.node = node;
    this.setup = { ends: 4, hammer: 1, rival: 'human' };
    node.addEventListener('click', ({ target }) => {
      const pressed = target.closest('button');
      if (!pressed) return;
      const { set, value, drill: index } = pressed.dataset;
      if (index) drill(Number(index));
      else if (set) { this.setup[set] = set === 'rival' ? value : Number(value); this.show(this.solved); node.querySelector(`[data-set="${set}"][data-value="${value}"]`).focus(); }
      else play(this.setup);
    });
  }

  show(solved) {
    this.solved = solved;
    const { ends, hammer, rival } = this.setup;
    this.node.innerHTML = `<section class="front"><h1 class="logo">${LOGO}</h1>
      <p>Sweep a stone past the guard, then see on the same ice where it would have hit if you had left it alone.</p>
      <div class="set"><h2>Players</h2>${choice('rival', 'human', '2P local', rival === 'human')}${choice('rival', 'captain', 'vs CPU', rival === 'captain')}</div>
      <div class="set"><h2>Match</h2>${choice('ends', 4, 'Quick, 4 ends', ends === 4)}${choice('ends', 8, 'Full, 8 ends', ends === 8)}</div>
      <div class="set"><h2>First hammer</h2>${choice('hammer', 0, 'Red', hammer === 0)}${choice('hammer', 1, 'Blue', hammer === 1)}</div>
      <button type="button" class="main">Start the match</button>
      <details><summary>House rules</summary><p>Red and blue throw eight stones each per end. Only the side nearest the button scores, one for each stone nearer than the best rival stone. The scoring side gives up the hammer, a blank end keeps it, and a tie goes to an extra end. Until five stones are thrown, rival guards are put back if they are knocked out. A stone that stops short of the hog line comes off unless it hit another. Both the ice and the sheet map always play left to right, even though real ends change direction. Every release slips a little, so watch the weight and call the brush. There is no clock, no measuring stick and no burned stone.</p></details></section>
      <section class="drills"><h2>Brush Lab, ${DRILLS.length} drills <span>${solved.size} solved</span></h2>${Object.entries(FAMILIES).map(([family, goal]) => `<h3>${family}</h3><p>${goal}</p><div class="grid">${DRILLS.map((each, i) => (each.family === family ? `<button type="button" data-drill="${i}"${solved.has(each.id) ? ' class="done"' : ''}>${String(i + 1).padStart(2, '0')}${solved.has(each.id) ? '<span>solved</span>' : ''}</button>` : '')).join('')}</div>`).join('')}</section>`;
  }
}
