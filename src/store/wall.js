// Tidings — what is on the wall.
//
// Two things happen here. Once a day everything is put in order (rankWall), and
// every time somebody opens the site a wall of their own is drawn from it
// (visitWall): other letters, by other people, in other places.
//
// The day turns over at 00:00 UTC, the same moment everywhere. The order is
// worked out once from what had happened by then, and written down, so the wall
// holds still until the next one. There is no chance in it: the same records and
// the same day always give the same wall.
//
// It ranks what this browser knows about. Until the records live on a server
// that is this device's own activity and nobody else's, and nothing on screen
// should say otherwise. What the demo people did is not counted as interest.

import { db } from './db.js';
import { currentId } from './session.js';
import { postOf, publicPosts } from './posts.js';
import { templateOf, templatesFor } from './templates.js';

const DAY = 86400000;
export const WALL_SIZE = 40;
const WEIGHT = { use: 6, save: 3, comment: 2, like: 1 };
const HALF_LIFE = 14; // days for a mark of interest to count half as much
const PER_MAKER = 3;
const REMEMBERED = 7; // days a design is held back for having been up
const NEW_ENOUGH = 7;

export const dayOf = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);
export const startOf = (day) => Date.parse(day + 'T00:00:00Z');
export const nextWallAt = (now = Date.now()) => startOf(dayOf(now)) + DAY;

/** A number from 0 to 1 that is always the same for the same words. */
export const chance = (text) => { let h = 2166136261; for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

/** Two things made the same way are one design, whatever is written on them. */
export const designKey = (l) => [l.medium, l.paperId, l.fontId, l.stickers.map((s) => s.src || s.kind).sort().join('.'), l.polaroids.map((o) => o.shape + o.src).sort().join('.')].join('|');

/** The day's order, from nothing but what it is given. */
export function rankWall(day, { posts, templates, users, uses, saves, comments, likes, walls }, size = WALL_SIZE) {
  const start = startOf(day);
  const person = new Map(users.map((u) => [u.id, u]));
  const makers = new Map();
  const interest = new Map();
  const things = [];
  const add = (type, row) => {
    if (row.createdAt >= start || !person.has(row.authorId)) return;
    const key = type + ':' + row.id;
    makers.set(key, row.authorId);
    things.push({ key, type, id: row.id, by: row.authorId, design: designKey(row.letter), age: (start - row.createdAt) / DAY });
  };
  posts.forEach((p) => { if (p.visibility === 'public' && p.kind !== 'note') add('post', p); });
  templates.forEach((t) => add('template', t));

  const count = (key, who, at, kind) => {
    if (at >= start || !makers.has(key) || makers.get(key) === who) return; // your own does not count
    if (who && (!person.has(who) || person.get(who).demo)) return;
    interest.set(key, (interest.get(key) || 0) + WEIGHT[kind] * 0.5 ** ((start - at) / DAY / HALF_LIFE));
  };
  uses.forEach((u) => count(u.type + ':' + u.targetId, u.userId, u.at, 'use'));
  saves.forEach((s) => { if (s.place === 'all') count(s.type + ':' + s.targetId, s.userId, s.at, 'save'); });
  comments.forEach((c) => count('post:' + c.postId, c.authorId, c.at, 'comment'));
  likes.forEach((l) => count('post:' + l.postId, l.userId, l.at, 'like'));

  const rest = new Map(); // how lately it was up, and how often
  walls.forEach((w) => {
    const ago = Math.round((start - startOf(w.day)) / DAY);
    if (ago < 1 || ago > REMEMBERED) return;
    // the higher it hung, the more it steps back for somebody else today
    w.items.forEach((it, i) => rest.set(it.type + ':' + it.id, (rest.get(it.type + ':' + it.id) || 0) + (0.3 + 1.7 * (1 - i / size) ** 3) / ago));
  });

  things.forEach((x) => {
    x.rest = rest.get(x.key) || 0;
    x.score = Math.log2(1 + (interest.get(x.key) || 0)) + 1.2 / (1 + x.age / NEW_ENOUGH) + 0.8 * chance(day + x.key) - 0.9 * x.rest - (x.type === 'template' ? 1.5 : 0);
  });
  const order = (a, b) => b.score - a.score || chance(day + b.key) - chance(day + a.key) || (a.key < b.key ? -1 : 1);
  things.sort(order);

  const up = [];
  const designs = new Set();
  const perMaker = new Map();
  const put = (x, limit) => {
    if (up.length >= size || up.includes(x) || designs.has(x.design) || (perMaker.get(x.by) || 0) >= limit) return false;
    up.push(x); designs.add(x.design); perMaker.set(x.by, (perMaker.get(x.by) || 0) + 1);
    return true;
  };
  const letters = things.filter((x) => x.type === 'post');
  // four in five places go by the score; the fifth to something new or seldom up
  const chances = letters.filter((x) => x.age <= NEW_ENOUGH || !x.rest).sort((a, b) => a.rest - b.rest || chance('new' + day + b.key) - chance('new' + day + a.key) || order(a, b));
  let c = 0;
  letters.forEach((x) => {
    if (put(x, PER_MAKER) && up.length % 5 === 4) while (c < chances.length && !put(chances[c++], PER_MAKER));
  });
  // not enough to go round: templates, then a little more from the same hands
  things.filter((x) => x.type === 'template').forEach((x) => put(x, PER_MAKER * 2));
  things.forEach((x) => put(x, Infinity));
  return up.map(({ type, id }) => ({ type, id }));
}

const records = () => ({
  posts: db.all('posts'), templates: db.all('templates'), users: db.all('users'), uses: db.all('uses'),
  saves: db.all('saves'), comments: db.all('comments'), likes: db.all('likes'), walls: db.all('walls'),
});

/** Put the day's wall up, if it isn't already. Run by the clock, never while drawing. */
export function hangWall(now = Date.now()) {
  const day = dayOf(now);
  if (db.get('walls', day)) return false;
  const items = rankWall(day, records());
  if (!items.length) return false;
  db.batch(() => {
    db.put('walls', { id: day, day, items, at: now });
    const old = startOf(day) - 30 * DAY;
    db.removeWhere('walls', (w) => startOf(w.day) < old);
  });
  return true;
}

/** The wall as this person sees it. Anything taken down or blocked since simply isn't there. */
export function wallFor(viewer = currentId(), now = Date.now()) {
  const day = dayOf(now);
  const row = db.get('walls', day);
  return (row ? row.items : rankWall(day, records())).map(({ type, id }) => {
    const item = type === 'post' ? postOf(id, viewer) : templateOf(id, viewer);
    return item && (type !== 'post' || item.visibility === 'public') ? { type, item } : null;
  }).filter(Boolean);
}

// — a wall for this visit —

export const VISIT_SIZE = 26;
const PER_VISIT = 2; // letters by one person on one wall, so the names go round too

/** What the wall can be narrowed down to. */
export const KINDS = [['all', 'All'], ['letters', 'Letters'], ['postcards', 'Postcards'], ['diary', 'Diary pages']];
const MEDIUM = { letters: 'page', postcards: 'postcard', diary: 'diary' };
export const kindOf = (name) => (MEDIUM[name] ? name : 'all');
export const ofKind = (kind, posts) => (MEDIUM[kind] ? posts.filter((p) => p.letter.medium === MEDIUM[kind]) : posts);

/** Anything in an order of its own for this seed. */
export const shuffled = (list, seed, keyOf = (x) => x) => list.map((x) => [chance(seed + '/' + keyOf(x)), x]).sort((a, b) => a[0] - b[0]).map((r) => r[1]);

/**
 * Which letters are up for a visit, and in what order. Everything public is in
 * the draw. What the day ranks highly has the better chance of it, nobody takes
 * more than their share, and no design is up twice.
 */
export function drawWall(seed, things, favoured = new Set(), size = VISIT_SIZE) {
  const order = things
    .map((x) => [chance(seed + '/' + x.key) ** (favoured.has(x.key) ? 0.6 : 1) * (x.type === 'template' ? 0.5 : 1), x])
    .sort((a, b) => b[0] - a[0] || (a[1].key < b[1].key ? -1 : 1)).map((r) => r[1]);
  const up = [];
  const designs = new Set();
  const by = new Map();
  for (const most of [PER_VISIT, PER_VISIT * 2, Infinity]) {
    order.forEach((x) => {
      if (up.length >= size || up.includes(x) || (most < Infinity && designs.has(x.design)) || (by.get(x.by) || 0) >= most) return;
      up.push(x); designs.add(x.design); by.set(x.by, (by.get(x.by) || 0) + 1);
    });
  }
  return shuffled(up, seed + '/hung', (x) => x.key).map(({ type, id }) => ({ type, id }));
}

const drawn = new Map();
const seen = (viewer) => ({ type, id }) => {
  const item = type === 'post' ? postOf(id, viewer) : templateOf(id, viewer);
  return item && (type !== 'post' || item.visibility === 'public') ? { type, item } : null;
};

/**
 * This visit's wall. It is drawn once and then holds still: a like or a new
 * letter somewhere doesn't move what you are looking at. Only what you put up
 * yourself while you are here is added, at the front.
 */
export function visitWall(seed, viewer = currentId(), now = Date.now()) {
  const key = seed + '/' + (viewer || '');
  if (!drawn.has(key)) {
    const thing = (type) => (x) => ({ key: type + ':' + x.id, type, id: x.id, by: x.authorId, design: designKey(x.letter) });
    const all = publicPosts(viewer).filter((p) => p.kind !== 'note').map(thing('post')).concat(templatesFor(viewer).map(thing('template')));
    if (!all.length) return [];
    const row = db.get('walls', dayOf(now));
    drawn.set(key, { at: now, items: drawWall(seed, all, new Set((row ? row.items : []).map((x) => x.type + ':' + x.id))) });
  }
  const { at, items } = drawn.get(key);
  const mine = viewer ? publicPosts(viewer).filter((p) => p.authorId === viewer && p.kind !== 'note' && p.createdAt >= at && !items.some((x) => x.id === p.id)) : [];
  return mine.map(({ id }) => ({ type: 'post', id })).concat(items).map(seen(viewer)).filter(Boolean);
}

/** Every public letter of one kind, in this visit's order. */
export const wallOf = (kind, seed, viewer = currentId()) => shuffled(ofKind(kind, publicPosts(viewer).filter((p) => p.kind !== 'note')), seed, (p) => p.id).map((item) => ({ type: 'post', item }));
