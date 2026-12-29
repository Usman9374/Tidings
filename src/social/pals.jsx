// Tidings — people you write to, and people you might.

import { Link, paths } from '../app/router';
import { wouldAsk } from '../store/mail';
import { excerpt } from '../letter/format';
import { LetterView, EnvelopeView } from './LetterView';
import { useWriteTo } from './post';
import { Avatar, Mark, firstName, plural } from './bits';

/** Somebody to write to, shown by what they have written. */
export function PalCard({ id, user, posts, reason, go = null }) {
  const writeTo = useWriteTo();
  return (
    <article className="pal">
      <div className="pal-letters">
        {posts.map((p) => <Link key={p.id} to={paths.post(p)} data-hold={'post/' + p.id} aria-label={'Read: ' + excerpt(p.letter, 80)}><LetterView letter={p.letter} /></Link>)}
        {!posts.length && <span className="fine">No letters on show yet.</span>}
      </div>
      <div className="pal-who">
        <Link to={paths.person(user)}><Avatar user={user} size={56} /><span><b>{user.name}</b><small>{user.location || '@' + user.username}</small></span></Link>
        <p>{user.bio}</p>
        <span className="label label-butter">{reason}</span>
        <button type="button" className="btn-ink" onClick={() => (go ? go(user) : writeTo(user))}><Mark name="write" size={17} />Write {firstName(user)} a first letter</button>
        {id && wouldAsk(id, user.id) && <small className="fine">It arrives as a letter request.</small>}
      </div>
    </article>
  );
}

/** Everything between you and one person, tied up with ribbon. */
export function Bundle({ entry, i = 0 }) {
  const { other, letters, sealed, waiting, penPals } = entry;
  const top = letters.slice(-3);
  const line = sealed ? plural(sealed, 'letter') + ' to open' : waiting ? 'Waiting for an answer' : letters.some((l) => !l.deliveredAt) ? 'One on its way' : penPals ? 'Pen pals' : letters[0].deliveredAt && letters.every((l) => l.toId === other.id) ? 'Yours to them, so far' : 'Theirs to you, so far';
  return (
    <Link to={paths.talk(other)} className={'bundle' + (sealed ? ' has-new' : '')} style={{ '--i': i }} aria-label={`Letters with ${other.name}: ${plural(letters.length, 'letter')}. ${line}.`}>
      <span className="bundle-stack">
        {top.map((l, k) => <span key={l.id} className="bundle-env" style={{ '--k': k - (top.length - 1) }}><EnvelopeView letter={l.letter} at={l.sentAt} to={{ name: l.toId === other.id ? other.name : 'You' }} /></span>)}
        <i className="ribbon" aria-hidden="true" /><img className="ribbon-bow" src="/assets/wall/shared/bow.svg" alt="" />
      </span>
      <span className="bundle-tag"><Avatar user={other} size={44} /><span><b>{other.name}</b><small>{plural(letters.length, 'letter')}</small></span></span>
      <span className={'label ' + (sealed ? 'label-rasp' : 'label-butter')}>{line}</span>
    </Link>
  );
}
