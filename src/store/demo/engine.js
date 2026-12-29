// The demo people, answering. Whoever is signed in writes and posts;
// this notices, and queues up what the others would do about it a little later.
// The queue is kept, so an answer still comes after a refresh. Nobody is ever
// answered for while their account is open in another tab.
//
// Nothing outside this folder depends on it: when real people arrive, delete
// store/demo and its three calls in app/App.jsx.

import { db } from '../db.js';
import { currentId, isPresent } from '../session.js';
import { userOf, isBlocked } from '../accounts.js';
import { penPalsOf } from '../penpals.js';
import { addLike, addComment } from '../posts.js';
import { putLetter, breakSeal, otherIn, conversationId } from '../mail.js';
import { PEOPLE } from './people.js';
import { NOTES, LETTERS, REMARKS, WELCOME, WELCOME_BACK, HELLO } from './replies.js';
import { inTheHandOf, shortLetter } from './seed.js';

const SEC = 1000;
const keyOf = (id) => id.slice(2);
const first = (u) => u.name.trim().split(/\s+/)[0];
// far enough back that a refresh never makes them miss something just done;
// each thing is only ever answered once (the queue remembers)
const RECENT = 10 * 60 * SEC;
let fresh = 0;

const queue = (id, wait, row) => { if (!db.get('demoQueue', id)) db.put('demoQueue', Object.assign({ id, at: Date.now() + wait }, row)); };
const isDemo = (id) => { const u = userOf(id); return !!u && !!u.demo; };
const away = (id) => !isPresent(id);

/** Look at what the signed-in person has just done. */
function notice() {
  const me = currentId();
  if (!me) return;
  const since = Math.max(fresh, Date.now() - RECENT);
  db.all('messages').forEach((m) => {
    if (m.at < since || m.fromId !== me) return;
    const conv = db.get('conversations', m.conversationId);
    const other = conv && otherIn(conv, me);
    if (!other || !isDemo(other.id) || !away(other.id)) return;
    if (m.kind !== 'letter') return;
    const l = db.get('letters', m.letterId);
    if (!l || !l.deliveredAt) return;
    queue('qo_' + l.id, 14 * SEC, { kind: 'open', from: other.id, letterId: l.id });
    queue('ql_' + l.id, 40 * SEC, { kind: 'letter', from: other.id, to: me, replyTo: l.id });
  });
  db.all('posts').forEach((p) => {
    if (p.createdAt < since || p.authorId !== me || p.visibility !== 'public') return;
    if (db.get('demoQueue', 'qp_' + p.id + 0)) return;
    // your pen pals see it first, and then a few passers-by
    const near = penPalsOf(me).filter((x) => x.user.demo).map((x) => x.user.id);
    const start = p.id.charCodeAt(p.id.length - 1);
    const crowd = Array.from(new Set(near.concat(PEOPLE.map((_, i) => PEOPLE[(start + i * 5) % PEOPLE.length].id)))).filter((id) => id !== me && away(id));
    crowd.slice(0, 4).forEach((id, i) => queue('qp_' + p.id + i, (7 + i * 11) * SEC, { kind: 'like', from: id, postId: p.id }));
    if (crowd.length) queue('qc_' + p.id, 26 * SEC, { kind: 'remark', from: crowd[0], postId: p.id });
  });
}

const DO = {
  open(q) { breakSeal(q.letterId, q.from); },
  letter(q) {
    const them = keyOf(q.from);
    const to = userOf(q.to);
    // one long letter each, and then a few short ones
    const n = db.where('letters', (l) => l.fromId === q.from && l.toId === q.to && l.demo && l.replyTo).length;
    const line = (NOTES[them] || [])[n - 1];
    if (n && !line) return;
    const text = n ? shortLetter(first(to), line, first(userOf(q.from))) : LETTERS[them].replaceAll('{name}', first(to));
    const l = putLetter(q.from, q.to, inTheHandOf(them, text, { to }), { replyTo: q.replyTo });
    db.patch('letters', l.id, { demo: true });
  },
  welcome(q) {
    const to = userOf(q.to);
    putLetter(q.from, q.to, inTheHandOf('tidings', WELCOME.replaceAll('{name}', first(to)), { to, back: WELCOME_BACK }));
    // the house is never a stranger
    db.patch('conversations', conversationId(q.from, q.to), (c) => ({ accepted: Array.from(new Set(c.accepted.concat(q.to))) }));
  },
  hello(q) {
    if (db.get('conversations', conversationId(q.from, q.to))) return;
    const to = userOf(q.to);
    const l = putLetter(q.from, q.to, inTheHandOf(keyOf(q.from), HELLO.replaceAll('{name}', first(to)), { to }));
    db.patch('letters', l.id, { demo: true });
  },
  like(q) { addLike(q.postId, q.from); },
  remark(q) { addComment(q.postId, q.from, REMARKS[keyOf(q.from)] || 'Lovely.'); },
};

/** One turn of the clock: take notice, then do whatever has come due. */
export function runDemo(now = Date.now()) {
  db.batch(() => {
    notice();
    db.all('demoQueue').filter((q) => q.at <= now).forEach((q) => {
      if (q.done) { if (now - q.at > 86400000) db.remove('demoQueue', q.id); return; }
      db.patch('demoQueue', q.id, { done: true });
      const someone = q.to || (q.postId && (db.get('posts', q.postId) || {}).authorId);
      if (!userOf(q.from) || (someone && (!userOf(someone) || isBlocked(q.from, someone)))) return;
      if (!DO[q.kind] || (q.kind !== 'welcome' && !away(q.from))) return;
      try { DO[q.kind](q); } catch (err) { if (err.name !== 'Refusal') console.warn('demo:', err); }
    });
  });
}

/** Somebody has just joined: the house writes, and later a stranger asks to. */
export function greet(userId) {
  queue('qw_' + userId, 1200, { kind: 'welcome', from: 'u_tidings', to: userId });
  queue('qh_' + userId, 80 * SEC, { kind: 'hello', from: 'u_odette', to: userId });
}

/** Whether somebody is writing back. */
export const isWriting = (from, to) => db.all('demoQueue').some((q) => q.kind === 'letter' && !q.done && q.from === from && q.to === to);

export function restartDemo() { fresh = Date.now(); }
