import { useEffect, useRef, useState } from 'react';
import { Link, paths } from '../app/router';
import { Avatar } from '../social/bits';
import { fontById } from '../fonts';
import { paperOf } from '../letter/styles';
import { A } from '../ui/art';
import { Bit, Board, Cell, Pick, holdOf, linkOf, makerOf } from './parts';
import { Die } from './shapes';
import { titleOf } from './words';

/** Who wrote it, on a card that says so. Only what they have told Tidings themselves. */
function Licence({ it }) {
  const u = makerOf(it);
  const l = it.item.letter;
  return (
    <div className="lic">
      <p className="lic-head">Letter writer’s licence</p>
      <Link to={paths.person(u)} className="lic-who"><Avatar user={u} size={64} /><b>{u.name}</b></Link>
      <dl>
        {u.joinedAt && <><dt>Since</dt><dd>{new Date(u.joinedAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</dd></>}
        <dt>Paper</dt><dd>{paperOf(l.medium, l.paperId).label}</dd><dt>Hand</dt><dd>{fontById(l.fontId).label}</dd>
      </dl>
    </div>
  );
}

const ICON = {
  shuffle: 'M2 7h3l8 10h5M2 17h3l2.400-3M10.600 10L13 7h5M16 4l3 3-3 3M16 14l3 3-3 3', prev: 'M5 5v14M19 5L8 12l11 7z', next: 'M19 5v14M5 5l11 7L5 19z',
  play: 'M8 5l12 7-12 7z', pause: 'M8 5v14M16 5v14', loop: 'M16 4l3 3-3 3M19 7H8a4 4 0 0 0-4 4v1M8 20l-3-3 3-3M5 17h11a4 4 0 0 0 4-4v-1',
};
const Ctl = ({ name, label, on, ...rest }) => <button type="button" className={'ctl ctl-' + name} aria-label={label} aria-pressed={on} {...rest}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON[name]} /></svg></button>;

/** Board four: photocopies on a two-colour print, and four letters to flick through. */
export default function Halftone({ items }) {
  const [card, ...tracks] = items;
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const root = useRef(null);
  const n = tracks.length;
  const at = Math.min(i, n - 1);
  useEffect(() => {
    if (!playing || n < 2) return undefined;
    const t = setTimeout(() => {
      // it waits while you are elsewhere on the wall, reading, or in another tab
      const away = document.hidden || (root.current && root.current.closest('[data-still]')) || document.querySelector('[role="dialog"]');
      if (away) { setI((v) => v); setPlaying('wait'); return; }
      if (at === n - 1 && !loop) setPlaying(false); else setI((at + 1) % n);
    }, 3600);
    return () => clearTimeout(t);
  }, [playing, at, n, loop]);
  useEffect(() => { if (playing === 'wait') { const t = setTimeout(() => setPlaying(true), 400); return () => clearTimeout(t); } return undefined; }, [playing]);
  const now = tracks[at];
  const shuffle = () => setI((v) => (v + 1 + Math.floor(Math.random() * (n - 1))) % n);
  return (
    <Board name="halftone" label="Letters to flick through" title="Flick through" say="With great paper comes great correspondence." aside={<Bit className="moth" src="halftone/moth.webp" />}>
      <div className="cells two">
        {card && <div className="ht-side"><Cell it={card} shape="scallop" fill="#ee5fa5" print="dots" ink="#f68cc0" stitch="#fff" fits={0.62} turn={-2} /><Licence it={card} /></div>}
        {now && (
          <div className="ht-type" ref={root}>
            <div className="ht-swap" key={holdOf(now)}>
              <Die shape="flower" fill="#4d2c5c" image={A('halftone/scene.webp')} edge="#f3e6ff" margin={4} />
              <span className="cell-letter" style={{ width: '56%', top: '49%' }}><Pick it={now} box={0.96} fill={1} /></span>
            </div>
            <div className="ht-panel">
            <h3 aria-live="polite"><Link to={linkOf(now)} tabIndex={-1}>{titleOf(now, 30)}</Link></h3>
            <p className="ht-count">{makerOf(now).name} · {at + 1} of {n}</p>
            <div className="ht-ctls">
              <Ctl name="shuffle" label="Any letter" onClick={shuffle} disabled={n < 2} />
              <Ctl name="prev" label="Letter before" onClick={() => setI((at - 1 + n) % n)} disabled={n < 2} />
              <Ctl name={playing ? 'pause' : 'play'} label={playing ? 'Stop turning them over' : 'Turn them over for me'} onClick={() => setPlaying((p) => !p)} disabled={n < 2} />
              <Ctl name="next" label="Next letter" onClick={() => setI((at + 1) % n)} disabled={n < 2} />
              <Ctl name="loop" label="Go round again at the end" on={loop} onClick={() => setLoop((v) => !v)} />
            </div>
            </div>
          </div>
        )}
      </div>
    </Board>
  );
}
