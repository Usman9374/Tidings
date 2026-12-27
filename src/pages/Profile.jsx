import { useState } from 'react';
import { Link, navigate, paths } from '../app/router';
import { beginLetter, openDesk } from '../app/desk';
import { Confirm, Dialog, useUi } from '../app/ui';
import { useLive, useMe } from '../store/live';
import { userByName, followersOf, followingOf, isFollowing, hasBlocked, isBlocked, block, unblock } from '../store/accounts';
import { postsBy } from '../store/posts';
import { templatesFor } from '../store/templates';
import { savedItems, collectionsOf, makeCollection, deleteCollection } from '../store/saves';
import { writingProblem } from '../store/mail';
import { Avatar, Empty, FollowButton, Mark, MoreMenu, PersonRow, Tabs, count, firstName } from '../social/bits';
import { ReportDialog } from '../social/post';
import { copyText } from '../social/share';
import { PostBoard, TemplateBoard, MixedBoard } from '../social/tiles';

export default function Profile({ username, tab: raw }) {
  const me = useMe();
  const id = me && me.id;
  const { asMember, toast, sorry } = useUi();
  const user = useLive(() => userByName(username), [username]);
  const [dialog, setDialog] = useState(null);
  const followers = useLive(() => (user ? followersOf(user.id).length : 0), [user && user.id]);
  const following = useLive(() => (user ? followingOf(user.id).length : 0), [user && user.id]);
  const posts = useLive(() => (user ? postsBy(user.id, id) : []), [user && user.id, id]);
  const templates = useLive(() => (user ? templatesFor(id, { by: user.id, sort: 'new' }) : []), [user && user.id, id]);
  const known = useLive(() => (user && id && id !== user.id ? followersOf(user.id).filter((u) => isFollowing(id, u.id)) : []), [user && user.id, id]);
  const mineBlock = useLive(() => !!user && hasBlocked(id, user.id), [user && user.id, id]);
  const theirs = useLive(() => !!user && !mineBlock && isBlocked(id, user.id), [user && user.id, id, mineBlock]);

  if (!user || theirs) return <Empty title="Nobody at this address" action={<Link to="/explore?tab=people" className="btn-ink">Find people</Link>}>There’s no @{username} on Tidings. They may have changed their name.</Empty>;
  const mine = id === user.id;
  if (mineBlock) {
    return (
      <Empty title={'You’ve blocked @' + user.username} action={<button type="button" className="btn-ink" onClick={() => unblock(user.id).then(() => toast('Unblocked.'), sorry)}>Unblock</button>}>You won’t see each other’s letters, and neither of you can write to the other.</Empty>
    );
  }
  const letters = posts.filter((p) => p.letter.medium !== 'postcard');
  const cards = posts.filter((p) => p.letter.medium === 'postcard');
  const tabs = [{ id: 'letters', name: 'Letters', n: letters.length }, { id: 'postcards', name: 'Postcards', n: cards.length }, { id: 'templates', name: 'Templates', n: templates.length }].concat(mine ? [{ id: 'saved', name: 'Saved' }] : []);
  const tab = tabs.some((t) => t.id === raw) ? raw : 'letters';
  const first = firstName(user);
  const cannot = !mine && writingProblem(id || 'guest', user.id);
  const write = () => asMember('write to ' + first, () => {
    const now = writingProblem(me ? me.id : 'guest', user.id);
    if (now && me) { toast(now); return; }
    if (beginLetter({ to: user.id })) toast('Your other letter is in Drafts.');
  });

  return (
    <div className="page profile">
      <header className="pro">
        <Avatar user={user} size={132} className="pro-face" />
        <div className="pro-words">
          <h1>{user.name}</h1>
          <p className="pro-at">@{user.username}{user.location ? ' · ' + user.location : ''}{!mine && id && isFollowing(user.id, id) ? <span className="pill">Follows you</span> : null}</p>
          {user.bio && <p className="pro-bio">{user.bio}</p>}
          <div className="pro-n">
            <span><b>{count(posts.length)}</b> {posts.length === 1 ? 'letter' : 'letters'}</span>
            <button type="button" onClick={() => setDialog('followers')}><b>{count(followers)}</b> {followers === 1 ? 'follower' : 'followers'}</button>
            <button type="button" onClick={() => setDialog('following')}><b>{count(following)}</b> following</button>
          </div>
          {known.length > 0 && <p className="fine pro-known">{known.slice(0, 3).map((u) => <Avatar key={u.id} user={u} size={22} />)}<span>Followed by {firstName(known[0])}{known.length > 1 ? ` and ${known.length - 1} more you follow` : ''}</span></p>}
          <div className="pro-acts">
            {mine ? (
              <><Link to="/settings" className="btn-line">Edit profile</Link><button type="button" className="btn-line" onClick={() => copyText(window.location.origin + paths.person(user)).then((ok) => toast(ok ? 'Link to your profile copied.' : 'Couldn’t copy the link.'))}>Share profile</button></>
            ) : !user.official ? (
              <>
                <button type="button" className="btn-ink" onClick={write} disabled={!!cannot && !!me} title={cannot && me ? cannot : undefined}><Mark name="write" size={17} />Write a letter</button>
                <FollowButton user={user} />
                <Link to={paths.talk(user)} className="btn-line">Message</Link>
                <MoreMenu items={[
                  { label: 'Copy link to profile', go: () => copyText(window.location.origin + paths.person(user)).then((ok) => toast(ok ? 'Link copied.' : 'Couldn’t copy the link.')) },
                  { label: 'Report', go: () => asMember('report somebody', () => setDialog('report')) },
                  { label: 'Block', warn: true, go: () => asMember('block somebody', () => setDialog('block')) },
                ]} />
              </>
            ) : <><FollowButton user={user} /><Link to={paths.talk(user)} className="btn-line">Message</Link></>}
          </div>
        </div>
      </header>

      <Tabs label={user.name + '’s work'} value={tab} onChange={(t) => navigate(paths.person(user, t === 'letters' ? '' : t), { replace: true })} tabs={tabs} />
      {tab === 'letters' && (letters.length ? <PostBoard posts={letters} showBy={false} /> : <Nothing mine={mine} first={first} what="letters" />)}
      {tab === 'postcards' && (cards.length ? <PostBoard posts={cards} showBy={false} min={280} /> : <Nothing mine={mine} first={first} what="postcards" />)}
      {tab === 'templates' && (templates.length ? <TemplateBoard templates={templates} showBy={false} /> : <Nothing mine={mine} first={first} what="templates" />)}
      {tab === 'saved' && mine && <Saved me={me} />}

      {(dialog === 'followers' || dialog === 'following') && <PeopleDialog kind={dialog} user={user} onClose={() => setDialog(null)} />}
      {dialog === 'report' && <ReportDialog type="user" id={user.id} onClose={() => setDialog(null)} />}
      {dialog === 'block' && <Confirm title={'Block ' + user.name + '?'} yes="Block" onClose={() => setDialog(null)} onYes={() => block(user.id).catch(sorry)}>You won’t see each other’s letters or be able to write to each other. They won’t be told.</Confirm>}
    </div>
  );
}

function Nothing({ mine, first, what }) {
  if (!mine) return <Empty title={'No ' + what + ' yet'}>When {first} posts some, they’ll be pinned up here.</Empty>;
  return <Empty title={'Your ' + what + ' will be pinned up here'} action={<button type="button" className="btn-ink" onClick={openDesk}>{what === 'templates' ? 'Design one' : 'Write one'}</button>}>{what === 'templates' ? 'Share a design you like, and other people can write on it.' : 'Only the ones you choose to post. Letters you send to people stay between you.'}</Empty>;
}

function PeopleDialog({ kind, user, onClose }) {
  const list = useLive(() => (kind === 'followers' ? followersOf(user.id) : followingOf(user.id)), [kind, user.id]);
  return (
    <Dialog title={kind === 'followers' ? 'Followers' : 'Following'} onClose={onClose}>
      <div className="dlg-body person-list">{list.map((u) => <PersonRow key={u.id} user={u} onGo={onClose} />)}{!list.length && <p className="fine">Nobody yet.</p>}</div>
    </Dialog>
  );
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
      {items.length ? <MixedBoard items={items} /> : <Empty title={here ? 'Nothing in “' + here.name + '” yet' : 'Nothing saved yet'} action={<Link to="/explore" className="btn-ink">Look around</Link>}>Press the ribbon on any letter or template to keep it here.</Empty>}
      {asking && <Confirm title={'Delete “' + here.name + '”?'} yes="Delete" onClose={() => setAsking(false)} onYes={() => deleteCollection(here.id).then(() => { setPlace('all'); toast('Deleted. What was in it is still saved.'); }, sorry)}>The things in it stay in Saved.</Confirm>}
    </>
  );
}
