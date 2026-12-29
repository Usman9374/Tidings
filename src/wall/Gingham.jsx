import { Link } from '../app/router';
import { fontById } from '../fonts';
import { KIND_NAME } from '../letter/format';
import { paperOf } from '../letter/styles';
import { At, Bit, Board, Pick, holdOf, linkOf, makerOf } from './parts';
import { fit, titleOf } from './words';

const CARDS = [
  { look: 'a', at: { x: 294, y: 392, w: 416, r: 9.6, m: [296, 404, 520, 5] } },
  { look: 'b', at: { x: 208, y: 713, w: 432, r: -8.6, m: [290, 1180, 520, -5] } },
  { look: 'c', at: { x: 726, y: 236, w: 426, r: -14.7, m: [310, 790, 520, -5] } },
  { look: 'd', at: { x: 334, y: 1012, w: 424, r: -1.4, m: [300, 1962, 520, -2] } },
  { look: 'e', at: { x: 737, y: 822, w: 420, r: 16.6, m: [306, 1576, 520, 5] } },
];
const BEADS = [['T', 'pink', 527, 470, 3], ['I', 'lilac', 586, 496, -5], ['D', 'blue', 645, 470, 0], ['I', 'pink', 736, 470, -9], ['N', 'blue', 797, 476, 2], ['G', 'orange', 766, 566, -1], ['S', 'pink', 853, 581, -4]];
const BEADS_M = [[92, 86, 4], [162, 106, -6], [232, 82, 2], [302, 104, -8], [372, 84, 5], [442, 106, -3], [512, 84, 6]];
// [x, y, width, turn, which, and where on a phone]
const TINS = [[182, 40, 50, 0, 'a', [40, 190]], [71, 146, 48, 10, 'a', null], [118, 150, 46, -10, 'b', [560, 176]], [134, 186, 46, 20, 'a', null], [250, 118, 46, 0, 'b', null], [8, 160, 44, 0, 'a', null], [364, 38, 46, 8, 'b', [470, 206]], [440, 104, 46, 0, 'c', [40, 640]], [410, 70, 44, 24, 'a', null], [442, 54, 44, 12, 'b', null], [564, 90, 50, 0, 'a', [566, 610]], [516, 150, 46, 14, 'c', null], [889, 166, 46, -8, 'c', [562, 660]], [922, 122, 50, 6, 'a', null], [88, 512, 48, 0, 'b', [30, 990]], [435, 390, 46, 12, 'a', null], [480, 420, 44, 0, 'b', null], [514, 406, 44, 30, 'a', null], [790, 446, 40, 0, 'c', null], [912, 480, 46, 0, 'c', [30, 1384]], [902, 522, 46, 14, 'a', null], [848, 660, 46, 10, 'b', [566, 1420]], [894, 676, 40, 0, 'a', null], [764, 606, 46, 20, 'b', null], [504, 704, 50, 0, 'b', null], [518, 744, 44, 30, 'a', null], [60, 934, 46, 6, 'b', [28, 1776]], [680, 1066, 92, 8, 'a', [540, 2150, 76]], [766, 1006, 44, 0, 'b', null], [596, 1120, 46, 22, 'c', null]];

/** Board five: five coloured cards on a gingham cloth, and whatever got spilled on it. */
export default function Gingham({ items, day }) {
  return (
    <Board name="gingham" label="On the gingham" size={[960, 1210]} phone={[600, 2210]} max={1060} back={<><div className="gh-shade" /><div className="gh-cloth" /></>}>
      <Bit src="gingham/paper-plum.webp" x={-74} y={262} w={720} r={-3} m={[70, 90, 460, -3]} z={0} />
      <Bit src="gingham/glitter.webp" x={390} y={92} w={330} r={8} m={[470, 160, 330, 8]} z={0} />
      <Bit src="gingham/paper-lilac.webp" x={890} y={250} w={690} r={3} m={[500, 736, 460, 3]} z={0} />
      <Bit src="gingham/glitter.webp" x={890} y={800} w={600} r={-60} m={[500, 1612, 480, -60]} z={0} />
      <Bit src="gingham/glitter.webp" x={120} y={590} w={300} r={90} m={null} z={0} />
      <Bit src="gingham/paper-pink.webp" x={262} y={396} w={470} r={2.5} m={[280, 420, 560, -1]} z={0} />
      <At x={850} y={310} w={390} r={-9} m={[420, 880, 380, -9]} z={0} className="gh-scallop" />
      <Bit src="gingham/lined.svg" x={330} y={1124} w={880} r={13} m={[300, 2130, 700, 6]} z={0} />
      <Bit src="gingham/scrap.svg" x={672} y={984} w={150} r={8} m={[470, 1770, 140, 8]} z={0} />

      {BEADS.map(([l, c, x, y, r], i) => <At key={i} x={x} y={y} w={62} r={r} m={[BEADS_M[i][0], BEADS_M[i][1], 72, BEADS_M[i][2]]} z={3} className={'bead bead-' + c}><b aria-hidden="true">{l}</b></At>)}

      {items.map((it, i) => {
        const c = CARDS[i];
        const l = it.item.letter;
        const { lines, size } = fit(titleOf(it, 24), 40, 13, 3, c.look === 'd' ? 0.56 : 0.5);
        return (
          <At key={holdOf(it)} {...c.at} z={i === 3 ? 1 : 2} className={'gh gh-' + c.look}>
            <p className="gh-head">Tidings, {day.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}<br />[{KIND_NAME[l.medium]}]</p><i className="gh-no">0{i + 1}</i>
            <Pick it={it} box={0.86} fill={1} className="gh-letter" />
            <Link to={linkOf(it)} className="gh-title" tabIndex={-1} style={{ fontSize: size.toFixed(2) + 'cqw' }}>{lines.map((t) => <span key={t}>{t}</span>)}</Link>
            <p className="gh-by">Written by {makerOf(it).name}<br />Paper, {paperOf(l.medium, l.paperId).label}<br />Hand, {fontById(l.fontId).label}</p>
          </At>
        );
      })}

      <Bit src="shared/pin-ball-brass.svg" x={707} y={106} w={34} m={[300, 622, 36]} z={4} />
      <Bit src="gingham/clip.svg" x={327} y={548} w={40} r={-6} m={[450, 1004, 44, -4]} z={4} />
      <Bit src="gingham/bear-gold.webp" x={86} y={250} w={84} r={-6} m={[52, 596, 84, -10]} z={4} />
      <Bit src="gingham/bear-grape.webp" x={946} y={930} w={92} r={10} m={[556, 1748, 88, 10]} z={4} />
      <Bit src="gingham/sweet-pink.webp" x={450} y={838} w={92} r={-6} m={[548, 1372, 88, -6]} z={4} />
      <Bit src="gingham/sweet-peach.webp" x={108} y={1056} w={84} r={8} m={[60, 2146, 84, 8]} z={4} />
      <Bit src="gingham/heart.webp" x={906} y={372} w={158} r={12} m={[548, 968, 112, 12]} z={4} />
      {TINS.map(([x, y, w, r, k, m], i) => <Bit key={i} src={`gingham/tin-${k}.webp`} x={x} y={y} w={w * 1.16} r={r} m={m && [m[0], m[1], m[2] || 56, r]} z={i % 3 ? 3 : 1} />)}
    </Board>
  );
}
