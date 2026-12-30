// Tidings — putting a letter on the desk and opening the editor on it. Whatever
// was there steps aside into Drafts, so beginning something new never costs
// anybody what they had already written.

import { navigate } from './router';
import { currentId } from '../store/session';
import { putInDrafts, takeDraft, claimDrafts } from '../store/drafts';
import { takeTemplate } from '../store/templates';
import { takeDesign } from '../store/uses';
import { layOnDesk, loadDesk, clearDesk, worthKeeping } from '../studio/draft';
import { blankLetter } from '../letter/format';
import { SEED_TW } from '../data';

const owner = () => currentId() || 'guest';

/** The letter on somebody's desk, if they have made it their own. */
function onDesk(who) {
  const d = loadDesk(who);
  if (!d) return null;
  const { twText = '' } = d.fields;
  const { twText: _, ...rest } = d.fields;
  if (!worthKeeping(Object.assign({ twText }, rest))) return null;
  return { letter: d.letter, twText: twText === SEED_TW ? '' : twText, to: d.fields.to, replyTo: d.fields.replyTo, templateId: d.fields.templateId };
}

function makeRoom(who = owner()) {
  const d = onDesk(who);
  if (!d) return false;
  putInDrafts(d, who);
  clearDesk(who);
  return true;
}

let opened = 0;
export const deskNumber = () => opened; // a new number is a new letter: the editor starts afresh
function open() { opened += 1; navigate('/write'); }

/** Just the editor, with whatever is on the desk. */
export const openDesk = () => navigate('/write');

/** A clean sheet, for somebody in particular or for nobody yet. */
export function beginLetter({ to = null, replyTo = null } = {}) {
  const d = loadDesk(owner());
  // already in the middle of one for the same person: carry on with that
  if (to && d && d.fields.to === to && (d.fields.replyTo || null) === replyTo && onDesk(owner())) { openDesk(); return false; }
  const moved = makeRoom();
  layOnDesk(owner(), blankLetter(), { screen: 2, to, replyTo });
  open();
  return moved;
}

/** A clean sheet, wound into the typewriter. */
export function beginTyping() {
  const moved = makeRoom();
  layOnDesk(owner(), blankLetter(), { screen: 6 });
  open();
  return moved;
}

/** Start from somebody's template: a copy, open on the writing screen. */
export function beginFromTemplate(id) {
  const letter = takeTemplate(id);
  const moved = makeRoom();
  layOnDesk(owner(), letter, { screen: 3, templateId: id });
  open();
  return moved;
}

/** Start from the design of a letter on the wall: its paper, hand and cut-outs, with none of its words. */
export function beginFromPost(id) {
  const letter = takeDesign(id);
  const moved = makeRoom();
  layOnDesk(owner(), letter, { screen: 3 });
  open();
  return moved;
}

export function openDraft(id) {
  const d = takeDraft(id);
  if (!d) return false;
  const moved = makeRoom();
  layOnDesk(owner(), d.letter, { screen: d.twText && !d.letter.sheets.some((s) => s.front.trim()) ? 6 : 3, twText: d.twText, to: d.to, replyTo: d.replyTo, templateId: d.templateId });
  open();
  return moved;
}

/** A visitor has joined or logged in: what they were writing comes with them. */
export function claimDesk(userId) {
  claimDrafts(userId);
  const d = loadDesk('guest');
  if (d && onDesk('guest')) {
    makeRoom(userId);
    try {
      const KEY = 'tidings.draft.v1';
      window.localStorage.setItem(KEY + ':' + userId, window.localStorage.getItem(KEY));
    } catch (err) { /* refused */ }
  }
  clearDesk('guest');
}
