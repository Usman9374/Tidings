// Tidings — motion.
//
// Every animation in the app lives here, framework-free, so it drops straight
// into the Vite project (src/motion.js) and is called from App's lifecycle the
// same way the Design Component calls it.
//
// Rules it keeps:
// • Web Animations only (element.animate). Nothing here writes a style React
//   owns, so an animation can never leave the state machine out of step. The
//   one exception is the individual `rotate` / `translate` properties and a few
//   --custom properties, which no component sets.
// • Entrances use fill:'backwards' (hold the first frame through a delay, then
//   let go); exits that precede an unmount use 'forwards'. reset() clears both.
// • Every sequence resolves even when motion is off, so flows never wait on it.
// • level 1 = full, 0.5 = calm (shorter, smaller, no idle loops, no tilt), 0 = off.
//   prefers-reduced-motion caps the level at calm.
//
// Copied verbatim from the Claude Design export (Tidings motion design/lib/motion.js).
// Every number, curve and keyframe is the design's own. Three engine-only edits,
// each marked "port:", keep it honest inside React: the depth loop sleeps once it
// settles, release() leaves the typewriter carriage alone, and a sheet's swap can
// refuse (return false) when the reader has already moved to another screen.

let LEVEL = 1;
let TILT = 7;
const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

export function setLevel(n) { LEVEL = n; }
export function setTilt(deg) { TILT = deg; }
export const level = () => (mq && mq.matches ? Math.min(LEVEL, 0.5) : LEVEL);
export const on = () => level() > 0;
export const full = () => level() >= 1;

export const EASE = {
  out: 'cubic-bezier(.2,.7,.2,1)',
  soft: 'cubic-bezier(.25,.8,.25,1)',
  spring: 'cubic-bezier(.34,1.45,.62,1)',
  settle: 'cubic-bezier(.22,1.18,.36,1)',
  in: 'cubic-bezier(.6,0,.8,.25)',
  inOut: 'cubic-bezier(.65,0,.35,1)',
  sway: 'cubic-bezier(.45,.05,.55,.95)',
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function play(el, frames, opts) {
  if (!el || !el.animate || !on()) return null;
  // a hidden page has a frozen timeline: animating there only strands elements on their first frame
  if (typeof document !== 'undefined' && document.hidden) return null;
  const calm = level() < 1;
  const o = Object.assign({ duration: 400, easing: EASE.out, fill: 'backwards' }, opts);
  if (calm) {
    o.duration = Math.round(o.duration * 0.75);
    if (o.delay) o.delay = Math.round(o.delay * 0.6);
  }
  try { return el.animate(frames, o); } catch (e) { return null; }
}

// Resolves when the animation ends — or when it should have, whichever is first.
// A throttled or paused timeline must never hold a screen change hostage, so a
// timer finishes the animation (jumping it to its end state) if it overruns.
export const done = (a) => {
  if (!a || !a.finished) return Promise.resolve();
  let ms = 1000;
  try { const t = a.effect.getComputedTiming(); if (isFinite(t.endTime)) ms = t.endTime; } catch (e) { /* keep default */ }
  return new Promise((res) => {
    let over = false;
    const end = () => { if (!over) { over = true; res(); } };
    a.finished.then(end, end);
    setTimeout(() => { if (!over) { try { a.finish(); } catch (e) { /* cancelled */ } end(); } }, ms + 150);
  });
};
const all = (list) => Promise.all(list.map(done));

// Clear whatever an exit left holding an element.
export function reset(el) {
  if (el && el.getAnimations) el.getAnimations().forEach((a) => a.cancel());
}

const amt = () => (full() ? 1 : 0.45);
const hidden = () => typeof document !== 'undefined' && document.hidden;
// Remove a throwaway node when its animation ends, or after `ms` regardless.
const sweep = (node, an, ms) => {
  const rm = () => { if (node.isConnected) node.remove(); };
  if (an && an.finished) an.finished.then(rm, rm);
  setTimeout(rm, ms);
};

// ——— arrivals ———

// An object laid down on the desk: a little above it and nearer, a touch turned,
// then settled with the smallest overshoot — the way a sheet lands, not a ball.
const P = (o) => (o && o.persp ? 'perspective(' + o.persp + 'px) ' : '');

export function drop(el, i, opts) {
  const a = amt();
  const o = opts || {};
  const r = (o.rot != null ? o.rot : (i % 2 ? 3 : -3)) * a;
  return play(el, [
    { opacity: 0, transform: `${P(o)}translate3d(0, ${-34 * a}px, 0) rotateX(${16 * a}deg) rotate(${r}deg) scale(${1 + 0.04 * a})` },
    { opacity: 1, offset: 0.4 },
    { opacity: 1, transform: 'none' },
  ], { duration: o.duration || 980, delay: (o.delay || 0) + i * (o.gap || 120), easing: EASE.settle });
}

// A card dealt onto the table from below.
export function deal(el, i, opts) {
  const a = amt();
  const o = opts || {};
  const side = (i - (o.n || 3) / 2 + 0.5);
  return play(el, [
    { opacity: 0, transform: `translate3d(${-side * 40 * a}px, ${70 * a}px, 0) rotateX(${-22 * a}deg) rotate(${side * 7 * a}deg)` },
    { opacity: 1, offset: 0.45 },
    { opacity: 1, transform: 'none' },
  ], { duration: 1000, delay: (o.delay || 0) + i * 110, easing: EASE.settle });
}

export function rise(el, i, opts) {
  const o = opts || {};
  return play(el, [
    { opacity: 0, transform: `translateY(${(o.y || 10) * amt()}px)` },
    { opacity: 1, transform: 'none' },
  ], { duration: o.duration || 520, delay: (o.delay || 0) + (i || 0) * (o.gap || 28), easing: EASE.out });
}

export function fadeIn(el, opts) {
  const o = opts || {};
  return play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: o.duration || 600, delay: o.delay || 0, easing: 'ease' });
}

export function stagger(els, fn, opts) {
  return Array.from(els || []).map((el, i) => fn(el, i, opts));
}

// FLIP from a rect the element used to occupy (or a different element did).
export function flipFrom(el, from, opts) {
  if (!el || !from || !on()) return null;
  const o = opts || {};
  const to = el.getBoundingClientRect();
  if (!to.width || !to.height) return null;
  const s = o.fit === 'height' ? from.height / to.height : from.width / to.width;
  const dx = from.left + from.width / 2 - (to.left + to.width / 2);
  const dy = from.top + from.height / 2 - (to.top + to.height / 2);
  if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(s - 1) < 0.005) return null;
  const lift = full() && o.lift !== false ? 1.035 : 1;
  return play(el, [
    { transform: `translate(${dx}px, ${dy}px) scale(${s}) rotate(${o.rot || 0}deg)`, opacity: o.fade ? 0.25 : 1 },
    { transform: `translate(${dx * 0.35}px, ${dy * 0.35}px) scale(${s + (1 - s) * 0.7 * lift}) rotate(${(o.rot || 0) * 0.3}deg)`, opacity: 1, offset: 0.55 },
    { transform: 'none', opacity: 1 },
  ], { duration: o.duration || 860, delay: o.delay || 0, easing: o.easing || 'cubic-bezier(.2,.75,.2,1)' });
}

// The writing inks itself onto the sheet, top to bottom.
export function inkReveal(el, opts) {
  const o = opts || {};
  const G = 'linear-gradient(172deg, #000 calc(var(--reveal) - 14%), transparent var(--reveal))';
  return play(el, [
    { maskImage: G, WebkitMaskImage: G, '--reveal': '0%' },
    { maskImage: G, WebkitMaskImage: G, '--reveal': '118%' },
  ], { duration: o.duration || 1100, delay: o.delay || 0, easing: 'cubic-bezier(.45,.05,.3,1)' });
}

// Cut-outs pressed onto the sheet one after another.
export function popIn(els, opts) {
  const o = opts || {};
  return Array.from(els || []).map((el, i) => play(el, [
    { opacity: 0, transform: `scale(${full() ? 1.6 : 1.15}) rotate(${(i % 2 ? 16 : -16) * amt()}deg) translateY(${-10 * amt()}px)` },
    { opacity: 1, offset: 0.35 },
    { opacity: 1, transform: 'scale(.94) rotate(0deg)', offset: 0.72 },
    { opacity: 1, transform: 'none' },
  ], { duration: 640, delay: (o.delay || 0) + i * (o.gap || 85), easing: EASE.out }));
}

// ——— cut-outs ———

// A new sticker peeled off the tray: it arrives lifted, big and soft-shadowed,
// and is pressed down onto the paper.
export function stick(layer) {
  const a = amt();
  return play(layer, [
    { opacity: 0, transform: `translateY(${-26 * a}px) scale(${1 + 0.9 * a}) rotate(${24 * a}deg)`, filter: 'drop-shadow(0 2.4cqw 2.2cqw rgba(32,30,29,.18))' },
    { opacity: 1, transform: `translateY(${-8 * a}px) scale(${1 + 0.18 * a}) rotate(${6 * a}deg)`, filter: 'drop-shadow(0 1.4cqw 1.4cqw rgba(32,30,29,.16))', offset: 0.45 },
    { opacity: 1, transform: 'scale(.95) rotate(-1deg)', filter: 'drop-shadow(0 0 0 rgba(32,30,29,0))', offset: 0.78 },
    { opacity: 1, transform: 'none', filter: 'drop-shadow(0 0 0 rgba(32,30,29,0))' },
  ], { duration: 720, easing: EASE.out });
}

export function unstick(layer) {
  return done(play(layer, [
    { transform: 'none', opacity: 1 },
    { transform: `scale(1.14) rotate(-6deg) translateY(${-6 * amt()}px)`, opacity: 1, offset: 0.35 },
    { transform: 'scale(.2) rotate(28deg) translateY(-10px)', opacity: 0 },
  ], { duration: 300, easing: EASE.in, fill: 'forwards' }));
}

// While a cut-out is held: it lifts off the paper and swings with the drag.
export function lift(wrap, held) {
  if (!wrap) return;
  const go = on();
  wrap.style.setProperty('--lift', held && go ? (full() ? 1.07 : 1.03) : 1);
  wrap.style.setProperty('--lifted', held && go ? 1 : 0);
  if (!held || !go) wrap.style.setProperty('--sway', '0deg');
}

export function sway(wrap, vx) {
  if (!wrap || !full()) return;
  wrap.style.setProperty('--sway', clamp(vx * 7, -13, 13).toFixed(2) + 'deg');
}

export function handlesIn(nodes) {
  return Array.from(nodes || []).map((el, i) => play(el, [
    { opacity: 0, transform: el.dataset.mHandle === 'frame' ? 'scale(.94)' : 'scale(.3)' },
    { opacity: 1, transform: 'none' },
  ], { duration: 320, delay: i * 30, easing: EASE.spring }));
}

// A photograph developing in its polaroid.
export function develop(img) {
  return play(img, [
    { filter: 'brightness(1.9) saturate(0) contrast(.5) sepia(.3) blur(1.5px)', opacity: 0.3 },
    { filter: 'brightness(1.3) saturate(.35) contrast(.78) sepia(.22) blur(.4px)', opacity: 0.85, offset: 0.4 },
    { filter: 'brightness(1) saturate(1) contrast(1) sepia(0) blur(0px)', opacity: 1 },
  ], { duration: 2600, easing: 'cubic-bezier(.3,.1,.3,1)' });
}

// ——— the sheet ———

// Turning a sheet over, in depth. swap() runs edge-on, where nothing shows.
export function turn(el, swap, opts) {
  const o = opts || {};
  if (!el || !on()) { swap(); return Promise.resolve(); }
  const d = o.dir || 1;
  const shade = el.querySelector('[data-m-shade]');
  const z = full() ? 1.05 : 1.02;
  const a = play(el, [
    { transform: 'rotateY(0deg) scale(1)' },
    { transform: `rotateY(${90 * d}deg) scale(${z})` },
  ], { duration: 300, easing: 'cubic-bezier(.55,0,.8,.3)', fill: 'forwards' });
  if (shade) play(shade, [{ opacity: 0 }, { opacity: 0.55 }], { duration: 300, easing: 'ease-in', fill: 'forwards' });
  return done(a).then(() => {
    // port: a swap that refuses (the screen changed mid-turn) ends the turn here
    if (swap() === false) { if (a) a.cancel(); if (shade) reset(shade); return undefined; }
    const b = play(el, [
      { transform: `rotateY(${-90 * d}deg) scale(${z})` },
      { transform: `rotateY(${8 * d * amt()}deg) scale(1.005)`, offset: 0.7 },
      { transform: 'none' },
    ], { duration: 560, easing: 'cubic-bezier(.2,.7,.3,1)' });
    if (a) a.cancel();
    if (shade) { reset(shade); play(shade, [{ opacity: 0.55 }, { opacity: 0 }], { duration: 460, easing: 'ease-out' }); }
    return done(b);
  });
}

// Paging through a stack: the sheet slides off one way, the next comes in.
export function pageTurn(el, dir, swap) {
  if (!el || !on()) { swap(); return Promise.resolve(); }
  const a = amt();
  const out = play(el, [
    { transform: 'none', opacity: 1 },
    { transform: `translateX(${-dir * 60 * a}px) rotateY(${dir * 24 * a}deg) rotate(${-dir * 3 * a}deg)`, opacity: 0 },
  ], { duration: 240, easing: EASE.in, fill: 'forwards' });
  return done(out).then(() => {
    if (swap() === false) { if (out) out.cancel(); return undefined; } // port: refused swap
    const inn = play(el, [
      { transform: `translateX(${dir * 70 * a}px) rotateY(${-dir * 20 * a}deg) rotate(${dir * 2 * a}deg)`, opacity: 0 },
      { transform: 'none', opacity: 1 },
    ], { duration: 560, easing: EASE.settle });
    if (out) out.cancel();
    return done(inn);
  });
}

// A different paper: the sheet dips back, the new one comes forward.
export function swapPaper(el, swap) {
  if (!el || !on()) { swap(); return Promise.resolve(); }
  const a = amt();
  const out = play(el, [
    { transform: 'none', opacity: 1 },
    { transform: `translateY(${10 * a}px) rotateX(${10 * a}deg) scale(${1 - 0.05 * a})`, opacity: 0.35 },
  ], { duration: 170, easing: EASE.in, fill: 'forwards' });
  return done(out).then(() => {
    if (swap() === false) { if (out) out.cancel(); return undefined; } // port: refused swap
    const inn = play(el, [
      { transform: `translateY(${10 * a}px) rotateX(${10 * a}deg) scale(${1 - 0.05 * a})`, opacity: 0.35 },
      { transform: `translateY(${-4 * a}px) scale(${1 + 0.012 * a})`, opacity: 1, offset: 0.6 },
      { transform: 'none', opacity: 1 },
    ], { duration: 520, easing: EASE.out });
    if (out) out.cancel();
    return done(inn);
  });
}

export function nudge(el) {
  return play(el, [
    { transform: 'none' }, { transform: `translateY(${-6 * amt()}px) scale(1.01)`, offset: 0.4 }, { transform: 'none' },
  ], { duration: 420, easing: EASE.out });
}

// ——— the envelope ———

export function envIn(el, opts) {
  const a = amt();
  return play(el, [
    { opacity: 0, transform: `perspective(1400px) translateY(${80 * a}px) rotateX(${-34 * a}deg) scale(${1 - 0.06 * a})` },
    { opacity: 1, offset: 0.4 },
    { opacity: 1, transform: 'none' },
  ], { duration: 1050, delay: (opts && opts.delay) || 0, easing: EASE.settle });
}

export function envSwap(el) {
  const a = amt();
  return play(el, [
    { opacity: 0, transform: `perspective(1400px) rotateY(${-50 * a}deg) translateX(${40 * a}px) scale(.96)` },
    { opacity: 1, offset: 0.4 },
    { opacity: 1, transform: 'none' },
  ], { duration: 760, easing: EASE.settle });
}

// A wax seal pressed down: it arrives lifted and large, squashes, settles.
// The seal is positioned with translate(-50%, -50%), which every frame keeps.
export function press(seal, fx) {
  if (!seal) return Promise.resolve();
  const B = 'translate(-50%, -50%)';
  const base = 'drop-shadow(0 3px 5px rgba(32,30,29,.3))';
  const a = play(seal, [
    { transform: `${B} scale(${full() ? 2 : 1.4}) rotate(-18deg)`, opacity: 0, filter: 'drop-shadow(0 16px 14px rgba(32,30,29,.2))' },
    { transform: `${B} scale(1.3) rotate(-6deg)`, opacity: 1, filter: 'drop-shadow(0 10px 10px rgba(32,30,29,.22))', offset: 0.45 },
    { transform: `${B} scale(.88) rotate(1deg)`, filter: 'drop-shadow(0 1px 1px rgba(32,30,29,.4))', offset: 0.68 },
    { transform: `${B} scale(1.04)`, filter: base, offset: 0.84 },
    { transform: `${B} scale(1)`, opacity: 1, filter: base },
  ], { duration: 700, easing: 'cubic-bezier(.45,0,.3,1)' });
  setTimeout(() => ripple(fx, seal), on() ? 470 : 0);
  return done(a);
}

export function ripple(fx, seal) {
  if (!fx || !seal || !on() || hidden()) return;
  for (let i = 0; i < (full() ? 2 : 1); i += 1) {
    const r = document.createElement('span');
    r.style.cssText = 'position:absolute;pointer-events:none;border-radius:50%;aspect-ratio:1;'
      + 'left:' + seal.style.left + ';top:' + seal.style.top + ';width:' + seal.style.width + ';'
      + 'box-shadow:0 0 0 1.5px rgba(32,30,29,.28), inset 0 0 0 1px rgba(255,255,255,.4);transform:translate(-50%,-50%)';
    fx.appendChild(r);
    const an = r.animate([
      { transform: 'translate(-50%, -50%) scale(.7)', opacity: 0.9 },
      { transform: 'translate(-50%, -50%) scale(' + (2.1 + i * 0.7) + ')', opacity: 0 },
    ], { duration: 800 + i * 220, delay: i * 90, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
    sweep(r, an, 1400 + i * 300);
  }
}

// Breaking the seal: a breath of tension, then it splits along a crack and the
// halves fall away from each other.
export function sealCrack(seal, fx) {
  if (!seal || !fx || !on() || hidden()) return Promise.resolve();
  const B = 'translate(-50%, -50%)';
  const t = play(seal, [
    { transform: `${B} scale(1)` }, { transform: `${B} scale(1.07) rotate(-3deg)`, offset: 0.4 },
    { transform: `${B} scale(1.05) rotate(3deg)`, offset: 0.75 }, { transform: `${B} scale(1.08)` },
  ], { duration: 170, easing: 'ease-in-out', fill: 'forwards' });
  return done(t).then(() => {
    const clips = [
      'polygon(0 0, 53% 0, 46% 22%, 57% 41%, 44% 61%, 55% 80%, 48% 100%, 0 100%)',
      'polygon(53% 0, 100% 0, 100% 100%, 48% 100%, 55% 80%, 44% 61%, 57% 41%, 46% 22%)',
    ];
    clips.forEach((clip, i) => {
      const h = seal.cloneNode(true);
      h.removeAttribute('data-m-seal');
      h.alt = '';
      h.style.clipPath = clip;
      h.style.opacity = '1';
      fx.appendChild(h);
      const d = i ? 1 : -1;
      const an = h.animate([
        { transform: `${B} scale(1.08)` },
        { transform: `translate(calc(-50% + ${d * 5}px), calc(-50% - 3px)) rotate(${d * 9}deg) scale(1.08)`, offset: 0.16 },
        { transform: `translate(calc(-50% + ${d * 30}px), calc(-50% + 110px)) rotate(${d * 46}deg) scale(1)`, opacity: 0 },
      ], { duration: 1000, easing: 'cubic-bezier(.4,0,.7,.4)', fill: 'forwards' });
      sweep(h, an, 1300);
    });
    if (t) t.cancel();
  });
}

// A slow glint running across the wax while the envelope waits to be opened.
export function glint(seal, fx) {
  if (!seal || !fx || !full() || hidden()) return () => {};
  const g = document.createElement('span');
  const src = seal.currentSrc || seal.src;
  g.style.cssText = 'position:absolute;pointer-events:none;aspect-ratio:1;z-index:6;'
    + 'left:' + seal.style.left + ';top:' + seal.style.top + ';width:' + seal.style.width + ';transform:translate(-50%,-50%);'
    + 'background:linear-gradient(115deg, transparent 38%, rgba(255,250,235,.75) 50%, transparent 62%) no-repeat;background-size:260% 100%;'
    + 'mix-blend-mode:screen;-webkit-mask:url("' + src + '") center/contain no-repeat;mask:url("' + src + '") center/contain no-repeat;';
  fx.appendChild(g);
  const an = g.animate([
    { backgroundPosition: '140% 0', opacity: 1 },
    { backgroundPosition: '-40% 0', opacity: 1, offset: 0.32 },
    { backgroundPosition: '-40% 0', opacity: 1 },
  ], { duration: 3600, delay: 900, iterations: Infinity, easing: 'ease-in-out' });
  return () => { an.cancel(); g.remove(); };
}

// The letter drawn up out of the envelope it sat in. The envelope paints over
// it (it follows in the DOM), so until it clears the pocket it is hidden.
export function emerge(sheet, envRect, opts) {
  if (!sheet || !envRect || !on()) return null;
  const to = sheet.getBoundingClientRect();
  const s = Math.min((envRect.width * 0.72) / to.width, (envRect.height * 0.62) / to.height);
  const dx = envRect.left + envRect.width / 2 - (to.left + to.width / 2);
  const dy = envRect.top + envRect.height * 0.55 - (to.top + to.height / 2);
  const up = envRect.height * 0.62;
  return play(sheet, [
    { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0 },
    { transform: `translate(${dx}px, ${dy - up * 0.25}px) scale(${s})`, opacity: 1, offset: 0.12 },
    { transform: `translate(${dx * 0.8}px, ${dy - up}px) scale(${s * 1.04}) rotateX(${-14 * amt()}deg) rotate(-2deg)`, opacity: 1, offset: 0.46 },
    { transform: `translateY(${-10 * amt()}px) scale(1.015) rotateX(${4 * amt()}deg)`, offset: 0.82 },
    { transform: 'none', opacity: 1 },
  ], { duration: 1500, delay: (opts && opts.delay) || 0, easing: 'cubic-bezier(.32,.6,.25,1)' });
}

// …and put back.
export function tuck(sheet, envEl) {
  if (!sheet || !envEl || !on()) return Promise.resolve();
  const a = sheet.getBoundingClientRect();
  const b = envEl.getBoundingClientRect();
  const s = Math.min((b.width * 0.72) / a.width, (b.height * 0.62) / a.height);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height * 0.55 - (a.top + a.height / 2);
  const up = b.height * 0.62;
  return done(play(sheet, [
    { transform: 'none', opacity: 1 },
    { transform: `translate(${dx * 0.8}px, ${dy - up}px) scale(${s * 1.04}) rotateX(${-12 * amt()}deg) rotate(-2deg)`, opacity: 1, offset: 0.5 },
    { transform: `translate(${dx}px, ${dy - up * 0.2}px) scale(${s})`, opacity: 1, offset: 0.86 },
    { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0 },
  ], { duration: 900, easing: 'cubic-bezier(.55,.05,.4,1)', fill: 'forwards' }));
}

// Posted: lifted off the desk and away.
export function postOff(el) {
  return done(play(el, [
    { transform: 'none', opacity: 1 },
    { transform: `translateY(${-16 * amt()}px) scale(1.03) rotate(-1.5deg)`, opacity: 1, offset: 0.24 },
    { transform: `translate(${22 * amt()}vw, -78vh) rotate(${-16 * amt()}deg) rotateX(${30 * amt()}deg) scale(.62)`, opacity: 0 },
  ], { duration: 820, easing: 'cubic-bezier(.55,0,.75,.35)', fill: 'forwards' }));
}

// Arriving: drifting down onto the mat, swaying the way paper falls.
export function arrive(el, opts) {
  if (!full()) return play(el, [{ opacity: 0, transform: 'translateY(-24px)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: EASE.out });
  return play(el, [
    { transform: 'translate(-50px, -60vh) rotate(11deg) rotateX(46deg) scale(.92)', opacity: 0, easing: EASE.sway },
    { transform: 'translate(46px, -34vh) rotate(-6deg) rotateX(-22deg) scale(.96)', opacity: 1, offset: 0.3, easing: EASE.sway },
    { transform: 'translate(-22px, -12vh) rotate(3.5deg) rotateX(14deg)', offset: 0.6, easing: EASE.sway },
    { transform: 'translate(6px, 5px) rotate(-1deg) rotateX(-4deg)', offset: 0.85, easing: 'ease-out' },
    { transform: 'none', opacity: 1 },
  ], { duration: 1700, delay: (opts && opts.delay) || 0 });
}

// The drawn flap of the plain envelope folds up and back, in depth.
export function flapOpen(flap) {
  return play(flap, [
    { transform: 'perspective(700px) rotateX(0deg)' },
    { transform: 'perspective(700px) rotateX(-180deg)' },
  ], { duration: 620, easing: EASE.inOut, fill: 'forwards' });
}

export function flapClose(flap) {
  if (!flap) return;
  const open = flap.getAnimations().length > 0;
  reset(flap);
  if (open) play(flap, [
    { transform: 'perspective(700px) rotateX(-180deg)' },
    { transform: 'perspective(700px) rotateX(0deg)' },
  ], { duration: 520, easing: EASE.inOut });
}

export function stampIn(el) {
  const a = amt();
  return play(el, [
    { opacity: 0, transform: `translateY(${-16 * a}px) rotate(${-16 * a}deg) scale(${1 + 0.35 * a})` },
    { opacity: 1, transform: 'rotate(5deg) scale(.95)', offset: 0.62 },
    { opacity: 1, transform: 'rotate(2deg)' },
  ], { duration: 560, easing: EASE.out });
}

// ——— the typewriter ———

// One key lit for a moment on the machine's own photograph.
export function keyFlash(container, css) {
  if (!container || hidden()) return;
  const k = document.createElement('span');
  Object.assign(k.style, css);
  container.appendChild(k);
  const an = k.animate(on() ? [
    { transform: 'translate(-50%, -50%) scale(1.35)', opacity: 0 },
    { transform: 'translate(-50%, -50%) scale(.92)', opacity: 1, offset: 0.18 },
    { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, offset: 0.4 },
    { transform: 'translate(-50%, -50%) scale(1.06)', opacity: 0 },
  ] : [{ opacity: 1 }, { opacity: 1 }], { duration: on() ? 420 : 200, easing: 'ease-out' });
  sweep(k, an, 700);
}

// The type bar strikes: the sheet jolts a hair against the platen.
export function strike(el) {
  if (!full()) return null;
  return play(el, [{ transform: 'none' }, { transform: 'translateY(1px)', offset: 0.3 }, { transform: 'none' }], { duration: 90, easing: 'ease-out' });
}

// The carriage: the sheet travels with the line being typed, and runs home on a return.
export function carriage(el, shift, home) {
  if (!el) return;
  if (!on()) { el.style.translate = ''; return; }
  el.style.transition = home ? 'translate 520ms cubic-bezier(.65,0,.35,1)' : 'translate 150ms cubic-bezier(.2,.7,.2,1)';
  el.style.translate = shift.toFixed(1) + 'px 0';
}

// Winding a sheet in: it climbs out of the platen in ratchet steps.
export function feed(el, opts) {
  const a = amt();
  return play(el, [
    { transform: `translateY(${38 * a}%)`, opacity: 0, easing: 'steps(6, end)' },
    { transform: `translateY(${12 * a}%)`, opacity: 1, offset: 0.55, easing: EASE.out },
    { transform: 'none', opacity: 1 },
  ], { duration: 1100, delay: (opts && opts.delay) || 0 });
}

export function machineIn(el, opts) {
  const a = amt();
  return play(el, [
    { opacity: 0, transform: `perspective(1400px) translateX(${((opts && opts.dir) || 1) * 70 * a}px) rotateY(${-18 * a}deg) scale(.97)` },
    { opacity: 1, transform: 'none' },
  ], { duration: 760, easing: EASE.settle });
}

export function pullOut(sheet, machine) {
  const a = amt();
  return all([
    play(sheet, [{ transform: 'none' }, { transform: `translateY(${-46 * a}px)` }], { duration: 420, easing: EASE.inOut, fill: 'forwards' }),
    play(machine, [{ transform: 'none', opacity: 1 }, { transform: `translateY(${60 * a}px) scale(.97)`, opacity: 0 }], { duration: 420, easing: EASE.in, fill: 'forwards' }),
  ]);
}

// On the chooser: the burgundy types its own name when you reach for it.
export function typeKeys(container, flashes) {
  if (!container || !full()) return () => {};
  const timers = flashes.map((css, i) => setTimeout(() => keyFlash(container, css), 140 + i * 115));
  return () => timers.forEach(clearTimeout);
}

// ——— chrome ———

export function menuIn(panel) {
  if (!panel) return;
  const a = amt();
  play(panel, [
    { opacity: 0, transform: `perspective(900px) translateY(${12 * a}px) rotateX(${-14 * a}deg) scale(${1 - 0.04 * a})` },
    { opacity: 1, transform: 'none' },
  ], { duration: 340, easing: EASE.settle });
  const rows = panel.querySelectorAll('[data-m-row]');
  Array.from(rows).slice(0, 30).forEach((r, i) => play(r, [
    { opacity: 0, transform: `translateY(${6 * a}px)` }, { opacity: 1, transform: 'none' },
  ], { duration: 300, delay: 40 + i * 14, easing: EASE.out }));
  const cuts = panel.querySelectorAll('[data-m-cut]');
  Array.from(cuts).slice(0, 40).forEach((c, i) => play(c, [
    { opacity: 0, transform: 'scale(.4) rotate(-30deg)' }, { opacity: 1, transform: 'none' },
  ], { duration: 420, delay: 60 + i * 16, easing: EASE.spring }));
}

export function menuOut(panel) {
  return done(play(panel, [
    { opacity: 1, transform: 'none' },
    { opacity: 0, transform: `perspective(900px) translateY(${8 * amt()}px) rotateX(${-8 * amt()}deg) scale(.98)` },
  ], { duration: 150, easing: EASE.in, fill: 'forwards' }));
}

// A word that changes — the old text slips up, the new rolls in under it.
export function roll(el) {
  return play(el, [
    { transform: `translateY(${8 * amt()}px)`, opacity: 0, filter: 'blur(2px)' },
    { transform: 'none', opacity: 1, filter: 'blur(0px)' },
  ], { duration: 320, easing: EASE.out });
}

export function tick(el, up) {
  return play(el, [
    { transform: `translateY(${(up ? 5 : -5) * amt()}px)`, opacity: 0.35 },
    { transform: 'none', opacity: 1 },
  ], { duration: 220, easing: EASE.out });
}

export function shake(el) {
  return play(el, [
    { transform: 'none' }, { transform: 'translateX(-4px)', offset: 0.18 }, { transform: 'translateX(4px)', offset: 0.38 },
    { transform: 'translateX(-3px)', offset: 0.58 }, { transform: 'translateX(2px)', offset: 0.78 }, { transform: 'none' },
  ], { duration: 420, easing: 'ease-in-out' });
}

export function attention(el) {
  if (!el) return null;
  rise(el, 0, { y: 6 });
  return play(el, [
    { color: 'var(--color-accent-2)' }, { color: 'var(--color-text)', offset: 0.5 }, { color: 'var(--color-accent-2)' },
  ], { duration: 1400, iterations: full() ? 3 : 1, easing: 'ease-in-out' });
}

export function wave(spans) {
  if (!full()) return;
  Array.from(spans || []).forEach((s, i) => {
    if (s.getAnimations().length) return;
    play(s, [
      { transform: 'none' }, { transform: 'translateY(-4px) rotate(-3deg)', offset: 0.4 }, { transform: 'translateY(1px)', offset: 0.75 }, { transform: 'none' },
    ], { duration: 520, delay: i * 38, easing: 'ease-in-out', fill: 'none' });
  });
}

// The masthead, letter by letter, as if pressed.
export function intro(spans) {
  return Array.from(spans || []).map((s, i) => play(s, [
    { opacity: 0, transform: `perspective(300px) translateY(${55 * amt()}%) rotateX(${-75 * amt()}deg)`, filter: 'blur(3px)' },
    { opacity: 1, transform: 'none', filter: 'blur(0px)' },
  ], { duration: 760, delay: 80 + i * 55, easing: EASE.settle }));
}

export function breathe(el) {
  if (!full() || !el || hidden()) return null;
  return el.animate([{ opacity: 1 }, { opacity: 0.5 }, { opacity: 1 }], { duration: 2800, delay: 1400, iterations: Infinity, easing: 'ease-in-out' });
}

// The chooser's objects rest on the desk but are never quite still.
export function idle(el, i) {
  if (!full() || !el || hidden()) return null;
  return el.animate([
    { translate: '0 0' }, { translate: '0 -5px' }, { translate: '0 0' },
  ], { duration: 5200 + i * 700, delay: 1600 + i * 400, iterations: Infinity, easing: 'ease-in-out' });
}

// The others step back when one is chosen.
export function leave(els, opts) {
  const a = amt();
  return all(Array.from(els || []).map((el, i) => play(el, [
    { opacity: 1, transform: 'none' },
    { opacity: 0, transform: `translateY(${26 * a}px) scale(${1 - 0.06 * a}) rotateX(${12 * a}deg)` },
  ], { duration: (opts && opts.duration) || 240, delay: i * 30, easing: EASE.in, fill: 'forwards' })));
}

export const pause = wait;

// ——— depth ———
// Objects turn to face the pointer, as a sheet held up to the light does. The
// individual `rotate` property composes with whatever transform an element
// already carries, and --px/--py (−1…1) feed parallax layers inside it while
// --gx/--gy place a glare. One rAF loop eases every registered object.

const tilts = new Map();
let raf = 0;
let pointer = null;

function step() {
  raf = 0;
  let busy = false;
  tilts.forEach((t, el) => {
    if (!el.isConnected) { tilts.delete(el); return; }
    if (t.follow && pointer) {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const span = Math.max(r.width, r.height) * 0.9 + 160;
      t.tx = clamp((pointer.x - cx) / span, -1, 1);
      t.ty = clamp((pointer.y - cy) / span, -1, 1);
    }
    t.x += (t.tx - t.x) * t.ease;
    t.y += (t.ty - t.y) * t.ease;
    t.l += (t.tl - t.l) * t.ease;
    // port: a follower that has caught up no longer keeps the loop awake — the
    // pointer, a scroll or a resize kicks it again (see track()).
    if (Math.abs(t.tx - t.x) > 0.0005 || Math.abs(t.ty - t.y) > 0.0005 || Math.abs(t.tl - t.l) > 0.0005) busy = true;
    paint(el, t);
  });
  if (busy && tilts.size) raf = requestAnimationFrame(step);
}

function paint(el, t) {
  const max = TILT * (full() ? 1 : 0) * t.k;
  const ang = max * Math.hypot(t.x, t.y);
  el.style.rotate = ang > 0.01 ? `${(-t.y).toFixed(4)} ${t.x.toFixed(4)} 0 ${ang.toFixed(3)}deg` : '';
  if (t.liftPx) el.style.translate = t.l > 0.001 ? `0 ${(-t.liftPx * t.l).toFixed(2)}px` : '';
  el.style.setProperty('--px', t.x.toFixed(4));
  el.style.setProperty('--py', t.y.toFixed(4));
  el.style.setProperty('--gx', (50 + t.x * 45).toFixed(1) + '%');
  el.style.setProperty('--gy', (50 + t.y * 45).toFixed(1) + '%');
  el.style.setProperty('--glare', (t.l * (full() ? 1 : 0)).toFixed(3));
}

const kick = () => { if (!raf) raf = requestAnimationFrame(step); };

// Follow the pointer anywhere on the page (the reader's letter, the envelope).
export function follow(el, opts) {
  if (!el) return () => {};
  const o = opts || {};
  tilts.set(el, { follow: true, x: 0, y: 0, tx: 0, ty: 0, l: 1, tl: 1, k: o.k || 1, ease: o.ease || 0.08, liftPx: 0 });
  kick();
  return () => release(el);
}

// Tilt while hovered, lifting a little (the chooser's objects).
export function hover(el, e, opts) {
  if (!el) return;
  const o = opts || {};
  let t = tilts.get(el);
  if (!t) { t = { follow: false, x: 0, y: 0, tx: 0, ty: 0, l: 0, tl: 0, k: o.k || 1.3, ease: 0.14, liftPx: o.lift || 0 }; tilts.set(el, t); }
  const r = el.getBoundingClientRect();
  t.tx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
  t.ty = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
  t.tl = 1;
  kick();
}

export function release(el) {
  const t = tilts.get(el);
  if (!t) return;
  t.follow = false;
  t.tx = 0; t.ty = 0; t.tl = 0;
  kick();
  setTimeout(() => {
    const u = tilts.get(el);
    if (u && !u.follow && u.tl === 0 && Math.abs(u.x) < 0.002 && Math.abs(u.y) < 0.002) {
      tilts.delete(el);
      el.style.rotate = '';
      // port: only a lift wrote `translate`; the typed sheet's carriage owns it otherwise
      if (u.liftPx) el.style.translate = '';
    }
  }, 1400);
}

// The lamp over the desk: the pointer is where the light falls.
let lampEl = null;
export function track(root) {
  lampEl = root;
  const move = (e) => {
    pointer = { x: e.clientX, y: e.clientY };
    if (lampEl && on()) {
      lampEl.style.setProperty('--lamp', '1');
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      lampEl.style.setProperty('--lx', e.clientX + 'px');
      lampEl.style.setProperty('--ly', e.clientY + 'px');
      lampEl.style.setProperty('--mx', ((e.clientX / w) * 2 - 1).toFixed(3));
      lampEl.style.setProperty('--my', ((e.clientY / h) * 2 - 1).toFixed(3));
    }
    if (tilts.size) kick();
  };
  // port: the loop sleeps when settled, so anything that moves an object under a
  // still pointer has to wake it
  const wake = () => { if (tilts.size) kick(); };
  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('scroll', wake, { passive: true, capture: true });
  window.addEventListener('resize', wake);
  return () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('scroll', wake, { capture: true });
    window.removeEventListener('resize', wake);
  };
}

// ——— picking a letter up, and putting it back ———
//
// Added for the wall. The same rules as above: Web Animations only, only
// transform and opacity, and every one resolves whether or not it can move.

/** Where a thing really lies: its middle, its width, and the angle it is at. */
export function poseOf(el) {
  const r = el.getBoundingClientRect();
  let m = new DOMMatrix();
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    const s = getComputedStyle(n);
    let own = new DOMMatrix();
    if (s.rotate && s.rotate !== 'none') own = own.rotate(parseFloat(s.rotate) || 0);
    if (s.scale && s.scale !== 'none') own = own.scale(parseFloat(s.scale) || 1);
    if (s.transform && s.transform !== 'none') own = own.multiply(new DOMMatrix(s.transform));
    m = own.multiply(m);
  }
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: el.offsetWidth * Math.hypot(m.a, m.b), rot: (Math.atan2(m.b, m.a) * 180) / Math.PI };
}

// A spring, let go at 0 and settling at 1, sampled so that any browser can play it.
const spring = (t, bounce) => 1 - Math.exp(-6.4 * t) * Math.cos(bounce * Math.PI * t) - Math.exp(-6.4) * t * (1 - Math.cos(bounce * Math.PI));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);

/**
 * Carry an element along an arc between where `from` lies and its own place:
 * it comes off the wall towards you, leaning into the way it is going.
 */
export function carry(el, from, opts) {
  const o = opts || {};
  if (!el || !from || !on()) return null;
  if (!full()) return play(el, [{ opacity: o.back ? 1 : 0 }, { opacity: o.back ? 0 : 1 }], { duration: 260, easing: 'ease', fill: o.back ? 'forwards' : 'backwards' });
  const r = el.getBoundingClientRect();
  if (!r.width) return null;
  const dx = from.x - (r.left + r.width / 2);
  const dy = from.y - (r.top + r.height / 2);
  const s = from.w / el.offsetWidth;
  const lean = clamp(dx / 40, -16, 16);
  const N = 28;
  const frames = [];
  for (let i = 0; i <= N; i += 1) {
    const t = i / N;
    const k = o.back ? 1 - ease(t) : spring(t, 1.15);      // how much in hand
    const air = Math.sin(Math.PI * Math.min(1, o.back ? ease(t) : t * 1.25)); // how far off the wall
    const x = dx * (1 - k);
    const y = dy * (1 - k) - air * 34;
    const size = (s + (1 - s) * k) * (1 + air * 0.05);
    frames.push({ transform: `perspective(1500px) translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotateX(${(air * 15).toFixed(2)}deg) rotateY(${(-air * lean).toFixed(2)}deg) rotate(${(from.rot * (1 - k)).toFixed(3)}deg) scale(${size.toFixed(4)})` });
  }
  if (!o.back) frames[N].transform = 'none';
  return play(el, frames, { duration: o.duration || (o.back ? 520 : 780), easing: 'linear', fill: o.back ? 'forwards' : 'backwards' });
}

// ——— things arriving ———
//
// Everything on the wall and in the rooms comes in the way the thing itself
// would: letters fall against the board and swing from their pin, pins are
// pressed in after them, stickers are laid down, sheets are slid on.

// A swing let go at 1 that dies away to 0.
const swung = (t, times, dying) => Math.exp(-dying * t) * Math.cos(times * 2 * Math.PI * t) * (1 - t * t * t);

const letterFrames = (side) => {
  const N = 32; const hit = 0.3; const out = [];
  for (let i = 0; i <= N; i += 1) {
    const t = i / N;
    if (t < hit) {
      const k = 1 - (t / hit) ** 2; // falling: quicker as it goes
      out.push({ offset: t, opacity: Math.min(1, t / 0.1), transform: `perspective(1100px) translate3d(${(side * 22 * k).toFixed(2)}px, ${(-54 * k).toFixed(2)}px, ${(330 * k).toFixed(1)}px) rotateX(${(-34 * k).toFixed(2)}deg) rotate(${(side * 7 * k).toFixed(2)}deg)` });
    } else {
      const u = (t - hit) / (1 - hit);
      const s = Math.sin(u * Math.PI * 3.4) * Math.exp(-3.4 * u) * (1 - u);
      out.push({ offset: t, opacity: 1, transform: `perspective(1100px) translate3d(0px, 0px, 0px) rotateX(${(17 * s).toFixed(2)}deg) rotate(${(-side * 3.4 * s).toFixed(2)}deg)` });
    }
  }
  return out;
};
const LETTER = [letterFrames(1), letterFrames(-1)];

const COMING = {
  letter: (el, delay, n) => { el.style.transformOrigin = '50% 3%'; return play(el, LETTER[n % 2], { duration: 980, delay, easing: 'linear' }); },
  pin: (el, delay) => play(el, [
    { opacity: 0, transform: 'perspective(600px) translate3d(6px, -44px, 260px)', easing: EASE.in },
    { opacity: 1, transform: 'perspective(600px) translate3d(0, 1px, -40px)', offset: 0.55, easing: EASE.out },
    { opacity: 1, transform: 'perspective(600px) translate3d(0, 0, 0)' },
  ], { duration: 360, delay: delay + 330, easing: 'linear' }),
  sticker: (el, delay, n) => { el.style.transformOrigin = '50% 0'; return play(el, [
    { opacity: 0, transform: `perspective(700px) translate3d(0, -10px, 90px) rotateX(-62deg) rotate(${n % 2 ? 5 : -5}deg)` },
    { opacity: 1, transform: 'perspective(700px) translate3d(0, 0, 14px) rotateX(-16deg) rotate(0deg)', offset: 0.45 },
    { opacity: 1, transform: 'perspective(700px) translate3d(0, 0, 0) rotateX(0deg) rotate(0deg)' },
  ], { duration: 560, delay: delay + 120, easing: EASE.out }); },
  sheet: (el, delay, n) => play(el, [
    { opacity: 0, transform: `perspective(1200px) translate3d(${n % 2 ? 46 : -46}px, 16px, 60px) rotate(${n % 2 ? 2.4 : -2.4}deg)` },
    { opacity: 1, offset: 0.5 },
    { opacity: 1, transform: 'perspective(1200px) translate3d(0, 0, 0) rotate(0deg)' },
  ], { duration: 680, delay, easing: EASE.settle }),
  // a panel stands up out of the page
  panel: (el, delay) => { el.style.transformOrigin = '50% 100%'; return play(el, [
    { opacity: 0, transform: 'perspective(1300px) translate3d(0, 38px, 0) rotateX(-24deg)' },
    { opacity: 1, offset: 0.45 },
    { opacity: 1, transform: 'perspective(1300px) translate3d(0, 0, 0) rotateX(0deg)' },
  ], { duration: 640, delay, easing: EASE.settle }); },
  // a card swings down off the string it hangs from
  hung: (el, delay) => { el.style.transformOrigin = '50% 0'; const N = 24; return play(el, Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return { offset: t, opacity: Math.min(1, t * 5), transform: `perspective(1300px) rotateX(${(-58 * swung(t, 1.5, 4.2)).toFixed(2)}deg)` }; }), { duration: 1100, delay, easing: 'linear' }); },
};

// What each thing is made of. The first that fits is the one.
const MADE_OF = [
  ['.it.pin', 'pin'], ['.it:has(.pick-letter)', 'letter'], ['.it.bit', 'sticker'], ['.at > .it', 'sheet'],
  ['.tray-env, .tile, .kept > a, .ask', 'letter'], ['.entry', 'hung'], ['.bundle', 'bundle'],
  ['.pal, .panel, .page > .page-top, .pro, .history-top, .history-ask, .page > .empty, .tag-list > a, .main-in > .empty', 'panel'],
];
const THINGS = MADE_OF.map(([sel]) => sel).join(', ');
const whatIs = (el) => MADE_OF.find(([sel]) => el.matches(sel))[1];

/** A bundle: the envelopes are dealt on one by one, the ribbon goes round, and the bow is tied. */
COMING.bundle = (el, delay) => {
  el.querySelectorAll('.bundle-env').forEach((n, i) => play(n, [{ opacity: 0, transform: `perspective(900px) translate3d(${i % 2 ? 60 : -60}px, -46px, 200px) rotateX(-30deg) rotate(${i % 2 ? 12 : -12}deg)` }, { opacity: 1, offset: 0.4 }, {}], { duration: 620, delay: delay + i * 95, easing: EASE.settle }));
  play(el.querySelector('.ribbon'), [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 260, delay: delay + 560, easing: EASE.inOut });
  play(el.querySelector('.ribbon-bow'), [{ opacity: 0, transform: 'translateX(-50%) scale(.2) rotate(-40deg)' }, { opacity: 1, offset: 0.4 }, {}], { duration: 460, delay: delay + 760, easing: EASE.spring });
  return play(el.querySelector('.bundle-tag'), [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: delay + 300 });
};

// When the page last moved. While it is moving, nothing on it does anything of its own.
let scrolledAt = -1e9;
let resting = 0;
if (typeof window !== 'undefined') {
  window.addEventListener('scroll', () => {
    scrolledAt = performance.now();
    if (!resting) document.documentElement.setAttribute('data-scrolling', '');
    clearTimeout(resting);
    resting = setTimeout(() => { resting = 0; document.documentElement.removeAttribute('data-scrolling'); }, 160);
  }, { passive: true });
}
const scrolling = () => performance.now() - scrolledAt < 160;

/**
 * Watch a part of the page, and bring in whatever turns up in it where it can be
 * seen. What is further down is simply there when you get to it: a thing that is
 * already in sight must never vanish so as to arrive.
 */
export function arrivals(root) {
  if (!root) return () => {};
  let n = 0; let last = 0;
  const come = (el) => {
    const now = performance.now();
    if (now - last > 90) n = 0;
    last = now;
    if (!full()) { play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease' }); return; }
    const what = whatIs(el);
    COMING[what](el, Math.min(n, 9) * 48, n);
    if (what !== 'pin') n += 1;
    watchSpeed();
  };
  const seen = new WeakSet();
  const meet = (el) => {
    if (seen.has(el)) return;
    seen.add(el);
    if (scrolling()) return;
    const r = el.getBoundingClientRect();
    if (r.width && r.top < window.innerHeight && r.bottom > 0) come(el);
  };
  const look = (n2) => { if (n2.nodeType !== 1) return; if (n2.matches(THINGS)) meet(n2); n2.querySelectorAll(THINGS).forEach(meet); };
  const mo = new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach(look)));
  look(root);
  mo.observe(root, { childList: true, subtree: true });
  return () => mo.disconnect();
}

/** A letter brushed by the pointer swings from its pin, away from the hand that touched it. */
const PINNED = '.print, .cork-slip, .peg-card, .peg-mini';
export function swings(root) {
  const over = (e) => {
    // a letter that the page carries under a still mouse has not been touched
    if (e.pointerType !== 'mouse' || !full() || scrolling()) return;
    const letter = e.target.closest && e.target.closest('.pick-letter');
    if (!letter || letter.contains(e.relatedTarget)) return;
    // what hangs from a pin swings from it, frame and all; what is stuck down only lifts and rocks
    const hung = letter.closest(PINNED);
    const el = hung || letter;
    const r = letter.getBoundingClientRect();
    const side = e.clientX < r.left + r.width / 2 ? 1 : -1;
    const push = clamp(5 + Math.abs(e.movementX || 0) * 0.3, 5, 10) * (hung ? 1 : 0.7);
    const N = 32;
    if (!el.style.transformOrigin) el.style.transformOrigin = '50% 2%';
    play(el, Array.from({ length: N + 1 }, (_, i) => { const t = i / N; const s = Math.sin(t * Math.PI * 5) * Math.exp(-2.6 * t) * (1 - t); return { transform: `perspective(900px) rotateX(${(push * 1.6 * Math.abs(s)).toFixed(2)}deg) rotateY(${(side * push * 1.3 * s).toFixed(2)}deg) rotate(${(-side * push * s).toFixed(2)}deg)` }; }), { duration: 1500, easing: 'linear' });
  };
  root.addEventListener('pointerover', over, { passive: true });
  return () => root.removeEventListener('pointerover', over);
}

/** One room's cloth taken down to show the next. */
export const unveil = (el) => play(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease', fill: 'forwards' });

// ——— a design becoming yours ———

let landing = null;

/** The letter in your hands is turned over; `veil` is the desk coming up under it. */
export async function turnAway(el, veil) {
  if (!el || !full()) { await done(play(veil, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease', fill: 'forwards' })); return; }
  play(veil, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'ease', fill: 'forwards' });
  await done(play(el, [
    { transform: 'perspective(1500px) translate3d(0, 0, 0) rotateY(0deg)' },
    { transform: 'perspective(1500px) translate3d(0, 4px, 60px) rotateY(-24deg) rotateX(5deg)', offset: 0.42, easing: EASE.in },
    { transform: 'perspective(1500px) translate3d(0, 0, 0) rotateY(-90deg) rotateX(8deg)' },
  ], { duration: 430, easing: EASE.inOut, fill: 'forwards' }));
  const r = el.getBoundingClientRect();
  landing = { x: r.left + r.width / 2, y: r.top + r.height / 2, w: el.offsetWidth, at: performance.now() };
}

/** Whether something is on its way down to the desk. It stays so for a moment, in case the desk is laid twice. */
export const takeLanding = () => (landing && performance.now() - landing.at < 900 ? landing : null);

/** And comes round the other side as a sheet of your own, laid on the desk. */
export function land(el, from) {
  const r = el.getBoundingClientRect();
  const dx = from.x - (r.left + r.width / 2); const dy = from.y - (r.top + r.height / 2);
  const s = from.w / el.offsetWidth;
  return play(el, [
    { transform: `perspective(1500px) translate3d(${dx}px, ${dy}px, 0) rotateY(90deg) rotateX(8deg) scale(${s})`, easing: EASE.out },
    { transform: `perspective(1500px) translate3d(${dx * 0.3}px, ${dy * 0.3 - 40}px, 130px) rotateY(12deg) rotateX(14deg) scale(${1 + (s - 1) * 0.3})`, offset: 0.46, easing: EASE.in },
    { transform: 'perspective(1500px) translate3d(0, 2px, 0) rotateY(0deg) rotateX(-1.500deg) scale(1)', offset: 0.8, easing: EASE.out },
    { transform: 'perspective(1500px) translate3d(0, 0, 0) rotateY(0deg) rotateX(0deg) scale(1)' },
  ], { duration: 860, easing: 'linear' });
}

/** Two people become pen pals: their stamps come together, and are franked as one. */
export function frank(box) {
  const [a, b, mark] = ['a', 'b', 'mark'].map((k) => box.querySelector(`[data-frank="${k}"]`));
  if (!full()) { fadeIn(box, { duration: 300 }); return; }
  const fly = (el, side) => play(el, [
    { opacity: 0, transform: `perspective(900px) translate3d(${side * 210}px, -70px, 240px) rotateY(${side * 70}deg) rotate(${side * 26}deg)`, easing: EASE.in },
    { opacity: 1, transform: `perspective(900px) translate3d(${-side * 7}px, 0, 0) rotateY(0deg) rotate(${-side * 4}deg)`, offset: 0.62, easing: EASE.out },
    { opacity: 1, transform: 'perspective(900px) translate3d(0, 0, 0) rotateY(0deg) rotate(0deg)' },
  ], { duration: 820, delay: 40, easing: 'linear' });
  fly(a, -1); fly(b, 1);
  play(mark, [
    { opacity: 0, transform: 'perspective(700px) translate3d(0, -30px, 420px) rotate(-30deg)', easing: EASE.in },
    { opacity: 1, transform: 'perspective(700px) translate3d(0, 0, -30px) rotate(-11deg)', offset: 0.6, easing: EASE.out },
    { opacity: 1, transform: 'perspective(700px) translate3d(0, 0, 0) rotate(-11deg)' },
  ], { duration: 420, delay: 940, easing: 'linear' });
  play(box, [{ transform: 'none' }, { transform: 'translateY(4px)' }, { transform: 'none' }], { duration: 200, delay: 1190 });
}

// ——— keeping up ———
// If this device drops too many frames while things move, everything calms down
// for the rest of the visit: shorter, no swings, no depth.

let timing = false; let slow = 0; let tries = 0;
export function watchSpeed() {
  if (timing || !full() || tries > 12 || document.hidden) return;
  timing = true; tries += 1;
  let last = 0; let n = 0; let late = 0;
  const tick2 = (t) => {
    if (last) { n += 1; if (t - last > 42) late += 1; }
    last = t;
    if (n < 45) { requestAnimationFrame(tick2); return; }
    timing = false;
    if (document.hidden) return;
    slow = late > 13 ? slow + 1 : 0;
    if (slow >= 2) setLevel(0.5);
  };
  requestAnimationFrame(tick2);
}
