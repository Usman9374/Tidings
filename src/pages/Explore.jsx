import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, navigate, paths, useRoute } from '../app/router';
import { useLive, useMe } from '../store/live';
import { suggestPeople } from '../store/accounts';
import { trendingPosts, trendingTags } from '../store/posts';
import { templatesFor } from '../store/templates';
import { search, recentSearches, rememberSearch, forgetSearch } from '../store/search';
import { Avatar, Empty, FollowButton, Mark, PersonRow, Tabs, count, plural } from '../social/bits';
import { PostBoard, TemplateBoard } from '../social/tiles';

const TABS = [['top', 'Top'], ['people', 'People'], ['letters', 'Letters'], ['postcards', 'Postcards'], ['templates', 'Templates'], ['tags', 'Tags']];

export default function Explore() {
  const me = useMe();
  const id = me && me.id;
  const { query } = useRoute();
  const q = query.get('q') || '';
  const tab = TABS.some((t) => t[0] === query.get('tab')) ? query.get('tab') : 'top';
  const [typed, setTyped] = useState(q);
  const [focused, setFocused] = useState(false);
  const [recent, setRecent] = useState(() => recentSearches(id));
  const input = useRef(null);
  const timer = useRef(0);

  const go = (next, t = tab) => {
    const s = new URLSearchParams();
    if (next.trim()) s.set('q', next.trim());
    if (t !== 'top') s.set('tab', t);
    // typing refines one search; it isn't a page per letter
    navigate('/explore' + (String(s) ? '?' + s : ''), { replace: true });
  };
  useEffect(() => { setTyped((t) => (t.trim() === q ? t : q)); }, [q]);
  useEffect(() => { if (query.get('focus') && input.current) { input.current.focus(); navigate('/explore', { replace: true }); } }, [query]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const keep = (text) => { rememberSearch(id, text); setRecent(recentSearches(id)); };
  const type = (text) => { setTyped(text); clearTimeout(timer.current); timer.current = setTimeout(() => go(text), 140); };

  const found = useLive(() => (q ? search(q, id) : null), [q, id]);
  const showRecent = focused && !typed && recent.length > 0;

  return (
    <div className="page explore">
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
      <Tabs label="What to look for" value={tab} onChange={(t) => go(q, t)} tabs={TABS.map(([i, name]) => ({ id: i, name, n: found && i !== 'top' ? found[i].length : 0 }))} />
      {found ? <Results q={q} tab={tab} found={found} go={go} /> : <Browse tab={tab} />}
    </div>
  );
}

function PeopleGrid({ people }) {
  return (
    <div className="people-grid">
      {people.map(({ user, reason }) => (
        <div key={user.id} className="people-card">
          <Link to={paths.person(user)}><Avatar user={user} size={76} /><b>{user.name}</b><small>@{user.username}</small></Link>
          <p>{user.bio}</p>
          <span className="fine">{reason}</span>
          <FollowButton user={user} />
        </div>
      ))}
    </div>
  );
}

const TagList = ({ tags }) => <div className="tag-list">{tags.map((t) => <Link key={t.tag} to={paths.tag(t.tag)}><b>#{t.tag}</b><small>{plural(t.posts, 'letter')}</small></Link>)}</div>;

function Browse({ tab }) {
  const me = useMe();
  const id = me && me.id;
  const people = useLive(() => suggestPeople(id, tab === 'people' ? 60 : 4), [id, tab]);
  const posts = useLive(() => trendingPosts(id), [id]);
  const tags = useLive(() => trendingTags(id, tab === 'tags' ? 60 : 8), [id, tab]);
  const templates = useLive(() => templatesFor(id), [id]);
  // settled on arrival, so a like doesn't rearrange the board
  const board = useMemo(() => posts, [tab, id]);
  if (tab === 'people') return people.length ? <PeopleGrid people={people} /> : <Empty title="You follow everybody">That’s the whole town. Go and write to some of them.</Empty>;
  if (tab === 'tags') return <TagList tags={tags} />;
  if (tab === 'templates') return <TemplateBoard templates={templates} />;
  if (tab === 'letters') return <PostBoard posts={board.filter((p) => p.letter.medium !== 'postcard')} />;
  if (tab === 'postcards') return <PostBoard posts={board.filter((p) => p.letter.medium === 'postcard')} min={280} />;
  return (
    <>
      <div className="chips">{tags.map((t) => <Link key={t.tag} to={paths.tag(t.tag)}>#{t.tag}</Link>)}</div>
      {people.length > 0 && <section className="band"><header><h2>People to write to</h2><Link to="/explore?tab=people">See all</Link></header><PeopleGrid people={people} /></section>}
      <section className="band"><header><h2>On everybody’s wall this week</h2></header><PostBoard posts={board} /></section>
    </>
  );
}

function Results({ q, tab, found, go }) {
  if (!found.total) return <Empty title={'Nothing for “' + q + '”'} action={<button type="button" className="btn-line" onClick={() => go('', 'top')}>Look around instead</button>}>Check the spelling, or try a name, a kind of paper, or a #tag.</Empty>;
  const none = <Empty title={'No ' + tab + ' for “' + q + '”'}>There are {count(found.total)} other results under Top.</Empty>;
  if (tab === 'people') return found.people.length ? <div className="person-list">{found.people.map((u) => <PersonRow key={u.id} user={u} note={u.bio} size={52} />)}</div> : none;
  if (tab === 'letters') return found.letters.length ? <PostBoard posts={found.letters} /> : none;
  if (tab === 'postcards') return found.postcards.length ? <PostBoard posts={found.postcards} min={280} /> : none;
  if (tab === 'templates') return found.templates.length ? <TemplateBoard templates={found.templates} /> : none;
  if (tab === 'tags') return found.tags.length ? <TagList tags={found.tags} /> : none;
  const posts = found.letters.concat(found.postcards);
  return (
    <>
      {found.people.length > 0 && <section className="band"><header><h2>People</h2>{found.people.length > 4 && <button type="button" className="btn-quiet" onClick={() => go(q, 'people')}>See all {found.people.length}</button>}</header><div className="person-list">{found.people.slice(0, 4).map((u) => <PersonRow key={u.id} user={u} note={u.bio} size={52} />)}</div></section>}
      {found.tags.length > 0 && <div className="chips">{found.tags.slice(0, 8).map((t) => <Link key={t.tag} to={paths.tag(t.tag)}>#{t.tag}</Link>)}</div>}
      {found.templates.length > 0 && <section className="band"><header><h2>Templates</h2>{found.templates.length > 4 && <button type="button" className="btn-quiet" onClick={() => go(q, 'templates')}>See all {found.templates.length}</button>}</header><TemplateBoard templates={found.templates.slice(0, 4)} /></section>}
      {posts.length > 0 && <section className="band"><header><h2>Letters</h2></header><PostBoard posts={posts} /></section>}
    </>
  );
}
