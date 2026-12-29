// Finds lab drills and writes the proven ones to game/lab/drills.js: node tools/find-drills.mjs [seed]
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { brushThrough } from '../game/physics/sweeping.js';
import { releaseThrough, releaseToStop } from '../game/physics/aim-weight.js';
import { HALF_WIDTH, STONE_RADIUS, distanceToButton, isGuard } from '../game/physics/sheet-measures.js';
import { Throw } from '../game/physics/throw-simulation.js';
import { faultsOf } from '../game/lab/drill-proof.js';

const PER_FAMILY = 4;
let state = Number(process.argv[2] ?? 1);
const random = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 2 ** 32; };
const between = (low, high) => low + random() * (high - low);
const round = (value, digits = 3) => Number(value.toFixed(digits));
const tidy = ({ speed, angle, handle }) => ({ speed: round(speed), angle: round(angle, 4), handle });

/** The path of a stone on empty ice through one sweeping spell. */
function pathOf(release, spells) {
  const thrown = new Throw([], { id: 'you', team: 0, release }), brush = brushThrough(spells), path = [];
  while (!thrown.done) { thrown.step(brush(thrown)); path.push({ x: thrown.stone.x, y: thrown.stone.y }); }
  return { path, rest: thrown.exits.length ? null : path.at(-1) };
}
const clearance = (path, spot) => Math.min(...path.map((point) => Math.hypot(point.x - spot.x, point.y - spot.y)));
/** How far apart two paths are where they cross `x`. */
const apartAt = (x, one, two) => Math.abs((one.find((point) => point.x >= x)?.y ?? 0) - (two.find((point) => point.x >= x)?.y ?? 0));
const extras = (paths, taken, count) => {
  const placed = [];
  for (let i = 0; i < 400 && placed.length < count; i++) {
    const spot = { x: round(between(-3.6, 1.6), 2), y: round(between(-1.9, 1.9), 2) };
    if (paths.every((path) => clearance(path, spot) > 0.85) && [...taken, ...placed].every((stone) => Math.hypot(stone.x - spot.x, stone.y - spot.y) > 0.8)) {
      placed.push({ id: `s${placed.length}`, team: placed.length % 2, ...spot });
    }
  }
  return placed;
};

const makers = {
  LAND() {
    const release = tidy(releaseToStop({ x: between(-4.2, -1.4), y: between(-1.3, 1.3) }, random() < 0.5 ? 1 : -1));
    const from = round(between(1, 5), 1), sweep = [from, round(from + between(0.7, 2.6), 1)];
    const { path, rest } = pathOf(release, [sweep]);
    if (!rest || distanceToButton(rest) > 1.7) return null;
    const ring = { x: round(rest.x, 2), y: round(rest.y, 2), r: 0.42 };
    return { drill: { family: 'LAND', release, sweep, ring, stones: extras([path, pathOf(release, []).path], [ring], 3) }, merit: random() };
  },
  THREAD() {
    const release = tidy(releaseToStop({ x: between(-3.2, 0.2), y: between(-1.6, 1.6) }, random() < 0.5 ? 1 : -1));
    const from = round(between(0.6, 5), 1), sweep = [from, round(from + between(1.2, 4), 1)];
    const { path, rest } = pathOf(release, [sweep]), bare = pathOf(release, []).path;
    if (!rest || distanceToButton(rest) > 1.1) return null;
    const marks = bare.filter((point) => point.x > -4.4 && point.x < -2.35 && Math.abs(point.y) < 1.9);
    const guard = marks.map((point) => ({ x: round(point.x, 2), y: round(point.y, 2), room: clearance(path, point) })).sort((a, b) => b.room - a.room)[0];
    if (!guard || guard.room < STONE_RADIUS * 2 + 0.14 || !isGuard(guard)) return null;
    const { room, ...spot } = guard, marked = { id: 'guard', team: 1, ...spot };
    const ring = { x: round(rest.x, 2), y: round(rest.y, 2), r: 0.45 };
    return { drill: { family: 'THREAD', release, sweep, ring, marked: 'guard', stones: [marked, ...extras([path, bare], [marked, ring], 2)] }, merit: Math.min(room, 0.95) - distanceToButton(rest) * 0.5 - apartAt(-5.4, path, bare) * 0.8 };
  },
  STICK() {
    const spot = { x: between(-0.6, 1), y: between(-1.1, 1.1) }, handle = random() < 0.5 ? 1 : -1;
    const aimed = releaseThrough({ x: spot.x, y: spot.y + between(-0.9, 0.9) }, handle, between(5.9, 7.4));
    if (!aimed) return null;
    const release = tidy(aimed), from = round(between(0.4, 3.4), 1), sweep = [from, round(from + between(0.8, 2.6), 1)];
    const { path } = pathOf(release, [sweep]), bare = pathOf(release, []).path;
    const at = path.find((point) => point.x >= spot.x);
    if (!at || Math.abs(at.y) > 1.3) return null;
    const marked = { id: 'rival', team: 1, x: round(at.x + STONE_RADIUS * 2, 2), y: round(at.y + between(-0.12, 0.12), 2) };
    return { drill: { family: 'STICK', release, sweep, marked: 'rival', stones: [marked, ...extras([path, bare], [marked, { x: 1.6, y: marked.y }], 3)] }, merit: random() };
  },
};

const chosen = [], closeTo = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < 0.5;
const goalSpot = (drill) => drill.ring ?? drill.stones[0];
const until = Date.now() + 45_000;
for (const [family, make] of Object.entries(makers)) {
  const proven = [], stop = Math.min(until, Date.now() + 15_000);
  while (proven.length < 24 && Date.now() < stop) {
    const found = make();
    if (!found || !found.drill.stones.every((stone) => Math.abs(stone.y) < HALF_WIDTH - 0.3)) continue;
    if (faultsOf(found.drill).length) continue;
    proven.push(found);
  }
  proven.sort((a, b) => b.merit - a.merit);
  const kept = [];
  for (const { drill } of proven) {
    if (kept.length === PER_FAMILY) break;
    if (!kept.some((have) => closeTo(goalSpot(have), goalSpot(drill)) && have.release.handle === drill.release.handle)) kept.push(drill);
  }
  console.log(`${family}: ${proven.length} proven, kept ${kept.length}`);
  chosen.push(...kept);
}
/** The same drill seen in a mirror. The ice is even, so it is exactly as hard. */
const mirror = (drill) => ({
  ...drill, release: { ...drill.release, angle: -drill.release.angle, handle: -drill.release.handle },
  ...(drill.ring && { ring: { ...drill.ring, y: -drill.ring.y } }), stones: drill.stones.map((stone) => ({ ...stone, y: -stone.y })),
});
// Turn every other drill of a family the other way, so both handles get played.
const drills = chosen.map((drill, i) => ({ id: i + 1, ...(drill.release.handle === (i % 2 ? 1 : -1) ? drill : mirror(drill)) }));
const faulty = drills.filter((drill) => faultsOf(drill).length);
if (faulty.length) throw new Error(`Mirrored drills failed: ${faulty.map((drill) => drill.id)}`);
writeFileSync(join(import.meta.dirname, '../game/lab/drills.js'), `// Written by tools/find-drills.mjs. tests/lab.test.mjs plays every one again.\nexport const DRILLS = [\n${drills.map((drill) => `  ${JSON.stringify(drill)},`).join('\n')}\n];\n`);
