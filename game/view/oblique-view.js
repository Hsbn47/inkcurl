// One viewpoint for everything that stands on the ice.
// An oblique view: the ground stays to scale, so every path is true, and height stands straight up the screen.

/** How far up the screen one metre of height goes, in metres of ice. */
export const RISE = 0.8;
/** How much larger than life the sweepers are drawn. The stones are drawn larger still. */
export const SWEEPER_SIZE = 1.72;

export const seen = ({ x, y, z = 0 }) => ({ x, y: y - z * RISE });

/** A soft shadow: the same outline, `grow(extra)` wider each time, laid down in thin coats. */
export function soft(ctx, grow, dark, spread, coats = 5) {
  ctx.fillStyle = `rgb(12 40 78 / ${(1 - (1 - dark) ** (1 / coats)).toFixed(4)})`;
  for (let i = 0; i < coats; i++) { const path = new Path2D(); grow(path, spread * (1 - i / (coats - 1))); ctx.fill(path); }
}

/** Paint something once for each size it is asked for, then stamp it. Its box is in metres round its own spot. Past `most` dots a metre the picture is stretched, to spare memory. */
export function stamp({ left, top, wide, tall }, paint, most = 512) {
  const made = new Map();
  return (ctx) => {
    const dots = 2 ** Math.ceil(Math.log2(Math.min(most, Math.max(64, ctx.getTransform().a))));
    if (!made.has(dots)) {
      const canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
      canvas.width = Math.ceil(wide * dots); canvas.height = Math.ceil(tall * dots);
      pen.scale(dots, dots); pen.translate(-left, -top); paint(pen); made.set(dots, canvas);
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(made.get(dots), left, top, wide, tall);
  };
}
