import { useMemo } from 'react';
import { useLive, useMe } from '../store/live';
import { byNewest, publicPosts, trendingTags } from '../store/posts';
import { dayOf, wallFor } from '../store/wall';
import { userOf } from '../store/accounts';
import { hang } from './hang';
import { titleOf } from './words';
import Cork from './Cork';
import Peg from './Peg';
import Stickers from './Stickers';
import Halftone from './Halftone';
import Gingham from './Gingham';
import Notebook from './Notebook';
import './wall.css';

/** The word most written about, and somebody who did. */
function wordFor(viewer) {
  const [t] = trendingTags(viewer, 1);
  if (!t) return null;
  const first = publicPosts(viewer).filter((p) => p.tags.includes(t.tag) && p.kind !== 'note').sort(byNewest)[0];
  return { ...t, first, title: first && titleOf({ type: 'post', item: first }), by: first && userOf(first.authorId).name };
}

/** The wall: six boards, one after the other, with a different forty letters up each day. */
export default function Wall() {
  const me = useMe();
  const id = me && me.id;
  const items = useLive(() => wallFor(id), [id]);
  const notes = useLive(() => publicPosts(id).filter((p) => p.kind === 'note').sort(byNewest).slice(0, 2).map((item) => ({ type: 'post', item })), [id]);
  const word = useLive(() => wordFor(id), [id]);
  const up = useMemo(() => hang(items), [items]);
  // the wall changes at midnight UTC; what it says on it is that day, wherever you are
  const day = useMemo(() => { const [y, m, d] = dayOf().split('-').map(Number); return new Date(y, m - 1, d); }, [items]);
  return (
    <div className="wall">
      <Cork items={up.cork} notes={notes} day={day} />
      <Peg items={up.peg} day={day} word={word} />
      <Stickers items={up.sticker} day={day} />
      <Halftone items={up.halftone} />
      <Gingham items={up.gingham} day={day} />
      <Notebook items={up.notebook} />
    </div>
  );
}
