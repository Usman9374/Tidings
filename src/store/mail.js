// Tidings — writing to each other: private letters, and the short notes that go
// between them.
//
// A letter is a row of its own with one sender and one recipient, and nobody
// else can read it: every way of getting at one goes through letterFor(). A
// letter can be posted to arrive later. Until then its sender can see that it is
// on its way, and its recipient is told nothing at all.

import { db, newId, Refusal } from './db.js';
import { need, isBlocked, isFollowing, settingsOf, userOf } from './accounts.js';
import { notify, settle } from './activity.js';
import { copyLetter, letterText, excerpt } from '../letter/format.js';

export const NOTE_MAX = 1000;
export const conversationId = (a, b) => [a, b].sort().join('_');
export const otherIn = (conv, me) => userOf(conv.memberIds.find((id) => id !== me));

/** Why this person cannot be written to, in words — or null when they can. */
export function writingProblem(from, to) {
  const you = userOf(to);
  if (!you) return 'That person isn’t on Tidings any more.';
  if (from === to) return 'Write to somebody else.';
  if (isBlocked(from, to)) return 'You can’t write to this person.';
  if (settingsOf(to).whoCanWrite === 'following' && !isFollowing(to, from) && !hasWritten(to, from)) {
    return you.name + ' only takes letters from people they follow.';
  }
  return null;
}
const hasWritten = (from, to) => { const c = db.get('conversations', conversationId(from, to)); return !!c && c.accepted.includes(from); };

function open(from, to) {
  const id = conversationId(from, to);
  const conv = db.get('conversations', id);
  const lets = settingsOf(to).whoCanWrite !== 'requests' || isFollowing(to, from);
  if (!conv) return db.put('conversations', { id, memberIds: [from, to].sort(), read: {}, accepted: lets ? [from, to] : [from], at: Date.now() });
  // writing to somebody lets them in
  const accepted = Array.from(new Set(conv.accepted.concat(from, lets ? to : [])));
  return accepted.length === conv.accepted.length ? conv : db.patch('conversations', id, { accepted });
}

// Each thing in a conversation comes after the one before it, even when two land
// in the same millisecond — "read up to here" depends on it.
const nextIn = (convId, now = Date.now()) => db.all('messages').reduce((t, m) => (m.conversationId === convId ? Math.max(t, m.at + 1) : t), now);

function check(from, to) { const bad = writingProblem(from, to); if (bad) throw new Refusal(bad); }

/** A short note. `from` is only given by the demo people. */
export function putNote(from, to, text) {
  const t = String(text || '').trim().slice(0, NOTE_MAX);
  if (!t) throw new Refusal('Write something first.');
  check(from, to);
  return db.batch(() => {
    const conv = open(from, to);
    const at = nextIn(conv.id);
    const m = db.put('messages', { id: newId('m'), conversationId: conv.id, fromId: from, kind: 'text', text: t, at });
    db.patch('conversations', conv.id, (c) => ({ read: Object.assign({}, c.read, { [from]: at }) }));
    notify({ to, from, type: 'message', targetType: 'conversation', targetId: conv.id, text: t.slice(0, 120) });
    return m;
  });
}
export async function sendNote(to, text) { return putNote(need(), to, text); }

/** Post a letter to somebody. `arriveAt` in the future keeps it back until then. */
export function putLetter(from, to, letter, { arriveAt = null, replyTo = null } = {}) {
  check(from, to);
  const own = copyLetter(letter);
  if (!own || !letterText(own)) throw new Refusal('There is nothing written on it yet.');
  const now = Date.now();
  const later = arriveAt && arriveAt > now;
  return db.batch(() => {
    const conv = open(from, to);
    const row = db.put('letters', {
      id: newId('l'), conversationId: conv.id, fromId: from, toId: to, letter: own, replyTo,
      sentAt: now, arriveAt: later ? arriveAt : now, deliveredAt: null, openedAt: null, kept: false,
    });
    db.put('messages', { id: newId('m'), conversationId: conv.id, fromId: from, kind: 'letter', letterId: row.id, text: '', at: nextIn(conv.id, now) });
    db.patch('conversations', conv.id, (c) => ({ read: Object.assign({}, c.read, { [from]: now }) }));
    if (!later) deliver(row.id, now);
    return db.get('letters', row.id);
  });
}
export async function sendLetter(to, letter, options) { return putLetter(need(), to, letter, options); }

function deliver(id, at) {
  const row = db.patch('letters', id, { deliveredAt: at });
  // it takes its place in the conversation when it arrives, not when it was written
  const m = db.all('messages').find((x) => x.letterId === id);
  if (m) db.patch('messages', m.id, { at: nextIn(row.conversationId, at) });
  notify({ to: row.toId, from: row.fromId, type: 'letter', targetType: 'letter', targetId: id });
}

/** Bring round whatever is due. Runs on a timer; harmless to run twice. */
export function deliverDue(now = Date.now()) {
  const due = db.all('letters').filter((l) => !l.deliveredAt && l.arriveAt <= now);
  if (!due.length) return 0;
  db.batch(() => due.forEach((l) => {
    if (isBlocked(l.fromId, l.toId) || !userOf(l.toId)) db.patch('letters', l.id, { arriveAt: Number.MAX_SAFE_INTEGER });
    else deliver(l.id, now);
  }));
  return due.length;
}

/** A sent letter that has not arrived can still be called back. */
export async function recallLetter(id) {
  const me = need();
  const l = db.get('letters', id);
  if (!l || l.fromId !== me) throw new Refusal('That letter isn’t yours.');
  if (l.deliveredAt) throw new Refusal('It has already arrived.');
  db.batch(() => { db.remove('letters', id); db.removeWhere('messages', (m) => m.letterId === id); });
  return l;
}

/** The letter, if it is this person's to read; otherwise null, and no reason why. */
export function letterFor(id, viewer) {
  const l = db.get('letters', id);
  if (!l || !viewer) return null;
  if (l.fromId === viewer) return l;
  return l.toId === viewer && l.deliveredAt ? l : null;
}

/** Break the seal, on behalf of whoever it was sent to. */
export function breakSeal(id, viewer) {
  const l = letterFor(id, viewer);
  if (!l || l.toId !== viewer || l.openedAt) return;
  db.batch(() => {
    db.patch('letters', id, { openedAt: Date.now() });
    settle(viewer, 'letter', id);
    if (settingsOf(viewer).tellOpened) notify({ to: l.fromId, from: viewer, type: 'opened', targetType: 'letter', targetId: id });
  });
}

export async function toggleKept(id) {
  const me = need();
  const l = letterFor(id, me);
  if (!l || l.toId !== me) return false;
  db.patch('letters', id, { kept: !l.kept });
  return !l.kept;
}

/** Whether to show the sender that it was opened: the reader decides. */
export const openedAtFor = (l, viewer) => (l.toId === viewer || settingsOf(l.toId).tellOpened ? l.openedAt : null);

// — the inbox —

const shows = (m, viewer) => m.kind !== 'letter' || !!letterFor(m.letterId, viewer);
export const messagesIn = (convId, viewer) => db.where('messages', (m) => m.conversationId === convId && shows(m, viewer)).sort((a, b) => a.at - b.at);

/** Every conversation as this person sees it, latest first. */
export function inboxOf(viewer) {
  const by = new Map();
  db.all('messages').forEach((m) => { if (!by.has(m.conversationId)) by.set(m.conversationId, []); by.get(m.conversationId).push(m); });
  return db.where('conversations', (c) => c.memberIds.includes(viewer)).map((conv) => {
    const other = otherIn(conv, viewer);
    if (!other || isBlocked(viewer, other.id)) return null;
    const list = (by.get(conv.id) || []).filter((m) => shows(m, viewer)).sort((a, b) => a.at - b.at);
    if (!list.length) return null;
    const seen = conv.read[viewer] || 0;
    const last = list[list.length - 1];
    const sealed = list.filter((m) => { const l = m.letterId && db.get('letters', m.letterId); return l && l.toId === viewer && !l.openedAt; }).length;
    const unread = list.filter((m) => m.fromId !== viewer && m.at > seen).length;
    return { conv, other, last, at: last.at, unread, sealed, letters: list.some((m) => m.kind === 'letter'), request: !conv.accepted.includes(viewer) };
  }).filter(Boolean).sort((a, b) => b.at - a.at);
}

export function lastLine(entry, viewer) {
  const { last, other } = entry;
  const mine = last.fromId === viewer;
  if (last.kind === 'text') return (mine ? 'You: ' : '') + last.text;
  const l = db.get('letters', last.letterId);
  if (mine) return l && l.deliveredAt ? 'You sent a letter' : 'Your letter is on its way';
  return l && l.openedAt ? 'A letter: ' + excerpt(l.letter, 60) : other.name.split(' ')[0] + ' sent you a letter';
}

/** Letters waiting with their seals unbroken, latest first. */
export const unopenedFor = (viewer) => db.where('letters', (l) => l.toId === viewer && l.deliveredAt && !l.openedAt && !isBlocked(viewer, l.fromId) && !!userOf(l.fromId)
  && (db.get('conversations', l.conversationId) || { accepted: [] }).accepted.includes(viewer)).sort((a, b) => b.deliveredAt - a.deliveredAt);

export const unreadMail = (viewer) => inboxOf(viewer).filter((c) => c.unread || c.sealed).length;

export function markRead(convId, viewer) {
  const conv = db.get('conversations', convId);
  if (!conv || !conv.memberIds.includes(viewer)) return;
  const latest = messagesIn(convId, viewer).reduce((n, m) => Math.max(n, m.at), 0);
  if (latest <= (conv.read[viewer] || 0)) return;
  db.batch(() => {
    db.patch('conversations', convId, (c) => ({ read: Object.assign({}, c.read, { [viewer]: latest }) }));
    settle(viewer, 'message', convId);
  });
}

export async function acceptRequest(convId) { const me = need(); db.patch('conversations', convId, (c) => ({ accepted: Array.from(new Set(c.accepted.concat(me))) })); }

/** Turn a request away: the conversation goes, for both. */
export async function declineRequest(convId) {
  const me = need();
  const conv = db.get('conversations', convId);
  if (!conv || !conv.memberIds.includes(me) || conv.accepted.includes(me)) return;
  db.batch(() => {
    const gone = db.where('letters', (l) => l.conversationId === convId).map((l) => l.id);
    db.removeWhere('messages', (m) => m.conversationId === convId);
    db.removeWhere('letters', (l) => l.conversationId === convId);
    db.removeWhere('notifications', (n) => n.userId === me && (n.targetId === convId || gone.includes(n.targetId)));
    db.remove('conversations', convId);
  });
}

export async function deleteNote(id) {
  const me = need();
  const m = db.get('messages', id);
  if (m && m.fromId === me && m.kind === 'text') db.remove('messages', id);
}
