import { Link, paths } from '../app/router';
import { openDesk } from '../app/desk';
import { Board, Cell, holdOf } from './parts';

const CARDS = [
  { shape: 'daisy', fill: '#ffe27a', print: 'dots', ink: '#fff0b0', fits: 0.6, box: 1.1, turn: -2 },
  { shape: 'scallop', fill: '#b48cec', print: 'stripe', ink: '#c4a4f1', fits: 0.62, box: 1.1, turn: 2 },
  { shape: 'flower', fill: '#ff94b5', print: 'gingham', ink: '#ffb2ca', fits: 0.54, box: 1.1, top: 49, turn: -2 },
];

/** Board six, the last: three letters, and how to start your own. */
export default function Notebook({ items }) {
  return (
    <Board name="notebook" label="Make it yours" title="Make it yours" say="That’s today’s wall. A new one goes up at midnight, UTC.">
      <div className="cells three">{items.map((it, i) => <Cell key={holdOf(it)} it={it} {...CARDS[i]} stitch="#fff" />)}</div>
      <div className="nb-words">
        <h3>Got somebody to write to?</h3>
        <p>Open any letter on this wall, take the whole design, and put your own words where the old ones were. Your paper, your words, your stamp.</p>
        <p className="row"><button type="button" className="btn-ink" onClick={openDesk}>Start with a blank sheet</button><Link to={paths.templates()} className="btn-line">See the templates</Link></p>
      </div>
    </Board>
  );
}
