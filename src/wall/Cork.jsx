import { useMemo, useState } from 'react';
import { Dialog, useUi } from '../app/ui';
import { publish } from '../store/posts';
import { blankLetter } from '../letter/format';
import { fontById } from '../fonts';
import { LetterView } from '../social/LetterView';
import { A } from '../ui/art';
import { At, Bit, Board, Pick, Pin, holdOf } from './parts';
import { Die, Tag } from './shapes';

const PRINTS = [
  { at: { x: 268, y: 545, w: 470, r: -5, m: [196, 470, 366, -5] }, pin: { x: 262, y: 322, w: 40, m: [190, 296, 36] }, shape: 'flower', fill: '#7cc6ec', print: 'dots', ink: '#a9dcf5', fits: 0.56, top: 49 },
  { at: { x: 930, y: 560, w: 470, r: 5, m: [402, 800, 366, 5] }, pin: { x: 944, y: 330, w: 40, m: [412, 624, 36] }, shape: 'scallop', fill: '#c9a6ec', print: 'gingham', ink: '#b184e0', fits: 0.62, top: 49 },
  { at: { x: 262, y: 1030, w: 480, r: 4, m: [200, 1128, 372, 4] }, pin: { x: 268, y: 850, w: 40, m: [204, 990, 36] }, shape: 'heart', fill: '#f58ab8', print: 'stripe', ink: '#f9a5c9', fits: 0.55, top: 45 },
  { at: { x: 940, y: 1050, w: 500, r: -4, m: [398, 1444, 384, -4] }, pin: { x: 930, y: 880, w: 40, m: [390, 1314, 36] }, shape: 'cloud', fill: '#a5d9b5', print: 'dots', ink: '#c6ead0', fits: 0.56, top: 50 },
];
const SLIPS = [{ at: { x: 1058, y: 158, w: 190, r: 6, m: [494, 1706, 168, 6] }, pin: { x: 1054, y: 100, w: 32, m: [490, 1654, 30] }, colour: 'blue' }, { at: { x: 142, y: 160, w: 184, r: -7, m: null }, pin: { x: 138, y: 102, w: 32, m: null }, colour: 'pink' }];

/** Board one: today's letters, cut out and pinned to a cork board with everything else that was lying about. */
export default function Cork({ items, notes, day }) {
  const [noting, setNoting] = useState(false);
  return (
    <Board
      name="cork" label="On the wall today" size={[1200, 1420]} phone={[600, 1880]} max={1160}
      back={<div className="cork-light" aria-hidden="true" />}
    >
      <Bit src="cork/record-black.svg" x={1160} y={1330} w={400} m={[590, 1230, 250]} z={0} />
      <Bit className="spinning" src="cork/record-red.svg" x={40} y={1340} w={460} m={[20, 1700, 330]} z={0} />

      <At x={600} y={170} w={560} m={[300, 118, 400, -2]} z={2} className="cork-logo">
        <svg viewBox="0 0 250 124" role="img" aria-label="Tidings wall">
          <g fill="none" stroke="#fffaf5" strokeWidth="17" strokeLinejoin="round" className="cork-logo-cut">
            <text x="4" y="58" transform="rotate(-6 60 50)">tidings</text><text x="118" y="106" transform="rotate(4 170 90)">wall</text>
            <path d="M14 78l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" /><path d="M226 40l4 8 9 1-6 7 1 9-8-4-8 4 1-9-6-7 9-1z" />
          </g>
          <text x="4" y="58" fill="#ee5fa5" transform="rotate(-6 60 50)">tidings</text><text x="118" y="106" fill="#3aa3dc" transform="rotate(4 170 90)">wall</text>
          <path d="M14 78l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill="#f4cf3c" /><path d="M226 40l4 8 9 1-6 7 1 9-8-4-8 4 1-9-6-7 9-1z" fill="#ee6fae" />
        </svg>
      </At>
      <At x={600} y={346} w={330} r={-2} m={[300, 248, 330, -1]} z={4} className="cork-day">
        <h2>Letters on the wall today</h2><p>{day.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      </At>

      {items.map((it, i) => {
        const { at, shape, fill, print, ink, fits, top } = PRINTS[i];
        return (
          <At key={holdOf(it)} {...at} z={3} className="print">
            <Die shape={shape} fill={fill} print={print} ink={ink} stitch="#fff" />
            <span className="on-die" style={{ width: fits * 100 + '%', top: top + '%' }}><Pick it={it} box={0.94} fill={1} /></span>
            <Tag it={it} />
          </At>
        );
      })}
      {items.map((it, i) => <Pin key={i} colour="red" {...PRINTS[i].pin} />)}

      {notes.slice(0, 2).map((it, i) => <At key={holdOf(it)} {...SLIPS[i].at} z={2} className="cork-slip"><Pick it={it} box={0.7} fill={1} /></At>)}
      {notes.slice(0, 2).map((it, i) => <Pin key={i} colour={SLIPS[i].colour} {...SLIPS[i].pin} />)}

      <At x={604} y={1240} w={390} r={-3} m={[218, 1732, 336, -3]} z={4} as="button" type="button" className="cork-note" onClick={() => setNoting(true)} aria-label="Leave a note on the wall">
        <Die shape="bubble" fill="#fbe08a" print="dots" ink="#fdeaae" />
        <strong><em>leave</em>a note</strong>
        <img src={A('cork/marks.svg')} alt="" className="cork-marks" />
      </At>

      <Bit src="cork/note-pair.svg" x={556} y={560} w={104} r={-8} m={[52, 640, 74, -6]} z={2} />
      <Bit src="cork/note-one.svg" x={646} y={690} w={92} r={12} m={[550, 1010, 62, 12]} z={2} />
      <Bit src="cork/note-clef.svg" x={600} y={930} w={104} r={5} m={[548, 520, 70, 6]} z={2} />
      <Bit src="cork/note-beam.svg" x={1112} y={820} w={112} r={8} m={[52, 1330, 80, -6]} z={2} />
      <Bit src="cork/burst.svg" x={96} y={800} w={150} m={[548, 1590, 92]} z={2} />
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
