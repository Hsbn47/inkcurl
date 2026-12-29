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

/** Pebbled ice: fine raised drops, each with a lit side and a dark one, and a few long hairline scratches. Clear between them, so it lies over the paint. */
export const frost = tile(5, 180, (wrapped) => {
  const random = seededRandom(41);
  for (let i = 0; i < 46; i++) {
    const x = random() * 5, y = random() * 5, long = 0.5 + random() ** 2 * 2.4, way = (random() - 0.5) * 0.7 + (random() < 0.15 ? 1.2 : 0), bend = (random() - 0.5) * 0.2;
    const color = random() < 0.6 ? `rgb(255 255 255 / ${0.2 + random() * 0.3})` : `rgb(70 130 170 / ${0.08 + random() * 0.1})`, width = 0.005 + random() * 0.006;
    wrapped((pen) => {
      pen.strokeStyle = color; pen.lineWidth = width; pen.lineCap = 'round'; pen.beginPath(); pen.moveTo(x, y);
      pen.quadraticCurveTo(x + Math.cos(way) * long / 2 - bend, y + Math.sin(way) * long / 2 + bend, x + Math.cos(way) * long, y + Math.sin(way) * long); pen.stroke();
    });
  }
  const drops = Array.from({ length: 2600 }, () => [random() * 5, random() * 5, 0.005 + random() * 0.008]);
  for (const [color, off] of [['rgb(52 112 152 / 0.13)', 0.004], ['rgb(255 255 255 / 0.42)', -0.002]]) {
    wrapped((pen) => { pen.fillStyle = color; pen.beginPath(); for (const [x, y, r] of drops) { pen.moveTo(x + off + r, y + off); pen.arc(x + off, y + off, r, 0, Math.PI * 2); } pen.fill(); });
  }
});
