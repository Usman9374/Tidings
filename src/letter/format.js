// Tidings — what a letter is.
//
// One plain, checked shape for a finished (or half-finished) letter, used by
// everything that holds one: the draft on the desk, a post, a private letter, a
// template. packLetter() takes it off the editor's state; readLetter() checks
// anything read back from storage against the design tables in data.js, field by
// field, so a stale or hand-edited record can only ever restore valid choices.
//
// A letter is always copied, never shared: sending, posting or using a template
// packs a new one, so nobody can alter what somebody else has.
//
// Pictures are kept by reference — one of the app's own files by its path, or
// `media:<id>` for one the writer added (store/media.js holds the picture).

import {
  SURFACES, OBJECTS, ENVELOPES, SEAL_CHOICES, STAMPS, POLAROID_SHAPES, SCALE_LIMITS,
  FORMATS, BACKDROPS, DESKS, words,
} from '../data.js';
import { LETTER_FONTS, DEFAULT_FONT } from '../fonts.js';
import { readMarks, fontsIn } from './rich.js';

export const MAX_SHEETS = 50;
export const MAX_TEXT = 20000;
export const MAX_BOX = 1000;        // characters in one text box
export const BOX_WIDTH = [8, 96];   // how wide one may be, in hundredths of the sheet

// A diary is not posted; a letter and a postcard both are.
export const ENVELOPED = { page: true, postcard: true, diary: false };

const list = (v) => (Array.isArray(v) ? v : []);
export const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : undefined);
export const num = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
export const int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : undefined);
export const oneOf = (v, options) => (options.includes(v) ? v : undefined);
const hex = (v) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined);
const lines = (v, max) => [0, 1, 2].map((i) => str(list(v)[i], max) || '');

// A picture that can be kept. Never a blob: or data: URL, which die with the page.
export const keepable = (src) => (typeof src === 'string' && /^(?:(?:uploads|assets)\/[\w./-]+|media:[\w-]+)$/.test(src) ? src : '');

// A letter is a stack of sheets, each written on both sides; a postcard carries
// its address lines on the side they were written on.
export const sheetOf = (front, back) => ({
  front: front || '', back: back || '', addresses: { front: ['', '', ''], back: ['', '', ''] },
});

function sheet(v) {
  if (!v || typeof v !== 'object') return null;
  const a = v.addresses || {};
  const own = {
    front: str(v.front, MAX_TEXT) || '',
    back: str(v.back, MAX_TEXT) || '',
    addresses: { front: lines(a.front, 60), back: lines(a.back, 60) },
  };
  return withMarks(own, v.marks);
}

/** A sheet with these looks on its words. Plain writing has nothing written down. */
export function withMarks(sh, marks) {
  const next = Object.assign({}, sh);
  delete next.marks;
  const m = {};
  ['front', 'back'].forEach((side) => { const own = readMarks(marks && marks[side], sh[side]); if (own.length) m[side] = own; });
  return Object.keys(m).length ? Object.assign(next, { marks: m }) : next;
}

/** The looks on one side of a sheet. */
export const marksOf = (sh, side) => (sh.marks && sh.marks[side]) || [];

// Where a sticker or polaroid sits. Ids are shared by both kinds and must stay unique.
// A sticker is on the side it was stuck to. Only the back is written down: the
// front is where everything was before a letter had two sides to put things on.
const sided = (o, v) => (v.side === 'back' ? Object.assign(o, { side: 'back' }) : o);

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

/** Check a letter read back from storage. Null when there is no letter in it. */
export function readLetter(d) {
  if (!d || typeof d !== 'object') return null;
  const sheets = list(d.sheets).slice(0, MAX_SHEETS).map(sheet).filter(Boolean);
  if (!sheets.length) return null;

  const medium = oneOf(d.medium, Object.keys(SURFACES)) || 'diary';
  const papers = SURFACES[medium].map((p) => p.id);
  const ids = new Set();
  const stickers = list(d.stickers).filter((k) => k && typeof k === 'object' && (OBJECTS[k.kind] || (k.kind === 'pic' && keepable(k.src)))).map((k) => {
    const p = placed(k, ids);
    if (p && k.kind === 'pic') {
      return Object.assign(sided(p, k), {
        kind: 'pic', src: k.src, aspect: num(k.aspect, 0.1, 10, 1), w: num(k.w, 3, 60, 16), title: str(k.title, 60) || 'Sticker',
      }, k.lib === true ? { lib: true } : {}, k.cut === true ? { cut: true } : {}, k.mode === 'shadow' || k.mode === 'outline' ? { mode: k.mode } : {});
    }
    return p && Object.assign(sided(p, k), { kind: k.kind }, k.mode === 'shadow' || k.mode === 'outline' ? { mode: k.mode } : {});
  }).filter(Boolean);
  const polaroids = list(d.polaroids).filter((o) => o && typeof o === 'object' && POLAROID_SHAPES[o.shape]).map((o) => {
    const p = placed(o, ids);
    return p && Object.assign(sided(p, o), { shape: o.shape, caption: str(o.caption, 30) || '', src: keepable(o.src) });
  }).filter(Boolean);
  const fontIds = LETTER_FONTS.map((f) => f.id);
  // a text box lies on the one sheet it was put on
  const texts = list(d.texts).slice(0, 200).filter((b) => b && typeof b === 'object' && str(b.text, MAX_BOX) && b.text.trim()).map((b) => {
    const p = placed(b, ids);
    const text = str(b.text, MAX_BOX);
    return p && Object.assign(sided(p, b), {
      sheet: int(b.sheet, 0, sheets.length - 1) || 0, w: num(b.w, BOX_WIDTH[0], BOX_WIDTH[1], 40),
      fontId: oneOf(b.fontId, fontIds) || DEFAULT_FONT, text, marks: readMarks(b.marks, text),
    });
  }).filter(Boolean);
  const country = oneOf(d.country, Object.keys(STAMPS)) || 'JAPAN';
  const sig = d.signature || {};
  const pm = d.postmark || {};

  return {
    medium,
    paperId: oneOf(d.paperId, papers) || papers[0],
    sheets,
    fontId: oneOf(d.fontId, fontIds) || DEFAULT_FONT,
    format: oneOf(d.format, FORMATS) || FORMATS[0],
    stickers,
    stickerMode: oneOf(d.stickerMode, ['shadow', 'outline']) || 'shadow',
    polaroids,
    texts,
    signature: { on: sig.on === true, src: keepable(sig.src) },
    envId: oneOf(d.envId, ['none'].concat(ENVELOPES.map((e) => e.id))) || 'cream-open',
    envAddress: lines(d.envAddress, 40),
    envColour: hex(d.envColour) || '#efece7',
    seal: oneOf(d.seal, SEAL_CHOICES) || 'sealSun',
    country,
    stampIdx: int(d.stampIdx, 0, STAMPS[country].length - 1) || 0,
    postmark: { seed: int(pm.seed, 1, 1000) || 7, rot: num(pm.rot, -30, 30, -9) },
    desk: hex(d.desk) || DESKS[0],
    backdropId: oneOf(d.backdropId, BACKDROPS.map((b) => b.id)) || null,
    backdropSrc: /^media:/.test(d.backdropSrc || '') ? keepable(d.backdropSrc) : '',
  };
}

/** The letter in the editor's state, as a record of its own. */
export function packLetter(s) {
  return readLetter(JSON.parse(JSON.stringify({
    medium: s.medium, paperId: s.paperId, sheets: s.sheets, fontId: s.fontId, format: s.format,
    stickers: s.stickers, stickerMode: s.stickerMode, polaroids: s.polaroids, texts: s.texts, signature: s.signature,
    envId: s.envId, envAddress: s.envAddress, envColour: s.envColour, seal: s.seal,
    country: s.country, stampIdx: s.stampIdx, postmark: s.postmark, desk: s.desk,
    backdropId: s.backdrop && s.backdrop.id !== 'own' ? s.backdrop.id : null,
    backdropSrc: s.backdrop && s.backdrop.id === 'own' ? s.backdrop.src : '',
  })));
}

/** The counters the editor needs to carry on placing things on a letter. */
export function counters(letter) {
  const all = letter.stickers.concat(letter.polaroids, letter.texts);
  return { nextId: Math.max(20, ...all.map((o) => o.id + 1)), zTop: Math.max(4, ...all.map((o) => o.z)) };
}

export const copyLetter = (letter) => readLetter(JSON.parse(JSON.stringify(letter)));

/** An unwritten letter in the app's own choices, with any of them overridden. */
export const blankLetter = (over) => readLetter(Object.assign({ medium: 'page', paperId: 'starsruled', sheets: [sheetOf()] }, over));

/** What is stuck to one side of it. */
export const onSide = (things, side) => things.filter((o) => (o.side || 'front') === side);

/** The text boxes on one side of one sheet. */
export const boxesOn = (texts, i, side) => onSide(texts, side).filter((b) => b.sheet === i);

/** Whether turning this sheet over finds only bare paper. A postcard always has its address. */
export const nothingOnBack = (l, i = 0) => l.medium !== 'postcard' && !l.sheets[i].back.trim() && !onSide(l.stickers, 'back').length && !onSide(l.polaroids, 'back').length && !boxesOn(l.texts, i, 'back').length;

/** Every word in it, in reading order. */
export const letterText = (l) => l.sheets.flatMap((sh, i) => ['front', 'back'].flatMap((side) => [sh[side]].concat(boxesOn(l.texts, i, side).map((b) => b.text)))).map((t) => t.trim()).filter(Boolean).join('\n\n');

export const letterWords = (l) => l.sheets.reduce((n, sh) => n + words(sh.front) + words(sh.back), 0);

/** Its opening words, for a list or a search result. */
export function excerpt(l, max = 90) {
  const t = letterText(l).replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  return t.slice(0, max).replace(/\s+\S*$/, '') + '…';
}

/** The pictures the writer added, which have to travel with the letter. */
export const mediaIn = (l) => [l.signature.src, l.backdropSrc].concat(l.polaroids.map((o) => o.src), l.stickers.map((k) => k.src)).filter((s) => /^media:/.test(s || ''));

export const KIND_NAME = { page: 'letter', postcard: 'postcard', diary: 'diary page', note: 'note' };

/** Every hand it is written in, so they can all be fetched before it is shown. */
export const fontsOf = (l) => Array.from(new Set([l.fontId].concat(
  l.sheets.flatMap((sh) => fontsIn(marksOf(sh, 'front')).concat(fontsIn(marksOf(sh, 'back')))),
  l.texts.flatMap((b) => [b.fontId].concat(fontsIn(b.marks))),
)));
