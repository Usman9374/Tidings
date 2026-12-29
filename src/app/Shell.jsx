import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as M from '../motion';
import { Link, navigate, paths, useRoute } from './router';
import { useUi, Dialog } from './ui';
import { openDesk } from './desk';
import { useLive, useMe } from '../store/live';
import { logOut } from '../store/accounts';
import { waitingMail } from '../store/mail';
import { unreadActivity } from '../store/activity';
import { draftsOf } from '../store/drafts';
import { Avatar, Mark, MoreMenu, plural } from '../social/bits';
import { DemoAccounts } from '../social/join';
import { Icon } from '../ui/icons';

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

function Badge({ n, what }) {
  return n ? <span className="badge" aria-label={plural(n, what, what)}>{n > 99 ? '99+' : n}</span> : null;
}

/** The shop around every page: a letter to write, and where you can go. */
export default function Shell({ children, look = 'wall' }) {
  const me = useMe();
  const { path } = useRoute();
  const { toast } = useUi();
  const [switching, setSwitching] = useState(false);
  const mail = useLive(() => (me ? waitingMail(me.id) : 0), [me && me.id]);
  const news = useLive(() => (me ? unreadActivity(me.id) : 0), [me && me.id]);
  const drafts = useLive(() => draftsOf(me && me.id).length, [me && me.id]);
  const main = useRef(null);
  const was = useRef(path);
  const mine = me ? paths.person(me) : '/login';
  const atMine = !!me && path.startsWith(mine);

  // each room has its own cloth: the last one is taken down to show it
  const cloth = useRef(null);
  const hung = useRef(look);
  useLayoutEffect(() => {
    if (hung.current === look) return;
    cloth.current.className = 'cloth-was look-' + hung.current;
    hung.current = look;
    M.unveil(cloth.current);
  }, [look]);
  // and whatever is in it comes in as the thing it is
  useLayoutEffect(() => {
    const stops = [M.arrivals(main.current), M.swings(main.current)];
    return () => stops.forEach((stop) => stop());
  }, []);
  // the tab's title says if something is waiting
  useEffect(() => { document.title = (mail ? `(${mail}) ` : '') + 'Tidings'; }, [mail]);
  // a new page is announced from its top
  useEffect(() => { if (was.current !== path) { was.current = path; main.current.focus({ preventScroll: true }); } }, [path]);
  // "/" goes to search, as it does most places
  useEffect(() => {
    const key = (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable || document.querySelector('.dlg, .held')) return;
      e.preventDefault();
      navigate('/?focus=1');
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);

  const account = me ? [
    { label: 'Settings', go: () => navigate('/settings') },
    { label: 'Saved', go: () => navigate(paths.person(me, 'saved')) },
    { label: drafts ? `Drafts (${drafts})` : 'Drafts', go: () => navigate('/drafts') },
    { rule: true },
    { label: 'Switch account', go: () => setSwitching(true) },
    { label: 'Log out', go: () => logOut().then(() => { toast('Logged out. Your letters will be here.'); navigate('/'); }) },
  ] : [];

  const links = [
    { to: '/', name: 'Explore', icon: 'wall', on: path === '/' },
    { to: '/letters', name: 'Letters', icon: 'letters', on: path.startsWith('/letters'), n: mail, what: 'waiting' },
    { to: mine, name: me ? 'Profile' : 'Log in', icon: 'profile', on: atMine, n: news, what: 'new' },
  ];

  return (
    <div className={'shell look-' + look}>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); main.current.focus(); }}>Skip to the page</a>
      <nav className="side" aria-label="Main">
        <Link to="/" className="sign" aria-label="Tidings, the wall"><span className="wordmark">Tidings</span></Link>
        <button type="button" className="btn-ink side-write" onClick={openDesk}><Icon name="write" size={30} /><span>Write a letter</span></button>
        <div className="side-links">
          {links.map((t) => (
            <Link key={t.name} to={t.to} aria-current={t.on ? 'page' : undefined} className={'side-' + t.icon}>
              <Icon name={t.icon} size={34} /><span>{t.name}</span><Badge n={t.n} what={t.what} />
            </Link>
          ))}
        </div>
        <div className="side-foot">
          {me ? (
            <MoreMenu className="side-me" align="start" up items={account} label="Your account">
              <Avatar user={me} size={40} /><span className="side-name"><b>{me.name}</b><small>@{me.username}</small></span><Mark name="more" size={18} />
            </MoreMenu>
          ) : (
            <div className="side-join"><p>Get an address of your own, and letters can find you.</p><Link to="/signup" className="btn-line">Sign up</Link></div>
          )}
        </div>
      </nav>

      <header className="top">
        <Link to="/" className="wordmark" aria-label="Tidings, the wall">Tidings</Link>
        {me ? <MoreMenu className="icon-btn" items={account} label="Your account"><Avatar user={me} size={32} /></MoreMenu> : <Link to="/signup" className="btn-line small">Sign up</Link>}
      </header>

      <i className="cloth-was" ref={cloth} aria-hidden="true" />
      <main id="main" ref={main} tabIndex={-1}>{children}</main>

      <nav className="bottom" aria-label="Main">
        <button type="button" className="bottom-write" onClick={openDesk}><Icon name="write" size={26} /><span>Write</span></button>
        {links.map((t) => (
          <Link key={t.name} to={t.to} aria-current={t.on ? 'page' : undefined} className={'side-' + t.icon}><Icon name={t.icon} size={28} /><span>{t.name}</span><Badge n={t.n} what={t.what} /></Link>
        ))}
      </nav>
      {switching && <SwitchDialog onClose={() => setSwitching(false)} />}
    </div>
  );
}
