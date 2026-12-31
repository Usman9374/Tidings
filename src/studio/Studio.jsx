import React from 'react';
import { flushSync } from 'react-dom';
import * as M from '../motion';
import * as F from '../flourish';
import { R, DIARY_HERO, POSTCARD_HERO } from '../assets';
import {
  SEED_FRONT, SEED_FRONTS, SEED_BACK, SEED_TW, SEED_PHOTO, SURFACES, OBJECTS,
  SEAL_CHOICES, ENVELOPES, STAMPS, POLAROID_SHAPES, SCALE_LIMITS, FORMATS, SKELETONS,
  DESKS, BACKDROP_SWATCHES, BACKDROPS, BACKDROP_SPRITE, HD_MIN, MACHINES, MACHINE_SHEETS,
  keyMapFor, words, trimWords,
} from '../data';
import { loadDesk, saveDesk, clearDesk, deskChanged, worthKeeping } from './draft';
import {
  ENVELOPED, MAX_BOX, BOX_WIDTH, sheetOf, packLetter, onSide, boxesOn, withMarks, marksOf, fontsOf,
} from '../letter/format';
import { richHtml, splice } from '../letter/rich';
import RichField from './rich-field';
import * as L from '../letter/styles';
import { pic, addPicture, loadPicture, subscribeMedia } from '../store/media';
import { keepSticker, forgetSticker } from '../store/stickers';
import { openPicture } from './cutout';
import { failure } from '../components/ErrorBoundary';
import {
  DEFAULT_FONT, fontById, fontFit, isFitted, loadFaces, prepareFont, prepareAll,
} from '../fonts';
import { caretFromPoint, textOffset, measureEnd, spaceWidth, isTyping } from './editing';
import { keyLight } from './Choice';
import { SCENE, sceneStyle } from '../scenes';
import Header from './screens/Header';
import Chooser from './screens/Chooser';
import Desk from './screens/Desk';
import Typewriter from './screens/Typewriter';
import Toolbar from './screens/Toolbar';
import StickerDialog from './StickerDialog';
import { postDate } from '../components/Postmark';

const { INK, rule } = L;
const LIGHT_INK = '#f3f2f2';
const LEVELS = { Full: 1, Calm: 0.5, Off: 0 };
const STEP_T = 'left 560ms cubic-bezier(.2,.8,.2,1), width 560ms cubic-bezier(.2,.8,.2,1), opacity 300ms ease';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const sentence = (t) => t.charAt(0).toUpperCase() + t.slice(1);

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
  lookTick: 0,       // the selection moved: the writing tools show what is there now
  desk: DESKS[0],
  backdrop: null,
  backdropNote: '',
  stickers: [
    { id: 1, kind: 'foil01', x: 92, y: 7, rot: -14, scale: 1, z: 1 },
    { id: 2, kind: 'foil04', x: 6, y: 91, rot: 11, scale: 1, z: 2 },
    { id: 3, kind: 'foil07', x: 84, y: 92, rot: -5, scale: 1, z: 3 },
  ],
  stickerMode: 'shadow',
  library: null,     // the sticker library is open; with an `id`, for that sticker's picture
  polaroids: [
    // low and to the right, clear of the writing on every paper the app opens on
    { id: 4, shape: 'landscape', x: 77, y: 75, rot: 2.4, scale: 1, z: 4, caption: 'the kitchen table at four', src: SEED_PHOTO },
  ],
  texts: [],         // the text boxes, each on the one sheet it was put on
  editing: null,     // the text box being written in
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
  fileError: false,
  twText: SEED_TW,
  machine: 'burgundy',
  twSheet: 0,
  nextId: 20,
  docSeq: 0,
  to: null,          // who the letter is for, if it was begun for someone
  replyTo: null,     // the letter it answers
  templateId: null,  // the template it was begun from
  sent: null,        // posted: what the last screen says about it
  ghost: false,      // the opened envelope, on its way out from behind the letter
  tucking: false,    // the finished letter, on its way into the envelope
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
 *
 * It runs in one of two modes. `compose` is the editor: the letter on the desk
 * of `owner`, kept as it is written; finishing it asks the app what becomes of
 * it (`onFinish`). `read` is screen 5 alone, holding a letter somebody sent:
 * the same envelope, seal and sheet, with the app's own words in the toolbar.
 */
export default class Studio extends React.Component {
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
  nav = { idx: 0, screens: [] };     // this session's slice of browser history
  stops = [];                        // what to cancel when the screen changes: loops, follows, timers
  navEpoch = 0;                      // bumped on every move between screens; a sequence that
                                     // outlives its screen sees the change and stands down
  movedAt = 0;                       // when the screen last changed (the double-click guard)
  popPending = false;                // a Back is on its way through browser history
  sheetBusy = false;                 // a sheet is mid-turn, mid-page or mid-paper-swap
  bgSeq = 0;                         // bumped by every desk pick, so a slow picture can't win late
  warmed = new Set();                // pictures already fetched ahead of the screen that shows them
  draftDirty = false;                // the kept letter is behind what's on the desk

  // The writing on the sheet, and the text box that is picked up. Both are
  // written in and dressed the same way (rich-field.js).
  letter = new RichField({
    save: (v) => this.setState((s) => ({ sheets: s.sheets.map((sh, i) => (i === s.sheetIdx ? withMarks(Object.assign({}, sh, { [s.side]: v.text }), Object.assign({}, sh.marks, { [s.side]: v.marks })) : sh)) })),
    on: () => L.writing(this.paper(), this.state.fontId).on,
    fit: (next, prev, landed) => this.fitWords(next, prev, landed),
    changed: () => this.setState((s) => ({ lookTick: s.lookTick + 1 })),
  });
  box = new RichField({
    save: (v) => { if (this.boxId) this.patchObj('texts', this.boxId, v); },
    whole: true,
    on: () => L.textBox(this.boxOf(this.boxId) || { fontId: this.state.fontId }).on,
    fit: (next, prev, landed) => (next.length <= MAX_BOX ? next : (landed || next.length - prev.length > 1 ? next.slice(0, MAX_BOX) : null)),
    changed: () => this.setState((s) => ({ lookTick: s.lookTick + 1 })),
  });

  constructor(props) {
    super(props);
    if (this.reading) {
      const { backdropId, backdropSrc, ...fields } = props.letter;
      this.pendingBackdrop = backdropSrc ? { id: 'own', src: backdropSrc } : BACKDROPS.find((b) => b.id === backdropId) || null;
      // a letter opened before is lying open; a new one is still sealed
      const opened = !!props.opened;
      this.state = Object.assign(seedState(), fields, { screen: 5, spell: false, opened, sealBroken: opened });
      return;
    }
    // The letter kept on this device, if any. An explicit startScreen still wins.
    const kept = loadDesk(props.owner);
    this.pendingBackdrop = !kept ? null : (kept.backdropSrc ? { id: 'own', src: kept.backdropSrc } : BACKDROPS.find((b) => b.id === kept.backdropId) || null);
    this.state = Object.assign(seedState(), kept ? kept.fields : null, {
      screen: props.startScreen || (kept && kept.fields.screen) || 1,
    });
  }

  get reading() { return this.props.mode === 'read'; }

  componentDidMount() {
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('popstate', this.onPop);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('pagehide', this.flushDraft);
    document.addEventListener('visibilitychange', this.onVisibility);
    // A reload keeps the browser's history entries, so carry on from the index the
    // current entry already has rather than starting the count again at 0.
    const hs = window.history.state;
    const td = hs && Number.isInteger(hs.td) && hs.td >= 0 ? hs.td : 0;
    this.nav = { idx: td, screens: [] };
    this.nav.screens[td] = this.state.screen;
    if (!this.reading) this.stamp({ td, screen: this.state.screen });
    this.unwatch = subscribeMedia(() => this.forceUpdate());
    prepareFont(fontById(DEFAULT_FONT)).catch(() => {});
    // a kept letter in another hand: fit that face too, then redraw with it
    if (this.state.fontId !== DEFAULT_FONT) this.pickFont(fontById(this.state.fontId));
    if (this.state.screen === 3) this.warmFaces();
    this.syncDoc();
    this.syncFonts();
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
    if (deskChanged(prevState, s)) this.queueSave();
    // somebody signed up or logged in with this letter in front of them: it comes along
    if (prevProps.owner !== this.props.owner && !this.reading && !this.done) { clearDesk(prevProps.owner); this.queueSave(); }
    this.syncLeaveGuard();
    this.syncMotion();
    this.syncBoxes(prevState);
    this.syncDoc();
    this.syncFonts();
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
    this.letter.detach();
    this.box.detach();
    Object.values(this.flashT).forEach(clearTimeout);
    // Leaving for another page keeps the last words — but an unmount after a
    // crash must not keep the state that crashed.
    if (failure.now) clearTimeout(this.saveT); else this.flushDraft();
    if (this.unwatch) this.unwatch();
    clearTimeout(this.popT);
    cancelAnimationFrame(this.resizeRaf);
    this.resizeRaf = 0;
    if (this.fieldWatch) { this.fieldWatch.disconnect(); this.fieldWatch = null; }
    this.stopAll();
    if (this.untrack) this.untrack();
  }

  // — the kept letter —

  queueSave() {
    // a letter being read is nobody's draft, and one that has gone is off the desk
    if (this.reading || this.done) return;
    this.draftDirty = true;
    clearTimeout(this.saveT);
    this.saveT = setTimeout(this.flushDraft, 400);
  }

  // Only when something changed since the last save: an idle second tab closing
  // must not write its older letter over a newer one.
  flushDraft = () => {
    clearTimeout(this.saveT);
    if (!this.draftDirty || this.done) return;
    this.draftDirty = false;
    this.saveFailed = !saveDesk(this.props.owner, this.state);
    this.syncLeaveGuard();
  };

  onVisibility = () => { if (document.hidden) this.flushDraft(); };

  // The sample letter the app opens with, word for word.
  pristine() {
    const s = this.state;
    return s.sheets.length === 1 && SEED_FRONTS.includes(s.sheets[0].front) && s.sheets[0].back === SEED_BACK && s.twText === SEED_TW;
  }

  // The writer has made this letter their own: worth a "Start a new letter".
  letterHasWork() { return worthKeeping(this.state); }

  // The browser asks before the page is closed only when something would really
  // be lost: this device refused to keep the letter (storage blocked or full).
  // Everything else is kept as it is written, pictures included.
  syncLeaveGuard() {
    const want = !this.reading && !this.done && !!this.saveFailed && this.letterHasWork();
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

  // One blank sheet, a blank typewriter page, nothing pinned or signed. The
  // letter that was here goes to Drafts, so nothing is ever thrown away. The
  // paper, the hand, the desk, the envelope and its seal are the writer's
  // preferences and stay.
  newLetter() {
    if (this.letterHasWork()) this.putAside();
    this.navEpoch += 1; // anything still turning a sheet of the old letter stands down
    this.sheetBusy = false;
    this.setState((v) => ({
      sheets: [sheetOf()], sheetIdx: 0, side: 'front', full: false,
      stickers: [], polaroids: [], texts: [], selected: null, editing: null,
      signature: { on: false, src: '' },
      envAddress: ['', '', ''],
      twText: '',
      to: null, replyTo: null, templateId: null,
      opened: false, flipped: false, flipping: false, sealBroken: false,
      docSeq: v.docSeq + 1,
    }));
  }

  putAside() {
    const s = this.state;
    if (this.props.onPutAside) this.props.onPutAside({ letter: packLetter(s), twText: s.twText === SEED_TW ? '' : s.twText, to: s.to, replyTo: s.replyTo, templateId: s.templateId });
  }

  // Leaving for the rest of the app, with the last words kept.
  exit() { this.flushDraft(); if (this.props.onHome) this.props.onHome(); }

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
    // swashes and foils may reach a little past their line; that is not running off the sheet
    const slack = el && el.querySelector('[data-s]') ? this.paper().lh * el.parentNode.clientWidth / 200 : 2;
    const over = !!el && (el.scrollHeight > el.clientHeight + slack || el.scrollWidth > el.clientWidth + slack);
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
        .concat(s.stickers.map((k) => (k.kind === 'pic' ? null : src(k.kind))), s.polaroids.map((o) => (o.src ? R(o.src) : null))));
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
  // columns and keep the caret; the letter is put into it only when the sheet
  // changes. A change of hand or paper redraws the looks its words have.
  docKey() {
    const s = this.state;
    return [s.medium, s.paperId, s.sheetIdx, s.side, s.docSeq, s.screen].join('|');
  }

  syncDoc() {
    const el = this.writeRef.current;
    this.letter.attach(el);
    if (!el) { this._docKey = null; return; }
    const s = this.state;
    const key = this.docKey();
    const set = s.fontId + '|' + s.fontsTick;
    if (this._docKey !== key) {
      this._docKey = key;
      this.letter.load({ text: this.activeText(), marks: marksOf(this.sheet(), s.side) });
    } else if (this._docSet !== set) this.letter.paint();
    this._docSet = set;
  }

  // Every hand the letter uses, fetched and fitted, and the page redrawn in it.
  syncFonts() {
    const s = this.state;
    this.askedFonts = this.askedFonts || new Set();
    const want = fontsOf(s).filter((id) => !this.askedFonts.has(id));
    if (!want.length) return;
    want.forEach((id) => this.askedFonts.add(id));
    const late = want.filter((id) => !isFitted(id));
    if (late.length) Promise.all(late.map((id) => prepareFont(fontById(id)).catch(() => null))).then(() => this.setState((v) => ({ fontsTick: v.fontsTick + 1 })));
  }

  // — text boxes —

  boxOf(id) { return id ? this.state.texts.find((b) => b.id === id) : null; }

  // The box that is picked up is the one the writing tools act on. One that is
  // put down is no longer being written in, and if nothing was written it goes.
  syncBoxes(ps) {
    const s = this.state;
    const id = s.selected && s.selected.coll === 'texts' ? s.selected.id : null;
    if (id !== this.boxId) {
      this.boxId = id;
      this.boxH = null;
      const b = this.boxOf(id);
      this.box.load(b ? { text: b.text, marks: b.marks } : { text: '', marks: [] });
    }
    const stale = s.editing && s.editing !== id;
    const empty = s.texts.some((b) => b.id !== id && !b.text.trim());
    if (stale || empty) {
      this.setState((v) => ({ editing: stale ? null : v.editing, texts: empty ? v.texts.filter((b) => b.id === id || b.text.trim()) : v.texts }));
      return;
    }
    if (!id) return;
    // more lines are added below: the line being written on stays where it is
    const b = this.boxOf(id);
    const el = this.q('[data-obj-id="' + id + '"] [data-m-layer]');
    if (!b || !el || !this.surfRef.current) return;
    if (s.fontsTick !== ps.fontsTick) this.box.paint();
    const was = this.boxH;
    const now = { h: el.offsetHeight, key: [b.scale, b.w, s.editing].join(), W: this.surfRef.current.clientHeight };
    this.boxH = now;
    if (!was || was.key !== now.key || was.W !== now.W || was.h === now.h) return;
    const d = (now.h - was.h) / 2;
    const a = ((b.rot || 0) * Math.PI) / 180;
    let y = b.y + (Math.cos(a) * d * 100) / now.W;
    // …until it reaches the foot of the paper: then the box is pushed up instead of off the edge
    const half = (h) => (h * 50) / now.W;
    if (d > 0 && b.y + half(was.h) <= 101 && y + half(now.h) > 98) y = Math.max(Math.min(50, half(now.h) + 2), 98 - half(now.h));
    this.patchObj('texts', id, {
      x: clamp(b.x - (Math.sin(a) * d * 100) / this.surfRef.current.clientWidth, -5, 105),
      y: clamp(y, -5, 105),
    });
  }

  // The emptiest bit of paper for something `w` × `h` (in % of the sheet's width),
  // so what is added never lands on the writing. Nearest the middle, all else equal.
  roomFor(w, h) {
    const sheet = this.q('[data-m-sheet]');
    if (!sheet) return { x: 50, y: 45 };
    const box = sheet.getBoundingClientRect();
    const k = 100 / box.width;
    const tall = box.height * k;
    const taken = [];
    const take = (r) => { if (r.width && r.height) taken.push([(r.left - box.left) * k, (r.top - box.top) * k, (r.right - box.left) * k, (r.bottom - box.top) * k]); };
    sheet.querySelectorAll('[data-text]').forEach((el) => { const g = document.createRange(); g.selectNodeContents(el); [...g.getClientRects()].forEach(take); });
    sheet.querySelectorAll('[data-obj], [data-address]').forEach((el) => take(el.getBoundingClientRect()));
    let best = null;
    for (let x = w / 2 + 5; x <= 95 - w / 2; x += 2.5) {
      for (let y = h / 2 + 5; y <= tall - 5 - h / 2; y += 2.5) {
        const a = [x - w / 2 - 1, y - h / 2 - 1, x + w / 2 + 1, y + h / 2 + 1];
        const under = taken.reduce((n, r) => n + Math.max(0, Math.min(a[2], r[2]) - Math.max(a[0], r[0])) * Math.max(0, Math.min(a[3], r[3]) - Math.max(a[1], r[1])), 0);
        const cost = under * 10 + Math.hypot(x - 50, y - tall / 2);
        if (!best || cost < best.cost) best = { x, y: (y / tall) * 100, cost };
      }
    }
    return best || { x: 50, y: 45 };
  }

  addBox() {
    this.blurEditor();
    const W = this.surfRef.current ? this.surfRef.current.clientWidth : 700;
    const scale = clamp(Math.round((15 / (W * 0.024)) * 100) / 100, 1.2, 1.9); // big enough to read where the sheet is small
    const at = this.roomFor(34 * scale, 5 * scale);
    this.setState((s) => ({
      texts: s.texts.concat([{ id: s.nextId, x: at.x, y: at.y, rot: 0, scale, w: 34, z: s.zTop + 1, side: s.side, sheet: s.sheetIdx, fontId: s.fontId, text: '', marks: [] }]),
      selected: { coll: 'texts', id: s.nextId }, editing: s.nextId, nextId: s.nextId + 1, zTop: s.zTop + 1,
    }));
  }

  // The box's own field has just been put on the page: write in it.
  boxRef = (el) => {
    if (el) { this.box.attach(el); this.box.paint(); const n = this.box.read().text.length; this.box.place(n); }
    else this.box.attach(null);
  };

  // — what the writing tools act on —

  tools() {
    const s = this.state;
    const b = this.boxId ? this.boxOf(this.boxId) : null;
    const field = b ? this.box : this.letter;
    const kind = field.scope();
    const whole = kind === 'all';
    const text = field.read().text;
    return {
      look: field.look(), fontId: b ? b.fontId : s.fontId,
      scope: whole ? (b ? 'Changes this text box' : 'Changes the whole page') : (kind === 'words' ? 'Changes the selected words' : 'Changes what you type next'),
      selectAll: kind === 'next' && text ? () => field.selectAll() : null,
      style: (patch) => field.style(patch),
      font: (f) => this.setFont(f, field, b),
      warmFonts: () => this.warmFonts(),
      addBox: () => this.addBox(),
    };
  }

  // On some words a hand is their own; on all of it, it is the letter's (or the box's).
  setFont(f, field, b) {
    const every = field.scope() === 'all';
    if (!every) { field.style({ f: f.id }); return; }
    if (field.read().marks.some((m) => m[2].f)) field.style({ f: null });
    if (b) prepareFont(f).catch(() => null).then(() => { this.patchObj('texts', b.id, { fontId: f.id }); this.box.paint(); });
    else this.pickFont(f);
  }

  limit() { return (this.props && this.props.wordLimit) || 700; }
  paper() { return L.paperOf(this.state.medium, this.state.paperId); }
  // null when the letter travels without one
  envelope() { return L.envelopeOf(this.state.envId); }
  machine() { return MACHINES[this.state.machine] || MACHINES.burgundy; }
  sheet() { return this.state.sheets[this.state.sheetIdx] || this.state.sheets[0]; }
  activeText() { return this.sheet()[this.state.side] || ''; }
  totalWords() { return this.state.sheets.reduce((n, sh) => n + words(sh.front) + words(sh.back), 0); }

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
      const next = { screen, selected: null, franking: false, ghost: false, tucking: false };
      if (s.screen === 5 && screen !== 5) Object.assign(next, { side: 'front', opened: false, flipped: false, flipping: false, sealBroken: false });
      if (screen === 1) Object.assign(next, { opened: false, flipped: false, sealBroken: false });
      const medium = (patch && patch.medium) || s.medium;
      if (screen === 4 && !ENVELOPED[medium]) next.screen = 3;
      // The reader always starts at the front of the sheet, whichever side the
      // writer last left up — else the hint offers "more on the back" over the back.
      if (next.screen === 5 && s.screen !== 5) Object.assign(next, { side: 'front', flipped: false, flipping: false });
      next.tucking = next.screen === 4 && s.screen === 3 && M.on() && s.envId !== 'none';
      // an envelope for someone in particular comes already addressed to them
      if (next.screen === 4) Object.assign(next, this.addressed(s, s.to));
      return Object.assign(next, patch);
    });
    if (screen === 3) this.warmFaces();
  }

  // The envelope's three lines for whoever it is going to, unless the writer has
  // already written something there.
  addressed(s, to) {
    const p = to && this.props.personOf ? this.props.personOf(to) : null;
    if (!p || s.envAddress.some((l) => l.trim())) return null;
    return { envAddress: [p.name.slice(0, 40), '@' + p.username, ''] };
  }

  recipient() { return this.state.to && this.props.personOf ? this.props.personOf(this.state.to) : null; }

  // The rest of the app keeps its own notes on a history entry; add to them.
  stamp(mark, push) {
    if (push) window.history.pushState(mark, '');
    else window.history.replaceState(Object.assign({}, window.history.state, mark), '');
  }

  go(screen, patch) {
    this.apply(screen, patch);
    const n = this.nav;
    n.screens.length = n.idx + 1;
    n.screens.push(screen);
    n.idx += 1;
    this.stamp({ td: n.idx, screen }, true);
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
    this.stamp({ td: n.idx, screen });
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
    if (this.reading || !st || typeof st.td !== 'number') return;
    // the letter has gone: there is no going back to writing it
    if (this.state.sent) { this.exit(); return; }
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
    if (s.screen === 1 || this.reading || s.sent) return null;
    const flow = s.screen >= 6
      ? [['Type', 6], ['Preview', 7]]
      : [['Choose', 2], ['Write', 3]].concat(ENVELOPED[s.medium] ? [['Envelope', 4]] : [], [['Send', 5]]);
    const at = flow.findIndex((f) => f[1] === s.screen);
    return flow.map(([label, screen], i) => ({
      label, current: i === at, go: i < at ? () => this.leaveTo(screen) : null,
    }));
  }

  // The typed page goes onto a sheet of cream. The letter that was on the desk,
  // if it was the writer's own, steps aside into Drafts first.
  sendAsLetter() {
    const s = this.state;
    if (worthKeeping(Object.assign({}, s, { twText: '' }))) {
      if (this.props.onPutAside) this.props.onPutAside({ letter: packLetter(s), twText: '', to: s.to, replyTo: s.replyTo, templateId: s.templateId });
    }
    const cap = this.limit();
    const t = s.twText;
    this.go(3, {
      medium: 'page', paperId: 'cream', side: 'front',
      sheets: [sheetOf(words(t) > cap ? trimWords(t, cap) : t)], sheetIdx: 0, full: false,
      stickers: [], polaroids: [], texts: [], signature: { on: false, src: '' }, envAddress: ['', '', ''],
    });
  }

  // Finishing. The app asks who it is for, or whether it is to be posted; what
  // comes back says which. A letter sent to someone plays its way out here —
  // tucked, sealed, stamped, posted. Anything else, the app takes from there.
  async finish() {
    if (this.asking || this.sending) return;
    this.asking = true;
    this.blurEditor();
    // each letter its own strike of the postmark: a grain for the ink and an angle
    flushSync(() => this.setState({ postmark: { seed: 1 + Math.floor(Math.random() * 997), rot: -14 + Math.round(Math.random() * 80) / 10 } }));
    this.flushDraft();
    const s = this.state;
    let res = null;
    try {
      res = await this.props.onFinish(packLetter(s), { to: s.to, replyTo: s.replyTo, templateId: s.templateId });
    } finally { this.asking = false; }
    if (!res) return;
    // it is out of the writer's hands: off the desk, and never saved again
    this.done = true;
    clearTimeout(this.saveT);
    this.draftDirty = false;
    clearDesk(this.props.owner);
    if (res.kind !== 'send') return;
    this.posted = res;
    this.setState((v) => Object.assign({ to: res.to }, this.addressed(v, res.to)), () => {
      if (this.state.screen === 4) this.sendIt(); else this.sendFromReader();
    });
  }

  // Sent from the reader's own view: it leaves, and comes back as it will arrive.
  sendFromReader() {
    const hero = this.q('[data-m-envwrap]') || this.q('[data-m-sheet]');
    const land = () => this.setState({ sent: this.posted, opened: false, flipped: false, side: 'front', sealBroken: false }, () => {
      const el = this.q('[data-m-envwrap]') || this.q('[data-m-sheet]');
      if (el) { M.reset(el); M.arrive(el); }
      this.later(() => this.s5Motion(), M.on() ? 1500 : 0);
    });
    if (!M.on() || !hero) { land(); return; }
    this.stopAll();
    M.postOff(hero).then(land, land);
  }

  // The line under the sheet: what the screen is waiting for, if anything.
  // Taken from a state rather than this.state, so a change can be compared with
  // the state before it.
  hintFor(s) {
    const envOn = s.envId !== 'none' && !!ENVELOPED[s.medium];
    const opened = s.opened || !envOn;
    const sh = s.sheets[s.sheetIdx] || s.sheets[0];
    const backBoxes = !!boxesOn(s.texts, s.sheetIdx, 'back').length;
    const canFlip = !!((sh && sh.back) || '').trim() || backBoxes;
    const leaf = s.medium === 'postcard' ? 'card' : (s.medium === 'diary' ? 'page' : 'sheet');
    if (s.screen === 5 && s.sent && !s.opened) return s.sent.line;
    if (s.screen === 5 && !opened) return this.reading ? 'Break the seal to open it.' : 'Click the envelope to open it.';
    if (s.screen === 5 && opened && canFlip && !s.flipped) return `There is more on the back — click the ${leaf} to turn it over.`;
    if (s.screen === 5 && opened && s.side === 'back' && !canFlip && s.medium !== 'postcard' && !onSide(s.stickers.concat(s.polaroids), 'back').length) return 'Nothing on the back.';
    return s.screen === 3 ? 'Click anywhere on the paper to write. Click a sticker or a text box to move, turn or resize it.' : null;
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
    if (this.pendingBackdrop && to >= 3) {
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
      const turned = !hand && from === 0 && sheet && M.takeLanding(); // somebody's design, turned over into yours
      if (turned) {
        M.land(sheet, turned);
      } else if (hand && sheet) {
        M.flipFrom(sheet, hand.rect, { rot: hand.rot, fade: hand.key === 'diary', duration: 1000 });
        M.inkReveal(ink, { delay: 640 });
        M.popIn(layers, { delay: 940 });
      } else if (snap.sheet && sheet) {
        M.flipFrom(sheet, snap.sheet, { lift: false, duration: 780 });
      } else if (snap.envwrap && sheet) {
        M.emerge(sheet, snap.envwrap);
      } else if (sheet) {
        M.drop(sheet, 0, { delay: base + 80 });
        M.inkReveal(ink, { delay: base + 520 });
        M.popIn(layers, { delay: base + 820 });
      }
      M.rise(hint, 0, { delay: base + 700 });
    } else if (to === 4) {
      if (snap.sheet && sheet) M.flipFrom(sheet, snap.sheet, { lift: false, duration: this.state.tucking ? 300 : 820 });
      else if (sheet) M.drop(sheet, 0, { delay: base });
      // the letter goes in, and what is left on the desk is the envelope
      if (this.state.tucking) {
        const epoch = this.navEpoch;
        this.later(() => M.tuck(sheet, wrap).then(() => { if (this.stay(epoch)) this.setState({ tucking: false }); }), 320);
      }
      if (wrap && snap.envwrap) M.flipFrom(wrap, snap.envwrap, { lift: false, duration: 820 });
      else if (env) M.envIn(env, { delay: base + 200 });
      if (sheet && !this.state.tucking) this.stops.push(M.follow(sheet, { k: 0.4 }));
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
      this.go(5, { opened: false, flipped: false, sealBroken: false, sent: this.posted });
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

  // The stamp is cancelled on the way out, with the strike finish() gave it. A
  // postal mark chosen in place of a stamp is not franked.
  frank() {
    flushSync(() => this.setState({ franking: true }));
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
      this.setState({ opened: true, sealBroken: true, ghost: true });
      if (this.reading && this.props.onOpened) this.props.onOpened();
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
    // the letter has the desk to itself: the envelope slips away from in front of it
    if (this.state.ghost) this.later(() => { M.leave([wrap], { duration: 420 }).then(() => this.setState({ ghost: false })); }, M.on() ? 760 : 0);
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
      this.setState({ opened: false, flipped: false, side: 'front', sealBroken: false, ghost: false });
    };
    if (!s.opened || this.opening) { this.setState({ opened: false, flipped: false, side: 'front' }); return; }
    // its envelope has to come back first
    if (!s.ghost) { flushSync(() => this.setState({ ghost: true })); M.fadeIn(this.q('[data-m-envwrap]'), { duration: 260 }); }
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
      const img = btn.querySelector('img');
      this.handoff = { key, rect: img.getBoundingClientRect(), rot: rot || 0 };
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
      if (map[key]) M.keyFlash(this.q('[data-m-keys]'), keyLight(map[key], this.machine()));
      const k = e.key || '';
      if (document.activeElement === this.twRef.current && (k.length === 1 || k === 'Enter' || k === 'Backspace')) {
        // a return turns the platen a line; any other key strikes
        if (k === 'Enter') F.lineFeed(this.q('[data-m-twsheet]'));
        else M.strike(this.q('[data-m-twsheet]'));
        requestAnimationFrame(() => this.updateCarriage(k === 'Enter'));
      }
      return;
    }
    if (s.screen !== 3 || !s.selected || s.library || e.defaultPrevented) return;
    if (e.key === 'Escape') { this.setState(s.editing ? { editing: null } : { selected: null }); return; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && !isTyping(document.activeElement)) {
      e.preventDefault();
      this.removeObj(s.selected.coll, s.selected.id);
    }
  };

  // — the letter's text —

  // A new word at the limit is refused before it lands; trimming afterwards
  // would move the caret. A paste is trimmed instead, to what there is room for.
  fitWords(next, prev, landed) {
    const cap = this.limit();
    const others = this.totalWords() - words(this.activeText());
    const n = words(next);
    if (others + n <= cap) return next;
    const more = n - words(prev);
    if (!landed && more <= 0) return next;
    if (!landed && more === 1) {
      // the word was turned away — say so where the count is, not in silence
      const now = performance.now();
      if (now - (this.refusedAt || 0) > 500) { this.refusedAt = now; M.shake(this.q('[data-m-counter]')); }
      return null;
    }
    return trimWords(next, Math.max(0, cap - others));
  }

  // Click-and-type: a click on blank paper pads the letter with real line
  // breaks and spaces up to that point, so writing starts where the writer
  // clicked and the letter stays one flowing text. One undo removes the padding.
  clickToType(e) {
    if (e.button !== 0 || e.detail > 1 || e.shiftKey || this.letter.composing) return;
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
    const lineH = p.lh * cq;
    const cols = p.cols || 1;
    const gap = (p.gap || 0) * cq;
    const colW = (box.width - gap * (cols - 1)) / cols;
    const perCol = Math.max(1, Math.floor(box.height / lineH + 0.01));
    const flow = (x, y) => {
      const col = clamp(Math.floor((x + gap / 2) / (colW + gap)), 0, cols - 1);
      const line = Math.max(0, Math.floor(y / lineH));
      return { idx: col * perCol + (cols > 1 ? Math.min(line, perCol - 1) : line), xIn: x - col * (colW + gap) };
    };

    // clicks in the margins map to the nearest line of the writing box
    const px = clamp(e.clientX, box.left + 1, box.right - 1);
    const py = clamp(e.clientY, box.top + 1, box.bottom - 1);
    const tX = px - box.left + ed.scrollLeft;
    const T = flow(tX, py - box.top + ed.scrollTop);
    const sp = spaceWidth(font.family, p.fs * fit.k * cq);
    const { text, marks } = this.letter.read();
    const on = this.letter.on();

    // where the writing up to `at` (and any padding after it) ends, measured on the mirror
    const spot = (at, pad = '') => {
      const cut = splice(text, marks, at, text.length, pad);
      const m = measureEnd(mirror, richHtml(cut.text, cut.marks, on));
      return Object.assign(flow(m.left - box.left, m.top - box.top + m.height / 2), { x: m.left - box.left });
    };
    // real line breaks down to the click, then spaces across, as one step to undo
    const padFrom = (at) => {
      let pad = '';
      let c = spot(at);
      for (let guard = T.idx - c.idx + 2; c.idx < T.idx && guard > 0; guard -= 1) { pad += '\n'; c = spot(at, pad); }
      if (c.idx === T.idx) {
        const ten = spot(at, pad + ' '.repeat(10));
        const w = ten.idx === c.idx && ten.xIn > c.xIn ? (ten.xIn - c.xIn) / 10 : sp;
        pad += ' '.repeat(Math.max(0, Math.round((T.xIn - c.xIn) / w)));
      }
      e.preventDefault();
      this.letter.place(at);
      if (pad) { this.letter.keep('pad'); this.letter.insert(pad, { start: at, end: at }); }
      this.nibAt(e);
    };

    const E = spot(text.length);
    if (T.idx > E.idx || (T.idx === E.idx && tX - E.x > 1.5 * sp)) { padFrom(text.length); return; }

    // right of a line that ends in a newline: space across that line
    const pos = caretFromPoint(px, py);
    if (!pos || !ed.contains(pos.node)) return;
    const at = textOffset(ed, pos);
    if (text[at] === '\n') {
      const C = spot(at);
      if (C.idx === T.idx && T.xIn - C.xIn >= 1.5 * sp) { padFrom(at); return; }
    }
    if (!ed.contains(e.target)) {
      e.preventDefault();
      this.letter.place(at);
    }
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
    this.setState({ selected: null });
    this.letter.replace(text);
    M.inkReveal(this.writeRef.current, { duration: 900 });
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

  // It pops off the paper first.
  removeObj(coll, id) {
    if (this.removing === id) return;
    const layer = this.q('[data-obj-id="' + id + '"] [data-m-layer]');
    const gone = () => {
      this.removing = null;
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

  // Off the library's shelf, or out of the writer's own pictures, and onto the paper.
  addSticker(it) {
    this.blurEditor();
    const redo = this.state.library && this.state.library.id;
    const src = it.blob ? addPicture(it.blob) : it.src;
    if (it.own) keepSticker(this.props.owner, { src, aspect: it.aspect, title: it.title, cut: it.cut });
    if (redo) forgetSticker(this.props.owner, (this.state.stickers.find((k) => k.id === redo) || {}).src); // the whole picture makes way for the cut one
    const more = it.lib ? { lib: true } : (it.cut ? { cut: true } : {});
    if (redo) {
      this.setState((s) => ({ library: null, stickers: s.stickers.map((k) => (k.id === redo ? Object.assign({}, k, { src, aspect: it.aspect }, more) : k)) }));
      return;
    }
    // about as much paper whatever its shape
    const w = it.kind ? 0 : Math.round(clamp((it.own || !it.lib ? 24 : 14) / Math.sqrt(it.aspect), 6, 34) * 10) / 10;
    const what = it.kind ? { kind: it.kind } : Object.assign({ kind: 'pic', src, aspect: it.aspect, w, title: it.title }, more);
    const wide = it.kind ? OBJECTS[it.kind].w : w;
    const { x, y } = this.roomFor(wide, it.kind ? wide : w * it.aspect);
    const rot = it.own ? 0 : Math.round((Math.random() - 0.5) * 24);
    this.justAdded = this.state.nextId;
    this.setState((s) => ({
      library: null,
      stickers: s.stickers.concat([Object.assign({ id: s.nextId, x, y, rot, scale: 1, z: s.zTop + 1, side: s.side }, what)]),
      selected: { coll: 'stickers', id: s.nextId }, nextId: s.nextId + 1, zTop: s.zTop + 1,
    }));
  }

  // A picture used whole can still have its background taken off later.
  recut(k) {
    loadPicture(k.src).then((url) => (url ? fetch(url).then((r) => r.blob()).then(openPicture) : null))
      .then((canvas) => { if (canvas) this.setState({ library: { id: k.id, canvas, title: k.title } }); })
      .catch(() => {});
  }

  addPolaroid(shape) {
    this.blurEditor();
    const rot = Math.round((Math.random() - 0.5) * 80) / 10;
    // scattered like a sticker, so a second frame does not land exactly on the first
    const x = 50 + (Math.random() - 0.5) * 12;
    const y = 46 + (Math.random() - 0.5) * 12;
    this.justAdded = this.state.nextId;
    this.setState((s) => ({
      polaroids: s.polaroids.concat([{ id: s.nextId, shape, x, y, rot, scale: 1, z: s.zTop + 1, caption: '', src: '', side: s.side }]),
      selected: { coll: 'polaroids', id: s.nextId }, nextId: s.nextId + 1, zTop: s.zTop + 1,
    }));
  }

  // Pictures the writer adds are kept on this device (store/media.js), so they
  // are still here after a refresh and can travel with the letter.
  setPhoto(id, file) {
    if (!file) return;
    this.justPhoto = id;
    this.patchObj('polaroids', id, { src: addPicture(file) });
  }

  setSignature(file) {
    if (!file) return;
    const src = addPicture(file);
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
    this.setState({ desk: hex, backdrop: null, backdropNote: '' });
  }

  // One of the forty-seven. It fades up once the picture has loaded — the same
  // fetch that tells us its average colour, so the ink turns with it.
  pickBackdrop(b) {
    this.bgSeq += 1;
    const seq = this.bgSeq;
    if (b.id === 'own') {
      loadPicture(b.src).then((u) => { if (u && seq === this.bgSeq) this.layBackdrop(b, u, seq); });
      return;
    }
    this.layBackdrop(b, R(b.img), seq);
  }

  layBackdrop(b, url, seq) {
    this.setState({ backdrop: { url, id: b.id, src: b.src, dark: false }, backdropNote: '' });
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
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (seq !== this.bgSeq) { URL.revokeObjectURL(url); return; } // something else was picked meanwhile
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (Math.max(w, h) < HD_MIN.long || Math.min(w, h) < HD_MIN.short) {
        URL.revokeObjectURL(url);
        this.setState({ backdropNote: `That picture is ${w} × ${h}. Use one at least ${HD_MIN.long} × ${HD_MIN.short}.` });
        return;
      }
      this.bgSeq += 1;
      let dark = false;
      try { dark = isDark(avgHex(img)); } catch (err) { /* unreadable: keep the dark ink */ }
      this.setState({ backdrop: { url, id: 'own', src: addPicture(file), dark }, backdropNote: '' });
      this.showBg(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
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
  // words' confirmation and refusal, the file-read error.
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
        color: o.on ? 'var(--lit, var(--color-accent))' : (o.quiet ? 'color-mix(in srgb, var(--color-text) 58%, transparent)' : 'color-mix(in srgb, var(--color-text) 88%, transparent)'),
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

  renderVals() {
    const s = this.state;
    const p = this.paper();
    const ink = (this.props && this.props.letterInk) || INK;
    const cap = this.limit();
    const tw = this.totalWords();
    const isS3 = s.screen === 3, isS4 = s.screen === 4, isS5 = s.screen === 5, isS6 = s.screen === 6, isS7 = s.screen === 7;
    const isDesk = s.screen >= 3 && s.screen <= 5;
    const onDesk = s.screen >= 3; // the letter's screens and the typewriter's: the same desk
    const env = this.envelope();
    // An envelope only exists for the media that get the envelope step. Without
    // this a diary — which skips that step — still arrived on screen 5 sealed
    // inside the default envelope, one nobody was ever given the chance to pick.
    const envOn = !!env && !!ENVELOPED[s.medium];
    const canFlip = !!(this.sheet().back || '').trim() || !!boxesOn(s.texts, s.sheetIdx, 'back').length;
    const opened = s.opened || !envOn;
    // The reader is shown the letter exactly as it was laid out, however small;
    // the writer's type never sets below 11px.
    const w = L.writing(p, s.fontId, ink, this.reading ? 0 : 11);
    const textBase = w.text;
    const reading = this.reading;
    const to = this.recipient();
    const MACH = this.machine();
    const twSheet = MACHINE_SHEETS[s.twSheet] || MACHINE_SHEETS[0];
    const stamp = L.stampOf(s);

    const centreHint = this.hintFor(s);

    // How wide the sheet may be before it is taller than the field it sits in.
    // 100cqh is the field's own height (it declares container-type: size), so
    // this stays a pure CSS rule and needs no measuring. The sheet does not get
    // the field to itself, though: the desk column adds its own padding, a 20px
    // gap and — on most screens — a line of text above or below. Reserving that
    // chrome is what keeps the sheet inside the field instead of 16px past it.
    // The letter and its envelope never share the desk: each has it to itself, and
    // the envelope is as big as the page that goes into it — the long side of the
    // one is the long side of the other. S4 and S5 always reserve the hint line,
    // so nothing changes size between them.
    const deskChrome = 40 + ((isS4 || isS5 || centreHint) ? 39 : 0);
    const fitWidth = 'calc((100cqh - ' + deskChrome + 'px) / ' + p.aspect + ')';
    const envFitWidth = 'calc((100cqh - ' + deskChrome + 'px) / ' + (env ? env.aspect : 1) + ')';
    const envWidth = 'min(100%, ' + (env ? Math.min(900, Math.round((p.maxW * Math.max(1, p.aspect)) / Math.max(1, env.aspect))) : 0) + 'px, ' + envFitWidth + ')';
    // the one on its way off the desk lies over the middle of it, out of the other's way
    const aside = (width, aspect) => ({ position: 'absolute', left: 'calc(50% - ' + width + ' / 2)', top: 'calc(50% - ' + width + ' * ' + aspect / 2 + ')' });

    const menus = [];
    const toggles = [];
    let primary = null;
    let counter = null;
    let stickers = null;
    const formatMenu = {
      id: 'format', label: 'Format', width: 230, style: this.word('Format').style,
      items: FORMATS.map((f) => ({ label: sentence(f), on: f === s.format, pick: () => this.applyFormat(f) })),
    };

    // one desk for the whole app, so one menu for it, wherever something lies on it
    const deskMenu = {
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
      menus.push(formatMenu);
      menus.push({
        id: 'photo', label: 'Photo', width: 200, style: this.word('Photo').style,
        items: Object.keys(POLAROID_SHAPES).map((shape) => ({
          key: shape, label: POLAROID_SHAPES[shape].label, w: POLAROID_SHAPES[shape].w, aspect: POLAROID_SHAPES[shape].aspect,
          add: () => this.addPolaroid(shape),
        })),
      });
      menus.push(deskMenu);

      stickers = this.word('Stickers', () => { this.blurEditor(); this.setState({ library: {} }); }, { key: 'stickers' });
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
      toggles.push(this.word('Start a new letter', () => this.newLetter(), { key: 'new', quiet: true, title: 'The letter on your desk goes to Drafts' }));
    }
    if (s.screen === 1 && this.props.onDrafts) {
      const n = this.props.draftCount || 0;
      if (n) toggles.push(this.word(n === 1 ? '1 draft' : n + ' drafts', () => { this.flushDraft(); this.props.onDrafts(); }, { key: 'drafts', quiet: true, title: 'Letters you have put aside' }));
    }
    const finishWord = to ? 'Send to ' + to.name.split(' ')[0] : 'Finish';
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
      toggles.push(this.word('See it as your reader will', () => this.go(5, { opened: false, flipped: false }), { key: 'preview', quiet: true }));
      primary = this.primary(to ? finishWord : 'Send it', () => this.finish());
    }
    if (isS5 && opened) toggles.push(this.word('Turn it over', () => this.flipForReader(), { key: 'over', quiet: true }));
    if (isS5 && reading) {
      (this.props.actions || []).forEach((a) => toggles.push(this.word(a.label, a.go, { key: a.key, quiet: !a.on, on: a.on, pressed: a.pressed, title: a.title })));
      if (envOn && s.opened) toggles.push(this.word('Seal it again', () => this.reseal(), { key: 'reseal', quiet: true }));
      if (this.props.primary) primary = this.primary(this.props.primary.label, this.props.primary.go);
    } else if (isS5) {
      if (s.full && !s.sent) toggles.push(this.word('Writing runs off this sheet — add another', () => this.addPage(), { key: 'full', title: 'Back to the writing, on a fresh sheet' }));
      if (envOn && s.opened) toggles.push(this.word('Seal it again', () => this.reseal(), { key: 'reseal', quiet: true }));
      if (s.sent) {
        toggles.push(this.word('Write another letter', () => this.props.onAnother(), { key: 'another', quiet: true }));
        primary = this.primary('See it in your letters', () => this.props.onSent(s.sent));
      } else {
        toggles.push(this.word('Keep writing', () => this.leaveTo(3), { key: 'keep', quiet: true }));
        primary = this.primary(finishWord, () => this.finish());
      }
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
      menus.push(deskMenu);
      toggles.push(this.word(s.fileError ? 'That file could not be read' : 'Open a text file', () => { if (this.fileRef.current) this.fileRef.current.click(); }, { key: 'file', quiet: true, on: s.fileError, title: 'Wind a plain-text file into the machine' }));
      toggles.push(this.word('Spell check', () => this.setState((v) => ({ spell: !v.spell })), { key: 'spell', quiet: true, on: s.spell, pressed: s.spell }));
      toggles.push(this.word('Send as a letter', () => this.sendAsLetter(), { key: 'send-letter', quiet: true, title: 'Puts the typed page onto a sheet of paper' }));
      counter = words(s.twText) + ' words';
      primary = this.primary('Done', () => this.twDone());
    }
    if (isS7) {
      menus.push(deskMenu);
      toggles.push(this.word('Download as text', () => this.download(), { key: 'download', quiet: true }));
      toggles.push(this.word(copyWord('text', 'Copy the text', 'Copied'), () => this.copy(s.twText, 'text'), { key: 'copy-text', quiet: s.copyFail !== 'text', on: s.copyFail === 'text' }));
      counter = words(s.twText) + ' words';
      primary = this.primary('Send as a letter', () => this.sendAsLetter());
    }

    const isSel = (coll, id) => !!s.selected && s.selected.coll === coll && s.selected.id === id;
    const placed = (coll, o, base, depth) => ({
      id: o.id,
      sheetRef: this.surfRef, x: o.x, y: o.y, rot: o.rot || 0, scale: o.scale || 1, limits: SCALE_LIMITS,
      editable: isS3, selected: isSel(coll, o.id),
      style: L.placed(o, base, depth, isSel(coll, o.id)),
      onSelect: () => this.select(coll, o.id),
      onChange: (patch) => this.patchObj(coll, o.id, patch),
      onRemove: () => this.removeObj(coll, o.id),
    });

    // a desk nobody has chosen is the painting that is up today
    const painted = !onDesk || (s.desk === DESKS[0] && !s.backdrop);
    const deskDark = painted || isDark(s.desk);
    const lv = this.props && this.props.motion ? (LEVELS[this.props.motion] ?? 1) : 1;
    // Two picture layers: the incoming one fades up over the outgoing one, and
    // both drift a little against the pointer, as a desk seen past a lamp does.
    const bgLayer = (i) => ({
      position: 'absolute', inset: '-3%', backgroundImage: s.bg[i] ? 'url("' + s.bg[i] + '")' : 'none', backgroundSize: 'cover', backgroundPosition: 'center',
      opacity: onDesk && s.backdrop && s.bgTop === i && s.bg[i] ? 1 : 0,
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
      // or the typewriter sits on, so it is the same one on all of those screens,
      // and never follows you back to the chooser.
      rootStyle: Object.assign({
        height: '100dvh', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: 'auto minmax(0, 1fr) auto', overflow: 'hidden',
        // the chrome's ink turns with the desk rather than ahead of it (--color-text is registered in app.css)
        backgroundColor: painted ? SCENE.ground : s.desk, transition: 'background-color 700ms ease, --color-text 700ms ease',
        color: 'var(--color-text)', fontFamily: 'var(--font-body)',
        '--desk': painted ? SCENE.ground : s.desk,
      }, deskDark ? { '--color-text': LIGHT_INK, '--lit': '#f2c164', '--full': '#ff9fb0' } : {}),
      painted,
      sceneStyle: Object.assign(sceneStyle(), { opacity: painted ? 1 : 0 }),
      // kept mounted while a layer still holds a picture, so a cleared backdrop fades out
      hasBackdrop: onDesk && !!(s.bg[0] || s.bg[1]),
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
        overflow: onDesk ? 'auto' : 'hidden',
        containerType: 'size', display: 'flex',
        // Centre the screen's contents rather than pinning them to the top.
        // The desk keeps flex-start because its own column already centres
        // itself against min-height:100% — centring a scrollable flex container
        // as well would push its top edge out of reach when content overflows.
        alignItems: onDesk ? 'flex-start' : 'center',
        justifyContent: 'center',
        transition: '--color-text 700ms ease',
      }, onDesk && s.backdrop ? { '--color-text': s.backdrop.dark ? LIGHT_INK : INK, color: 'var(--color-text)' } : {}),
      // a press on the desk puts everything down: the next change of look is for the whole page
      fieldPointerDown: isS3 ? (e) => {
        if (s.selected && !e.target.closest('[data-obj]')) this.setState({ selected: null });
        if (!e.target.closest('[data-m-sheet]')) { this.blurEditor(); this.letter.leave(); }
      } : undefined,

      home: () => this.exit(),
      wordmarkWave: () => M.wave(this.qa('[data-m-letter]')),
      back: () => {
        if (reading) { this.props.onBack(); return; }
        const t = this.backTarget();
        if (t) this.leaveTo(t); else this.exit();
      },
      homeTitle: 'home',
      backTitle: reading ? this.props.backTitle : (s.sent ? null : s.screen === 1 ? 'home' : { 1: 'the start', 2: 'choosing what to write on', 3: 'writing', 4: 'the envelope', 6: 'the typewriter' }[this.backTarget()] || null),
      stepsRef: this.stepsRef,
      steps: this.steps(),
      topRight: isS3 ? (s.side === 'front' ? 'Front' : 'Back') : (isS5 ? (reading ? this.props.status : (s.sent ? 'Sent to ' + s.sent.name : 'As your reader sees it')) : null),
      forName: !reading && !s.sent && to && s.screen > 1 ? to.name : null,
      // Paging through a stack belongs with the status it reports on, not in the
      // row of actions — so the toolbar stays a list of things you can do.
      // The pager belongs to every screen that shows a sheet, not just the
      // writing one: without it a letter of three sheets reached the reader as
      // whichever single sheet was selected when Done was pressed.
      sheetNav: (isS3 || (isS4 && !envOn) || (isS5 && opened)) && s.sheets.length > 1 ? {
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

      showLetter: isS3 || (isS4 && (!envOn || s.tucking)) || (isS5 && opened),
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
        // a reader's sheet may outgrow a short window, and scroll, before its type gets too small to read
        width: 'min(100%, ' + p.maxW + 'px, ' + (reading ? 'max(' + fitWidth + ', ' + Math.round(1200 / p.fs) + 'px)' : fitWidth) + ')',
        aspectRatio: '1 / ' + p.aspect,
        containerType: 'inline-size',
        filter: p.cut
          ? 'drop-shadow(0 24px 30px color-mix(in srgb, #201e1d 18%, transparent)) drop-shadow(0 3px 5px color-mix(in srgb, #201e1d 13%, transparent))'
          : 'drop-shadow(0 22px 30px color-mix(in srgb, #201e1d 15%, transparent)) drop-shadow(0 2px 4px color-mix(in srgb, #201e1d 12%, transparent))',
        cursor: isS5 && opened ? 'pointer' : 'default',
        ...(isS4 && envOn ? aside('min(100%, ' + p.maxW + 'px, ' + fitWidth + ')', p.aspect) : null),
      },
      paper: p,
      paperSrc: R(p.img),
      paperImgStyle: L.paperImg(p),
      drawnRules: p.rule === 'drawn',
      rulesStyle: L.rules(p, w.rulesBg),
      marginRuleStyle: L.marginRule(p),
      isPostcard: !!p.card,
      cardDividerStyle: L.cardDivider(ink),
      cardAddressStyle: L.cardAddress(p),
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
      addressStyle: Object.assign(L.cardAddressLine(w, ink), { pointerEvents: isS3 ? 'auto' : 'none' }),

      writeRef: this.writeRef,
      mirrorRef: this.mirrorRef,
      writeStyle: Object.assign({}, textBase, { cursor: 'text' }),
      readStyle: Object.assign({}, textBase, { pointerEvents: 'none' }),
      mirrorStyle: Object.assign({}, textBase, { zIndex: 0, visibility: 'hidden', pointerEvents: 'none' }),
      // the turn swaps sides while the sheet is edge-on, so nothing needs blanking
      shownText: this.activeText(),
      shownMarks: marksOf(this.sheet(), s.side),
      shownOn: w.on,
      spell: s.spell,
      surfRef: this.surfRef,
      surfaceMouseDown: isS3 ? (e) => this.clickToType(e) : undefined,
      surfaceClick: () => { if (isS5 && opened) this.flipForReader(); },
      // the reader's sheet turns over from the keyboard as well as the mouse
      sheetButton: isS5 && opened ? {
        role: 'button', tabIndex: 0, 'aria-label': 'Turn the sheet over', onKeyDown: pressKeys(() => this.flipForReader()),
      } : null,

      stickers: onSide(s.stickers, s.side).filter((k) => k.kind === 'pic' || OBJECTS[k.kind]).map((k) => {
        const o = L.stickerOf(k);
        return {
          id: k.id, src: o.pic ? pic(o.pic) : R(o.src), title: o.title, t: placed('stickers', k, o.w, 0.6),
          imgStyle: Object.assign(L.stickerImg(k.mode || s.stickerMode), k.kind === 'pic' ? { aspectRatio: '1 / ' + k.aspect } : null),
          recut: isS3 && k.kind === 'pic' && !k.lib && !k.cut && isSel('stickers', k.id) ? () => this.recut(k) : null,
        };
      }),

      boxes: boxesOn(s.texts, s.sheetIdx, s.side).map((b) => {
        const look = L.textBox(b);
        return {
          id: b.id, text: b.text, marks: b.marks, on: look.on, style: look.text, editing: isS3 && s.editing === b.id, ref: this.boxRef, spell: s.spell,
          t: Object.assign(placed('texts', b, b.w, 0.4), { onTap: () => this.setState({ editing: b.id }), widen: { w: b.w, limits: BOX_WIDTH } }),
        };
      }),

      polaroids: onSide(s.polaroids, s.side).map((o) => {
        const shape = POLAROID_SHAPES[o.shape] || POLAROID_SHAPES.square;
        const look = L.polaroid(shape, o.scale || 1);
        return {
          id: o.id, src: pic(o.src), caption: o.caption, editable: isS3,
          canReplace: isS3 && !!o.src && isSel('polaroids', o.id),
          t: placed('polaroids', o, shape.w, 1),
          onFile: (file) => this.setPhoto(o.id, file),
          setCaption: (e) => { const val = e.target.value; this.patchObj('polaroids', o.id, { caption: val }); },
          frameStyle: look.frame,
          photoStyle: look.photo,
          captionStyle: Object.assign(look.caption, { cursor: isS3 ? 'text' : 'default' }),
        };
      }),
      underButtonStyle: {
        position: 'absolute', left: '50%', top: 'calc(100% + 14px)', transform: 'translateX(-50%)', whiteSpace: 'nowrap',
        padding: '4px 10px', borderRadius: '999px', background: INK, color: '#fbfaf8', cursor: 'pointer',
        fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: '11px', lineHeight: 1.3,
        boxShadow: '0 1px 3px color-mix(in srgb, #201e1d 28%, transparent)',
      },

      signature: s.signature.on,
      signatureSrc: pic(s.signature.src),
      setSignature: (file) => this.setSignature(file),
      sigStyle: Object.assign(L.signature(p, !!s.signature.src), { pointerEvents: isS3 ? 'auto' : 'none' }),

      // — envelope —
      // Ten of them, nine photographed and one plain, each with its own aspect
      // and its own places for the address, the stamp and the wax — or none at
      // all, in which case `env` is null and none of this is rendered.
      showEnvelope: envOn && (isS4 || (isS5 && (!opened || s.ghost))),
      envWrapStyle: envOn ? {
        position: 'relative', zIndex: 2, flex: 'none',
        width: envWidth,
        minWidth: 'min(240px, ' + envFitWidth + ')',
        // behind it, the letter already has the middle of the desk
        ...(isS5 && s.ghost ? aside(envWidth, env.aspect) : null),
      } : null,
      envStyle: envOn ? Object.assign(L.envelopeBody(env, s.envColour), { cursor: isS5 && !s.opened ? 'pointer' : 'default' }) : null,
      envImgSrc: envOn && !env.plain ? R(env.img) : null,
      envFlapStyle: envOn ? L.envelopeFlap(env) : null,
      envAddrStyle: envOn ? L.envelopeAddress(env, w.font.family).block : null,
      envAddrLabelStyle: envOn ? L.envelopeAddress(env, w.font.family).label : null,
      envAddressLines: [0, 1, 2].map((i) => ({
        key: i, label: 'Envelope address line ' + (i + 1), value: s.envAddress[i],
        placeholder: isS4 && i === 0 ? 'Name' : '',
        onChange: (e) => {
          const val = e.target.value;
          this.setState((v) => { const a = v.envAddress.slice(); a[i] = val; return { envAddress: a }; });
        },
      })),
      envAddressStyle: envOn ? Object.assign(L.envelopeAddress(env, w.font.family).line, { pointerEvents: isS4 ? 'auto' : 'none', transition: 'border-color 200ms ease' }) : null,

      envelopeClick: () => this.envelopeClick(),
      // …and the sealed envelope opens from the keyboard
      envButton: isS5 && envOn && !s.opened ? {
        role: 'button', tabIndex: 0, 'aria-label': 'Open the envelope', onKeyDown: pressKeys(() => this.envelopeClick()),
      } : null,
      // The cancellation: on the reader's envelope, and on the writer's only while
      // it is being struck on the way out.
      postmark: envOn && s.stampIdx >= 0 && stamp.franked && (isS5 || (isS4 && s.franking)) ? {
        country: s.country, date: postDate(new Date(this.props.postedAt || Date.now())), seed: s.postmark.seed,
        style: L.envelopePostmark(env, s.postmark.rot),
      } : null,
      envStamp: envOn && s.stampIdx >= 0 ? { img: R(stamp.src) } : null,
      envStampStyle: envOn ? L.envelopeStamp(env) : null,
      envSealSrc: R((OBJECTS[s.seal] || OBJECTS.sealSun).src),
      // once cracked, its two halves have fallen away
      envSealStyle: envOn && s.seal !== 'none' ? Object.assign(L.envelopeSeal(env), { opacity: isS5 && s.sealBroken ? 0 : 1 }) : null,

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
        style: { display: 'block', boxSizing: 'border-box', width: '40px', height: '40px', padding: '2px', objectFit: 'contain', borderRadius: '4px', filter: /^stamp/.test(st.obj) || !deskDark ? 'drop-shadow(0 1px 2px rgba(0,0,0,.4))' : 'grayscale(1) invert(1) brightness(1.5)', cursor: 'pointer', opacity: s.stampIdx === i ? 1 : 0.62, outline: s.stampIdx === i ? '2px solid var(--color-accent)' : 'none', outlineOffset: '2px', transition: 'transform 240ms cubic-bezier(.34,1.45,.62,1), opacity 200ms ease' },
      })),

      centreHint,
      // Over a photographed desk no amount of shadow makes italic 13px reliably
      // readable, so the hint takes a quiet plate of its own instead.
      hintStyle: Object.assign({
        fontSize: '13px', fontStyle: 'italic', textAlign: 'center',
        color: s.backdrop || painted ? 'var(--color-text)' : rule('var(--color-text)', 55),
      }, s.backdrop || painted ? {
        padding: '5px 14px', borderRadius: '999px',
        background: painted ? 'rgba(6,20,25,.72)' : s.backdrop.dark ? 'rgba(22,20,19,0.46)' : 'rgba(251,250,248,0.74)',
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
      tools: isS3 ? this.tools() : null,
      menus,
      stickerWord: stickers,
      toggles,
      primary,
      counter,
      counterStyle: {
        display: 'inline-block', fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: '12px', letterSpacing: '0.02em',
        fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', transition: 'color 300ms ease',
        color: isS3 && tw >= cap ? 'var(--full, var(--color-accent-2))' : 'color-mix(in srgb, var(--color-text) ' + (deskDark ? 72 : 60) + '%, transparent)',
      },
    };
  }

  render() {
    const v = this.renderVals();
    return (
      <div ref={this.rootRef} className={'desk-root' + (v.painted ? ' desk-painted' : '')} style={v.rootStyle} onClickCapture={this.onRootClick}>
        <div aria-hidden="true" className="desk-scene scene" style={v.sceneStyle} />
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
        {this.state.library && v.isS3 && (
          <StickerDialog
            owner={this.props.owner || 'guest'} mode={this.state.stickerMode} setMode={(m) => this.setState({ stickerMode: m })}
            redo={this.state.library.id ? this.state.library : null}
            onAdd={(it) => this.addSticker(it)} onClose={() => this.setState({ library: null })}
          />
        )}

        <input
          ref={this.fileRef} type="file" accept=".txt,.md,text/plain" aria-label="Open a text file"
          onChange={(e) => this.readFileIn(e)}
          style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
        />
      </div>
    );
  }
}
