// Surfaces grown from a seed when the page opens: no picture files. Each is one square tile that repeats without a seam.
import { seededRandom } from '../seeded-random.js';

/** Paint a tile `metres` wide at `dots` pixels a metre, and hand back a fill that lies on the ice in metres. */
function tile(metres, dots, paint) {
  const canvas = document.createElement('canvas'), size = metres * dots, pen = canvas.getContext('2d');
  canvas.width = canvas.height = size;
  // Whatever crosses an edge comes back in on the other side.
  const wrapped = (draw) => { for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) { pen.setTransform(dots, 0, 0, dots, dx, dy); draw(pen); } };
  paint(wrapped);
  let fill = null;
  return (ctx) => {
    if (!fill) { fill = ctx.createPattern(canvas, 'repeat'); fill.setTransform(new DOMMatrix().scale(1 / dots)); }
    return fill;
  };
}

/** Scraped, pebbled ice: long pale scratches, a few blue ones, and fine drops. Clear between them, so it lies over the paint. */
export const frost = tile(5, 180, (wrapped) => {
  const random = seededRandom(41);
  for (let i = 0; i < 150; i++) {
    const x = random() * 5, y = random() * 5, long = 0.3 + random() ** 2 * 2.1, way = (random() - 0.5) * 0.9 + (random() < 0.2 ? 1.2 : 0), bend = (random() - 0.5) * 0.24;
    const color = random() < 0.72 ? `rgb(255 255 255 / ${0.22 + random() * 0.42})` : `rgb(70 140 185 / ${0.1 + random() * 0.14})`, width = 0.005 + random() * 0.009;
    wrapped((pen) => {
      pen.strokeStyle = color; pen.lineWidth = width; pen.lineCap = 'round'; pen.beginPath(); pen.moveTo(x, y);
      pen.quadraticCurveTo(x + Math.cos(way) * long / 2 - bend, y + Math.sin(way) * long / 2 + bend, x + Math.cos(way) * long, y + Math.sin(way) * long); pen.stroke();
    });
  }
  for (const [color, count] of [['rgb(255 255 255 / 0.5)', 900], ['rgb(60 130 175 / 0.16)', 700]]) {
    const drops = Array.from({ length: count }, () => [random() * 5, random() * 5, 0.004 + random() * 0.007]);
    wrapped((pen) => { pen.fillStyle = color; pen.beginPath(); for (const [x, y, r] of drops) { pen.moveTo(x + r, y); pen.arc(x, y, r, 0, Math.PI * 2); } pen.fill(); });
  }
});

/** Granite: dark, light and blue-grey flecks, clear between them. */
export const granite = tile(1, 256, (wrapped) => {
  const random = seededRandom(7);
  for (const [color, count] of [['rgb(38 52 78 / 0.5)', 800], ['rgb(255 255 255 / 0.62)', 520], ['rgb(92 112 146 / 0.55)', 520]]) {
    const flecks = Array.from({ length: count }, () => [random(), random(), 0.003 + random() * 0.0055]);
    wrapped((pen) => { pen.fillStyle = color; pen.beginPath(); for (const [x, y, r] of flecks) { pen.moveTo(x + r, y); pen.arc(x, y, r, 0, Math.PI * 2); } pen.fill(); });
  }
});
