import { Link, paths } from '../app/router';
import { beginFromPost, beginFromTemplate } from '../app/desk';
import { useUi } from '../app/ui';
import { useLive } from '../store/live';
import { usesOf } from '../store/uses';
import { KIND_NAME } from '../letter/format';
import { paperOf } from '../letter/styles';
import { plural } from '../social/bits';
import { Board, Cell, holdOf } from './parts';
import { Die } from './shapes';
import { titleOf } from './words';

const CARDS = [
  { shape: 'scallop', fill: '#bfd957', print: 'dots', ink: '#d3e782', fits: 0.6, box: 1.1, turn: -2 },
  { shape: 'flower', fill: '#f888ae', print: 'gingham', ink: '#fba9c5', fits: 0.54, box: 1.1, turn: 2, top: 49 },
  { shape: 'daisy', fill: '#74c3ee', print: 'stripe', ink: '#93d1f3', fits: 0.58, box: 1.1, turn: -1.5 },
];
const MINIS = [{ shape: 'heart', fill: '#ff8fba', print: 'dots', ink: '#ffb0cf', top: 44, box: 0.8 }, { shape: 'daisy', fill: '#ffc061', print: 'stripe', ink: '#ffcf86' }, { shape: 'scallop', fill: '#7fd0a5', print: 'dots', ink: '#a5e0c0' }, { shape: 'flower', fill: '#b79bee', print: 'gingham', ink: '#c8b1f4' }];

function Says({ it }) {
  const uses = useLive(() => usesOf(it.type, it.item.id), [it.item.id]);
  const l = it.item.letter;
  // how often it has really been used; and when it hasn't, simply what it is
  return <small className="says">{uses ? `made theirs by ${uses}` : `${KIND_NAME[l.medium]} · ${paperOf(l.medium, l.paperId).label}`}</small>;
}

/** Board two: a pegboard, with the word of the day and today's favourites. */
export default function Peg({ items, word }) {
  const { toast, sorry } = useUi();
  const [first] = items;
  const use = () => { try { if ((first.type === 'post' ? beginFromPost : beginFromTemplate)(first.item.id)) toast('Your other letter is in Drafts.'); } catch (err) { sorry(err); } };
  return (
    <Board name="peg" label="Today’s favourites" title="Today’s favourites" say="Designs people keep coming back to. Any of them can be yours.">
      <div className="cells four">
        <div className="word"><Die shape="scallop" fill="#fffefc" print="grid" ink="#dbe4ee" />
          <div>{word
            ? <><p>today’s word is</p><h3 className={word.tag.length > 9 ? 'long' : ''}><Link to={paths.tag(word.tag)}>{word.tag}</Link></h3><p>It’s in {plural(word.posts, 'letter')}{word.first ? <>, like <Link to={paths.post(word.first)}>{word.title}</Link></> : ''}</p></>
            : <><p>today’s word is</p><h3>hello</h3><p>Somebody has to say it first.</p></>}</div>
        </div>
        {items.slice(0, 3).map((it, i) => <Cell key={holdOf(it)} it={it} {...CARDS[i]} stitch="#fff"><Says it={it} /></Cell>)}
      </div>
      <div className="cells four small">{items.slice(3).map((it, i) => <Cell key={holdOf(it)} it={it} fits={0.58} box={0.9} {...MINIS[i]} />)}</div>
      {first && <div className="peg-go"><button type="button" className="btn-ink" onClick={use}>Make “{titleOf(first, 26)}” yours</button><p>The whole design, with words of your own.</p></div>}
    </Board>
  );
}
