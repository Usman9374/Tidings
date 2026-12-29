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

export const dots = (d) => [d.getDate(), d.getMonth() + 1].map((x) => String(x).padStart(2, '0')).concat(d.getFullYear()).join('.');
