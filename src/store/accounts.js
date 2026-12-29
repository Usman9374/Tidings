// Tidings — people: signing up, profiles, following, blocking, preferences.

import { db, newId, Refusal } from './db.js';
import { currentId, setSession } from './session.js';
import { notify } from './activity.js';
import { withdraw } from './permits.js';

export const RESERVED = ['admin', 'about', 'activity', 'drafts', 'explore', 'guest', 'help', 'home', 'letters', 'login', 'me', 'read', 'settings', 'signup', 'support', 'templates', 'welcome', 'write'];
export const LIMITS = { name: 40, bio: 160, location: 40, username: 20 };

export const userOf = (id) => db.get('users', id);
export const userByName = (username) => { const u = String(username || '').toLowerCase(); return db.all('users').find((x) => x.username === u) || null; };

/** What is wrong with a username, in words — or null when it can be had. */
export function usernameProblem(raw, selfId) {
  const u = String(raw || '').trim().toLowerCase();
  if (!u) return 'Choose a username.';
  if (u.length < 3) return 'At least 3 characters.';
  if (u.length > LIMITS.username) return `No more than ${LIMITS.username} characters.`;
  if (!/^[a-z]/.test(u)) return 'Start with a letter.';
  if (!/^[a-z0-9._]+$/.test(u)) return 'Letters, numbers, dots and underscores only.';
  if (/[._]$|[._]{2}/.test(u)) return 'Dots and underscores go between letters.';
  if (RESERVED.includes(u)) return 'That one is kept back. Try another.';
  const taken = userByName(u);
  if (taken && taken.id !== selfId) return 'Somebody already has that one.';
  return null;
}

/** A free username made out of somebody's name. */
export function suggestUsername(name) {
  const base = String(name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '.').replace(/^[^a-z]+|\.+$/g, '').slice(0, 16);
  if (base.length < 3) return '';
  if (!usernameProblem(base)) return base;
  for (let i = 2; i < 100; i += 1) if (!usernameProblem(base + i)) return base + i;
  return '';
}

export const passwordProblem = (p) => (!p ? 'Choose a password.' : (p.length < 6 ? 'At least 6 characters.' : null));

const hexOf = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
async function hash(password, salt) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hexOf(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 60000 }, key, 256));
}

export const DEFAULT_SETTINGS = {
  // everyone: straight to the letters · requests: a stranger's first letter asks · penpals: nobody
  // new, only people already let in
  whoCanWrite: 'requests',
  tellOpened: true,
  notify: { follow: true, like: true, comment: true, letter: true, opened: true, message: true, template: true, penpal: true },
};
export function settingsOf(id) {
  const s = db.get('settings', id) || {};
  return Object.assign({}, DEFAULT_SETTINGS, s, { notify: Object.assign({}, DEFAULT_SETTINGS.notify, s.notify) });
}
export async function updateSettings(change) {
  const id = need();
  db.put('settings', Object.assign(settingsOf(id), change, { id }));
}

/** The signed-in person's id, or a refusal: nothing is written by nobody. */
export function need() {
  const id = currentId();
  if (!id || !db.get('users', id)) throw new Refusal('Sign up or log in first.');
  return id;
}

export async function signUp({ name, username, password, bio = '', avatar = null }) {
  const n = String(name || '').trim();
  if (!n) throw new Refusal('What should people call you?', 'name');
  if (n.length > LIMITS.name) throw new Refusal(`No more than ${LIMITS.name} characters.`, 'name');
  const u = String(username || '').trim().toLowerCase();
  const bad = usernameProblem(u);
  if (bad) throw new Refusal(bad, 'username');
  const weak = passwordProblem(password);
  if (weak) throw new Refusal(weak, 'password');
  const salt = newId();
  const secret = await hash(password, salt);
  // somebody may have taken it while that was being worked out
  if (userByName(u)) throw new Refusal('Somebody already has that one.', 'username');
  const id = newId('u');
  db.batch(() => {
    db.put('users', { id, username: u, name: n, bio: bio.slice(0, LIMITS.bio), location: '', avatar, joinedAt: Date.now() });
    db.put('credentials', { id, salt, secret });
    db.put('settings', Object.assign({}, DEFAULT_SETTINGS, { id }));
  });
  setSession(id);
  return userOf(id);
}

export async function logIn({ username, password }) {
  const user = userByName(String(username || '').trim().replace(/^@/, ''));
  const wrong = new Refusal('That username and password don’t go together.', 'password');
  if (!user) throw wrong;
  if (user.demo) throw new Refusal('That is a demo account. Pick it from the list below instead.', 'username');
  const c = db.get('credentials', user.id);
  if (!c || (await hash(password || '', c.salt)) !== c.secret) throw wrong;
  setSession(user.id);
  return user;
}

/** Step into one of the demo accounts. */
export async function logInAs(id) {
  const user = userOf(id);
  if (!user) throw new Refusal('That account isn’t here.');
  if (!user.demo && user.id !== currentId()) throw new Refusal('That account needs its password.');
  setSession(id);
  return user;
}

export async function logOut() { setSession(null); }

export async function updateProfile(change) {
  const id = need();
  const next = {};
  if ('name' in change) {
    next.name = String(change.name || '').trim();
    if (!next.name) throw new Refusal('What should people call you?', 'name');
    if (next.name.length > LIMITS.name) throw new Refusal(`No more than ${LIMITS.name} characters.`, 'name');
  }
  if ('username' in change) {
    next.username = String(change.username || '').trim().toLowerCase();
    const bad = usernameProblem(next.username, id);
    if (bad) throw new Refusal(bad, 'username');
  }
  if ('bio' in change) next.bio = String(change.bio || '').trim().slice(0, LIMITS.bio);
  if ('location' in change) next.location = String(change.location || '').trim().slice(0, LIMITS.location);
  if ('avatar' in change) next.avatar = change.avatar;
  return db.patch('users', id, next);
}

// — following —

const pair = (a, b) => a + '_' + b;
export const isFollowing = (from, to) => !!from && !!db.get('follows', pair(from, to));
export const followersOf = (id) => db.where('follows', (f) => f.to === id).sort((a, b) => b.at - a.at).map((f) => userOf(f.from)).filter(Boolean);
export const followingOf = (id) => db.where('follows', (f) => f.from === id).sort((a, b) => b.at - a.at).map((f) => userOf(f.to)).filter(Boolean);
export const followingIds = (id) => new Set(db.all('follows').filter((f) => f.from === id).map((f) => f.to));

/** Follow on somebody's behalf — the demo people use this too. */
export function addFollow(from, to) {
  if (from === to || !userOf(to) || isBlocked(from, to) || isFollowing(from, to)) return false;
  db.batch(() => {
    db.put('follows', { id: pair(from, to), from, to, at: Date.now() });
    notify({ to, from, type: 'follow', targetType: 'user', targetId: from });
  });
  return true;
}

export async function follow(to) {
  const from = need();
  if (from === to) throw new Refusal('You already know yourself.');
  if (isBlocked(from, to)) throw new Refusal('You can’t follow this person.');
  addFollow(from, to);
}

export async function unfollow(to) {
  const from = need();
  db.batch(() => {
    db.remove('follows', pair(from, to));
    db.removeWhere('notifications', (n) => n.type === 'follow' && n.userId === to && n.actorId === from);
  });
}

// — blocking —

export const hasBlocked = (from, to) => !!from && !!db.get('blocks', pair(from, to));
/** Either way round: a block hides each person from the other. */
export const isBlocked = (a, b) => !!a && !!b && (hasBlocked(a, b) || hasBlocked(b, a));
export const blockedBy = (id) => db.where('blocks', (b) => b.from === id).map((b) => userOf(b.to)).filter(Boolean);

export async function block(to) {
  const from = need();
  if (from === to) throw new Refusal('You can’t block yourself.');
  db.batch(() => {
    db.put('blocks', { id: pair(from, to), from, to, at: Date.now() });
    // neither may write to the other again, even if the block is lifted
    withdraw(from, to);
    withdraw(to, from);
    db.removeWhere('notifications', (n) => n.userId === from && n.actorId === to);
  });
}
export async function unblock(to) { db.remove('blocks', pair(need(), to)); }

export async function report(targetType, targetId, reason) {
  db.put('reports', { id: newId('r'), from: need(), targetType, targetId, reason, at: Date.now() });
}

// — who to write to —

/** People worth meeting, each with the reason they are being suggested. */
export function suggestPeople(viewer, limit = 5) {
  const mine = viewer ? followingIds(viewer) : new Set();
  const follows = db.all('follows');
  const count = new Map();
  follows.forEach((f) => count.set(f.to, (count.get(f.to) || 0) + 1));
  const lately = new Map();
  db.all('posts').forEach((p) => { if (p.visibility === 'public') lately.set(p.authorId, Math.max(lately.get(p.authorId) || 0, p.createdAt)); });

  return db.all('users')
    .filter((u) => u.id !== viewer && !u.official && !mine.has(u.id) && !isBlocked(viewer, u.id))
    .map((user) => {
      const known = follows.filter((f) => f.to === user.id && mine.has(f.from)).map((f) => userOf(f.from)).filter(Boolean);
      const followsYou = viewer && isFollowing(user.id, viewer);
      const n = count.get(user.id) || 0;
      let reason = n ? `${n} ${n === 1 ? 'follower' : 'followers'}` : 'New to Tidings';
      if (known.length) reason = 'Followed by ' + known[0].name.split(' ')[0] + (known.length > 1 ? ` and ${known.length - 1} more` : '');
      if (followsYou) reason = 'Follows you';
      const age = (Date.now() - (lately.get(user.id) || 0)) / 86400000;
      return { user, reason, score: (followsYou ? 20 : 0) + known.length * 4 + n + (age < 7 ? 3 : 0) };
    })
    .sort((a, b) => b.score - a.score || a.user.name.localeCompare(b.user.name))
    .slice(0, limit);
}
