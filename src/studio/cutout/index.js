// Tidings — pictures on their way to becoming stickers.
//
// Reading a file in, taking its background off (worker.js), and trimming what is
// left to its own edges. Everything comes out as a picture that can be kept.

import { bounds } from './mask.js';

export const ACCEPT = 'image/png,image/jpeg,image/webp';
const SIDE = 1200;             // plenty for a sticker at its biggest, and quick to work on
const HEAVY = 30 * 1024 * 1024;

export class NotAPicture extends Error {}

/** A picture file opened, the right way up and no bigger than it needs to be. */
export async function openPicture(file) {
  if (!file) throw new NotAPicture('No picture was chosen.');
  if (file.type && !ACCEPT.split(',').includes(file.type)) throw new NotAPicture('Use a PNG, JPG or WEBP picture.');
  if (file.size > HEAVY) throw new NotAPicture('That picture is over 30 MB. Try a smaller copy.');
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (err) { throw new NotAPicture('That file couldn’t be opened as a picture.'); }
  const k = Math.min(1, SIDE / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c;
}

const blobOf = (c) => new Promise((ok, no) => { c.toBlob((b) => (b ? ok(b) : no(new Error('empty'))), 'image/png'); });

/** A canvas trimmed to what shows on it, as { blob, w, h } — null if nothing does. */
export async function trimmed(c) {
  const img = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
  const b = bounds(img);
  if (!b) return null;
  const out = document.createElement('canvas');
  out.width = b.w;
  out.height = b.h;
  out.getContext('2d').drawImage(c, -b.x, -b.y);
  return { blob: await blobOf(out), w: b.w, h: b.h };
}

let worker = null;
let seq = 0;
const jobs = new Map();
function hand() {
  if (worker) return worker;
  worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = (e) => {
    const job = jobs.get(e.data.id);
    if (!job) return;
    if (e.data.step) { job.say(e.data.step); return; }
    jobs.delete(e.data.id);
    if (e.data.error) job.no(new Error(e.data.error)); else job.ok(e.data);
  };
  // it could not even start: say so, and begin afresh next time
  worker.onerror = () => { jobs.forEach((j) => j.no(new Error('worker'))); jobs.clear(); worker.terminate(); worker = null; };
  return worker;
}

/**
 * Take the background off. `say` hears 'model' while the remover is being
 * fetched and 'cutting' once it is at work. Resolves to { blob, w, h, already },
 * or { none: true } when nothing in the picture stands apart from the rest.
 */
export async function removeBackground(canvas, say = () => {}) {
  const bmp = await createImageBitmap(canvas);
  const id = seq += 1;
  const r = await new Promise((ok, no) => { jobs.set(id, { ok, no, say }); hand().postMessage({ id, bmp }, [bmp]); });
  if (r.none) return { none: true };
  const c = document.createElement('canvas');
  c.width = r.img.width;
  c.height = r.img.height;
  c.getContext('2d').putImageData(r.img, 0, 0);
  const out = await trimmed(c);
  return out ? Object.assign(out, { already: !!r.already }) : { none: true };
}
