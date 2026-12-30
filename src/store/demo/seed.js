// Fills an empty Tidings with the demo's people and everything between them.
// Rows are written straight in, because they already happened: nobody should be
// notified today about something from last week.

import { db } from '../db.js';
import { DEFAULT_SETTINGS } from '../accounts.js';
import { conversationId } from '../mail.js';
import { tagsIn } from '../posts.js';
import { readLetter } from '../../letter/format.js';
import { PEOPLE, HOUSE, FOLLOWS } from './people.js';
import { POSTS, COMMENTS } from './posts.js';
import { TEMPLATES } from './templates.js';
import { THREADS } from './mail.js';

const HOUR = 3600000;
const DAY = 24 * HOUR;
const uid = (key) => 'u_' + key;
export const personOf = (key) => (key === 'tidings' ? HOUSE : PEOPLE.find((p) => p.id === uid(key)));

/** A letter from its short form in the demo files. */
export function build(l) {
  let id = 0;
  const pin = (o) => { id += 1; return Object.assign({ id, z: id, scale: 1, rot: 0 }, o); };
  return readLetter({
    medium: l.medium, paperId: l.paperId, fontId: l.fontId,
    sheets: [{ front: l.front, back: l.back || '', addresses: { front: l.address || ['', '', ''] } }],
    stickers: (l.stickers || []).map(pin), polaroids: (l.polaroids || []).map(pin),
    envId: l.env, seal: l.seal, envAddress: l.envAddress, country: l.country, stampIdx: l.stampIdx,
    postmark: { seed: 1 + (l.front.length * 7) % 900, rot: -14 + (l.front.length % 9) },
  });
}

/** A private letter in one of the demo people's own hand, paper and wax. */
export function inTheHandOf(key, front, { back = '', to = null } = {}) {
  const { look } = personOf(key);
  return build({
    medium: 'page', paperId: look.paper, fontId: look.hand, env: look.env, seal: look.seal, front, back,
    envAddress: to ? [to.name, '@' + to.username, ''] : undefined, country: front.length % 2 ? 'MALTA' : 'JAPAN',
  });
}

/** A line or two, as a letter. */
export const shortLetter = (to, line, from) => `Dear ${to},\n\n${line}\n\n${from}`;

// The same "chance" every time, so the demo is the same demo for everybody.
const chance = (text) => { let h = 7; for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) % 100003; return h / 100003; };

function plantPost(p, now, notice) {
  const at = now - p.ago * HOUR;
  const letter = build(p.l);
  db.put('posts', { id: 'p_' + p.id, authorId: uid(p.by), kind: p.kind || letter.medium, letter, caption: p.caption, tags: tagsIn(p.caption), visibility: 'public', createdAt: at, editedAt: null });
  const warmth = 0.3 + chance(p.id) * 0.6;
  PEOPLE.forEach((u) => {
    if (u.id === uid(p.by) || chance(p.id + u.id) > warmth) return;
    const liked = at + chance(u.id + p.id) * Math.min(p.ago * 0.95, 30) * HOUR;
    db.put('likes', { id: 'p_' + p.id + '_' + u.id, postId: 'p_' + p.id, userId: u.id, at: liked });
    notice({ userId: uid(p.by), actorId: u.id, type: 'like', targetType: 'post', targetId: 'p_' + p.id, groupKey: 'like:p_' + p.id, at: liked });
  });
}

function plantComment([post, by, mins, text], i, now, notice) {
  const row = db.get('posts', 'p_' + post);
  const at = Math.min(now - 60000, row.createdAt + mins * 60000);
  db.put('comments', { id: 'c_' + i, postId: row.id, authorId: uid(by), text, at });
  notice({ userId: row.authorId, actorId: uid(by), type: 'comment', targetType: 'post', targetId: row.id, groupKey: 'comment:' + row.id, text, at });
}

export function seedWorld(now = Date.now()) {
  const notice = (row) => {
    if (row.userId === row.actorId) return;
    db.put('notifications', Object.assign({ id: 'n_' + [row.type, row.actorId, row.targetId, row.at].join('_'), text: '', readAt: now - row.at > DAY ? row.at + HOUR : null }, row));
  };

  db.batch(() => {
    PEOPLE.concat(HOUSE).forEach(({ look, joinedDaysAgo, ...u }) => {
      db.put('users', Object.assign({ demo: true, joinedAt: now - joinedDaysAgo * DAY }, u));
      db.put('settings', Object.assign({}, DEFAULT_SETTINGS, { id: u.id, whoCanWrite: 'everyone' }));
    });

    FOLLOWS.forEach(([from, list]) => list.split(' ').forEach((to, i) => {
      const at = now - (2 + chance(from + to) * 90) * DAY;
      db.put('follows', { id: uid(from) + '_' + uid(to), from: uid(from), to: uid(to), at });
      if (i < 2) notice({ userId: uid(to), actorId: uid(from), type: 'follow', targetType: 'user', targetId: uid(from), groupKey: 'follow', at: i === 0 ? now - (3 + chance(to + from) * 60) * HOUR : at });
    }));

    POSTS.forEach((p) => plantPost(p, now, notice));
    COMMENTS.forEach((c, i) => plantComment(c, i, now, notice));

    TEMPLATES.forEach((t) => {
      db.put('templates', { id: 't_' + t.id, authorId: uid(t.by), title: t.title, about: t.about, category: t.category, letter: build(t.l), uses: t.uses, createdAt: now - t.days * DAY });
      const fan = PEOPLE[Math.floor(chance(t.id) * PEOPLE.length)];
      notice({ userId: uid(t.by), actorId: fan.id, type: 'template', targetType: 'template', targetId: 't_' + t.id, groupKey: 'template:t_' + t.id, at: now - (4 + chance(t.title) * 80) * HOUR });
    });

    THREADS.forEach(({ between, lines }) => {
      const [a, b] = between.map(uid);
      const conv = conversationId(a, b);
      const read = {};
      lines.forEach(([by, ago, what], i) => {
        const from = uid(by);
        const to = from === a ? b : a;
        const at = now - ago * HOUR;
        // writing back means having read what came before
        read[from] = at;
        const name = (id) => db.get('users', id).name.split(' ')[0];
        if (typeof what === 'string') what = { letter: shortLetter(name(to), what, name(from)), opened: ago * 0.97 };
        const id = 'l_' + between.join('') + i;
        const openedAt = what.opened ? now - what.opened * HOUR : null;
        db.put('letters', {
          id, conversationId: conv, fromId: from, toId: to, letter: inTheHandOf(by, what.letter, { back: what.back, to: db.get('users', to) }),
          replyTo: null, sentAt: at, arriveAt: at, deliveredAt: at, openedAt, kept: false,
        });
        db.put('messages', { id: 'm_' + conv + i, conversationId: conv, fromId: from, kind: 'letter', letterId: id, text: '', at });
        if (openedAt) read[to] = Math.max(read[to] || 0, openedAt);
        notice({ userId: to, actorId: from, type: 'letter', targetType: 'letter', targetId: id, groupKey: 'letter:' + id, at, readAt: openedAt });
      });
      db.put('conversations', { id: conv, memberIds: [a, b].sort(), read, accepted: [a, b], at: now - lines[0][1] * HOUR });
    });
  });
}

/**
 * A device that was given the demo before more of it was written: add the new
 * letters, and put the backs on the old ones. Only the demo's own letters, and
 * only those still exactly as they were first put up.
 */
export function topUpDemo(now = Date.now()) {
  const quiet = () => {};
  const had = new Set(db.all('posts').map((p) => p.id));
  const known = (key) => !!db.get('users', uid(key));
  db.batch(() => {
    POSTS.forEach((p) => {
      const row = db.get('posts', 'p_' + p.id);
      if (!row) { if (p.fresh && known(p.by)) plantPost(p, now, quiet); return; }
      const [sheet] = row.letter.sheets;
      if (!p.l.back || row.editedAt || row.letter.sheets.length > 1 || sheet.back || sheet.front !== p.l.front) return;
      db.put('posts', { ...row, letter: build(p.l) });
    });
    COMMENTS.forEach((c, i) => { if (!had.has('p_' + c[0]) && db.get('posts', 'p_' + c[0]) && known(c[1])) plantComment(c, i, now, quiet); });
  });
}

// Which writing of the demo this device has.
const MARK = 'tidings.demo';
const NOW = '2';
/** Set the demo up once on this device, and bring an older one up to date. */
export function ensureDemo() {
  let done = null;
  try { done = globalThis.localStorage.getItem(MARK); } catch (err) { /* refused: seed in memory */ }
  const there = done && db.all('users').length;
  if (there && done === NOW) return;
  if (there) topUpDemo(); else seedWorld();
  try { globalThis.localStorage.setItem(MARK, NOW); } catch (err) { /* refused */ }
}
