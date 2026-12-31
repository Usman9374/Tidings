import { Component, Suspense, lazy, useEffect, useLayoutEffect } from 'react';
import { useAt, useRoute, navigate, Link, PageAt, pageUnder } from './router';
import { UiProvider, useUi } from './ui';
import Shell from './Shell';
import Explore from '../pages/Explore';
import Held from '../social/Held';
import JoinDialog from '../social/join';
import { Empty } from '../social/bits';
import { useMe } from '../store/live';
import { db } from '../store/db';
import { here, currentId } from '../store/session';
import { deliverDue, letterFor } from '../store/mail';
import { sweepPictures } from '../store/media';
import { mediaIn } from '../letter/format';
import { myStickers } from '../store/stickers';
import { loadDesk } from '../studio/draft';
import { ensureDemo } from '../store/demo/seed';
import { runDemo } from '../store/demo/engine';
import { migrate } from '../store/permits';
import { hangWall } from '../store/wall';

// The wall comes with the app; everything else is fetched on its own and, once the
// first page is quiet, ahead of time — so going to write is as quick as a tab.
const load = {
  profile: () => import('../pages/Profile'), letters: () => import('../pages/Letters'), settings: () => import('../pages/Settings'),
  welcome: () => import('../pages/Welcome'), drafts: () => import('../pages/Drafts'), write: () => import('../pages/Write'),
};
const pick = (name, key = 'default') => lazy(() => load[name]().then((m) => ({ default: m[key] })));
const Profile = pick('profile');
const Letters = pick('letters');
const Settings = pick('settings');
const SignUp = pick('welcome', 'SignUp');
const LogIn = pick('welcome', 'LogIn');
const Drafts = pick('drafts');
const Write = pick('write', 'Write');
const Read = pick('write', 'Read');

ensureDemo();
migrate(); // before anything asks who may write to whom

// Pictures no letter, draft or profile refers to any more are let go.
function tidyPictures() {
  const used = [];
  ['posts', 'letters', 'templates', 'drafts'].forEach((c) => db.all(c).forEach((r) => { if (r.letter) used.push(...mediaIn(r.letter)); }));
  db.all('users').forEach((u) => { if (/^media:/.test(u.avatar || '')) used.push(u.avatar); });
  ['guest'].concat(db.all('users').map((u) => u.id)).forEach((o) => { const d = loadDesk(o); if (d) used.push(...mediaIn(d.letter)); used.push(...myStickers(o).map((s) => s.src)); });
  sweepPictures(used);
}

/** The town clock: brings round letters that are due, and lets the demo people get on with their day. */
function Clock() {
  const me = useMe();
  const { toast } = useUi();
  useEffect(() => {
    let last = 0;
    const turn = () => {
      if (Date.now() - last > 8000) { last = Date.now(); here(); }
      const act = () => { deliverDue(); runDemo(); hangWall(); };
      // with two tabs open, one of them does it
      if (navigator.locks) navigator.locks.request('tidings.clock', { ifAvailable: true }, async (lock) => { if (lock) act(); }).catch(() => {}); else act();
    };
    turn();
    const t = setInterval(turn, 1000);
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
    const w = setTimeout(() => idle(() => { Object.values(load).forEach((fn) => fn().catch(() => {})); tidyPictures(); }), 2500);
    // say so, once, if this browser stops keeping things
    let said = false;
    const full = db.subscribe(() => { if (db.refused() && !said) { said = true; toast('This browser’s storage is full or blocked, so new things won’t be here after a refresh.'); } });
    return () => { clearInterval(t); clearTimeout(w); full(); };
  }, [toast]);

  // a letter arriving while you are here is worth looking up for
  const seen = me && me.id;
  useEffect(() => {
    if (!seen) return undefined;
    const known = new Set(db.where('notifications', (n) => n.userId === seen && n.type === 'letter').map((n) => n.id));
    return db.subscribe(() => {
      if (currentId() !== seen) return;
      db.where('notifications', (n) => n.userId === seen && n.type === 'letter' && !n.readAt && !known.has(n.id)).forEach((n) => {
        known.add(n.id);
        const from = db.get('users', n.actorId);
        const l = letterFor(n.targetId, seen);
        if (from && l && !l.openedAt && !/^\/(read|signup)/.test(window.location.pathname) && Date.now() - n.at < 20000) toast(from.name.split(' ')[0] + ' has sent you a letter.', { label: 'Open it', go: () => navigate('/read/' + n.targetId) });
      });
    });
  }, [seen, toast]);
  return null;
}

// Where things used to be, so that old links and bookmarks still arrive.
function moved(path, query) {
  const q = new URLSearchParams(query);
  if (path === '/explore' || path === '/home') {
    if (q.get('tab') === 'people') q.set('tab', 'penpals');
    if (q.get('tab') === 'top') q.delete('tab');
    return '/' + (String(q) ? '?' + q : '');
  }
  // letters and postcards had shelves of their own once; they are ways of looking at the wall now
  if (path === '/' && /^(letters|postcards)$/.test(q.get('tab'))) { q.set('show', q.get('tab')); q.delete('tab'); return '/?' + q; }
  if (path === '/templates') { q.set('tab', 'templates'); return '/?' + q; }
  return null;
}

/** An address that is only a way to somewhere else. */
function Onward({ to }) {
  useLayoutEffect(() => { navigate(to, { replace: true }); }, [to]);
  return null;
}
function ToMine({ tab }) {
  const me = useMe();
  return <Onward to={me ? '/@' + me.username + '/' + tab : '/login'} />;
}

// `look` is the cloth a page is laid on.
function page(path, query) {
  const parts = path.split('/').filter(Boolean).map((p) => { try { return decodeURIComponent(p); } catch (err) { return p; } });
  const [a, b] = parts;
  const on = moved(path, query);
  if (on) return { el: <Onward to={on} /> };
  if (!a) return { el: <Explore />, look: 'wall' };
  if (a.startsWith('@')) return { el: <Profile key={a} username={a.slice(1).toLowerCase()} tab={b} />, look: 'profile' };
  switch (a) {
    case 'letters': return { el: <Letters key={b || ''} username={b && b.toLowerCase()} />, look: 'letters' };
    case 'activity': return { el: <ToMine tab="activity" /> };
    case 'saved': return { el: <ToMine tab="saved" /> };
    case 'settings': return { el: <Settings />, look: 'settings' };
    case 'drafts': return { el: <Drafts />, look: 'drafts' };
    case 'write': return { el: <Write />, alone: true };
    case 'read': return b ? { el: <Read key={b} id={b} />, alone: true } : null;
    case 'signup': case 'welcome': return { el: <SignUp />, alone: true };
    case 'login': return { el: <LogIn />, alone: true };
    default: return null;
  }
}

const Coming = () => <div className="coming" role="status"><span className="sr">Coming</span></div>;

// If a page's file can't be fetched (offline, or a new version has gone up), say so on the page.
class PageGuard extends Component {
  state = { failed: false };

  static getDerivedStateFromError(err) { return /import|fetch|load/i.test(String(err && err.message)) ? { failed: true } : { failed: 'throw', err }; }

  render() {
    if (this.state.failed === 'throw') throw this.state.err;
    if (this.state.failed) return <Empty as="h1" title="This page couldn’t be fetched" action={<button type="button" className="btn-ink" onClick={() => window.location.reload()}>Try again</button>}>Check your connection. Your letters are safe on this device.</Empty>;
    return this.props.children;
  }
}

function Pages() {
  const { path, query } = useRoute();
  const p = page(path, String(query)) || { look: 'settings', el: <Empty as="h1" title="Return to sender" action={<Link to="/" className="btn-ink">Back to the wall</Link>}>There’s no page at this address.</Empty> };
  const inside = <PageGuard key={path.split('/')[1]}><Suspense fallback={<Coming />}>{p.el}</Suspense></PageGuard>;
  return p.alone ? inside : <Shell look={p.look}>{inside}</Shell>;
}

export default function App() {
  const at = useAt();
  return (
    <UiProvider join={JoinDialog}>
      <Clock />
      <PageAt value={pageUnder()}><Pages /></PageAt>
      <Held at={at} />
    </UiProvider>
  );
}
