// Tidings — writing to each other: private letters.
//
// Anybody can write first. Unless the person they write to has said otherwise,
// that first letter arrives as a request: it can be read, then answered, let in
// or turned down. Answering lets the writer in. Two people are pen pals once a
// letter has reached each of them (store/penpals).
//
// A letter is a row of its own with one sender and one recipient, and nobody
// else can read it: every way of getting at one goes through letterFor(). A
// letter can be posted to arrive later. Until then its sender can see that it is
// on its way, and its recipient is told nothing at all.

import { db, newId, Refusal } from './db.js';
import { need, isBlocked, settingsOf, userOf } from './accounts.js';
import { isPermitted } from './permits.js';
import { notify, settle } from './activity.js';
import { copyLetter, letterText, excerpt } from '../letter/format.js';

export const NOTE_MAX = 1000;
export const conversationId = (a, b) => [a, b].sort().join('_');
export const otherIn = (conv, me) => userOf(conv.memberIds.find((id) => id !== me));

const firstName = (u) => u.name.trim().split(/\s+/)[0];
const between = (from, to) => db.get('conversations', conversationId(from, to));
const accepts = (who, from) => { const c = between(who, from); return !!c && c.accepted.includes(who); };
const turnedDown = (who, from) => { const c = between(who, from); return !!c && (c.declined || []).includes(who); };

/** Whether a letter from this person goes straight in, without asking. */
function letsIn(to, from) {
  if (turnedDown(to, from)) return false;
  return settingsOf(to).whoCanWrite !== 'requests' || isPermitted(to, from) || accepts(to, from);
}

/** Whether there is a letter from this person still waiting to be let in. */
export function isWaiting(from, to) {
  const c = between(from, to);
  return !!c && !letsIn(to, from) && db.all('letters').some((l) => l.conversationId === c.id && l.fromId === from);
}

/** Why this person cannot be written to, in words — or null when they can. */
export function writingProblem(from, to) {
  const you = userOf(to);
  if (!you) return 'That person isn’t on Tidings any more.';
  if (from === to) return 'Write to somebody else.';
  if (isBlocked(from, to)) return 'You can’t write to this person.';
  // the same words whether it is unanswered or was turned down: that is theirs to say
  if (isWaiting(from, to)) return `Your letter is with ${firstName(you)}. You can write again when they answer.`;
  if (settingsOf(to).whoCanWrite === 'penpals' && !isPermitted(to, from) && !accepts(to, from)) {
    return firstName(you) + ' isn’t taking new letters at the moment.';
  }
  return null;
}

/** Whether writing to them now would be asking to. */
export const wouldAsk = (from, to) => !writingProblem(from, to) && !letsIn(to, from);

function open(from, to) {
  const id = conversationId(from, to);
  const conv = db.get('conversations', id);
  const lets = letsIn(to, from);
  if (!conv) return db.put('conversations', { id, memberIds: [from, to].sort(), read: {}, accepted: lets ? [from, to] : [from], at: Date.now() });
  // writing to somebody lets them in, and takes back having turned them down
  const accepted = Array.from(new Set(conv.accepted.concat(from, lets ? to : [])));
  const declined = (conv.declined || []).filter((x) => x !== from);
  if (accepted.length === conv.accepted.length && declined.length === (conv.declined || []).length) return conv;
  return db.patch('conversations', id, { accepted, declined });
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
  if (turnedDown(row.toId, row.fromId)) return;
  notify({ to: row.toId, from: row.fromId, type: 'letter', targetType: 'letter', targetId: id });
  // the first one to come back the other way makes them pen pals
  const here = db.where('letters', (l) => l.conversationId === row.conversationId && l.deliveredAt);
  if (here.filter((l) => l.fromId === row.fromId).length !== 1 || !here.some((l) => l.fromId === row.toId)) return;
  if ([row.fromId, row.toId].some((who) => (userOf(who) || {}).official)) return;
  [[row.toId, row.fromId], [row.fromId, row.toId]].forEach(([to, from]) => notify({ to, from, type: 'penpal', targetType: 'user', targetId: from }));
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
  return l.toId === viewer && l.deliveredAt && !turnedDown(viewer, l.fromId) ? l : null;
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

// — the letters, by who they are with —

const when = (l) => l.deliveredAt || l.sentAt;

/** Every letter between this person and another, oldest first. */
export const lettersWith = (viewer, other) => db.where('letters', (l) => l.conversationId === conversationId(viewer, other) && !!letterFor(l.id, viewer)).sort((a, b) => when(a) - when(b));

/** Everybody this person has exchanged a letter with, latest first. */
export function mailOf(viewer) {
  const by = new Map();
  db.all('letters').forEach((l) => {
    if ((l.fromId !== viewer && l.toId !== viewer) || !letterFor(l.id, viewer)) return;
    if (!by.has(l.conversationId)) by.set(l.conversationId, []);
    by.get(l.conversationId).push(l);
  });
  return Array.from(by).map(([id, letters]) => {
    const conv = db.get('conversations', id);
    const other = conv && otherIn(conv, viewer);
    if (!other || isBlocked(viewer, other.id)) return null;
    letters.sort((a, b) => when(a) - when(b));
    const last = letters[letters.length - 1];
    const got = letters.filter((l) => l.toId === viewer);
    const reached = letters.some((l) => l.fromId === viewer && l.deliveredAt);
    return {
      id, other, letters, last, at: when(last),
      sealed: got.filter((l) => !l.openedAt).length,
      request: !conv.accepted.includes(viewer),
      waiting: isWaiting(viewer, other.id),
      penPals: got.length > 0 && reached && !other.official,
    };
  }).filter(Boolean).sort((a, b) => b.at - a.at);
}

/** People with letters not opened yet, or asking to write: the number on the sidebar. */
export const waitingMail = (viewer) => mailOf(viewer).filter((m) => m.sealed || m.request).length;

export async function acceptRequest(convId) {
  const me = need();
  const conv = db.get('conversations', convId);
  if (!conv || !conv.memberIds.includes(me)) return;
  db.patch('conversations', convId, { accepted: Array.from(new Set(conv.accepted.concat(me))), declined: (conv.declined || []).filter((x) => x !== me) });
}

/**
 * Turn a request down. It goes from the sight of whoever turned it down; the
 * writer keeps the letter they wrote, and is not told.
 */
export async function declineRequest(convId) {
  const me = need();
  const conv = db.get('conversations', convId);
  if (!conv || !conv.memberIds.includes(me) || conv.accepted.includes(me)) return;
  db.batch(() => {
    const theirs = new Set(db.where('letters', (l) => l.conversationId === convId).map((l) => l.id));
    db.patch('conversations', convId, { declined: Array.from(new Set((conv.declined || []).concat(me))) });
    db.where('notifications', (n) => n.userId === me && !n.readAt && (n.targetId === convId || theirs.has(n.targetId)))
      .forEach((n) => db.patch('notifications', n.id, { readAt: Date.now() }));
  });
}

export async function deleteNote(id) {
  const me = need();
  const m = db.get('messages', id);
  if (m && m.fromId === me && m.kind === 'text') db.remove('messages', id);
}
