import { useEffect, useRef, useState } from 'react';
import { Link, paths } from '../app/router';
import { Avatar } from '../social/bits';
import { fontById } from '../fonts';
import { paperOf } from '../letter/styles';
import { A } from '../ui/art';
import { At, Bit, Board, Pick, holdOf, linkOf, makerOf } from './parts';
import { fit, titleOf } from './words';

const two = (n) => String(n).padStart(2, '0');

/** Who wrote it, on the card that says so. Only what they have told Tidings themselves. */
function Licence({ it }) {
  const u = makerOf(it);
  const since = u.joinedAt ? new Date(u.joinedAt) : null;
  const l = it.item.letter;
  return (
    <>
      <div className="lic-back" />
      <p className="lic-city"><i>Tidings</i><small>{since ? since.getFullYear() : ''}</small></p>
      <p className="lic-head">LETTER WRITER’S LICENCE</p>
      {since && <p className="lic-dates"><small>SINCE:</small>{two(since.getDate())}/{two(since.getMonth() + 1)}/{two(since.getFullYear() % 100)}<small>EXP:</small>NEVER</p>}
      <div className="lic-photo"><Pick it={it} box={1} fill={0.92} /></div>
      <Link to={paths.person(u)} className="lic-name">{fit(u.name.toUpperCase(), 24, 4.6, 3, 0.62).lines.map((x) => <span key={x}>{x}</span>)}</Link>
      <p className="lic-a"><small>PAPER:</small>{paperOf(l.medium, l.paperId).label}</p>
      <p className="lic-b"><small>HAND:</small>{fontById(l.fontId).label}</p>
      <div className="lic-me"><Avatar user={u} size={110} /></div>
    </>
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
  const title = now && fit(titleOf(now, 24).toUpperCase(), 100, 60, 3, 0.45);
  const shuffle = () => setI((v) => (v + 1 + Math.floor(Math.random() * (n - 1))) % n);
  return (
    <Board name="halftone" label="Letters to flick through" size={[950, 1290]} phone={[600, 1330]} max={1020}>
      {card && <At x={458} y={272} w={846} r={-5} m={[300, 262, 574, -4]} z={2} className="lic"><Licence it={card} /></At>}
      <Bit src="halftone/scrawl.webp" x={575} y={243} w={600} m={[376, 236, 404]} z={3} />
      <At x={828} y={36} w={250} r={14} m={[520, 58, 170, 14]} z={4} className="ht-tape"><svg viewBox="0 0 250 72" aria-hidden="true"><path d="M3 6L228 2l18 20-9 14 6 12-14 20L6 67l5-14-8-12 6-14z" fill="#c23b3d" /><path d="M96 4l5 64" stroke="#8e2529" strokeWidth="2" opacity=".6" /><path d="M20 14L216 10M30 58l180-3" stroke="#e0625f" strokeWidth="2" opacity=".5" /><path d="M150 4l78-2 18 20-9 14 6 12-14 20-60 2z" fill="#3d0d17" opacity=".28" /></svg></At>

      <At x={568} y={543} w={390} r={1.6} m={[352, 482, 360, 1.6]} z={3} className="ht-strip"><span>WITH <b>GREAT</b> PAPER</span><svg viewBox="0 0 40 30" aria-hidden="true"><path d="M3 5h34v21H3z" fill="#f4796b" stroke="#7d1f3a" strokeWidth="2.500" /><path d="M3 5l17 13L37 5" fill="none" stroke="#7d1f3a" strokeWidth="2.500" /></svg></At>
      <At x={722} y={605} w={438} r={-1.2} m={[388, 542, 412, -1.2]} z={3} className="ht-strip b"><span>COMES GREAT <b>CORRESPONDENCE</b></span></At>

      {now && (
        <At x={540} y={940} w={724} r={5.4} m={[312, 842, 560, 3]} z={2} className="ht-print">
          <div className="ht-scene">
            <div className="ht-swap" key={holdOf(now)}>
              <Pick it={now} box={0.72} fill={1} className="ht-letter" />
              <Link to={linkOf(now)} className="ht-card" tabIndex={-1}><i>{titleOf(now, 24)}</i><small>from {makerOf(now).name}</small></Link>
            </div>
          </div>
        </At>
      )}
      <Bit className="moth" src="halftone/moth.webp" x={176} y={680} w={400} r={-24} m={[92, 600, 214, -24]} z={4} />

      {now && (
        <At x={194} y={1036} w={286} r={-2} m={[164, 1172, 292, -2]} z={5} className="ht-type">
          <div ref={root}>
            <h2 aria-live="polite" aria-label={titleOf(now)}>
              <svg viewBox={`0 0 100 ${title.lines.length === 1 ? 74 : title.lines.length * 36}`} aria-hidden="true">
                {title.lines.map((t, k) => { const h = title.lines.length === 1 ? 72 : 34; return <text key={t} transform={`translate(0 ${(k + 1) * (h + 2) - 3}) scale(1 ${(h / 32).toFixed(3)})`} textLength="100" lengthAdjust="spacingAndGlyphs" fontSize="36">{t}</text>; })}
              </svg>
            </h2>
            <div className="ht-bar" aria-hidden="true"><i style={{ transform: `translateX(${n > 1 ? (at / (n - 1)) * 100 : 0}%)` }}><b /></i></div>
            <p className="ht-count"><span>{at + 1}</span><span>{n}</span></p>
            <div className="ht-ctls">
              <Ctl name="shuffle" label="Any letter" onClick={shuffle} disabled={n < 2} />
              <Ctl name="prev" label="Letter before" onClick={() => setI((at - 1 + n) % n)} disabled={n < 2} />
              <Ctl name={playing ? 'pause' : 'play'} label={playing ? 'Stop turning them over' : 'Turn them over for me'} onClick={() => setPlaying((p) => !p)} disabled={n < 2} />
              <Ctl name="next" label="Next letter" onClick={() => setI((at + 1) % n)} disabled={n < 2} />
              <Ctl name="loop" label="Go round again at the end" on={loop} onClick={() => setLoop((v) => !v)} />
            </div>
          </div>
        </At>
      )}
    </Board>
  );
}
