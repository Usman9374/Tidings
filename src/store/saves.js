// Tidings — things kept for later. Saving is private: nobody is told, and only
// their owner sees a collection. One thing can be in several collections.

import { db, newId, Refusal } from './db.js';
import { need } from './accounts.js';
import { currentId } from './session.js';
import { postOf } from './posts.js';
import { templateOf } from './templates.js';

const ALL = 'all'; // saved, and not in any collection in particular
const key = (userId, type, targetId, place) => [userId, type, targetId, place].join('_');

export const isSaved = (userId, type, targetId) => !!userId && !!db.get('saves', key(userId, type, targetId, ALL));
export const placesOf = (userId, type, targetId) => new Set(db.where('saves', (s) => s.userId === userId && s.type === type && s.targetId === targetId && s.place !== ALL).map((s) => s.place));

export async function toggleSave(type, targetId) {
  const me = need();
  if (isSaved(me, type, targetId)) {
    db.removeWhere('saves', (s) => s.userId === me && s.type === type && s.targetId === targetId);
    return false;
  }
  db.put('saves', { id: key(me, type, targetId, ALL), userId: me, type, targetId, place: ALL, at: Date.now() });
  return true;
}

export const collectionsOf = (userId) => db.where('collections', (c) => c.ownerId === userId).sort((a, b) => a.at - b.at);

export async function makeCollection(name) {
  const me = need();
  const n = String(name || '').trim().slice(0, 40);
  if (!n) throw new Refusal('Give it a name.');
  if (collectionsOf(me).some((c) => c.name.toLowerCase() === n.toLowerCase())) throw new Refusal('You already have one called that.');
  return db.put('collections', { id: newId('k'), ownerId: me, name: n, at: Date.now() });
}

export async function deleteCollection(id) {
  const me = need();
  const c = db.get('collections', id);
  if (!c || c.ownerId !== me) return;
  // what was in it stays saved
  db.batch(() => { db.remove('collections', id); db.removeWhere('saves', (s) => s.place === id); });
}

export async function togglePlace(type, targetId, collectionId) {
  const me = need();
  const c = db.get('collections', collectionId);
  if (!c || c.ownerId !== me) throw new Refusal('That collection isn’t yours.');
  const id = key(me, type, targetId, collectionId);
  if (db.get('saves', id)) { db.remove('saves', id); return false; }
  db.batch(() => {
    const at = Date.now();
    db.put('saves', { id, userId: me, type, targetId, place: collectionId, at });
    if (!isSaved(me, type, targetId)) db.put('saves', { id: key(me, type, targetId, ALL), userId: me, type, targetId, place: ALL, at });
  });
  return true;
}

/** What is saved, newest first; anything since removed by its writer drops out. */
export function savedItems(userId, place = ALL) {
  if (!userId || userId !== currentId()) return [];
  return db.where('saves', (s) => s.userId === userId && s.place === place).sort((a, b) => b.at - a.at)
    .map((s) => ({ type: s.type, item: s.type === 'post' ? postOf(s.targetId, userId) : templateOf(s.targetId, userId) }))
    .filter((x) => x.item);
}
