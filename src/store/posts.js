// Tidings — letters made public: posting, the feeds, likes and comments.

import { db, newId, Refusal } from './db.js';
import { need, isBlocked, followingIds, userOf } from './accounts.js';
import { currentId } from './session.js';
import { notify } from './activity.js';
import { copyLetter, letterText } from '../letter/format.js';

export const VISIBILITY = {
  public: { name: 'Public', line: 'Anyone on Tidings can find it and read it.' },
  unlisted: { name: 'Unlisted', line: 'Only people with the link can read it. It stays out of the feed and search.' },
};
export const CAPTION_MAX = 280;
export const COMMENT_MAX = 500;

/** The #tags in a caption. */
export const tagsIn = (text) => Array.from(new Set((String(text || '').toLowerCase().match(/#[\p{L}\p{N}_]{2,30}/gu) || []).map((t) => t.slice(1))));

export async function publish({ letter, caption = '', visibility = 'public', kind }) {
  const authorId = need();
  const own = copyLetter(letter);
  if (!own || !letterText(own)) throw new Refusal('There is nothing written on it yet.');
  if (!VISIBILITY[visibility]) throw new Refusal('Choose who can see it.');
  return db.put('posts', {
    id: newId('p'), authorId, kind: kind || own.medium, letter: own, caption: caption.trim().slice(0, CAPTION_MAX),
    tags: tagsIn(caption), visibility, createdAt: Date.now(), editedAt: null,
  });
}

/** May this person read it? An unlisted post opens for whoever has its address. */
export function canSee(post, viewer) {
  if (!post || !userOf(post.authorId)) return false;
  return !isBlocked(viewer, post.authorId);
}
export function postOf(id, viewer = currentId()) { const p = db.get('posts', id); return canSee(p, viewer) ? p : null; }

function own(id) {
  const p = db.get('posts', id);
  if (!p) throw new Refusal('That post isn’t here any more.');
  if (p.authorId !== need()) throw new Refusal('Only its writer can change it.');
  return p;
}

export async function editPost(id, { caption, visibility }) {
  own(id);
  const next = { editedAt: Date.now() };
  if (caption !== undefined) { next.caption = caption.trim().slice(0, CAPTION_MAX); next.tags = tagsIn(caption); }
  if (visibility !== undefined) { if (!VISIBILITY[visibility]) throw new Refusal('Choose who can see it.'); next.visibility = visibility; }
  return db.patch('posts', id, next);
}

export async function deletePost(id) {
  own(id);
  db.batch(() => {
    db.remove('posts', id);
    db.removeWhere('likes', (l) => l.postId === id);
    db.removeWhere('comments', (c) => c.postId === id);
    db.removeWhere('saves', (s) => s.type === 'post' && s.targetId === id);
    db.removeWhere('uses', (u) => u.type === 'post' && u.targetId === id);
    db.removeWhere('notifications', (n) => n.targetType === 'post' && n.targetId === id);
  });
}

// — likes —

export const likesOf = (postId) => db.where('likes', (l) => l.postId === postId);
export const hasLiked = (postId, userId) => !!userId && !!db.get('likes', postId + '_' + userId);

export function addLike(postId, userId) {
  const p = db.get('posts', postId);
  if (!canSee(p, userId) || hasLiked(postId, userId)) return;
  db.batch(() => {
    db.put('likes', { id: postId + '_' + userId, postId, userId, at: Date.now() });
    notify({ to: p.authorId, from: userId, type: 'like', targetType: 'post', targetId: postId });
  });
}

export async function toggleLike(postId) {
  const me = need();
  if (!hasLiked(postId, me)) { addLike(postId, me); return true; }
  db.batch(() => {
    db.remove('likes', postId + '_' + me);
    db.removeWhere('notifications', (n) => n.type === 'like' && n.targetId === postId && n.actorId === me);
  });
  return false;
}

// — comments —

export const commentsOf = (postId, viewer = currentId()) => db.where('comments', (c) => c.postId === postId && !!userOf(c.authorId) && !isBlocked(viewer, c.authorId)).sort((a, b) => a.at - b.at);

export function addComment(postId, authorId, text) {
  const p = db.get('posts', postId);
  const t = String(text || '').trim().slice(0, COMMENT_MAX);
  if (!t) throw new Refusal('Write something first.');
  if (!canSee(p, authorId)) throw new Refusal('That post isn’t here any more.');
  return db.batch(() => {
    notify({ to: p.authorId, from: authorId, type: 'comment', targetType: 'post', targetId: postId, text: t.slice(0, 120) });
    return db.put('comments', { id: newId('c'), postId, authorId, text: t, at: Date.now() });
  });
}
export async function comment(postId, text) { return addComment(postId, need(), text); }

export async function deleteComment(id) {
  const me = need();
  const c = db.get('comments', id);
  if (!c) return;
  const p = db.get('posts', c.postId);
  // the writer of the comment, or the writer of the letter it is under
  if (c.authorId !== me && (!p || p.authorId !== me)) throw new Refusal('You can’t remove that one.');
  db.remove('comments', id);
}

// — feeds —

const listed = (viewer) => db.where('posts', (p) => p.visibility === 'public' && canSee(p, viewer));
export const byNewest = (a, b) => b.createdAt - a.createdAt;

function tallies() {
  const n = new Map();
  const add = (id, k) => n.set(id, (n.get(id) || 0) + k);
  // what the demo people did is scenery, not interest
  const real = (id) => !(userOf(id) || { demo: true }).demo;
  db.all('likes').forEach((l) => { if (real(l.userId)) add(l.postId, 1); });
  db.all('comments').forEach((c) => { if (real(c.authorId)) add(c.postId, 2); });
  db.all('saves').forEach((s) => { if (s.type === 'post' && s.place === 'all' && real(s.userId)) add(s.targetId, 2); });
  return n;
}

export const followingFeed = (viewer) => { const f = followingIds(viewer); return listed(viewer).filter((p) => f.has(p.authorId) || p.authorId === viewer).sort(byNewest); };

/**
 * For you: what the people you follow wrote, and what the rest of Tidings has
 * liked, newer things first — and never two in a row from the same hand where
 * that can be helped.
 */
export function homeFeed(viewer, now = Date.now()) {
  const f = viewer ? followingIds(viewer) : new Set();
  const n = tallies();
  const scored = listed(viewer).map((p) => {
    const hours = Math.max(0, now - p.createdAt) / 3600000;
    const mine = p.authorId === viewer && hours < 1 ? 1000 : 0; // what you have just posted is there when you look
    return { p, score: mine + (Math.log2(2 + (n.get(p.id) || 0)) + (f.has(p.authorId) ? 3 : 0)) / ((hours + 8) ** 0.55) };
  }).sort((a, b) => b.score - a.score || byNewest(a.p, b.p)).map((x) => x.p);
  const out = [];
  while (scored.length) {
    const prev = out.length ? out[out.length - 1].authorId : null;
    const i = scored.findIndex((p) => p.authorId !== prev);
    out.push(scored.splice(i < 0 ? 0 : i, 1)[0]);
  }
  return out;
}

export function trendingPosts(viewer, now = Date.now()) {
  const n = tallies();
  const heat = (p) => (1 + (n.get(p.id) || 0)) / (((now - p.createdAt) / 86400000 + 2) ** 0.8);
  return listed(viewer).filter((p) => p.kind !== 'note').sort((a, b) => heat(b) - heat(a));
}

export function trendingTags(viewer, limit = 8) {
  const n = tallies();
  const t = new Map();
  listed(viewer).forEach((p) => p.tags.forEach((tag) => { const x = t.get(tag) || { tag, posts: 0, heat: 0 }; x.posts += 1; x.heat += 3 + (n.get(p.id) || 0); t.set(tag, x); }));
  return Array.from(t.values()).sort((a, b) => b.heat - a.heat).slice(0, limit);
}

/** Somebody's posts, as this viewer may see them: their unlisted ones are theirs alone to list. */
export function postsBy(userId, viewer) {
  return db.where('posts', (p) => p.authorId === userId && canSee(p, viewer) && (p.visibility === 'public' || p.authorId === viewer)).sort(byNewest);
}

export const publicPosts = listed;
