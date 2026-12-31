// Tidings — the background remover, off the page's own thread.
//
// U²-Netp, a small model that finds what a picture is of (Apache-2.0,
// github.com/xuebinqin/U-2-Net), run on the device with onnxruntime-web. No
// picture is ever sent anywhere: only the model is fetched, once, from this site.

import * as ort from 'onnxruntime-web/wasm';
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { isCut, plainGround, plainMask, resize, snap, tidy, kept, apply } from './mask.js';

ort.env.wasm.wasmPaths = { wasm };
ort.env.wasm.numThreads = 1;

const SIDE = 320;
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

let session = null;
function model() {
  if (!session) {
    session = ort.InferenceSession.create(import.meta.env.BASE_URL + 'assets/models/u2netp.onnx', { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
    session.catch(() => { session = null; });
  }
  return session;
}

// What the model sees in one part of the picture, as a mask the size of that part.
async function look(net, bmp, box) {
  const c = new OffscreenCanvas(SIDE, SIDE);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff';
  g.fillRect(0, 0, SIDE, SIDE);
  g.imageSmoothingQuality = 'high';
  g.drawImage(bmp, box.x, box.y, box.w, box.h, 0, 0, SIDE, SIDE);
  const { data } = g.getImageData(0, 0, SIDE, SIDE);
  let top = 1;
  for (let i = 0; i < data.length; i += 4) top = Math.max(top, data[i], data[i + 1], data[i + 2]);
  const N = SIDE * SIDE;
  const x = new Float32Array(3 * N);
  for (let i = 0; i < N; i += 1) for (let k = 0; k < 3; k += 1) x[k * N + i] = (data[i * 4 + k] / top - MEAN[k]) / STD[k];
  const out = await net.run({ [net.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, SIDE, SIDE]) });
  const m = Float32Array.from(out[net.outputNames[0]].data);
  let lo = Infinity;
  let hi = -Infinity;
  m.forEach((v) => { if (v < lo) lo = v; if (v > hi) hi = v; });
  if (hi > 0.2) for (let i = 0; i < m.length; i += 1) m[i] = (m[i] - lo) / (hi - lo || 1);
  return resize(m, SIDE, SIDE, box.w, box.h);
}

function reach(m, w, h) {
  let l = w; let t = h; let r = -1; let b = -1;
  for (let i = 0; i < m.length; i += 1) if (m[i] > 0.4) { const x = i % w; const y = (i / w) | 0; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  if (r < 0) return null;
  const px = Math.round((r - l) * 0.14 + 8);
  const py = Math.round((b - t) * 0.14 + 8);
  l = Math.max(0, l - px); t = Math.max(0, t - py); r = Math.min(w - 1, r + px); b = Math.min(h - 1, b + py);
  return { x: l, y: t, w: r - l + 1, h: b - t + 1 };
}

async function cut(bmp, say) {
  const w = bmp.width;
  const h = bmp.height;
  const g = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
  g.drawImage(bmp, 0, 0);
  const img = g.getImageData(0, 0, w, h);
  if (isCut(img)) return { img, already: true };
  say('model');
  const net = await model();
  say('cutting');
  let seen = await look(net, bmp, { x: 0, y: 0, w, h });
  const ground = plainGround(img);
  let mask;
  if (ground) {
    mask = plainMask(img, ground, seen);
  } else {
    // a second, closer look at the part the subject is in
    const box = reach(seen, w, h);
    if (box && box.w * box.h < w * h * 0.72) {
      const near = await look(net, bmp, box);
      const m = new Float32Array(w * h);
      for (let y = 0; y < box.h; y += 1) m.set(near.subarray(y * box.w, (y + 1) * box.w), (y + box.y) * w + box.x);
      seen = m;
    }
    mask = tidy(snap(img, seen, Math.max(2, Math.round(Math.max(w, h) / 160))), w, h);
  }
  const part = kept(mask);
  if (part < 0.004 || part > 0.985) return { none: true };
  return { img: apply(img, mask) };
}

self.onmessage = async (e) => {
  const { id, bmp } = e.data;
  try {
    const r = await cut(bmp, (step) => self.postMessage({ id, step }));
    self.postMessage(Object.assign({ id, done: true }, r), r.img ? [r.img.data.buffer] : []);
  } catch (err) {
    self.postMessage({ id, error: String((err && err.message) || err) });
  } finally { bmp.close(); }
};
