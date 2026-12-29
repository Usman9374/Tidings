import { memo } from 'react';
import { Link, paths } from '../app/router';
import { useLive } from '../store/live';
import { userOf } from '../store/accounts';
import { likesOf } from '../store/posts';
import { categoryName } from '../store/templates';
import { usesOf } from '../store/uses';
import { paperOf } from '../letter/styles';
import { excerpt } from '../letter/format';
import { LetterView } from './LetterView';
import { Avatar, plural } from './bits';
import { Pinboard, SaveButton, describe } from './post';

/** A letter on the pinboard. */
export const PostTile = memo(function PostTile({ post, showBy = true }) {
  const by = userOf(post.authorId);
  const n = useLive(() => likesOf(post.id).length, [post.id]);
  if (!by) return null;
  return (
    <div className="tile">
      <Link to={paths.post(post)} className="tile-letter" data-hold={'post/' + post.id} aria-label={describe(post, by)}><LetterView letter={post.letter} label={excerpt(post.letter, 120)} /></Link>
      <SaveButton type="post" id={post.id} className="tile-save" />
      <div className="tile-foot">
        {showBy ? <Link to={paths.person(by)}><Avatar user={by} size={22} /><span>{by.name}</span></Link> : <span className="tile-cap">{post.visibility === 'unlisted' ? 'Unlisted' : (post.caption || excerpt(post.letter, 40))}</span>}
        <span className="tile-n">{n ? plural(n, 'like') : ''}</span>
      </div>
    </div>
  );
});

export const TemplateTile = memo(function TemplateTile({ template: t, showBy = true }) {
  const by = userOf(t.authorId);
  const uses = useLive(() => usesOf('template', t.id), [t.id]);
  if (!by) return null;
  return (
    <div className="tile">
      <Link to={paths.template(t)} className="tile-letter" data-hold={'template/' + t.id} aria-label={t.title + ', a template by ' + by.name}><LetterView letter={t.letter} label={t.title} /></Link>
      <SaveButton type="template" id={t.id} className="tile-save" />
      <div className="tile-words">
        <Link to={paths.template(t)}><b>{t.title}</b></Link>
        <span>{showBy ? by.name : categoryName(t.category)}{uses ? ' · used ' + plural(uses, 'time') : ''}</span>
      </div>
    </div>
  );
});

const postShape = (p) => paperOf(p.letter.medium, p.letter.paperId).aspect;
export const PostBoard = ({ posts, showBy = true, min }) => <Pinboard items={posts} aspect={postShape} min={min} render={(p) => <PostTile key={p.id} post={p} showBy={showBy} />} />;
export const TemplateBoard = ({ templates, showBy = true, min }) => <Pinboard items={templates} aspect={postShape} foot={70} min={min} render={(t) => <TemplateTile key={t.id} template={t} showBy={showBy} />} />;

const mixedShape = (x) => postShape(x.item);
export const MixedBoard = ({ items }) => <Pinboard items={items} aspect={mixedShape} foot={66} render={(x) => (x.type === 'post' ? <PostTile key={x.item.id} post={x.item} /> : <TemplateTile key={x.item.id} template={x.item} />)} />;
