// Lights the solids. Twenty lamps hang in the roof: a tight cluster is the key light and the rest make a dome. Every lamp casts its own shadow,
// so soft edges, dark creases and the touch of a shoe on the ice all come from one sum. The picture is laid over the painted ice.
import { RISE } from '../view/oblique-view.js';
import { STRIDE } from './clay.js';

const KEYS = 8, LAMPS = 20, COLS = 5, ROWS = 4, TALL = 6;
/** How far a shadow runs over the ice for each metre of height, for the key light: to the right and a little away from us. */
const KEY = [0.62, -0.3];
/** Each lamp by where it throws the shadow of one metre: the cluster round the key, then rings of the dome. A still picture hangs them in four ways and takes the mean, which melts the steps in a long shadow. */
const ROUNDS = [0, 1, 2, 3].map((round) => new Float32Array(Array.from({ length: LAMPS }, (_, i) => {
  if (i < KEYS) { const a = (i + round / 4) / KEYS * Math.PI * 2, wide = [0.06, 0.03, 0.082, 0.045][round]; return [KEY[0] + wide * Math.cos(a), KEY[1] + wide * Math.sin(a)]; }
  const ring = i - KEYS < 4 ? { far: 0.42, of: 4, from: KEYS, turn: 0.3 } : { far: 1.15, of: 8, from: KEYS + 4, turn: 0 }, a = (i - ring.from + round / 4) / ring.of * Math.PI * 2 + ring.turn, far = ring.far * [1, 0.8, 1.15, 0.6][round];
  return [far * Math.cos(a), far * Math.sin(a)];
}).flat()));

const SHARED = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
const int KEYS = ${KEYS}, LAMPS = ${LAMPS}, COLS = ${COLS}; const vec2 KEY = vec2(${KEY.join()}), TILES = vec2(${COLS}., ${ROWS}.); const float RISE = ${RISE.toFixed(3)}, TALL = ${TALL.toFixed(1)};
uniform vec2 lamps[LAMPS]; uniform vec4 rooms[LAMPS]; uniform int skip; // Light every lamp, or every fourth.
vec2 tileOf(int i, vec3 p) { return (p.xy + lamps[i] * p.z - rooms[i].xy) * rooms[i].zw; }
vec2 cellOf(int i) { return vec2(float(i % COLS), float(i / COLS)); }
`;
const PLACE = `layout(location = 0) in vec3 place; layout(location = 1) in vec3 normal; layout(location = 2) in vec4 paint; layout(location = 3) in vec3 cut; uniform vec4 spot;
vec3 put() { return vec3(mat2(spot.z, spot.w, -spot.w, spot.z) * place.xy + spot.xy, place.z); }
`;
/** What each lamp sees: the highest point over every spot of ice, one tile for each lamp. */
const NIGHT = [`${SHARED}${PLACE}void main() {
  int lamp = gl_InstanceID * skip; vec3 p = put(); vec2 uv = tileOf(lamp, p);
  gl_Position = vec4((cellOf(lamp) + uv) / TILES * 2. - 1., 1. - 2. * p.z / TALL, 1.);
}`, `#version 300 es
precision lowp float; void main() {}`];
const DAY = [`${SHARED}${PLACE}uniform vec4 screen; uniform float mirror; out vec3 at, facing, local, piece; out vec4 tint;
void main() {
  at = put(); local = place; tint = paint; piece = cut; facing = vec3(mat2(spot.z, spot.w, -spot.w, spot.z) * normal.xy, normal.z);
  float z = at.z * mirror;
  gl_Position = vec4(at.x * screen.x + screen.z, (at.y - z * RISE) * screen.y + screen.w, -(at.y * RISE + z) * 0.05, 1.);
}`, `${SHARED}
uniform sampler2DShadow night; uniform float mirror, faint, catcher, share; uniform vec3 mood; in vec3 at, facing, local, piece; in vec4 tint; out vec4 color;
const vec3 EYE = normalize(vec3(0., RISE, 1.));
float lit(int i, vec3 p) {
  vec2 uv = tileOf(i, p); if (uv.x < 0.002 || uv.y < 0.004 || uv.x > 0.998 || uv.y > 0.996) return 1.;
  float up = 1. - (p.z + 0.02) / TALL; vec2 cell = cellOf(i), step = vec2(i < KEYS ? 1.6 : 3.5) / vec2(textureSize(night, 0));
  if (skip > 1) return texture(night, vec3((cell + uv) / TILES, up));
  vec2 c = (cell + uv) / TILES; return 0.25 * (texture(night, vec3(c + step, up)) + texture(night, vec3(c - step, up)) + texture(night, vec3(c + vec2(step.x, -step.y), up)) + texture(night, vec3(c + vec2(-step.x, step.y), up)));
}
float hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float grain(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
/** The roof as a polished thing mirrors it: long white strips over a dim hall, and pale ice below. */
vec3 hall(vec3 r) {
  if (r.z < 0.) return mix(vec3(.16, .24, .33), vec3(.62, .78, .9), min(1., -r.z * 2.));
  vec2 p = r.xy / (r.z + .12); float strip = smoothstep(.17, .1, abs(fract(p.x * .62 + .2) - .5)) * smoothstep(1.9, 1.1, abs(p.y));
  return vec3(.13, .2, .3) + vec3(1., .98, .94) * strip * 2.4;
}
/** Tip a face as if the skin stood higher here by that rise than beside it. */
vec3 bumped(vec3 n, float rise) {
  vec3 px = dFdx(at), py = dFdy(at), a = cross(py, n), b = cross(n, px); float area = dot(px, a);
  return normalize(abs(area) * n - sign(area) * (dFdx(rise) * a + dFdy(rise) * b));
}
/** Creases that run round a limb and gather where it bends. */
float folds(vec3 c) {
  float round_ = c.y * 6.2832, gather = exp(-c.x * c.x * 38.); vec3 way = vec3(cos(round_) * 1.1, sin(round_) * 1.1, c.x * 13. + cos(round_ + 1.) * .9);
  float big = 1. - abs(2. * grain(way + 5.) - 1.), small = 1. - abs(2. * grain(way * vec3(1.6, 1.6, 2.1) + 19.) - 1.);
  return (big * big * (.010 + .020 * gather) + small * small * (.003 + .008 * gather));
}
/** Metres to the nearest seam: every part is sewn along two sides. */
float seam(vec3 c) { return min(min(c.y, 1. - c.y), abs(c.y - .5)) * c.z; }
void main() {
  vec3 n = normalize(facing), p = at + n * 0.016; float key = 0., sky = 0., open = 0.;
  if (catcher > 0.5) {
    for (int i = 0; i < LAMPS; i += skip) { float seen = lit(i, at) * float(skip); if (i < KEYS) key += seen / float(KEYS); else open += seen / float(LAMPS - KEYS); }
    float hid = 1. - open, dark = min(.8, smoothstep(0., 1., 1. - key) * .36 + smoothstep(.16, 1., hid) * .8) * share; color = vec4(vec3(.02, .1, .22) * dark, dark); return;
  }
  int kind = int(tint.a * .5); float gloss = tint.a - float(kind * 2), fuzz = 0., worn = 1., rise = 0.; vec3 base = tint.rgb;
  bool sewn = kind >= 2 && piece.z > 0.;
  // Fine work only shows on a finished picture with every lamp lit.
  if (skip == 1) {
    if (kind == 1) {
      // Granite: big pale and dark crystals, small flecks between them, and a trace of rose.
      float cloud = grain(local * 24.), pale = smoothstep(.60, .72, grain(local * 88.)), dark = smoothstep(.62, .74, grain(local * 104. + 31.)), fleck = smoothstep(.66, .8, grain(local * 230. + 7.));
      base *= .78 + .34 * cloud; base = mix(base, vec3(.72, .75, .79), pale * .5); base = mix(base, vec3(.055, .07, .10), dark * .82); base = mix(base, mix(vec3(.62, .46, .42), vec3(.16, .19, .25), step(.5, cloud)), fleck * .55);
      gloss *= 1. - .35 * dark;
    } else if (kind == 2) {
      float edge = sewn ? seam(piece) : 1., weave = grain(local * 170.), crease = sewn ? folds(piece) : 0.;
      float groove = smoothstep(.012, .002, edge), thread = smoothstep(.0055, .0025, abs(edge - .02)) * smoothstep(.30, .38, abs(fract(piece.x * 26.) - .5) + .12);
      rise = crease - groove * .006 + thread * .003; worn = mix(.84, 1.08, smoothstep(0., .02, crease)); base *= (.95 + .1 * weave) * (1. - .42 * groove); base = mix(base, base * 1.5 + .10, thread * .8); fuzz = .5;
    } else if (kind == 3) {
      // Knitting: ribs that run up the piece, each a plait of small stitches.
      float rib = piece.z > 0. ? piece.y * piece.z * 34. : local.x * 60., plait = fract(piece.x * 34. + abs(fract(rib) - .5) * 1.1), up = sin(fract(rib) * 3.1416) * (.6 + .4 * sin(plait * 3.1416));
      rise = up * .008; base *= .62 + .46 * up; fuzz = 1.;
    } else if (kind == 4) {
      float edge = sewn ? seam(piece) : 1., pore = grain(local * 120.), groove = smoothstep(.008, .001, edge);
      rise = pore * .0022 - groove * .005; base *= (.88 + .2 * pore) * (1. - .4 * groove); fuzz = .12;
    } else if (kind == 6) {
      float lock = grain(vec3(cos(piece.y * 6.2832) * 11., sin(piece.y * 6.2832) * 11., piece.x * 5.)); rise = lock * .012; base *= .66 + .62 * lock; gloss *= .5 + lock;
    } else if (kind == 0) base *= .97 + .06 * grain(local * 150.);
  } else if (kind == 1) base *= .82;
  if (skip == 1) n = bumped(n, rise);
  for (int i = 0; i < LAMPS; i += skip) {
    vec3 way = normalize(vec3(-lamps[i], 1.)); float falls = kind == 5 ? max(0., dot(n, way) * .82 + .18) : max(0., dot(n, way)); if (falls <= 0.) continue;
    float seen = lit(i, p) * float(skip); if (i < KEYS) key += seen * falls / float(KEYS); else sky += seen * falls / float(LAMPS - KEYS);
  }
  float look = max(0., dot(n, EYE)), edge = pow(1. - look, 3.), polish = kind == 0 || kind == 1 ? 1. : .45;
  vec3 half_ = normalize(normalize(vec3(-KEY, 1.)) + EYE), r = reflect(-EYE, n);
  float bounce = .5 - .5 * n.z, low = exp(-at.z * 1.1);
  vec3 light = vec3(1.62, 1.5, 1.32) * key + vec3(.92, 1.06, 1.26) * sky + vec3(.34, .5, .64) * bounce * (.3 + .7 * low) + vec3(.11, .14, .19);
  // Skin lets some of the light through, so its shade stays warm.
  if (kind == 5) light += vec3(.30, .09, .05) * (1. - key) * (.4 + .6 * sky);
  float glint = pow(max(0., dot(n, half_)), mix(9., 260., gloss * gloss)) * mix(.05, 2.4, gloss * gloss) * smoothstep(0., .3, key) * polish;
  float sheen = (mix(.035, .1, gloss) + (1. - mix(.035, .1, gloss)) * edge) * polish;
  float rim = pow(1. - look, 2.4) * max(0., dot(n, normalize(vec3(.75, -.55, .35)))); vec3 back = vec3(.55, .82, 1.) * rim * (.55 + .45 * gloss);
  color.rgb = base * worn * light * mood + (hall(r) * sheen * gloss * (.35 + .65 * min(1., sky * 1.6 + key)) + glint * vec3(1., .97, .9) + back * .7 + base * fuzz * edge * (key + sky) * 1.3) * mood;
  color.rgb = color.rgb * (1. + color.rgb * .05) / (1. + color.rgb * .36); color.rgb = pow(color.rgb, vec3(1. / 2.2));
  color.a = 1.;
  if (mirror < 0.) { float fade = .34 * exp(-at.z * 2.1) * (1. - smoothstep(.9, 1.6, at.z)); color = vec4(color.rgb * vec3(.82, .93, 1.), 1.) * fade; }
  color *= faint;
}`];

class Lamps {
  constructor() {
    this.canvas = document.createElement('canvas');
    const gl = this.gl = this.canvas.getContext('webgl2', { alpha: true, antialias: true, stencil: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
    if (!gl) throw new Error('INKCURL draws its players and stones with WebGL 2, and this browser has it switched off. Turn on hardware acceleration in its settings, or open the game in another browser.');
    // A graphics card that drops out takes these lamps with it. The next frame hangs new ones.
    this.canvas.addEventListener('webglcontextlost', () => { if (shared === this) shared = null; });
    this.night = this.program(NIGHT); this.day = this.program(DAY); this.shapes = new WeakMap();
    this.sheet = gl.createTexture(); this.dark = gl.createFramebuffer(); this.live = [];
    gl.bindTexture(gl.TEXTURE_2D, this.sheet);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, COLS * 1024, ROWS * 512);
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.dark);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.sheet, 0);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  }

  program([vertex, fragment]) {
    const { gl } = this, made = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const part = gl.createShader(kind); gl.shaderSource(part, text); gl.compileShader(part); gl.attachShader(made, part); if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(part) || 'The graphics driver is gone.'); }
    gl.linkProgram(made);
    const uniforms = {};
    for (let i = 0; i < gl.getProgramParameter(made, gl.ACTIVE_UNIFORMS); i++) { const name = gl.getActiveUniform(made, i).name.replace('[0]', ''); uniforms[name] = gl.getUniformLocation(made, name); }
    return { made, uniforms };
  }

  /** The shape on the graphics card. One that is `live` changes every frame and is sent again. */
  held(clay) {
    const { gl } = this; let held = this.shapes.get(clay);
    if (!held) {
      held = { vao: gl.createVertexArray(), buffer: gl.createBuffer(), box: clay.box(), corners: clay.corners }; this.shapes.set(clay, held);
      gl.bindVertexArray(held.vao); gl.bindBuffer(gl.ARRAY_BUFFER, held.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, clay.data.subarray(0, clay.length), clay.live ? gl.STREAM_DRAW : gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 12], [2, 4, 24], [3, 3, 40]].forEach(([slot, size, from]) => { gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, size, gl.FLOAT, false, STRIDE * 4, from); });
      if (clay.live) this.live.push(clay);
    }
    return held;
  }

  /** Ice under and beside each solid, as far as its shadow can reach. */
  patches(solid) {
    const { gl } = this, spots = [];
    for (const { cast: { box }, x, y } of solid) {
      const tall = box[5], [x0, y0, x1, y1] = [x + box[0] - 0.4 - tall * 0.4, y + box[1] - 0.4 - tall * 0.9, x + box[3] + 0.4 + tall * 1.1, y + box[4] + 0.4 + tall * 0.4];
      for (const [px, py] of [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]]) spots.push(px, py, 0);
    }
    if (!this.floor) { this.floor = { vao: gl.createVertexArray(), buffer: gl.createBuffer() }; gl.bindVertexArray(this.floor.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.floor.buffer); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); }
    gl.bindVertexArray(this.floor.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.floor.buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(spots), gl.STREAM_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, spots.length / 3);
  }

  /** Shapes that were made for one frame leave the card after it. */
  sweep() { for (const clay of this.live) { const held = this.shapes.get(clay); this.gl.deleteBuffer(held.buffer); this.gl.deleteVertexArray(held.vao); this.shapes.delete(clay); } this.live = []; }

  /**
   * Draw `solids`, each { clay, x, y, turn, faint, shade }, as they show at `scale` dots a metre with the spot of ice (0, 0) at `left`, `top`.
   * `shade` is a simpler shape that casts its shadow, or null for none. `rounds`, 1 to 4, is how often the lamps are hung for the shadows on the ice. A `plain` picture has five lamps and no reflections, for machines that draw without a graphics card. Returns the canvas they stand on, clear everywhere else.
   */
  draw(solids, { width, height, scale, left, top, plain = false, rounds = 1, floor = true, mood = [1, 1, 1] }) {
    const { gl, canvas, night, day } = this;
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    const all = solids.map(({ clay, shade = clay, x = 0, y = 0, turn = 0, faint = 1 }) => ({ held: this.held(clay), cast: shade && this.held(shade), x, y, spot: [x, y, Math.cos(turn), Math.sin(turn)], faint })), solid = all.filter(({ faint }) => faint === 1), casting = solid.filter(({ cast }) => cast);
    const room = [Infinity, Infinity, 0, -Infinity, -Infinity, 0.1];
    for (const { cast: { box }, x, y, spot } of casting) { const reach = spot[3] === 0 ? 0 : 0.35; room[0] = Math.min(room[0], x + box[0] - reach); room[1] = Math.min(room[1], y + box[1] - reach); room[3] = Math.max(room[3], x + box[3] + reach); room[4] = Math.max(room[4], y + box[4] + reach); room[5] = Math.max(room[5], box[5]); }
    const skip = plain ? 4 : 1, set = day.uniforms, paint = ({ held, spot, faint }) => { gl.uniform4fv(set.spot, spot); gl.uniform1f(set.faint, faint); gl.bindVertexArray(held.vao); gl.drawArrays(gl.TRIANGLES, 0, held.corners); };
    const hang = (lamps) => {
      const rooms = new Float32Array(LAMPS * 4);
      for (let i = 0; i < LAMPS; i++) {
        const sx = lamps[i * 2] * room[5], sy = lamps[i * 2 + 1] * room[5], x0 = room[0] + Math.min(0, sx) - 0.1, y0 = room[1] + Math.min(0, sy) - 0.1;
        rooms.set([x0, y0, 1 / (room[3] + Math.max(0, sx) + 0.1 - x0), 1 / (room[4] + Math.max(0, sy) + 0.1 - y0)], i * 4);
      }
      gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.useProgram(night.made); gl.bindFramebuffer(gl.FRAMEBUFFER, this.dark); gl.viewport(0, 0, COLS * 1024, ROWS * 512); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniform1i(night.uniforms.skip, skip); gl.uniform2fv(night.uniforms.lamps, lamps); gl.uniform4fv(night.uniforms.rooms, rooms);
      for (const { cast, spot } of casting) { gl.uniform4fv(night.uniforms.spot, spot); gl.bindVertexArray(cast.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, cast.corners, LAMPS / skip); }
      gl.useProgram(day.made); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, width, height); gl.uniform2fv(set.lamps, lamps); gl.uniform4fv(set.rooms, rooms);
    };
    gl.colorMask(true, true, true, true); gl.depthMask(true); gl.useProgram(day.made); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1i(set.night, 0); gl.uniform1i(set.skip, skip); gl.uniform1f(set.share, 1 / rounds); gl.uniform3fv(set.mood, mood); gl.uniform1f(set.mirror, 1);
    gl.uniform4f(set.screen, 2 * scale / width, -2 * scale / height, 2 * left / width - 1, 1 - 2 * top / height);
    if (floor) {
      // The ice round each solid takes the shadows, a share from every round. No spot is darkened twice in one round.
      for (let round = rounds - 1; round >= 0; round--) {
        hang(ROUNDS[round]);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.STENCIL_TEST); gl.clear(gl.STENCIL_BUFFER_BIT); gl.stencilFunc(gl.EQUAL, 0, 1); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.disable(gl.DEPTH_TEST);
        gl.uniform1f(set.catcher, 1); gl.uniform4f(set.spot, 0, 0, 1, 0); this.patches(casting); gl.uniform1f(set.catcher, 0);
        gl.disable(gl.STENCIL_TEST); gl.enable(gl.DEPTH_TEST);
      }
      // The mirrored solids lie under those shadows.
      if (!plain) { gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1f(set.mirror, -1); gl.colorMask(false, false, false, false); casting.forEach(paint); gl.colorMask(true, true, true, true); gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE); casting.forEach(paint); }
    } else hang(ROUNDS[0]);
    gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(set.mirror, 1); solid.forEach(paint);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const ghost of all.filter(({ faint }) => faint < 1)) { gl.colorMask(false, false, false, false); paint(ghost); gl.colorMask(true, true, true, true); paint(ghost); }
    this.sweep();
    return canvas;
  }
}

let shared = null;
/** The one set of lamps, hung the first time anything is drawn. */
export const theLamps = () => (shared ??= new Lamps());
