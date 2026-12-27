import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as M from '../motion';
import { Link, paths } from '../app/router';
import { useUi } from '../app/ui';
import { useLive, useMe } from '../store/live';
import { follow, unfollow, isFollowing } from '../store/accounts';
import { pic, useMedia } from '../store/media';

// The interface's few line marks, drawn like the editor's arrows: one stroke, round ends.
const MARKS = {
  home: 'M3.5 9.2 10 3.6l6.5 5.6M5.3 8v8.2h9.4V8',
  explore: 'M8.8 14.6a5.8 5.8 0 1 0 0-11.6 5.8 5.8 0 0 0 0 11.6ZM13.1 13.1 17 17',
  letters: 'M2.8 5.2h14.4v9.8H2.8zM3.2 5.6 10 11l6.8-5.4',
  templates: 'M5 2.8h7l3.2 3.2v11.2H5zM12 2.8V6h3.2M7.6 9.6h5M7.6 12.4h5',
  activity: 'M4.6 14.2c1.2-1.2 1.4-2.8 1.4-5a4 4 0 0 1 8 0c0 2.2.2 3.8 1.4 5zM8.4 16.6c.8.9 2.4.9 3.2 0',
  profile: 'M10 9.8a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6ZM3.8 16.8c.7-3 3.1-4.6 6.2-4.6s5.500 1.600 6.2 4.6',
  write: 'M4 16l.8-3.4L13.600 3.800a1.500 1.500 0 0 1 2.200 0l.4.4a1.500 1.500 0 0 1 0 2.200L7.400 15.200zM12.200 5.200l2.600 2.600',
  comment: 'M3.4 4.2h13.2v9H9.400L6 16.400v-3.200H3.400z',
  share: 'M17 3 8.800 11.200M17 3l-5 14-3.200-5.800L3 8z',
  save: 'M5.400 3h9.200v14L10 13.400 5.400 17z',
  more: 'M4.600 10h.01M10 10h.01M15.400 10h.01',
  back: 'M12 4.500 6.500 10l5.500 5.500',
  next: 'M8 4.500 13.500 10 8 15.500',
  turn: 'M4 8.500a6.300 6.300 0 0 1 11.400-1.900M16 3.400v3.500h-3.500M16 11.500a6.300 6.300 0 0 1-11.400 1.900M4 16.600v-3.500h3.500',
  words: 'M3.600 5h12.800M3.600 9h12.800M3.600 13h8',
  link: 'M8.400 11.600a3 3 0 0 0 4.300 0l3-3a3 3 0 0 0-4.300-4.300l-1 1M11.600 8.400a3 3 0 0 0-4.300 0l-3 3a3 3 0 0 0 4.300 4.300l1-1',
  settings: 'M3.200 6h7.200M14 6h2.800M3.200 14h2.800M9.600 14h7.200M12.200 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM7.800 16a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  check: 'M4 10.400 8.200 14.500 16 6',
  cross: 'M5 5l10 10M15 5 5 15',
  clock: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM10 6v4.300l2.800 1.700',
  lock: 'M5 9h10v7.500H5zM7 9V6.500a3 3 0 0 1 6 0V9',
  globe: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM3.200 10h13.600M10 3c2.400 2 2.400 12 0 14M10 3c-2.400 2-2.400 12 0 14',
  picture: 'M3 4.500h14v11H3zM3.400 13.500 7.600 9.400l3.200 3 2.200-2 3.600 3.400M12.800 7.600h.01',
  draft: 'M4 6.500h12M4 10h12M4 13.500h7M14 13l3 3-3 .4z',
};
export const Mark = ({ name, size = 20, filled = false }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" className="mark">
    <path d={MARKS[name]} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={name === 'more' ? 2.4 : 1.5} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Somebody's picture; their initial when there isn't one, or it won't load. */
export function Avatar({ user, size = 40, className = '' }) {
  useMedia();
  const src = user && pic(user.avatar);
  const [failed, setFailed] = useState(null);
  return (
    <span className={'av ' + className} style={{ width: size, height: size, fontSize: size * 0.46 }}>
      {src && failed !== src
        ? <img src={src} alt="" draggable="false" loading="lazy" decoding="async" onError={() => setFailed(src)} />
        : <span aria-hidden="true">{user ? user.name.trim().charAt(0).toUpperCase() : '?'}</span>}
    </span>
  );
}

const MIN = 60000;
export function ago(at, now = Date.now()) {
  const d = Math.max(0, now - at);
  if (d < MIN) return 'now';
  if (d < 60 * MIN) return Math.floor(d / MIN) + 'm';
  if (d < 24 * 60 * MIN) return Math.floor(d / (60 * MIN)) + 'h';
  if (d < 7 * 24 * 60 * MIN) return Math.floor(d / (24 * 60 * MIN)) + 'd';
  const then = new Date(at);
  return then.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: then.getFullYear() === new Date(now).getFullYear() ? undefined : 'numeric' });
}
export const fullDate = (at) => new Date(at).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const When = ({ at }) => <time dateTime={new Date(at).toISOString()} title={fullDate(at)}>{ago(at)}</time>;

/** The day something will arrive, said the way a person would. */
export function dayWords(at, now = Date.now()) {
  const days = Math.round((new Date(at).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 86400000);
  const time = new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  if (days <= 0) return 'today at ' + time;
  if (days === 1) return 'tomorrow at ' + time;
  return 'on ' + new Date(at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

export const count = (n) => (n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'k' : n.toLocaleString('en-GB'));
export const plural = (n, one, many = one + 's') => count(n) + ' ' + (n === 1 ? one : many);
export const firstName = (u) => u.name.trim().split(/\s+/)[0];

export function FollowButton({ user, small = false }) {
  const me = useMe();
  const { asMember } = useUi();
  const on = useLive(() => isFollowing(me && me.id, user.id), [me && me.id, user.id]);
  const back = useLive(() => !!me && isFollowing(user.id, me.id), [me && me.id, user.id]);
  if (me && me.id === user.id) return null;
  return (
    <button
      type="button" className={'btn-follow' + (on ? ' on' : '') + (small ? ' small' : '')} aria-pressed={on}
      aria-label={(on ? 'Unfollow ' : 'Follow ') + user.name}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); asMember('follow ' + firstName(user), () => (isFollowing(me && me.id, user.id) ? unfollow(user.id) : follow(user.id))); }}
    ><span className="t">{on ? 'Following' : (back ? 'Follow back' : 'Follow')}</span></button>
  );
}

/** A person in a list: picture, name, handle, and a line about why they are here. */
export function PersonRow({ user, note, action, size = 44, onGo }) {
  return (
    <div className="person">
      <Link to={paths.person(user)} className="person-go" onClick={onGo}>
        <Avatar user={user} size={size} />
        <span className="person-text">
          <b>{user.name}</b>
          <span>@{user.username}</span>
          {note && <span className="person-note">{note}</span>}
        </span>
      </Link>
      {action === undefined ? <FollowButton user={user} small /> : action}
    </div>
  );
}

/** A small list of things to do, hung from its own button. */
export function MoreMenu({ items, label = 'More', children, className = 'icon-btn', align = 'end', up = false }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const trigger = useRef(null);
  const panel = useRef(null);
  const list = items.filter(Boolean);

  useLayoutEffect(() => {
    if (!open) { setPos(null); return; }
    const r = trigger.current.getBoundingClientRect();
    const w = 224;
    const h = 20 + list.length * 38;
    const above = up || r.bottom + h > window.innerHeight - 8;
    setPos({
      left: Math.max(8, Math.min(align === 'end' ? r.right - w : r.left, window.innerWidth - w - 8)), width: w,
      ...(above ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 }), transformOrigin: above ? 'bottom' : 'top',
    });
  }, [open]);

  useEffect(() => {
    if (!open || !pos) return undefined;
    M.play(panel.current, [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 180 });
    const first = panel.current.querySelector('button, a');
    if (first) first.focus({ preventScroll: true });
    const away = (e) => { if (!panel.current.contains(e.target) && !trigger.current.contains(e.target)) setOpen(false); };
    const shut = () => setOpen(false);
    const key = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); trigger.current.focus(); return; }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const all = Array.from(panel.current.querySelectorAll('button, a'));
      const i = all.indexOf(document.activeElement);
      all[(i + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length].focus();
    };
    window.addEventListener('pointerdown', away, true);
    window.addEventListener('keydown', key, true);
    window.addEventListener('scroll', shut, { passive: true });
    window.addEventListener('resize', shut);
    return () => {
      window.removeEventListener('pointerdown', away, true);
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('scroll', shut);
      window.removeEventListener('resize', shut);
    };
  }, [open, pos]);

  return (
    <>
      <button ref={trigger} type="button" className={className} aria-haspopup="menu" aria-expanded={open} aria-label={children ? undefined : label} title={children ? undefined : label} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen((v) => !v); }}>
        {children || <Mark name="more" />}
      </button>
      {open && pos && createPortal(
        <div ref={panel} className="menu" role="menu" style={pos}>
          {list.map((it) => (it.rule
            ? <hr key={it.key || 'rule'} />
            : <button key={it.label} type="button" role="menuitem" className={it.warn ? 'warn' : ''} onClick={(e) => { e.stopPropagation(); setOpen(false); it.go(); }}>{it.icon}<span>{it.label}</span></button>))}
        </div>, document.body,
      )}
    </>
  );
}

/** What a page says when there is nothing on it yet — and what to do about it. */
export function Empty({ title, children, action, art }) {
  return (
    <div className="empty">
      {art}
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function Tabs({ tabs, value, onChange, label }) {
  const box = useRef(null);
  const onKey = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const i = tabs.findIndex((t) => t.id === value);
    const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    onChange(n.id);
    requestAnimationFrame(() => { const b = box.current && box.current.querySelector('[aria-selected="true"]'); if (b) b.focus(); });
  };
  return (
    <div className="tabs" role="tablist" aria-label={label} ref={box} onKeyDown={onKey}>
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={t.id === value} tabIndex={t.id === value ? 0 : -1} onClick={() => onChange(t.id)}>
          {t.name}{t.n ? <span className="tab-n">{count(t.n)}</span> : null}
        </button>
      ))}
    </div>
  );
}

/** Text with its #tags and @people made into links. */
export function Rich({ text }) {
  return String(text).split(/([#@][\p{L}\p{N}_.]{2,30})/gu).map((part, i) => {
    if (i % 2 === 0) return part;
    const tail = (part.match(/\.+$/) || [''])[0];
    const word = part.slice(1, part.length - tail.length);
    return <span key={i}><Link to={part[0] === '#' ? paths.tag(word) : '/@' + word.toLowerCase()} className="tag-link">{part[0] + word}</Link>{tail}</span>;
  });
}
