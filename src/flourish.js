// Tidings — flourishes.
//
// Motion of the app's own, on top of the Claude Design layer in motion.js: the
// small things a desk of paper, ink and post would do, each one answering
// something the writer did. Same rules as motion.js — Web Animations only,
// nothing React owns, and the same three levels: full; calm (smaller, shorter);
// off (nothing at all, and every sequence still resolves).

import { play, on, full } from './motion';

const hidden = () => typeof document !== 'undefined' && document.hidden;
// Remove a throwaway node when its animation ends, or after `ms` regardless.
const sweep = (node, an, ms) => {
  const rm = () => { if (node.isConnected) node.remove(); };
  if (an && an.finished) an.finished.then(rm, rm);
  setTimeout(rm, ms);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ——— the nib ———

// Click on blank paper and the writing jumps there; this is the pen coming
// down. A bead of ink lands where the caret now sits and soaks into the paper:
// a dark, uneven drop swells and fades, and around it a paler wick spreads and
// slows, the way ink runs along the fibres. x, y are px in `layer`; h is the
// height of a line of writing; ink is the letter's own colour.
export function nib(layer, x, y, h, ink) {
  if (!layer || !on() || hidden()) return;
  const calm = !full();
  const turn = Math.round(Math.random() * 360);
  const spot = (size, css) => {
    const s = document.createElement('span');
    s.style.cssText = 'position:absolute;pointer-events:none;mix-blend-mode:multiply;'
      + 'left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;width:' + size.toFixed(1) + 'px;height:' + size.toFixed(1) + 'px;'
      + 'margin:' + (-size / 2).toFixed(1) + 'px 0 0 ' + (-size / 2).toFixed(1) + 'px;' + css;
    layer.appendChild(s);
    return s;
  };
  const d = Math.max(5, h * (calm ? 0.32 : 0.42));
  const bead = spot(d, 'border-radius:47% 53% 51% 49% / 52% 46% 54% 48%;'
    + 'background:radial-gradient(circle at 44% 42%, ' + ink + ' 0 46%, color-mix(in srgb, ' + ink + ' 78%, transparent) 58%, transparent 70%);');
  const b = play(bead, [
    { transform: `rotate(${turn}deg) scale(.25)`, opacity: 0 },
    { transform: `rotate(${turn}deg) scale(1.1)`, opacity: 0.95, offset: 0.12 },
    { transform: `rotate(${turn}deg) scale(1)`, opacity: 0.8, offset: 0.45 },
    { transform: `rotate(${turn + 8}deg) scale(.9)`, opacity: 0 },
  ], { duration: 820, easing: 'cubic-bezier(.2,.7,.3,1)' });
  sweep(bead, b, 1100);
  if (calm) return;
  const halo = spot(d * 2.7, 'border-radius:58% 42% 47% 53% / 45% 55% 45% 55%;filter:blur(.6px);'
    + 'background:radial-gradient(closest-side, color-mix(in srgb, ' + ink + ' 26%, transparent), color-mix(in srgb, ' + ink + ' 9%, transparent) 62%, transparent);');
  const w = play(halo, [
    { transform: `rotate(${turn + 40}deg) scale(.3)`, opacity: 0 },
    { transform: `rotate(${turn + 40}deg) scale(.78)`, opacity: 0.9, offset: 0.2 },
    { transform: `rotate(${turn + 54}deg) scale(1.38)`, opacity: 0 },
  ], { duration: 940, easing: 'cubic-bezier(.15,.6,.3,1)' });
  sweep(halo, w, 1300);
}

// ——— the post ———

// The stamp is cancelled on its way out: a rubber date-stamp comes down on it.
// The impression lands with a small squash, the envelope gives a little under
// the blow, and the ink settles a shade lighter as it dries. `mark` keeps its
// resting placement (translate + rotate) in its own inline transform; every
// frame starts from it. Resolves just after the blow, so the envelope can
// already be on its way while the ink is still drying.
export function frank(mark, env) {
  if (!mark || !on() || hidden()) return Promise.resolve();
  const B = mark.style.transform || '';
  const settle = getComputedStyle(mark).opacity;
  play(mark, [
    { opacity: 0, transform: B + ' scale(1.22)', filter: 'blur(1.6px)' },
    { opacity: 1, transform: B + ' scale(.965)', filter: 'blur(0px)', offset: 0.22 },
    { opacity: 1, transform: B + ' scale(1.012)', offset: 0.46 },
    { opacity: settle, transform: B + ' scale(1)' },
  ], { duration: 460, easing: 'cubic-bezier(.5,0,.3,1)' });
  if (env && full()) {
    play(env, [
      { transform: 'none' },
      { transform: 'translateY(2px) scale(.996)', offset: 0.3 },
      { transform: 'none' },
    ], { duration: 300, delay: 80, easing: 'cubic-bezier(.3,.7,.4,1)' });
  }
  return wait(full() ? 300 : 200);
}

// ——— the hand ———

// A signature writes itself in, left to right: a slanted pen-edge sweeps across,
// slowly as a hand does setting down, then running through to the end.
export function sign(img, opts) {
  const o = opts || {};
  const G = 'linear-gradient(100deg, #000 calc(var(--reveal) - 12%), transparent var(--reveal))';
  return play(img, [
    { maskImage: G, WebkitMaskImage: G, '--reveal': '0%' },
    { maskImage: G, WebkitMaskImage: G, '--reveal': '112%' },
  ], { duration: o.duration || 1100, delay: o.delay || 0, easing: 'cubic-bezier(.55,.1,.35,1)' });
}

// ——— the machine ———

// Return on the typewriter turns the platen a line: the sheet clicks up twice
// against the ratchet, then settles back, while the carriage runs home.
export function lineFeed(sheet) {
  if (!full()) return null;
  return play(sheet, [
    { transform: 'none', easing: 'steps(2, end)' },
    { transform: 'translateY(-3px)', offset: 0.45, easing: 'cubic-bezier(.3,.7,.4,1)' },
    { transform: 'none' },
  ], { duration: 320 });
}

// ——— the hand on the cut-outs ———

// A turning cut-out found its notch — upright, or the next 15° with Shift: the
// knob gives a single tick, so the snap is felt as well as seen.
export function detent(knob) {
  if (!knob) return null;
  return play(knob, [
    { transform: 'scale(1)' },
    { transform: 'scale(1.5)', offset: 0.28 },
    { transform: 'scale(1)' },
  ], { duration: 280, easing: 'cubic-bezier(.34,1.45,.62,1)' });
}

// Shake a polaroid while its photograph is still developing, and it hurries
// along, the way people shake instant photographs. The brisker the shake, the
// faster — up to four times — and it never slows again.
export function hurry(wrap, vx) {
  const img = wrap && wrap.querySelector('[data-m-photo]');
  const a = img && img.getAnimations().find((x) => x.id === 'develop');
  if (!a || a.playState !== 'running') return;
  const rate = Math.min(4, 1 + Math.abs(vx) * 1.6);
  if (rate > (a.playbackRate || 1) + 0.05) a.updatePlaybackRate(rate);
}

// ——— the drawers ———

// When a menu opens, the tick by the current choice is drawn in with a pen
// stroke, just after its row has arrived.
export function ticks(panel) {
  if (!panel || !on()) return;
  const rows = Array.from(panel.querySelectorAll('[data-m-row]'));
  panel.querySelectorAll('[data-f-tick]').forEach((path) => {
    const svg = path.closest('svg');
    if (!svg || svg.style.visibility === 'hidden') return;
    const i = Math.max(0, rows.indexOf(path.closest('[data-m-row]')));
    play(path, [
      { strokeDasharray: '1', strokeDashoffset: '1' },
      { strokeDasharray: '1', strokeDashoffset: '0' },
    ], { duration: 360, delay: 210 + Math.min(i, 30) * 14, easing: 'cubic-bezier(.6,0,.3,1)' });
  });
}
