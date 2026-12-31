// Tidings — templates: a letter's design and starter words, there to be used
// again. Using one always starts a new letter; the original is never touched.

import { db, newId, Refusal } from './db.js';
import { need, isBlocked, userOf } from './accounts.js';
import { currentId } from './session.js';
import { recordUse, usesOf } from './uses.js';
import { copyLetter } from '../letter/format.js';
import { asDesign } from '../letter/generic.js';

export const CATEGORIES = [
  { id: 'birthday', name: 'Birthday' },
  { id: 'love', name: 'Love' },
  { id: 'friendship', name: 'Friendship' },
  { id: 'thanks', name: 'Thank you' },
  { id: 'sorry', name: 'Apology' },
  { id: 'celebration', name: 'Celebrations' },
  { id: 'everyday', name: 'Everyday' },
  { id: 'comfort', name: 'Get well & comfort' },
  { id: 'creative', name: 'Creative writing' },
];
export const categoryName = (id) => (CATEGORIES.find((c) => c.id === id) || { name: 'Everyday' }).name;

// What stands in for the writer's own words when they share the design.
export const STARTERS = {
  birthday: 'Dear …,\n\nHappy birthday. I hope today is …\n\nMy favourite thing about you this year was …\n\nWith love,\n',
  love: 'My dear …,\n\nI have been meaning to tell you …\n\nYours, always,\n',
  friendship: 'Dear …,\n\nI thought of you today, because …\n\nDo you remember when …\n\nYour friend,\n',
  thanks: 'Dear …,\n\nThank you for …\n\nIt meant more than I said at the time, because …\n\nWarmly,\n',
  sorry: 'Dear …,\n\nI am sorry for …\n\nI should have …\n\nWhen you are ready,\n',
  celebration: 'Dear …,\n\nCongratulations on …\n\nNobody deserves it more, because …\n\nCheers,\n',
  everyday: 'Dear …,\n\nNothing much to report, except …\n\nWrite back and tell me …\n\nYours,\n',
  comfort: 'Dear …,\n\nI heard about …, and I wanted you to know …\n\nNo need to answer this.\n\nWith love,\n',
  creative: 'To whoever finds this,\n\nBy the time you read it, …\n\n',
};

/** The same design with the private words taken out and a starter put in. */
export function asTemplate(letter, text) {
  const own = copyLetter(letter);
  own.sheets = [{ front: String(text || '').slice(0, 4000), back: '', addresses: { front: ['', '', ''], back: ['', '', ''] } }];
  // titles and the like stay where they are, saying something of nobody's
  const design = asDesign(letter);
  own.texts = design.texts.filter((b) => b.sheet === 0);
  own.stickers = design.stickers;
  own.envAddress = ['', '', ''];
  own.signature = { on: false, src: '' };
  own.polaroids = own.polaroids.map((o) => Object.assign({}, o, { caption: '', src: '' }));
  return own;
}

export async function shareTemplate({ letter, title, category, about = '', text }) {
  const authorId = need();
  const t = String(title || '').trim();
  if (!t) throw new Refusal('Give it a name people can find it by.', 'title');
  if (!CATEGORIES.some((c) => c.id === category)) throw new Refusal('Choose what it is for.', 'category');
  return db.put('templates', {
    id: newId('t'), authorId, title: t.slice(0, 50), about: about.trim().slice(0, 160), category,
    letter: asTemplate(letter, text), uses: 0, createdAt: Date.now(),
  });
}

export async function deleteTemplate(id) {
  const t = db.get('templates', id);
  if (!t) return;
  if (t.authorId !== need()) throw new Refusal('Only its maker can remove it.');
  db.batch(() => { db.remove('templates', id); db.removeWhere('saves', (s) => s.type === 'template' && s.targetId === id); db.removeWhere('uses', (u) => u.type === 'template' && u.targetId === id); });
}

export const templateOf = (id, viewer = currentId()) => { const t = db.get('templates', id); return t && userOf(t.authorId) && !isBlocked(viewer, t.authorId) ? t : null; };

export function templatesFor(viewer, { category, sort = 'popular', by } = {}) {
  const n = new Map();
  const used = (t) => { if (!n.has(t.id)) n.set(t.id, usesOf('template', t.id)); return n.get(t.id); };
  const list = db.where('templates', (t) => (!category || t.category === category) && (!by || t.authorId === by) && !!templateOf(t.id, viewer));
  return list.sort(sort === 'new' ? (a, b) => b.createdAt - a.createdAt : (a, b) => used(b) - used(a) || b.createdAt - a.createdAt);
}

/** Take a copy to write on. Its maker hears about it; their original does not change. */
export function takeTemplate(id) {
  const t = templateOf(id);
  if (!t) throw new Refusal('That template isn’t here any more.');
  recordUse('template', t);
  return copyLetter(t.letter);
}
