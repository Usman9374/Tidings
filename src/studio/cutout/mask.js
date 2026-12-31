// Tidings — cutting a picture out of its background: the arithmetic.
//
// Plain functions on arrays, so they run in the worker and in a test alike.
// A mask is one number a pixel, 0 (background) to 1 (keep).

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Whether a picture has been cut out already: clear pixels around its edge. */
export function isCut({ data, width: w, height: h }) {
  let clear = 0;
  let n = 0;
  const at = (x, y) => { n += 1; if (data[(y * w + x) * 4 + 3] < 128) clear += 1; };
  for (let x = 0; x < w; x += 1) { at(x, 0); at(x, h - 1); }
  for (let y = 0; y < h; y += 1) { at(0, y); at(w - 1, y); }
  return clear / n > 0.4;
}

/** The one colour a picture stands on, or null if its edge is not all one colour. */
export function plainGround({ data, width: w, height: h }) {
  const px = [];
  const at = (x, y) => { const i = (y * w + x) * 4; px.push([data[i], data[i + 1], data[i + 2]]); };
  for (let x = 0; x < w; x += 1) { at(x, 0); at(x, h - 1); }
  for (let y = 0; y < h; y += 1) { at(0, y); at(w - 1, y); }
  const mid = [0, 1, 2].map((c) => px.map((p) => p[c]).sort((a, b) => a - b)[px.length >> 1]);
  const near = px.filter((p) => Math.max(Math.abs(p[0] - mid[0]), Math.abs(p[1] - mid[1]), Math.abs(p[2] - mid[2])) < 16).length;
  return near / px.length > 0.94 ? mid : null;
}

// Every patch of touching pixels that pass, as a label a pixel and a size a label.
function patches(w, h, passes) {
  const label = new Int32Array(w * h);
  const sizes = [0];
  const edge = [false];
  const stack = new Int32Array(w * h);
  for (let s = 0; s < w * h; s += 1) {
    if (label[s] || !passes(s)) continue;
    const id = sizes.length;
    let top = 0;
    let size = 0;
    let touches = false;
    stack[top++] = s; label[s] = id;
    while (top) {
      const i = stack[--top];
      const x = i % w;
      size += 1;
      if (x === 0 || x === w - 1 || i < w || i >= w * (h - 1)) touches = true;
      if (x > 0 && !label[i - 1] && passes(i - 1)) { label[i - 1] = id; stack[top++] = i - 1; }
      if (x < w - 1 && !label[i + 1] && passes(i + 1)) { label[i + 1] = id; stack[top++] = i + 1; }
      if (i >= w && !label[i - w] && passes(i - w)) { label[i - w] = id; stack[top++] = i - w; }
      if (i < w * (h - 1) && !label[i + w] && passes(i + w)) { label[i + w] = id; stack[top++] = i + w; }
    }
    sizes.push(size);
    edge.push(touches);
  }
  return { label, sizes, edge };
}

/**
 * A picture on one plain colour. The colour goes wherever it can be reached from
 * the edge — so the white of an eye stays — and `seen`, what the model thought
 * was the subject, decides about closed-in gaps and the shadow on the ground.
 */
export function plainMask(img, ground, seen) {
  const { data, width: w, height: h } = img;
  const off = new Float32Array(w * h);
  for (let i = 0; i < w * h; i += 1) {
    const r = data[i * 4] - ground[0];
    const g = data[i * 4 + 1] - ground[1];
    const b = data[i * 4 + 2] - ground[2];
    off[i] = Math.max(Math.abs(r), Math.abs(g), Math.abs(b));
    // a shadow is the ground, only darker: the same amount off every channel
    if (seen && seen[i] < 0.25 && r <= 0 && g <= 0 && b <= 0 && off[i] < 110 && Math.max(r, g, b) - Math.min(r, g, b) < 16) off[i] *= 0.12;
  }
  const { label, sizes, edge } = patches(w, h, (i) => off[i] < 20);
  const seenIn = new Float64Array(sizes.length);
  if (seen) for (let i = 0; i < w * h; i += 1) seenIn[label[i]] += seen[i];
  const goes = sizes.map((n, id) => id > 0 && (edge[id] || (seen && n > w * h * 0.0004 && seenIn[id] / n < 0.35)));
  const out = new Float32Array(w * h);
  for (let i = 0; i < w * h; i += 1) out[i] = goes[label[i]] ? 0 : 1;
  // along the cut, a pixel is as solid as it is unlike the ground
  const soft = out.slice();
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      if (!out[i]) continue;
      const by = (x > 0 && !out[i - 1]) || (x < w - 1 && !out[i + 1]) || (y > 0 && !out[i - w]) || (y < h - 1 && !out[i + w]);
      if (by) soft[i] = clamp((off[i] - 12) / 90, 0, 1);
    }
  }
  return soft;
}

/** A mask made bigger or smaller, smoothly. */
export function resize(m, w, h, W, H) {
  const out = new Float32Array(W * H);
  for (let y = 0; y < H; y += 1) {
    const fy = clamp(((y + 0.5) * h) / H - 0.5, 0, h - 1);
    const y0 = Math.floor(fy);
    const y1 = Math.min(h - 1, y0 + 1);
    for (let x = 0; x < W; x += 1) {
      const fx = clamp(((x + 0.5) * w) / W - 0.5, 0, w - 1);
      const x0 = Math.floor(fx);
      const x1 = Math.min(w - 1, x0 + 1);
      const a = m[y0 * w + x0] + (m[y0 * w + x1] - m[y0 * w + x0]) * (fx - x0);
      const b = m[y1 * w + x0] + (m[y1 * w + x1] - m[y1 * w + x0]) * (fx - x0);
      out[y * W + x] = a + (b - a) * (fy - y0);
    }
  }
  return out;
}

// The mean of the square around each pixel, in two passes.
function blur(src, w, h, r) {
  const t = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y += 1) {
    let sum = 0;
    let n = 0;
    for (let x = -r; x < w; x += 1) {
      if (x + r < w) { sum += src[y * w + x + r]; n += 1; }
      if (x - r - 1 >= 0) { sum -= src[y * w + x - r - 1]; n -= 1; }
      if (x >= 0) t[y * w + x] = sum / n;
    }
  }
  for (let x = 0; x < w; x += 1) {
    let sum = 0;
    let n = 0;
    for (let y = -r; y < h; y += 1) {
      if (y + r < h) { sum += t[(y + r) * w + x]; n += 1; }
      if (y - r - 1 >= 0) { sum -= t[(y - r - 1) * w + x]; n -= 1; }
      if (y >= 0) out[y * w + x] = sum / n;
    }
  }
  return out;
}

/** The model draws a soft, small outline; this pulls it onto the picture's own edges (a guided filter). */
export function snap(img, mask, r) {
  const { data, width: w, height: h } = img;
  const N = w * h;
  const I = new Float32Array(N);
  for (let i = 0; i < N; i += 1) I[i] = (data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114) / 255;
  const mul = (a, b) => { const o = new Float32Array(N); for (let i = 0; i < N; i += 1) o[i] = a[i] * b[i]; return o; };
  const mI = blur(I, w, h, r);
  const mP = blur(mask, w, h, r);
  const cIP = blur(mul(I, mask), w, h, r);
  const cII = blur(mul(I, I), w, h, r);
  const a = new Float32Array(N);
  const b = new Float32Array(N);
  for (let i = 0; i < N; i += 1) {
    a[i] = (cIP[i] - mI[i] * mP[i]) / (cII[i] - mI[i] * mI[i] + 0.0008);
    b[i] = mP[i] - a[i] * mI[i];
  }
  const mA = blur(a, w, h, r);
  const mB = blur(b, w, h, r);
  const out = new Float32Array(N);
  for (let i = 0; i < N; i += 1) {
    // sure of itself, the model is taken at its word; the filter only settles the outline
    const g = clamp((mA[i] * I[i] + mB[i] - 0.22) / 0.56, 0, 1);
    out[i] = mask[i] > 0.97 ? Math.max(g, 0.98) : (mask[i] < 0.03 ? 0 : g);
  }
  return out;
}

/** Only the subject: specks and stray islands go, and pinholes in it are filled. */
export function tidy(mask, w, h) {
  const on = patches(w, h, (i) => mask[i] > 0.35);
  const big = Math.max(...on.sizes);
  const holes = patches(w, h, (i) => mask[i] <= 0.35);
  for (let i = 0; i < w * h; i += 1) {
    if (on.label[i] ? on.sizes[on.label[i]] < big * 0.04 : false) mask[i] = 0;
    else if (holes.label[i] && !holes.edge[holes.label[i]] && holes.sizes[holes.label[i]] < w * h * 0.0004) mask[i] = 1;
  }
  return mask;
}

/** How much of the picture is kept, 0 to 1. */
export const kept = (mask) => { let n = 0; for (let i = 0; i < mask.length; i += 1) n += mask[i]; return n / mask.length; };

/**
 * Put the mask on the picture, in place. A pixel on the outline is half ground,
 * which is what leaves a pale rim around a bad cut-out; it takes the colour of
 * the solid picture beside it instead.
 */
export function apply(img, mask) {
  const { data, width: w, height: h } = img;
  const solid = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i += 1) solid[i] = mask[i] > 0.96 ? 1 : 0;
  // the outermost solid pixels have usually caught a little of the ground too
  const core = solid.slice();
  for (let i = w; i < w * (h - 1); i += 1) {
    const x = i % w;
    if (solid[i] && ((x > 0 && !solid[i - 1]) || (x < w - 1 && !solid[i + 1]) || !solid[i - w] || !solid[i + w])) core[i] = 0;
  }
  let have = core;
  for (let round = 0; round < 7; round += 1) {
    const next = have.slice();
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = y * w + x;
        if (have[i] || mask[i] <= 0) continue;
        let r = 0; let g = 0; let b = 0; let n = 0;
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            const X = x + dx; const Y = y + dy;
            if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
            const k = Y * w + X;
            if (!have[k]) continue;
            r += data[k * 4]; g += data[k * 4 + 1]; b += data[k * 4 + 2]; n += 1;
          }
        }
        if (!n) continue;
        const t = solid[i] ? 0.5 : 1;
        data[i * 4] += (r / n - data[i * 4]) * t;
        data[i * 4 + 1] += (g / n - data[i * 4 + 1]) * t;
        data[i * 4 + 2] += (b / n - data[i * 4 + 2]) * t;
        next[i] = 1;
      }
    }
    have = next;
  }
  for (let i = 0; i < w * h; i += 1) data[i * 4 + 3] = Math.round(data[i * 4 + 3] * mask[i]);
  return img;
}

/** The box around everything that shows, or null when nothing does. */
export function bounds({ data, width: w, height: h }, over = 10) {
  let l = w; let t = h; let r = -1; let b = -1;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (data[(y * w + x) * 4 + 3] <= over) continue;
      if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y;
    }
  }
  return r < 0 ? null : { x: l, y: t, w: r - l + 1, h: b - t + 1 };
}
