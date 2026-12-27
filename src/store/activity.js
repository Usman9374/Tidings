// Tidings — what happened to you: follows, likes, comments, letters, messages.
//
// Each event is a row. The page groups them as it reads ("Noor and 4 others
// liked your letter") by a key the row carries, the way Mastodon does.

import { db, newId } from './db.js';

const DAY = 86400000;

export function notify({ to, from, type, targetType, targetId, text = '' }) {
  if (!to || to === from) return null;
  if (db.get('blocks', to + '_' + from) || db.get('blocks', from + '_' + to)) return null;
  const s = db.get('settings', to);
  if (s && s.notify && s.notify[type] === false) return null;
  return db.put('notifications', {
    id: newId('n'), userId: to, actorId: from, type, targetType, targetId, text,
    groupKey: type === 'follow' ? 'follow' : type + ':' + targetId, at: Date.now(), readAt: null,
  });
}

export const unreadActivity = (userId) => new Set(db.where('notifications', (n) => n.userId === userId && !n.readAt).map((n) => n.groupKey)).size;

/** Newest first, alike events together, under Today / This week / Earlier. */
export function activityFor(userId, now = Date.now()) {
  const midnight = new Date(now).setHours(0, 0, 0, 0);
  const place = (at) => (at >= midnight ? 0 : (at >= now - 7 * DAY ? 1 : 2));
  const sections = [{ name: 'Today', groups: [] }, { name: 'This week', groups: [] }, { name: 'Earlier', groups: [] }];
  const open = new Map();
  db.where('notifications', (n) => n.userId === userId).sort((a, b) => b.at - a.at).forEach((n) => {
    const actor = db.get('users', n.actorId);
    if (!actor) return;
    const sec = place(n.at);
    const key = sec + '|' + n.groupKey + (n.type === 'comment' ? n.id : '');
    let g = open.get(key);
    if (!g) {
      g = { id: n.id, type: n.type, targetType: n.targetType, targetId: n.targetId, text: n.text, at: n.at, actors: [], ids: [], unread: false };
      open.set(key, g);
      sections[sec].groups.push(g);
    }
    if (!g.actors.some((a) => a.id === actor.id)) g.actors.push(actor);
    g.ids.push(n.id);
    if (!n.readAt) g.unread = true;
  });
  return sections.filter((s) => s.groups.length);
}

export async function markActivityRead(userId, ids) {
  const some = ids && new Set(ids);
  db.batch(() => {
    db.where('notifications', (n) => n.userId === userId && !n.readAt && (!some || some.has(n.id)))
      .forEach((n) => db.patch('notifications', n.id, { readAt: Date.now() }));
  });
}

/** Reading a conversation settles the notices about it. */
export function settle(userId, type, targetId) {
  db.where('notifications', (n) => n.userId === userId && !n.readAt && n.type === type && n.targetId === targetId)
    .forEach((n) => db.patch('notifications', n.id, { readAt: Date.now() }));
}
