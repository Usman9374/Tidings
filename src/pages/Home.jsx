import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, navigate } from '../app/router';
import { openDesk } from '../app/desk';
import { useUi } from '../app/ui';
import { useLive, useMe } from '../store/live';
import { db } from '../store/db';
import { homeFeed, followingFeed, publish, canSee } from '../store/posts';
import { suggestPeople } from '../store/accounts';
import { unopenedFor } from '../store/mail';
import { userOf } from '../store/accounts';
import { blankLetter } from '../letter/format';
import { fontById } from '../fonts';
import { PostCard } from '../social/post';
import { LetterView, EnvelopeView } from '../social/LetterView';
import { Avatar, Empty, FollowButton, Tabs, firstName } from '../social/bits';
import { paths } from '../app/router';

const PAGE = 6;

// Which feed, and how far down it, is remembered while the app is open, so
// coming back from a letter puts you where you were.
const kept = { tab: 'you', ids: null, shown: PAGE, who: undefined, tabFor: null };

export default function Home() {
  const me = useMe();
  const who = me ? me.id : null;
  const [tab, setTab] = useState(kept.tab);
  const rank = (t) => (t === 'following' ? followingFeed(who) : homeFeed(who)).map((p) => p.id);
  // The order is settled when you arrive: a like landing must not move the page under you.
  const [ids, setIds] = useState(() => (kept.ids && kept.who === who && kept.tabFor === tab && window.history.state && window.history.state.key && kept.back === window.history.state.key ? kept.ids : rank(tab)));
  const [shown, setShown] = useState(() => (kept.ids === ids ? kept.shown : PAGE));
  const first = useRef(true);

  useEffect(() => { if (first.current) { first.current = false; return; } setIds(rank(tab)); setShown(PAGE); }, [tab, who]);
  useEffect(() => { Object.assign(kept, { tab, ids, shown, who, tabFor: tab, back: (window.history.state || {}).key }); }, [tab, ids, shown, who]);

  const posts = useLive(() => ids.map((id) => db.get('posts', id)).filter((p) => p && p.visibility === 'public' && canSee(p, who)), [ids, who]);
  const fresh = useLive(() => {
    const have = new Set(ids);
    return (tab === 'following' ? followingFeed(who) : homeFeed(who)).filter((p) => !have.has(p.id));
  }, [ids, tab, who]);
  const refresh = () => { setIds(rank(tab)); setShown(PAGE); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  // your own new post is simply there
  useEffect(() => { if (fresh.some((p) => p.authorId === who)) setIds((l) => fresh.filter((p) => p.authorId === who).map((p) => p.id).concat(l)); }, [fresh, who]);

  const end = useRef(null);
  useEffect(() => {
    if (!end.current) return undefined;
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) setShown((n) => n + PAGE); }, { rootMargin: '1400px' });
    io.observe(end.current);
    return () => io.disconnect();
  }, [shown < posts.length]);

  return (
    <div className="feed">
      <h1 className="sr">Home</h1>
      <Tabs label="Feed" value={tab} onChange={setTab} tabs={[{ id: 'you', name: 'For you' }, { id: 'following', name: 'Following' }]} />
      <Waiting />
      {me && tab === 'you' && <NoteBox />}
      {fresh.filter((p) => p.authorId !== who).length > 0 && <button type="button" className="fresh" onClick={refresh}>{fresh.length === 1 ? 'A new letter' : fresh.length + ' new letters'}</button>}
      <div role="feed" aria-label={tab === 'you' ? 'For you' : 'Following'}>
        {posts.slice(0, shown).map((p, i) => (
          <div key={p.id}>
            <PostCard post={p} eager={i < 2} />
            {i === 2 && tab === 'you' && <PeopleStrip />}
          </div>
        ))}
      </div>
      {shown < posts.length ? <div ref={end} className="more-coming" aria-hidden="true" /> : (posts.length > 0 && (
        <div className="caught-up"><p>That’s everything for now.</p><button type="button" className="btn-line" onClick={openDesk}>Write something</button></div>
      ))}
      {!posts.length && tab === 'following' && (
        me ? <Empty title="Quiet in here" action={<Link to="/explore?tab=people" className="btn-ink">Find people</Link>}>Follow a few people and their letters will gather here.</Empty>
          : <Empty title="Follow people whose letters you like" action={<Link to="/signup" className="btn-ink">Make an account</Link>}>Their new ones will be waiting for you here.</Empty>
      )}
    </div>
  );
}

/** A sealed letter outranks everything else on the page. */
function Waiting() {
  const me = useMe();
  const list = useLive(() => (me ? unopenedFor(me.id) : []), [me && me.id]);
  if (!list.length) return null;
  const [l] = list;
  const from = userOf(l.fromId);
  return (
    <section className="waiting" aria-label="A letter for you">
      <Link to={paths.read(l)} className="waiting-env" aria-label={'Open the letter from ' + from.name}><EnvelopeView letter={l.letter} at={l.sentAt} to={me} /></Link>
      <div>
        <Avatar user={from} size={44} />
        <h2>{firstName(from)} wrote to you.</h2>
        <p>{list.length > 1 ? `And ${list.length - 1} more ${list.length === 2 ? 'letter is' : 'letters are'} waiting.` : 'The seal hasn’t been broken yet.'}</p>
        <div className="row"><Link to={paths.read(l)} className="btn-ink">Open it</Link>{list.length > 1 && <Link to="/letters" className="btn-quiet">See them all</Link>}</div>
      </div>
    </section>
  );
}

const SLIPS = [['noteyellow', 'Yellow'], ['indexcard', 'Index card'], ['cardbow', 'Bow card'], ['cardgold', 'Gold edge']];

/** A quick note, pinned up on a slip of paper: for the days there isn't a letter in you. */
function NoteBox() {
  const me = useMe();
  const { sorry, toast } = useUi();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [paper, setPaper] = useState('noteyellow');
  const letter = useMemo(() => blankLetter({ paperId: paper, fontId: 'caveat', sheets: [{ front: text || 'Dear everybody…' }], envId: 'none' }), [paper, text]);
  const max = paper === 'indexcard' ? 130 : 240;
  const post = (e) => {
    e.preventDefault();
    publish({ letter, kind: 'note' }).then(() => { setText(''); setOpen(false); toast('Pinned up. Everyone can see it.'); }, sorry);
  };
  if (!open) return <button type="button" className="note-start" onClick={() => setOpen(true)}><Avatar user={me} size={36} /><span>Pin up a quick note…</span></button>;
  return (
    <form className="note-box" onSubmit={post}>
      <div className={'note-paper' + (text ? '' : ' blank')}><LetterView letter={letter} eager label="Your note" /></div>
      <div className="note-side">
        <textarea className="field" autoFocus rows={3} value={text} maxLength={max} onChange={(e) => setText(e.target.value)} placeholder="Dear everybody…" aria-label="Your note" style={{ fontFamily: fontById('caveat').family, fontSize: 21 }} />
        <div className="slips" role="group" aria-label="Paper">{SLIPS.map(([id, name]) => <button key={id} type="button" aria-pressed={paper === id} className={paper === id ? 'on' : ''} onClick={() => { setPaper(id); setText((t) => t.slice(0, id === 'indexcard' ? 130 : 240)); }}>{name}</button>)}</div>
        <div className="row end"><span className="fine">{max - text.length} left · Public</span><button type="button" className="btn-quiet" onClick={() => setOpen(false)}>Cancel</button><button className="btn-ink" disabled={!text.trim()}>Pin it up</button></div>
      </div>
    </form>
  );
}

function PeopleStrip() {
  const me = useMe();
  const people = useLive(() => suggestPeople(me && me.id, 8), [me && me.id]);
  if (people.length < 3) return null;
  return (
    <section className="strip" aria-label="People to write to">
      <header><h2>People to write to</h2><Link to="/explore?tab=people">See all</Link></header>
      <div className="strip-row">
        {people.map(({ user, reason }) => (
          <div key={user.id} className="strip-card">
            <button type="button" className="plain" onClick={() => navigate(paths.person(user))}><Avatar user={user} size={72} /><b>{user.name}</b><small>{reason}</small></button>
            <FollowButton user={user} small />
          </div>
        ))}
      </div>
    </section>
  );
}
