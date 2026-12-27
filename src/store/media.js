// Tidings — pictures people add: polaroid photos, signatures, backdrops and
// profile pictures.
//
// They are too big for localStorage, so each is shrunk and kept in IndexedDB,
// and everything else refers to it as `media:<id>`. add() is immediate — the
// picture can be shown at once — while the shrinking and saving happen behind
// it. When Firebase arrives this file becomes Storage uploads and nothing else
// has to change.

import { useSyncExternalStore } from 'react';
import { R } from '../assets.js';

const DB = 'tidings.media';
const STORE = 'pictures';
const MAX_SIDE = 1600;

const urls = new Map();     // id → object URL, once in hand
const asked = new Set();    // ids already being fetched
const missing = new Set();  // ids that turned out not to be there
const waiting = new Set();  // saves still under way
const listeners = new Set();
let version = 0;

const changed = () => { version += 1; listeners.forEach((fn) => fn()); };
export const subscribeMedia = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

let opening = null;
function open() {
  if (!opening) {
    opening = new Promise((resolve, reject) => {
      const rq = window.indexedDB.open(DB, 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore(STORE, { keyPath: 'id' });
      rq.onsuccess = () => resolve(rq.result);
      rq.onerror = () => reject(rq.error);
    });
    opening.catch(() => { opening = null; });
  }
  return opening;
}

function run(mode, fn) {
  return open().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const rq = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(rq && rq.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }));
}

// Big photographs are brought down to a sensible size; anything with
// transparency (a signature) stays a PNG so the paper shows through it.
async function shrink(file) {
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') return file;
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  if (k === 1 && file.size < 400000) { bmp.close(); return file; }
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  const type = file.type === 'image/png' || file.type === 'image/webp' ? 'image/png' : 'image/jpeg';
  const out = await new Promise((resolve) => { c.toBlob(resolve, type, 0.86); });
  return out && out.size < file.size ? out : file;
}

/** Take a picture in. Returns its reference straight away. */
export function addPicture(file) {
  const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  urls.set(id, URL.createObjectURL(file));
  const save = shrink(file).catch(() => file)
    .then((blob) => run('readwrite', (st) => st.put({ id, blob, at: Date.now() })))
    .catch((err) => { console.warn('That picture could not be kept on this device:', err); });
  waiting.add(save);
  save.finally(() => waiting.delete(save));
  return 'media:' + id;
}

/** Resolves once every picture taken in so far is safely kept. */
export const picturesKept = () => Promise.all(Array.from(waiting));

function fetchPicture(id) {
  if (asked.has(id)) return;
  asked.add(id);
  run('readonly', (st) => st.get(id)).then((row) => {
    if (row && row.blob) urls.set(id, URL.createObjectURL(row.blob));
    else missing.add(id);
    changed();
  }).catch(() => { missing.add(id); changed(); });
}

/**
 * Where a picture can be shown from right now: the app's own files at once, an
 * added picture as soon as it has been read ('' until then, and then whoever
 * uses useMedia() draws again).
 */
export function pic(src) {
  if (!src || !src.startsWith('media:')) return R(src);
  const id = src.slice(6);
  if (urls.has(id)) return urls.get(id);
  if (!missing.has(id)) fetchPicture(id);
  return '';
}

export const useMedia = () => useSyncExternalStore(subscribeMedia, () => version);

/** Let go of pictures nothing refers to any more. Recent ones are left alone. */
export function sweepPictures(used) {
  const keep = new Set(used.map((s) => s.slice(6)));
  const old = Date.now() - 24 * 3600 * 1000;
  return run('readwrite', (st) => {
    const rq = st.openCursor();
    rq.onsuccess = () => {
      const cur = rq.result;
      if (!cur) return;
      if (!keep.has(cur.value.id) && cur.value.at < old) cur.delete();
      cur.continue();
    };
    return rq;
  }).catch(() => {});
}

/** The picture's address once it has been read; '' if it is not on this device. */
export function loadPicture(src) {
  const now = pic(src);
  if (now || !src || !src.startsWith('media:') || missing.has(src.slice(6))) return Promise.resolve(now);
  return new Promise((resolve) => {
    const stop = subscribeMedia(() => {
      const url = pic(src);
      if (url || missing.has(src.slice(6))) { stop(); resolve(url); }
    });
  });
}
