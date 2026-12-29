import { KIND_NAME } from '../letter/format';
import { paperOf } from '../letter/styles';
import { Bit, Board, Cell, holdOf } from './parts';

const CARDS = [
  { shape: 'scallop', fill: '#fbf0b4', print: 'dots', ink: '#fdf7d6', fits: 0.62, turn: 2 },
  { shape: 'heart', fill: '#ffb6d6', print: 'gingham', ink: '#ffcbe1', fits: 0.55, box: 0.86, top: 43, turn: -2 },
  { shape: 'cloud', fill: '#e6d5fb', print: 'stripe', ink: '#efe3fd', fits: 0.52, box: 0.8, top: 52, turn: 2 },
  { shape: 'daisy', fill: '#ffd3a6', print: 'dots', ink: '#ffe2c4', fits: 0.6, turn: -2 },
  { shape: 'flower', fill: '#bfe0f6', print: 'gingham', ink: '#d3eafa', fits: 0.54, top: 49, turn: 2 },
];
const BEADS = [['T', 'pink'], ['I', 'lilac'], ['D', 'blue'], ['I', 'pink'], ['N', 'blue'], ['G', 'orange'], ['S', 'pink']];

/** Board five: five cut-outs on a gingham cloth, and a row of sweets. */
export default function Gingham({ items }) {
  return (
    <Board name="gingham" label="On the gingham" title="On the gingham" say="Small letters for small occasions." aside={<p className="beads" aria-hidden="true">{BEADS.map(([l, c], i) => <i key={i} className={'bead bead-' + c}><b>{l}</b></i>)}</p>}>
      <div className="cells three">
        {items.map((it, i) => { const l = it.item.letter; return <Cell key={holdOf(it)} it={it} {...CARDS[i]} stitch="#fff"><small className="says">{KIND_NAME[l.medium]} · {paperOf(l.medium, l.paperId).label}</small></Cell>; })}
        <div className="sweets" aria-hidden="true"><Bit src="gingham/bear-gold.webp" /><Bit src="gingham/heart.webp" /><Bit src="gingham/bear-grape.webp" /><Bit src="gingham/sweet-peach.webp" /><Bit src="gingham/tin-a.webp" /><Bit src="gingham/sweet-pink.webp" /></div>
      </div>
    </Board>
  );
}
