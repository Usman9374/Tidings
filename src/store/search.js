// Tidings — search across people, letters, postcards, templates and tags.

import { arePenPals } from './penpals.js';
import { db } from './db.js';
import { isBlocked} from './accounts.js';
import { publicPosts, trendingTags } from './posts.js';
import { templatesFor, categoryName } from './templates.js';
import { letterText } from '../letter/format.js';
import { paperOf } from '../letter/styles.js';

/** Case and accents never matter: "ines" finds Inês. */
export const plain = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// How well one field answers one word: all of it, the start of it, the start of
// a word in it, or — in names and titles, never in running text, where "ink"
// would find every "think" — somewhere inside.
function hit(field, q, inside) {
  const f = plain(field);
  if (!f || !q) return 0;
  if (f === q) return 10;
  if (f.startsWith(q)) return 7;
  if (new RegExp('(^|[^\\p{L}\\p{N}])' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'u').test(f)) return 5;
  return inside && q.length > 2 && f.includes(q) ? 2 : 0;
}

// Every word has to be found somewhere; the best field for each counts.
function score(words, fields) {
  let total = 0;
  for (const w of words) {
    let best = 0;
    for (const [field, weight] of fields) best = Math.max(best, hit(field, w, weight > 1) * weight);
    if (!best) return 0;
    total += best;
  }
  return total;
}

const rank = (list, fn) => list.map((x) => [x, fn(x)]).filter((r) => r[1] > 0).sort((a, b) => b[1] - a[1]).map((r) => r[0]);

export function search(raw, viewer) {
  const text = plain(raw).trim();
  const tagOnly = text.startsWith('#');
  const words = text.replace(/[@#]/g, '').split(/\s+/).filter(Boolean).slice(0, 6);
  if (!words.length) return { people: [], letters: [], postcards: [], templates: [], tags: [], total: 0 };

  const people = tagOnly ? [] : rank(
    db.where('users', (u) => !isBlocked(viewer, u.id)),
    (u) => { const s = score(words, [[u.username, 3], [u.name, 3], [u.location, 1], [u.bio, 1]]); return s && s + (arePenPals(viewer, u.id) ? 6 : 0); },
  );
  const names = new Map(db.all('users').map((u) => [u.id, u]));
  const posts = rank(publicPosts(viewer), (p) => {
    const by = names.get(p.authorId);
    if (tagOnly) return p.tags.some((t) => plain(t).startsWith(words[0])) ? 1 + p.createdAt / 1e14 : 0;
    return score(words, [[p.tags.join(' '), 3], [p.caption, 2], [by.name, 2], [by.username, 2], [paperOf(p.letter.medium, p.letter.paperId).label, 1.5], [letterText(p.letter), 1]]);
  });
  const templates = tagOnly ? [] : rank(templatesFor(viewer), (t) => {
    const by = names.get(t.authorId);
    return score(words, [[t.title, 3], [categoryName(t.category), 2.5], [t.about, 1.5], [by.name, 1.5], [by.username, 1.5], [paperOf(t.letter.medium, t.letter.paperId).label, 1.5]]);
  });
  const tags = trendingTags(viewer, 200).filter((t) => plain(t.tag).startsWith(words[0]) || (words[0].length > 2 && plain(t.tag).includes(words[0])));
  const postcards = posts.filter((p) => p.letter.medium === 'postcard');
  const letters = posts.filter((p) => p.letter.medium !== 'postcard');
  return { people, letters, postcards, templates, tags, total: people.length + posts.length + templates.length + tags.length };
}

// — what was searched for before, on this device —

const KEY = 'tidings.searches';
const keyFor = (viewer) => KEY + (viewer ? ':' + viewer : '');
export function recentSearches(viewer) {
  try { const l = JSON.parse(globalThis.localStorage.getItem(keyFor(viewer)) || '[]'); return Array.isArray(l) ? l.filter((x) => typeof x === 'string').slice(0, 8) : []; } catch (err) { return []; }
}
export function rememberSearch(viewer, q) {
  const t = String(q || '').trim().slice(0, 60);
  if (t.length < 2) return;
  const next = [t].concat(recentSearches(viewer).filter((x) => x.toLowerCase() !== t.toLowerCase())).slice(0, 8);
  try { globalThis.localStorage.setItem(keyFor(viewer), JSON.stringify(next)); } catch (err) { /* refused */ }
}
export function forgetSearch(viewer, q) {
  const next = q ? recentSearches(viewer).filter((x) => x !== q) : [];
  try { globalThis.localStorage.setItem(keyFor(viewer), JSON.stringify(next)); } catch (err) { /* refused */ }
}
