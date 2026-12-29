// The inks, the one typeface, and the few marks every drawing shares.
export const INK = {
  ice: '#e7f5fc', shade: '#b3d4e5', white: '#ffffff', ring: '#169fb6', deep: '#176477', line: '#142c47',
  back: '#253a52', sun: '#ffc642', twin: '#9255d9', team: ['#e94b48', '#326ce6'],
};
export const TYPE = '"Inter Display", Inter, "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif';

export function disc(ctx, x, y, radius, fill, stroke, width = 0) {
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

export function polyline(ctx, points) {
  ctx.beginPath();
  points.forEach((point, i) => (i ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y)));
}

/**
 * A label in screen pixels with a short lead to `near`. It sits where it covers no stone and none of the `words` if it can, and as little line as possible,
 * on the same side of the `fence`, a line that is not the one it names. Returns the box it fills. */
export function paintTag(ctx, text, { near, stones, lines, words = [], fence, width, size, fill, color }) {
  ctx.save();
  ctx.font = `800 ${size}px ${TYPE}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const wide = ctx.measureText(text).width + size, tall = size * 1.5;
  const under = (spot, points) => points.filter((point) => Math.abs(point.x - spot.x) < wide / 2 + size * 0.2 && Math.abs(point.y - spot.y) < tall / 2 + size * 0.2).length;
  const onWords = (spot) => words.some((box) => spot.x + wide / 2 > box.left && spot.x - wide / 2 < box.right && spot.y + tall / 2 > box.top && spot.y - tall / 2 < box.bottom);
  const sideOf = ({ x, y }) => (fence ? Math.sign(y - fence.reduce((best, point) => (Math.abs(point.x - x) < Math.abs(best.x - x) ? point : best)).y) : 0);
  const cost = (spot) => (onWords(spot) ? 1e6 : 0) + (sideOf(spot) === sideOf(near) ? 0 : 5e4) + under(spot, stones) * 1e5 + under(spot, lines) * 1e3 + spot.away;
  const { x, y } = [0.9, 1.4, 2, 2.7, 3.5].flatMap((far) => Array.from({ length: 16 }, (_, i) => {
    const dx = Math.cos(i * Math.PI / 8) * (wide / 2 + size * far), dy = Math.sin(i * Math.PI / 8) * (tall / 2 + size * far);
    return { x: Math.min(Math.max(near.x + dx, wide / 2 + 12), width - wide / 2 - 12), y: near.y + dy, away: Math.hypot(dx * 0.6, dy) };
  })).reduce((best, spot) => (cost(spot) < cost(best) ? spot : best));
  const from = { x: Math.min(Math.max(near.x, x - wide / 2 + size * 0.6), x + wide / 2 - size * 0.6), y };
  // The lead stops at the rim of the stone it names.
  const rim = Math.max(0, 1 - size * 0.86 / Math.hypot(near.x - from.x, near.y - from.y)), to = { x: from.x + (near.x - from.x) * rim, y: from.y + (near.y - from.y) * rim };
  ctx.lineCap = 'round';
  for (const [ink, thick] of [[INK.white, size * 0.2 + 3], [fill, size * 0.2]]) { ctx.strokeStyle = ink; ctx.lineWidth = thick; ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke(); }
  ctx.shadowColor = 'rgb(20 44 71 / 0.35)'; ctx.shadowBlur = size * 0.4; ctx.shadowOffsetY = size * 0.16;
  ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x - wide / 2, y - tall / 2, wide, tall, size * 0.34); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgb(255 255 255 / 0.85)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = color; ctx.fillText(text, x, y + size * 0.05);
  ctx.restore();
  return { left: x - wide / 2, right: x + wide / 2, top: y - tall / 2, bottom: y + tall / 2 };
}
