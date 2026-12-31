import { useRef } from 'react';
import * as M from '../motion';
import * as F from '../flourish';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ACCENT = 'var(--color-accent)';
const LIFT = '0 1px 3px color-mix(in srgb, #201e1d 28%, transparent)';

const frameStyle = { position: 'absolute', inset: '-6px', border: '1px solid ' + ACCENT, borderRadius: '2px', pointerEvents: 'none' };
const stemStyle = { position: 'absolute', left: '50%', top: '-26px', width: '1px', height: '20px', marginLeft: '-0.5px', background: ACCENT, pointerEvents: 'none' };
const knobStyle = {
  position: 'absolute', left: '50%', top: '-34px', width: '14px', height: '14px', marginLeft: '-7px',
  borderRadius: '50%', background: '#fff', boxShadow: '0 0 0 1.5px ' + ACCENT + ', ' + LIFT, cursor: 'grab', touchAction: 'none',
  transition: 'box-shadow 160ms ease',
};
const gripStyle = {
  position: 'absolute', right: '-12px', bottom: '-12px', width: '12px', height: '12px',
  background: '#fff', boxShadow: '0 0 0 1.5px ' + ACCENT + ', ' + LIFT, cursor: 'nwse-resize', touchAction: 'none',
  transition: 'box-shadow 160ms ease',
};
const removeStyle = {
  position: 'absolute', right: '-17px', top: '-17px', width: '22px', height: '22px',
  display: 'grid', placeItems: 'center', padding: 0, border: 0, borderRadius: '50%',
  background: '#201e1d', color: '#fbfaf8', cursor: 'pointer', boxShadow: LIFT,
  transition: 'transform 240ms cubic-bezier(.34,1.45,.62,1)',
};

// The object itself, inside its placed wrapper: held, it lifts off the paper
// (--lift, --lifted) and swings with the drag (--sway); motion.js sets those on
// the wrapper. The handles sit outside it, so they never scale or swing.
const LAYER = {
  transform: 'rotate(var(--sway, 0deg)) scale(var(--lift, 1))', transformOrigin: '50% 35%',
  transition: 'transform 300ms cubic-bezier(.25,1.35,.5,1), filter 260ms ease',
  filter: 'drop-shadow(0 calc(var(--lifted, 0) * 1.4cqw) calc(var(--lifted, 0) * 1.5cqw) rgba(32, 30, 29, calc(var(--lifted, 0) * 0.22)))',
};

/**
 * A sticker or polaroid on the sheet: drag it to move it, the knob above turns
 * it, the corner grip resizes it and × removes it.
 *
 * Positions are the object's centre in % of the sheet — x of its width, y of
 * its height — so only move deltas are converted; angles and distances are
 * taken in screen pixels, where the sheet isn't stretched. `scale` changes the
 * width rather than applying CSS scale, so the px-sized handles stay the same
 * size on screen. Updates are coalesced to one per animation frame.
 *
 * A text box also has a handle on each side (`widen`: its width in cqw at
 * scale 1, and how far that may go), and a second press on it is `onTap`.
 * While its words are being written ([data-editing]) presses on them are theirs.
 */
export default function Transformable({
  id, sheetRef, x, y, rot, scale, limits, editable, selected, style,
  onSelect, onChange, onRemove, onTap, widen, extra, children,
}) {
  const moved = useRef(false);
  const held = useRef(false);      // it was picked up already when this press began
  const frame = useRef(0);
  const pending = useRef(null);

  const flush = () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    const patch = pending.current;
    pending.current = null;
    if (patch) onChange(patch);
  };
  const schedule = (patch) => {
    pending.current = Object.assign(pending.current || {}, patch);
    if (!frame.current) frame.current = requestAnimationFrame(flush);
  };

  // Moves are tracked on window rather than with pointer capture: capture
  // would retarget the click that follows, and the photo well needs its click.
  // preventDefault also suppresses the mousedown, so click-to-type never fires.
  const track = (e, move, end) => {
    e.preventDefault();
    e.stopPropagation();
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      flush();
      if (end) end();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const centre = () => {
    const r = sheetRef.current.getBoundingClientRect();
    return { r, cx: r.left + (x / 100) * r.width, cy: r.top + (y / 100) * r.height };
  };

  const onPointerDown = (e) => {
    if (!editable || e.button !== 0 || !sheetRef.current) return;
    // While the sheet itself is still moving its box is tilted, and drags
    // measured against it would land in the wrong place.
    if (sheetRef.current.getAnimations().length) return;
    e.stopPropagation();
    moved.current = false;
    if (e.target.closest('[data-editing]')) return;
    held.current = selected;
    onSelect();
    if (e.target.closest('input, textarea, label, button')) return; // captions and handles act on their own
    const { r } = centre();
    const wrap = e.currentTarget;
    const sx = e.clientX;
    const sy = e.clientY;
    let lx = sx;
    let lt = performance.now();
    track(e, (ev) => {
      if (!moved.current && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 3) return;
      if (!moved.current) M.lift(wrap, true);
      moved.current = true;
      // it swings with the speed of the drag, as a thing held by one corner does —
      // and a photograph still developing is hurried along by being shaken
      const now = performance.now();
      const vx = (ev.clientX - lx) / Math.max(8, now - lt);
      M.sway(wrap, vx);
      F.hurry(wrap, vx);
      lx = ev.clientX;
      lt = now;
      schedule({
        x: clamp(x + ((ev.clientX - sx) / r.width) * 100, -5, 105),
        y: clamp(y + ((ev.clientY - sy) / r.height) * 100, -5, 105),
      });
    }, () => M.lift(wrap, false));
  };

  // A drag ends in a click; don't let it reach the photo well's file picker.
  const onClickCapture = (e) => {
    if (!moved.current) {
      if (onTap && held.current && !e.target.closest('[data-editing], [data-m-handle], button')) onTap();
      return;
    }
    moved.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  const startRotate = (e) => {
    if (e.button !== 0) return;
    const { cx, cy } = centre();
    const a0 = Math.atan2(e.clientY - cy, e.clientX - cx);
    const knob = e.currentTarget;
    // the angle it is held at by a snap — one it starts in is not "found" again
    let notch = Math.abs(rot) < 3 ? 0 : (rot % 15 === 0 ? rot : null);
    track(e, (ev) => {
      let deg = rot + ((Math.atan2(ev.clientY - cy, ev.clientX - cx) - a0) * 180) / Math.PI;
      deg = ((((deg + 180) % 360) + 360) % 360) - 180;
      const free = deg;
      deg = ev.shiftKey ? Math.round(deg / 15) * 15 : (Math.abs(deg) < 3 ? 0 : deg);
      // finding a notch is felt: the knob ticks once as it drops in
      const held = deg !== free ? deg : null;
      if (held !== null && held !== notch) F.detent(knob);
      notch = held;
      schedule({ rot: Math.round(deg * 10) / 10 });
    });
  };

  const startResize = (e) => {
    if (e.button !== 0) return;
    const { cx, cy } = centre();
    const d0 = Math.max(8, Math.hypot(e.clientX - cx, e.clientY - cy));
    track(e, (ev) => {
      const s = clamp((scale * Math.hypot(ev.clientX - cx, ev.clientY - cy)) / d0, limits[0], limits[1]);
      schedule({ scale: Math.round(s * 1000) / 1000 });
    });
  };

  // The side under the hand goes with it and the other stays put, whichever way it is turned.
  const startWiden = (side) => (e) => {
    if (e.button !== 0) return;
    const { r } = centre();
    const cq = r.width / 100;
    const a = (rot * Math.PI) / 180;
    const ux = Math.cos(a) * side;
    const uy = Math.sin(a) * side;
    track(e, (ev) => {
      const d = ((ev.clientX - e.clientX) * ux + (ev.clientY - e.clientY) * uy) / cq / scale;
      const w = clamp(widen.w + d, widen.limits[0], Math.max(widen.limits[0], Math.min(widen.limits[1], 110 / scale)));
      const half = ((w - widen.w) * scale * cq) / 2;
      schedule({ w: Math.round(w * 100) / 100, x: x + ((ux * half) / r.width) * 100, y: y + ((uy * half) / r.height) * 100 });
    });
  };

  return (
    <div
      data-obj="" data-obj-id={id} onPointerDown={onPointerDown} onClickCapture={onClickCapture}
      style={Object.assign({}, style, {
        touchAction: 'none', userSelect: 'none',
        pointerEvents: editable ? 'auto' : 'none', cursor: editable ? 'grab' : 'default',
      })}
    >
      <div data-m-layer="" style={LAYER}>{children}</div>
      {editable && selected && (
        <>
          <span data-m-handle="frame" aria-hidden="true" style={frameStyle} />
          <span data-m-handle="stem" aria-hidden="true" style={stemStyle} />
          <span data-m-handle="knob" role="presentation" title="Turn · hold Shift to snap" onPointerDown={startRotate} className="td-knob" style={knobStyle} />
          <span data-m-handle="grip" role="presentation" title="Resize" onPointerDown={startResize} className="td-knob" style={gripStyle} />
          {widen && [-1, 1].map((side) => <span key={side} data-m-handle="side" role="presentation" title="Make it wider or narrower" onPointerDown={startWiden(side)} className={'tb-side tb-side-' + (side < 0 ? 'l' : 'r')} />)}
          {widen && (
            <span data-m-handle="move" role="presentation" title="Move" className="tb-move">
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1v10M1 6h10M4.5 2.5 6 1l1.5 1.5M4.5 9.5 6 11l1.5-1.5M2.5 4.5 1 6l1.5 1.5M9.5 4.5 11 6 9.5 7.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
          )}
          <button
            data-m-handle="x" type="button" aria-label="Remove" title="Remove" className="td-x"
            onPointerDown={(e) => e.stopPropagation()} onClick={onRemove} style={removeStyle}
          >
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
              <path d="M2 2l6 6M8 2 2 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
          {extra}
        </>
      )}
    </div>
  );
}
