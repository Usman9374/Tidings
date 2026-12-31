// The letter editor's DOM work: where a click lands and where text ends.

export function caretFromPoint(x, y) {
  if (document.caretPositionFromPoint) {
    const p = document.caretPositionFromPoint(x, y);
    return p && p.offsetNode ? { node: p.offsetNode, offset: p.offset } : null;
  }
  if (document.caretRangeFromPoint) {
    const r = document.caretRangeFromPoint(x, y);
    return r ? { node: r.startContainer, offset: r.startOffset } : null;
  }
  return null;
}

// A caret position as a character offset into the root's text.
export function textOffset(root, pos) {
  const r = document.createRange();
  r.selectNodeContents(root);
  r.setEnd(pos.node, pos.offset);
  return r.toString().length;
}

// Where a run of text ends, measured on a hidden copy of the editor with a
// zero-width marker after the last character. (A caret after a trailing
// newline measures as zeros, and the editor itself may be scrolled.)
export function measureEnd(mirror, html) {
  mirror.innerHTML = html;
  const mark = document.createElement('span');
  mark.textContent = '\u200b';
  const lines = mirror.lastElementChild;
  // a line with a side of its own is a block: the marker belongs inside it
  (lines && lines.dataset.p && !lines.nextSibling ? lines : mirror).appendChild(mark);
  const q = mark.getBoundingClientRect();
  return { left: q.left, top: q.top, height: q.height };
}

let ctx = null;
export function spaceWidth(family, px) {
  ctx = ctx || document.createElement('canvas').getContext('2d');
  ctx.font = `${px}px ${family}`;
  return ctx.measureText(' ').width || px * 0.3;
}

export const isTyping = (el) => !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
