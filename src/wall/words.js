// Tidings — what to call a letter on the wall. Letters have no titles, so it is
// what the writer called the person, or failing that how it begins.

const STOPS = /[,.:;!?\n—–…]/;
const trim = (t, n) => (t.length <= n ? t : t.slice(0, n).replace(/\s+\S*$/, '') + '…');

export function titleOf(it, n = 30) {
  if (it.type === 'template') return trim(it.item.title, n);
  const text = it.item.letter.sheets[0].front.trim();
  const first = text.split(STOPS)[0].trim();
  return trim(first.length > 2 ? first : text.split('\n')[0].trim(), n) || 'A letter';
}

/** Break a title over up to `most` lines and find the largest size (in the box's own hundredths) it fits `width` at. */
export function fit(text, width, max, most = 2, per = 0.5) {
  const all = text.split(' ');
  let best = null;
  const tryIt = (lines) => { const size = Math.min(max, width / (Math.max(...lines.map((l) => l.length)) * per)); if (!best || size > best.size + 0.01) best = { lines, size }; };
  tryIt([text]);
  if (most > 1) for (let i = 1; i < all.length; i += 1) {
    tryIt([all.slice(0, i).join(' '), all.slice(i).join(' ')]);
    if (most > 2) for (let j = i + 1; j < all.length; j += 1) tryIt([all.slice(0, i).join(' '), all.slice(i, j).join(' '), all.slice(j).join(' ')]);
  }
  return best;
}

export const dots = (d) => [d.getDate(), d.getMonth() + 1].map((x) => String(x).padStart(2, '0')).concat(d.getFullYear()).join('.');
