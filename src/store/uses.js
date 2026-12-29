// Tidings — designs being used again. One row for each person and design, so a
// count is a number of people and never goes up for pressing twice. Nothing is
// ever put in here except by somebody really doing it.

import { db, Refusal } from './db.js';
import { currentId } from './session.js';
import { notify } from './activity.js';
import { postOf } from './posts.js';
import { asDesign } from '../letter/generic.js';

const GUEST = 'guest';
export const useId = (type, targetId, userId) => [type, targetId, userId].join('_');

export function recordUse(type, target, by = currentId()) {
  const id = useId(type, target.id, by || GUEST);
  if (by === target.authorId || db.get('uses', id)) return;
  db.batch(() => {
    db.put('uses', { id, type, targetId: target.id, userId: by || null, at: Date.now() });
    if (by) notify({ to: target.authorId, from: by, type: 'template', targetType: type, targetId: target.id });
  });
}

/** How many people have taken it to write on. The demo people are not counted. */
export const usesOf = (type, targetId) => db.where('uses', (u) => u.type === type && u.targetId === targetId && !(db.get('users', u.userId) || {}).demo).length;

/** Make a letter's design your own: everything but the words, which were never yours. */
export function takeDesign(postId) {
  const p = postOf(postId);
  if (!p) throw new Refusal('That letter isn’t here any more.');
  recordUse('post', p);
  return asDesign(p.letter);
}
