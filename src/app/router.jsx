// Tidings — addresses. A small router: every page has a real address that can
// be opened directly, and Back and Forward work as they should. The editor adds
// its own steps to the same history (studio/Studio.jsx), and neither touches
// the other's.

import { useSyncExternalStore } from 'react';

const listeners = new Set();
const where = () => window.location.pathname + window.location.search;
let here = where();
const scrolls = new Map();
let key = (window.history.state && window.history.state.key) || 'first';

if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';

let noting = 0;
window.addEventListener('scroll', () => {
  if (noting) return;
  noting = requestAnimationFrame(() => { noting = 0; scrolls.set(key, window.scrollY); });
}, { passive: true });

function arrive(y) {
  here = where();
  listeners.forEach((fn) => fn());
  // once for what is drawn already, and again for what grows in after it
  if (y) { requestAnimationFrame(() => { window.scrollTo(0, y); requestAnimationFrame(() => window.scrollTo(0, y)); }); } else window.scrollTo(0, 0);
}

export function navigate(to, { replace = false } = {}) {
  if (to === where() && !replace) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  scrolls.set(key, window.scrollY);
  if (!replace) key = Math.random().toString(36).slice(2, 9);
  window.history[replace ? 'replaceState' : 'pushState']({ key, app: true }, '', to);
  arrive(0);
}

window.addEventListener('popstate', (e) => {
  key = (e.state && e.state.key) || 'first';
  if (where() !== here) arrive(scrolls.get(key) || 0);
});

/** Back to where they came from, or to `otherwise` when they came straight here. */
export function goBack(otherwise = '/') {
  if (window.history.state && window.history.state.app && window.history.length > 1) window.history.back();
  else navigate(otherwise, { replace: true });
}

export function useRoute() {
  const at = useSyncExternalStore((fn) => { listeners.add(fn); return () => listeners.delete(fn); }, () => here);
  const [path, query = ''] = at.split('?');
  return { path: path.replace(/\/+$/, '') || '/', query: new URLSearchParams(query), at };
}

/** An ordinary link that stays inside the app. */
export function Link({ to, children, onClick, ...rest }) {
  return (
    <a
      href={to}
      onClick={(e) => {
        if (onClick) onClick(e);
        if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navigate(to);
      }}
      {...rest}
    >{children}</a>
  );
}

export const paths = {
  person: (u, tab) => '/@' + u.username + (tab ? '/' + tab : ''),
  post: (p) => '/p/' + p.id,
  template: (t) => '/templates/' + t.id,
  talk: (u) => '/letters/' + u.username,
  read: (l) => '/read/' + l.id,
  tag: (t) => '/explore?q=' + encodeURIComponent('#' + t),
};
