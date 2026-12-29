// Solid shapes, built from grids of points. Everything that stands in the rink is made of these: no model files, no textures.

/** Numbers for each corner: its place, the way it faces, its colour with its gloss, and its cut: metres along the part, the share of the way round it, and metres round it. */
export const STRIDE = 13;
const TAU = Math.PI * 2;

export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => { const long = Math.hypot(...a) || 1; return [a[0] / long, a[1] / long, a[2] / long]; };

/** What a thing is made of. Added to a gloss it tells the lamps which grain, folds and seams to draw. */
export const GRANITE = 2, CLOTH = 4, KNIT = 6, HIDE = 8, SKIN = 10, HAIR = 12;
const inks = new Map(), UNCUT = [0, 0, 0];
/** A colour as light adds it up, with its gloss, from 0 to just under 2, and what it is made of. */
export function ink(hex, gloss = 0.15) {
  const name = hex + gloss;
  if (!inks.has(name)) inks.set(name, [...[1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2), gloss]);
  return inks.get(name);
}

/** The three directions of a part: along its spine, and two across it, the first as near to `side` as can be. */
export function axes(along, side) {
  const t = unit(along), a = unit(add(side, t, -dot(side, t)));
  return [a, cross(t, a), t];
}

export class Clay {
  /** `detail` thins the grids out: 1 for the eye, less for a shape that only casts a shadow. */
  constructor(detail = 1) { this.data = new Float32Array(1 << 15); this.length = 0; this.detail = detail; }

  get corners() { return this.length / STRIDE; }

  corner(p, n, c, cut = UNCUT) {
    if (this.length + STRIDE > this.data.length) { const more = new Float32Array(this.data.length * 2); more.set(this.data); this.data = more; }
    const { data } = this; let i = this.length;
    data[i++] = p[0]; data[i++] = p[1]; data[i++] = p[2]; data[i++] = n[0]; data[i++] = n[1]; data[i++] = n[2]; data[i++] = c[0]; data[i++] = c[1]; data[i++] = c[2]; data[i++] = c[3]; data[i++] = cut[0]; data[i++] = cut[1]; data[i++] = cut[2];
    this.length = i;
  }

  /** A skin over `rows` by `cols` cells. `at(i, j)` is a corner, `color(i, j)` the paint of a cell, so a stripe ends on a clean edge. `cut(i, j)` is where a corner lies on the part. */
  grid(rows, cols, at, color, facing, cut) {
    const spots = Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: cols + 1 }, (_, j) => at(i, j)));
    const loop = Math.hypot(...add(spots[rows >> 1][0], spots[rows >> 1][cols], -1)) < 1e-6;
    const turned = facing ? spots.map((row, i) => row.map((_, j) => facing(i, j))) : spots.map((row, i) => row.map((_, j) => {
      const next = j < cols ? j + 1 : loop ? 1 : cols, last = j > 0 ? j - 1 : loop ? cols - 1 : 0, up = add(spots[Math.min(rows, i + 1)][j], spots[Math.max(0, i - 1)][j], -1);
      let round = add(row[next], row[last], -1);
      if (Math.hypot(...round) < 1e-6) { const near = spots[i ? i - 1 : 1]; round = add(near[next], near[last], -1); }
      return unit(cross(round, up));
    }));
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const c = color(i, j);
      if (!c) continue;
      for (const [di, dj] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) this.corner(spots[i + di][j + dj], turned[i + di][j + dj], c, cut?.(i + di, j + dj));
    }
    return this;
  }

  /** A skin round a bent line: sleeves, legs, a chest, a head, a shaft. `girth(t, angle)` gives its half width and half depth. Metres along it count from the share `zero`, where the cloth folds most. */
  limb(spine, rows, cols, girth, color, side, zero = 0.5) {
    if (this.detail < 1) { rows = Math.max(3, Math.round(rows * this.detail)); cols = Math.max(5, Math.round(cols * this.detail)); }
    const rings = Array.from({ length: rows + 1 }, (_, i) => {
      const t = i / rows, near = 0.004;
      return { t, heart: spine(t), frame: axes(add(spine(Math.min(1, t + near)), spine(Math.max(0, t - near)), -1), side) };
    });
    let far = 0;
    rings.forEach((ring, i) => { if (i) far += Math.hypot(...add(ring.heart, rings[i - 1].heart, -1)); ring.far = far; const [wide, deep] = girth(ring.t, 0.8); ring.round = TAU * Math.hypot(wide, deep) * Math.SQRT1_2; });
    return this.grid(rows, cols, (i, j) => {
      const { t, heart, frame: [a, b] } = rings[i], turn = (j % cols) / cols * TAU, [wide, deep] = girth(t, turn);
      return add(add(heart, a, Math.cos(turn) * wide), b, Math.sin(turn) * deep);
    }, (i, j) => (typeof color === 'function' ? color((i + 0.5) / rows, (j + 0.5) / cols) : color), undefined, (i, j) => [rings[i].far - far * zero, j / cols, rings[i].round]);
  }

  /** An egg: `half` its three half sizes along `frame`. */
  egg(heart, half, color, frame = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], rows = 8, cols = 12) {
    const [a, b, t] = frame;
    return this.limb((s) => add(heart, t, -Math.cos(s * Math.PI) * half[2]), rows, cols, (s) => { const r = Math.sin(s * Math.PI); return [half[0] * r, half[1] * r]; }, color, a, b);
  }

  /** Something turned on a lathe. `profile` lists [radius, height], foot first. */
  lathe([x, y, z], profile, cols, color) {
    return this.grid(profile.length - 1, cols, (i, j) => { const turn = (j % cols) / cols * TAU, [r, up] = profile[i]; return [x + Math.cos(turn) * r, y + Math.sin(turn) * r, z + up]; }, typeof color === 'function' ? color : () => color, undefined, (i, j) => [profile[i][1], j / cols, TAU * profile[i][0]]);
  }

  /** A box with rounded edges. `half` its half sizes along `frame`. */
  brick(heart, half, color, { round = 0.03, frame = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], bend = 3 } = {}) {
    if (this.detail < 1) bend = 1;
    const r = Math.min(round, ...half), turn = (k, per) => { const q = Math.floor(k / (per + 1)); return (q + (k % (per + 1)) / per) * Math.PI / 2; }, across = 4 * (bend + 1);
    // Each quarter turn starts and ends square to a face, so the faces between come out flat.
    const way = (i, j) => {
      const rise = turn(i, bend) - Math.PI / 2, a = turn(j % across, bend), q = Math.floor((j % across) / (bend + 1)), flat = Math.cos(rise);
      const n = [Math.cos(a) * flat, Math.sin(a) * flat, Math.sin(rise)], sign = [q === 0 || q === 3 ? 1 : -1, q < 2 ? 1 : -1, i > bend ? 1 : -1];
      return { n, p: sign.map((s, k) => s * (half[k] - r) + n[k] * r) };
    };
    const set = ([x, y, z]) => add(add(add([0, 0, 0], frame[0], x), frame[1], y), frame[2], z), rows = 2 * (bend + 1) - 1;
    this.grid(rows, across, (i, j) => add(heart, set(way(i, j).p)), typeof color === 'function' ? color : () => color, (i, j) => set(way(i, j).n));
    for (const [i, up] of [[0, -1], [rows, 1]]) {
      const c = typeof color === 'function' ? color(i, 0) : color, lid = Array.from({ length: across }, (_, j) => add(heart, set(way(i, j).p)));
      for (let j = 1; j < across - 1; j++) for (const k of [0, j, j + 1]) this.corner(lid[k], add([0, 0, 0], frame[2], up), c);
    }
    return this;
  }

  /** Add a copy of another shape, turned about its own middle. */
  take({ data, length }, [x, y, z], size = 1, turn = 0) {
    const c = Math.cos(turn), s = Math.sin(turn);
    for (let i = 0; i < length; i += STRIDE) {
      const [px, py, pz, nx, ny, nz] = data.subarray(i, i + 6);
      this.corner([x + (px * c - py * s) * size, y + (px * s + py * c) * size, z + pz * size], [nx * c - ny * s, nx * s + ny * c, nz], data.subarray(i + 6, i + 10), data.subarray(i + 10, i + 13));
    }
    return this;
  }

  /** Put a finished shape in the rink: `size` times as large, at `x`, `y`, and `lean` as deep and as high as it is wide. */
  settle(x, y, size, lean) {
    const { data, length } = this;
    for (let i = 0; i < length; i += STRIDE) { data[i] = x + data[i] * size; data[i + 1] = y + data[i + 1] * size * lean; data[i + 2] *= size * lean; }
    return this;
  }

  /** The box it fills: [least x, y, z, most x, y, z]. */
  box() {
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], { data, length } = this;
    for (let i = 0; i < length; i += STRIDE) for (let k = 0; k < 3; k++) { const v = data[i + k]; if (v < box[k]) box[k] = v; if (v > box[k + 3]) box[k + 3] = v; }
    return box;
  }
}

/** A smooth line through its points. */
export function through(...points) {
  const last = points.length - 1;
  return (t) => {
    const at = Math.min(last - 1e-9, Math.max(0, t * last)), i = Math.floor(at), s = at - i, [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(last, i + 2)]];
    return [0, 1, 2].map((k) => b[k] + 0.5 * s * (c[k] - a[k] + s * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + s * (3 * (b[k] - c[k]) + d[k] - a[k]))));
  };
}

/** Read a list of numbers, or rows of them, at `t` from 0 to 1, eased between neighbours. */
export function read(list, t) {
  const at = Math.min(list.length - 1, Math.max(0, t * (list.length - 1))), i = Math.min(list.length - 2, Math.floor(at)), s = at - i, k = s * s * (3 - 2 * s);
  return Array.isArray(list[0]) ? list[i].map((v, n) => v + (list[i + 1][n] - v) * k) : list[i] + (list[i + 1] - list[i]) * k;
}
