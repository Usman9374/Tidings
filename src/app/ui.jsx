// Tidings — the things that sit over a page: a word at the foot of the screen, a
// dialog, and the invitation to join when a visitor reaches for something only
// members can do.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as M from '../motion';
import { currentId } from '../store/session';
import { useRoute } from './router';

const Ui = createContext(null);
export const useUi = () => useContext(Ui);

let nextToast = 0;

export function UiProvider({ children, join: Join }) {
  const [toasts, setToasts] = useState([]);
  const [asking, setAsking] = useState(null); // { why, then }

  const toast = useCallback((text, action) => {
    nextToast += 1;
    const id = nextToast;
    setToasts((t) => t.filter((x) => x.text !== text).slice(-2).concat({ id, text, action, at: Date.now() }));
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), action ? 7000 : 4200);
  }, []);

  // an offer to go somewhere is settled by going somewhere
  const { path } = useRoute();
  useEffect(() => { setToasts((t) => t.filter((x) => !x.action || Date.now() - x.at < 800)); }, [path]);

  // Say what went wrong in the words it came with; anything unexpected gets plain ones.
  const sorry = useCallback((err) => {
    if (!err || err.name !== 'Refusal') console.error(err);
    toast(err && err.name === 'Refusal' ? err.message : 'That didn’t work. Try again.');
  }, [toast]);

  /** Do something as a member — or join first, and then do it. */
  const asMember = useCallback((why, act) => {
    const go = () => { try { Promise.resolve(act()).catch(sorry); } catch (err) { sorry(err); } };
    if (currentId()) go(); else setAsking({ why, then: go });
  }, [sorry]);

  const value = useMemo(() => ({ toast, sorry, asMember }), [toast, sorry, asMember]);

  return (
    <Ui.Provider value={value}>
      {children}
      {asking && <Join why={asking.why} onClose={() => setAsking(null)} onJoined={() => { const { then } = asking; setAsking(null); if (then) then(); }} />}
      {createPortal(
        <div className="toasts" role="status" aria-live="polite">
          {toasts.map((t) => (
            <Toast key={t.id} t={t} gone={() => setToasts((all) => all.filter((x) => x.id !== t.id))} />
          ))}
        </div>, document.body,
      )}
    </Ui.Provider>
  );
}

function Toast({ t, gone }) {
  const ref = useRef(null);
  useEffect(() => { M.rise(ref.current, 0, { y: 18, duration: 420 }); }, []);
  return (
    <div className="toast" ref={ref}>
      <span>{t.text}</span>
      {t.action && <button type="button" onClick={() => { gone(); t.action.go(); }}>{t.action.label}</button>}
    </div>
  );
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex="0"]';

/** A sheet laid over the page. Esc, a press outside, or its own cross puts it away. */
export function Dialog({ title, onClose, children, wide = false, className = '', hideTitle = false }) {
  const box = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const back = document.activeElement;
    const el = box.current;
    M.play(el, [{ opacity: 0, transform: 'translateY(18px) rotate(-.4deg)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: M.EASE.settle });
    const first = el.querySelector('[data-autofocus]') || el;
    first.focus({ preventScroll: true });
    const key = (e) => {
      // only the dialog on top answers
      const all = document.querySelectorAll('.dlg');
      if (all[all.length - 1] !== el) return;
      if (e.key === 'Escape') { e.stopPropagation(); close.current(); return; }
      if (e.key !== 'Tab') return;
      const list = Array.from(el.querySelectorAll(FOCUSABLE)).filter((x) => x.offsetParent);
      if (!list.length) return;
      const [a, z] = [list[0], list[list.length - 1]];
      if (e.shiftKey && (document.activeElement === a || document.activeElement === el)) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener('keydown', key);
    const was = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', key);
      document.body.style.overflow = was;
      if (back && back.isConnected && back.focus) back.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div className="veil" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={'dlg ' + (wide ? 'dlg-wide ' : '') + className} ref={box} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <header className={hideTitle ? 'dlg-bare' : ''}>
          {!hideTitle && <h2>{title}</h2>}
          <button type="button" className="cross" onClick={onClose} aria-label="Close">
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2 2 12" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
          </button>
        </header>
        {children}
      </div>
    </div>, document.body,
  );
}

/** A yes-or-no question about something that can't be undone. */
export function Confirm({ title, children, yes, onYes, onClose }) {
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="dlg-body"><p>{children}</p></div>
      <footer className="dlg-foot">
        <button type="button" className="btn-quiet" onClick={onClose}>Cancel</button>
        <button type="button" className="btn-ink btn-warn" onClick={() => { onClose(); onYes(); }}>{yes}</button>
      </footer>
    </Dialog>
  );
}
