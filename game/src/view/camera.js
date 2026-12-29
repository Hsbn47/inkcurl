// Where the camera looks. Each framing puts one spot of ice at one place in the window, at one scale.
import { HALF_WIDTH, HOUSE_RADIUS } from '../physics/sheet.js';

const mix = (from, to, share) => from + (to - from) * share;

export class Camera {
  constructor() { this.now = null; }

  resize(width, height) { Object.assign(this, { width, height }); }

  /** The height that counts: a tall narrow window is judged by its width. */
  get frame() { return Math.min(this.height, this.width * 0.7); }

  /** Pixels per metre that make the house `share` of the frame. */
  houseAt(share) { return this.frame * share / (HOUSE_RADIUS * 2); }

  framing(game) {
    const { width, height } = this;
    if (game.reviewing && game.last.thrown.knocks.length) return { x: 0, y: 0, at: [width * 0.6, height * 0.5], scale: this.houseAt(0.74) };
    if (game.reviewing) {
      // Step back only as far as it takes to keep the twin's contact on screen.
      const { contact } = game.last.twin, at = [width * 0.71, height * (game.match ? 0.555 : 0.5)];
      return { x: 0, y: 0, at, scale: Math.min(this.houseAt(game.match ? 0.7 : 0.74), (at[0] - 90) / Math.max(0.5 - (contact?.x ?? 0), 1)) };
    }
    if (game.phase === 'end' || game.phase === 'over') return { x: 0, y: 0, at: height > width ? [width * 0.5, height * 0.2] : [width * 0.315, height * 0.5], scale: this.houseAt(0.85) };
    if (game.phase === 'slide' && game.thrown.stone.moving && !game.thrown.knocks.length) {
      const { stone } = game.thrown;
      return { x: stone.x, y: stone.y, at: [width * 0.33, height * 0.53], scale: this.frame / 3.7 };
    }
    return { x: 0, y: 0, at: [width * 0.7, height * 0.42], scale: Math.min(height * 0.6 / (HALF_WIDTH * 2), width / 11) };
  }

  /** Glide towards the framing the game asks for, or cut to it when `cut`. */
  follow(game, dt, cut) {
    const goal = this.framing(game), share = cut || !this.now ? 1 : 1 - Math.exp(-dt * 5.5);
    const from = this.now ?? goal;
    this.now = {
      x: mix(from.x, goal.x, share), y: mix(from.y, goal.y, share), scale: mix(from.scale, goal.scale, share),
      at: [mix(from.at[0], goal.at[0], share), mix(from.at[1], goal.at[1], share)],
    };
  }

  /** Draw in metres from here on. */
  enter(ctx) {
    const { x, y, at, scale } = this.now;
    ctx.translate(at[0], at[1]); ctx.scale(scale, scale); ctx.translate(-x, -y);
  }

  toIce(x, y) {
    const { now } = this;
    return { x: now.x + (x - now.at[0]) / now.scale, y: now.y + (y - now.at[1]) / now.scale };
  }

  toScreen(point) {
    const { x, y, at, scale } = this.now;
    return { x: at[0] + (point.x - x) * scale, y: at[1] + (point.y - y) * scale };
  }
}
