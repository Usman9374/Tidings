import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as M from '../motion';
import { sceneStyle } from '../scenes';
import { Link, goBack, isHeld, navigate, pageUnder, paths } from '../app/router';
import { beginFromPost, beginFromTemplate } from '../app/desk';
import { Confirm, useUi } from '../app/ui';
import { useLive, useMe } from '../store/live';
import { userOf } from '../store/accounts';
import { postOf, commentsOf, comment, deleteComment, COMMENT_MAX } from '../store/posts';
import { templateOf, categoryName, deleteTemplate } from '../store/templates';
import { usesOf } from '../store/uses';
import { KIND_NAME } from '../letter/format';
import Reader from './Reader';
import { EnvelopeView } from './LetterView';
import { ShareDialog } from './share';
import { LikeButton, PostMenu, ReportDialog, SaveButton } from './post';
import { Avatar, Empty, Mark, MoreMenu, Rich, When, count, plural } from './bits';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled])';

function parse(at) {
  if (!isHeld(at)) return null;
  const [path, query] = at.split('?');
  const [kind, id] = path.split('/').filter(Boolean);
  return { kind: kind === 'p' ? 'post' : 'template', id: decodeURIComponent(id), query: new URLSearchParams(query) };
}

/** Whatever is in your hands: a letter or a template, picked up off the page you are on. */
export default function Held({ at }) {
  const now = parse(at);
  const last = useRef(null);
  const [, again] = useState(0);
  if (now) last.current = now;
  const it = last.current;
  const gone = useCallback(() => { last.current = null; again((n) => n + 1); }, []);
  if (!it) return null;
  return <Lifted key={it.kind + '/' + it.id} it={it} leaving={!now} onGone={gone} />;
}

// The copy of it that lies on the page, if one can be seen from here.
const lying = (it) => Array.from(document.querySelectorAll(`[data-hold="${CSS.escape(it.kind + '/' + it.id)}"]`)).find((el) => {
  const r = el.getBoundingClientRect();
  return r.width && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
});

function Lifted({ it, leaving, onGone }) {
  const box = useRef(null);
  const stage = useRef(null);
  const dark = useRef(null);
  const [source, setSource] = useState(null);
  const from = useRef(null);
  const veil = useRef(null);
  const taken = useRef(false);
  const close = useCallback(() => { if (!taken.current) goBack('/'); }, []);
  // made yours: it is turned over, and comes down on the desk as your own
  const take = useCallback(async (begin) => {
    if (taken.current) return;
    taken.current = true;
    box.current.querySelectorAll('[data-part]').forEach((n) => M.play(n, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease', fill: 'forwards' }));
    await Promise.all([M.turnAway(stage.current, veil.current), import('../pages/Write')]);
    try { begin(); } catch (err) {
      taken.current = false;
      [stage.current, veil.current, ...box.current.querySelectorAll('[data-part]')].forEach(M.reset);
      throw err;
    }
  }, []);

  // off the page and into your hands
  useLayoutEffect(() => {
    from.current = { page: pageUnder(), focus: document.activeElement };
    const el = lying(it);
    const parts = box.current.querySelectorAll('[data-part]');
    M.play(dark.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease' });
    if (stage.current) {
      if (el) { M.carry(stage.current, M.poseOf(el)); setSource(el); el.setAttribute('data-up', ''); } else M.drop(stage.current, 0, { persp: 1400, duration: 800 });
    }
    M.stagger(parts, M.rise, { y: 16, delay: 180, gap: 60, duration: 460 });
    box.current.focus({ preventScroll: true });
    return () => { if (el) el.removeAttribute('data-up'); };
  }, []);

  // and back where it was
  useLayoutEffect(() => {
    if (!leaving) return undefined;
    if (taken.current) { onGone(); return undefined; }
    let live = true;
    const stayed = pageUnder() === from.current.page;
    const el = stayed && (source && source.isConnected ? source : lying(it));
    const fade = (n, ms) => M.play(n, [{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease', fill: 'forwards' });
    const acts = [fade(dark.current, stayed ? 460 : 240)];
    box.current.querySelectorAll('[data-part]').forEach((n) => acts.push(fade(n, 160)));
    if (stage.current) acts.push(el ? M.carry(stage.current, M.poseOf(el), { back: true }) : fade(stage.current, 240));
    Promise.all(acts.map(M.done)).then(() => {
      if (!live) return;
      if (source) source.removeAttribute('data-up');
      const f = el || from.current.focus;
      if (stayed && f && f.isConnected && f.focus) f.focus({ preventScroll: true });
      onGone();
    });
    return () => { live = false; [dark.current, stage.current].forEach(M.reset); };
  }, [leaving]);

  useEffect(() => {
    if (leaving) return undefined;
    const key = (e) => {
      if (document.querySelector('.dlg, .menu')) return; // something is over it
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab') return;
      const list = Array.from(box.current.querySelectorAll(FOCUSABLE)).filter((x) => x.offsetParent);
      const [a, z] = [list[0], list[list.length - 1]];
      if (e.shiftKey && (document.activeElement === a || document.activeElement === box.current)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener('keydown', key);
    const was = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = was; };
  }, [leaving]);

  const What = it.kind === 'post' ? HeldPost : HeldTemplate;
  // a press on the dark, rather than on anything, puts it back
  const outside = (e) => { if (e.target.closest('[data-solid]')) return; close(); };
  return (
    <div className={'held' + (leaving ? ' leaving' : '')} ref={box} role="dialog" aria-modal="true" aria-label={it.kind === 'post' ? 'A letter' : 'A template'} tabIndex={-1}>
      <div className="held-dark" ref={dark} />
      <div className="held-veil scene" style={sceneStyle()} ref={veil} />
      <div className="held-in" onClick={outside}>
        <What it={it} stage={stage} close={close} take={take} />
      </div>
      <button type="button" className="held-shut" data-part="" onClick={close} aria-label="Put it back"><Mark name="cross" size={22} /></button>
    </div>
  );
}

const Missing = ({ title, children, close }) => <div className="held-card" data-solid="" data-part=""><Empty title={title} action={<button type="button" className="btn-ink" onClick={close}>Back to the wall</button>}>{children}</Empty></div>;

/** Who made it, on a tag above the paper. */
function Maker({ by, small, children }) {
  return (
    <header className="held-by" data-solid="" data-part="">
      <Link to={paths.person(by)}><Avatar user={by} size={46} /><span><b>{by.username}</b><small>{small}</small></span></Link>
      {children}
    </header>
  );
}

function HeldPost({ it, stage, close, take }) {
  const { id, query } = it;
  const me = useMe();
  const { asMember, sorry, toast } = useUi();
  const post = useLive(() => postOf(id, me && me.id), [id, me && me.id]);
  const said = useLive(() => commentsOf(id), [id, me && me.id]);
  const uses = useLive(() => usesOf('post', id), [id]);
  const [text, setText] = useState('');
  const [sharing, setSharing] = useState(query.get('new') === 'link');
  const field = useRef(null);
  if (!post) return <Missing title="This letter isn’t here" close={close}>It may have been taken down, or the link may be missing a letter or two.</Missing>;
  const by = userOf(post.authorId);
  const mine = me && me.id === by.id;
  const kind = KIND_NAME[post.kind] || 'letter';
  const send = (e) => {
    e.preventDefault();
    const t = text.trim();
    if (t) asMember('comment', () => comment(id, t).then(() => setText('')));
  };
  const use = () => take(() => { if (beginFromPost(id)) toast('Your other letter is in Drafts.'); }).catch(sorry);
  return (
    <>
      <Maker by={by} small={<><When at={post.createdAt} />{post.visibility === 'unlisted' ? ' · Unlisted' : ''}</>}><PostMenu post={post} onDeleted={close} /></Maker>
      <div className="held-letter"><Reader letter={post.letter} at={post.createdAt} stageRef={stage} title={`${kind.charAt(0).toUpperCase() + kind.slice(1)} by ${by.name}`} /></div>
      <section className="held-card" data-solid="" data-part="" aria-label="About this letter">
        <div className="held-do">
          <button type="button" className="btn-ink held-use" onClick={use}><Mark name="write" size={18} />Make this design yours</button>
          <div className="held-acts">
            <LikeButton post={post} />
            <button type="button" className="act" onClick={() => field.current.focus()} aria-label={plural(said.length, 'comment') + '. Write one'} title="Comment"><Mark name="comment" /><span className="n">{said.length ? count(said.length) : 'Comment'}</span></button>
            <SaveButton type="post" id={id} label />
            <button type="button" className="act" onClick={() => setSharing(true)}><Mark name="share" /><span className="n">Share</span></button>
          </div>
        </div>
        {post.caption && <p className="held-cap"><Rich text={post.caption} /></p>}
        {uses > 0 && <p className="fine">{plural(uses, 'person', 'people')} made this design their own.</p>}
        {post.visibility === 'unlisted' && <p className="fine unl"><Mark name="link" size={15} />Unlisted. Only people with the link can read it.</p>}
        <h2>{said.length ? plural(said.length, 'comment') : 'Comments'}</h2>
        <ul className="comments">
          {said.map((c) => { const u = userOf(c.authorId); return (
            <li key={c.id}><Link to={paths.person(u)} tabIndex={-1} aria-hidden="true"><Avatar user={u} size={34} /></Link><div><p><Link to={paths.person(u)}><b>{u.username}</b></Link> <Rich text={c.text} /></p><small><When at={c.at} />{me && (c.authorId === me.id || mine) && <button type="button" onClick={() => deleteComment(c.id).catch(sorry)}>Delete</button>}{me && c.authorId !== me.id && <button type="button" onClick={() => { setText((t) => (t.includes('@' + u.username) ? t : '@' + u.username + ' ' + t)); field.current.focus(); }}>Reply</button>}</small></div></li>
          ); })}
          {!said.length && <li className="fine">Nobody has said anything yet.</li>}
        </ul>
        <form className="say" onSubmit={send}>
          <Avatar user={me || { name: '?' }} size={34} />
          <textarea ref={field} rows={1} className="field" value={text} maxLength={COMMENT_MAX} onChange={(e) => setText(e.target.value)} placeholder="Say something kind" aria-label="Your comment" onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e); }} />
          <button className="btn-line" disabled={!text.trim()}>Post</button>
        </form>
      </section>
      {sharing && <ShareDialog post={post} fresh={query.get('new') === 'link'} onClose={() => setSharing(false)} />}
    </>
  );
}

function HeldTemplate({ it, stage, close, take }) {
  const { id } = it;
  const me = useMe();
  const { asMember, sorry, toast } = useUi();
  const [dialog, setDialog] = useState(null);
  const t = useLive(() => templateOf(id, me && me.id), [id, me && me.id]);
  const uses = useLive(() => usesOf('template', id), [id]);
  if (!t) return <Missing title="This template isn’t here" close={close}>Its maker may have taken it down.</Missing>;
  const by = userOf(t.authorId);
  const mine = me && me.id === by.id;
  const use = () => take(() => { if (beginFromTemplate(id)) toast('Your other letter is in Drafts.'); }).catch(sorry);
  return (
    <>
      <Maker by={by} small="A template to write on">
        <MoreMenu label="More about this template" items={mine ? [{ label: 'Take it down', warn: true, go: () => setDialog('delete') }] : [{ label: 'Report', go: () => asMember('report this', () => setDialog('report')) }]} />
      </Maker>
      <div className="held-letter"><Reader letter={t.letter} at={t.createdAt} stageRef={stage} title={t.title} /></div>
      <section className="held-card" data-solid="" data-part="" aria-label="About this template">
        <div className="held-do">
          <button type="button" className="btn-ink held-use" onClick={use}><Mark name="write" size={18} />Make this design yours</button>
          <div className="held-acts"><SaveButton type="template" id={id} label /></div>
        </div>
        <h2 className="held-title">{t.title}</h2>
        {t.about && <p className="held-cap">{t.about}</p>}
        <p className="fine"><Link to={paths.templates(t.category)} className="tag-link">{categoryName(t.category)}</Link>{uses ? ' · Used ' + plural(uses, 'time') : ''}</p>
        {t.letter.envId !== 'none' && t.letter.medium !== 'diary' && <div className="held-env"><div><EnvelopeView letter={t.letter} /></div><p className="fine">Comes with its own envelope and seal.</p></div>}
      </section>
      {dialog === 'report' && <ReportDialog type="template" id={id} onClose={() => setDialog(null)} />}
      {dialog === 'delete' && <Confirm title="Take this template down?" yes="Take it down" onClose={() => setDialog(null)} onYes={() => deleteTemplate(id).then(() => { toast('Taken down.'); navigate(paths.person(by, 'templates'), { replace: true }); }, sorry)}>Letters people have already written on it stay as they are.</Confirm>}
    </>
  );
}
