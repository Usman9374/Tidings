import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, goBack, paths, useRoute } from '../app/router';
import { beginLetter } from '../app/desk';
import { useUi } from '../app/ui';
import { useLive, useMe } from '../store/live';
import { userOf } from '../store/accounts';
import { postOf, commentsOf, comment, deleteComment, postsBy, likesOf, COMMENT_MAX } from '../store/posts';
import { KIND_NAME } from '../letter/format';
import Reader from '../social/Reader';
import { ShareDialog } from '../social/share';
import { LikeButton, PostMenu, SaveButton } from '../social/post';
import { PostBoard } from '../social/tiles';
import { Avatar, Empty, FollowButton, Mark, Rich, When, firstName, plural } from '../social/bits';

export default function Post({ id }) {
  const me = useMe();
  const { query } = useRoute();
  const { asMember, sorry, toast } = useUi();
  const post = useLive(() => postOf(id, me && me.id), [id, me && me.id]);
  const said = useLive(() => commentsOf(id), [id, me && me.id]);
  const likes = useLive(() => likesOf(id).map((l) => userOf(l.userId)).filter(Boolean).sort((a, b) => (me && b.id === me.id ? 1 : 0) - (me && a.id === me.id ? 1 : 0)), [id, me && me.id]);
  const more = useLive(() => (post ? postsBy(post.authorId, me && me.id).filter((p) => p.id !== id && p.visibility === 'public').slice(0, 8) : []), [id, me && me.id]);
  const [text, setText] = useState('');
  const [sharing, setSharing] = useState(query.get('new') === 'link');
  const box = useRef(null);
  const say = query.get('say');
  useEffect(() => { if (say && box.current) box.current.focus({ preventScroll: window.innerWidth > 900 }); }, [say]);
  const morePosts = useMemo(() => more, [id]);

  if (!post) return <Empty title="This letter isn’t here" action={<Link to="/" className="btn-ink">Go home</Link>}>It may have been taken down, or the link may be missing a letter or two.</Empty>;
  const by = userOf(post.authorId);
  const mine = me && me.id === by.id;
  const kind = KIND_NAME[post.kind] || 'letter';
  const send = (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    asMember('comment', () => comment(id, t).then(() => setText('')));
  };
  return (
    <div className="page post-page">
      <button type="button" className="btn-quiet page-back" onClick={() => goBack('/')}><Mark name="back" size={18} />Back</button>
      <div className="post-split">
        <Reader key={id} letter={post.letter} title={`${kind.charAt(0).toUpperCase() + kind.slice(1)} by ${by.name}`} />
        <section className="post-talk" aria-label="About this letter">
          <header>
            <Link to={paths.person(by)} className="post-by"><Avatar user={by} size={46} /><span><b>{by.name}</b><small>@{by.username} · <When at={post.createdAt} /></small></span></Link>
            <FollowButton user={by} small /><PostMenu post={post} onDeleted={() => goBack('/')} />
          </header>
          {post.visibility === 'unlisted' && <p className="fine unl"><Mark name="link" size={15} />Unlisted. Only people with the link can read it.</p>}
          {post.caption && <p className="post-cap"><Rich text={post.caption} /></p>}
          <div className="post-acts">
            <LikeButton post={post} /><button type="button" className="act" onClick={() => setSharing(true)}><Mark name="share" /><span className="n">Share</span></button><SaveButton type="post" id={id} label />
          </div>
          {likes.length > 0 && <p className="fine liked">{likes.slice(0, 3).map((u) => <Avatar key={u.id} user={u} size={22} />)}<span>Liked by {me && likes[0].id === me.id ? 'you' : <Link to={paths.person(likes[0])}>{firstName(likes[0])}</Link>}{likes.length > 1 ? ` and ${plural(likes.length - 1, 'other')}` : ''}</span></p>}
          {!mine && <button type="button" className="btn-line btn-block" onClick={() => asMember('write to ' + firstName(by), () => { if (beginLetter({ to: by.id })) toast('Your other letter is in Drafts.'); })}><Mark name="write" size={17} />Write to {firstName(by)}</button>}
          <h2>{said.length ? plural(said.length, 'comment') : 'Comments'}</h2>
          <ul className="comments">
            {said.map((c) => { const u = userOf(c.authorId); return (
              <li key={c.id}><Link to={paths.person(u)} tabIndex={-1} aria-hidden="true"><Avatar user={u} size={32} /></Link><div><p><Link to={paths.person(u)}><b>{u.username}</b></Link> <Rich text={c.text} /></p><small><When at={c.at} />{me && (c.authorId === me.id || mine) && <button type="button" onClick={() => deleteComment(c.id).catch(sorry)}>Delete</button>}{me && c.authorId !== me.id && <button type="button" onClick={() => { setText((t) => (t.includes('@' + u.username) ? t : '@' + u.username + ' ' + t)); box.current.focus(); }}>Reply</button>}</small></div></li>
            ); })}
            {!said.length && <li className="fine">Nobody has said anything yet.</li>}
          </ul>
          <form className="say" onSubmit={send}>
            <Avatar user={me || { name: '?' }} size={32} />
            <textarea ref={box} rows={1} className="field" value={text} maxLength={COMMENT_MAX} onChange={(e) => setText(e.target.value)} placeholder="Say something kind" aria-label="Your comment" onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e); }} />
            <button className="btn-ink" disabled={!text.trim()}>Post</button>
          </form>
        </section>
      </div>
      {morePosts.length > 0 && <section className="band"><header><h2>More from {firstName(by)}</h2><Link to={paths.person(by)}>See all</Link></header><PostBoard posts={morePosts} showBy={false} /></section>}
      {sharing && <ShareDialog post={post} fresh={query.get('new') === 'link'} onClose={() => setSharing(false)} />}
    </div>
  );
}
