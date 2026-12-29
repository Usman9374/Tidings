import { useState } from 'react';
import { Link, navigate, paths } from '../app/router';
import { openDesk } from '../app/desk';
import { Confirm, useUi } from '../app/ui';
import { useLive, useMe } from '../store/live';
import { userByName, hasBlocked, isBlocked, block, unblock } from '../store/accounts';
import { postsBy } from '../store/posts';
import { templatesFor } from '../store/templates';
import { savedItems, collectionsOf, makeCollection, deleteCollection } from '../store/saves';
import { mailOf, writingProblem } from '../store/mail';
import { arePenPals } from '../store/penpals';
import { unreadActivity } from '../store/activity';
import { paperOf } from '../letter/styles';
import { fontById } from '../fonts';
import { Avatar, Empty, Mark, MoreMenu, Tabs, firstName } from '../social/bits';
import { ReportDialog, useWriteTo } from '../social/post';
import { copyText } from '../social/share';
import { Bundle } from '../social/pals';
import News from '../social/news';
import { PostBoard, TemplateBoard, MixedBoard } from '../social/tiles';

/** What somebody reaches for most, from the letters they have on show. */
function habits(posts) {
  const top = (of) => { const n = new Map(); posts.forEach((p) => { const v = of(p.letter); n.set(v, (n.get(v) || 0) + 1); }); return Array.from(n).sort((a, b) => b[1] - a[1])[0][0]; };
  return posts.length ? { paper: top((l) => paperOf(l.medium, l.paperId).label), hand: fontById(top((l) => l.fontId)) } : null;
}

/** Somebody's corner of the shop: who they are, and what they have on show. */
export default function Profile({ username, tab: raw }) {
  const me = useMe();
  const id = me && me.id;
  const { asMember, toast, sorry } = useUi();
  const writeTo = useWriteTo();
  const user = useLive(() => userByName(username), [username]);
  const [dialog, setDialog] = useState(null);
  const posts = useLive(() => (user ? postsBy(user.id, id) : []), [user && user.id, id]);
  const templates = useLive(() => (user ? templatesFor(id, { by: user.id, sort: 'new' }) : []), [user && user.id, id]);
  const mineBlock = useLive(() => !!user && hasBlocked(id, user.id), [user && user.id, id]);
  const theirs = useLive(() => !!user && !mineBlock && isBlocked(id, user.id), [user && user.id, id, mineBlock]);
  const pals = useLive(() => !!user && arePenPals(id, user.id), [user && user.id, id]);
  const news = useLive(() => (user && id === user.id ? unreadActivity(id) : 0), [user && user.id, id]);
  const cannot = useLive(() => (user && id && id !== user.id ? writingProblem(id, user.id) : null), [user && user.id, id]);

  if (!user || theirs) return <Empty as="h1" title="Nobody at this address" action={<Link to={paths.penpals()} className="btn-ink">Find a pen pal</Link>}>There’s no @{username} on Tidings. They may have changed their name.</Empty>;
  const mine = id === user.id;
  if (mineBlock) {
    return (
      <Empty as="h1" title={'You’ve blocked @' + user.username} action={<button type="button" className="btn-ink" onClick={() => unblock(user.id).then(() => toast('Unblocked.'), sorry)}>Unblock</button>}>You won’t see each other’s letters, and neither of you can write to the other.</Empty>
    );
  }
  const letters = posts.filter((p) => p.letter.medium !== 'postcard');
  const cards = posts.filter((p) => p.letter.medium === 'postcard');
  const tabs = [{ id: 'letters', name: 'Letters', n: letters.length }, { id: 'postcards', name: 'Postcards', n: cards.length }, { id: 'templates', name: 'Templates', n: templates.length }]
    .concat(mine ? [{ id: 'activity', name: 'Activity', n: news, hot: true }, { id: 'penpals', name: 'Pen pals' }, { id: 'saved', name: 'Saved' }] : []);
  const tab = tabs.some((t) => t.id === raw) ? raw : 'letters';
  const first = firstName(user);
  const likes = habits(posts);
  const link = (said) => copyText(window.location.origin + paths.person(user)).then((ok) => toast(ok ? said : 'Couldn’t copy the link.'));

  return (
    <div className="page profile">
      <header className="pro">
        <span className="pro-stamp"><span><Avatar user={user} size={150} /></span></span>
        <div className="pro-words">
          <h1>{user.name}</h1>
          <p className="pro-at">@{user.username}{user.location ? ' · ' + user.location : ''}{pals && <span className="label label-rasp">Your pen pal</span>}</p>
          {user.bio && <p className="pro-bio">{user.bio}</p>}
          <div className="pro-acts">
            {mine ? (
              <><Link to="/settings" className="btn-line">Edit profile</Link><button type="button" className="btn-line" onClick={() => link('Link to your profile copied.')}>Share profile</button></>
            ) : (
              <>
                {!user.official && !cannot && <button type="button" className="btn-ink" onClick={() => writeTo(user)}><Mark name="write" size={17} />{pals ? 'Write a letter' : 'Write a first letter'}</button>}
                {id && mailOf(id).some((x) => x.other.id === user.id) && <Link to={paths.talk(user)} className="btn-line">Your letters</Link>}
                <MoreMenu items={[
                  { label: 'Copy link to profile', go: () => link('Link copied.') },
                  { label: 'Report', go: () => asMember('report somebody', () => setDialog('report')) },
                  { label: 'Block', warn: true, go: () => asMember('block somebody', () => setDialog('block')) },
                ]} />
              </>
            )}
          </div>
          {cannot && !user.official && <p className="fine pro-cannot">{cannot}</p>}
        </div>
        {(likes || user.joinedAt) && (
          <dl className="pro-card">
            {likes && <><dt>Usual paper</dt><dd>{likes.paper.charAt(0).toUpperCase() + likes.paper.slice(1)}</dd><dt>Usual hand</dt><dd style={{ fontFamily: likes.hand.family }}>{likes.hand.label}</dd></>}
            {user.joinedAt && <><dt>Here since</dt><dd>{new Date(user.joinedAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</dd></>}
          </dl>
        )}
      </header>

      <Tabs label={user.name + '’s corner'} value={tab} onChange={(t) => navigate(paths.person(user, t === 'letters' ? '' : t), { replace: true })} tabs={tabs} />
      <div className="pro-sheet">
        {tab === 'letters' && (letters.length ? <PostBoard posts={letters} showBy={false} /> : <Nothing mine={mine} first={first} what="letters" />)}
        {tab === 'postcards' && (cards.length ? <PostBoard posts={cards} showBy={false} min={280} /> : <Nothing mine={mine} first={first} what="postcards" />)}
        {tab === 'templates' && (templates.length ? <TemplateBoard templates={templates} showBy={false} /> : <Nothing mine={mine} first={first} what="templates" />)}
        {tab === 'activity' && mine && <News me={me} />}
        {tab === 'penpals' && mine && <Pals me={me} />}
        {tab === 'saved' && mine && <Saved me={me} />}
      </div>

      {dialog === 'report' && <ReportDialog type="user" id={user.id} onClose={() => setDialog(null)} />}
      {dialog === 'block' && <Confirm title={'Block ' + user.name + '?'} yes="Block" onClose={() => setDialog(null)} onYes={() => block(user.id).catch(sorry)}>You won’t see each other’s letters or be able to write to each other. They won’t be told.</Confirm>}
    </div>
  );
}

/** Who you write to. Nobody else is shown this. */
function Pals({ me }) {
  const list = useLive(() => mailOf(me.id).filter((m) => m.penPals), [me.id]);
  if (!list.length) return <Empty title="No pen pals yet" action={<Link to={paths.penpals()} className="btn-ink">Find a pen pal</Link>}>Write to somebody. When they write back, they’ll be here.</Empty>;
  return <><p className="fine saved-fine"><Mark name="lock" size={15} />Only you can see who you write to.</p><div className="bundles">{list.map((m, i) => <Bundle key={m.id} entry={m} i={i} />)}</div></>;
}

function Nothing({ mine, first, what }) {
  if (!mine) return <Empty title={'No ' + what + ' yet'}>When {first} posts some, they’ll be pinned up here.</Empty>;
  return <Empty title={'Your ' + what + ' will be pinned up here'} action={<button type="button" className="btn-ink" onClick={openDesk}>{what === 'templates' ? 'Design one' : 'Write one'}</button>}>{what === 'templates' ? 'Share a design you like, and other people can write on it.' : 'Only the ones you choose to post. Letters you send to people stay between you.'}</Empty>;
}

function Saved({ me }) {
  const { sorry, toast } = useUi();
  const [place, setPlace] = useState('all');
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const [asking, setAsking] = useState(false);
  const collections = useLive(() => collectionsOf(me.id), [me.id]);
  const items = useLive(() => savedItems(me.id, place), [me.id, place]);
  const here = collections.find((c) => c.id === place);
  return (
    <>
      <div className="chips saved-chips">
        <button type="button" aria-pressed={place === 'all'} onClick={() => setPlace('all')}>Everything</button>
        {collections.map((c) => <button key={c.id} type="button" aria-pressed={place === c.id} onClick={() => setPlace(c.id)}>{c.name}</button>)}
        {naming ? (
          <form onSubmit={(e) => { e.preventDefault(); makeCollection(name).then((c) => { setPlace(c.id); setNaming(false); setName(''); }, sorry); }}><input autoFocus value={name} maxLength={40} onChange={(e) => setName(e.target.value)} onBlur={() => { if (!name) setNaming(false); }} placeholder="Name it" aria-label="Collection name" /></form>
        ) : <button type="button" className="chip-new" onClick={() => setNaming(true)}>New collection</button>}
      </div>
      <p className="fine saved-fine"><Mark name="lock" size={15} />Only you can see what you save.{here && <button type="button" className="btn-quiet" onClick={() => setAsking(true)}>Delete “{here.name}”</button>}</p>
      {items.length ? <MixedBoard items={items} /> : <Empty title={here ? 'Nothing in “' + here.name + '” yet' : 'Nothing saved yet'} action={<Link to="/" className="btn-ink">Look at the wall</Link>}>Press the ribbon on any letter or template to keep it here.</Empty>}
      {asking && <Confirm title={'Delete “' + here.name + '”?'} yes="Delete" onClose={() => setAsking(false)} onYes={() => deleteCollection(here.id).then(() => { setPlace('all'); toast('Deleted. What was in it is still saved.'); }, sorry)}>The things in it stay in Saved.</Confirm>}
    </>
  );
}
