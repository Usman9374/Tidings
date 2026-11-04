// Tidings — the letter kept on this device.
//
// The writing autosaves to localStorage, so a refresh or a closed tab no longer
// loses it. Only plain data is kept: pictures the writer added themselves — their
// photos, a signature image, an own backdrop — live in blob: URLs that die with
// the page, so they are left out (the seed photograph, a path, survives).
//
// Everything read back is checked against the design tables in data.js, field by
// field, so a stale or hand-edited draft can only ever restore valid choices; a
// field that fails is dropped and the app's own default stands in. loadDraft()
// only reads — React's StrictMode constructs the app twice.

import {
  SURFACES, OBJECTS, ENVELOPES, SEAL_CHOICES, STAMPS, POLAROID_SHAPES, SCALE_LIMITS,
  FORMATS, MACHINES, MACHINE_SHEETS, BACKDROPS,
} from './data';
import { LETTER_FONTS } from './fonts';

const KEY = 'tidings.draft.v1';
const MAX_SHEETS = 50;
const MAX_TEXT = 20000;

// The state fields a draft carries. A change to any of them schedules a save.
const SAVED = [
  'screen', 'medium', 'paperId', 'sheets', 'sheetIdx', 'side', 'fontId', 'format', 'stickers',
  'stickerMode', 'polaroids', 'signature', 'spell', 'envId', 'envAddress', 'envColour', 'seal',
  'country', 'stampIdx', 'desk', 'backdrop', 'twText', 'machine', 'twSheet',
];

export const draftChanged = (a, b) => SAVED.some((k) => a[k] !== b[k]);

// Private windows and locked-down browsers can refuse storage outright.
const store = () => { try { return window.localStorage; } catch (err) { return null; } };

const list = (v) => (Array.isArray(v) ? v : []);
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : undefined);
const num = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : undefined);
const oneOf = (v, options) => (options.includes(v) ? v : undefined);
const hex = (v) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined);
const lines = (v, max) => [0, 1, 2].map((i) => str(list(v)[i], max) || '');
// A picture that can be kept: one of the app's own, by its path. Never a blob: or data: URL.
const keepable = (src) => (typeof src === 'string' && /^(?:uploads|assets)\/[\w./-]+$/.test(src) ? src : '');

function sheet(v) {
  if (!v || typeof v !== 'object') return null;
  const a = v.addresses || {};
  return {
    front: str(v.front, MAX_TEXT) || '',
    back: str(v.back, MAX_TEXT) || '',
    addresses: { front: lines(a.front, 60), back: lines(a.back, 60) },
  };
}

// Where a sticker or polaroid sits. Ids are shared by both kinds and must stay unique.
function placed(v, ids) {
  if (!Number.isInteger(v.id) || v.id < 1 || ids.has(v.id)) return null;
  ids.add(v.id);
  return {
    id: v.id,
    x: num(v.x, -5, 105, 50),
    y: num(v.y, -5, 105, 50),
    rot: num(v.rot, -180, 180, 0),
    scale: num(v.scale, SCALE_LIMITS[0], SCALE_LIMITS[1], 1),
    z: int(v.z, 0, 1e6) || 0,
  };
}

/** The kept letter as state fields, plus the preset backdrop to re-apply — or null. */
export function loadDraft() {
  const ls = store();
  let d = null;
  try { d = JSON.parse((ls && ls.getItem(KEY)) || 'null'); } catch (err) { return null; }
  if (!d || typeof d !== 'object' || d.v !== 1) return null;

  const sheets = list(d.sheets).slice(0, MAX_SHEETS).map(sheet).filter(Boolean);
  if (!sheets.length) return null;

  const medium = oneOf(d.medium, Object.keys(SURFACES)) || 'diary';
  const papers = SURFACES[medium].map((p) => p.id);
  let screen = int(d.screen, 1, 7) || 1;
  if (screen === 4 && medium === 'diary') screen = 3; // a diary is never enveloped

  const ids = new Set();
  const stickers = list(d.stickers).filter((k) => k && typeof k === 'object' && OBJECTS[k.kind]).map((k) => {
    const p = placed(k, ids);
    return p && Object.assign(p, { kind: k.kind }, k.mode === 'shadow' || k.mode === 'outline' ? { mode: k.mode } : {});
  }).filter(Boolean);
  const polaroids = list(d.polaroids).filter((o) => o && typeof o === 'object' && POLAROID_SHAPES[o.shape]).map((o) => {
    const p = placed(o, ids);
    return p && Object.assign(p, { shape: o.shape, caption: str(o.caption, 30) || '', src: keepable(o.src) });
  }).filter(Boolean);
  const zs = stickers.concat(polaroids).map((o) => o.z);

  const country = oneOf(d.country, Object.keys(STAMPS));
  const fields = {
    screen,
    medium,
    paperId: oneOf(d.paperId, papers) || papers[0],
    sheets,
    sheetIdx: int(d.sheetIdx, 0, sheets.length - 1) || 0,
    // the reader always starts at the front of the sheet
    side: screen === 5 ? 'front' : (oneOf(d.side, ['front', 'back']) || 'front'),
    fontId: oneOf(d.fontId, LETTER_FONTS.map((f) => f.id)),
    format: oneOf(d.format, FORMATS),
    stickers,
    stickerMode: oneOf(d.stickerMode, ['shadow', 'outline']),
    polaroids,
    signature: { on: d.signatureOn === true, src: '' },
    spell: typeof d.spell === 'boolean' ? d.spell : undefined,
    envId: oneOf(d.envId, ['none'].concat(ENVELOPES.map((e) => e.id))),
    envAddress: lines(d.envAddress, 40),
    envColour: hex(d.envColour),
    seal: oneOf(d.seal, SEAL_CHOICES),
    country,
    stampIdx: country ? int(d.stampIdx, 0, STAMPS[country].length - 1) : undefined,
    desk: hex(d.desk),
    twText: str(d.twText, MAX_TEXT),
    machine: oneOf(d.machine, Object.keys(MACHINES)),
    twSheet: int(d.twSheet, 0, MACHINE_SHEETS.length - 1),
    nextId: Math.max(20, ...Array.from(ids).map((id) => id + 1)),
    zTop: Math.max(4, ...zs),
  };
  Object.keys(fields).forEach((k) => { if (fields[k] === undefined) delete fields[k]; });
  return { fields, backdropId: oneOf(d.backdropId, BACKDROPS.map((b) => b.id)) || null };
}

/** Keep the letter. False when the browser refused (storage blocked or full). */
export function saveDraft(s) {
  const ls = store();
  if (!ls) return false;
  const d = {
    v: 1,
    at: Date.now(),
    screen: s.screen,
    medium: s.medium,
    paperId: s.paperId,
    sheets: s.sheets,
    sheetIdx: s.sheetIdx,
    side: s.side,
    fontId: s.fontId,
    format: s.format,
    stickers: s.stickers.map(({ id, kind, x, y, rot, scale, z, mode }) => ({ id, kind, x, y, rot, scale, z, mode })),
    stickerMode: s.stickerMode,
    polaroids: s.polaroids.map(({ id, shape, x, y, rot, scale, z, caption, src }) => ({ id, shape, x, y, rot, scale, z, caption, src: keepable(src) })),
    signatureOn: !!s.signature.on,
    spell: !!s.spell,
    envId: s.envId,
    envAddress: s.envAddress,
    envColour: s.envColour,
    seal: s.seal,
    country: s.country,
    stampIdx: s.stampIdx,
    desk: s.desk,
    backdropId: s.backdrop && s.backdrop.id !== 'own' ? s.backdrop.id : null,
    twText: s.twText,
    machine: s.machine,
    twSheet: s.twSheet,
  };
  try { ls.setItem(KEY, JSON.stringify(d)); return true; } catch (err) { return false; }
}

export function clearDraft() {
  const ls = store();
  try { if (ls) ls.removeItem(KEY); } catch (err) { /* storage unavailable: nothing to clear */ }
}
