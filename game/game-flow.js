// The flow of play: aim, slide, rest, review, and on to the next stone, end or drill.
import { Match } from './rules/match.js';
import { Throw } from './physics/throw-simulation.js';
import { Brush, SWEPT } from './physics/sweeping.js';
import { partingOf, unsweptTwin } from './replay/unswept-twin.js';
import { describe } from './replay/shot-verdict.js';
import { boardOf } from './lab/drill-proof.js';
import { passes } from './lab/drill-goals.js';
import { DRILLS } from './lab/drills.js';
import { powerOf, releaseToStop, releaseToward, speedAt, weightOf } from './physics/aim-weight.js';
import { brokeGuardZone } from './rules/free-guard-zone.js';
import { Captain } from './skip/computer-captain.js';
import { slipped } from './skip/release-slip.js';
import { seededRandom } from './seeded-random.js';
import { BACK_X, HALF_WIDTH, HOG_X, STEP, STONE_RADIUS } from './physics/sheet-measures.js';

/** A person's release slips this much of what a captain's does. */
const STEADY = 0.6;
const TRACK_EVERY = 4;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

export class Game {
  constructor(tell = () => {}) {
    this.tell = tell;
    this.solved = new Set();
    this.phase = 'menu';
    this.clock = 0;
  }

  /** `players` holds 'human' or 'captain' for red and blue. */
  startMatch({ ends = 4, hammer = 1, players = ['human', 'human'], seed = 1 } = {}) {
    Object.assign(this, { mode: 'match', drill: null, setup: { ends, hammer, players, seed }, match: new Match({ ends, hammer }), players });
    this.random = seededRandom(seed);
    this.captain = new Captain(this.random);
    this.toAim();
  }

  startDrill(index) {
    const drill = DRILLS[index];
    Object.assign(this, { mode: 'lab', match: null, drill, drillIndex: index, players: ['human'] });
    this.toAim();
  }

  get board() { return this.mode === 'lab' ? this.labBoard : this.match.stones; }
  get team() { return this.mode === 'lab' ? 0 : this.match.team; }
  get byCaptain() { return this.players[this.team] === 'captain'; }
  /** Every stone to draw right now. */
  get stones() { return this.phase === 'slide' ? this.thrown.stones : this.board; }
  get canReview() { return Boolean(this.last) && this.phase !== 'slide' && this.phase !== 'menu'; }

  toAim() {
    if (this.mode === 'lab') this.labBoard = boardOf(this.drill);
    const spot = { x: 0, y: 0 }, release = this.mode === 'lab' ? this.drill.release : releaseToStop(spot, this.aim?.handle ?? 1);
    this.aim = { spot, angle: release.angle, power: powerOf(release.speed), handle: release.handle };
    Object.assign(this, { phase: 'aim', thrown: null, reviewing: false, held: false, thinkUntil: this.clock + 0.7, planned: null });
    if (this.mode === 'lab') this.last = null;
  }

  // Aiming. Drills lock the release, so only the brush is left to decide.
  get aimable() { return this.phase === 'aim' && this.mode === 'match' && !this.byCaptain && !this.reviewing; }
  /** Point the skip's mark at a spot, set the weight, or turn the handle. The line then follows, curl included. */
  setAim({ spot = this.aim.spot, power = this.aim.power, handle = this.aim.handle }) {
    if (!this.aimable) return;
    const edge = HALF_WIDTH - STONE_RADIUS, on = { x: clamp(spot.x, HOG_X + 0.5, BACK_X), y: clamp(spot.y, -edge, edge) }, weight = clamp(power, 0, 1);
    this.aim = { spot: on, power: weight, handle, angle: releaseToward(on, handle, speedAt(weight)).angle };
  }

  release() {
    if (this.phase !== 'aim' || this.reviewing) return;
    const { angle, power, handle } = this.aim;
    this.letGo(this.mode === 'lab' ? this.drill.release : this.planned ?? slipped({ speed: speedAt(power), angle, handle }, this.random, STEADY));
  }

  letGo(release) {
    // What the skip called and where: the drill's goal, the captain's choice, or the weight and the spot the player set.
    const { drill } = this;
    if (drill) Object.assign(this, { called: drill.ring ? 'DRAW' : 'HIT', target: drill.ring ?? this.board.find((stone) => stone.id === drill.marked) });
    else if (this.byCaptain) Object.assign(this, { called: this.captain.called, target: this.captain.target });
    else Object.assign(this, { called: weightOf(speedAt(this.aim.power)), target: this.aim.spot });
    const { id, team } = this.mode === 'lab' ? { id: 'you', team: 0 } : this.match.nextStone();
    Object.assign(this, { phase: 'slide', thrown: new Throw(this.board, { id, team, release }), brush: new Brush(), track: new Map(), steps: 0, slack: 0, planned: null });
    this.tell('release');
  }

  update(dt) {
    this.clock += dt;
    if (this.phase === 'aim' && this.byCaptain && this.clock > this.thinkUntil) { this.planned = this.captain.chooseRelease(this.match); this.release(); }
    if (this.phase === 'rest' && this.byCaptain && !this.reviewing && this.clock > this.restedAt + 1.6) this.next();
    if (this.phase !== 'slide') return;
    this.slack += Math.min(dt, 0.1);
    while (this.slack >= STEP && this.phase === 'slide') { this.slack -= STEP; this.slideStep(); }
  }

  slideStep() {
    const { thrown } = this, before = thrown.knocks.length;
    const held = thrown.stone.moving && !thrown.knocks.length && (this.byCaptain ? this.captain.wantsBrush(thrown, this.match) : this.held);
    this.sweep = this.brush.step(held);
    thrown.step(this.sweep);
    if (this.steps++ % TRACK_EVERY === 0 || thrown.knocks.length > before) this.record();
    for (const knock of thrown.knocks.slice(before)) this.tell('knock', knock.closing);
    if (thrown.done) this.settle();
  }

  record() {
    for (const stone of this.thrown.stones) {
      if (!stone.moving) continue;
      if (!this.track.has(stone.id)) this.track.set(stone.id, []);
      this.track.get(stone.id).push({ x: stone.x, y: stone.y, sweep: stone === this.thrown.stone ? this.sweep : 0, time: this.thrown.time });
    }
  }

  settle() {
    const { thrown, drill, match } = this, twin = unsweptTwin(thrown);
    this.passed = drill ? passes(drill, thrown) : null;
    const replaced = Boolean(match) && brokeGuardZone(thrown, match.thrown);
    const label = replaced ? 'GUARDS PUT BACK' : describe(thrown, twin, drill?.family === 'THREAD' ? { guard: drill.marked, drawn: this.passed } : {});
    const path = this.track.get(thrown.stone.id) ?? [];
    this.last = { thrown, twin, parting: partingOf(path, twin), lifted: path.findLastIndex((point) => point.sweep >= SWEPT), track: this.track, label, team: thrown.stone.team, end: match?.end, shot: match?.shot, sweep: 0 };
    if (drill) { this.labBoard = thrown.stones; if (this.passed) this.solved.add(drill.id); } else match.settle(replaced ? thrown.before : thrown.stones);
    Object.assign(this, { phase: 'rest', restedAt: this.clock, reviewing: Boolean(drill), sweep: 0 });
    this.tell('rest', label);
  }

  toggleReview() { if (this.canReview) this.reviewing = !this.reviewing; }

  /** On from a stone at rest: the next stone, or the count when the end is done. */
  next() {
    this.reviewing = false;
    if (this.phase === 'end') { this.match.startNextEnd(); this.toAim(); return; }
    if (this.phase !== 'rest') return;
    if (this.mode === 'lab') { this.startDrill((this.drillIndex + 1) % DRILLS.length); return; }
    if (!this.match.endDone) { this.toAim(); return; }
    this.result = this.match.closeEnd();
    this.phase = this.match.over ? 'over' : 'end';
    this.tell(this.phase);
  }

  retry() { if (this.mode === 'lab') this.toAim(); }
  rematch() { this.last = null; this.startMatch({ ...this.setup, seed: this.setup.seed + 1 }); }
  toMenu() { Object.assign(this, { phase: 'menu', reviewing: false, last: null }); }
}
