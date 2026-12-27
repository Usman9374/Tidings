import { useEffect, useRef, useState } from 'react';
import { Link, navigate, paths, useRoute } from './router';
import { useUi, Dialog } from './ui';
import { openDesk } from './desk';
import { useLive, useMe } from '../store/live';
import { logOut, suggestPeople } from '../store/accounts';
import { unreadMail } from '../store/mail';
import { unreadActivity } from '../store/activity';
import { templatesFor } from '../store/templates';
import { draftsOf } from '../store/drafts';
import { Avatar, Mark, MoreMenu, PersonRow, plural } from '../social/bits';
import { DemoAccounts } from '../social/join';
import { LetterView } from '../social/LetterView';

export function SwitchDialog({ onClose }) {
  const { toast } = useUi();
  return (
    <Dialog title="Switch account" onClose={onClose}>
      <div className="dlg-body">
        <p>Step into any of the demo accounts to see Tidings from the other side. Open a second tab to be two people at once.</p>
        <DemoAccounts limit={99} onDone={(u) => { onClose(); toast('You’re ' + u.name + ' now.'); navigate('/'); }} />
      </div>
      <footer className="dlg-foot"><button type="button" className="btn-quiet" onClick={() => { onClose(); navigate('/login'); }}>Log in to my own account</button></footer>
    </Dialog>
  );
}

const TABS = [
  { to: '/', name: 'Home', mark: 'home', on: (p) => p === '/' },
  { to: '/explore', name: 'Explore', mark: 'explore', on: (p) => p.startsWith('/explore') },
  { to: '/letters', name: 'Letters', mark: 'letters', on: (p) => p.startsWith('/letters') },
  { to: '/templates', name: 'Templates', mark: 'templates', on: (p) => p.startsWith('/templates') },
  { to: '/activity', name: 'Activity', mark: 'activity', on: (p) => p.startsWith('/activity') },
];

function Badge({ n, what }) {
  return n ? <span className="badge" aria-label={plural(n, what, what)}>{n > 99 ? '99+' : n}</span> : null;
}

/** The page around every page: where you can go, and what has come for you. */
export default function Shell({ children, rail = null, wide = false, bare = false }) {
  const me = useMe();
  const { path } = useRoute();
  const { toast } = useUi();
  const [switching, setSwitching] = useState(false);
  const mail = useLive(() => (me ? unreadMail(me.id) : 0), [me && me.id]);
  const news = useLive(() => (me ? unreadActivity(me.id) : 0), [me && me.id]);
  const drafts = useLive(() => draftsOf(me && me.id).length, [me && me.id]);
  const n = { Letters: mail, Activity: news };
  const main = useRef(null);
  const was = useRef(path);

  // the tab's title says if something is waiting
  useEffect(() => { document.title = (mail + news ? `(${mail + news}) ` : '') + 'Tidings'; }, [mail, news]);
  // a new page is announced from its top
  useEffect(() => { if (was.current !== path) { was.current = path; main.current.focus({ preventScroll: true }); } }, [path]);
  // "/" goes to search, as it does most places
  useEffect(() => {
    const key = (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable || document.querySelector('.dlg')) return;
      e.preventDefault();
      navigate('/explore?focus=1');
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);

  const account = [
    { label: 'Settings', go: () => navigate('/settings') },
    { label: 'Saved', go: () => navigate(paths.person(me, 'saved')) },
    { label: drafts ? `Drafts (${drafts})` : 'Drafts', go: () => navigate('/drafts') },
    { rule: true },
    { label: 'Switch account', go: () => setSwitching(true) },
    { label: 'Log out', go: () => logOut().then(() => { toast('Logged out. Your letters will be here.'); navigate('/'); }) },
  ];

  return (
    <div className={'shell' + (wide ? ' shell-wide' : '') + (rail ? ' has-rail' : '') + (bare ? ' shell-bare' : '')}>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); main.current.focus(); }}>Skip to the letters</a>
      <nav className="side" aria-label="Main">
        <Link to="/" className="wordmark" aria-label="Tidings, home"><span className="full">Tidings</span><span className="short" aria-hidden="true">T</span></Link>
        <div className="side-links">
          {TABS.map((t) => (
            <Link key={t.to} to={t.to} aria-current={t.on(path) ? 'page' : undefined} title={t.name}><Mark name={t.mark} size={22} /><span>{t.name}</span><Badge n={n[t.name]} what={t.name === 'Letters' ? 'waiting' : 'new'} /></Link>
          ))}
          {me && <Link to={paths.person(me)} aria-current={path.startsWith('/@' + me.username) ? 'page' : undefined} title="Profile"><Avatar user={me} size={24} /><span>Profile</span></Link>}
        </div>
        <button type="button" className="btn-ink side-write" onClick={openDesk} title="Write a letter"><Mark name="write" size={18} /><span>Write a letter</span></button>
        <div className="side-foot">
          {me ? (
            <MoreMenu className="side-me" align="start" up items={account} label="Your account">
              <Avatar user={me} size={36} /><span className="side-name"><b>{me.name}</b><small>@{me.username}</small></span><Mark name="more" size={18} />
            </MoreMenu>
          ) : (
            <div className="side-join"><Link to="/signup" className="btn-line">Sign up</Link><Link to="/login" className="btn-quiet">Log in</Link></div>
          )}
        </div>
      </nav>

      <header className="top">
        <Link to="/" className="wordmark" aria-label="Tidings, home">Tidings</Link>
        <div>
          <Link to="/templates" className="icon-btn" aria-label="Templates"><Mark name="templates" size={22} /></Link>
          <Link to="/activity" className="icon-btn" aria-label={'Activity' + (news ? `, ${news} new` : '')}><Mark name="activity" size={22} /><Badge n={news} what="new" /></Link>
          {me ? <MoreMenu className="icon-btn" items={account} label="Your account"><Avatar user={me} size={28} /></MoreMenu> : <Link to="/signup" className="btn-line">Sign up</Link>}
        </div>
      </header>

      <main id="main" ref={main} tabIndex={-1}>{children}</main>
      {rail && <aside className="rail">{rail}</aside>}

      <nav className="bottom" aria-label="Main">
        <Link to="/" aria-label="Home" aria-current={path === '/' ? 'page' : undefined}><Mark name="home" size={24} /></Link>
        <Link to="/explore" aria-label="Explore" aria-current={path.startsWith('/explore') ? 'page' : undefined}><Mark name="explore" size={24} /></Link>
        <button type="button" className="bottom-write" aria-label="Write a letter" onClick={openDesk}><Mark name="write" size={22} /></button>
        <Link to="/letters" aria-label={'Letters' + (mail ? `, ${mail} waiting` : '')} aria-current={path.startsWith('/letters') ? 'page' : undefined}><Mark name="letters" size={24} /><Badge n={mail} what="waiting" /></Link>
        <Link to={me ? paths.person(me) : '/login'} aria-label={me ? 'Profile' : 'Log in'} aria-current={me && path.startsWith('/@' + me.username) ? 'page' : undefined}>{me ? <Avatar user={me} size={26} /> : <Mark name="profile" size={24} />}</Link>
      </nav>
      {switching && <SwitchDialog onClose={() => setSwitching(false)} />}
    </div>
  );
}

/** Beside the feed: people to write to, and something to write on. */
export function Rail() {
  const me = useMe();
  const people = useLive(() => suggestPeople(me && me.id, 5), [me && me.id]);
  const templates = useLive(() => templatesFor(me && me.id).slice(0, 4), [me && me.id]);
  return (
    <>
      {!me && (
        <section className="rail-join">
          <h2>Somebody would love a letter.</h2>
          <p>Write one on real-looking paper, seal it, and send it to a person who’ll open it.</p>
          <Link to="/signup" className="btn-ink btn-block">Make an account</Link>
        </section>
      )}
      {people.length > 0 && (
        <section>
          <header><h2>People to write to</h2><Link to="/explore?tab=people">See all</Link></header>
          {people.map((s) => <PersonRow key={s.user.id} user={s.user} note={s.reason} size={40} />)}
        </section>
      )}
      <section>
        <header><h2>Popular templates</h2><Link to="/templates">See all</Link></header>
        <div className="rail-pins">
          {templates.map((t) => <Link key={t.id} to={paths.template(t)} title={t.title} aria-label={t.title}><LetterView letter={t.letter} label={t.title} /></Link>)}
        </div>
      </section>
      <p className="fine rail-fine">A demo. Everything here is kept in this browser.</p>
    </>
  );
}
