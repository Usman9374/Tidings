import { Component, Suspense, lazy, useEffect } from 'react';
import { useRoute, navigate, Link } from './router';
import { UiProvider, useUi } from './ui';
import Shell, { Rail } from './Shell';
import Home from '../pages/Home';
import JoinDialog from '../social/join';
import { Empty } from '../social/bits';
import { useMe } from '../store/live';
import { db } from '../store/db';
import { here, currentId } from '../store/session';
import { deliverDue, letterFor } from '../store/mail';
import { sweepPictures } from '../store/media';
import { mediaIn } from '../letter/format';
import { loadDesk } from '../studio/draft';
import { ensureDemo } from '../store/demo/seed';
import { runDemo } from '../store/demo/engine';
import { migrate } from '../store/permits';
import { hangWall } from '../store/wall';

// Home comes with the app; everything else is fetched on its own and, once the
// first page is quiet, ahead of time — so going to write is as quick as a tab.
const load = {
  explore: () => import('../pages/Explore'), profile: () => import('../pages/Profile'), letters: () => import('../pages/Letters'), post: () => import('../pages/Post'),
  templates: () => import('../pages/Templates'), activity: () => import('../pages/Activity'), settings: () => import('../pages/Settings'), welcome: () => import('../pages/Welcome'),
  drafts: () => import('../pages/Drafts'), write: () => import('../pages/Write'),
};
const pick = (name, key = 'default') => lazy(() => load[name]().then((m) => ({ default: m[key] })));
const Explore = pick('explore');
const Profile = pick('profile');
const Letters = pick('letters');
const Post = pick('post');
const Templates = pick('templates');
const TemplatePage = pick('templates', 'TemplatePage');
const Activity = pick('activity');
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
  ['guest'].concat(db.all('users').map((u) => u.id)).forEach((o) => { const d = loadDesk(o); if (d) used.push(...mediaIn(d.letter)); });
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

function page(path) {
  const parts = path.split('/').filter(Boolean).map((p) => { try { return decodeURIComponent(p); } catch (err) { return p; } });
  const [a, b] = parts;
  if (!a) return { el: <Home />, rail: true };
  if (a.startsWith('@')) return { el: <Profile key={a} username={a.slice(1).toLowerCase()} tab={b} />, wide: true };
  switch (a) {
    case 'explore': return { el: <Explore />, wide: true };
    case 'letters': return { el: <Letters username={b && b.toLowerCase()} />, mail: true, talking: !!b };
    case 'p': return b ? { el: <Post key={b} id={b} />, wide: true } : null;
    case 'templates': return { el: b ? <TemplatePage key={b} id={b} /> : <Templates />, wide: true };
    case 'activity': return { el: <Activity />, rail: true };
    case 'settings': return { el: <Settings />, rail: true };
    case 'drafts': return { el: <Drafts />, rail: true };
    case 'saved': return { el: <ToSaved /> };
    case 'write': return { el: <Write />, alone: true };
    case 'read': return b ? { el: <Read key={b} id={b} />, alone: true } : null;
    case 'signup': case 'welcome': return { el: <SignUp />, alone: true };
    case 'login': return { el: <LogIn />, alone: true };
    default: return null;
  }
}

function ToSaved() {
  const me = useMe();
  useEffect(() => { navigate(me ? '/@' + me.username + '/saved' : '/login', { replace: true }); }, [me]);
  return null;
}

const Coming = () => <div className="coming" role="status"><span className="sr">Coming</span></div>;

// If a page's file can't be fetched (offline, or a new version has gone up), say so on the page.
class PageGuard extends Component {
  state = { failed: false };

  static getDerivedStateFromError(err) { return /import|fetch|load/i.test(String(err && err.message)) ? { failed: true } : { failed: 'throw', err }; }

  render() {
    if (this.state.failed === 'throw') throw this.state.err;
    if (this.state.failed) return <Empty title="This page couldn’t be fetched" action={<button type="button" className="btn-ink" onClick={() => window.location.reload()}>Try again</button>}>Check your connection. Your letters are safe on this device.</Empty>;
    return this.props.children;
  }
}

function Pages() {
  const { path } = useRoute();
  const p = page(path) || { el: <Empty title="Return to sender" action={<Link to="/" className="btn-ink">Go home</Link>}>There’s no page at this address.</Empty> };
  const inside = <PageGuard key={path.split('/')[1]}><Suspense fallback={<Coming />}>{p.el}</Suspense></PageGuard>;
  if (p.alone) return inside;
  return <Shell rail={p.rail ? <Rail /> : null} wide={p.wide || p.mail} bare={p.talking}>{inside}</Shell>;
}

export default function App() {
  return <UiProvider join={JoinDialog}><Clock /><Pages /></UiProvider>;
}
