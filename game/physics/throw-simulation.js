// One throw from release to rest, step by fixed step. The live game, the unswept twin and the lab all run on this.
import { launch, glide } from './friction-curl.js';
import { resolveContacts } from './stone-contact.js';
import { BACK_X, HALF_WIDTH, HOG_X, RELEASE, STEP, STONE_RADIUS } from './sheet-measures.js';

export const makeStone = (id, team, x, y, turn = 0) => ({ id, team, x, y, vx: 0, vy: 0, turn, handle: 0, moving: false, touched: false });

const isOut = (stone) => Math.abs(stone.y) + STONE_RADIUS > HALF_WIDTH || stone.x - STONE_RADIUS > BACK_X;
/** A thrown stone that stops short of the hog line comes off, unless it hit a stone in play. */
const isShort = (stone) => !stone.moving && !stone.touched && stone.x - STONE_RADIUS <= HOG_X;

export class Throw {
  /** `resting` are the stones in play. They are copied, so the caller's board never changes under it. */
  constructor(resting, { id, team, release }) {
    this.before = resting.map((stone) => ({ ...stone, touched: false }));
    this.stones = this.before.map((stone) => ({ ...stone }));
    this.release = release;
    this.stone = makeStone(id, team, RELEASE.x, RELEASE.y);
    launch(this.stone, release);
    this.stones.push(this.stone);
    this.time = 0;
    this.knocks = [];
    this.exits = [];
    this.brushed = 0;
  }

  get done() { return this.stones.every((stone) => !stone.moving); }

  step(sweep = 0) {
    for (const stone of this.stones) if (stone.moving) glide(stone, stone === this.stone ? sweep : 0, STEP);
    for (const knock of resolveContacts(this.stones)) this.knocks.push({ ...knock, time: this.time });
    const leaving = this.stones.filter((stone) => isOut(stone) || (stone === this.stone && isShort(stone)));
    for (const stone of leaving) this.exits.push({ ...stone, moving: false, short: isShort(stone) });
    if (leaving.length) this.stones = this.stones.filter((stone) => !leaving.includes(stone));
    this.time += STEP;
    this.brushed += sweep * STEP;
  }

  /** A copy that can be played ahead without touching this one. */
  fork() {
    const copy = Object.assign(Object.create(Throw.prototype), this);
    copy.stones = this.stones.map((stone) => ({ ...stone }));
    copy.stone = copy.stones[this.stones.indexOf(this.stone)] ?? { ...this.stone };
    copy.knocks = [...this.knocks];
    copy.exits = [...this.exits];
    return copy;
  }

  left(id) { return this.exits.some((stone) => stone.id === id); }
}

/** Play a throw to the end. `sweepAt(throw)` answers how hard the brush works at each step. */
export function playOut(thrown, sweepAt = () => 0) {
  for (let i = 0; i < 40 / STEP && !thrown.done; i++) thrown.step(sweepAt(thrown));
  return thrown;
}
