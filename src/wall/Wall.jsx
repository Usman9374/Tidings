import { useMemo } from 'react';
import { navigate, useRoute } from '../app/router';
import { useLive, useMe } from '../store/live';
import { byNewest, publicPosts, trendingTags } from '../store/posts';
import { KINDS, chance, kindOf, shuffled, visitWall, wallOf } from '../store/wall';
import { userOf } from '../store/accounts';
import { VISIT } from '../visit';
import { plural } from '../social/bits';
import { titleOf } from './words';
import { Album, Cork, Last, Line, Plain, Player, Sea } from './boards';
import './wall.css';

/** One of the words people are using, and a letter it is in. */
function wordFor(viewer) {
  const all = trendingTags(viewer, 10);
  const t = all[Math.floor(chance(VISIT + 'word') * all.length)];
  if (!t) return null;
  const first = publicPosts(viewer).filter((p) => p.tags.includes(t.tag) && p.kind !== 'note').sort(byNewest)[0];
  return { ...t, first, title: first && titleOf({ type: 'post', item: first }), by: first && userOf(first.authorId).name };
}

/** All of it, or only letters, postcards or diary pages. It is part of the address, so it can be linked to. */
export function KindChips({ kind }) {
  const { query } = useRoute();
  const go = (k) => {
    const s = new URLSearchParams(query);
    if (k === 'all') s.delete('show'); else s.set('show', k);
    navigate('/' + (String(s) ? '?' + s : ''), { replace: true });
  };
  return <div className="chips kinds" role="group" aria-label="Show">{KINDS.map(([k, name]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => go(k)}>{name}</button>)}</div>;
}

// How many letters each board takes. The first and the last stay where they
// are; the ones between them change places from visit to visit.
const BOARDS = { line: [Line, 5], sea: [Sea, 5], player: [Player, 5], album: [Album, 4] };
const ORDER = shuffled(Object.keys(BOARDS), VISIT);
const FIRST = 4;
const CHUNK = 9;

/** The wall: drawn afresh for every visit, and still for as long as it lasts. */
export default function Wall() {
  const { query } = useRoute();
  const kind = kindOf(query.get('show'));
  const day = useMemo(() => new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }), []);
  return (
    <div className="wall">
      <header className="wall-top">
        <div><h2>On the wall</h2><p>{day}</p></div>
        <KindChips kind={kind} />
      </header>
      {kind === 'all' ? <Mixed /> : <Only key={kind} kind={kind} />}
    </div>
  );
}

function Mixed() {
  const me = useMe();
  const id = me && me.id;
  const items = useLive(() => visitWall(VISIT, id), [id]);
  const notes = useLive(() => shuffled(publicPosts(id).filter((p) => p.kind === 'note').sort(byNewest).slice(0, 8), VISIT, (p) => p.id).slice(0, 2).map((item) => ({ type: 'post', item })), [id]);
  const word = useLive(() => wordFor(id), [id]);
  let at = FIRST;
  const take = (n) => { at += n; return items.slice(at - n, at); };
  const boards = ORDER.map((name) => { const [Which, n] = BOARDS[name]; const mine = take(n); return mine.length ? <Which key={name} items={mine} word={word} /> : null; });
  return <><Cork items={items.slice(0, FIRST)} notes={notes} />{boards}<Last items={items.slice(at, at + 3)} /></>;
}

function Only({ kind }) {
  const me = useMe();
  const id = me && me.id;
  const name = KINDS.find((k) => k[0] === kind)[1];
  // settled on arrival, so a like or a new letter doesn't move what you are reading
  const now = useLive(() => wallOf(kind, VISIT, id), [kind, id]);
  const items = useMemo(() => now, [kind, id]); // eslint-disable-line react-hooks/exhaustive-deps
  const boards = [];
  for (let i = 0; i < items.length; i += CHUNK) boards.push(items.slice(i, i + CHUNK));
  // a board with one lonely letter on it joins the one before
  if (boards.length > 1 && boards[boards.length - 1].length < 3) boards[boards.length - 2].push(...boards.pop());
  return (
    <>
      <p className="sr" role="status">{plural(items.length, 'letter')}</p>
      {boards.map((b, i) => <Plain key={i} i={i} items={b} label={name} />)}
    </>
  );
}
