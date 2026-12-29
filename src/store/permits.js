// Tidings — who somebody has let write to them.
//
// This used to be read off who they followed, which did two jobs nobody could
// see: it let a person skip the request, and past "only people I follow". Those
// permissions are rows of their own now, so taking following away changes
// nobody's privacy. A permit taken back is kept, marked, so that bringing old
// records up to date can never quietly hand it out again.

import { db } from './db.js';

export const permitId = (owner, person) => owner + '_' + person;
export const isPermitted = (owner, person) => { const p = !!owner && db.get('permits', permitId(owner, person)); return !!p && !p.removedAt; };
export const permitsOf = (owner) => db.where('permits', (p) => p.ownerId === owner && !p.removedAt).sort((a, b) => b.at - a.at);

export function permit(owner, person, from = 'owner', at = Date.now()) {
  if (owner === person || isPermitted(owner, person)) return;
  db.put('permits', { id: permitId(owner, person), ownerId: owner, personId: person, from, at, removedAt: null });
}

/** Take it back. Written down even if there was never a permit, only a follow. */
export function withdraw(owner, person) {
  const id = permitId(owner, person);
  const row = db.get('permits', id);
  if (row && row.removedAt) return;
  if (!row && !db.get('follows', id)) return;
  db.put('permits', Object.assign({ id, ownerId: owner, personId: person, from: 'follow', at: Date.now() }, row, { removedAt: Date.now() }));
}

/**
 * Bring older records up to date. Runs when the app starts, before anything
 * asks who may write to whom. Only ever adds, and running it again does nothing.
 */
export function migrate(now = Date.now()) {
  const owed = db.all('follows').filter((f) => f.from && f.to && !db.get('permits', permitId(f.from, f.to)));
  const old = db.where('settings', (s) => s.whoCanWrite === 'following');
  if (!owed.length && !old.length) return 0;
  db.batch(() => {
    owed.forEach((f) => db.put('permits', { id: permitId(f.from, f.to), ownerId: f.from, personId: f.to, from: 'follow', at: f.at || now, removedAt: null }));
    old.forEach((s) => {
      db.put('migrations', { id: 'whoCanWrite_' + s.id, collection: 'settings', rowId: s.id, field: 'whoCanWrite', was: s.whoCanWrite, at: now });
      db.patch('settings', s.id, { whoCanWrite: 'penpals' });
    });
  });
  return owed.length + old.length;
}
