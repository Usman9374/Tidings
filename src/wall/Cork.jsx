import { useMemo, useState } from 'react';
import { Link } from '../app/router';
import { Dialog, useUi } from '../app/ui';
import { publish } from '../store/posts';
import { blankLetter } from '../letter/format';
import { fontById } from '../fonts';
import { LetterView } from '../social/LetterView';
import { A } from '../ui/art';
import { At, Bit, Board, Pick, Pin, holdOf, linkOf, makerOf } from './parts';
import { dots, titleOf } from './words';

const PRINTS = [
  { at: { x: 933, y: 460, w: 245, r: -1.5, m: [158, 772, 252, -3] }, pin: { x: 926, y: 329, w: 36, m: [160, 648, 34] }, scene: 'day' },
  { at: { x: 947, y: 822, w: 239, r: 11.4, m: [440, 800, 248, 6] }, pin: { x: 1059, y: 723, w: 36, m: [520, 688, 34] }, scene: 'lilac' },
  { at: { x: 190, y: 1086, w: 243, r: 5.9, m: [164, 1066, 248, 5] }, pin: { x: 192, y: 969, w: 36, m: [160, 946, 34] }, scene: 'sweet' },
  { at: { x: 535, y: 1103, w: 232, r: -11.4, m: [438, 1098, 246, -7] }, pin: { x: 514, y: 993, w: 36, m: [424, 976, 34] }, scene: 'dusk' },
];
const SLIPS = [{ at: { x: 975, y: 158, w: 196, r: 4, m: [452, 112, 190, 4] }, pin: { x: 972, y: 100, w: 32, m: [450, 56, 32] }, colour: 'blue' }, { at: { x: 214, y: 150, w: 190, r: -5, m: null }, pin: { x: 212, y: 92, w: 32, m: null }, colour: 'pink' }];

/** Board one: what's on, pinned to a cork board with everything else that was lying about. */
export default function Cork({ items, notes, day }) {
  const [noting, setNoting] = useState(false);
  return (
    <Board
      name="cork" label="On the wall today" size={[1200, 1500]} phone={[600, 1640]} max={1120}
      back={<div className="cork-light" aria-hidden="true" />}
    >
      <Bit src="cork/mat.svg" x={1190} y={896} w={410} r={-3.6} m={[560, 1010, 300, -4]} z={0} className="cork-mat" />
      <Bit src="cork/record-black.svg" x={1168} y={1022} w={372} m={[568, 1255, 260]} z={1} />
      <Bit className="spinning" src="cork/record-red.svg" x={128} y={1364} w={676} m={[60, 1500, 420]} z={0} />

      <At x={600} y={156} w={250} m={[174, 112, 240, -3]} z={2} className="cork-logo">
        <svg viewBox="0 0 250 124" role="img" aria-label="Tidings wall">
          <g fill="none" stroke="#f6f2ee" strokeWidth="17" strokeLinejoin="round" className="cork-logo-cut">
            <text x="4" y="58" transform="rotate(-6 60 50)">tidings</text><text x="118" y="106" transform="rotate(4 170 90)">wall</text>
            <path d="M14 78l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" /><path d="M226 40l4 8 9 1-6 7 1 9-8-4-8 4 1-9-6-7 9-1z" />
          </g>
          <text x="4" y="58" fill="#ee6fae" transform="rotate(-6 60 50)">tidings</text><text x="118" y="106" fill="#3aa3dc" transform="rotate(4 170 90)">wall</text>
          <path d="M14 78l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill="#f4cf3c" /><path d="M226 40l4 8 9 1-6 7 1 9-8-4-8 4 1-9-6-7 9-1z" fill="#ee6fae" />
          <path d="M52 84h56" stroke="#f4cf3c" strokeWidth="7" strokeLinecap="round" />
        </svg>
      </At>

      <At x={467} y={656} w={762} r={-4.7} m={[300, 414, 540, -2.6]} z={2} className="cork-list">
        <header>
          <span className="cork-mark">Tidings</span>
          <div><h2>Letters on the<br />wall today</h2><p>{day.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
        </header>
        <ol>
          {items.map((it, i) => (
            <li key={holdOf(it)}><Link to={linkOf(it)}><i>0{i + 1}.</i><span><b className={titleOf(it).length > 18 ? 'long' : ''}>{titleOf(it)}</b><small>{makerOf(it).name}</small></span></Link></li>
          ))}
        </ol>
        <img src={A('shared/creases.webp')} alt="" className="cork-creases" />
      </At>
      <Pin colour="red" push x={407} y={312} w={64} m={[268, 226, 50]} />

      {items.map((it, i) => (
        <At key={holdOf(it)} {...PRINTS[i].at} z={3} className="print">
          <span className="print-scene" style={{ backgroundImage: `url(${A('cork/scene-' + PRINTS[i].scene + '.webp')})` }}><Pick it={it} box={1} fill={0.92} /></span>
        </At>
      ))}
      {items.map((it, i) => <Pin key={i} colour="red" {...PRINTS[i].pin} />)}

      {notes.slice(0, 2).map((it, i) => <At key={holdOf(it)} {...SLIPS[i].at} z={2} className="cork-slip"><Pick it={it} box={0.7} fill={1} /></At>)}
      {notes.slice(0, 2).map((it, i) => <Pin key={i} colour={SLIPS[i].colour} {...SLIPS[i].pin} />)}

      <At x={890} y={1202} w={492} r={2} m={[318, 1402, 500, 2]} z={3} as="button" type="button" className="cork-note" onClick={() => setNoting(true)} aria-label="Leave a note on the wall">
        <time>{dots(day)}</time>
        <strong><em>LEAVE</em>A NOTE</strong>
        <img src={A('cork/oval.webp')} alt="" className="cork-oval" /><img src={A('cork/curl.webp')} alt="" className="cork-curl" />
        <img src={A('cork/marks.svg')} alt="" className="cork-marks" /><img src={A('cork/marks.svg')} alt="" className="cork-marks b" />
      </At>
      <Pin colour="green" push x={911} y={1043} w={58} m={[330, 1246, 54]} />

      <Bit src="cork/note-pair.svg" x={219} y={314} w={112} r={4} m={[42, 520, 84, 4]} z={5} />
      <Bit src="cork/note-one.svg" x={1108} y={562} w={104} r={12} m={[300, 700, 70, 12]} z={5} />
      <Bit src="cork/note-clef.svg" x={782} y={943} w={100} r={4} m={[300, 940, 72, 4]} z={5} />
      <Bit src="cork/note-beam.svg" x={412} y={1270} w={138} r={-2} m={[90, 1270, 96, -6]} z={5} />
      <Bit src="cork/burst.svg" x={1200} y={376} w={190} m={[572, 640, 110]} z={5} />
      <At x={600} y={1446} w={96} m={null} z={1} className="cork-foot">tidings</At>
      {noting && <NoteDialog onClose={() => setNoting(false)} />}
    </Board>
  );
}

const PAPERS = [['noteyellow', 'Yellow'], ['indexcard', 'Index card'], ['cardbow', 'Bow card'], ['cardgold', 'Gold edge']];
const room = (paper) => (paper === 'indexcard' ? 130 : 240);

/** A quick note on a slip of paper: for the days there isn't a letter in you. */
function NoteDialog({ onClose }) {
  const { asMember, toast } = useUi();
  const [text, setText] = useState('');
  const [paper, setPaper] = useState('noteyellow');
  const letter = useMemo(() => blankLetter({ paperId: paper, fontId: 'caveat', sheets: [{ front: text || 'Dear everybody…' }], envId: 'none' }), [paper, text]);
  const post = (e) => { e.preventDefault(); asMember('leave a note', () => publish({ letter, kind: 'note' }).then(() => { onClose(); toast('Pinned up. Everyone can see it.'); })); };
  return (
    <Dialog title="Leave a note" onClose={onClose}>
      <form onSubmit={post} className="note-form">
        <div className="dlg-body">
          <div className={'note-paper' + (text ? '' : ' blank')}><LetterView letter={letter} eager label="Your note" /></div>
          <div className="chips" role="group" aria-label="Paper">{PAPERS.map(([id, name]) => <button key={id} type="button" aria-pressed={paper === id} onClick={() => { setPaper(id); setText((t) => t.slice(0, room(id))); }}>{name}</button>)}</div>
          <textarea className="field" data-autofocus="" rows={3} value={text} maxLength={room(paper)} onChange={(e) => setText(e.target.value)} placeholder="Dear everybody…" aria-label="Your note" style={{ fontFamily: fontById('caveat').family, fontSize: 21 }} />
          <p className="fine">{room(paper) - text.length} left. Everyone can read it.</p>
        </div>
        <footer className="dlg-foot"><button type="button" className="btn-quiet" onClick={onClose}>Cancel</button><button className="btn-ink" disabled={!text.trim()}>Pin it up</button></footer>
      </form>
    </Dialog>
  );
}
