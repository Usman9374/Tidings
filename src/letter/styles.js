// Tidings — how a letter is drawn.
//
// The geometry and the styles of a sheet, everything pinned to it, and its
// envelope: plain functions of the design tables, shared by the editor
// (studio/Studio.jsx) and by every still picture of a letter elsewhere in the
// app (social/LetterView.jsx). One set of numbers, so a letter in the feed is
// the letter that was written and can never drift from it.
//
// Everything is in cqw — hundredths of the sheet's own width — so a sheet is
// right at any size. `floor` is the smallest type allowed, in px: the editor
// keeps 11 so the writing stays readable on a small window; a picture of a
// letter passes 0 and simply gets smaller, as a photograph of one would.

import { fontById, fontFit } from '../fonts.js';
import { SURFACES, ENVELOPES, STAMPS, OBJECTS } from '../data.js';

export const INK = '#201e1d';

export const paperOf = (medium, paperId) => { const l = SURFACES[medium]; return l.find((p) => p.id === paperId) || l[0]; };
export const envelopeOf = (envId) => (envId === 'none' ? null : (ENVELOPES.find((e) => e.id === envId) || ENVELOPES[0]));

export const rule = (ink, pct) => `color-mix(in srgb, ${ink} ${pct}%, transparent)`;

// Type never sets below the floor: the sheet may shrink with a short window, the
// reading size may not. The rules take the same floor, by the same factor, so
// they stay in register with the lines of writing at every size.
export function writing(p, fontId, ink = INK, floor = 11) {
  const font = fontById(fontId);
  const fit = fontFit(font.id, p.fs);
  const fsC = p.fs * fit.k;
  const lhPx = floor * p.lh / fsC;
  const atLeast = (px, cqw) => (floor ? 'max(' + px + 'px, ' + cqw + 'cqw)' : cqw + 'cqw');
  const FS = atLeast(floor, fsC.toFixed(3));
  const LH = atLeast(lhPx.toFixed(2), p.lh.toFixed(4));
  const RULE = atLeast((lhPx * 0.755).toFixed(2), (p.lh * 0.755).toFixed(3));
  const INK22 = rule(ink, 22);
  // The element IS the text area (insets, no padding) so overflow columns are
  // clipped outside it; column-* is only set when the surface really has
  // leaves. The editor, the reader's copy and the hidden mirror share this,
  // wrapping included, so they lay the text out identically. `fit` shifts the
  // box so every font's baseline sits where Courier Prime's does.
  const text = {
    position: 'absolute', zIndex: 2, margin: 0, padding: 0, border: 0, outline: 'none', background: 'none',
    top: (p.pad[0] + fit.dy) + 'cqw', right: p.pad[1] + 'cqw', bottom: (p.pad[2] - fit.dy) + 'cqw', left: p.pad[3] + 'cqw',
    overflow: 'hidden', whiteSpace: 'pre-wrap', overflowWrap: 'break-word', WebkitLineBreak: 'after-white-space',
    fontFamily: font.family, fontSize: FS, lineHeight: LH, color: ink,
    caretColor: 'var(--color-accent)', '--rule': LH, '--line': LH,
  };
  if (p.cols > 1) {
    text.columnCount = p.cols;
    text.columnGap = (p.gap || 0) + 'cqw';
    text.columnFill = 'auto';
  }
  return {
    font, fit, FS, LH, text,
    on: { k: fit.k, fs: p.fs, lh: p.lh }, // what richHtml() sets it on
    rulesBg: 'repeating-linear-gradient(to bottom, transparent 0, transparent calc(' + RULE + ' - 1px), ' + INK22 + ' calc(' + RULE + ' - 1px), ' + INK22 + ' ' + RULE + ', transparent ' + RULE + ', transparent ' + LH + ')',
  };
}

export const paperImg = (p) => (p.crop ? {
  position: 'absolute', left: p.crop.l + 'cqw', top: p.crop.t + 'cqw',
  width: p.crop.w + 'cqw', height: p.crop.w + 'cqw', objectFit: 'fill',
  maxWidth: 'none', maxHeight: 'none',
} : { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: p.fit });

export const rules = (p, bg) => ({ position: 'absolute', zIndex: 1, pointerEvents: 'none', top: p.pad[0] + 'cqw', right: p.pad[1] + 'cqw', bottom: p.pad[2] + 'cqw', left: p.pad[3] + 'cqw', background: bg });
export const marginRule = (p) => ({ position: 'absolute', zIndex: 1, top: '2cqw', bottom: '2cqw', left: (p.margin || 0) + 'cqw', width: '1px', background: 'color-mix(in srgb, var(--color-accent-2) 70%, transparent)', pointerEvents: 'none' });

// — the postcard's address side —
export const cardDivider = (ink = INK) => ({ position: 'absolute', zIndex: 1, top: '8cqw', bottom: '7cqw', left: '50cqw', width: '1px', background: rule(ink, 28), pointerEvents: 'none' });
// the three address lines sit where the design drew them: 28cqw down, one every 16% of the block's width
export const cardAddress = (p) => ({ position: 'absolute', zIndex: 3, left: '56cqw', right: (p.edge || 7) + 'cqw', top: 'calc(22.08cqw + 1px)' });
export const cardAddressLine = (w, ink = INK) => ({
  display: 'block', boxSizing: 'border-box', width: '100%', height: '5.92cqw', margin: 0, padding: '1.6cqw 0.4cqw 0',
  border: 0, borderBottom: '1px solid color-mix(in srgb, var(--color-text) 30%, transparent)', borderRadius: 0,
  background: 'none', outline: 'none', color: ink, caretColor: 'var(--color-accent)',
  fontFamily: w.font.family, fontSize: w.FS, lineHeight: 1,
});

// — what is pinned to it —

// drop-shadow on a transparent PNG casts the object's real silhouette
export function lift(mode, unit = 'cqw') {
  if (mode === 'outline') {
    const o = '0.16' + unit;
    return 'drop-shadow(' + o + ' 0 #fff) drop-shadow(-' + o + ' 0 #fff) drop-shadow(0 ' + o + ' #fff) drop-shadow(0 -' + o + ' #fff) drop-shadow(0 0.2' + unit + ' 0.3' + unit + ' color-mix(in srgb, #201e1d 26%, transparent))';
  }
  return 'drop-shadow(0 0.3' + unit + ' 0.42' + unit + ' color-mix(in srgb, #201e1d 32%, transparent))';
}

// `depth` is how far the object floats above the paper: when the reader tilts
// the sheet toward the light (--px/--py), it shifts against it.
export const placed = (o, base, depth, raised) => ({
  position: 'absolute', left: o.x + '%', top: o.y + '%', width: (base * (o.scale || 1)) + 'cqw',
  transform: 'translate(-50%, -50%) translate(calc(var(--px, 0) * ' + depth + 'cqw), calc(var(--py, 0) * ' + depth + 'cqw)) rotate(' + (o.rot || 0) + 'deg)',
  zIndex: raised ? 1000 : 10 + (o.z || 0),
});

// One of the app's own cut-outs, or a picture: from the library, or the writer's.
export const stickerOf = (k) => (k.kind === 'pic' ? { pic: k.src, w: k.w, aspect: k.aspect, title: k.title } : OBJECTS[k.kind]);

// A text box. Its words and its width grow together, so making one bigger never
// moves a word to another line; `w` alone says where its lines turn.
export const BOX_FS = 2.4;
export function textBox(b) {
  const fit = fontFit(b.fontId, BOX_FS);
  return {
    on: { k: fit.k, fs: BOX_FS },
    text: {
      display: 'block', width: '100%', minHeight: '1.3em', margin: 0, padding: 0, border: 0, outline: 'none', background: 'none',
      whiteSpace: 'pre-wrap', overflowWrap: 'break-word', fontFamily: fontById(b.fontId).family,
      fontSize: (BOX_FS * fit.k * (b.scale || 1)).toFixed(3) + 'cqw', lineHeight: 1.3, color: INK, caretColor: 'var(--color-accent)',
    },
  };
}

export const stickerImg = (mode) => ({ display: 'block', width: '100%', height: 'auto', filter: lift(mode, 'cqw') });

export const polaroid = (shape, k) => ({
  frame: { background: '#fbfaf8', padding: (0.9 * k) + 'cqw ' + (0.9 * k) + 'cqw 0', filter: 'drop-shadow(0 0.5cqw 0.9cqw color-mix(in srgb, #201e1d 26%, transparent))' },
  photo: { position: 'relative', width: '100%', aspectRatio: '1 / ' + shape.aspect, background: '#e3e1de' },
  caption: {
    display: 'block', width: '100%', border: 0, outline: 'none', background: 'none', textAlign: 'center',
    fontFamily: "'Courier Prime', ui-monospace, monospace", fontSize: (1.05 * k) + 'cqw', lineHeight: 1.1,
    padding: (0.7 * k) + 'cqw 0 ' + (1.1 * k) + 'cqw', color: INK,
  },
});

// multiply is what makes a signature read as ink rather than a pasted rectangle
// — but applied to an empty slot it only greys out its own dashed outline
export const signature = (p, signed) => ({
  position: 'absolute', zIndex: 9, right: (p.pad[1] + 1) + 'cqw', bottom: (p.pad[2] + 1) + 'cqw',
  width: '22cqw', height: '7cqw', mixBlendMode: signed ? 'multiply' : 'normal',
});

// — the envelope —

export const envelopeInk = (env) => (env && env.ink) || INK;

export const envelopeBody = (env, colour) => ({
  position: 'relative', width: '100%', aspectRatio: '1 / ' + env.aspect,
  background: env.plain ? colour : 'transparent', transition: 'background-color 400ms ease',
  color: envelopeInk(env), '--color-text': envelopeInk(env), containerType: 'inline-size',
  filter: 'drop-shadow(0 18px 26px color-mix(in srgb, #201e1d 17%, transparent)) drop-shadow(0 2px 4px color-mix(in srgb, #201e1d 13%, transparent))',
});

// hinged along its top edge, so it folds up and back when opened
export const envelopeFlap = (env) => (env.plain
  ? { position: 'absolute', left: 0, top: 0, right: 0, height: '63%', clipPath: 'polygon(0 0, 100% 0, 50% 100%)', background: 'linear-gradient(180deg, color-mix(in srgb, #201e1d 5%, transparent) 0%, color-mix(in srgb, #201e1d 11%, transparent) 100%)', zIndex: 2, transformOrigin: '50% 0' }
  : null);

// The address is written, not drawn: three real lines, in the same hand as the
// letter, sized off the envelope so they hold up however small it gets.
export const envelopeAddress = (env, family, floor = 10) => ({
  block: env.addr ? { position: 'absolute', left: env.addr[0] + '%', top: env.addr[1] + '%', width: env.addr[2] + '%', zIndex: 3, color: envelopeInk(env) } : null,
  label: { fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: floor ? 'max(9px, 3.6cqw)' : '3.6cqw', letterSpacing: '0.14em', textTransform: 'uppercase', opacity: 0.55, marginBottom: '0.6cqw' },
  line: {
    display: 'block', boxSizing: 'border-box', width: '100%', margin: 0, padding: '0 0.4cqw 0.7cqw',
    border: 0, borderBottom: '1px solid ' + rule(envelopeInk(env), 48), borderRadius: 0, background: 'none', outline: 'none',
    marginBottom: '1.5cqw', color: envelopeInk(env), caretColor: 'var(--color-accent)',
    fontFamily: family, fontSize: floor ? 'max(' + floor + 'px, 4.9cqw)' : '4.9cqw', lineHeight: 1.25,
    // the block is kept clear of the wax seal, so a long line trails off rather than running under it
    textOverflow: 'ellipsis',
  },
});

export const envelopeStamp = (env) => ({ position: 'absolute', right: env.stamp[0] + '%', top: env.stamp[1] + '%', width: env.stamp[2] + '%', zIndex: 4, transform: 'rotate(2deg)', filter: 'drop-shadow(0 2px 3px color-mix(in srgb, #201e1d 26%, transparent))' });

export const envelopeSeal = (env) => ({
  position: 'absolute', left: env.seal[0] + '%', top: env.seal[1] + '%', transform: 'translate(-50%, -50%)', zIndex: 5,
  width: env.seal[2] + '%', height: 'auto', filter: 'drop-shadow(0 3px 5px color-mix(in srgb, #201e1d 30%, transparent))',
});

// The stamp on it, and whether it is a real one: a postal mark chosen in its
// place is not cancelled again.
export function stampOf(letter) {
  const pick = (STAMPS[letter.country] || [])[letter.stampIdx] || STAMPS.JAPAN[0];
  return { src: (OBJECTS[pick.obj] || OBJECTS.stampNippon).src, value: pick.value, franked: /^stamp/.test(pick.obj) };
}

// The cancellation. Its ring sits over the stamp's inner edge and spills onto
// the envelope; its bars trail away to the left. Placed in cqw off the stamp's
// own box: top% is of the envelope's height, which is its width times
// env.aspect; a stamp stands a little taller than it is wide.
export const envelopePostmark = (env, rot) => ({
  position: 'absolute', zIndex: 4, pointerEvents: 'none', overflow: 'visible',
  left: (100 - env.stamp[0] - env.stamp[2] * 0.62) + 'cqw',
  top: (env.stamp[1] * env.aspect + env.stamp[2] * 0.57) + 'cqw',
  width: (env.stamp[2] * 1.18 * 260 / 92) + 'cqw', aspectRatio: '260 / 120',
  transform: 'translate(-73.1%, -50%) rotate(' + rot + 'deg)', transformOrigin: '73.1% 50%',
  color: '#272b3b', opacity: 0.8, mixBlendMode: 'multiply',
});
