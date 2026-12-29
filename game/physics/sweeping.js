// The brush: it bites in quickly, and its warmth fades quickly once it lifts.
import { STEP } from './sheet-measures.js';

const BITE_SECONDS = 0.12, FADE_SECONDS = 0.22;
/** From this strength on, the ice under a stone counts as swept. */
export const SWEPT = 0.35;

export class Brush {
  constructor() { this.strength = 0; }

  /** One physics step with the brush held down or lifted. Returns how hard it is working now. */
  step(held) {
    this.strength = held
      ? Math.min(1, this.strength + STEP / BITE_SECONDS)
      : Math.max(0, this.strength - STEP / FADE_SECONDS);
    return this.strength;
  }
}

/** A brush that works through set spells, each `[from, to]` in seconds after release. */
export function brushThrough(spells) {
  const brush = new Brush();
  return ({ time }) => brush.step(spells.some(([from, to]) => time >= from && time < to));
}
