import { useMemo, useState } from 'react';
import { Dialog, useUi } from '../app/ui';
import { paths } from '../app/router';
import { useLive, useMe } from '../store/live';
import { db } from '../store/db';
import { userOf, followingOf, suggestPeople, isBlocked } from '../store/accounts';
import { sendNote, inboxOf } from '../store/mail';
import { plain } from '../store/search';
import { Avatar, Mark, firstName } from './bits';

/** Find somebody: the people you know first, then everybody. */
export function PeoplePicker({ onPick, chosen = null, autoFocus = false, label = 'Search people' }) {
  const me = useMe();
  const [q, setQ] = useState('');
  const people = useLive(() => {
    const id = me && me.id;
    const near = id ? inboxOf(id).map((c) => c.other).concat(followingOf(id)) : [];
    const all = Array.from(new Map(near.concat(suggestPeople(id, 60).map((s) => s.user), db.all('users')).map((u) => [u.id, u])).values())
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

export function ShareDialog({ post, onClose, fresh = false }) {
  const { toast, sorry, asMember } = useUi();
  const [sent, setSent] = useState([]);
  const url = window.location.origin + paths.post(post);
  const by = userOf(post.authorId);
  const words = useMemo(() => encodeURIComponent('A letter by ' + by.name + ' on Tidings: ' + url), [url]);
  const send = (u) => asMember('send this to somebody', async () => {
    await sendNote(u.id, 'Have you read this one? ' + url);
    setSent((s) => s.concat(u.id));
    toast('Sent to ' + firstName(u) + '.');
  });
  return (
    <Dialog title={fresh ? 'Your link is ready' : 'Share'} onClose={onClose}>
      <div className="dlg-body">
        {post.visibility === 'unlisted' && <p className="fine">Unlisted: anyone you give this link to can read it, and nobody else will come across it.</p>}
        <div className="link-row"><input className="field" readOnly value={url} aria-label="Link" onFocus={(e) => e.target.select()} /><button type="button" className="btn-ink" onClick={async () => toast((await copyText(url)) ? 'Link copied.' : 'Couldn’t copy. Select the link and copy it yourself.')}>Copy</button></div>
        <div className="share-out">
          <a href={'https://wa.me/?text=' + words} target="_blank" rel="noreferrer">WhatsApp</a>
          <a href={'mailto:?subject=' + encodeURIComponent('A letter for you') + '&body=' + words}>Mail</a>
          <a href={'sms:?&body=' + words}>Messages</a>
        </div>
        <h3>Send it to somebody here</h3>
        <PeoplePicker onPick={(u) => { if (!sent.includes(u.id)) send(u); }} />
      </div>
    </Dialog>
  );
}
