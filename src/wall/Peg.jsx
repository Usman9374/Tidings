import { Link, paths } from '../app/router';
import { beginFromPost, beginFromTemplate } from '../app/desk';
import { useUi } from '../app/ui';
import { useLive } from '../store/live';
import { usesOf } from '../store/uses';
import { KIND_NAME } from '../letter/format';
import { paperOf } from '../letter/styles';
import { plural } from '../social/bits';
import { At, Board, Pick, Pin, holdOf } from './parts';
import { Die, Tag } from './shapes';
import { titleOf } from './words';

const CARDS = [
  { at: { x: 238, y: 712, w: 252, r: -4, m: [166, 660, 282, -4] }, pin: { x: 232, y: 584, w: 44, m: [160, 516, 40] }, colour: 'blue', shape: 'scallop', fill: '#c3cf52', print: 'dots', ink: '#d6e07a', fits: 0.6 },
  { at: { x: 452, y: 770, w: 262, r: 3, m: [434, 760, 282, 4] }, pin: { x: 460, y: 636, w: 44, m: [444, 616, 40] }, colour: 'lime', shape: 'flower', fill: '#f0608f', print: 'gingham', ink: '#f98db0', fits: 0.53 },
  { at: { x: 664, y: 712, w: 252, r: 4, m: [166, 1024, 282, 3] }, pin: { x: 672, y: 584, w: 44, m: [172, 880, 40] }, colour: 'pink', shape: 'daisy', fill: '#58b4ea', print: 'stripe', ink: '#7cc7f2', fits: 0.58 },
];
const MINIS = [
  { at: { x: 208, y: 1070, w: 164, r: -5, m: [390, 1076, 146, -5] }, shape: 'heart', fill: '#ff8fbd', top: 44 }, { at: { x: 370, y: 1096, w: 158, r: 4, m: [520, 1130, 146, 5] }, shape: 'daisy', fill: '#ffb347', top: 50 },
  { at: { x: 532, y: 1072, w: 158, r: -3, m: [384, 1240, 146, 4] }, shape: 'scallop', fill: '#6cc79a', top: 50 }, { at: { x: 694, y: 1096, w: 162, r: 5, m: [520, 1290, 146, -5] }, shape: 'flower', fill: '#b79af0', top: 49 },
];

function Says({ it }) {
  const uses = useLive(() => usesOf(it.type, it.item.id), [it.item.id]);
  const l = it.item.letter;
  // how often it has really been used; and when it hasn't, simply what it is
  return <small className="peg-says">{uses ? `made theirs by ${uses}` : `${KIND_NAME[l.medium]} · ${paperOf(l.medium, l.paperId).label}`}</small>;
}

/** Board two: a white pegboard in a round-shouldered frame, with today's favourites on it. */
export default function Peg({ items, day, word }) {
  const { toast, sorry } = useUi();
  const cards = items.slice(0, 3);
  const minis = items.slice(3);
  const [first] = cards;
  const use = () => { try { if ((first.type === 'post' ? beginFromPost : beginFromTemplate)(first.item.id)) toast('Your other letter is in Drafts.'); } catch (err) { sorry(err); } };
  return (
    <Board name="peg" label="Today’s board" size={[900, 1550]} phone={[600, 1650]} max={860}>
      <At x={300} y={90} w={520} m={[206, 58, 364]} className="peg-title"><h2>Today’s board</h2></At>
      <At x={790} y={90} w={140} m={[508, 58, 134]} className="peg-day"><span><b>{day.getDate()}</b><i>{day.toLocaleDateString('en-GB', { month: 'short' })}</i></span></At>

      <div className="peg-frame"><div className="peg-holes" /></div>
      <At x={452} y={222} w={210} r={-2} m={[300, 166, 210, -2]} z={3} className="peg-label">made on Tidings</At>
      <At x={704} y={318} w={122} r={12} m={[512, 214, 108, 12]} z={4} className="peg-love"><Die shape="heart" fill="#57d3dc" print="dots" ink="#86e6ec" /><b>I ♥<br />letters</b></At>

      <At x={420} y={412} w={490} r={-2} m={[284, 348, 500, -2]} z={2} className="peg-word">
        <Die shape="cloud" fill="#fffdf8" print="grid" ink="#cfdcef" />
        {word ? (
          <><p>today’s word is</p><h3 className={word.tag.length > 9 ? 'long' : ''}><Link to={paths.tag(word.tag)}>{word.tag}</Link></h3><p className="peg-about">You’ll find it in {plural(word.posts, 'letter')}, {word.first ? <>like <Link to={paths.post(word.first)}><mark>{word.title}</mark></Link> by {word.by}.</> : 'if you look.'}</p></>
        ) : <><p>today’s word is</p><h3>hello</h3><p className="peg-about">Somebody has to say it first. <mark>Dear you</mark> will do.</p></>}
      </At>

      {cards.map((it, i) => {
        const { at, shape, fill, print, ink, fits } = CARDS[i];
        return (
          <At key={holdOf(it)} {...at} z={3} className="peg-card">
            <Die shape={shape} fill={fill} print={print} ink={ink} stitch="#fff" />
            <span className="on-die" style={{ width: fits * 100 + '%' }}><Pick it={it} box={1.12} fill={1} /></span>
            <Tag it={it}><Says it={it} /></Tag>
          </At>
        );
      })}
      {cards.map((it, i) => <Pin key={i} colour={CARDS[i].colour} {...CARDS[i].pin} />)}

      {minis.map((it, i) => <At key={holdOf(it)} {...MINIS[i].at} z={3} className="peg-mini"><Die shape={MINIS[i].shape} fill={MINIS[i].fill} /><span className="on-die" style={{ width: '58%', top: MINIS[i].top + '%' }}><Pick it={it} box={0.9} fill={1} /></span></At>)}

      <At x={232} y={1232} w={130} r={-5} m={[96, 1286, 124, -6]} z={2} className="peg-tag pink">&lt;333</At>
      <At x={450} y={1244} w={196} r={2} m={[196, 1382, 190, 3]} z={2} className="peg-tag lime">wr1t3 m3!</At>
      <At x={664} y={1236} w={150} r={5} m={[414, 1404, 146, 4]} z={2} className="peg-tag sky">s3al3d</At>

      {first && <At x={450} y={1420} w={560} m={[300, 1528, 500]} z={6} as="button" type="button" className="peg-go" onClick={use}><span>Make it yours ✧</span><i>→</i></At>}
      {first && <At x={450} y={1496} w={760} m={[300, 1602, 556]} className="peg-hint">starts you off in “{titleOf(first, 26)}”, with words of your own</At>}
    </Board>
  );
}
