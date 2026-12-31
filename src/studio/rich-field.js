// Tidings — one piece of writing being edited: the letter itself, or a text box.
//
// The words and their marks (letter/rich.js) are the truth and the page is drawn
// from them. While the writing is plain the browser edits it by itself, exactly
// as before. Once any of it has a look of its own, each keystroke is made on the
// words and drawn again, so a browser's own idea of how to split a styled line
// never gets into a letter. Undo is kept here for both, since redrawing would
// make a muddle of the browser's.

import { readRich, richHtml, restyle, splice, lookOf, lookAt } from '../letter/rich.js';

// Where a place in the page is, in characters. (A Range's own toString leaves nothing out.)
function offsetOf(root, node, offset) {
  const r = document.createRange();
  r.selectNodeContents(root);
  try { r.setEnd(node, offset); } catch (err) { return 0; }
  return r.toString().length;
}

// The page position of a character. At a line's start that is the beginning of
// that line's own text, not the end of the line before it.
function placeOf(root, at) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let left = at;
  let prev = null;
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (left < n.data.length) return [n, left];
    left -= n.data.length;
    if (left === 0 && !n.data.endsWith('\n')) return [n, n.data.length];
    prev = n;
  }
  const br = root.querySelector('br:last-child');
  if (br && br.parentNode) return [br.parentNode, Array.from(br.parentNode.childNodes).indexOf(br)];
  return prev ? [prev, prev.data.length] : [root, 0];
}

const cuts = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
// one whole letter back or forward, never half an emoji
function stepBack(t, at) {
  const s = t.slice(Math.max(0, at - 24), at);
  if (!cuts) return at - (/[\udc00-\udfff]$/.test(s) ? 2 : 1);
  let last = 1;
  for (const g of cuts.segment(s)) last = g.segment.length;
  return at - last;
}
function stepOn(t, at) {
  const s = t.slice(at, at + 24);
  if (!cuts) return at + (/^[\ud800-\udbff]/.test(s) ? 2 : 1);
  for (const g of cuts.segment(s)) return at + g.segment.length;
  return at;
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export default class RichField {
  /**
   * save({ text, marks }) keeps it · on() → what it is set on (richHtml) ·
   * fit(next, prev, landed) → the text cut to what is allowed, or null to refuse
   * it, which nobody can once it has `landed` · changed() is told when the
   * selection or the look at the caret moves.
   */
  constructor(o) {
    Object.assign(this, o);
    this.v = { text: '', marks: [] };
    this.el = null;
    this.sel = null;       // the last selection in it, kept while a menu is used
    this.pending = null;   // a look picked with nothing selected: the next letters take it
    this.composing = false;
    this.clear();
  }

  read() { return this.v; }
  write(v) { this.v = { text: v.text, marks: v.marks }; this.save(this.v); }

  clear() { this.undone = []; this.done = []; this.stamp = 0; this.kind = ''; }

  attach(el) {
    if (el === this.el) return;
    this.detach();
    this.el = el;
    if (!el) return;
    this.offs = [
      ['beforeinput', this.onBefore], ['input', this.onInput], ['keydown', this.onKey], ['blur', this.onBlur],
      ['compositionstart', () => { this.keep('type'); this.composing = true; }],
      ['compositionend', () => { this.composing = false; this.take(); }],
    ].map(([n, f]) => { el.addEventListener(n, f); return () => el.removeEventListener(n, f); });
    document.addEventListener('selectionchange', this.onSelect);
    this.offs.push(() => document.removeEventListener('selectionchange', this.onSelect));
  }

  detach() {
    if (this.offs) this.offs.forEach((f) => f());
    this.offs = null;
    this.el = null;
    this.composing = false;
    this.sel = null;
    this.pending = null;
    this.clear();
  }

  focused() { return !!this.el && document.activeElement === this.el; }

  /** Other words: nothing of the last ones is left, their undo included. */
  load(v) { this.v = v; this.sel = null; this.pending = null; this.composing = false; this.clear(); this.paint(); }

  // — the page —

  html(v = this.read(), editing = true) { return richHtml(v.text, v.marks, this.on(), editing); }

  // Redraw only when the page differs from what the words and marks say.
  paint(sel) {
    const el = this.el;
    if (!el) return;
    const v = this.read();
    const want = document.createElement('div');
    if (v.marks.length) want.innerHTML = this.html(v); else want.textContent = v.text;
    const is = el.cloneNode(true);
    is.normalize();
    const equal = is.childNodes.length === want.childNodes.length && Array.from(is.childNodes).every((n, i) => n.isEqualNode(want.childNodes[i]));
    const at = sel || (this.focused() ? this.offsets() : null);
    if (!equal) el.replaceChildren(...Array.from(want.childNodes));
    if (at && (!equal || sel) && (this.focused() || sel)) this.place(at.start, at.end);
  }

  offsets() {
    const s = window.getSelection();
    if (!this.el || !s.rangeCount) return null;
    const r = s.getRangeAt(0);
    if (!this.el.contains(r.startContainer) || !this.el.contains(r.endContainer)) return null;
    return { start: offsetOf(this.el, r.startContainer, r.startOffset), end: offsetOf(this.el, r.endContainer, r.endOffset) };
  }

  place(start, end = start) {
    const el = this.el;
    if (!el) return;
    el.focus({ preventScroll: true });
    const r = document.createRange();
    r.setStart(...placeOf(el, start));
    if (end > start) r.setEnd(...placeOf(el, end)); else r.collapse(true);
    const s = window.getSelection();
    s.removeAllRanges();
    s.addRange(r);
    this.sel = { start, end };
  }

  onSelect = () => {
    if (!this.focused() || this.composing) return;
    const at = this.offsets();
    if (!at || (this.sel && at.start === this.sel.start && at.end === this.sel.end)) return;
    this.sel = at;
    if (!this.typing) this.pending = null;
    this.changed();
  };

  /** Out of it: the next change of look is for all of it again. */
  leave() { if (this.sel) { this.sel = null; this.pending = null; this.changed(); } }

  // The keyboard has gone to something else that is written in. A menu's own
  // fields do not count: what is picked there is for the words selected here.
  onBlur = (e) => {
    const to = e.relatedTarget;
    if (to && to.matches('input, textarea, [contenteditable]') && !to.closest('[data-m-panel]')) this.leave();
  };

  // — changes —

  keep(kind) {
    const now = performance.now();
    if (!/^(type|look)/.test(kind) || this.kind !== kind || now - this.stamp > 700) {
      const v = this.read();
      const top = this.done[this.done.length - 1];
      if (!top || top.text !== v.text || !same(top.marks, v.marks)) this.done.push(Object.assign({}, v, { sel: this.offsets() || this.sel }));
      if (this.done.length > 200) this.done.shift();
    }
    this.undone = [];
    this.stamp = now;
    this.kind = kind;
  }

  put(v, sel) {
    this.write(v);
    this.paint(sel);
    this.changed();
  }

  undo(back) {
    const from = back ? this.done : this.undone;
    const to = back ? this.undone : this.done;
    const now = this.read();
    let v = from.pop();
    // a step that changed nothing is not a step
    while (v && v.text === now.text && same(v.marks, now.marks)) v = from.pop();
    if (!v) return;
    to.push(Object.assign({}, now, { sel: this.offsets() || this.sel }));
    this.kind = '';
    this.pending = null;
    const end = v.text.length;
    const at = v.sel ? { start: Math.min(end, v.sel.start), end: Math.min(end, v.sel.end) } : { start: end, end };
    this.put({ text: v.text, marks: v.marks }, at);
  }

  onKey = (e) => {
    const mod = e.metaKey || e.ctrlKey;
    if (!mod || e.altKey || this.composing) return;
    const k = e.key.toLowerCase();
    if (k === 'z' || (k === 'y' && !e.metaKey)) { e.preventDefault(); this.undo(k === 'z' && !e.shiftKey); return; }
    const flag = { b: 'b', i: 'i', u: 'u' }[k];
    if (flag && !e.shiftKey) { e.preventDefault(); this.toggle(flag); }
  };

  /** Put words where the selection is (or at a place), as typing does. */
  insert(words, at, as) {
    const v = this.read();
    const s = at || this.offsets() || this.sel || { start: v.text.length, end: v.text.length };
    const next = splice(v.text, v.marks, s.start, s.end, words, as || this.pending || undefined);
    const ok = this.fit(next.text, v.text);
    if (ok === null) return false;
    if (ok !== next.text) { next.marks = splice(ok, next.marks, 0, 0, '').marks.filter((m) => m[0] < ok.length).map(([a, b, l]) => [a, Math.min(b, ok.length), l]); next.text = ok; }
    this.typing = true;
    const end = Math.min(next.text.length, s.start + words.length);
    this.put(next, { start: end, end });
    this.pending = null;
    setTimeout(() => { this.typing = false; }, 0);
    return true;
  }

  onBefore = (e) => {
    if (this.composing || e.isComposing) return;
    if (e.inputType === 'historyUndo' || e.inputType === 'historyRedo') { e.preventDefault(); this.undo(e.inputType === 'historyUndo'); return; }
    if (/^format/.test(e.inputType)) { e.preventDefault(); return; }
    this.keep(/^(insertText|deleteContentBackward)$/.test(e.inputType) ? 'type' : e.inputType);
    const v = this.read();
    if (!v.marks.length && !this.pending) {
      // plain writing: the browser's own. Only a word too many is turned away first.
      if (/^insert(Text|ReplacementText)$/.test(e.inputType) && e.data) {
        const s = this.offsets();
        if (s && this.fit(v.text.slice(0, s.start) + e.data + v.text.slice(s.end), v.text) === null) e.preventDefault();
      }
      return;
    }
    if (!e.cancelable) return;
    const s = this.offsets();
    if (!s) return;
    const range = () => {
      const r = e.getTargetRanges && e.getTargetRanges()[0];
      if (!r) return s;
      const a = offsetOf(this.el, r.startContainer, r.startOffset);
      const b = offsetOf(this.el, r.endContainer, r.endOffset);
      return { start: Math.min(a, b), end: Math.max(a, b) };
    };
    const t = e.inputType;
    if (t.startsWith('delete')) {
      e.preventDefault();
      let at = s;
      if (s.start === s.end) {
        const back = !/Forward/.test(t);
        const one = back ? { start: s.start ? stepBack(v.text, s.start) : 0, end: s.start } : { start: s.start, end: s.start < v.text.length ? stepOn(v.text, s.start) : s.start };
        at = /^deleteContent/.test(t) ? one : range();
        if (at.start === at.end) at = one;
      }
      if (at.start === at.end) return;
      // the last letter gone, what is written next still looks like it
      const was = lookAt(v.text, v.marks, at.end);
      const all = at.start === 0 && at.end === v.text.length;
      this.insert('', at, undefined);
      if (all) this.pending = was;
      return;
    }
    const words = t === 'insertLineBreak' || t === 'insertParagraph' ? '\n'
      : (e.data !== null && e.data !== undefined ? e.data : (e.dataTransfer ? e.dataTransfer.getData('text/plain') : null));
    if (words === null) return;
    e.preventDefault();
    this.insert(words.replace(/\r\n?/g, '\n'), t === 'insertReplacementText' || t === 'insertFromDrop' ? range() : s);
  };

  onInput = (e) => { if (!this.composing && !e.isComposing) this.take(); };

  /** What the browser has written, taken back into words and marks. */
  take() {
    if (!this.el) return;
    const now = readRich(this.el);
    const was = this.read();
    const at = this.offsets();
    if (this.pending && now.text.length > was.text.length && at) {
      const n = now.text.length - was.text.length;
      now.marks = restyle(now.text, now.marks, Math.max(0, at.end - n), at.end, this.pending);
      this.pending = null;
    }
    const ok = this.fit(now.text, was.text, true);
    if (ok !== null && ok !== now.text) {
      now.text = ok;
      now.marks = now.marks.filter((m) => m[0] < ok.length).map(([a, b, l]) => [a, Math.min(b, ok.length), l]);
      this.put(now, { start: ok.length, end: ok.length });
      return;
    }
    this.write(now);
    this.paint();
    this.changed();
  }

  /** Everything replaced at once, as one step that can be undone. */
  replace(text, marks = []) {
    this.keep('replace');
    this.put({ text, marks }, { start: text.length, end: text.length });
  }

  // — looks —

  /** What a change of look would act on: 'words' selected, what is 'next' typed, or 'all' of it. */
  scope() {
    if (!this.sel) return 'all';
    // a few words in a box are one thing: with none picked out, a look is for all of them
    if (this.whole && this.sel.end === this.sel.start && this.read().text) return 'all';
    return this.reach().end > this.reach().start ? 'words' : 'next';
  }

  // The selection — or, with the caret inside a word, that word.
  reach() {
    const { start, end } = this.sel;
    const t = this.read().text;
    if (end > start || this.pending || !/\S/.test(t[start - 1] || '') || !/\S/.test(t[start] || '')) return this.sel;
    return { start: start - /\S*$/.exec(t.slice(0, start))[0].length, end: start + /^\S*/.exec(t.slice(start))[0].length };
  }

  look() {
    const v = this.read();
    const kind = this.scope();
    if (kind === 'all') return v.text ? lookOf(v.text, v.marks, 0, v.text.length) : (this.pending || {});
    return Object.assign({}, lookOf(v.text, v.marks, this.reach().start, this.reach().end), kind === 'next' ? this.pending : null);
  }

  style(patch) {
    const v = this.read();
    const kind = v.text ? this.scope() : 'next';
    const sel = this.sel || { start: 0, end: 0 };
    if (kind !== 'next') {
      const [a, b] = kind === 'all' ? [0, v.text.length] : [this.reach().start, this.reach().end];
      this.keep('look ' + Object.keys(patch));
      this.put({ text: v.text, marks: restyle(v.text, v.marks, a, b, patch) }, this.sel ? sel : undefined);
      return;
    }
    // with only a caret: a line's own settings act on the line, the rest wait for the next letter
    const lines = {};
    const next = {};
    Object.keys(patch).forEach((k) => { (k === 'al' || k === 'lh' ? lines : next)[k] = patch[k]; });
    if (Object.keys(lines).length && v.text) {
      this.keep('look ' + Object.keys(patch));
      this.put({ text: v.text, marks: restyle(v.text, v.marks, sel.start, sel.start, lines) }, sel);
    } else Object.assign(next, lines);
    if (Object.keys(next).length) {
      const s = Object.assign({}, lookAt(v.text, v.marks, sel.start), this.pending, next);
      Object.keys(s).forEach((k) => { if (s[k] === null) delete s[k]; });
      this.pending = s;
      this.typing = true;
      this.place(sel.start);
      setTimeout(() => { this.typing = false; }, 0);
    }
    this.changed();
  }

  /** Everything selected. With nothing written there is only somewhere to begin. */
  selectAll() { this.place(0, this.read().text.length); this.pending = null; this.changed(); }

  toggle(k) { this.style({ [k]: this.look()[k] ? null : 1 }); }
}
