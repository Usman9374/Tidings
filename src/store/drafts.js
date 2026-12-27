// Tidings — letters put aside. A visitor's drafts are kept under 'guest' and
// become theirs when they sign up.

import { db, newId } from './db.js';
import { currentId } from './session.js';
import { copyLetter } from '../letter/format.js';

const owner = () => currentId() || 'guest';

export function putInDrafts({ letter, twText = '', to = null, replyTo = null, templateId = null }, ownerId = owner()) {
  return db.put('drafts', { id: newId('d'), ownerId, letter: copyLetter(letter), twText, to, replyTo, templateId, at: Date.now() });
}
export const draftsOf = (ownerId) => db.where('drafts', (d) => d.ownerId === (ownerId || 'guest')).sort((a, b) => b.at - a.at);

/** Take one back out, to go on the desk. */
export function takeDraft(id) {
  const d = db.get('drafts', id);
  if (!d || d.ownerId !== owner()) return null;
  db.remove('drafts', id);
  return d;
}
export async function deleteDraft(id) { const d = db.get('drafts', id); if (d && d.ownerId === owner()) db.remove('drafts', id); }

export function claimDrafts(userId) {
  db.batch(() => db.where('drafts', (d) => d.ownerId === 'guest').forEach((d) => db.patch('drafts', d.id, { ownerId: userId })));
}
