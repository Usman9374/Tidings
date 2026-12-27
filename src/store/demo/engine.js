// The demo people, answering. Whoever is signed in writes, follows and posts;
// this notices, and queues up what the others would do about it a little later.
// The queue is kept, so an answer still comes after a refresh. Nobody is ever
// answered for while their account is open in another tab.
//
// Nothing outside this folder depends on it: when real people arrive, delete
// store/demo and its three calls in app/App.jsx.

import { db } from '../db.js';
import { currentId, isPresent } from '../session.js';
import { userOf, addFollow, isFollowing, isBlocked, followersOf } from '../accounts.js';
import { addLike, addComment } from '../posts.js';
import { putNote, putLetter, breakSeal, otherIn, conversationId } from '../mail.js';
import { PEOPLE } from './people.js';
import { NOTES, LETTERS, REMARKS, WELCOME, WELCOME_BACK } from './replies.js';
import { inTheHandOf } from './seed.js';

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
    if (m.kind === 'text') {
      // several notes in a row get one answer
      const waiting = db.all('demoQueue').some((q) => q.kind === 'note' && q.from === other.id && q.to === me && !q.done);
      if (!db.get('demoQueue', 'q_' + m.id)) queue('q_' + m.id, 5 * SEC + m.text.length * 20, { kind: 'note', from: other.id, to: me, done: waiting });
      return;
    }
    const l = db.get('letters', m.letterId);
    if (!l || !l.deliveredAt) return;
    queue('qo_' + l.id, 14 * SEC, { kind: 'open', from: other.id, letterId: l.id });
    queue('ql_' + l.id, 40 * SEC, { kind: 'letter', from: other.id, to: me, replyTo: l.id });
  });
  db.all('follows').forEach((f) => {
    if (f.at < since || f.from !== me || !isDemo(f.to) || isFollowing(f.to, me) || !away(f.to)) return;
    if (f.to !== 'u_tidings' && (f.to.length + me.length) % 3) queue('qf_' + f.id, 12 * SEC, { kind: 'follow', from: f.to, to: me });
  });
  db.all('posts').forEach((p) => {
    if (p.createdAt < since || p.authorId !== me || p.visibility !== 'public') return;
    if (db.get('demoQueue', 'qp_' + p.id + 0)) return;
    // the people who follow you see it first, and then a few passers-by
    const near = followersOf(me).filter((u) => u.demo).map((u) => u.id);
    const start = p.id.charCodeAt(p.id.length - 1);
    const crowd = Array.from(new Set(near.concat(PEOPLE.map((_, i) => PEOPLE[(start + i * 5) % PEOPLE.length].id)))).filter((id) => id !== me && away(id));
    crowd.slice(0, 4).forEach((id, i) => queue('qp_' + p.id + i, (7 + i * 11) * SEC, { kind: 'like', from: id, postId: p.id }));
    if (crowd.length) queue('qc_' + p.id, 26 * SEC, { kind: 'remark', from: crowd[0], postId: p.id });
  });
}

const DO = {
  note(q) {
    const them = keyOf(q.from);
    const mine = db.all('messages').filter((m) => m.conversationId === conversationId(q.from, q.to) && m.fromId === q.from && m.kind === 'text' && m.demo).length;
    const lines = (NOTES[them] || []).concat('I have to run, but write me a letter? I’ll answer it properly.');
    if (mine >= lines.length) return;
    const m = putNote(q.from, q.to, lines[mine]);
    db.patch('messages', m.id, { demo: true });
  },
  open(q) { breakSeal(q.letterId, q.from); },
  letter(q) {
    const them = keyOf(q.from);
    const to = userOf(q.to);
    const already = db.all('letters').some((l) => l.fromId === q.from && l.toId === q.to && l.demo);
    if (already) { putNote(q.from, q.to, 'Your letter’s here. I want to answer this one properly, so give me a while.'); return; }
    const l = putLetter(q.from, q.to, inTheHandOf(them, LETTERS[them].replaceAll('{name}', first(to)), { to }), { replyTo: q.replyTo });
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
    addFollow(q.from, q.to);
    putNote(q.from, q.to, 'Hello! I like to say good morning to anybody new on the street. If you fancy a correspondent, I’m a reliable one. Thirty-one years of practice.');
  },
  follow(q) { addFollow(q.from, q.to); },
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
      if (q.kind !== 'welcome' && !away(q.from)) return;
      try { DO[q.kind](q); } catch (err) { if (err.name !== 'Refusal') console.warn('demo:', err); }
    });
  });
}

/** Somebody has just joined: the house writes, and later a neighbour says hello. */
export function greet(userId) {
  queue('qw_' + userId, 1200, { kind: 'welcome', from: 'u_tidings', to: userId });
  queue('qh_' + userId, 80 * SEC, { kind: 'hello', from: 'u_odette', to: userId });
}

/** Whether somebody is about to answer in this conversation. */
export const isWriting = (from, to, now = Date.now()) => db.all('demoQueue').some((q) => q.kind === 'note' && !q.done && q.from === from && q.to === to && q.at - now < 4200);

export function restartDemo() { fresh = Date.now(); }
