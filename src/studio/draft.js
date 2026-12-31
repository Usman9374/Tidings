// Tidings — the letter on the desk.
//
// There is one letter on the desk at a time. It autosaves to localStorage as it
// is written, so a refresh or a closed tab never loses it. Each account has a
// desk of its own, and so does a visitor without one. Letters put aside are
// drafts, which live with everything else in store/drafts.js.
//
// What is kept is the letter itself (letter/format.js) and how it was being
// worked on: the screen, the sheet, the typewriter, and who it is for.
// loadDesk() only reads — React's StrictMode constructs the editor twice.

import { MACHINES, MACHINE_SHEETS } from '../data.js';
import { SEED_FRONTS, SEED_BACK, SEED_TW } from '../data.js';
import { readLetter, packLetter, counters, str, int, oneOf, MAX_TEXT } from '../letter/format.js';

const KEY = 'tidings.draft.v1';
const keyFor = (owner) => (owner && owner !== 'guest' ? KEY + ':' + owner : KEY);

// The state fields the desk carries. A change to any of them schedules a save.
const SAVED = [
  'screen', 'medium', 'paperId', 'sheets', 'sheetIdx', 'side', 'fontId', 'format', 'stickers',
  'stickerMode', 'polaroids', 'texts', 'signature', 'spell', 'envId', 'envAddress', 'envColour', 'seal',
  'country', 'stampIdx', 'desk', 'backdrop', 'twText', 'machine', 'twSheet', 'to', 'replyTo', 'templateId',
];

export const deskChanged = (a, b) => SAVED.some((k) => a[k] !== b[k]);

// Private windows and locked-down browsers can refuse storage outright.
const store = () => { try { return window.localStorage; } catch (err) { return null; } };
const id = (v) => (typeof v === 'string' && /^[\w-]{1,64}$/.test(v) ? v : null);

/** What is on the desk as state fields, plus the backdrop to re-apply — or null. */
export function loadDesk(owner) {
  const ls = store();
  let d = null;
  try { d = JSON.parse((ls && ls.getItem(keyFor(owner))) || 'null'); } catch (err) { return null; }
  if (!d || typeof d !== 'object' || (d.v !== 1 && d.v !== 2)) return null;
  // version 1 kept the letter's fields loose, and only whether it was signed
  const letter = readLetter(d.v === 1 ? Object.assign({}, d, { signature: { on: d.signatureOn === true } }) : d.letter);
  if (!letter) return null;

  let screen = int(d.screen, 1, 7) || 1;
  if (screen === 4 && letter.medium === 'diary') screen = 3; // a diary is never enveloped
  const { backdropId, backdropSrc, ...fields } = letter;
  Object.assign(fields, counters(letter), {
    screen,
    sheetIdx: int(d.sheetIdx, 0, letter.sheets.length - 1) || 0,
    // the reader always starts at the front of the sheet
    side: screen === 5 ? 'front' : (oneOf(d.side, ['front', 'back']) || 'front'),
    spell: typeof d.spell === 'boolean' ? d.spell : undefined,
    twText: str(d.twText, MAX_TEXT),
    machine: oneOf(d.machine, Object.keys(MACHINES)),
    twSheet: int(d.twSheet, 0, MACHINE_SHEETS.length - 1),
    to: id(d.to), replyTo: id(d.replyTo), templateId: id(d.templateId),
  });
  Object.keys(fields).forEach((k) => { if (fields[k] === undefined) delete fields[k]; });
  return { fields, letter, backdropId, backdropSrc };
}

/** Keep the letter. False when the browser refused (storage blocked or full). */
export function saveDesk(owner, s) {
  const ls = store();
  if (!ls) return false;
  const d = {
    v: 2,
    at: Date.now(),
    letter: packLetter(s),
    screen: s.screen, sheetIdx: s.sheetIdx, side: s.side, spell: !!s.spell,
    twText: s.twText, machine: s.machine, twSheet: s.twSheet,
    to: s.to || null, replyTo: s.replyTo || null, templateId: s.templateId || null,
  };
  try { ls.setItem(keyFor(owner), JSON.stringify(d)); return true; } catch (err) { return false; }
}

/** Lay a letter on the desk before the editor opens. */
export function layOnDesk(owner, letter, extra) {
  const { backdropId, backdropSrc, ...fields } = letter;
  const backdrop = backdropSrc ? { id: 'own', src: backdropSrc } : (backdropId ? { id: backdropId } : null);
  return saveDesk(owner, Object.assign({ screen: 3, sheetIdx: 0, side: 'front', twText: '' }, fields, { backdrop }, extra));
}

export function clearDesk(owner) {
  const ls = store();
  try { if (ls) ls.removeItem(keyFor(owner)); } catch (err) { /* storage unavailable: nothing to clear */ }
}

/** Clear every desk on this device — the way out of a letter that cannot be drawn. */
export function clearAllDesks() {
  const ls = store();
  try {
    if (ls) Object.keys(ls).filter((k) => k.startsWith(KEY)).forEach((k) => ls.removeItem(k));
  } catch (err) { /* storage unavailable */ }
}

// The sample letter the editor opens with, word for word.
export const isSample = (s) => s.sheets.length === 1 && SEED_FRONTS.includes(s.sheets[0].front) && s.sheets[0].back === SEED_BACK;

/** Whether somebody has made this letter their own — written, placed or signed. */
export function worthKeeping(s) {
  const typed = (s.twText || '').trim() && s.twText !== SEED_TW;
  const written = s.sheets.some((sh) => (sh.front + sh.back).trim());
  const added = s.polaroids.some((o) => /^media:/.test(o.src || '')) || !!s.signature.src
    || s.stickers.some((k) => k.kind === 'pic') || s.texts.some((b) => b.text.trim());
  if (typed || added) return true;
  if (isSample(s)) return false;
  return written || !!s.stickers.length || !!s.polaroids.length || s.signature.on;
}
