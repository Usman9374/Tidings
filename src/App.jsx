import React from 'react';
import { flushSync } from 'react-dom';
import * as M from './motion';
import * as F from './flourish';
import { R, DIARY_HERO, POSTCARD_HERO } from './assets';
import {
  SEED_FRONT, SEED_BACK, SEED_TW, SEED_PHOTO, SURFACES, OBJECTS, GROUPS, STICKER_TABS,
  SEAL_CHOICES, ENVELOPES, STAMPS, POLAROID_SHAPES, SCALE_LIMITS, FORMATS, SKELETONS,
  DESKS, BACKDROP_SWATCHES, BACKDROPS, BACKDROP_SPRITE, HD_MIN, MACHINES, MACHINE_SHEETS,
  keyMapFor, words, trimWords,
} from './data';
import { loadDraft, saveDraft, draftChanged } from './draft';
import {
  LETTER_FONTS, FONT_GROUPS, DEFAULT_FONT, fontById, fontFit, loadFaces, prepareFont, prepareAll, previewScale,
} from './fonts';
import {
  caretFromPoint, nextChar, textOffset, measureEnd, focusAt, padTo, replaceAll,
  selectionOffsets, spaceWidth, isTyping,
} from './editing';
import Header from './screens/Header';
import Chooser from './screens/Chooser';
import Desk from './screens/Desk';
import Typewriter from './screens/Typewriter';
import Toolbar from './screens/Toolbar';
import { postDate } from './components/Postmark';

const INK = '#201e1d';
const LIGHT_INK = '#f3f2f2';
const LINK = 'https://tidings.letters/r/7f42a9';
const LEVELS = { Full: 1, Calm: 0.5, Off: 0 };
const STEP_T = 'left 560ms cubic-bezier(.2,.8,.2,1), width 560ms cubic-bezier(.2,.8,.2,1), opacity 300ms ease';

// A diary is not posted; a letter and a postcard both are, and so both get the
// envelope step — where "No envelope" is one of the choices.
const ENVELOPED = { page: true, postcard: true, diary: false };

// A letter is a stack of sheets, each written on both sides; a postcard carries
// its address lines on the side they were written on.
const sheetOf = (front, back) => ({
  front: front || '', back: back || '', addresses: { front: ['', '', ''], back: ['', '', ''] },
});

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const rule = (ink, pct) => `color-mix(in srgb, ${ink} ${pct}%, transparent)`;
const sentence = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// The tray's cut-outs lie at slight angles, as they would in a box of them.
const TILT = [-9, 6, -4, 11, -7, 3, -6, 8, -3, 5, -8, 4];

// Relative luminance; below ~0.19 light ink out-contrasts the dark ink.
function luminance(hex) {
  const n = parseInt(String(hex).replace('#', ''), 16) || 0;
  const lin = (c) => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}
const isDark = (hex) => luminance(hex) < 0.19;

// A picture's average colour, from an 8×8 downscale of it.
function avgHex(img) {
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 8;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, 8, 8);
  const d = g.getImageData(0, 0, 8, 8).data;
  const sum = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) { sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; }
  return '#' + sum.map((n) => Math.round(n / (d.length / 4)).toString(16).padStart(2, '0')).join('');
}

// Motion warnings never take the app down with them.
const safely = (fn) => { try { fn(); } catch (err) { console.warn('motion: ' + String((err && err.stack) || err)); } };

// Right after the screen changes, the second press of a double-click lands on
// whatever now sits under the pointer — the next screen's own button. Those
// presses are dropped for a moment after a move: any press at all for the
// first 300ms (no one can aim at a screen that fast; a double-click whose
// pointer drifted counts as two single clicks), the second press of a
// double-click for a second, and a keyboard press (Enter's repeat) for 350ms.
const SETTLE_ANY = 300;
const SETTLE_DOUBLE = 1000;
const SETTLE_KEY = 350;
// A two-press confirm ("Replace your letter?") needs a real second press, not
// the other half of a double-click.
const CONFIRM_GAP = 400;

// Enter or Space on something that acts as a button — once per press, not on repeat.
const pressKeys = (fn) => (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); fn(); }
};

// What the app opens with when nothing has been kept on this device.
const seedState = () => ({
  medium: 'diary',
  paperId: 'dot',
  sheets: [sheetOf(SEED_FRONT, SEED_BACK)],
  sheetIdx: 0,
  side: 'front',
  full: false,
  fontId: DEFAULT_FONT,
  fontsTick: 0,
  desk: DESKS[0],
  backdrop: null,
  backdropNote: '',
  stickers: [
    { id: 1, kind: 'foil01', x: 92, y: 7, rot: -14, scale: 1, z: 1 },
    { id: 2, kind: 'foil04', x: 6, y: 91, rot: 11, scale: 1, z: 2 },
    { id: 3, kind: 'goldfish', x: 84, y: 92, rot: -5, scale: 1, z: 3 },
  ],
  stickerMode: 'shadow',
  stickerTab: 'foil',
  polaroids: [
    // low and to the right, clear of the writing on every paper the app opens on
    { id: 4, shape: 'landscape', x: 77, y: 75, rot: 2.4, scale: 1, z: 4, caption: 'the kitchen table at four', src: SEED_PHOTO },
  ],
  selected: null,
  zTop: 4,
  signature: { on: false, src: '' },
  spell: false,
  format: 'love letter',
  envId: 'cream-open',
  envAddress: ['', '', ''],
  envColour: '#efece7',
  seal: 'sealSun',
  country: 'JAPAN',
  stampIdx: 0,
  opened: false,
  flipped: false,
  flipping: false,
  sealBroken: false, // the wax has been cracked; its halves fell away, so the seal stays hidden
  franking: false,   // the stamp is being cancelled on its way out (shows the postmark on S4)
  postmark: { seed: 7, rot: -9 }, // this letter's own strike: its ink grain and its angle
  bg: [null, null],  // the two backdrop layers that cross-fade, and which one is on top
  bgTop: 0,
  copied: null,      // which copy word last succeeded, so only that one reports it
  copyFail: null,    // …and which one the clipboard refused
  confirmSend: false,
  confirmNew: false,
  fileError: false,
  twText: SEED_TW,
  machine: 'burgundy',
  twSheet: 0,
  nextId: 20,
  docSeq: 0,
});

/**
 * Tidings — write a letter by hand or on a typewriter, dress it with cut-outs,
 * seal it in an envelope and send it.
 *
 * All state and every computed style lives here; `renderVals()` returns the one
 * object the screen components read from, so the screens stay presentational
 * and the design numbers stay in data.js.
 *
 * Screens: 1 pick a path · 2 pick a medium · 3 write · 4 envelope · 5 send
 *          6 typewriter · 7 typed result
 */
export default class App extends React.Component {
  rootRef = React.createRef();
  lampRef = React.createRef();       // the backdrop and the lamp: all the pointer's light lands here
  stepsRef = React.createRef();
  surfRef = React.createRef();
  writeRef = React.createRef();
  mirrorRef = React.createRef();
  fieldRef = React.createRef();
  twRef = React.createRef();
  fileRef = React.createRef();

  flashT = {};                       // the transient() timers, cleared on unmount
  urls = new Set();                  // object URLs this app created, revoked on removal
  nav = { idx: 0, screens: [] };     // this session's slice of browser history
  composing = false;
  stops = [];                        // what to cancel when the screen changes: loops, follows, timers
  navEpoch = 0;                      // bumped on every move between screens; a sequence that
                                     // outlives its screen sees the change and stands down
  movedAt = 0;                       // when the screen last changed (the double-click guard)
  popPending = false;                // a Back is on its way through browser history
  sheetBusy = false;                 // a sheet is mid-turn, mid-page or mid-paper-swap
  armedAt = {};                      // when each two-press confirm was armed
  bgSeq = 0;                         // bumped by every desk pick, so a slow picture can't win late
  warmed = new Set();                // pictures already fetched ahead of the screen that shows them
  draftDirty = false;                // the kept letter is behind what's on the desk

  constructor(props) {
    super(props);
    // The letter kept on this device, if any. An explicit startScreen still wins.
    const kept = loadDraft();
    this.pendingBackdrop = kept && kept.backdropId ? BACKDROPS.find((b) => b.id === kept.backdropId) : null;
    this.state = Object.assign(seedState(), kept ? kept.fields : null, {
      screen: (props && props.startScreen) || (kept && kept.fields.screen) || 1,
    });
  }

  componentDidMount() {
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('popstate', this.onPop);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('pagehide', this.flushDraft);
    document.addEventListener('visibilitychange', this.onVisibility);
    document.addEventListener('beforeinput', this.onBeforeInput, true);
    // A reload keeps the browser's history entries, so carry on from the index the
    // current entry already has rather than starting the count again at 0.
    const hs = window.history.state;
    const td = hs && Number.isInteger(hs.td) && hs.td >= 0 ? hs.td : 0;
    this.nav = { idx: td, screens: [] };
    this.nav.screens[td] = this.state.screen;
    window.history.replaceState({ td, screen: this.state.screen }, '');
    prepareFont(fontById(DEFAULT_FONT)).catch(() => {});
    // a kept letter in another hand: fit that face too, then redraw with it
    if (this.state.fontId !== DEFAULT_FONT) this.pickFont(fontById(this.state.fontId));
    if (this.state.screen === 3) this.warmFaces();
    this.syncDoc();
    this.syncMotion();
    this.placeStepBar();
    this.untrack = M.track(this.lampRef.current);
    // The field changes size for more than the window: a toolbar that wraps, a
    // stamp picture that arrives and gives its row height. Whatever moves it,
    // the sheet may now be full or no longer full — measure again.
    if (window.ResizeObserver && this.fieldRef.current) {
      this.fieldWatch = new ResizeObserver(this.onResize);
      this.fieldWatch.observe(this.fieldRef.current);
    }
    // The first arrival also presses the masthead in. Set here rather than as a
    // field, so StrictMode's second mount replays the arrival the same way.
    this.firstEntry = true;
    safely(() => this.enterScreen(0, this.state.screen));
    this.checkFull();
    // opened straight onto the machine (a kept letter): the paper takes the keyboard
    if (this.state.screen === 6) this.paperReady();
    this.syncLeaveGuard();
  }

  // The typewriter's paper takes the keyboard with the carriage at the end of
  // what is already typed, so the first keystrokes carry on from there instead
  // of landing in front of the page's first line. preventScroll: the sheet may
  // still be winding in, and a scroll to it would jolt the field.
  paperReady() {
    const ta = this.twRef.current;
    if (!ta) return;
    ta.focus({ preventScroll: true });
    const end = ta.value.length;
    try { ta.setSelectionRange(end, end); } catch (err) { /* not a text field */ }
  }

  // After every change: keep the letter, sync the editor, and see whether the
  // writing now runs off the sheet (measureFull) before any motion measures.
  componentDidUpdate(prevProps, prevState) {
    const s = this.state;
    // Keep the letter — scheduled first, so the early returns below can't skip it.
    if (draftChanged(prevState, s)) this.queueSave();
    this.syncLeaveGuard();
    this.syncMotion();
    this.syncDoc();
    // Arriving at the machine with nothing focused means the first keystrokes
    // light up the keys and type nothing — so hand the paper the keyboard.
    if (s.screen === 6 && prevState.screen !== 6) this.paperReady();
    this.placeStepBar();
    const full = this.measureFull();
    if (full !== s.full) {
      // The nudge word is about to come or go, which can wrap the toolbar and
      // resize the field. Motion measures the page, so it waits for that render
      // (still before paint) and then compares against where this one started.
      if (!this.settling) this.settling = prevState;
      this.setState({ full });
      return;
    }
    const ps = this.settling || prevState;
    this.settling = null;
    if (ps.screen !== s.screen) { safely(() => this.enterScreen(ps.screen, s.screen)); return; }
    // a move that came back to the same screen leaves no positions to carry
    this.snap = null;
    safely(() => this.reactTo(ps));
  }

  componentWillUnmount() {
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('popstate', this.onPop);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pagehide', this.flushDraft);
    window.removeEventListener('beforeunload', this.onBeforeUnload);
    this.guarding = false;
    document.removeEventListener('visibilitychange', this.onVisibility);
    document.removeEventListener('beforeinput', this.onBeforeInput, true);
    Object.values(this.flashT).forEach(clearTimeout);
    // Not flushed here: an unmount after a crash must not keep the state that crashed.
    clearTimeout(this.saveT);
    clearTimeout(this.popT);
    cancelAnimationFrame(this.resizeRaf);
    this.resizeRaf = 0;
    if (this.fieldWatch) { this.fieldWatch.disconnect(); this.fieldWatch = null; }
    this.stopAll();
    if (this.untrack) this.untrack();
    this.urls.forEach((u) => URL.revokeObjectURL(u));
    this.urls.clear();
  }

  // — the kept letter —

  queueSave() {
    this.draftDirty = true;
    clearTimeout(this.saveT);
    this.saveT = setTimeout(this.flushDraft, 400);
  }

  // Only when something changed since the last save: an idle second tab closing
  // must not write its older letter over a newer one.
  flushDraft = () => {
    clearTimeout(this.saveT);
    if (!this.draftDirty) return;
    this.draftDirty = false;
    saveDraft(this.state);
  };

  onVisibility = () => { if (document.hidden) this.flushDraft(); };

  // The sample letter the app opens with, word for word.
  pristine() {
    const s = this.state;
    return s.sheets.length === 1 && s.sheets[0].front === SEED_FRONT && s.sheets[0].back === SEED_BACK && s.twText === SEED_TW;
  }

  // Nothing written, placed or signed.
  blank() {
    const s = this.state;
    return !this.hasLetter() && !s.twText.trim() && !s.stickers.length && !s.polaroids.length && !s.signature.on;
  }

  // Pictures the writer added: blob: URLs, which a reload can't bring back.
  ownPictures() {
    const s = this.state;
    return s.polaroids.some((o) => /^blob:/.test(o.src || '')) || /^blob:/.test(s.signature.src || '');
  }

  // The writer has made this letter their own: worth a "Start a new letter".
  letterHasWork() { return (!this.pristine() && !this.blank()) || this.ownPictures(); }

  // Leaving would lose something, or the writer would want to be asked first.
  leaveLoses() { return this.letterHasWork() || (!!this.state.backdrop && this.state.backdrop.id === 'own'); }

  // The browser asks before the page is closed or reloaded — but the listener is
  // only attached while there is something to ask about, so a fresh visit keeps
  // the browser's instant back/forward cache.
  syncLeaveGuard() {
    const want = this.leaveLoses();
    if (want === !!this.guarding) return;
    this.guarding = want;
    if (want) window.addEventListener('beforeunload', this.onBeforeUnload);
    else window.removeEventListener('beforeunload', this.onBeforeUnload);
  }

  onBeforeUnload = (e) => {
    this.flushDraft();
    e.preventDefault();
    e.returnValue = '';
    return '';
  };

  // The letter on this device, cleared: one blank sheet, a blank typewriter page,
  // nothing pinned or signed. The paper, the hand, the desk, the envelope and its
  // seal are the writer's preferences and stay. Two presses, like every
  // replacement in the app.
  newLetter() {
    if (!this.state.confirmNew) { this.arm('confirmNew'); return; }
    if (!this.ripe('confirmNew')) return;
    clearTimeout(this.flashT.confirmNew);
    const s = this.state;
    s.polaroids.forEach((o) => { if (o.src) this.revoke(o.src); });
    if (s.signature.src) this.revoke(s.signature.src);
    this.navEpoch += 1; // anything still turning a sheet of the old letter stands down
    this.sheetBusy = false;
    this.setState((v) => ({
      confirmNew: false,
      sheets: [sheetOf()], sheetIdx: 0, side: 'front', full: false,
      stickers: [], polaroids: [], selected: null,
      signature: { on: false, src: '' },
      envAddress: ['', '', ''],
      twText: '',
      opened: false, flipped: false, flipping: false, sealBroken: false,
      docSeq: v.docSeq + 1,
    }));
  }

  // — a two-press confirm —

  arm(field) {
    this.armedAt[field] = performance.now();
    this.transient(field, true, 5000);
  }

  ripe(field) { return performance.now() - (this.armedAt[field] || 0) >= CONFIRM_GAP; }

  // — the double-click guard —

  // Swallow the second press of a double-click (or a keyboard press) that lands
  // just after the screen changed: it was meant for the button that has gone.
  // Clicks the app makes itself (a hidden file input's) are never touched.
  onRootClick = (e) => {
    const ne = e.nativeEvent;
    if (!ne || !ne.isTrusted) return;
    const since = performance.now() - this.movedAt;
    if (since < SETTLE_ANY || (e.detail >= 2 && since < SETTLE_DOUBLE) || (e.detail === 0 && since < SETTLE_KEY)) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  // — window size —

  // The step trail comes back on a wider window, and a smaller sheet may now be
  // full: re-place the one and re-measure the other, at most once a frame —
  // on a window resize, and whenever the field itself changes size.
  onResize = () => {
    if (this.resizeRaf) return;
    this.resizeRaf = requestAnimationFrame(() => {
      this.resizeRaf = 0;
      this.placeStepBar();
      this.checkFull();
    });
  };

  // Whether the writing has run off the sheet: a fixed-height multi-column box
  // overflows along the INLINE axis, so a full diary spread grows scrollWidth,
  // not scrollHeight — test both, on whichever text element this screen has
  // (the editor on 3, the reader's copy on 4 and 5).
  measureFull() {
    const surf = this.surfRef.current;
    const el = surf && surf.querySelector('[data-text]');
    const over = !!el && (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2);
    // The untouched sample letter is the app's text, not the writer's: where a
    // sheet is smaller than the one it was written for (the envelope screen's
    // half-height sheet, a phone's short landscape sheet, a large-type paper) it
    // runs past the end, but that is no reason to open on a warning. The
    // writer's own words are measured as always.
    return over && !this.pristine();
  }

  checkFull() {
    const full = this.measureFull();
    if (full !== this.state.full) this.setState({ full });
  }

  // — fetched ahead —

  // Pictures the next screen will want, fetched while the browser is idle, so
  // they are in hand when that screen flies them in.
  warmImages(urls) {
    const todo = urls.filter((u) => u && !this.warmed.has(u));
    if (!todo.length) return;
    todo.forEach((u) => this.warmed.add(u));
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 600));
    idle(() => todo.forEach((u) => { const img = new Image(); img.decoding = 'async'; img.src = u; }));
  }

  warmNext(to) {
    const s = this.state;
    const src = (key) => (OBJECTS[key] ? R(OBJECTS[key].src) : null);
    if (to === 1) {
      // the chooser's second screen, and the sheet the typewriter winds in
      this.warmImages([DIARY_HERO, POSTCARD_HERO, R((MACHINE_SHEETS[s.twSheet] || MACHINE_SHEETS[0]).img)]);
    } else if (to === 2) {
      // the open book a diary starts on, and what is pinned to the letter
      this.warmImages([R(SURFACES.diary[0].img)]
        .concat(s.stickers.map((k) => src(k.kind)), s.polaroids.map((o) => (o.src ? R(o.src) : null))));
    } else if (to === 3) {
      // the envelope step: the envelope itself, its seal and its stamp
      const env = ENVELOPES.find((e) => e.id === s.envId);
      const stamp = (STAMPS[s.country] || [])[s.stampIdx];
      this.warmImages([env && env.img ? R(env.img) : null, src(s.seal), stamp ? src(stamp.obj) : null]);
    }
  }

  // — motion plumbing —

  syncMotion() {
    const p = this.props || {};
    M.setLevel(LEVELS[p.motion] ?? 1);
    M.setTilt(p.tilt ?? 7);
  }

  q(sel) { const r = this.rootRef.current; return r ? r.querySelector(sel) : null; }
  qa(sel) { const r = this.rootRef.current; return r ? Array.from(r.querySelectorAll(sel)) : []; }

  stopAll() {
    const st = this.stops;
    this.stops = [];
    st.forEach((f) => { try { f(); } catch (e) { /* already gone */ } });
    if (this.stopTyping) { this.stopTyping(); this.stopTyping = null; }
  }

  later(fn, ms) { const t = setTimeout(fn, ms); this.stops.push(() => clearTimeout(t)); }

  // Whether the screen a sequence started on is still the one showing.
  stay(epoch) { return epoch === this.navEpoch; }

  // A sheet's change made while it is edge-on or faded: committed at once, so
  // the second half of the turn already shows the other side. Refuses (and so
  // ends the turn) if the writer has moved to another screen meanwhile.
  swap(epoch, patch) {
    if (!this.stay(epoch)) return false;
    flushSync(() => this.setState(patch));
    return undefined;
  }

  // Where the moving things were, taken before a screen change so the next
  // screen can carry them across.
  snapshot() {
    const r = (sel) => { const el = this.q(sel); return el ? el.getBoundingClientRect() : null; };
    return { sheet: r('[data-m-sheet]'), envwrap: r('[data-m-envwrap]'), twsheet: r('[data-m-twsheet]'), machine: r('[data-m-machine]') };
  }

  // The masthead's underline sits under the current step and slides between them.
  placeStepBar() {
    const nav = this.stepsRef.current;
    const bar = nav && nav.querySelector('[data-m-stepbar]');
    if (!bar) return;
    const cur = nav.querySelector('[aria-current="step"]');
    if (!cur || !nav.offsetParent) { bar.style.opacity = '0'; return; }
    const n = nav.getBoundingClientRect();
    const c = cur.getBoundingClientRect();
    const first = !bar.style.width;
    if (first) bar.style.transition = 'none';
    bar.style.left = (c.left - n.left) + 'px';
    bar.style.width = c.width + 'px';
    bar.style.opacity = '1';
    if (first) { bar.getBoundingClientRect(); bar.style.transition = STEP_T; }
  }

  // The writing surface is an uncontrolled contentEditable so it can carry real
  // columns and keep the caret; text is pushed in only when the sheet changes.
  // The font isn't part of the key — changing it restyles, never re-pushes.
  docKey() {
    const s = this.state;
    return [s.medium, s.paperId, s.sheetIdx, s.side, s.docSeq, s.screen].join('|');
  }

  syncDoc() {
    const el = this.writeRef.current;
    // An accent or IME composition cut off by leaving the screen never sends its
    // compositionend; without this every later keystroke would be ignored.
    if (!el) { this._docKey = null; this.composing = false; return; }
    const key = this.docKey();
    if (this._docKey === key) return;
    this._docKey = key;
    this.composing = false;
    el.textContent = this.activeText();
  }

  limit() { return (this.props && this.props.wordLimit) || 700; }
  paper() { const l = SURFACES[this.state.medium]; return l.find((p) => p.id === this.state.paperId) || l[0]; }
  // null when the letter travels without one
  envelope() { return this.state.envId === 'none' ? null : (ENVELOPES.find((e) => e.id === this.state.envId) || ENVELOPES[0]); }
  machine() { return MACHINES[this.state.machine] || MACHINES.burgundy; }
  sheet() { return this.state.sheets[this.state.sheetIdx] || this.state.sheets[0]; }
  activeText() { return this.sheet()[this.state.side] || ''; }
  totalWords() { return this.state.sheets.reduce((n, sh) => n + words(sh.front) + words(sh.back), 0); }

  // Every write lands on the sheet being written on, on the side facing up.
  setSideText(text, extra, done) {
    this.setState((s) => Object.assign({
      sheets: s.sheets.map((sh, i) => (i === s.sheetIdx ? Object.assign({}, sh, { [s.side]: text }) : sh)),
    }, typeof extra === 'function' ? extra(s) : extra), done);
  }

  // One sheet motion at a time. A second Turn over, page or paper pressed while
  // the sheet is still moving is ignored, rather than stacking a second motion
  // on the first and jolting it back to the start. Freed when the motion
  // settles, or by any move to another screen.
  sheetMove(run) {
    if (this.sheetBusy) return;
    this.sheetBusy = true;
    const epoch = this.navEpoch;
    const free = () => { if (this.navEpoch === epoch) this.sheetBusy = false; };
    let p = null;
    try { p = run(); } finally { Promise.resolve(p).then(free, free); }
  }

  // A fresh sheet on top of the stack, turned to its front. From the envelope or
  // the send screen this also goes back to the writing, which is the point of it.
  addPage() {
    const add = (s) => ({ sheets: s.sheets.concat([sheetOf()]), sheetIdx: s.sheets.length, side: 'front', full: false, selected: null });
    if (this.state.screen !== 3) {
      if (this.popPending) return;
      this.goBack(3);
      this.setState(add);
      return;
    }
    const epoch = this.navEpoch;
    this.sheetMove(() => M.pageTurn(this.q('[data-m-sheet]'), 1, () => this.swap(epoch, add)));
  }

  turnTo(idx) {
    const s = this.state;
    const to = clamp(idx, 0, s.sheets.length - 1);
    if (to === s.sheetIdx) return;
    const epoch = this.navEpoch;
    // a new sheet in the reader's hands starts unturned, so its "more on the back" can show
    this.sheetMove(() => M.pageTurn(this.q('[data-m-sheet]'), to > s.sheetIdx ? 1 : -1,
      () => this.swap(epoch, { sheetIdx: to, side: 'front', selected: null, flipped: false })));
  }

  turnOver() {
    const epoch = this.navEpoch;
    this.sheetMove(() => M.turn(this.q('[data-m-sheet]'), () => this.swap(epoch, (v) => ({ side: v.side === 'front' ? 'back' : 'front', selected: null }))));
  }

  // — navigation —
  // Browser history mirrors the screens: a forward move pushes an entry, and a
  // move back steps the browser to the earlier entry when it is in the stack.

  apply(screen, patch) {
    this.navEpoch += 1;
    this.snap = this.snapshot();
    this.sheetBusy = false;
    this.setState((s) => {
      // a confirm armed on one screen is not an answer on the next
      const next = { screen, selected: null, franking: false, confirmSend: false, confirmNew: false };
      if (s.screen === 5 && screen !== 5) Object.assign(next, { side: 'front', opened: false, flipped: false, flipping: false, sealBroken: false });
      if (screen === 1) Object.assign(next, { opened: false, flipped: false, sealBroken: false });
      const medium = (patch && patch.medium) || s.medium;
      if (screen === 4 && !ENVELOPED[medium]) next.screen = 3;
      // The reader always starts at the front of the sheet, whichever side the
      // writer last left up — else the hint offers "more on the back" over the back.
      if (next.screen === 5 && s.screen !== 5) Object.assign(next, { side: 'front', flipped: false, flipping: false });
      return Object.assign(next, patch);
    });
    if (screen === 3) this.warmFaces();
  }

  go(screen, patch) {
    this.apply(screen, patch);
    const n = this.nav;
    n.screens.length = n.idx + 1;
    n.screens.push(screen);
    n.idx += 1;
    window.history.pushState({ td: n.idx, screen }, '');
  }

  // history.go() lands later, on popstate. Until it does, a second Back would be
  // counted from the screen being left and go one step too far, so it waits.
  goBack(screen) {
    if (this.popPending) return;
    const n = this.nav;
    for (let j = n.idx - 1; j >= 0; j -= 1) {
      if (n.screens[j] === screen) {
        this.popPending = true;
        clearTimeout(this.popT);
        // a go() the browser drops never fires popstate; don't leave Back dead
        this.popT = setTimeout(() => { this.popPending = false; }, 1000);
        window.history.go(j - n.idx);
        return;
      }
    }
    this.apply(screen);
    n.screens[n.idx] = screen;
    window.history.replaceState({ td: n.idx, screen }, '');
  }

  // Things that will not survive the move step away first: going back to the
  // writing, the envelope leaves the desk before the screen changes.
  leaveTo(screen) {
    // not while a Back is already on its way: the envelope would fade for nothing
    if (this.popPending) return;
    const s = this.state;
    const out = [];
    if ((s.screen === 4 || s.screen === 5) && screen <= 3) { const w = this.q('[data-m-envwrap]'); if (w) out.push(w); }
    if (!out.length || !M.on()) { this.goBack(screen); return; }
    if (this.leaving) return;
    this.leaving = true;
    const epoch = this.navEpoch;
    M.leave(out, { duration: 260 }).then(() => {
      this.leaving = false;
      if (this.stay(epoch)) this.goBack(screen);
    });
  }

  onPop = (e) => {
    this.popPending = false;
    clearTimeout(this.popT);
    const st = e.state;
    if (!st || typeof st.td !== 'number') return;
    this.nav.idx = st.td;
    this.nav.screens[st.td] = st.screen;
    this.apply(st.screen);
  };

  backTarget() {
    const s = this.state;
    return { 2: 1, 3: 2, 4: 3, 5: ENVELOPED[s.medium] ? 4 : 3, 6: 1, 7: 6 }[s.screen] || null;
  }

  steps() {
    const s = this.state;
    if (s.screen === 1) return null;
    const flow = s.screen >= 6
      ? [['Type', 6], ['Preview', 7]]
      : [['Choose', 2], ['Write', 3]].concat(ENVELOPED[s.medium] ? [['Envelope', 4]] : [], [['Send', 5]]);
    const at = flow.findIndex((f) => f[1] === s.screen);
    return flow.map(([label, screen], i) => ({
      label, current: i === at, go: i < at ? () => this.leaveTo(screen) : null,
    }));
  }

  // This replaces the whole letter, so when there is a letter to lose it asks
  // first — the word itself becomes the question, and pressing it again answers.
  hasLetter() { return this.state.sheets.some((sh) => (sh.front + sh.back).trim()); }

  sendAsLetter() {
    if (this.hasLetter() && !this.state.confirmSend) { this.arm('confirmSend'); return; }
    // the other half of a double-click is not an answer
    if (this.state.confirmSend && !this.ripe('confirmSend')) return;
    clearTimeout(this.flashT.confirmSend);
    const cap = this.limit();
    const t = this.state.twText;
    this.setState({ confirmSend: false });
    this.go(3, {
      medium: 'page', paperId: 'cream', side: 'front',
      sheets: [sheetOf(words(t) > cap ? trimWords(t, cap) : t)], sheetIdx: 0, full: false,
    });
  }

  // The line under the sheet: what the screen is waiting for, if anything.
  // Taken from a state rather than this.state, so a change can be compared with
  // the state before it.
  hintFor(s) {
    const envOn = s.envId !== 'none' && !!ENVELOPED[s.medium];
    const opened = s.opened || !envOn;
    const sh = s.sheets[s.sheetIdx] || s.sheets[0];
    const canFlip = !!((sh && sh.back) || '').trim();
    const leaf = s.medium === 'postcard' ? 'card' : (s.medium === 'diary' ? 'page' : 'sheet');
    if (s.screen === 5 && !opened) return 'Click the envelope to open it.';
    if (s.screen === 5 && opened && canFlip && !s.flipped) return `There is more on the back — click the ${leaf} to turn it over.`;
    return s.screen === 3 ? 'Click anywhere on the paper to write. Click a sticker to move, turn or remove it.' : null;
  }

  wordsIn(s) { return s.sheets.reduce((n, sh) => n + words(sh.front) + words(sh.back), 0); }

  // — motion on arrival —
  // The calls and their numbers are the Claude Design motion layer's, screen by screen.

  enterScreen(from, to) {
    // the screen really changed: the double-click guard counts from here
    this.movedAt = performance.now();
    const snap = this.snap || {};
    const hand = this.handoff;
    this.snap = null;
    this.handoff = null;
    this.stopAll();
    this.warmNext(to);
    // a kept letter's photographed desk comes back the first time the desk shows
    if (this.pendingBackdrop && to >= 3 && to <= 5) {
      const b = this.pendingBackdrop;
      this.pendingBackdrop = null;
      this.pickBackdrop(b);
    }
    const intro = this.firstEntry;
    this.firstEntry = false;
    if (intro) M.intro(this.qa('[data-m-letter]'));
    const base = intro ? 420 : 0;
    M.stagger(this.qa('[data-m-tool]'), M.rise, { delay: base + 160, gap: 24 });
    if (!intro) M.roll(this.q('[data-m-status]'));
    if (to === 1 || to === 2) this.enterChooser(hand, base);
    else if (to >= 3 && to <= 5) this.enterDesk(from, to, snap, hand, base);
    else this.enterTypewriter(from, to, snap, hand, base);
  }

  enterChooser(hand, base) {
    const btns = this.qa('[data-m-choice]');
    btns.forEach((b) => { M.reset(b); b.querySelectorAll('*').forEach((el) => M.reset(el)); });
    btns.forEach((btn, i) => {
      const obj = btn.querySelector('[data-m-obj]');
      const cap = btn.querySelector('[data-m-caption]');
      if (hand && btn.dataset.mChoice === hand.key) {
        M.flipFrom(obj, hand.rect, { rot: hand.rot, duration: 940 });
        M.rise(cap, 0, { delay: 560 });
      } else {
        M.drop(obj, i, { delay: base + 80, persp: 1100 });
        M.rise(cap, i, { delay: base + 560, gap: 110 });
      }
      const idle = M.idle(obj, i);
      if (idle) this.stops.push(() => idle.cancel());
    });
  }

  enterDesk(from, to, snap, hand, base) {
    const arriving = this.arriving;
    this.arriving = false;
    const sheet = this.q('[data-m-sheet]');
    const wrap = this.q('[data-m-envwrap]');
    const env = this.q('[data-m-env]');
    // the flap too: an envelope opened on the reader's screen is closed again for any other
    [sheet, wrap, env, this.q('[data-m-flap]')].forEach((el) => M.reset(el));
    const ink = this.q('[data-m-ink]');
    const layers = this.qa('[data-m-sheet] [data-m-layer]');
    const hint = this.q('[data-m-hint]');
    if (to === 3) {
      if (hand && sheet) {
        M.flipFrom(sheet, hand.rect, { rot: hand.rot, fade: hand.key === 'diary', duration: 1000 });
        M.inkReveal(ink, { delay: 640 });
        M.popIn(layers, { delay: 940 });
      } else if (snap.sheet && sheet) {
        M.flipFrom(sheet, snap.sheet, { lift: false, duration: 780 });
      } else if (sheet) {
        M.drop(sheet, 0, { delay: base + 80 });
        M.inkReveal(ink, { delay: base + 520 });
        M.popIn(layers, { delay: base + 820 });
      }
      M.rise(hint, 0, { delay: base + 700 });
    } else if (to === 4) {
      if (snap.sheet && sheet) M.flipFrom(sheet, snap.sheet, { lift: false, duration: 820 });
      else if (sheet) M.drop(sheet, 0, { delay: base });
      if (wrap && snap.envwrap) M.flipFrom(wrap, snap.envwrap, { lift: false, duration: 820 });
      else if (env) M.envIn(env, { delay: base + 200 });
      if (sheet) this.stops.push(M.follow(sheet, { k: 0.4 }));
    } else {
      const hero = wrap || sheet;
      if (arriving && hero) M.arrive(hero);
      else if (wrap && snap.envwrap) M.flipFrom(wrap, snap.envwrap, { lift: false });
      else if (sheet && snap.sheet) M.flipFrom(sheet, snap.sheet, { lift: false });
      else if (hero) M.drop(hero, 0, { delay: base });
      if (sheet && !wrap) {
        M.inkReveal(ink, { delay: arriving ? 1300 : 480 });
        M.popIn(layers, { delay: arriving ? 1500 : 700 });
        // and, the writing inked in, it is signed
        F.sign(this.q('[data-m-sig] img'), { delay: (arriving ? 1300 : 480) + 700 });
      }
      M.rise(hint, 0, { delay: arriving ? 1500 : 420 });
      this.later(() => this.s5Motion(), arriving && M.on() ? 1700 : 0);
    }
  }

  enterTypewriter(from, to, snap, hand, base) {
    const sheet = this.q('[data-m-twsheet]');
    const mach = this.q('[data-m-machine]');
    [sheet, mach].forEach((el) => M.reset(el));
    if (sheet) { sheet.style.translate = ''; sheet.style.transition = ''; }
    this._col = null;
    if (to === 6) {
      if (hand && hand.key === 'typewriter' && mach && this.state.machine === 'burgundy') M.flipFrom(mach, hand.rect, { duration: 1000 });
      else if (mach) M.drop(mach, 0, { delay: base, persp: 1400 });
      if (snap.twsheet && sheet && from === 7) M.flipFrom(sheet, snap.twsheet, { lift: false, duration: 820 });
      else if (sheet) M.feed(sheet, { delay: hand ? 700 : base + 380 });
    } else {
      if (snap.twsheet && sheet) M.flipFrom(sheet, snap.twsheet, { duration: 900 });
      else if (sheet) M.drop(sheet, 0, { delay: base });
      if (sheet) this.stops.push(M.follow(sheet, { k: 0.55 }));
    }
  }

  // On the reader's screen everything turns to the light as the pointer moves.
  s5Motion() {
    if (this.state.screen !== 5) return;
    this.stopAll();
    const sheet = this.q('[data-m-sheet]');
    const wrap = this.q('[data-m-envwrap]');
    if (sheet) this.stops.push(M.follow(sheet, { k: 0.85 }));
    if (wrap) this.stops.push(M.follow(wrap, { k: this.state.opened ? 0.45 : 1.15 }));
    if (wrap && !this.state.opened && !this.state.sealBroken) this.stops.push(M.glint(this.q('[data-m-seal]'), this.q('[data-m-fx]')));
    if (!this.state.opened) {
      const b = M.breathe(this.q('[data-m-hint]'));
      if (b) this.stops.push(() => b.cancel());
    }
  }

  // Changes within a screen.
  reactTo(ps) {
    const s = this.state;
    if (s.selected && (!ps.selected || ps.selected.id !== s.selected.id)) M.handlesIn(this.qa('[data-obj-id="' + s.selected.id + '"] [data-m-handle]'));
    if (this.justAdded != null) { const l = this.q('[data-obj-id="' + this.justAdded + '"] [data-m-layer]'); this.justAdded = null; if (l) M.stick(l); }
    if (this.justPhoto != null) {
      const img = this.q('[data-obj-id="' + this.justPhoto + '"] [data-m-photo]');
      this.justPhoto = null;
      const a = img && M.develop(img);
      if (a) a.id = 'develop';
    }
    if (s.signature.on && !ps.signature.on) M.popIn([this.q('[data-m-sig]')]);
    if (this.justSigned) { this.justSigned = false; F.sign(this.q('[data-m-sig] img')); }
    if (ps.fontId !== s.fontId) M.inkReveal(this.q('[data-m-ink]'), { duration: 800 });
    if (s.screen === 4) {
      if (ps.envId !== s.envId) { const e = this.q('[data-m-env]'); if (e) M.envSwap(e); }
      if ((ps.seal !== s.seal || ps.envId !== s.envId) && s.seal !== 'none') M.press(this.q('[data-m-seal]'), this.q('[data-m-fx]'));
      if (ps.stampIdx !== s.stampIdx || ps.country !== s.country || ps.envId !== s.envId) M.stampIn(this.q('[data-m-stamp]'));
    }
    if (s.screen === 6) {
      if (ps.machine !== s.machine) { M.machineIn(this.q('[data-m-machine]')); M.feed(this.q('[data-m-twsheet]'), { delay: 260 }); }
      else if (ps.twSheet !== s.twSheet) M.feed(this.q('[data-m-twsheet]'));
    }
    if (s.screen === 5 && ps.opened !== s.opened) { if (s.opened) this.afterOpen(); else this.afterReseal(); }
    if (s.copied && s.copied !== ps.copied) M.roll(this.q('[data-m-word="copy-' + s.copied + '"]'));
    if (s.copyFail && s.copyFail !== ps.copyFail) M.shake(this.q('[data-m-word="copy-' + s.copyFail + '"]'));
    if (s.full && !ps.full) M.attention(this.q('[data-m-word="full"]'));
    if (s.confirmSend && !ps.confirmSend) M.shake(this.q('[data-m-word="send-letter"]') || this.q('[data-m-primary]'));
    if (s.confirmNew && !ps.confirmNew) M.shake(this.q('[data-m-word="new"]'));
    if (s.fileError && !ps.fileError) M.shake(this.q('[data-m-word="file"]'));
    if (ps.sheetIdx !== s.sheetIdx || ps.sheets.length !== s.sheets.length) M.roll(this.q('[data-m-sheetlabel]'));
    if (ps.side !== s.side) M.roll(this.q('[data-m-status]'));
    // A new hint rises in — unless an arrival already has one on its way, which
    // a second rise would cut short and then blank until the first one plays.
    const hint = this.hintFor(s);
    const hintEl = this.q('[data-m-hint]');
    if (hint && hint !== this.hintFor(ps) && hintEl && !hintEl.getAnimations().length) M.rise(hintEl, 0, { y: 6 });
    const tw = this.wordsIn(s);
    const pw = this.wordsIn(ps);
    if (tw !== pw) {
      const c = this.q('[data-m-counter]');
      M.tick(c, tw > pw);
      if (s.screen === 3 && tw >= this.limit()) M.shake(c);
    }
  }

  // — the envelope: sent, opened, sealed again —

  sendIt() {
    if (this.sending) return;
    const sheet = this.q('[data-m-sheet]');
    const wrap = this.q('[data-m-envwrap]');
    const env = this.q('[data-m-env]');
    const seal = this.q('[data-m-seal]');
    const fx = this.q('[data-m-fx]');
    const epoch = this.navEpoch;
    const finish = () => {
      this.sending = false;
      if (!this.stay(epoch)) return;
      this.arriving = true;
      this.go(5, { opened: false, flipped: false, sealBroken: false });
    };
    if (!M.on()) { finish(); return; }
    this.sending = true;
    this.stopAll();
    this.blurEditor();
    // tucked in, sealed, franked, posted
    const seq = wrap && env
      ? M.tuck(sheet, env)
        .then(() => (seal && this.stay(epoch) ? M.press(seal, fx) : null))
        .then(() => (this.stay(epoch) ? this.frank() : null))
        .then(() => (this.stay(epoch) ? M.postOff(wrap) : null))
      : M.postOff(sheet);
    seq.then(finish, finish);
  }

  // The stamp is cancelled on the way out — each letter its own strike: a grain
  // for the ink and an angle, kept in state so a re-render never reshuffles it.
  // A postal mark chosen in place of a stamp is not franked.
  frank() {
    flushSync(() => this.setState({
      franking: true,
      postmark: { seed: 1 + Math.floor(Math.random() * 997), rot: -14 + Math.round(Math.random() * 80) / 10 },
    }));
    return F.frank(this.q('[data-f-postmark]'), this.q('[data-m-env]'));
  }

  envelopeClick() {
    const s = this.state;
    if (s.screen !== 5 || s.opened || this.opening) return;
    this.opening = true;
    const wrap = this.q('[data-m-envwrap]');
    const env = this.q('[data-m-env]');
    const seal = this.q('[data-m-seal]');
    const flap = this.q('[data-m-flap]');
    const epoch = this.navEpoch;
    this.stopAll();
    const open = () => {
      this.opening = false;
      if (!this.stay(epoch)) return;
      this.openSnap = { wrap: wrap && wrap.getBoundingClientRect(), env: env && env.getBoundingClientRect() };
      this.setState({ opened: true, sealBroken: true });
    };
    if (!M.on()) { open(); return; }
    if (flap) M.flapOpen(flap);
    const crack = seal && s.seal !== 'none' ? M.sealCrack(seal, this.q('[data-m-fx]')) : Promise.resolve();
    crack.then(() => {
      // the halves are falling; the whole seal must not show between them for even a frame
      if (this.stay(epoch)) flushSync(() => this.setState({ sealBroken: true }));
      setTimeout(open, 160);
    });
  }

  afterOpen() {
    const snap = this.openSnap || {};
    this.openSnap = null;
    const sheet = this.q('[data-m-sheet]');
    const wrap = this.q('[data-m-envwrap]');
    if (wrap && snap.wrap) M.flipFrom(wrap, snap.wrap, { lift: false, duration: 1200, easing: 'cubic-bezier(.3,.6,.2,1)' });
    if (sheet && snap.env) M.emerge(sheet, snap.env);
    M.inkReveal(this.q('[data-m-ink]'), { delay: 1150 });
    M.popIn(this.qa('[data-m-sheet] [data-m-layer]'), { delay: 1320 });
    F.sign(this.q('[data-m-sig] img'), { delay: 1850 });
    M.rise(this.q('[data-m-hint]'), 0, { delay: 1400 });
    this.later(() => this.s5Motion(), M.on() ? 1500 : 0);
  }

  reseal() {
    const s = this.state;
    const close = () => {
      const wrap = this.q('[data-m-envwrap]');
      this.resealSnap = { wrap: wrap && wrap.getBoundingClientRect() };
      this.opening = false;
      this.setState({ opened: false, flipped: false, side: 'front', sealBroken: false });
    };
    if (!s.opened || this.opening) { this.setState({ opened: false, flipped: false, side: 'front' }); return; }
    const env = this.q('[data-m-env]');
    if (!M.on() || !env) { close(); return; }
    const epoch = this.navEpoch;
    this.opening = true;
    this.stopAll();
    M.tuck(this.q('[data-m-sheet]'), env).then(() => { if (this.stay(epoch)) close(); else this.opening = false; });
  }

  afterReseal() {
    const snap = this.resealSnap || {};
    this.resealSnap = null;
    const wrap = this.q('[data-m-envwrap]');
    M.flapClose(this.q('[data-m-flap]'));
    if (wrap && snap.wrap) M.flipFrom(wrap, snap.wrap, { lift: false, duration: 800 });
    const seal = this.q('[data-m-seal]');
    const epoch = this.navEpoch;
    if (seal) M.press(seal, this.q('[data-m-fx]')).then(() => { if (this.stay(epoch)) this.s5Motion(); });
    else this.later(() => this.s5Motion(), 600);
    M.rise(this.q('[data-m-hint]'), 0, { delay: 500 });
  }

  // The reader turns the sheet over to read its back.
  flipForReader() {
    if (this.state.flipping || this.sheetBusy) return;
    const epoch = this.navEpoch;
    this.setState({ flipping: true });
    this.sheetMove(() => M.turn(this.q('[data-m-sheet]'), () => this.swap(epoch, (v) => ({ side: v.side === 'front' ? 'back' : 'front', flipped: true })))
      .then(() => { if (this.stay(epoch)) this.setState({ flipping: false }); }));
  }

  // — the typewriter —

  // Done pulls the page up out of the machine.
  twDone() {
    const sheet = this.q('[data-m-twsheet]');
    if (sheet) { sheet.style.transition = ''; sheet.style.translate = ''; }
    if (!M.on()) { this.go(7); return; }
    if (this.pulling) return;
    this.pulling = true;
    const epoch = this.navEpoch;
    M.pullOut(sheet, this.q('[data-m-machine]')).then(() => { this.pulling = false; if (this.stay(epoch)) this.go(7); });
  }

  // One key lit on the machine's own photograph, placed off its measured key grid.
  keyCss(k, MACH) {
    return {
      position: 'absolute', zIndex: 3, left: k.x + '%', top: k.y + '%', transform: 'translate(-50%, -50%)',
      width: (k.wide ? MACH.space.w : MACH.keyW) + '%', height: k.wide ? MACH.space.h + '%' : 'auto',
      aspectRatio: k.wide ? 'auto' : '1', borderRadius: k.wide ? '3px' : '50%',
      background: 'color-mix(in srgb, var(--color-accent) 38%, transparent)',
      boxShadow: '0 0 12px color-mix(in srgb, var(--color-accent) 55%, transparent)', pointerEvents: 'none',
    };
  }

  // The carriage: the sheet travels with the line being typed, and runs home on a return.
  updateCarriage(home) {
    const ta = this.twRef.current;
    const sheet = this.q('[data-m-twsheet]');
    const asm = this.q('[data-m-asm]');
    if (!sheet) return;
    if (!ta || (this.props && this.props.carriage === false) || this.state.screen !== 6) { M.carriage(sheet, 0, true); return; }
    const cs = getComputedStyle(ta);
    this._cv = this._cv || document.createElement('canvas').getContext('2d');
    this._cv.font = cs.fontSize + ' ' + cs.fontFamily;
    const cw = (this._cv.measureText('M').width || 8) + (parseFloat(cs.letterSpacing) || 0);
    const cpl = Math.max(12, Math.floor(ta.clientWidth / cw));
    const before = ta.value.slice(0, ta.selectionStart || 0);
    const col = (before.length - before.lastIndexOf('\n') - 1) % cpl;
    const W = asm ? asm.getBoundingClientRect().width : 600;
    const ret = home || (this._col != null && col < this._col - 4);
    this._col = col;
    M.carriage(sheet, (0.5 - col / cpl) * W * 0.1, ret);
  }

  // — the chooser —

  // What you clicked is what you get: the picture is measured where it stands,
  // the others step back, and the next screen flies this very picture into place.
  choose(key, rot, go) {
    return (e) => {
      if (this.leaving) return;
      const btn = e.currentTarget;
      const tilt = btn.querySelector('[data-m-tilt]');
      const img = btn.querySelector('img');
      if (this.stopTyping) { this.stopTyping(); this.stopTyping = null; }
      this.handoff = { key, rect: img.getBoundingClientRect(), rot: rot || 0 };
      M.release(tilt);
      if (!M.on()) { go(); return; }
      this.leaving = true;
      const epoch = this.navEpoch;
      const others = this.qa('[data-m-choice]').filter((b) => b !== btn);
      const cap = btn.querySelector('[data-m-caption]');
      const faded = others.concat(cap ? [cap] : []);
      M.leave(faded, { duration: 260 }).then(() => {
        this.leaving = false;
        if (this.stay(epoch)) { go(); return; }
        // The pick was called off (the wordmark, or Back, pressed mid-step):
        // bring back what stepped away, or it would stay faded on the desk.
        this.handoff = null;
        faded.forEach((el) => M.reset(el));
      });
    };
  }

  // Reaching for the burgundy, it types its own name on its own keys.
  typeName(btn) {
    const box = btn.querySelector('[data-m-keys]');
    if (!box) return;
    const map = keyMapFor('burgundy');
    if (this.stopTyping) this.stopTyping();
    this.stopTyping = M.typeKeys(box, 'TIDINGS'.split('').filter((ch) => map[ch]).map((ch) => this.keyCss(map[ch], MACHINES.burgundy)));
  }

  // — keys —

  onKey = (e) => {
    // A held Enter repeats, and each repeat presses whatever button has focus —
    // after a screen change that is the next screen's button. One press per press.
    const t = e.target;
    if (e.repeat && (e.key === 'Enter' || e.key === ' ') && t && t.closest && t.closest('button, [role="button"]')) {
      e.preventDefault();
      return;
    }
    const s = this.state;
    if (s.screen === 6) {
      const key = e.key === ' ' ? ' ' : (e.key || '').toUpperCase();
      const map = keyMapFor(s.machine);
      if (map[key]) M.keyFlash(this.q('[data-m-keys]'), this.keyCss(map[key], this.machine()));
      const k = e.key || '';
      if (document.activeElement === this.twRef.current && (k.length === 1 || k === 'Enter' || k === 'Backspace')) {
        // a return turns the platen a line; any other key strikes
        if (k === 'Enter') F.lineFeed(this.q('[data-m-twsheet]'));
        else M.strike(this.q('[data-m-twsheet]'));
        requestAnimationFrame(() => this.updateCarriage(k === 'Enter'));
      }
      return;
    }
    if (s.screen !== 3 || !s.selected || e.defaultPrevented) return;
    if (e.key === 'Escape') { this.setState({ selected: null }); return; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && !isTyping(document.activeElement)) {
      e.preventDefault();
      this.removeObj(s.selected.coll, s.selected.id);
    }
  };

  // — the letter's text —

  // A new word at the limit is refused before it lands; trimming afterwards
  // would move the caret. Pastes and drops are trimmed in takeText instead.
  onBeforeInput = (e) => {
    const ed = this.writeRef.current;
    if (!ed || e.target !== ed || e.isComposing) return;
    if (e.inputType !== 'insertText' && e.inputType !== 'insertReplacementText') return;
    const data = e.data || '';
    if (!/\S/.test(data)) return;
    const cap = this.limit();
    const others = this.totalWords() - words(this.activeText());
    const text = ed.textContent;
    if (others + words(text) + words(data) <= cap) return;
    const sel = selectionOffsets(ed);
    if (sel && others + words(text.slice(0, sel.start) + data + text.slice(sel.end)) > cap) {
      e.preventDefault();
      // the word was turned away — say so where the count is, not in silence
      const now = performance.now();
      if (now - (this.refusedAt || 0) > 500) { this.refusedAt = now; M.shake(this.q('[data-m-counter]')); }
    }
  };

  onWrite = (e) => {
    if (this.composing || (e.nativeEvent && e.nativeEvent.isComposing)) return;
    this.takeText(e.currentTarget);
  };

  onCompositionStart = () => { this.composing = true; };

  onCompositionEnd = (e) => {
    this.composing = false;
    this.takeText(e.currentTarget);
  };

  takeText(el) {
    const cap = this.limit();
    const others = this.totalWords() - words(this.activeText());
    let text = el.textContent;
    if (others + words(text) > cap) {
      text = trimWords(text, Math.max(0, cap - others));
      el.textContent = text;
      focusAt(el, 'end');
    }
    this.setSideText(text);
  }

  // Click-and-type: a click on blank paper pads the letter with real line
  // breaks and spaces up to that point, so writing starts where the writer
  // clicked and the letter stays one flowing text. One undo removes the padding.
  clickToType(e) {
    if (e.button !== 0 || e.detail > 1 || e.shiftKey || this.composing) return;
    if (e.target.closest('[data-obj], input, textarea, label, button')) return;
    const ed = this.writeRef.current;
    const mirror = this.mirrorRef.current;
    const sheet = this.surfRef.current;
    if (!ed || !mirror || !sheet) return;
    // A sheet still flying in, turning or dipping is a tilted box: the lines
    // measured off it would be wrong, and the padding would land in the letter.
    if (sheet.getAnimations().length) return;
    const p = this.paper();
    const box = ed.getBoundingClientRect();
    const cq = sheet.getBoundingClientRect().width / 100;

    // the postcard's right half is the address side: go to the nearest line
    if (p.card && e.clientX > box.right + 2 * cq) {
      const lines = Array.from(sheet.querySelectorAll('[data-address]'));
      if (!lines.length) return;
      e.preventDefault();
      const dist = (el) => Math.abs(el.getBoundingClientRect().bottom - e.clientY);
      lines.reduce((a, b) => (dist(b) < dist(a) ? b : a)).focus();
      return;
    }

    const font = fontById(this.state.fontId);
    const fit = fontFit(font.id, p.fs);
    const L = p.lh * cq;
    const cols = p.cols || 1;
    const gap = (p.gap || 0) * cq;
    const colW = (box.width - gap * (cols - 1)) / cols;
    const perCol = Math.max(1, Math.floor(box.height / L + 0.01));
    const flow = (x, y) => {
      const col = clamp(Math.floor((x + gap / 2) / (colW + gap)), 0, cols - 1);
      const line = Math.max(0, Math.floor(y / L));
      return { idx: col * perCol + (cols > 1 ? Math.min(line, perCol - 1) : line), xIn: x - col * (colW + gap) };
    };

    // clicks in the margins map to the nearest line of the writing box
    const px = clamp(e.clientX, box.left + 1, box.right - 1);
    const py = clamp(e.clientY, box.top + 1, box.bottom - 1);
    const tX = px - box.left + ed.scrollLeft;
    const T = flow(tX, py - box.top + ed.scrollTop);
    const sp = spaceWidth(font.family, p.fs * fit.k * cq);
    const end = measureEnd(mirror, this.activeText());
    const endX = end.left - box.left;
    const E = flow(endX, end.top - box.top + end.height / 2);

    // the caret (or the text up to offset `at`) as a flow position, measured on the mirror
    const caretAt = (at) => {
      const text = ed.textContent;
      const sel = at === undefined ? selectionOffsets(ed) : null;
      const m = measureEnd(mirror, text.slice(0, at !== undefined ? at : (sel ? sel.start : text.length)));
      return flow(m.left - box.left, m.top - box.top + m.height / 2);
    };

    // past the end of the text: break lines down to the click, then space across
    if (T.idx > E.idx || (T.idx === E.idx && tX - endX > 1.5 * sp)) {
      e.preventDefault();
      focusAt(ed, 'end');
      if (!padTo(T, () => caretAt(), sp)) {
        const breaks = T.idx - E.idx;
        this.padFallback(breaks, Math.round((breaks ? T.xIn : tX - endX) / sp), e);
      } else this.nibAt(e);
      return;
    }

    // right of a line that ends in a newline: space across that line
    const pos = caretFromPoint(px, py);
    const inText = !!pos && ed.contains(pos.node);
    if (inText && nextChar(ed, pos) === '\n') {
      const C = caretAt(textOffset(ed, pos));
      if (C.idx === T.idx && T.xIn - C.xIn >= 1.5 * sp) {
        e.preventDefault();
        focusAt(ed, pos);
        if (!padTo(T, () => caretAt(), sp)) this.padFallback(0, Math.round((T.xIn - C.xIn) / sp), e);
        else this.nibAt(e);
        return;
      }
    }
    if (!ed.contains(e.target) && inText) {
      e.preventDefault();
      focusAt(ed, pos);
    }
  }

  // Used only when the browser refuses execCommand: splice the padding in and
  // re-sync, at the cost of the undo step.
  padFallback(breaks, spaces, e) {
    const ed = this.writeRef.current;
    const sel = ed && selectionOffsets(ed);
    const text = this.activeText();
    const at = sel ? sel.start : text.length;
    const pad = '\n'.repeat(breaks) + ' '.repeat(spaces);
    const next = text.slice(0, at) + pad + text.slice(at);
    const point = e && { clientX: e.clientX, clientY: e.clientY };
    this.setSideText(next, (s) => ({ docSeq: s.docSeq + 1 }), () => {
      const el = this.writeRef.current;
      if (el && el.firstChild) focusAt(el, { node: el.firstChild, offset: at + pad.length });
      if (point) this.nibAt(point);
    });
  }

  // Where the pen came down: the caret's new place on the sheet — or, if the
  // browser cannot say where its caret is, the click itself.
  nibAt(e) {
    const sheet = this.surfRef.current;
    const ed = this.writeRef.current;
    const layer = sheet && sheet.querySelector('[data-f-nib]');
    if (!layer || !ed) return;
    const s = sheet.getBoundingClientRect();
    const sel = window.getSelection();
    let r = null;
    if (sel && sel.rangeCount) { const b = sel.getRangeAt(0).getBoundingClientRect(); if (b.height) r = b; }
    const h = r ? r.height : (parseFloat(getComputedStyle(ed).lineHeight) || 20);
    const x = r ? r.left - s.left : e.clientX - s.left;
    const y = r ? r.top + r.height * 0.6 - s.top : e.clientY - s.top;
    F.nib(layer, x, y, h, (this.props && this.props.letterInk) || INK);
  }

  // Any format, the current one included, replaces the text as one undo step.
  applyFormat(f) {
    const text = SKELETONS[f] || '';
    this.setState({ format: f });
    if (this.state.screen === 6) {
      const ta = this.twRef.current;
      if (ta) { ta.focus(); ta.select(); }
      if (!ta || !document.execCommand('insertText', false, text) || ta.value !== text) this.setState({ twText: text });
      M.inkReveal(ta, { duration: 900 });
      return;
    }
    const ed = this.writeRef.current;
    if (ed && replaceAll(ed, text) && ed.textContent === text) { M.inkReveal(ed, { duration: 900 }); return; }
    this.setSideText(text, (s) => ({ docSeq: s.docSeq + 1 }), () => M.inkReveal(this.writeRef.current, { duration: 900 }));
  }

  // — stickers, polaroids, pictures —

  // Blur whichever text field has the keyboard — the letter, a caption, an
  // address line — so Delete goes to a selected object rather than the text.
  blurEditor() {
    const a = document.activeElement;
    if (isTyping(a)) a.blur();
  }

  select(coll, id) {
    this.blurEditor(); // so Delete removes the object instead of editing the letter
    this.setState((s) => {
      if (s.selected && s.selected.coll === coll && s.selected.id === id) return null;
      const z = s.zTop + 1;
      return { selected: { coll, id }, zTop: z, [coll]: s[coll].map((o) => (o.id === id ? Object.assign({}, o, { z }) : o)) };
    });
  }

  patchObj(coll, id, patch) {
    this.setState((s) => ({ [coll]: s[coll].map((o) => (o.id === id ? Object.assign({}, o, patch) : o)) }));
  }

  // It pops off the paper first; its picture is let go only once it has gone.
  removeObj(coll, id) {
    if (this.removing === id) return;
    const layer = this.q('[data-obj-id="' + id + '"] [data-m-layer]');
    const gone = () => {
      this.removing = null;
      const g = this.state[coll].find((o) => o.id === id);
      if (g && g.src) this.revoke(g.src);
      this.setState((s) => ({
        [coll]: s[coll].filter((o) => o.id !== id),
        selected: s.selected && s.selected.id === id ? null : s.selected,
      }));
    };
    if (!layer || !M.on()) { gone(); return; }
    this.removing = id;
    this.setState({ selected: null });
    M.unstick(layer).then(gone);
  }

  addSticker(kind) {
    this.blurEditor();
    const x = 50 + (Math.random() - 0.5) * 12;
    const y = 45 + (Math.random() - 0.5) * 12;
    const rot = Math.round((Math.random() - 0.5) * 24);
    this.justAdded = this.state.nextId;
    this.setState((s) => ({
      stickers: s.stickers.concat([{ id: s.nextId, kind, x, y, rot, scale: 1, z: s.zTop + 1 }]),
      selected: { coll: 'stickers', id: s.nextId }, nextId: s.nextId + 1, zTop: s.zTop + 1,
    }));
  }

  addPolaroid(shape) {
    this.blurEditor();
    const rot = Math.round((Math.random() - 0.5) * 80) / 10;
    // scattered like a sticker, so a second frame does not land exactly on the first
    const x = 50 + (Math.random() - 0.5) * 12;
    const y = 46 + (Math.random() - 0.5) * 12;
    this.justAdded = this.state.nextId;
    this.setState((s) => ({
      polaroids: s.polaroids.concat([{ id: s.nextId, shape, x, y, rot, scale: 1, z: s.zTop + 1, caption: '', src: '' }]),
      selected: { coll: 'polaroids', id: s.nextId }, nextId: s.nextId + 1, zTop: s.zTop + 1,
    }));
  }

  own(file) {
    const url = URL.createObjectURL(file);
    this.urls.add(url);
    return url;
  }

  revoke(url) {
    if (this.urls.delete(url)) URL.revokeObjectURL(url);
  }

  // A backdrop being cross-faded out still needs its picture until it has gone.
  revokeLater(url) { if (url) setTimeout(() => this.revoke(url), 1300); }

  setPhoto(id, file) {
    if (!file) return;
    const old = (this.state.polaroids.find((o) => o.id === id) || {}).src;
    if (old) this.revoke(old);
    this.justPhoto = id;
    this.patchObj('polaroids', id, { src: this.own(file) });
  }

  setSignature(file) {
    if (!file) return;
    if (this.state.signature.src) this.revoke(this.state.signature.src);
    const src = this.own(file);
    this.justSigned = true;
    this.setState((s) => ({ signature: Object.assign({}, s.signature, { src }) }));
  }

  // Two backdrop layers: the new picture goes on the one underneath and the two
  // cross-fade, so one photograph dissolves into the next.
  showBg(url) {
    this.setState((s) => {
      if (s.bg[s.bgTop] === url) return null;
      const top = 1 - s.bgTop;
      const bg = s.bg.slice();
      bg[top] = url;
      return { bg, bgTop: top };
    });
  }

  // Every desk pick bumps bgSeq. A picture still loading from an earlier pick
  // checks it when it arrives and stands down, so the latest choice always wins.
  pickDesk(hex) {
    this.bgSeq += 1;
    if (this.state.backdrop) this.revokeLater(this.state.backdrop.url);
    this.setState({ desk: hex, backdrop: null, backdropNote: '' });
  }

  // One of the forty-seven. It fades up once the picture has loaded — the same
  // fetch that tells us its average colour, so the ink turns with it.
  pickBackdrop(b) {
    this.bgSeq += 1;
    const seq = this.bgSeq;
    if (this.state.backdrop) this.revokeLater(this.state.backdrop.url);
    const url = R(b.img);
    this.setState({ backdrop: { url, id: b.id, dark: false }, backdropNote: '' });
    const img = new Image();
    img.onload = () => {
      if (seq !== this.bgSeq) return;
      let dark = false;
      try { dark = isDark(avgHex(img)); } catch (err) { /* unreadable: keep the dark ink */ }
      this.showBg(url);
      this.setState((s) => (s.backdrop && s.backdrop.id === b.id && s.backdrop.dark !== dark
        ? { backdrop: Object.assign({}, s.backdrop, { dark }) }
        : null));
    };
    // a picture that never arrives gives the desk its colour back, and says so
    img.onerror = () => {
      if (seq !== this.bgSeq) return;
      this.setState((s) => (s.backdrop && s.backdrop.id === b.id
        ? { backdrop: null, backdropNote: "That backdrop couldn't be loaded." }
        : null));
    };
    img.src = url;
  }

  // An own backdrop must be HD. Its average colour decides the field's ink.
  // It only counts as the latest pick once it has loaded and passed — so a
  // too-small picture never cancels the backdrop that was already on its way.
  takeBackdrop(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) { this.setState({ backdropNote: 'That file is not a picture.' }); return; }
    const seq = this.bgSeq;
    const url = this.own(file);
    const img = new Image();
    img.onload = () => {
      if (seq !== this.bgSeq) { this.revoke(url); return; } // something else was picked meanwhile
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (Math.max(w, h) < HD_MIN.long || Math.min(w, h) < HD_MIN.short) {
        this.revoke(url);
        this.setState({ backdropNote: `That picture is ${w} × ${h}. Use one at least ${HD_MIN.long} × ${HD_MIN.short}.` });
        return;
      }
      this.bgSeq += 1;
      if (this.state.backdrop) this.revokeLater(this.state.backdrop.url);
      let dark = false;
      try { dark = isDark(avgHex(img)); } catch (err) { /* unreadable: keep the dark ink */ }
      this.setState({ backdrop: { url, id: 'own', dark }, backdropNote: '' });
      this.showBg(url);
    };
    img.onerror = () => {
      this.revoke(url);
      if (seq === this.bgSeq) this.setState({ backdropNote: "That file couldn't be opened as a picture." });
    };
    img.src = url;
  }

  // — fonts —

  warmFaces() {
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 400));
    idle(() => loadFaces().catch(() => {}));
  }

  warmFonts() {
    if (this.fontsWarm) return;
    this.fontsWarm = true;
    prepareAll().then(() => this.setState((s) => ({ fontsTick: s.fontsTick + 1 })));
  }

  // A face loads before it is used. If another is picked while this one is
  // still loading, the later pick wins even when the earlier face lands last.
  pickFont(f) {
    this.fontWant = f.id;
    prepareFont(f).catch(() => null).then(() => { if (this.fontWant === f.id) this.setState({ fontId: f.id }); });
  }

  // — sharing —

  // A value that shows for a moment and then goes back to normal — the copy
  // words' confirmation and refusal, the file-read error, the confirms.
  transient(field, value, ms) {
    clearTimeout(this.flashT[field]);
    this.setState({ [field]: value });
    this.flashT[field] = setTimeout(() => this.setState({ [field]: field === 'copied' || field === 'copyFail' ? null : false }), ms);
  }

  // `key` names the word that was pressed, so WhatsApp reporting success no
  // longer makes the separate "Copy the link" word claim it instead. It says
  // "Copied" only once the clipboard has actually taken the text; if the
  // browser refuses, the older copy command is tried, and failing that the
  // word says so.
  copy(text, key) {
    const ok = () => {
      clearTimeout(this.flashT.copyFail);
      if (this.state.copyFail) this.setState({ copyFail: null });
      this.transient('copied', key, 1600);
    };
    const fail = () => this.transient('copyFail', key, 2400);
    const legacy = () => {
      const back = document.activeElement;
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none';
      document.body.appendChild(ta);
      let done = false;
      try { ta.select(); done = document.execCommand('copy'); } catch (err) { done = false; }
      ta.remove();
      if (back && back.focus) back.focus({ preventScroll: true });
      return done;
    };
    let w = null;
    try { w = navigator.clipboard && navigator.clipboard.writeText(text); } catch (err) { w = null; }
    if (w && w.then) w.then(ok, () => (legacy() ? ok() : fail()));
    else if (legacy()) ok();
    else fail();
  }

  // A plain-text file wound into the machine, in place of typing it out.
  readFileIn(e) {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const fr = new FileReader();
    fr.onload = () => {
      // put the keyboard back on the paper, at the end of the file, or the next keystroke goes nowhere
      this.setState({ twText: String(fr.result || '').slice(0, 4000) }, () => {
        this.paperReady();
        M.inkReveal(this.twRef.current, { duration: 1000 });
      });
    };
    fr.onerror = () => this.transient('fileError', true, 3000);
    fr.readAsText(f);
  }

  download() {
    const blob = new Blob([this.state.twText], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'tidings.txt';
    // in the page while it is clicked: Firefox ignores a click on a detached link
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // — styles —

  // A toolbar word. Its underline draws in from the left on hover and stays
  // while its menu is open — .td-word in app.css grows the background to full.
  // `key` names it for the motion that answers it (a copy confirmed, a refusal).
  word(label, go, opts) {
    const o = opts || {};
    return {
      key: o.key, label, go, title: o.title || label, pressed: o.pressed,
      style: {
        display: 'inline-flex', alignItems: 'center', gap: '6px', border: 0, padding: '7px 0',
        backgroundColor: 'transparent', backgroundImage: 'linear-gradient(currentColor, currentColor)', backgroundRepeat: 'no-repeat',
        backgroundPosition: '0 calc(100% - 3px)', backgroundSize: '0% 1px',
        cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: '13px', lineHeight: 1.2,
        color: o.on ? 'var(--color-accent)' : (o.quiet ? 'color-mix(in srgb, var(--color-text) 58%, transparent)' : 'color-mix(in srgb, var(--color-text) 88%, transparent)'),
        transition: 'color 160ms ease, background-size 320ms cubic-bezier(.2,.7,.2,1)',
      },
    };
  }

  // The screen's main action fills with ink from below on hover, and gives
  // under the press (.td-primary in app.css).
  primary(label, go) {
    return {
      label, go,
      style: {
        backgroundColor: 'transparent', backgroundImage: 'linear-gradient(var(--color-text), var(--color-text))', backgroundRepeat: 'no-repeat',
        backgroundPosition: '50% 100%', backgroundSize: '100% 0%',
        border: '1.5px solid var(--color-text)', borderRadius: 'var(--radius-md)',
        padding: '8px 20px', cursor: 'pointer', whiteSpace: 'nowrap', color: 'var(--color-text)',
        fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: '13px', letterSpacing: '0.02em', lineHeight: 1.2,
        transition: 'background-size 340ms cubic-bezier(.2,.7,.2,1), color 220ms ease, transform 140ms ease',
      },
    };
  }

  // drop-shadow on a transparent PNG casts the object's real silhouette
  lift(mode, unit) {
    const u = unit || 'cqw';
    if (mode === 'outline') {
      const o = '0.16' + u;
      return 'drop-shadow(' + o + ' 0 #fff) drop-shadow(-' + o + ' 0 #fff) drop-shadow(0 ' + o + ' #fff) drop-shadow(0 -' + o + ' #fff) drop-shadow(0 0.2' + u + ' 0.3' + u + ' color-mix(in srgb, #201e1d 26%, transparent))';
    }
    return 'drop-shadow(0 0.3' + u + ' 0.42' + u + ' color-mix(in srgb, #201e1d 32%, transparent))';
  }

  renderVals() {
    const s = this.state;
    const p = this.paper();
    const ink = (this.props && this.props.letterInk) || INK;
    const cap = this.limit();
    const tw = this.totalWords();
    const isS3 = s.screen === 3, isS4 = s.screen === 4, isS5 = s.screen === 5, isS6 = s.screen === 6, isS7 = s.screen === 7;
    const isDesk = s.screen >= 3 && s.screen <= 5;
    const env = this.envelope();
    // An envelope only exists for the media that get the envelope step. Without
    // this a diary — which skips that step — still arrived on screen 5 sealed
    // inside the default envelope, one nobody was ever given the chance to pick.
    const envOn = !!env && !!ENVELOPED[s.medium];
    // the burgundy is too dark to be written on in ink; the rest take the letter's
    const envInk = (env && env.ink) || INK;
    const canFlip = !!(this.sheet().back || '').trim();
    const opened = s.opened || !envOn;
    const font = fontById(s.fontId);
    const fit = fontFit(font.id, p.fs);

    // Type never sets below 11px: the sheet may shrink with a short window, the
    // reading size may not. The rules take the same floor, by the same factor,
    // so they stay in register with the lines of writing at every size.
    const MINFS = 11;
    const fsC = p.fs * fit.k;
    const lhPx = MINFS * p.lh / fsC;
    const FS = 'max(' + MINFS + 'px, ' + fsC.toFixed(3) + 'cqw)';
    const LH = 'max(' + lhPx.toFixed(2) + 'px, ' + p.lh.toFixed(4) + 'cqw)';
    const RULE = 'max(' + (lhPx * 0.755).toFixed(2) + 'px, ' + (p.lh * 0.755).toFixed(3) + 'cqw)';
    const INK22 = 'color-mix(in srgb, ' + ink + ' 22%, transparent)';
    const rulesBg = 'repeating-linear-gradient(to bottom, transparent 0, transparent calc(' + RULE + ' - 1px), ' + INK22 + ' calc(' + RULE + ' - 1px), ' + INK22 + ' ' + RULE + ', transparent ' + RULE + ', transparent ' + LH + ')';

    // The element IS the text area (insets, no padding) so overflow columns are
    // clipped outside it; column-* is only set when the surface really has
    // leaves. The editor, the reader's copy and the hidden mirror share this,
    // wrapping included, so they lay the text out identically. `fit` shifts the
    // box so every font's baseline sits where Courier Prime's does.
    const textBase = {
      position: 'absolute', zIndex: 2, margin: 0, padding: 0, border: 0, outline: 'none', background: 'none',
      top: (p.pad[0] + fit.dy) + 'cqw', right: p.pad[1] + 'cqw', bottom: (p.pad[2] - fit.dy) + 'cqw', left: p.pad[3] + 'cqw',
      overflow: 'hidden', whiteSpace: 'pre-wrap', overflowWrap: 'break-word', WebkitLineBreak: 'after-white-space',
      fontFamily: font.family, fontSize: FS, lineHeight: LH, color: ink,
      caretColor: 'var(--color-accent)',
    };
    if (p.cols > 1) {
      textBase.columnCount = p.cols;
      textBase.columnGap = (p.gap || 0) + 'cqw';
      textBase.columnFill = 'auto';
    }
    const MACH = this.machine();
    const twSheet = MACHINE_SHEETS[s.twSheet] || MACHINE_SHEETS[0];
    const stampPick = (STAMPS[s.country] || [])[s.stampIdx] || STAMPS.JAPAN[0];
    const stampObj = { src: R((OBJECTS[stampPick.obj] || OBJECTS.stampNippon).src), value: stampPick.value };

    const centreHint = this.hintFor(s);

    // How wide the sheet may be before it is taller than the field it sits in.
    // 100cqh is the field's own height (it declares container-type: size), so
    // this stays a pure CSS rule and needs no measuring. The sheet does not get
    // the field to itself, though: the desk column adds its own padding, a 20px
    // gap and — on most screens — a line of text above or below. Reserving that
    // chrome is what keeps the sheet inside the field instead of 16px past it.
    // With the envelope, card and envelope share the height equally and are the
    // same size; S5 always reserves its hint line and the opened envelope's
    // 10px drop, so opening it resizes nothing.
    const pair = (isS4 || isS5) && envOn;
    const deskChrome = 40 + ((isS5 || centreHint) ? 39 : 0) + (isS5 && envOn ? 10 : 0);
    // Paired, the sheet and the envelope split what height is left between them,
    // each turning its own half into a width through its own aspect — so a tall
    // envelope and a wide card still both land inside the field.
    const half = 'calc((100cqh - ' + (deskChrome + 20) + 'px) / ';
    const fitWidth = pair
      ? half + (2 * p.aspect) + ')'
      : 'calc((100cqh - ' + deskChrome + 'px) / ' + p.aspect + ')';
    const envFitWidth = half + (2 * (env ? env.aspect : 1)) + ')';

    const menus = [];
    const toggles = [];
    let primary = null;
    let counter = null;
    const formatMenu = {
      id: 'format', label: 'Format', width: 230, style: this.word('Format').style,
      items: FORMATS.map((f) => ({ label: sentence(f), on: f === s.format, pick: () => this.applyFormat(f) })),
    };

    if (isS3) {
      menus.push({
        id: 'paper', label: s.medium === 'diary' ? 'Book' : 'Paper', width: 250, maxHeight: 520,
        style: this.word('Paper').style,
        items: SURFACES[s.medium].map((o) => ({
          id: o.id, label: sentence(o.label), thumb: R(o.img), fit: o.cut ? 'contain' : 'cover',
          ruled: o.rule === 'drawn', on: o.id === s.paperId,
          // the sheet dips back and the new paper comes forward in its place
          pick: () => {
            if (o.id === this.state.paperId) return;
            const epoch = this.navEpoch;
            this.sheetMove(() => M.swapPaper(this.q('[data-m-sheet]'), () => this.swap(epoch, { paperId: o.id })));
          },
        })),
      });
      menus.push({
        id: 'font', label: 'Font', width: 290, maxHeight: 460, style: this.word('Font').style,
        onOpen: () => this.warmFonts(),
        groups: FONT_GROUPS.map((g) => ({
          name: g,
          fonts: LETTER_FONTS.filter((f) => f.group === g).map((f) => ({
            id: f.id, label: f.label, family: f.family, size: Math.round(18 * previewScale(f.id)),
            on: f.id === s.fontId, pick: () => this.pickFont(f),
          })),
        })),
      });
      menus.push(formatMenu);
      // One tray, seven drawers — a hundred and fifty real cut-outs. Only the
      // open drawer's thumbnails are in the DOM, and each one loads lazily.
      menus.push({
        id: 'stickers', label: 'Stickers', width: 300, maxHeight: 520, style: this.word('Stickers').style,
        tabs: STICKER_TABS.map((t) => ({
          id: t.id, label: t.label, on: t.id === s.stickerTab,
          pick: () => this.setState({ stickerTab: t.id }),
        })),
        items: (GROUPS[s.stickerTab] || GROUPS.foil).map((kind, i) => ({
          key: kind, src: R(OBJECTS[kind].src), title: OBJECTS[kind].title, add: () => this.addSticker(kind),
          // The tilt is the `rotate` property, not a transform, so the drawer's
          // spring-in (a transform) lands on it instead of snapping it crooked after.
          style: {
            display: 'block', maxHeight: OBJECTS[kind].w > 12 ? '30px' : '34px', maxWidth: '100%', width: 'auto',
            filter: 'drop-shadow(0 1px 1.5px color-mix(in srgb, #201e1d 22%, transparent))',
            transition: 'transform 260ms cubic-bezier(.34,1.45,.62,1), rotate 260ms cubic-bezier(.34,1.45,.62,1)',
            rotate: TILT[i % TILT.length] + 'deg',
          },
        })),
        modes: [['shadow', 'Drop shadow'], ['outline', 'White outline']].map(([mode, label]) => ({
          label, on: s.stickerMode === mode, pick: () => this.setState({ stickerMode: mode }),
        })),
      });
      menus.push({
        id: 'photo', label: 'Photo', width: 200, style: this.word('Photo').style,
        items: Object.keys(POLAROID_SHAPES).map((shape) => ({
          key: shape, label: POLAROID_SHAPES[shape].label, w: POLAROID_SHAPES[shape].w, aspect: POLAROID_SHAPES[shape].aspect,
          add: () => this.addPolaroid(shape),
        })),
      });
      menus.push({
        id: 'backdrop', label: 'Desk', width: 300, maxHeight: 600, style: this.word('Desk').style,
        swatches: BACKDROP_SWATCHES.map((hex) => ({
          hex, on: !s.backdrop && hex.toLowerCase() === s.desk.toLowerCase(), pick: () => this.pickDesk(hex),
        })),
        // Forty-seven backdrops, their thumbnails cut out of four sprite strips,
        // so the whole grid costs four small requests and no photograph is
        // fetched until one is actually chosen.
        sprite: BACKDROP_SPRITE,
        pictures: BACKDROPS.map((b) => ({
          id: b.id, on: !!s.backdrop && s.backdrop.id === b.id, sprite: R(b.sprite), sx: b.sx, sy: b.sy,
          pick: () => this.pickBackdrop(b),
        })),
        image: s.backdrop && s.backdrop.id === 'own' ? { url: s.backdrop.url, remove: () => this.pickDesk(s.desk) } : null,
        upload: (file) => this.takeBackdrop(file),
        note: s.backdropNote,
        hd: HD_MIN.long + ' × ' + HD_MIN.short,
        wheel: { value: s.desk, onChange: (hex) => this.pickDesk(hex) },
      });

      toggles.push(this.word(canFlip || s.side === 'back' ? 'Turn over' : 'Write on the back', () => this.turnOver(), { key: 'turn', quiet: true }));
      // The nudge only appears once the writing has actually run off the sheet.
      if (s.full) toggles.push(this.word('Sheet full — add another', () => this.addPage(), { key: 'full', title: 'Add a sheet and keep writing' }));
      toggles.push(this.word('Add a sheet', () => this.addPage(), { key: 'add', quiet: true }));
      toggles.push(this.word(s.signature.on ? 'Remove signature' : 'Sign it', () => this.setState((v) => ({ signature: Object.assign({}, v.signature, { on: !v.signature.on }) })), { key: 'sign', quiet: true, on: s.signature.on, pressed: s.signature.on }));
      toggles.push(this.word('Spell check', () => this.setState((v) => ({ spell: !v.spell })), { key: 'spell', quiet: true, on: s.spell, pressed: s.spell }));
      counter = tw + ' / ' + cap;
      primary = this.primary('Done', () => this.go(ENVELOPED[s.medium] ? 4 : 5, { opened: false, flipped: false }));
    }
    // The start screen's bar is otherwise empty: the one place to put a letter
    // kept on this device aside, offered only once there is one of the writer's own.
    if (s.screen === 1 && this.letterHasWork()) {
      toggles.push(this.word(s.confirmNew ? 'Clear your letter?' : 'Start a new letter', () => this.newLetter(), {
        key: 'new', quiet: !s.confirmNew, on: s.confirmNew, title: 'Clears the letter kept on this device',
      }));
    }
    // "Copied" only when it was; "Couldn't copy" when the clipboard said no.
    const copyWord = (key, idle, done) => (s.copied === key ? done : (s.copyFail === key ? "Couldn't copy" : idle));
    if (isS4) {
      menus.push({
        id: 'envelope', label: 'Envelope', width: 260, maxHeight: 520, style: this.word('Envelope').style,
        items: [{ id: 'none', label: 'No envelope', thumb: null, on: s.envId === 'none', pick: () => this.setState({ envId: 'none' }) }]
          .concat(ENVELOPES.map((e) => ({
            id: e.id, label: sentence(e.label), thumb: e.plain ? null : R(e.img),
            swatch: e.plain ? s.envColour : null, on: e.id === s.envId,
            pick: () => this.setState({ envId: e.id }),
          }))),
      });
      // a wax seal without an envelope to press it into would be nothing
      if (envOn) {
        menus.push({
          id: 'seal', label: 'Seal', width: 268, maxHeight: 420, style: this.word('Seal').style,
          items: SEAL_CHOICES.map((id) => ({
            key: id, on: s.seal === id,
            title: id === 'none' ? 'No seal' : sentence(OBJECTS[id].title),
            src: id === 'none' ? null : R(OBJECTS[id].src),
            pick: () => this.setState({ seal: id }),
          })),
        });
      }
      if (s.full) toggles.push(this.word('Writing runs off this sheet — add another', () => this.addPage(), { key: 'full', title: 'Back to the writing, on a fresh sheet' }));
      toggles.push(this.word('Keep writing', () => this.leaveTo(3), { key: 'keep', quiet: true }));
      toggles.push(this.word(copyWord('link', 'Copy the link', 'Link copied'), () => this.copy(LINK, 'link'), { key: 'copy-link', quiet: s.copyFail !== 'link', on: s.copyFail === 'link' }));
      primary = this.primary('Send it', () => this.sendIt());
    }
    if (isS5) {
      if (s.full) toggles.push(this.word('Writing runs off this sheet — add another', () => this.addPage(), { key: 'full', title: 'Back to the writing, on a fresh sheet' }));
      toggles.push(this.word(copyWord('link', 'Copy the link', 'Link copied'), () => this.copy(LINK, 'link'), { key: 'copy-link', quiet: s.copyFail !== 'link', on: s.copyFail === 'link' }));
      ['WhatsApp', 'Mail', 'Messages'].forEach((t) => toggles.push(
        this.word(copyWord(t, t, 'Copied'), () => this.copy(LINK, t), { key: 'copy-' + t, quiet: s.copyFail !== t, on: s.copyFail === t, title: 'Copy the link for ' + t }),
      ));
      toggles.push(this.word('Seal it again', () => this.reseal(), { key: 'reseal', quiet: true }));
    }
    if (isS6) {
      menus.push({
        id: 'machine', label: 'Machine', width: 260, maxHeight: 520, style: this.word('Machine').style,
        items: Object.keys(MACHINES).map((id) => ({
          id, label: sentence(MACHINES[id].label), thumb: R(MACHINES[id].src), fit: 'contain',
          on: id === s.machine, pick: () => this.setState({ machine: id }),
        })),
      });
      menus.push({
        id: 'sheet', label: 'Sheet', width: 230, style: this.word('Sheet').style,
        items: MACHINE_SHEETS.map((sh, i) => ({
          id: sh.id, label: sh.label, thumb: R(sh.img), fit: 'cover',
          on: i === s.twSheet, pick: () => this.setState({ twSheet: i }),
        })),
      });
      menus.push(formatMenu);
      toggles.push(this.word(s.fileError ? 'That file could not be read' : 'Open a text file', () => { if (this.fileRef.current) this.fileRef.current.click(); }, { key: 'file', quiet: true, on: s.fileError, title: 'Wind a plain-text file into the machine' }));
      toggles.push(this.word('Spell check', () => this.setState((v) => ({ spell: !v.spell })), { key: 'spell', quiet: true, on: s.spell, pressed: s.spell }));
      toggles.push(this.word(s.confirmSend ? 'Replace your letter?' : 'Send as a letter', () => this.sendAsLetter(), { key: 'send-letter', quiet: !s.confirmSend, on: s.confirmSend, title: 'Replaces the letter you have in progress' }));
      counter = words(s.twText) + ' words';
      primary = this.primary('Done', () => this.twDone());
    }
    if (isS7) {
      toggles.push(this.word('Download as text', () => this.download(), { key: 'download', quiet: true }));
      toggles.push(this.word(copyWord('text', 'Copy the text', 'Copied'), () => this.copy(s.twText, 'text'), { key: 'copy-text', quiet: s.copyFail !== 'text', on: s.copyFail === 'text' }));
      counter = words(s.twText) + ' words';
      primary = this.primary(s.confirmSend ? 'Replace your letter?' : 'Send as a letter', () => this.sendAsLetter());
    }

    const isSel = (coll, id) => !!s.selected && s.selected.coll === coll && s.selected.id === id;
    // `depth` is how far the object floats above the paper: when the reader
    // tilts the sheet toward the light (--px/--py), it shifts against it.
    const placed = (coll, o, base, depth) => ({
      id: o.id,
      sheetRef: this.surfRef, x: o.x, y: o.y, rot: o.rot || 0, scale: o.scale || 1, limits: SCALE_LIMITS,
      editable: isS3, selected: isSel(coll, o.id),
      style: {
        position: 'absolute', left: o.x + '%', top: o.y + '%', width: (base * (o.scale || 1)) + 'cqw',
        transform: 'translate(-50%, -50%) translate(calc(var(--px, 0) * ' + depth + 'cqw), calc(var(--py, 0) * ' + depth + 'cqw)) rotate(' + (o.rot || 0) + 'deg)',
        zIndex: isSel(coll, o.id) ? 1000 : 10 + (o.z || 0),
      },
      onSelect: () => this.select(coll, o.id),
      onChange: (patch) => this.patchObj(coll, o.id, patch),
      onRemove: () => this.removeObj(coll, o.id),
    });

    const deskDark = isDark(s.desk);
    const lv = this.props && this.props.motion ? (LEVELS[this.props.motion] ?? 1) : 1;
    // Two picture layers: the incoming one fades up over the outgoing one, and
    // both drift a little against the pointer, as a desk seen past a lamp does.
    const bgLayer = (i) => ({
      position: 'absolute', inset: '-3%', backgroundImage: s.bg[i] ? 'url("' + s.bg[i] + '")' : 'none', backgroundSize: 'cover', backgroundPosition: 'center',
      opacity: isDesk && s.backdrop && s.bgTop === i && s.bg[i] ? 1 : 0,
      transform: 'translate(calc(var(--mx, 0) * -14px), calc(var(--my, 0) * -10px)) scale(' + (s.bgTop === i ? 1.02 : 1.08) + ')',
      transition: 'opacity 900ms ease, transform 1100ms cubic-bezier(.2,.7,.2,1)',
    });
    // The light that catches the sheet as the pointer moves over it.
    const glareStyle = {
      position: 'absolute', inset: 0, zIndex: 1001, pointerEvents: 'none', mixBlendMode: 'soft-light',
      opacity: 'calc(var(--glare, 0) * ' + (lv >= 1 ? 0.55 : 0) + ')',
      background: 'radial-gradient(circle at var(--gx, 50%) var(--gy, 50%), rgba(255,255,255,.75), rgba(255,255,255,0) 62%)',
    };

    return {
      isS1: s.screen === 1, isS2: s.screen === 2, isS3, isS4, isS5, isS6, isS7,
      isDesk, isTypewriter: isS6 || isS7,

      // The desk — its colour and any backdrop on it — is the surface the letter
      // sits on, so it belongs to the writing screens and nowhere else. Choosing
      // one no longer follows you back to the chooser or over to the typewriter.
      rootStyle: Object.assign({
        height: '100dvh', display: 'grid', gridTemplateRows: 'auto minmax(0, 1fr) auto', overflow: 'hidden',
        // the chrome's ink turns with the desk rather than ahead of it (--color-text is registered in app.css)
        backgroundColor: isDesk ? s.desk : DESKS[0], transition: 'background-color 700ms ease, --color-text 700ms ease',
        color: 'var(--color-text)', fontFamily: 'var(--font-body)',
        '--desk': isDesk ? s.desk : DESKS[0],
      }, isDesk && deskDark ? { '--color-text': LIGHT_INK } : {}),
      // kept mounted while a layer still holds a picture, so a cleared backdrop fades out
      hasBackdrop: isDesk && !!(s.bg[0] || s.bg[1]),
      bgAStyle: bgLayer(0),
      bgBStyle: bgLayer(1),
      // The desk lamp: a warm pool of light where the pointer is, and the edges of
      // the room a touch darker. It lights the desk only — the masthead, the
      // toolbar and the menus sit above it.
      lampStyle: {
        position: 'fixed', inset: 0, zIndex: 1, pointerEvents: 'none', mixBlendMode: 'soft-light',
        opacity: (!this.props || this.props.deskLight !== false) && lv > 0 ? 'var(--lamp, 0)' : 0, transition: 'opacity 1200ms ease',
        background: 'radial-gradient(720px circle at var(--lx, 50%) var(--ly, 38%), rgba(255,250,238,.5), rgba(255,250,238,0) 62%), radial-gradient(140% 105% at 50% 42%, rgba(0,0,0,0) 55%, rgba(32,30,29,.12) 100%)',
      },
      lampRef: this.lampRef,
      glareStyle,
      fieldRef: this.fieldRef,
      fieldStyle: Object.assign({
        gridArea: '2 / 1', position: 'relative', minHeight: 0,
        // The typewriter scrolls for the same reason the desk does: in a short
        // window the machine is taller than the field, and the keyboard — the
        // whole point of the screen — was being cut off with no way to reach it.
        overflow: isDesk || isS6 || isS7 ? 'auto' : 'hidden',
        containerType: 'size', display: 'flex',
        // Centre the screen's contents rather than pinning them to the top.
        // The desk keeps flex-start because its own column already centres
        // itself against min-height:100% — centring a scrollable flex container
        // as well would push its top edge out of reach when content overflows.
        alignItems: isDesk || isS6 || isS7 ? 'flex-start' : 'center',
        justifyContent: 'center',
        transition: '--color-text 700ms ease',
      }, isDesk && s.backdrop ? { '--color-text': s.backdrop.dark ? LIGHT_INK : INK, color: 'var(--color-text)' } : {}),
      fieldPointerDown: isS3 ? (e) => { if (s.selected && !e.target.closest('[data-obj]')) this.setState({ selected: null }); } : undefined,

      home: () => this.goBack(1),
      wordmarkWave: () => M.wave(this.qa('[data-m-letter]')),
      back: () => { const t = this.backTarget(); if (t) this.leaveTo(t); },
      backTitle: { 1: 'the start', 2: 'choosing what to write on', 3: 'writing', 4: 'the envelope', 6: 'the typewriter' }[this.backTarget()] || null,
      stepsRef: this.stepsRef,
      steps: this.steps(),
      topRight: isS3 ? (s.side === 'front' ? 'Front' : 'Back') : (isS5 ? 'As your reader sees it' : null),
      // Paging through a stack belongs with the status it reports on, not in the
      // row of actions — so the toolbar stays a list of things you can do.
      // The pager belongs to every screen that shows a sheet, not just the
      // writing one: without it a letter of three sheets reached the reader as
      // whichever single sheet was selected when Done was pressed.
      sheetNav: (isS3 || isS4 || (isS5 && opened)) && s.sheets.length > 1 ? {
        label: 'Sheet ' + (s.sheetIdx + 1) + ' of ' + s.sheets.length,
        prev: s.sheetIdx > 0 ? () => this.turnTo(s.sheetIdx - 1) : null,
        next: s.sheetIdx < s.sheets.length - 1 ? () => this.turnTo(s.sheetIdx + 1) : null,
      } : null,

      // Each pick hands its own picture on to the screen it opens (choose()).
      pickLetterPath: this.choose('page', -2.4, () => this.go(2)),
      pickTypewriterPath: this.choose('typewriter', 0, () => this.go(6)),
      pickDiary: this.choose('diary', 0, () => this.go(3, { medium: 'diary', paperId: 'dot' })),
      // what you clicked is what you get: the chooser shows these very papers
      pickPage: this.choose('page', 1.8, () => this.go(3, { medium: 'page', paperId: 'starsruled' })),
      pickPostcard: this.choose('postcard', -1.4, () => this.go(3, { medium: 'postcard', paperId: 'goldstars' })),
      // The chooser's objects turn toward the pointer and lift; the burgundy, reached for, types its name.
      objEnter: (e, keys) => { M.hover(e.currentTarget.querySelector('[data-m-tilt]'), e, { lift: 10 }); if (keys) this.typeName(e.currentTarget); },
      objMove: (e) => M.hover(e.currentTarget.querySelector('[data-m-tilt]'), e, { lift: 10 }),
      objLeave: (e) => { M.release(e.currentTarget.querySelector('[data-m-tilt]')); if (this.stopTyping) { this.stopTyping(); this.stopTyping = null; } },

      showLetter: isS3 || isS4 || (isS5 && opened),
      editable: isS3,
      readOnly: !isS3,
      surfaceStyle: {
        // beneath the envelope (z 2), so a letter tucked in goes behind its front
        position: 'relative', zIndex: 1, flex: 'none', color: INK, '--color-text': INK,
        // A floor that keeps the type readable — but capped at the width that
        // still fits the field's height, so a short window shrinks the sheet
        // instead of pushing it off the bottom and forcing a scroll, and at the
        // column's own width, so a phone's narrow screen never cuts its sides off.
        minWidth: 'min(' + (isS3 ? Math.min(p.maxW, Math.round(1200 / p.fs)) : 320) + 'px, ' + fitWidth + ', 100%)',
        width: 'min(100%, ' + p.maxW + 'px, ' + fitWidth + ')',
        aspectRatio: '1 / ' + p.aspect,
        containerType: 'inline-size',
        filter: p.cut
          ? 'drop-shadow(0 24px 30px color-mix(in srgb, #201e1d 18%, transparent)) drop-shadow(0 3px 5px color-mix(in srgb, #201e1d 13%, transparent))'
          : 'drop-shadow(0 22px 30px color-mix(in srgb, #201e1d 15%, transparent)) drop-shadow(0 2px 4px color-mix(in srgb, #201e1d 12%, transparent))',
        cursor: isS5 && canFlip ? 'pointer' : 'default',
      },
      paper: p,
      paperSrc: R(p.img),
      paperImgStyle: p.crop ? {
        position: 'absolute', left: p.crop.l + 'cqw', top: p.crop.t + 'cqw',
        width: p.crop.w + 'cqw', height: p.crop.w + 'cqw', objectFit: 'fill',
        maxWidth: 'none', maxHeight: 'none',
      } : { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: p.fit },
      drawnRules: p.rule === 'drawn',
      rulesStyle: { position: 'absolute', zIndex: 1, pointerEvents: 'none', top: p.pad[0] + 'cqw', right: p.pad[1] + 'cqw', bottom: p.pad[2] + 'cqw', left: p.pad[3] + 'cqw', background: rulesBg },
      marginRuleStyle: { position: 'absolute', zIndex: 1, top: '2cqw', bottom: '2cqw', left: (p.margin || 0) + 'cqw', width: '1px', background: 'color-mix(in srgb, var(--color-accent-2) 70%, transparent)', pointerEvents: 'none' },
      isPostcard: !!p.card,
      cardDividerStyle: { position: 'absolute', zIndex: 1, top: '8cqw', bottom: '7cqw', left: '50cqw', width: '1px', background: 'color-mix(in srgb, ' + ink + ' 28%, transparent)', pointerEvents: 'none' },
      // the three address lines sit where the design drew them: 28cqw down, one every 16% of the block's width
      cardAddressStyle: { position: 'absolute', zIndex: 3, left: '56cqw', right: '7cqw', top: 'calc(22.08cqw + 1px)' },
      addressLines: [0, 1, 2].map((i) => ({
        key: i, label: 'Address line ' + (i + 1), value: this.sheet().addresses[s.side][i],
        onChange: (e) => {
          const val = e.target.value;
          this.setState((v) => ({
            sheets: v.sheets.map((sh, j) => {
              if (j !== v.sheetIdx) return sh;
              const lines = sh.addresses[v.side].slice();
              lines[i] = val;
              return Object.assign({}, sh, { addresses: Object.assign({}, sh.addresses, { [v.side]: lines }) });
            }),
          }));
        },
      })),
      addressStyle: {
        display: 'block', boxSizing: 'border-box', width: '100%', height: '5.92cqw', margin: 0, padding: '1.6cqw 0.4cqw 0',
        border: 0, borderBottom: '1px solid color-mix(in srgb, var(--color-text) 30%, transparent)', borderRadius: 0,
        background: 'none', outline: 'none', color: ink, caretColor: 'var(--color-accent)',
        fontFamily: font.family, fontSize: FS, lineHeight: 1,
        pointerEvents: isS3 ? 'auto' : 'none',
      },

      writeRef: this.writeRef,
      mirrorRef: this.mirrorRef,
      onWrite: this.onWrite,
      onCompositionStart: this.onCompositionStart,
      onCompositionEnd: this.onCompositionEnd,
      writeStyle: Object.assign({}, textBase, { cursor: 'text' }),
      readStyle: Object.assign({}, textBase, { pointerEvents: 'none' }),
      mirrorStyle: Object.assign({}, textBase, { zIndex: 0, visibility: 'hidden', pointerEvents: 'none' }),
      // the turn swaps sides while the sheet is edge-on, so nothing needs blanking
      shownText: this.activeText(),
      spell: s.spell,
      surfRef: this.surfRef,
      surfaceMouseDown: isS3 ? (e) => this.clickToType(e) : undefined,
      surfaceClick: () => { if (isS5 && canFlip) this.flipForReader(); },
      // the reader's sheet turns over from the keyboard as well as the mouse
      sheetButton: isS5 && opened && canFlip ? {
        role: 'button', tabIndex: 0, 'aria-label': 'Turn the sheet over', onKeyDown: pressKeys(() => this.flipForReader()),
      } : null,

      stickers: s.stickers.filter((k) => OBJECTS[k.kind]).map((k) => {
        const o = OBJECTS[k.kind];
        return {
          id: k.id, src: R(o.src), title: o.title, t: placed('stickers', k, o.w, 0.6),
          imgStyle: { display: 'block', width: '100%', height: 'auto', filter: this.lift(k.mode || s.stickerMode, 'cqw') },
        };
      }),

      polaroids: s.polaroids.map((o) => {
        const shape = POLAROID_SHAPES[o.shape] || POLAROID_SHAPES.square;
        const k = o.scale || 1;
        return {
          id: o.id, src: R(o.src), caption: o.caption, editable: isS3,
          canReplace: isS3 && !!o.src && isSel('polaroids', o.id),
          t: placed('polaroids', o, shape.w, 1),
          onFile: (file) => this.setPhoto(o.id, file),
          setCaption: (e) => { const val = e.target.value; this.patchObj('polaroids', o.id, { caption: val }); },
          frameStyle: { background: '#fbfaf8', padding: (0.9 * k) + 'cqw ' + (0.9 * k) + 'cqw 0', filter: 'drop-shadow(0 0.5cqw 0.9cqw color-mix(in srgb, #201e1d 26%, transparent))' },
          photoStyle: { position: 'relative', width: '100%', aspectRatio: '1 / ' + shape.aspect, background: '#e3e1de' },
          captionStyle: {
            display: 'block', width: '100%', border: 0, outline: 'none', background: 'none', textAlign: 'center',
            fontFamily: "'Courier Prime', ui-monospace, monospace", fontSize: (1.05 * k) + 'cqw', lineHeight: 1.1,
            padding: (0.7 * k) + 'cqw 0 ' + (1.1 * k) + 'cqw', color: INK, cursor: isS3 ? 'text' : 'default',
          },
        };
      }),
      replacePhotoStyle: {
        position: 'absolute', left: '50%', top: 'calc(100% + 14px)', transform: 'translateX(-50%)', whiteSpace: 'nowrap',
        padding: '4px 10px', borderRadius: '999px', background: INK, color: '#fbfaf8', cursor: 'pointer',
        fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: '11px', lineHeight: 1.3,
        boxShadow: '0 1px 3px color-mix(in srgb, #201e1d 28%, transparent)',
      },

      signature: s.signature.on,
      signatureSrc: s.signature.src,
      setSignature: (file) => this.setSignature(file),
      // multiply is what makes a signature read as ink rather than a pasted
      // rectangle — but applied to an empty slot it only greys out its own
      // dashed outline and prompt
      sigStyle: {
        position: 'absolute', zIndex: 9, right: (p.pad[1] + 1) + 'cqw', bottom: (p.pad[2] + 1) + 'cqw',
        width: '22cqw', height: '7cqw', pointerEvents: isS3 ? 'auto' : 'none',
        mixBlendMode: s.signature.src ? 'multiply' : 'normal',
      },

      // — envelope —
      // Ten of them, nine photographed and one plain, each with its own aspect
      // and its own places for the address, the stamp and the wax — or none at
      // all, in which case `env` is null and none of this is rendered.
      showEnvelope: envOn && (isS4 || isS5),
      // Opened, the envelope settles 10px lower. That drop rides on `top` rather
      // than a transform, so the envelope's own motion (a transform) never fights it.
      envWrapStyle: envOn ? {
        position: 'relative', zIndex: 2, flex: 'none',
        width: 'min(100%, ' + (env.plain ? 560 : 470) + 'px, ' + envFitWidth + ')',
        minWidth: 'min(240px, ' + envFitWidth + ')',
        transition: 'top 700ms cubic-bezier(.2,.7,.2,1)',
        top: isS5 && s.opened ? '10px' : '0px',
      } : null,
      envStyle: envOn ? {
        position: 'relative', width: '100%', aspectRatio: '1 / ' + env.aspect,
        background: env.plain ? s.envColour : 'transparent', transition: 'background-color 400ms ease',
        color: envInk, '--color-text': envInk, containerType: 'inline-size',
        filter: 'drop-shadow(0 18px 26px color-mix(in srgb, #201e1d 17%, transparent)) drop-shadow(0 2px 4px color-mix(in srgb, #201e1d 13%, transparent))',
        cursor: isS5 && !s.opened ? 'pointer' : 'default',
      } : null,
      envImgSrc: envOn && !env.plain ? R(env.img) : null,
      envFlapStyle: envOn && env.plain
        // hinged along its top edge, so it folds up and back when opened
        ? { position: 'absolute', left: 0, top: 0, right: 0, height: '63%', clipPath: 'polygon(0 0, 100% 0, 50% 100%)', background: 'linear-gradient(180deg, color-mix(in srgb, #201e1d 5%, transparent) 0%, color-mix(in srgb, #201e1d 11%, transparent) 100%)', zIndex: 2, transformOrigin: '50% 0' }
        : null,

      // The address is written, not drawn: three real lines, in the same hand as
      // the letter, sized off the envelope so they hold up however small it gets.
      envAddrStyle: envOn && env.addr
        ? { position: 'absolute', left: env.addr[0] + '%', top: env.addr[1] + '%', width: env.addr[2] + '%', zIndex: 3, color: envInk }
        : null,
      envAddrLabelStyle: { fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: 'max(9px, 3.6cqw)', letterSpacing: '0.14em', textTransform: 'uppercase', opacity: 0.55, marginBottom: '0.6cqw' },
      envAddressLines: [0, 1, 2].map((i) => ({
        key: i, label: 'Envelope address line ' + (i + 1), value: s.envAddress[i],
        placeholder: isS4 && i === 0 ? 'Name' : '',
        onChange: (e) => {
          const val = e.target.value;
          this.setState((v) => { const a = v.envAddress.slice(); a[i] = val; return { envAddress: a }; });
        },
      })),
      envAddressStyle: {
        display: 'block', boxSizing: 'border-box', width: '100%', margin: 0, padding: '0 0.4cqw 0.7cqw',
        border: 0, borderBottom: '1px solid ' + rule(envInk, 48), borderRadius: 0, background: 'none', outline: 'none',
        marginBottom: '1.5cqw', color: envInk, caretColor: 'var(--color-accent)',
        fontFamily: font.family, fontSize: 'max(10px, 4.9cqw)', lineHeight: 1.25,
        // the block is kept clear of the wax seal, so a long line trails off rather than running under it
        textOverflow: 'ellipsis',
        pointerEvents: isS4 ? 'auto' : 'none', transition: 'border-color 200ms ease',
      },

      envelopeClick: () => this.envelopeClick(),
      // …and the sealed envelope opens from the keyboard
      envButton: isS5 && envOn && !s.opened ? {
        role: 'button', tabIndex: 0, 'aria-label': 'Open the envelope', onKeyDown: pressKeys(() => this.envelopeClick()),
      } : null,
      // The cancellation: on the reader's envelope, and on the writer's only while
      // it is being struck on the way out. Its ring sits over the stamp's inner
      // edge and spills onto the envelope; its bars trail away to the left. Placed
      // in cqw off the stamp's own box: top% is of the envelope's height, which is
      // its width times env.aspect; a stamp stands a little taller than it is wide.
      postmark: envOn && s.stampIdx >= 0 && /^stamp/.test(stampPick.obj) && (isS5 || (isS4 && s.franking)) ? {
        country: s.country, date: postDate(new Date()), seed: s.postmark.seed,
        style: {
          position: 'absolute', zIndex: 4, pointerEvents: 'none', overflow: 'visible',
          left: (100 - env.stamp[0] - env.stamp[2] * 0.62) + 'cqw',
          top: (env.stamp[1] * env.aspect + env.stamp[2] * 0.57) + 'cqw',
          width: (env.stamp[2] * 1.18 * 260 / 92) + 'cqw', aspectRatio: '260 / 120',
          transform: 'translate(-73.1%, -50%) rotate(' + s.postmark.rot + 'deg)', transformOrigin: '73.1% 50%',
          color: '#272b3b', opacity: 0.8, mixBlendMode: 'multiply',
        },
      } : null,
      envStamp: envOn && s.stampIdx >= 0 ? { img: stampObj.src } : null,
      envStampStyle: envOn ? { position: 'absolute', right: env.stamp[0] + '%', top: env.stamp[1] + '%', width: env.stamp[2] + '%', zIndex: 4, transform: 'rotate(2deg)', filter: 'drop-shadow(0 2px 3px color-mix(in srgb, #201e1d 26%, transparent))' } : null,
      envSealSrc: R((OBJECTS[s.seal] || OBJECTS.sealSun).src),
      envSealStyle: envOn && s.seal !== 'none' ? {
        position: 'absolute', left: env.seal[0] + '%', top: env.seal[1] + '%', transform: 'translate(-50%, -50%)', zIndex: 5,
        width: env.seal[2] + '%', height: 'auto', filter: 'drop-shadow(0 3px 5px color-mix(in srgb, #201e1d 30%, transparent))',
        // once cracked, its two halves have fallen away
        opacity: isS5 && s.sealBroken ? 0 : 1,
      } : null,

      // the stamp and its country belong to every envelope; the colours only to the plain one
      showEnvBar: isS4 && envOn,
      showColours: isS4 && envOn && env.plain,
      envColour: s.envColour,
      envColours: ['#f7f5f2', '#efece7', '#e2ded7', '#d8d5d2', '#cfe3ea', '#f2dbe6'].map((c) => ({
        title: c, pick: () => this.setState({ envColour: c }),
        label: 'Envelope colour ' + c, on: s.envColour === c, onKeyDown: pressKeys(() => this.setState({ envColour: c })),
        style: { display: 'block', width: '22px', height: '22px', borderRadius: '50%', background: c, cursor: 'pointer', transition: 'transform 200ms cubic-bezier(.34,1.45,.62,1), box-shadow 200ms ease', boxShadow: s.envColour === c ? '0 0 0 1.5px var(--color-accent), 0 1px 2px color-mix(in srgb, #201e1d 24%, transparent)' : '0 1px 2px color-mix(in srgb, #201e1d 24%, transparent)' },
      })),
      setEnvColour: (hex) => this.setState({ envColour: hex }),
      countries: Object.keys(STAMPS),
      country: s.country,
      setCountry: (e) => this.setState({ country: e.target.value, stampIdx: 0 }),
      stamps: (STAMPS[s.country] || []).map((st, i) => ({
        key: st.obj + i,
        img: R(OBJECTS[st.obj].src), title: s.country + ' ' + st.value,
        pick: () => this.setState({ stampIdx: i }),
        on: s.stampIdx === i, onKeyDown: pressKeys(() => this.setState({ stampIdx: i })),
        style: { display: 'block', width: '24px', height: 'auto', cursor: 'pointer', opacity: s.stampIdx === i ? 1 : 0.42, filter: 'drop-shadow(0 2px 3px color-mix(in srgb, #201e1d 24%, transparent))', transition: 'transform 240ms cubic-bezier(.34,1.45,.62,1), opacity 200ms ease' },
      })),

      centreHint,
      // Over a photographed desk no amount of shadow makes italic 13px reliably
      // readable, so the hint takes a quiet plate of its own instead.
      hintStyle: Object.assign({
        fontSize: '13px', fontStyle: 'italic', textAlign: 'center',
        color: s.backdrop ? 'var(--color-text)' : rule('var(--color-text)', 55),
      }, s.backdrop ? {
        padding: '5px 14px', borderRadius: '999px',
        background: s.backdrop.dark ? 'rgba(22,20,19,0.46)' : 'rgba(251,250,248,0.74)',
        backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
      } : {}),

      // — typewriter —
      // the sheet is fed up out of the platen: the machine sits over its bottom edge
      machineSrc: R(MACH.src),
      machineLabel: sentence(MACH.label),
      twSheetSrc: R(twSheet.img),
      twAssemblyStyle: {
        position: 'relative', flex: 'none', minWidth: 'min(320px, 100%)', margin: 'auto 0', perspective: '1400px',
        color: INK, '--color-text': INK,
        width: isS6
          ? 'min(100%, 680px, max(360px, calc(100cqh / ' + MACH.asm + ')))'
          : 'min(100%, 720px, max(480px, calc(100cqh / 0.5)))',
        aspectRatio: isS6 ? '1 / ' + MACH.asm : '1 / 0.5',
      },
      sheetStyle: isS6 ? {
        position: 'absolute', top: 0, left: MACH.sheet.left + '%', width: MACH.sheet.width + '%',
        aspectRatio: '1 / ' + MACH.sheet.aspect,
        containerType: 'inline-size', zIndex: 2, overflow: 'hidden',
        filter: 'drop-shadow(0 0.5cqw 1.1cqw color-mix(in srgb, #201e1d 16%, transparent))',
      } : {
        position: 'absolute', inset: 0, containerType: 'inline-size', zIndex: 2, overflow: 'hidden',
        filter: 'drop-shadow(0 0.4cqw 1.2cqw color-mix(in srgb, #201e1d 18%, transparent))',
      },
      // contact shading where the paper disappears behind the roller
      feedShadeStyle: isS6 ? {
        position: 'absolute', left: 0, right: 0, bottom: 0, height: (MACH.sheet.bottom + 6) + 'cqw',
        zIndex: 3, pointerEvents: 'none',
        background: 'linear-gradient(to top, color-mix(in srgb, #201e1d 30%, transparent) 0%, color-mix(in srgb, #201e1d 9%, transparent) 42%, transparent 100%)',
      } : null,
      machineWrapStyle: { position: 'absolute', left: 0, bottom: 0, width: '100%', aspectRatio: '1 / ' + MACH.machineAspect, zIndex: 4 },
      twWriteStyle: {
        position: 'absolute', left: '9cqw', right: '9cqw', top: MACH.sheet.top + 'cqw', bottom: MACH.sheet.bottom + 'cqw',
        border: 0, outline: 'none', background: 'none', resize: 'none', overflow: 'hidden',
        fontFamily: "'Courier Prime', ui-monospace, monospace",
        fontSize: 'max(10px, 1.75cqw)', lineHeight: 'max(14px, 2.6cqw)', letterSpacing: '0.01em',
        color: ink, caretColor: 'var(--color-accent)', whiteSpace: 'pre-wrap',
      },
      twReadStyle: {
        position: 'absolute', left: '9cqw', right: '9cqw', top: '5cqw', bottom: '4cqw',
        fontFamily: "'Courier Prime', ui-monospace, monospace",
        fontSize: 'max(11px, 1.55cqw)', lineHeight: 'max(15px, 2.3cqw)', letterSpacing: '0.01em',
        color: ink, whiteSpace: 'pre-wrap', overflow: 'hidden',
      },
      twText: s.twText,
      twRef: this.twRef,
      setTwText: (e) => this.setState({ twText: e.target.value }),
      // moving the caret with the arrows or the mouse moves the carriage too
      twSelect: () => this.updateCarriage(false),

      // — toolbar —
      menus,
      toggles,
      primary,
      counter,
      counterStyle: {
        display: 'inline-block', fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: '12px', letterSpacing: '0.02em',
        fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', transition: 'color 300ms ease',
        color: isS3 && tw >= cap ? 'var(--color-accent-2)' : 'color-mix(in srgb, var(--color-text) 45%, transparent)',
      },
    };
  }

  render() {
    const v = this.renderVals();
    return (
      <div ref={this.rootRef} style={v.rootStyle} onClickCapture={this.onRootClick}>
        <Header v={v} />

        {/* The pointer's light lands on this subtree only (motion.track), so a
            moving pointer restyles the backdrop and the lamp, not the whole app. */}
        <div ref={v.lampRef} style={{ display: 'contents' }}>
          {v.hasBackdrop && (
            <div aria-hidden="true" style={{ gridArea: '2 / 1', position: 'relative', overflow: 'hidden', pointerEvents: 'none' }}>
              <div style={v.bgAStyle} />
              <div style={v.bgBStyle} />
            </div>
          )}
          <div aria-hidden="true" style={v.lampStyle} />
        </div>

        <div ref={v.fieldRef} onPointerDown={v.fieldPointerDown} style={v.fieldStyle}>
          <Chooser v={v} />
          <Desk v={v} />
          <Typewriter v={v} />
        </div>

        <Toolbar v={v} />

        <input
          ref={this.fileRef} type="file" accept=".txt,.md,text/plain" aria-label="Open a text file"
          onChange={(e) => this.readFileIn(e)}
          style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
        />
      </div>
    );
  }
}
