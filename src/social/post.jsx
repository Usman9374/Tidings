import { memo, useEffect, useMemo, useRef, useState } from 'react';
import * as M from '../motion';
import { R } from '../assets';
import { OBJECTS } from '../data';
import { Link, navigate, paths } from '../app/router';
import { Confirm, Dialog, useUi } from '../app/ui';
import { useLive, useMe } from '../store/live';
import { userOf, block, report } from '../store/accounts';
import { likesOf, hasLiked, toggleLike, commentsOf, editPost, deletePost, VISIBILITY, CAPTION_MAX } from '../store/posts';
import { isSaved, toggleSave, collectionsOf, placesOf, togglePlace, makeCollection } from '../store/saves';
import { excerpt, KIND_NAME } from '../letter/format';
import { LetterView } from './LetterView';
import { Avatar, When, MoreMenu, Mark, Rich, count, plural, firstName } from './bits';
import { ShareDialog } from './share';

/** Liking a letter presses its own wax seal beside it. */
export function LikeButton({ post, withCount = true }) {
  const me = useMe();
  const { asMember } = useUi();
  const n = useLive(() => likesOf(post.id).length, [post.id]);
  const on = useLive(() => hasLiked(post.id, me && me.id), [post.id, me && me.id]);
  const wax = useRef(null);
  const seal = post.letter.seal === 'none' ? 'sealFlower' : post.letter.seal;
  const pressed = useRef(false);
  useEffect(() => {
    if (!on || !pressed.current) return;
    pressed.current = false;
    M.play(wax.current, [
      { transform: 'scale(2.1) rotate(-20deg)', opacity: 0 }, { transform: 'scale(.86) rotate(2deg)', opacity: 1, offset: 0.55 },
      { transform: 'scale(1.06)', offset: 0.78 }, { transform: 'none' },
    ], { duration: 520, easing: 'cubic-bezier(.45,0,.3,1)' });
  }, [on]);
  return (
    <button
      type="button" className={'act act-like' + (on ? ' on' : '')} aria-pressed={on} aria-label={on ? 'Unlike' : 'Like'} title={on ? 'Unlike' : 'Like: press a seal'}
      onClick={() => asMember('like this letter', () => { pressed.current = !on; return toggleLike(post.id); })}
    >
      <span className="wax">{<img ref={wax} src={R(OBJECTS[seal].src)} alt="" draggable="false" />}</span>
      {withCount && <span className="n">{n ? count(n) : 'Like'}</span>}
    </button>
  );
}

/** Save it — and, once saved, say where. */
export function SaveButton({ type, id, label = false, className = 'act act-save' }) {
  const me = useMe();
  const { asMember, toast } = useUi();
  const [placing, setPlacing] = useState(false);
  const on = useLive(() => isSaved(me && me.id, type, id), [type, id, me && me.id]);
  return (
    <>
      <button
        type="button" className={className + (on ? ' on' : '')} aria-pressed={on} aria-label={on ? 'Remove from saved' : 'Save'} title={on ? 'Saved' : 'Save'}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); asMember('save this', async () => { if (await toggleSave(type, id)) toast('Saved. Only you can see it.', { label: 'Add to a collection', go: () => setPlacing(true) }); }); }}
      ><Mark name="save" filled={on} />{label && <span className="n">{on ? 'Saved' : 'Save'}</span>}</button>
      {placing && <PlaceDialog type={type} id={id} onClose={() => setPlacing(false)} />}
    </>
  );
}

export function PlaceDialog({ type, id, onClose }) {
  const me = useMe();
  const { sorry } = useUi();
  const [name, setName] = useState('');
  const list = useLive(() => (me ? collectionsOf(me.id) : []), [me && me.id]);
  const inThese = useLive(() => (me ? placesOf(me.id, type, id) : new Set()), [me && me.id, type, id]);
  const add = async (e) => {
    e.preventDefault();
    try { const c = await makeCollection(name); await togglePlace(type, id, c.id); setName(''); } catch (err) { sorry(err); }
  };
  return (
    <Dialog title="Add to a collection" onClose={onClose}>
      <div className="dlg-body">
        {list.map((c) => (
          <label key={c.id} className="tick-row">
            <input type="checkbox" checked={inThese.has(c.id)} onChange={() => togglePlace(type, id, c.id).catch(sorry)} /><span>{c.name}</span>
          </label>
        ))}
        <form className="inline-form" onSubmit={add}>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={list.length ? 'New collection' : 'Name your first collection'} aria-label="New collection" data-autofocus="" />
          <button className="btn-line" disabled={!name.trim()}>Make it</button>
        </form>
      </div>
      <footer className="dlg-foot"><button type="button" className="btn-ink" onClick={onClose}>Done</button></footer>
    </Dialog>
  );
}

function EditDialog({ post, onClose }) {
  const { sorry, toast } = useUi();
  const [caption, setCaption] = useState(post.caption);
  const [visibility, setVisibility] = useState(post.visibility);
  const save = () => editPost(post.id, { caption, visibility }).then(() => { toast('Changed.'); onClose(); }, sorry);
  return (
    <Dialog title="Edit post" onClose={onClose}>
      <div className="dlg-body">
        <label className="lab">Caption<textarea className="field" rows={3} maxLength={CAPTION_MAX} value={caption} onChange={(e) => setCaption(e.target.value)} data-autofocus="" /></label>
        <Visibility value={visibility} onChange={setVisibility} />
        <p className="fine">The letter itself stays as it was posted.</p>
      </div>
      <footer className="dlg-foot"><button type="button" className="btn-quiet" onClick={onClose}>Cancel</button><button type="button" className="btn-ink" onClick={save}>Save</button></footer>
    </Dialog>
  );
}

export function Visibility({ value, onChange }) {
  return (
    <fieldset className="vis">
      <legend>Who can see it</legend>
      {Object.keys(VISIBILITY).map((v) => (
        <label key={v} className={v === value ? 'on' : ''}>
          <input type="radio" name="visibility" checked={v === value} onChange={() => onChange(v)} />
          <Mark name={v === 'public' ? 'globe' : 'link'} />
          <span><b>{VISIBILITY[v].name}</b><small>{VISIBILITY[v].line}</small></span>
        </label>
      ))}
    </fieldset>
  );
}

const REASONS = ['It’s unkind or threatening', 'It shares somebody’s private details', 'It’s spam', 'Something else'];
export function ReportDialog({ type, id, onClose }) {
  const { sorry, toast } = useUi();
  const [why, setWhy] = useState('');
  return (
    <Dialog title="Report" onClose={onClose}>
      <div className="dlg-body">
        <p>What’s wrong with it? The person won’t be told it was you.</p>
        {REASONS.map((r) => <label key={r} className="tick-row"><input type="radio" name="why" checked={why === r} onChange={() => setWhy(r)} /><span>{r}</span></label>)}
      </div>
      <footer className="dlg-foot">
        <button type="button" className="btn-quiet" onClick={onClose}>Cancel</button>
        <button type="button" className="btn-ink" disabled={!why} onClick={() => report(type, id, why).then(() => { toast('Thank you. It’s been noted.'); onClose(); }, sorry)}>Send report</button>
      </footer>
    </Dialog>
  );
}

export function PostMenu({ post, onDeleted }) {
  const me = useMe();
  const { asMember, sorry, toast } = useUi();
  const [open, setOpen] = useState(null);
  const by = userOf(post.authorId);
  const mine = me && me.id === post.authorId;
  const close = () => setOpen(null);
  return (
    <>
      <MoreMenu label="More about this post" items={mine ? [
        { label: 'Edit caption or visibility', go: () => setOpen('edit') },
        { label: 'Delete post', warn: true, go: () => setOpen('delete') },
      ] : [
        { label: 'Write to ' + firstName(by), go: () => navigate(paths.talk(by)) },
        { label: 'Visit ' + firstName(by) + '’s profile', go: () => navigate(paths.person(by)) },
        { rule: true },
        { label: 'Report post', go: () => asMember('report this', () => setOpen('report')) },
        { label: 'Block @' + by.username, warn: true, go: () => asMember('block somebody', () => setOpen('block')) },
      ]} />
      {open === 'edit' && <EditDialog post={post} onClose={close} />}
      {open === 'report' && <ReportDialog type="post" id={post.id} onClose={close} />}
      {open === 'delete' && <Confirm title="Delete this post?" yes="Delete" onClose={close} onYes={() => deletePost(post.id).then(() => { toast('Deleted.'); if (onDeleted) onDeleted(); }, sorry)}>It goes from your profile and the feed, with its likes and comments. This can’t be undone.</Confirm>}
      {open === 'block' && <Confirm title={'Block ' + by.name + '?'} yes="Block" onClose={close} onYes={() => block(by.id).then(() => { toast('Blocked. You won’t see each other here.'); if (onDeleted) onDeleted(); }, sorry)}>You won’t see each other’s letters or be able to write to each other. They won’t be told.</Confirm>}
    </>
  );
}

const about = (l) => {
  const n = l.sheets.length;
  if (n > 1) return n + ' sheets';
  return l.sheets[0].back.trim() ? 'Written on both sides' : null;
};

export const describe = (post, by) => `${KIND_NAME[post.kind] || 'letter'} by ${by.name}: ${excerpt(post.letter, 140)}`;

/** One letter in the feed. The letter is the thing; the rest keeps out of its way. */
export const PostCard = memo(function PostCard({ post, eager = false }) {
  const by = useLive(() => userOf(post.authorId), [post.authorId]);
  const said = useLive(() => commentsOf(post.id), [post.id]);
  const [sharing, setSharing] = useState(false);
  if (!by) return null;
  const last = said[said.length - 1];
  const extra = about(post.letter);
  return (
    <article className={'post' + (post.kind === 'note' ? ' post-note' : '')} aria-label={describe(post, by)}>
      <header className="post-top">
        <Link to={paths.person(by)} className="post-by"><Avatar user={by} size={40} /><span><b>{by.name}</b><small>@{by.username} · <When at={post.createdAt} />{post.visibility === 'unlisted' ? ' · Unlisted' : ''}</small></span></Link>
        <PostMenu post={post} />
      </header>
      <Link to={paths.post(post)} className="post-letter" aria-label={'Read the ' + describe(post, by)}>
        <LetterView letter={post.letter} eager={eager} label={excerpt(post.letter, 200)} />
      </Link>
      <div className="post-acts">
        <LikeButton post={post} />
        <Link to={paths.post(post) + '?say=1'} className="act" aria-label={plural(said.length, 'comment')} title="Comment"><Mark name="comment" /><span className="n">{said.length ? count(said.length) : 'Comment'}</span></Link>
        <button type="button" className="act" onClick={() => setSharing(true)} aria-label="Share" title="Share"><Mark name="share" /><span className="n">Share</span></button>
        {extra && <Link to={paths.post(post)} className="post-extra">{extra}</Link>}
        <SaveButton type="post" id={post.id} />
      </div>
      {post.caption && <p className="post-cap"><Rich text={post.caption} /></p>}
      {last && (
        <Link to={paths.post(post)} className="post-said">
          <b>{userOf(last.authorId).username}</b> {last.text}
          {said.length > 1 && <span> · {plural(said.length - 1, 'more comment')}</span>}
        </Link>
      )}
      {sharing && <ShareDialog post={post} onClose={() => setSharing(false)} />}
    </article>
  );
});

/** Letters pinned up at their own shapes, in columns kept about the same length. */
export function Pinboard({ items, render, aspect, min = 230, gap = 26, foot = 56 }) {
  const box = useRef(null);
  const [cols, setCols] = useState(0);
  useEffect(() => {
    const el = box.current;
    const fit = () => setCols(Math.max(2, Math.floor((el.clientWidth + gap) / (min + gap))));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [min, gap]);
  const lanes = useMemo(() => {
    const out = Array.from({ length: cols }, () => ({ h: 0, items: [] }));
    if (cols) items.forEach((it) => { const lane = out.reduce((a, b) => (b.h < a.h - 0.01 ? b : a)); lane.items.push(it); lane.h += aspect(it) + foot / min; });
    return out;
  }, [items, cols, aspect, foot, min]);
  return (
    <div className="pins" ref={box} style={{ gap }}>
      {lanes.map((lane, i) => <div key={i} className="lane" style={{ gap }}>{lane.items.map(render)}</div>)}
    </div>
  );
}
