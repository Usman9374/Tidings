import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as M from '../motion';
import * as F from '../flourish';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * A toolbar dropdown. The trigger sits in the bottom bar; the panel is portaled
 * to <body> and fixed just above the trigger, so nothing in the bar or the
 * field can clip it. It closes on a pointerdown outside, on Esc (which it
 * swallows, so Esc never also deselects on the sheet), or when an item calls
 * `close`. Children are a render prop: `(close) => contents`.
 *
 * It unfolds from its own trigger (motion.menuIn) once per opening, and folds
 * away (motion.menuOut) before it unmounts. While it folds it still takes the
 * clicks that land on it — so none falls through to the sheet beneath — but
 * acts on none of them, and it no longer listens for Esc or outside clicks.
 *
 * `keep` leaves the keyboard where it is: a menu that restyles selected words
 * must not take the selection from them.
 */
export default function Menu({
  label, title, width = 240, maxHeight = 400, align = 'start', chevron = true,
  onOpen, style, className = 'td-word', keep = false, children,
}) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [pos, setPos] = useState(null);
  const trigger = useRef(null);
  const panel = useRef(null);
  const entered = useRef(false);   // this opening has already unfolded
  const folding = useRef(false);

  const place = () => {
    if (!trigger.current) return;
    const t = trigger.current.getBoundingClientRect();
    const w = Math.min(width, window.innerWidth - 24);
    const left = Math.max(12, Math.min(align === 'end' ? t.right - w : t.left, window.innerWidth - w - 12));
    setPos({
      left, width: w,
      bottom: window.innerHeight - t.top + 8,
      maxHeight: Math.max(160, Math.min(maxHeight, t.top - 16)),
      // where over the panel's bottom edge its trigger sits: it unfolds from there
      ox: clamp(t.left + t.width / 2 - left, 0, w),
    });
  };

  useLayoutEffect(() => { if (open) place(); }, [open]);

  // Once the panel is placed it unfolds — and only once, not on every resize.
  useLayoutEffect(() => {
    if (!open || !pos || entered.current || !panel.current) return;
    entered.current = true;
    M.reset(panel.current);
    M.menuIn(panel.current);
    F.ticks(panel.current);
  }, [open, pos]);

  // Refs and setters only, so the listeners below can hold an older copy.
  const close = (refocus) => {
    if (folding.current) return;
    if (refocus === true && trigger.current && !keep) trigger.current.focus();
    const p = panel.current;
    if (!p || !M.on()) { setOpen(false); return; }
    folding.current = true;
    setClosing(true);
    M.menuOut(p).then(() => {
      folding.current = false;
      setClosing(false);
      setOpen(false);
    });
  };

  useEffect(() => {
    if (!open || closing) return undefined;
    const down = (e) => {
      if (panel.current && panel.current.contains(e.target)) return;
      if (trigger.current && trigger.current.contains(e.target)) return;
      close();
    };
    const key = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      close(true);
    };
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('keydown', key, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('resize', place);
    };
  }, [open, closing]);

  const toggle = () => {
    if (open) { close(); return; }
    if (onOpen) onOpen();
    entered.current = false;
    setOpen(true);
  };

  const hold = keep ? (e) => { if (!e.target.closest('input')) e.preventDefault(); } : undefined;
  const swallow = (e) => { e.preventDefault(); e.stopPropagation(); };

  return (
    <>
      <button
        ref={trigger} type="button" aria-haspopup="true" aria-expanded={open && !closing}
        title={title} onClick={toggle} onMouseDown={hold} className={className} style={style} data-m-tool=""
      >
        {label}
        {chevron && (
          <svg
            width="9" height="9" viewBox="0 0 10 10" aria-hidden="true"
            style={{ flex: 'none', transition: 'transform 280ms cubic-bezier(.34,1.45,.62,1)', transform: open && !closing ? 'rotate(180deg)' : 'none' }}
          >
            <path d="M2 3.5 5 6.5l3-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>

      {open && pos && createPortal(
        <div
          ref={panel} role="group" aria-label={title} data-m-panel=""
          onClickCapture={closing ? swallow : undefined} onMouseDown={hold}
          style={{
            position: 'fixed', left: pos.left, bottom: pos.bottom, width: pos.width, maxHeight: pos.maxHeight,
            overflowY: 'auto', overscrollBehavior: 'contain', zIndex: 100, padding: '8px',
            background: '#f7efdf', color: '#201e1d', '--color-text': '#201e1d',
            border: '1px solid color-mix(in srgb, #201e1d 12%, transparent)',
            borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-lg)',
            fontFamily: 'var(--font-ui)', fontSize: '13px', lineHeight: 1.35,
            transformOrigin: pos.ox + 'px 100%',
          }}
        >
          {children(close)}
        </div>,
        document.body,
      )}
    </>
  );
}
