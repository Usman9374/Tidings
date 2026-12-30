// Tidings — what to call a letter on the wall. Letters have no titles, so it is
// what the writer called the person, or failing that how it begins.

// a colon or a full stop has to end something: not 5:15, nor 3.14 a.m.
const STOPS = /[,;!?\n—–…]|[.:](?=\s|$)/;
const trim = (t, n) => (t.length <= n ? t : t.slice(0, n).replace(/\s+\S*$/, '') + '…');

export function titleOf(it, n = 30) {
  if (it.type === 'template') return trim(it.item.title, n);
  const text = it.item.letter.sheets[0].front.trim();
  const first = text.split(STOPS)[0].trim().replace(/\.\w$/, '$&.'); // a.m. keeps its last dot
  return trim(first.length > 2 ? first : text.split('\n')[0].trim(), n) || 'A letter';
}

export const dots = (d) => [d.getDate(), d.getMonth() + 1].map((x) => String(x).padStart(2, '0')).concat(d.getFullYear()).join('.');
