import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, navigate, paths, useRoute } from '../app/router';
import { openDesk } from '../app/desk';
import { useLive, useMe } from '../store/live';
import { suggestPenPals } from '../store/penpals';
import { wouldAsk } from '../store/mail';
import { trendingPosts, trendingTags } from '../store/posts';
import { CATEGORIES, categoryName, templatesFor } from '../store/templates';
import { search, recentSearches, rememberSearch, forgetSearch } from '../store/search';
import { Avatar, Empty, Mark, PersonRow, Tabs, count, firstName, plural } from '../social/bits';
import { useWriteTo } from '../social/post';
import { PostBoard, TemplateBoard } from '../social/tiles';
import { LetterView } from '../social/LetterView';
import { excerpt } from '../letter/format';
import Wall from '../wall/Wall';

const TABS = [['wall', 'The wall'], ['letters', 'Letters'], ['postcards', 'Postcards'], ['templates', 'Templates'], ['penpals', 'Pen pals'], ['tags', 'Tags']];

export default function Explore() {
  const me = useMe();
  const id = me && me.id;
  const { query } = useRoute();
  const q = query.get('q') || '';
  const tab = TABS.some((t) => t[0] === query.get('tab')) ? query.get('tab') : 'wall';
  const [typed, setTyped] = useState(q);
  const [focused, setFocused] = useState(false);
  const [recent, setRecent] = useState(() => recentSearches(id));
  const input = useRef(null);
  const timer = useRef(0);

  const go = (next, t = tab) => {
    const s = new URLSearchParams();
    if (next.trim()) s.set('q', next.trim());
    if (t !== 'wall') s.set('tab', t);
    // typing refines one search; it isn't a page per letter
    navigate('/' + (String(s) ? '?' + s : ''), { replace: true });
  };
  useEffect(() => { setTyped((t) => (t.trim() === q ? t : q)); }, [q]);
  useEffect(() => { if (query.get('focus') && input.current) { input.current.focus(); navigate('/', { replace: true }); } }, [query]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const keep = (text) => { rememberSearch(id, text); setRecent(recentSearches(id)); };
  const type = (text) => { setTyped(text); clearTimeout(timer.current); timer.current = setTimeout(() => go(text), 140); };

  const found = useLive(() => (q ? search(q, id) : null), [q, id]);
  const showRecent = focused && !typed && recent.length > 0;

  return (
    <div className="explore">
      <div className="explore-top">
      <h1 className="sr">Explore</h1>
      <form role="search" className="search" onSubmit={(e) => { e.preventDefault(); clearTimeout(timer.current); go(typed); keep(typed); input.current.blur(); }}>
        <div className="search-box big">
          <Mark name="explore" />
          <input
            ref={input} value={typed} onChange={(e) => type(e.target.value)} onFocus={() => setFocused(true)} onBlur={() => { setTimeout(() => setFocused(false), 160); if (typed.trim()) keep(typed); }}
            placeholder="People, letters, templates, #tags" aria-label="Search Tidings" autoComplete="off" enterKeyHint="search"
          />
          {typed && <button type="button" className="cross" aria-label="Clear the search" onClick={() => { type(''); input.current.focus(); }}><Mark name="cross" size={16} /></button>}
        </div>
        {showRecent && (
          <div className="recent">
            <header><h2>Recent</h2><button type="button" className="btn-quiet" onMouseDown={(e) => e.preventDefault()} onClick={() => { forgetSearch(id); setRecent([]); }}>Clear all</button></header>
            {recent.map((r) => (
              <div key={r}><button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { setTyped(r); go(r); input.current.blur(); }}><Mark name="clock" size={18} />{r}</button>
                <button type="button" className="cross" aria-label={'Forget ' + r} onMouseDown={(e) => e.preventDefault()} onClick={() => { forgetSearch(id, r); setRecent(recentSearches(id)); }}><Mark name="cross" size={14} /></button></div>
            ))}
          </div>
        )}
      </form>
      <Tabs label="What to look for" value={tab} onChange={(t) => go(q, t)} tabs={TABS.map(([i, name]) => ({ id: i, name: found && i === 'wall' ? 'Everything' : name, n: found && i !== 'wall' ? found[i === 'penpals' ? 'people' : i].length : 0 }))} />
      </div>
      {!found && tab === 'wall' ? <Wall /> : <div className="page">{found ? <Results q={q} tab={tab} found={found} go={go} /> : <Browse tab={tab} />}</div>}
    </div>
  );
}

const TagList = ({ tags }) => <div className="tag-list">{tags.map((t) => <Link key={t.tag} to={paths.tag(t.tag)}><b>#{t.tag}</b><small>{plural(t.posts, 'letter')}</small></Link>)}</div>;

function Browse({ tab }) {
  const me = useMe();
  const id = me && me.id;
  const posts = useLive(() => trendingPosts(id), [id]);
  // settled on arrival, so a like doesn't rearrange the board
  const board = useMemo(() => posts, [tab, id]);
  if (tab === 'penpals') return <PenPals id={id} />;
  if (tab === 'tags') return <Tags id={id} />;
  if (tab === 'templates') return <Templates id={id} />;
  if (tab === 'postcards') return <PostBoard posts={board.filter((p) => p.letter.medium === 'postcard')} min={280} />;
  return <PostBoard posts={board.filter((p) => p.letter.medium !== 'postcard')} />;
}

function Tags({ id }) {
  const tags = useLive(() => trendingTags(id, 60), [id]);
  return tags.length ? <TagList tags={tags} /> : <Empty title="No tags yet">Put a #tag in a caption and it will turn up here.</Empty>;
}

/** Designs other people have left out for you to write on. */
function Templates({ id }) {
  const { query } = useRoute();
  const category = CATEGORIES.some((c) => c.id === query.get('for')) ? query.get('for') : null;
  const sort = query.get('sort') === 'new' ? 'new' : 'popular';
  const list = useLive(() => templatesFor(id, { category, sort }), [id, category, sort]);
  const pick = (cat, by) => navigate(paths.templates(cat) + (by === 'new' ? '&sort=new' : ''), { replace: true });
  return (
    <>
      <div className="tpl-bar">
        <div className="seg-row" role="group" aria-label="Order">
          {[['popular', 'Popular'], ['new', 'New']].map(([i, name]) => <button key={i} type="button" aria-pressed={sort === i} onClick={() => pick(category, i)}>{name}</button>)}
        </div>
        <button type="button" className="btn-line" onClick={openDesk}><Mark name="write" size={17} />Design one</button>
      </div>
      <div className="chips">
        <button type="button" aria-pressed={!category} onClick={() => pick(null, sort)}>All</button>
        {CATEGORIES.map((c) => <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => pick(c.id, sort)}>{c.name}</button>)}
      </div>
      {list.length ? <TemplateBoard templates={list} /> : <Empty title={'Nothing for ' + categoryName(category).toLowerCase() + ' yet'} action={<button type="button" className="btn-ink" onClick={openDesk}>Design the first</button>}>Write one you like, and choose “Share as a template” when you finish.</Empty>}
    </>
  );
}

/** People you might like to write to, introduced by their letters. */
function PenPals({ id }) {
  const writeTo = useWriteTo();
  const now = useLive(() => suggestPenPals(id, 24), [id]);
  const people = useMemo(() => now, [id]);
  if (!people.length) return <Empty title="You’ve written to everybody" action={<Link to="/letters" className="btn-ink">Your letters</Link>}>That’s the whole town. See who has written back.</Empty>;
  return (
    <>
      <header className="page-top"><div><h1>Find a pen pal</h1><p>Read a few of their letters. If you’d like more of them, write one.</p></div></header>
      <div className="pals">
        {people.map(({ user, posts, reason }) => (
          <article key={user.id} className="pal">
            <div className="pal-letters">
              {posts.map((p) => <Link key={p.id} to={paths.post(p)} data-hold={'post/' + p.id} aria-label={'Read: ' + excerpt(p.letter, 80)}><LetterView letter={p.letter} /></Link>)}
              {!posts.length && <span className="fine">No letters on show yet.</span>}
            </div>
            <div className="pal-who">
              <Link to={paths.person(user)}><Avatar user={user} size={56} /><span><b>{user.name}</b><small>{user.location || '@' + user.username}</small></span></Link>
              <p>{user.bio}</p>
              <span className="label label-butter">{reason}</span>
              <button type="button" className="btn-ink" onClick={() => writeTo(user)}><Mark name="write" size={17} />Write {firstName(user)} a first letter</button>
              {id && wouldAsk(id, user.id) && <small className="fine">It arrives as a letter request.</small>}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

function Results({ q, tab, found, go }) {
  if (!found.total) return <Empty title={'Nothing for “' + q + '”'} action={<button type="button" className="btn-line" onClick={() => go('', 'wall')}>Back to the wall</button>}>Check the spelling, or try a name, a kind of paper, or a #tag.</Empty>;
  const none = <Empty title={'No ' + ({ penpals: 'people' }[tab] || tab) + ' for “' + q + '”'}>There are {count(found.total)} other results under Everything.</Empty>;
  const people = (list) => <div className="person-list">{list.map((u) => <PersonRow key={u.id} user={u} note={u.bio} size={52} />)}</div>;
  if (tab === 'penpals') return found.people.length ? people(found.people) : none;
  if (tab === 'letters') return found.letters.length ? <PostBoard posts={found.letters} /> : none;
  if (tab === 'postcards') return found.postcards.length ? <PostBoard posts={found.postcards} min={280} /> : none;
  if (tab === 'templates') return found.templates.length ? <TemplateBoard templates={found.templates} /> : none;
  if (tab === 'tags') return found.tags.length ? <TagList tags={found.tags} /> : none;
  const posts = found.letters.concat(found.postcards);
  const all = (n, t) => <button type="button" className="btn-quiet" onClick={() => go(q, t)}>See all {n}</button>;
  return (
    <>
      {found.people.length > 0 && <section className="band"><header><h2>People</h2>{found.people.length > 4 && all(found.people.length, 'penpals')}</header>{people(found.people.slice(0, 4))}</section>}
      {posts.length > 0 && <section className="band"><header><h2>Letters</h2></header><PostBoard posts={posts} /></section>}
      {found.templates.length > 0 && <section className="band"><header><h2>Templates</h2>{found.templates.length > 4 && all(found.templates.length, 'templates')}</header><TemplateBoard templates={found.templates.slice(0, 4)} /></section>}
    </>
  );
}
