// The inks, their lit and shaded tones, the one typeface, and the few marks every drawing shares.
export const INK = {
  ice: '#cfe9f5', white: '#ffffff', ring: '#00becb', deep: '#00636e', line: '#0b2146',
  sun: '#ffc928', twin: '#7634d4', team: ['#f64032', '#1549df'],
};
/** Lit, plain and shaded tones of the things that stand up from the ice. */
export const TONES = {
  team: [['#ff7a63', '#f64032', '#b3201f'], ['#4f82ff', '#1549df', '#0b2b98']],
  granite: ['#f3f6fa', '#b4bfce', '#71809a'], cloth: ['#3f62a0', '#223f75', '#142850'], glove: ['#3c4f74', '#16294d', '#0b1a35'],
  sun: ['#ffe07a', '#ffc928', '#dc9500'], pole: ['#ffffff', '#dfe7f0', '#9fb0c6'],
  skin: ['#f6c79b', '#d89a6a'], hair: ['#4a2c1a', '#a8581f'],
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

/**
 * A label in screen pixels, cut at the same slant as the score band, beside `near`, where it covers no stone and none of the `words` if it can, and as little line as possible.
 * It stays on the same side of the `fence`, a line that is not the one it names. */
export function paintTag(ctx, text, { near, stones, lines, words = [], fence, width, size, fill, color }) {
  ctx.save();
  ctx.font = `900 ${size}px ${TYPE}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const wide = ctx.measureText(text).width + size * 0.7, tall = size * 1.42;
  const under = (spot, points) => points.filter((point) => Math.abs(point.x - spot.x) < wide / 2 + size * 0.2 && Math.abs(point.y - spot.y) < tall / 2 + size * 0.2).length;
  const onWords = (spot) => words.some((box) => spot.x + wide / 2 > box.left && spot.x - wide / 2 < box.right && spot.y + tall / 2 > box.top && spot.y - tall / 2 < box.bottom);
  const sideOf = ({ x, y }) => (fence ? Math.sign(y - fence.reduce((best, point) => (Math.abs(point.x - x) < Math.abs(best.x - x) ? point : best)).y) : 0);
  const cost = (spot) => (onWords(spot) ? 1e6 : 0) + (sideOf(spot) === sideOf(near) ? 0 : 5e4) + under(spot, stones) * 1e5 + under(spot, lines) * 1e3 + spot.away;
  const { x, y } = [0.6, 1.1, 1.7, 2.4, 3.2].flatMap((far) => Array.from({ length: 16 }, (_, i) => {
    const dx = Math.cos(i * Math.PI / 8) * (wide / 2 + size * far), dy = Math.sin(i * Math.PI / 8) * (tall / 2 + size * far);
    return { x: Math.min(Math.max(near.x + dx, wide / 2 + 12), width - wide / 2 - 12), y: near.y + dy, away: Math.hypot(dx * 0.6, dy) };
  })).reduce((best, spot) => (cost(spot) < cost(best) ? spot : best));
  ctx.translate(x, y); ctx.transform(1, 0, -0.123, 1, 0, 0); ctx.translate(-x, -y);
  ctx.fillStyle = INK.line; ctx.fillRect(x - wide / 2 + 6, y - tall / 2 + 6, wide, tall);
  ctx.fillStyle = fill; ctx.fillRect(x - wide / 2, y - tall / 2, wide, tall);
  ctx.strokeStyle = INK.line; ctx.lineWidth = 4; ctx.strokeRect(x - wide / 2, y - tall / 2, wide, tall);
  ctx.fillStyle = color; ctx.fillText(text, x, y + size * 0.05);
  ctx.restore();
}
