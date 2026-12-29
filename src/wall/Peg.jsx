import { Link, paths } from '../app/router';
import { beginFromPost, beginFromTemplate } from '../app/desk';
import { useUi } from '../app/ui';
import { useLive } from '../store/live';
import { usesOf } from '../store/uses';
import { KIND_NAME } from '../letter/format';
import { paperOf } from '../letter/styles';
import { plural } from '../social/bits';
import { At, Board, Pick, Pin, holdOf, linkOf, makerOf } from './parts';
import { titleOf } from './words';

const CARDS = [
  { at: { x: 256, y: 766, w: 207, r: -4.6, m: [160, 622, 244, -4] }, pin: { x: 251, y: 623, w: 46, m: [156, 440, 40] }, colour: 'blue', mat: '#a3a531' },
  { at: { x: 456, y: 769, w: 176, r: 2.6, m: [434, 636, 236, 3] }, pin: { x: 465, y: 607, w: 46, m: [444, 446, 40] }, colour: 'lime', mat: '#7d1019' },
  { at: { x: 650, y: 779, w: 174, r: -2.5, m: [162, 1020, 238, -2] }, pin: { x: 643, y: 619, w: 46, m: [156, 842, 40] }, colour: 'pink', mat: '#1a86d0' },
];
const MINIS = [
  { at: { x: 216, y: 1118, w: 134, r: 4, m: [364, 930, 128, 4] }, mat: '#e7e4f3' }, { at: { x: 372, y: 1128, w: 134, r: -3.5, m: [498, 940, 126, -3] }, mat: '#bb4a2a' },
  { at: { x: 528, y: 1116, w: 134, r: 3, m: [362, 1092, 126, -4] }, mat: '#0f7a3e' }, { at: { x: 684, y: 1126, w: 134, r: -3, m: [500, 1100, 128, 4] }, mat: '#f2b705' },
];

function Says({ it }) {
  const uses = useLive(() => usesOf(it.type, it.item.id), [it.item.id]);
  const l = it.item.letter;
  // how often it has really been used; and when it hasn't, simply what it is
  return <small className="peg-says">{uses ? `made theirs by ${uses}` : `${KIND_NAME[l.medium]} · ${paperOf(l.medium, l.paperId).label}`}</small>;
}

/** Board two: a white pegboard in a brushed metal frame, neatly kept. */
export default function Peg({ items, day, word }) {
  const { toast, sorry } = useUi();
  const cards = items.slice(0, 3);
  const minis = items.slice(3);
  const [first] = cards;
  const use = () => { try { if ((first.type === 'post' ? beginFromPost : beginFromTemplate)(first.item.id)) toast('Your other letter is in Drafts.'); } catch (err) { sorry(err); } };
  return (
    <Board name="peg" label="Today’s board" size={[900, 1560]} phone={[600, 1580]} max={860}>
      <At x={300} y={90} w={520} m={[206, 58, 364]} className="peg-title"><h2>TODAY’S BOARD</h2></At>
      <At x={790} y={90} w={140} m={[508, 58, 134]} className="peg-day"><span><b>{day.getDate()}</b><i>{day.toLocaleDateString('en-GB', { month: 'short' })}</i></span></At>

      <div className="peg-frame"><div className="peg-holes" /></div>
      <At x={266} y={222} w={226} m={[142, 156, 226]} z={2} className="peg-label">MADE ON TIDINGS</At>
      <At x={686} y={208} w={98} r={8} m={[512, 160, 96, 8]} z={4} className="peg-love">I ♥<br />LETTERS</At>

      <At x={451} y={377} w={580} r={-1.2} m={[300, 296, 536, -1.4]} z={2} className="peg-word">
        {word ? (
          <><p>TODAY’S WORD IS</p><h3 className={word.tag.length > 12 ? 'long' : ''}><Link to={paths.tag(word.tag)}>{word.tag}</Link></h3><p className="peg-about">You’ll find it in {plural(word.posts, 'letter')}, {word.first ? <>like <Link to={paths.post(word.first)}><mark>{word.title}</mark></Link> by {word.by}.</> : 'if you look.'}</p></>
        ) : <><p>TODAY’S WORD IS</p><h3>HELLO</h3><p className="peg-about">Somebody has to say it first. <mark>Dear you</mark> will do.</p></>}
      </At>
      <Pin colour="red" x={450} y={268} w={46} m={[300, 206, 40]} />

      {cards.map((it, i) => (
        <At key={holdOf(it)} {...CARDS[i].at} z={3} className="peg-card">
          <span className="peg-photo" style={{ backgroundColor: CARDS[i].mat }}><Pick it={it} box={i ? 1.42 : 1.02} fill={0.86} /></span>
          <Link to={linkOf(it)} className="peg-cap" tabIndex={-1}><b>{titleOf(it, 24)}</b><span>{makerOf(it).name}</span><Says it={it} /></Link>
        </At>
      ))}
      {cards.map((it, i) => <Pin key={i} colour={CARDS[i].colour} {...CARDS[i].pin} />)}

      {minis.length > 0 && <At x={236} y={1006} w={166} m={null} z={2} className="peg-more">+{minis.length} MORE UP HERE</At>}
      <At x={716} y={966} w={78} r={14} m={[546, 806, 70, 14]} z={4} className="peg-dotty"><span /></At>
      {minis.map((it, i) => <At key={holdOf(it)} {...MINIS[i].at} z={3} className="peg-mini"><span style={{ backgroundColor: MINIS[i].mat }}><Pick it={it} box={1} fill={0.86} /></span></At>)}
      {minis.map((it, i) => <Pin key={i} colour="red" x={MINIS[i].at.x + 4} y={MINIS[i].at.y - 68} w={34} m={[MINIS[i].at.m[0], MINIS[i].at.m[1] - 64, 32]} />)}

      <At x={213} y={1274} w={122} r={-3} m={[112, 1290, 130, -4]} z={2} className="peg-tag pink">&lt;333*</At>
      <At x={400} y={1272} w={150} r={6} m={[300, 1296, 158, 5]} z={2} className="peg-tag lime">WR1T3 M3!</At>
      <At x={612} y={1276} w={178} m={[486, 1290, 160, 0]} z={2} className="peg-tag black">S3AL3D!</At>

      {first && <At x={450} y={1420} w={760} m={[300, 1448, 556]} z={6} as="button" type="button" className="peg-go" onClick={use}><span>Make it yours ✧</span><i>→</i></At>}
      {first && <At x={450} y={1508} w={760} m={[300, 1532, 556]} className="peg-hint">starts you off in “{titleOf(first, 26)}”, with words of your own</At>}
    </Board>
  );
}
