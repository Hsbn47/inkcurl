// The poster's inks, its one typeface, and the few marks every drawing shares.
export const INK = {
  ice: '#effcff', white: '#ffffff', ring: '#00becb', deep: '#00636e', line: '#0b2146',
  sun: '#ffc928', twin: '#7634d4', team: ['#f64032', '#1549df'], granite: '#c3ccd8', graniteLight: '#e6ebf1',
};
export const TYPE = '"Inter Display", Inter, "Segoe UI Black", "Arial Black", system-ui, sans-serif';

export function disc(ctx, x, y, radius, fill, stroke, width = 0) {
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

export function polyline(ctx, points) {
  ctx.beginPath();
  points.forEach((point, i) => (i ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y)));
}

/** A cut-paper label in screen pixels. `anchor` is where its middle sits. */
export function paintTag(ctx, text, { x, y, size, fill, color }) {
  ctx.save();
  ctx.font = `900 ${size}px ${TYPE}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const wide = ctx.measureText(text).width + size * 0.7, tall = size * 1.42;
  ctx.fillStyle = INK.line; ctx.fillRect(x - wide / 2 + 5, y - tall / 2 + 5, wide, tall);
  ctx.fillStyle = fill; ctx.fillRect(x - wide / 2, y - tall / 2, wide, tall);
  ctx.strokeStyle = INK.line; ctx.lineWidth = 4; ctx.strokeRect(x - wide / 2, y - tall / 2, wide, tall);
  ctx.fillStyle = color; ctx.fillText(text, x, y + size * 0.05);
  ctx.restore();
}
