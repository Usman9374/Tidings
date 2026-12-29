// Tidings — pen pals. Nobody adds one: two people are pen pals once a letter
// has reached each of them from the other. It is worked out from the letters
// themselves, so there is nothing to keep in step and nothing to collect.

import { db } from './db.js';
import { isBlocked, userOf } from './accounts.js';
import { publicPosts } from './posts.js';
import { writingProblem } from './mail.js';
import { paperOf } from '../letter/styles.js';

const pairs = (id) => {
  const by = new Map();
  db.all('letters').forEach((l) => {
    if (l.fromId !== id && l.toId !== id) return;
    const other = l.fromId === id ? l.toId : l.fromId;
    const p = by.get(other) || { sent: 0, got: 0, any: 0, since: 0, last: 0 };
    p.any += 1;
    if (l.deliveredAt) {
      if (l.fromId === id) p.sent += 1; else p.got += 1;
      if (p.sent && p.got && !p.since) p.since = l.deliveredAt;
      p.last = Math.max(p.last, l.deliveredAt);
    }
    by.set(other, p);
  });
  return by;
};

/** Whether a letter has reached each of these two from the other. */
export function arePenPals(a, b) {
  if (!a || !b || a === b) return false;
  let there = false; let back = false;
  db.all('letters').forEach((l) => {
    if (!l.deliveredAt) return;
    if (l.fromId === a && l.toId === b) there = true;
    if (l.fromId === b && l.toId === a) back = true;
  });
  return there && back && !isBlocked(a, b) && ![a, b].some((id) => { const u = userOf(id); return !u || u.official; });
}

/** Somebody's pen pals, whoever wrote most recently first. For their own eyes: who writes to whom is private. */
export function penPalsOf(id) {
  if (!id) return [];
  return Array.from(pairs(id)).filter(([, p]) => p.sent && p.got)
    .map(([other, p]) => ({ user: userOf(other), letters: p.sent + p.got, last: p.last }))
    .filter((x) => x.user && !x.user.official && !isBlocked(id, x.user.id))
    .sort((a, b) => b.last - a.last);
}

// What somebody writes about, and on.
function tastes(posts, extra = []) {
  const t = new Map();
  const add = (key, n) => t.set(key, (t.get(key) || 0) + n);
  posts.forEach((p) => {
    p.tags.forEach((tag) => add('tag:' + tag, 3));
    add('paper:' + p.letter.medium + ':' + p.letter.paperId, 2);
    add('kind:' + p.letter.medium, 1);
  });
  extra.forEach((p) => p.tags.forEach((tag) => add('tag:' + tag, 1)));
  return t;
}
const KIND = { page: 'letters', postcard: 'postcards', diary: 'diary pages' };
function say(key, shared) {
  const [what, a, b] = key.split(':');
  if (what === 'tag') return (shared ? 'You both like #' : 'Writes about #') + a;
  if (what === 'paper') return (shared ? 'You both write on ' : 'Often writes on ') + paperOf(a, b).label.toLowerCase();
  return (shared ? 'You both make ' : 'Makes ') + KIND[a];
}

/**
 * People worth writing to: what they write about that this person does too.
 * Leaves out anybody already written to, and anybody not taking new letters.
 */
export function suggestPenPals(viewer, limit = 8) {
  const all = publicPosts(viewer);
  const mine = viewer ? all.filter((p) => p.authorId === viewer) : [];
  const liked = viewer ? new Set(db.where('likes', (l) => l.userId === viewer).map((l) => l.postId).concat(db.where('saves', (s) => s.userId === viewer && s.type === 'post').map((s) => s.targetId))) : new Set();
  const me = tastes(mine, all.filter((p) => liked.has(p.id) && p.authorId !== viewer));
  const known = viewer ? pairs(viewer) : new Map();
  const by = new Map();
  all.forEach((p) => { if (!by.has(p.authorId)) by.set(p.authorId, []); by.get(p.authorId).push(p); });
  return db.all('users')
    .filter((u) => u.id !== viewer && !u.official && !known.has(u.id) && !isBlocked(viewer, u.id) && !(viewer && writingProblem(viewer, u.id)))
    .map((user) => {
      const posts = (by.get(user.id) || []).sort((a, b) => b.createdAt - a.createdAt);
      const them = Array.from(tastes(posts)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
      const shared = them.filter(([k]) => me.has(k)).map(([k, n]) => [k, Math.min(3, n) * Math.min(3, me.get(k))]).sort((a, b) => b[1] - a[1]);
      const reason = shared.length ? say(shared[0][0], true) : (them.length ? say(them[0][0], false) : 'New to Tidings');
      return { user, posts: posts.slice(0, 3), reason, shared: shared.map(([k]) => k), score: shared.reduce((n, [, s]) => n + s, 0) + (posts.length ? 0.5 : 0) + (posts[0] ? posts[0].createdAt / 1e14 : 0) };
    })
    .sort((a, b) => b.score - a.score || (a.user.id < b.user.id ? -1 : 1))
    .slice(0, limit);
}
