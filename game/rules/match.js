// The match: whose stone it is, who holds the hammer, and when it is over.
import { scoreEnd } from './end-scoring.js';

export const TEAMS = ['RED', 'BLUE'];
export const STONES_EACH = 8;
export const other = (team) => 1 - team;

export class Match {
  constructor({ ends = 4, hammer = 1 } = {}) {
    Object.assign(this, { ends, hammer, end: 1, thrown: 0, stones: [], history: [], over: false });
  }

  /** The side without the hammer throws first, so the hammer side throws last. */
  get team() { return this.thrown % 2 ? this.hammer : other(this.hammer); }
  get shot() { return Math.min(this.thrown + 1, STONES_EACH * 2); }
  get endDone() { return this.thrown === STONES_EACH * 2; }
  get extra() { return this.end > this.ends; }
  get score() { return TEAMS.map((_, team) => this.history.reduce((sum, end) => sum + (end.team === team ? end.points : 0), 0)); }
  stonesLeft(team) { return STONES_EACH - Math.floor((this.thrown + (team === this.hammer ? 0 : 1)) / 2); }

  nextStone() { return { id: `${this.end}-${this.thrown}`, team: this.team }; }

  /** Take the board a finished throw left behind. */
  settle(stones) {
    this.stones = stones.map((stone) => ({ ...stone, touched: false }));
    this.thrown++;
  }

  /** Score the end. The scoring side gives up the hammer; a blank end keeps it. */
  closeEnd() {
    const result = { ...scoreEnd(this.stones), end: this.end, hammer: this.hammer };
    this.history.push(result);
    if (result.team !== null) this.hammer = other(result.team);
    const [red, blue] = this.score;
    this.over = this.end >= this.ends && red !== blue;
    return result;
  }

  startNextEnd() { Object.assign(this, { end: this.end + 1, thrown: 0, stones: [] }); }
}
