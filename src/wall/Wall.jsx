import { useMemo } from 'react';
import { useLive, useMe } from '../store/live';
import { wallFor } from '../store/wall';
import { MixedBoard } from '../social/tiles';

export default function Wall() {
  const me = useMe();
  const now = useLive(() => wallFor(me && me.id), [me && me.id]);
  const items = useMemo(() => now, [me && me.id]);
  return <div className="page"><MixedBoard items={items} /></div>;
}
