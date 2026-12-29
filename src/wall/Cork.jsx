import { useMemo, useState } from 'react';
import { Dialog, useUi } from '../app/ui';
import { publish } from '../store/posts';
import { blankLetter } from '../letter/format';
import { fontById } from '../fonts';
import { LetterView } from '../social/LetterView';
import { Bit, Board, Cell, holdOf } from './parts';
import { Die } from './shapes';

const CARDS = [
  { shape: 'flower', fill: '#7cc6ec', print: 'dots', ink: '#a9dcf5', fits: 0.58, box: 1.05, top: 49, turn: -3, pin: 'red' },
  { shape: 'scallop', fill: '#c9a6ec', print: 'gingham', ink: '#b184e0', fits: 0.62, box: 1.05, turn: 3, pin: 'blue' },
  { shape: 'heart', fill: '#f58ab8', print: 'stripe', ink: '#f9a5c9', fits: 0.55, box: 0.86, top: 43, turn: 2, pin: 'lime', pinAt: 11 },
  { shape: 'daisy', fill: '#a5d9b5', print: 'dots', ink: '#c6ead0', fits: 0.6, turn: -2, pin: 'pink' },
];

const Sign = () => (
  <svg viewBox="-8 0 262 124" className="cork-logo" aria-hidden="true">
    <g fill="none" stroke="#fffefc" strokeWidth="17" strokeLinejoin="round" className="cork-logo-cut">
      <text x="4" y="58" transform="rotate(-6 60 50)">tidings</text><text x="118" y="106" transform="rotate(4 170 90)">wall</text>
      <path d="M14 78l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" /><path d="M226 40l4 8 9 1-6 7 1 9-8-4-8 4 1-9-6-7 9-1z" />
    </g>
    <text x="4" y="58" fill="#ee5fa5" transform="rotate(-6 60 50)">tidings</text><text x="118" y="106" fill="#3aa3dc" transform="rotate(4 170 90)">wall</text>
    <path d="M14 78l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill="#f4cf3c" /><path d="M226 40l4 8 9 1-6 7 1 9-8-4-8 4 1-9-6-7 9-1z" fill="#ee6fae" />
  </svg>
);

/** Board one: today's letters, pinned straight to the cork as they are. */
export default function Cork({ items, notes, day }) {
  const [noting, setNoting] = useState(false);
  return (
    <Board
      name="cork" label="On the wall today" title="On the wall today" aside={<Sign />}
      say={day.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
    >
      <div className="cells pairs">
        {items.slice(0, 2).map((it, i) => <Cell key={holdOf(it)} it={it} {...CARDS[i]} stitch="#fff" className="print" />)}
        <div className="tunes" aria-hidden="true"><Bit src="cork/note-pair.svg" /><Bit src="cork/note-one.svg" /></div>
        {items.slice(2, 4).map((it, i) => <Cell key={holdOf(it)} it={it} {...CARDS[i + 2]} stitch="#fff" className="print" />)}
        <div className="tunes" aria-hidden="true"><Bit src="cork/note-clef.svg" /><Bit src="cork/note-beam.svg" /></div>
      </div>
      <div className="cells four small">
        <Bit className="spinning" src="cork/record-red.svg" />
        {notes.slice(0, 2).map((it, i) => <Cell key={holdOf(it)} it={it} box={0.76} turn={i ? 3 : -3} pin={i ? 'pink' : 'blue'} className="slip" />)}
        <button type="button" className="cork-note" onClick={() => setNoting(true)} aria-label="Leave a note on the wall"><Die shape="bubble" fill="#fbe08a" print="dots" ink="#fdeaae" /><strong><em>leave</em>a note</strong></button>
      </div>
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
