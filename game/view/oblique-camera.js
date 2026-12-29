// Where the camera looks. Each framing puts one spot of ice at one place in the window, at one scale.
import { HALF_WIDTH, HOUSE_RADIUS, STONE_RADIUS } from '../physics/sheet-measures.js';
import { SWEEPER_SIZE, seen } from './oblique-view.js';

/** Past this a review would shrink the house too much to read. */
const FAR = -9.5;
/** The edge of a review, in metres past the button: just clear of a stone that hangs on the back line. */
const EDGE = HOUSE_RADIUS + STONE_RADIUS * 2 + 0.04;
/** Pixels the score band covers at the top of a match and the bar at its foot: the ice between them is what shows. */
const BAND = 102, BAR = 98;
/** How far the second sweeper stands behind the first. */
const PAIR = 1.2 * SWEEPER_SIZE;
/** How far up the screen a sweeper's cap stands from the path, in metres. */
const STANDING = 2.1 * SWEEPER_SIZE;
/** Did the stone run along the far side of the sheet, the top of the screen? Then the name goes to the bottom. */
export const runsHigh = ({ thrown, parting }) => (parting ?? thrown.stone).y < 0;
const mix = (from, to, share) => from + (to - from) * share;

export class Camera {
  constructor() { this.now = null; }

  resize(width, height) { Object.assign(this, { width, height }); }

  /** A phone held upright: the house goes to the top and the words below it. */
  get tall() { return this.height > this.width; }

  /** The height that counts: a tall narrow window is judged by its width. */
  get frame() { return Math.min(this.height, this.width * 0.7); }

  /** Pixels per metre that make the house `share` of the frame. */
  houseAt(share) { return this.frame * share / (HOUSE_RADIUS * 2); }

  framing(game) {
    const { width, height } = this;
    const [top, bottom] = game.match && !this.tall ? [BAND, height - BAR] : [0, height];
    if (game.reviewing && game.last.thrown.knocks.length) return { x: 0, y: 0, at: [width * 0.6, (top + bottom) / 2], scale: Math.min(this.houseAt(0.74), (bottom - top) / (EDGE * 2)) };
    if (game.reviewing) {
      // The house stands at the right edge. Step back only as far as it takes to show the twin's contact, and where the paths part unless that is far up the sheet.
      const { thrown, track, lifted, twin: { contact }, parting } = game.last, path = track.get(thrown.stone.id) ?? [], lift = path[lifted];
      const from = Math.min(contact ? contact.x - 0.5 : -1, ...[parting, lift && { x: lift.x - PAIR - 0.3 }].filter((spot) => spot?.x > FAR).map(({ x }) => x - 0.6));
      let scale = Math.min(this.houseAt(0.74), (width - 24) / (EDGE - from)), y = height * (this.tall ? 0.45 : 0.5);
      if (game.match && !this.tall) {
        // The sweepers need room for their heads, the one behind most of all, where the path is further up the screen.
        const above = Math.max(EDGE, lift ? STANDING - (path.findLast((point) => point.x <= lift.x - PAIR) ?? lift).y : 0);
        scale = Math.min(scale, (bottom - top) / (above + EDGE)); y = bottom - EDGE * scale - (bottom - top - (above + EDGE) * scale) / 2;
      }
      return { x: 0, y: 0, at: [width - EDGE * scale, y], scale };
    }
    if (game.phase === 'end' || game.phase === 'over') return { x: 0, y: 0, at: this.tall ? [width * 0.5, height * 0.2] : [width * 0.315, height * 0.5], scale: this.houseAt(0.85) };
    if (game.phase === 'slide' && game.thrown.stone.moving && !game.thrown.knocks.length) {
      // Ride along with the stone until the whole house is in view, then hold still while the stone runs in.
      const { stone } = game.thrown, scale = Math.min(width / 6, height * 0.88 / (STANDING + 1.15 + HOUSE_RADIUS + 0.12));
      // The pair walks on the far side of the path, and its heads stay under the score band.
      return { x: 0, y: 0, at: [Math.max(width * 0.42 - stone.x * scale, width - (EDGE + 0.2) * scale), height * (this.tall ? 0.24 : 0.12) + (STANDING + Math.max(1.15, -stone.y)) * scale], scale };
    }
    return { x: 0, y: 0, at: [width * 0.7, height * 0.42], scale: Math.min(height * 0.6 / (HALF_WIDTH * 2), width / 11) };
  }

  /** Pixels free to the left of the house once the camera settles. */
  room(game) { const { at, scale } = this.framing(game); return at[0] - HOUSE_RADIUS * scale; }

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

  /** Where a point in metres shows in the window, its height included. */
  toScreen(point) {
    const { x, y, at, scale } = this.now, spot = seen(point);
    return { x: at[0] + (spot.x - x) * scale, y: at[1] + (spot.y - y) * scale };
  }
}
