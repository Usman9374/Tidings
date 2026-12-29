import { useState } from 'react';
import { Dialog, useUi } from '../app/ui';
import { paths } from '../app/router';
import { useLive, useMe } from '../store/live';
import { db } from '../store/db';
import { userOf, isBlocked } from '../store/accounts';
import { mailOf } from '../store/mail';
import { suggestPenPals } from '../store/penpals';
import { plain } from '../store/search';
import { Avatar, Mark } from './bits';

/** Find somebody: the people you write to first, then everybody. */
export function PeoplePicker({ onPick, chosen = null, autoFocus = false, label = 'Search people' }) {
  const me = useMe();
  const [q, setQ] = useState('');
  const people = useLive(() => {
    const id = me && me.id;
    const near = id ? mailOf(id).map((c) => c.other) : [];
    const all = Array.from(new Map(near.concat(suggestPenPals(id, 60).map((s) => s.user), db.all('users')).map((u) => [u.id, u])).values())
      .filter((u) => u.id !== id && !u.official && !isBlocked(id, u.id));
    const w = plain(q).replace(/^@/, '').trim();
    return (w ? all.filter((u) => plain(u.name).split(' ').some((n) => n.startsWith(w)) || plain(u.name).startsWith(w) || u.username.includes(w)) : all).slice(0, w ? 20 : 12);
  }, [q, me && me.id]);
  return (
    <div className="picker">
      <div className="search-box"><Mark name="explore" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or @username" aria-label={label} data-autofocus={autoFocus ? '' : undefined} /></div>
      <div className="picker-list" role="listbox" aria-label="People">
        {people.map((u) => (
          <button key={u.id} type="button" role="option" aria-selected={chosen === u.id} className={chosen === u.id ? 'on' : ''} onClick={() => onPick(u)}>
            <Avatar user={u} size={36} /><span><b>{u.name}</b><small>@{u.username}</small></span>{chosen === u.id && <Mark name="check" size={18} />}
          </button>
        ))}
        {!people.length && <p className="fine">Nobody here by that name.</p>}
      </div>
    </div>
  );
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (err) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;top:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
}

/** A letter leaves here as a link, or through whatever the device shares with. */
export function ShareDialog({ post, onClose, fresh = false }) {
  const { toast } = useUi();
  const url = window.location.origin + paths.post(post);
  const line = 'A letter by ' + userOf(post.authorId).name + ' on Tidings';
  const words = encodeURIComponent(line + ': ' + url);
  const out = () => navigator.share({ title: 'Tidings', text: line, url }).catch(() => { /* they changed their mind */ });
  return (
    <Dialog title={fresh ? 'Your link is ready' : 'Share this letter'} onClose={onClose}>
      <div className="dlg-body">
        {post.visibility === 'unlisted' && <p className="fine">Unlisted: anyone you give this link to can read it, and nobody else will come across it.</p>}
        <div className="link-row"><input className="field" readOnly value={url} aria-label="Link" onFocus={(e) => e.target.select()} /><button type="button" className="btn-ink" onClick={async () => toast((await copyText(url)) ? 'Link copied.' : 'Couldn’t copy. Select the link and copy it yourself.')}>Copy</button></div>
        <div className="share-out">
          <a className="btn-line" href={'https://wa.me/?text=' + words} target="_blank" rel="noreferrer">WhatsApp</a>
          <a className="btn-line" href={'mailto:?subject=' + encodeURIComponent('A letter for you') + '&body=' + words}>Email</a>
          <a className="btn-line" href={'sms:?&body=' + words}>Text</a>
          {typeof navigator.share === 'function' && <button type="button" className="btn-line" onClick={out}>More ways</button>}
        </div>
      </div>
    </Dialog>
  );
}
