// Tidings — the sticker library.
//
// Two shelves. The app's own cut-outs, which are always here; and about twenty
// thousand open illustrations looked up live through Iconify (api.iconify.design,
// free, no key, only the words of the search are sent). Every set asked for is
// under a licence that lets it be used and changed: MIT or Apache 2.0.

import { GROUPS, OBJECTS, STICKER_TABS } from '../data';
import { trimmed } from './cutout';

const HOSTS = ['https://api.iconify.design', 'https://api.simplesvg.com', 'https://api.unisvg.com'];

const W = 'withicons-';
const FLUENT = 'fluent-emoji-flat';
const MAKERS = { fluent: 'Fluent Emoji, by Microsoft', noto: 'Noto Emoji, by Google', withicons: 'With Icons, by Evergrow' };
const maker = (prefix) => MAKERS[prefix.split('-')[0]] || prefix;

/** Ways a sticker can be drawn, each a handful of sets. */
export const LOOKS = [
  { id: 'all', label: 'Every style', sets: [FLUENT, 'noto', W + 'coquette', W + 'plush', W + 'gothic', W + 'clay', W + 'retro', W + 'pastel', W + 'luxe', W + 'soft3d', W + 'valentine', W + 'kawaii'] },
  { id: 'old', label: 'Ornate & retro', sets: [W + 'coquette', W + 'gothic', W + 'retro', W + 'luxe', W + 'skeuo', W + 'valentine'] },
  { id: 'soft', label: 'Soft & puffy', sets: [W + 'plush', W + 'clay', W + 'soft3d', 'fluent-emoji-flat'] },
  { id: 'sweet', label: 'Sweet & pastel', sets: [W + 'kawaii', W + 'pastel', W + 'anime', W + 'coquette'] },
  { id: 'bright', label: 'Bright & simple', sets: ['fluent-emoji-flat', 'noto', 'noto-v1'] },
];

/** Things people look for, each a few searches made at once. */
export const SUBJECTS = [
  { id: 'flowers', label: 'Flowers', words: ['flower', 'rose', 'tulip', 'blossom', 'bouquet', 'hibiscus', 'leaf', 'clover'] },
  { id: 'love', label: 'Love', words: ['heart', 'love', 'kiss', 'cupid', 'ring', 'rose'] },
  { id: 'bows', label: 'Bows & gifts', words: ['ribbon', 'gift', 'cupid bow', 'crown', 'gem', 'perfume'] },
  { id: 'birthday', label: 'Birthday', words: ['cake', 'balloon', 'party', 'candle', 'gift', 'cupcake', 'confetti'] },
  { id: 'post', label: 'Letters & post', words: ['envelope', 'mailbox', 'postbox', 'stamp', 'feather', 'scroll', 'fountain pen', 'book'] },
  { id: 'animals', label: 'Animals', words: ['cat', 'dog', 'rabbit', 'bird', 'butterfly', 'bear', 'fox', 'deer', 'swan'] },
  { id: 'sky', label: 'Sky & stars', words: ['star', 'moon', 'sun', 'cloud', 'rainbow', 'sparkles', 'comet'] },
  { id: 'sea', label: 'The sea', words: ['shell', 'fish', 'whale', 'dolphin', 'octopus', 'anchor', 'sailboat', 'coral'] },
  { id: 'garden', label: 'Nature', words: ['tree', 'mushroom', 'leaf', 'cactus', 'bee', 'snail', 'mountain', 'herb'] },
  { id: 'food', label: 'Food & drink', words: ['strawberry', 'cherries', 'coffee', 'tea', 'cookie', 'ice cream', 'croissant', 'lemon'] },
  { id: 'travel', label: 'Travel', words: ['airplane', 'train', 'compass', 'luggage', 'map', 'camera', 'bicycle', 'tent'] },
  { id: 'music', label: 'Music', words: ['music', 'guitar', 'violin', 'piano', 'radio', 'microphone', 'headphones'] },
  { id: 'magic', label: 'Magic', words: ['wand', 'crystal ball', 'unicorn', 'fairy', 'ghost', 'castle', 'key', 'potion'] },
  { id: 'seasons', label: 'Holidays', words: ['snowflake', 'christmas tree', 'snowman', 'pumpkin', 'lantern', 'fireworks', 'egg'] },
];

// Words people type that pictures are not named after, and what they mean by them.
const MEANS = {
  vintage: ['rose', 'camera', 'candle', 'key', 'scroll', 'crown', 'radio', 'hourglass', 'feather'], antique: ['key', 'hourglass', 'scroll', 'candle', 'crown'], retro: ['radio', 'camera', 'cassette', 'television'],
  bow: ['ribbon', 'cupid bow'], bows: ['ribbon', 'cupid bow'], ribbons: ['ribbon', 'cupid bow'], ribbon: ['cupid bow'],
  birthday: ['cake', 'balloon', 'party', 'gift', 'candle'], celebration: ['party', 'confetti', 'balloon', 'fireworks', 'champagne'], congratulations: ['party', 'trophy', 'confetti', 'medal'],
  wedding: ['ring', 'bride', 'bouquet', 'church', 'dove'], stamp: ['postbox', 'mailbox', 'envelope', 'ticket'], letter: ['envelope', 'love letter', 'mailbox'], mail: ['envelope', 'mailbox', 'postbox'], post: ['postbox', 'mailbox', 'envelope'],
  floral: ['flower', 'rose', 'blossom', 'bouquet', 'tulip'], flowers: ['rose', 'tulip', 'blossom', 'bouquet'], flower: ['rose', 'tulip', 'blossom', 'hibiscus'], botanical: ['leaf', 'herb', 'flower', 'fern'], plant: ['leaf', 'cactus', 'herb'],
  cute: ['teddy bear', 'rabbit', 'cat', 'cupcake', 'heart'], girly: ['ribbon', 'lipstick', 'heart', 'crown'], christmas: ['snowflake', 'gift', 'snowman', 'santa', 'bell'], halloween: ['pumpkin', 'ghost', 'bat', 'spider'], easter: ['egg', 'rabbit', 'chick'], eid: ['crescent moon', 'mosque', 'lantern'], ramadan: ['crescent moon', 'mosque', 'lantern'],
  winter: ['snowflake', 'snowman', 'scarf', 'mitten'], autumn: ['leaf', 'maple leaf', 'pumpkin', 'mushroom', 'acorn'], fall: ['maple leaf', 'pumpkin', 'mushroom'], spring: ['blossom', 'tulip', 'butterfly', 'seedling'], summer: ['sun', 'beach', 'ice cream', 'palm tree', 'watermelon'],
  romance: ['heart', 'rose', 'kiss', 'love letter'], valentine: ['heart', 'rose', 'cupid', 'love letter'], friend: ['handshake', 'hug', 'people'], friendship: ['handshake', 'hug', 'heart'], sad: ['crying', 'broken heart', 'tear'], happy: ['smiling', 'sun', 'party'], thanks: ['bouquet', 'folded hands', 'heart'],
  sea: ['wave', 'shell', 'fish', 'whale'], ocean: ['wave', 'shell', 'fish', 'whale'], beach: ['shell', 'palm tree', 'umbrella', 'crab'], sweets: ['candy', 'lollipop', 'cupcake', 'chocolate'], dessert: ['cake', 'ice cream', 'cupcake', 'pie'], jewellery: ['ring', 'gem', 'crown'], jewelry: ['ring', 'gem', 'crown'], baby: ['bottle', 'teddy bear', 'duck'], school: ['book', 'pencil', 'backpack', 'graduation'], doodle: ['star', 'heart', 'flower', 'sparkles'],
};

// Half of every set is buttons for apps: arrows, folders, badges with ticks on.
const PLUMBING = /(^|-)(off|plus|minus|check|x|search|cog|alert|ban|dashed|dotted|slash|sync|signal|input|output|code|json|key-round|square|circle|triangle|badge|panel|layout|align|arrow|arrows|chevron|chevrons|corner|move|text|list|table|chart|file|files|folder|folders|git|user|users|monitor|keyboard|mouse|database|server|cpu|wifi|bluetooth|battery|percent|keycap|button|input|tone|flag|zodiac|sign|symbol|bowing|playing|clock|oclock|thirty|prohibited|1st|2nd|3rd)(-|$)/;
const VARIANT = /-(light|dark|medium|medium-light|medium-dark|default)$/;
const OK_SIGN = /^(barber|sun|star)/;

const singular = (w) => (/(ss|us|is)$/.test(w) || w.length < 4 ? w : (/ies$/.test(w) ? w.slice(0, -3) + 'y' : (/(sh|ch|x|ss)es$/.test(w) ? w.slice(0, -2) : w.replace(/s$/, ''))));
export const wordsOf = (q) => q.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);

const WEAK = 40; // only the start of a word, as “bow” is of “bowling”

// How well a name answers the words: 0 is exactly it; null is not at all.
function fit(name, want) {
  const have = name.replace(/-\d+$/, '').split('-').map(singular);
  let score = Math.min(4, have.length - want.length);
  for (const w of want) {
    if (have.includes(w)) continue;
    if (w.length > 2 && have.some((h) => h.startsWith(w))) { score += WEAK; continue; }
    return null;
  }
  return Math.max(0, score);
}

// — the app's own —

const GROUP_WORDS = {
  foil: 'star foil shiny metallic red gold sky', confetti: 'star gold confetti celebration birthday party sky sparkle', folded: 'star paper folded origami sky',
  seals: 'wax seal stamp vintage antique letter post', stamps: 'stamp postmark post mail letter vintage travel', charms: 'charm cute kawaii', beads: 'flower bead floral plastic retro spring blossom',
};
const HINTS = [[/puppy|dog bone|paw/, 'dog animal pet'], [/hamster|frog|bunny|rabbit|mouse|chick|squirrel/, 'animal pet easter'], [/rose|bloom|anemone|flower|lily|sprig|tree/, 'flower floral botanical nature'], [/heart/, 'love romance valentine'], [/bow/, 'ribbon girly'], [/cupcake|pudding/, 'food sweets dessert cake birthday'], [/^pink strawberry|cherries/, 'food fruit'], [/cup of tea/, 'drink'], [/moon|sun|saturn/, 'sky night celestial'], [/music/, 'song note'], [/goldfish/, 'fish sea japan'], [/moth/, 'butterfly insect'], [/crown/, 'royal'], [/pomegranate/, 'fruit'], [/air mail/, 'airplane travel']];

export const OWN = STICKER_TABS.map((t) => ({
  id: t.id, label: t.label,
  items: GROUPS[t.id].map((kind) => {
    const title = OBJECTS[kind].title;
    return { id: 'own:' + kind, kind, title, thumb: OBJECTS[kind].src, words: (title + ' ' + GROUP_WORDS[t.id] + HINTS.filter(([re]) => re.test(title)).map((h) => ' ' + h[1]).join('')).toLowerCase().split(/[^\p{L}\p{N}]+/u).map(singular) };
  }),
}));

/** The app's own cut-outs that answer any of these searches. */
function own(searches, most) {
  const out = [];
  OWN.forEach((g) => { let n = 0; g.items.forEach((it) => {
    if (n >= most) return;
    const best = searches.findIndex((want) => want.every((w) => it.words.some((h) => h === w || (w.length > 2 && h.startsWith(w)))));
    if (best < 0) return;
    n += 1;
    out.push({ it, best: best + (it.title.toLowerCase().split(' ').map(singular).some((w) => searches[best].includes(w)) ? 0 : 0.5) });
  }); });
  return out.sort((a, b) => a.best - b.best).map((o) => o.it);
}

// — the open sets —

const found = new Map(); // what a search came back with, for as long as the page is open
let host = 0;

// One question to the library. A host that says nothing for eight seconds, or no,
// is passed over for the next; they all hold the same sets.
async function get(path, signal) {
  let last;
  for (let i = 0; i < HOSTS.length; i += 1) {
    const at = (host + i) % HOSTS.length;
    try {
      const wait = AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined;
      const r = await fetch(HOSTS[at] + path, { signal: wait && signal && AbortSignal.any ? AbortSignal.any([signal, wait]) : (signal || wait) });
      if (!r.ok) throw new Error('library ' + r.status);
      const json = await r.json();
      host = at;
      return json;
    } catch (err) {
      if (signal && signal.aborted) throw err;
      last = err;
    }
  }
  throw last;
}

async function ask(words, sets, signal) {
  const key = words + '|' + sets.join();
  if (!found.has(key)) found.set(key, (await get('/search?query=' + encodeURIComponent(words) + '&limit=120&prefixes=' + sets.join(','), signal)).icons);
  return found.get(key);
}

const SHADED = 'fluent-emoji';                 // the flat set's drawings, shaded: it answers for its pictures but not to a search
function sticker(icon) {
  const [set, name] = icon.split(':');
  return { id: icon, set, name, title: name.replace(/-\d+$/, '').replace(/-/g, ' '), by: maker(set) };
}

// — the drawings themselves, a set at a time: many in one answer, never one by one —

const drawn = new Map();   // sticker id → { url, svg, w, h }, or null when there is no such drawing
const BATCH = 40;

async function drawSet(set, list, signal) {
  const chunks = [];
  for (let i = 0; i < list.length; i += BATCH) chunks.push(list.slice(i, i + BATCH));
  await Promise.all(chunks.map(async (part) => {
    const d = await get('/' + set + '.json?icons=' + part.map((it) => it.name).join(','), signal);
    part.forEach((it) => {
      const alias = d.aliases && d.aliases[it.name];
      const icon = d.icons[it.name] || (alias && d.icons[alias.parent]);
      if (!icon) { if (set !== SHADED) drawn.set(it.id, null); return; }
      const w = icon.width || d.width || 16;
      const h = icon.height || d.height || 16;
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="' + [icon.left || 0, icon.top || 0, w, h].join(' ') + '" width="' + Math.round((720 * w) / h) + '" height="720">' + icon.body + '</svg>';
      drawn.set(it.id, { url: URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })) });
    });
  }));
}

export const drawingOf = (it) => drawn.get(it.id);

/** Fetch the drawings of these stickers. Rejects only if none of them could be had. */
export async function draw(items, signal) {
  const todo = items.filter((it) => !drawn.has(it.id));
  if (!todo.length) return;
  const by = {};
  todo.forEach((it) => { const set = it.set === FLUENT ? SHADED : it.set; (by[set] = by[set] || []).push(it); });
  const done = await Promise.allSettled(Object.keys(by).map((set) => drawSet(set, by[set], signal)));
  const plain = (by[SHADED] || []).filter((it) => !drawn.has(it.id));
  if (plain.length) await drawSet(FLUENT, plain, signal).catch(() => {});
  if (!todo.some((it) => drawn.get(it.id))) { const no = done.find((d) => d.status === 'rejected'); if (no) throw no.reason; }
}

/**
 * Look for stickers: { text } typed, or { subject } picked. Resolves to
 * { own, items, near }: the app's, the library's, and whether these are things
 * like what was asked for rather than the thing itself. Throws if the library
 * cannot be reached; what the app has of its own is on `err.own`.
 */
export async function findStickers({ text = '', subject, look = 'all' }, signal) {
  const sets = LOOKS.find((l) => l.id === look).sets;
  const typed = wordsOf(text);
  const want = typed.map(singular);
  const like = subject ? SUBJECTS.find((s) => s.id === subject).words : (MEANS[typed.join(' ')] || MEANS[want.join(' ')] || (typed.length > 1 ? typed.flatMap((w) => MEANS[w] || []) : []));
  const searches = (subject ? [] : [want]).concat(like.map((w) => wordsOf(w).map(singular)));
  const lead = !subject && /^bows?$/.test(want.join(' ')); // the kind that is tied, before the kind that shoots
  const mine = own(searches, subject ? 5 : Infinity);
  const seen = new Set();
  const take = (icons, words, base) => icons.map((icon) => {
    const name = icon.slice(icon.indexOf(':') + 1);
    if (seen.has(icon) || VARIANT.test(name) || (PLUMBING.test(name) && !OK_SIGN.test(name) && !words.some((w) => name.split('-').includes(w) && PLUMBING.test(w)))) return null;
    const f = fit(name, words);
    if (f === null) return null;
    seen.add(icon);
    return { icon, score: base + f, rank: sets.indexOf(icon.split(':')[0]) };
  }).filter(Boolean);
  try {
    const all = await Promise.all(searches.map((s) => ask(s.join(' '), sets, signal)));
    let hits = all.flatMap((icons, i) => take(icons, searches[i], subject ? 0 : (lead && i ? i - 1 : i * 5 + (lead ? 9 : 0))));
    let near = !subject && !!like.length && !mine.length && !hits.some((h) => h.score < 5);
    // nothing is all of it: then whatever is some of it
    if (!hits.length && want.length > 1) {
      const each = await Promise.all(want.map((w) => ask(w, sets, signal)));
      hits = each.flatMap((icons, i) => take(icons, [want[i]], i * 5));
      near = hits.length > 0;
    }
    const sure = hits.filter((h) => h.score < WEAK);
    if (sure.length > 5) hits = sure;
    // best first — and of the equally good, one from every set before a second from any
    const turn = {};
    hits.forEach((h) => { const k = h.score + '|' + h.icon.split(':')[0]; turn[k] = (turn[k] || 0) + 1; h.turn = turn[k]; });
    hits.sort((a, b) => a.score - b.score || a.turn - b.turn || a.rank - b.rank);
    return { own: mine, items: hits.map((h) => sticker(h.icon)), near };
  } catch (err) { err.own = mine; throw err; }
}

/** One of the library's drawings as a picture of its own, trimmed to its edges. */
export async function fetchSticker(it) {
  if (!drawn.get(it.id)) await draw([it]);
  const { url } = drawn.get(it.id);
  const img = new Image();
  await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
  const c = document.createElement('canvas');
  c.height = 720;
  c.width = img.naturalWidth || 720;
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const out = await trimmed(c);
  if (!out) throw new Error('empty');
  return out;
}
