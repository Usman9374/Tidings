// Tidings — writing with looks of its own.
//
// The words stay plain text, as they always were (counting, searching and
// templates all read that). What a stretch of them looks like is written down
// beside them as marks: [from, to, look], in characters, never overlapping. The
// editor, the reader and every still picture of a letter draw the same words
// and marks through richHtml(), so a letter looks one way everywhere.

import { LETTER_FONTS, fontById, fontFit } from '../fonts.js';

export const FOILS = [
  { id: 'gold', label: 'Gold' }, { id: 'silver', label: 'Silver' }, { id: 'rose', label: 'Rose gold' }, { id: 'copper', label: 'Copper' },
  { id: 'emerald', label: 'Emerald' }, { id: 'sapphire', label: 'Sapphire' }, { id: 'ruby', label: 'Ruby' }, { id: 'pearl', label: 'Oil slick' },
];
export const EFFECTS = [
  { id: 'shadow', label: 'Shadow' }, { id: 'pop', label: 'Pop-up' }, { id: 'outline', label: 'Outline' },
  { id: 'glow', label: 'Glow' }, { id: 'press', label: 'Pressed in' }, { id: 'marker', label: 'Highlighter' },
];
export const INKS = ['#201e1d', '#5b4a3f', '#8c1f2f', '#c2413b', '#d9772b', '#b8892b', '#3f6b46', '#1f6f78', '#27507f', '#4b3a86', '#8a3f78', '#d1678c', '#7d7a76', '#fbf7ee'];

/** Whole looks, one press each. An empty one is the letter's own plain hand. */
export const STYLES = [
  { id: 'plain', label: 'Plain writing', look: {} },
  { id: 'title', label: 'Big title', look: { f: 'playfair-display', z: 2.2, b: 1 } },
  { id: 'heading', label: 'Heading', look: { f: 'playfair-display', z: 1.5, i: 1 } },
  { id: 'cursive', label: 'Cursive', look: { f: 'great-vibes', z: 1.6 } },
  { id: 'gilded', label: 'Gold cursive', look: { f: 'great-vibes', z: 2.1, m: 'gold' } },
  { id: 'hand', label: 'Handwritten', look: { f: 'caveat', z: 1.25 } },
  { id: 'brush', label: 'Brush', look: { f: 'kaushan-script', z: 1.6, c: '#8c1f2f' } },
  { id: 'silver', label: 'Silver capitals', look: { f: 'cormorant-garamond', z: 1.7, b: 1, m: 'silver', ls: 0.12 } },
  { id: 'typed', label: 'Old typewriter', look: { f: 'special-elite', z: 1 } },
  { id: 'marked', label: 'Highlighted', look: { e: 'marker' } },
];

export const SIZE = { min: 0.5, max: 5 };
export const SPREAD = { min: -0.05, max: 0.6 };   // letter spacing, in ems
export const LEADING = { min: 0.7, max: 3 };      // line spacing, in lines
export const ALIGNS = ['left', 'center', 'right', 'justify'];

const FONT_IDS = new Set(LETTER_FONTS.map((f) => f.id));
const has = (list, id) => list.some((x) => x.id === id);
const within = (v, r) => typeof v === 'number' && Number.isFinite(v) && v >= r.min && v <= r.max;
const OK = {
  f: (v) => FONT_IDS.has(v), z: (v) => within(v, SIZE), c: (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v),
  b: (v) => v === 1, i: (v) => v === 1, u: (v) => v === 1,
  m: (v) => has(FOILS, v), e: (v) => has(EFFECTS, v), ls: (v) => within(v, SPREAD),
  al: (v) => ALIGNS.includes(v), lh: (v) => within(v, LEADING),
};
const KEYS = Object.keys(OK);
const LINE = ['al', 'lh'];            // these belong to whole lines, the rest to letters
const NONE = {};
/** A change of look that takes every letter's own look off. */
export const BARE = { f: null, z: null, c: null, b: null, i: null, u: null, m: null, e: null, ls: null };

const keyOf = (s) => KEYS.map((k) => (s[k] === undefined ? '' : s[k])).join('|');
const PLAIN = keyOf(NONE);

function look(v) {
  const s = {};
  if (v && typeof v === 'object') KEYS.forEach((k) => { if (v[k] !== undefined && OK[k](v[k])) s[k] = v[k]; });
  return s;
}

// — marks, laid out one look per character and gathered up again —

function spread(len, marks) {
  const out = new Array(len).fill(NONE);
  marks.forEach(([a, b, s]) => { for (let i = Math.max(0, a); i < Math.min(len, b); i += 1) out[i] = s; });
  return out;
}

function gather(looks) {
  const out = [];
  let from = 0;
  for (let i = 1; i <= looks.length; i += 1) {
    if (i < looks.length && (looks[i] === looks[from] || keyOf(looks[i]) === keyOf(looks[from]))) continue;
    if (looks.length && keyOf(looks[from]) !== PLAIN) out.push([from, i, look(looks[from])]);
    from = i;
  }
  return out;
}

/** Marks read back from storage: only real looks, inside the text, in order. */
export function readMarks(v, text) {
  if (!Array.isArray(v) || !text) return [];
  const good = v.slice(0, 4000).filter((m) => Array.isArray(m) && Number.isInteger(m[0]) && Number.isInteger(m[1]) && m[0] < m[1]).map((m) => [m[0], m[1], look(m[2])]);
  return good.length ? gather(spread(text.length, good)) : [];
}

const lineStart = (t, i) => t.lastIndexOf('\n', i - 1) + 1;
const lineEnd = (t, i) => { const n = t.indexOf('\n', i); return n < 0 ? t.length : n + 1; };

/** Change how [from, to) looks. A key given as null goes back to plain. */
export function restyle(text, marks, from, to, patch) {
  const looks = spread(text.length, marks);
  const lines = {};
  const letters = {};
  Object.keys(patch).forEach((k) => { (LINE.includes(k) ? lines : letters)[k] = patch[k]; });
  const put = (a, b, p) => {
    if (!Object.keys(p).length) return;
    for (let i = a; i < b; i += 1) {
      const s = Object.assign({}, looks[i], p);
      Object.keys(p).forEach((k) => { if (p[k] === null || p[k] === undefined) delete s[k]; });
      looks[i] = s;
    }
  };
  put(from, to, letters);
  put(lineStart(text, from), lineEnd(text, Math.max(from, to > from ? to - 1 : to)), lines);
  return gather(looks);
}

/** What typing at a place would look like: as the letter before it does, on the same line. */
export function lookAt(text, marks, at) {
  const of = (i) => { const m = marks.find(([a, b]) => i >= a && i < b); return m ? m[2] : NONE; };
  if (!text.length) return NONE;
  const s = at > 0 && text[at - 1] !== '\n' ? of(at - 1) : (at < text.length && text[at] !== '\n' ? of(at) : of(Math.max(0, at - 1)));
  return s;
}

/** What a stretch has in common; a key that differs along it is left out. */
export function lookOf(text, marks, from, to) {
  if (to <= from) return lookAt(text, marks, from);
  const looks = spread(text.length, marks).slice(from, to).filter((s, i) => text[from + i] !== '\n');
  if (!looks.length) return lookAt(text, marks, from);
  const same = Object.assign({}, looks[0]);
  looks.forEach((s) => { Object.keys(same).forEach((k) => { if (s[k] !== same[k]) delete same[k]; }); });
  return same;
}

/** Put `added` where [from, to) was. It takes `as`, or the look of what it joins. */
export function splice(text, marks, from, to, added, as) {
  const looks = spread(text.length, marks);
  const s = as || (to > from ? looks[from] : lookAt(text, marks, from));
  const next = text.slice(0, from) + added + text.slice(to);
  return { text: next, marks: gather(looks.slice(0, from).concat(new Array(added.length).fill(s), looks.slice(to))) };
}

/** Marks that follow their words into other words: the nth word keeps the nth word's look. */
export function carryMarks(was, now, marks) {
  if (!marks.length || !now) return [];
  const cut = (t) => { const out = []; t.replace(/\s+|\S+/g, (w, at) => { out.push([at, at + w.length]); return w; }); return out; };
  const a = cut(was);
  const b = cut(now);
  const looks = spread(was.length, marks);
  const next = new Array(now.length).fill(NONE);
  b.forEach(([from, to], i) => {
    const src = a.length === b.length ? a[i] : a[Math.min(a.length - 1, Math.floor((i * a.length) / b.length))];
    const s = src ? looks[src[0]] : NONE;
    for (let k = from; k < to; k += 1) next[k] = s;
  });
  return gather(next);
}

export const fontsIn = (marks) => Array.from(new Set(marks.map((m) => m[2].f).filter(Boolean)));

// — drawing them —

const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (t) => esc(t).replace(/"/g, '&quot;');
const only = (s, keys) => { const o = {}; keys.forEach((k) => { if (s[k] !== undefined) o[k] = s[k]; }); return o; };
const LETTERS = KEYS.filter((k) => !LINE.includes(k));

// Every hand is set so its small letters match the next one's; `on.k` is what the
// root of this text is already set at. On ruled paper a line keeps its height
// whatever is written on it, and bigger writing takes two whole lines, or three.
function run(s, words, on) {
  const css = [];
  const k = s.f ? fontFit(s.f, on.fs || 1).k / on.k : 1;
  const z = s.z || 1;
  if (s.f) css.push('font-family:' + fontById(s.f).family.replace(/"/g, "'"));
  if (k * z !== 1) css.push('font-size:' + (k * z).toFixed(3) + 'em');
  if (on.lh) {
    const n = Math.max(1, Math.ceil((z * on.fs * 1.12) / on.lh - 0.12));
    css.push('line-height:' + (n === 1 ? '0' : 'calc(var(--line) * ' + n + ')'));
  }
  if (s.b) css.push('font-weight:700');
  if (s.i) css.push('font-style:italic');
  if (s.u) css.push('text-decoration:underline', 'text-underline-offset:.14em');
  if (s.c) css.push('color:' + s.c);
  if (s.ls) css.push('letter-spacing:' + s.ls + 'em');
  const cls = [s.m && 'rt-foil rt-' + s.m, s.e && 'rt-' + s.e].filter(Boolean).join(' ');
  return '<span data-s="' + attr(JSON.stringify(only(s, LETTERS))) + '"' + (cls ? ' class="' + cls + '"' : '') + ' style="' + attr(css.join(';')) + '">' + esc(words) + '</span>';
}

/**
 * The words as HTML. `on` is what they are set on: `k`, the size the root hand is
 * fitted at; `fs` and `lh`, the paper's type size and rule in cqw (no `lh` where
 * there are no rules to keep to, as in a text box). `editing` holds an empty last
 * line open for the caret.
 */
export function richHtml(text, marks, on, editing = false) {
  const looks = spread(text.length, marks);
  const plainRun = (a, b) => {
    let out = '';
    let from = a;
    const kinds = (s) => LETTERS.map((k) => (s[k] === undefined ? '' : s[k])).join('|');
    const bare = kinds(NONE);
    for (let i = a + 1; i <= b; i += 1) {
      if (i < b && kinds(looks[i]) === kinds(looks[from])) continue;
      out += kinds(looks[from]) === bare ? esc(text.slice(from, i)) : run(looks[from], text.slice(from, i), on);
      from = i;
    }
    return a === b ? '' : out;
  };
  const open = editing && text.endsWith('\n') ? '<br>' : '';
  if (!marks.some((m) => LINE.some((k) => m[2][k] !== undefined))) return plainRun(0, text.length) + open;

  // lines with a side to lean to, or a height of their own, stand in blocks
  const blocks = [];
  for (let i = 0; i < text.length;) {
    const end = lineEnd(text, i);
    const s = only(looks[i], LINE);
    const key = JSON.stringify(s);
    const last = blocks[blocks.length - 1];
    if (last && last.key === key) last.to = end; else blocks.push({ from: i, to: end, s, key });
    i = end;
  }
  return blocks.map((b, n) => {
    const css = ['display:block'];
    if (b.s.al) css.push('text-align:' + b.s.al);
    if (b.s.lh) css.push(on.lh ? '--line:calc(var(--rule) * ' + b.s.lh + ');line-height:calc(var(--rule) * ' + b.s.lh + ')' : 'line-height:' + (1.3 * b.s.lh).toFixed(3));
    return '<span data-p="' + attr(b.key) + '" style="' + css.join(';') + '">' + plainRun(b.from, b.to) + (n === blocks.length - 1 ? open : '') + '</span>';
  }).join('');
}

const parse = (t) => { try { return look(JSON.parse(t)); } catch (err) { return NONE; } };

/** The words and marks back out of an editor's DOM, whatever the browser has done to it. */
export function readRich(root) {
  let text = '';
  const looks = [];
  let begun = false;
  let after = false;
  const put = (t, s) => { text += t; for (let i = 0; i < t.length; i += 1) looks.push(s); };
  const walk = (node, s) => node.childNodes.forEach((n) => {
    if (n.nodeType !== 1 && n.nodeType !== 3) return;
    // dictation and some keyboards wrap each new line in a block of their own
    if (/^(DIV|P)$/.test(n.nodeName)) {
      if (begun) put('\n', s);
      begun = true; after = false;
      walk(n, s);
      after = true;
      return;
    }
    if (n.nodeType === 3 && !n.data) return;
    if (after) { put('\n', s); after = false; }
    begun = true;
    if (n.nodeType === 3) put(n.data, s);
    else if (n.nodeName === 'BR') { if (n.nextSibling || (n.parentNode !== root && n.parentNode.nextSibling)) put('\n', s); }
    else walk(n, n.dataset && (n.dataset.s || n.dataset.p) ? Object.assign({}, s, parse(n.dataset.s || n.dataset.p)) : s);
  });
  walk(root, NONE);
  // a line leans one way: whatever its first letter says
  for (let i = 0; i < text.length;) {
    const end = lineEnd(text, i);
    const l = only(looks[i], LINE);
    for (let k = i; k < end; k += 1) if (LINE.some((q) => looks[k][q] !== l[q])) looks[k] = Object.assign(only(looks[k], LETTERS), l);
    i = end;
  }
  return { text, marks: gather(looks) };
}
