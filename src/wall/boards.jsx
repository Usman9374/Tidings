import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, paths } from '../app/router';
import { beginFromPost, beginFromTemplate, openDesk } from '../app/desk';
import { Dialog, useUi } from '../app/ui';
import { publish } from '../store/posts';
import { chance } from '../store/wall';
import { blankLetter } from '../letter/format';
import { paperOf } from '../letter/styles';
import { fontById } from '../fonts';
import { LetterView } from '../social/LetterView';
import { Avatar, plural } from '../social/bits';
import { SCENE, SCENES, sceneStyle } from '../scenes';
import { VISIT } from '../visit';
import { Board, Hung, Letter, SMALL_THINGS, Says, SmallThing, TurnButton, holdOf, makerOf, shapeOf, useTurn } from './parts';
import { titleOf } from './words';

const PINS = ['pin-ball-brass', 'pin-ball-red', 'pin-ball-blue'];
const lean = (it) => (chance(VISIT + holdOf(it)) - 0.5) * 3; // never enough to reach its neighbour
const pinFor = (it) => PINS[Math.floor(chance(holdOf(it) + VISIT) * PINS.length)];

/** Letters in rows, with a small thing or two somewhere between them. */
function Hang({ name, items, by, straight, things = 1, className = '' }) {
  const out = items.map((it) => <Hung key={holdOf(it)} it={it} by={by === 'pin' ? pinFor(it) : by} turn={straight ? 0 : lean(it)} />);
  for (let i = 0; i < things && items.length > 2; i += 1) {
    const at = 1 + Math.floor(chance(VISIT + name + i) * (out.length - 1));
    out.splice(at, 0, <SmallThing key={'thing' + i} name={SMALL_THINGS[Math.floor(chance(name + i + VISIT) * SMALL_THINGS.length)]} />);
  }
  return <div className={'hang ' + className}>{out}</div>;
}

/** Letters pinned straight to the cork, and slips of paper anybody can leave. */
export function Cork({ items, notes }) {
  const [noting, setNoting] = useState(false);
  return (
    <Board name="cork" label="Pinned up" title="Pinned up" say="Read one, turn it over, or make its paper yours.">
      <Hang name="cork" items={items} by="pin" />
      <div className="hang notes">
        {notes.map((it) => <Hung key={holdOf(it)} it={it} by={pinFor(it)} turn={lean(it)} />)}
        <button type="button" className="cork-note" onClick={() => setNoting(true)}><span>Leave a note of your own</span></button>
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

/** Letters pegged out on a line, with a word that has been going round. */
export function Line({ items, word }) {
  return (
    <Board
      name="line" label="Out on the line" title="Out on the line" say="Just written, and still drying."
      aside={word && <p className="word">A word going round<Link to={paths.tag(word.tag)}>#{word.tag}</Link><small>It’s in {plural(word.posts, 'letter')}{word.first ? <>, like <Link to={paths.post(word.first)}>{word.title}</Link></> : ''}</small></p>}
    >
      <Hang name="line" items={items} by="peg" straight things={0} />
    </Board>
  );
}

const DEEP = SCENES[(SCENES.indexOf(SCENE) + 1) % SCENES.length];
/** Letters that have gone to the bottom of the sea. */
export function Sea({ items }) {
  return (
    <Board name="sea" label="Washed up" title="Washed up" say="Some letters take the long way round." behind={<div className="sea-floor scene" style={sceneStyle(DEEP)} aria-hidden="true" />}>
      <Hang name="sea" items={items} />
    </Board>
  );
}

/** An album: letters held down by their corners, and the first of them ready to be yours. */
export function Album({ items }) {
  const { toast, sorry } = useUi();
  const [first] = items;
  const use = () => { try { if ((first.type === 'post' ? beginFromPost : beginFromTemplate)(first.item.id)) toast('Your other letter is in Drafts.'); } catch (err) { sorry(err); } };
  return (
    <Board name="album" label="From the album" title="From the album" say="Kept for the paper as much as the words." aside={first && <button type="button" className="btn-ink" onClick={use}>Make “{titleOf(first, 22)}” yours</button>}>
      <Hang name="album" items={items} by="corners" straight things={0} />
    </Board>
  );
}

const ICON = {
  shuffle: 'M2 7h3l8 10h5M2 17h3l2.400-3M10.600 10L13 7h5M16 4l3 3-3 3M16 14l3 3-3 3', prev: 'M5 5v14M19 5L8 12l11 7z', next: 'M19 5v14M5 5l11 7L5 19z',
  play: 'M8 5l12 7-12 7z', pause: 'M8 5v14M16 5v14', loop: 'M16 4l3 3-3 3M19 7H8a4 4 0 0 0-4 4v1M8 20l-3-3 3-3M5 17h11a4 4 0 0 0 4-4v-1',
};
const Ctl = ({ name, label, on, ...rest }) => <button type="button" className={'ctl ctl-' + name} aria-label={label} aria-pressed={on} {...rest}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON[name]} /></svg></button>;

/** One letter at a time, as large as it will go, to flick through or be flicked through. */
export function Player({ items }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const root = useRef(null);
  const n = items.length;
  const at = Math.min(i, n - 1);
  useEffect(() => {
    if (!playing || n < 2) return undefined;
    const t = setTimeout(() => {
      // it waits while you are elsewhere on the wall, reading, or in another tab
      const away = document.hidden || (root.current && root.current.closest('[data-still]')) || document.querySelector('[role="dialog"]');
      if (away) { setPlaying('wait'); return; }
      if (at === n - 1 && !loop) setPlaying(false); else setI((at + 1) % n);
    }, 3600);
    return () => clearTimeout(t);
  }, [playing, at, n, loop]);
  useEffect(() => { if (playing === 'wait') { const t = setTimeout(() => setPlaying(true), 400); return () => clearTimeout(t); } return undefined; }, [playing]);
  const now = items[at];
  if (!now) return null;
  const any = () => setI((v) => (v + 1 + Math.floor(Math.random() * (n - 1))) % n);
  return (
    <Board name="player" label="Letters to flick through" title="Flick through" say="With great paper comes great correspondence.">
      <div className="player" ref={root}>
        <Stage key={holdOf(now)} it={now} />
        <div className="player-side">
          <Licence it={now} />
          <div className="ctls">
            <Ctl name="shuffle" label="Any letter" onClick={any} disabled={n < 2} />
            <Ctl name="prev" label="Letter before" onClick={() => setI((at - 1 + n) % n)} disabled={n < 2} />
            <Ctl name={playing ? 'pause' : 'play'} label={playing ? 'Stop turning them over' : 'Turn them over for me'} onClick={() => setPlaying((p) => !p)} disabled={n < 2} />
            <Ctl name="next" label="Next letter" onClick={() => setI((at + 1) % n)} disabled={n < 2} />
            <Ctl name="loop" label="Go round again at the end" on={loop} onClick={() => setLoop((v) => !v)} />
          </div>
          <p className="player-n" aria-live="polite">{at + 1} of {n}</p>
        </div>
      </div>
    </Board>
  );
}

/** The letter that is up: always the same space, whatever its shape, so nothing below it moves. */
function Stage({ it }) {
  const sheet = useRef(null);
  const [side, flip] = useTurn(sheet);
  return (
    <figure className="stage">
      <div className="stage-box"><div className="stage-letter" style={{ '--a': shapeOf(it) }}><Letter it={it} side={side} sheetRef={sheet} /></div></div>
      <figcaption><Says it={it} side={side} /><TurnButton side={side} onClick={flip} what={titleOf(it, 34)} /></figcaption>
    </figure>
  );
}

/** Who wrote it, on a card that says so. Only what they have told Tidings themselves. */
function Licence({ it }) {
  const u = makerOf(it);
  const l = it.item.letter;
  return (
    <div className="lic paper">
      <p className="lic-head">Letter writer’s licence</p>
      <Link to={paths.person(u)} className="lic-who"><Avatar user={u} size={56} /><b>{u.name}</b></Link>
      <dl>
        {u.joinedAt && <div><dt>Since</dt><dd>{new Date(u.joinedAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</dd></div>}
        <div><dt>Paper</dt><dd>{paperOf(l.medium, l.paperId).label}</dd></div><div><dt>Hand</dt><dd>{fontById(l.fontId).label}</dd></div>
      </dl>
    </div>
  );
}

/** The last board: a few more, and how to start your own. */
export function Last({ items }) {
  return (
    <Board name="last" label="Your turn" title="Your turn" say="That’s the wall. It’s hung differently every time you come in.">
      <Hang name="last" items={items} by="pin" things={0} />
      <div className="your-turn paper">
        <h3>Got somebody to write to?</h3>
        <p>Open any letter on this wall, take the whole design, and put your own words where the old ones were.</p>
        <p className="row"><button type="button" className="btn-ink" onClick={openDesk}>Start with a blank sheet</button><Link to={paths.templates()} className="btn-line">See the templates</Link></p>
      </div>
    </Board>
  );
}

const PLAIN = [['cork', 'pin'], ['line', 'peg'], ['sea'], ['album', 'corners']];
/** A board with nothing on it but letters, for the wall when it is showing one kind. */
export function Plain({ items, i, label }) {
  const [name, by] = PLAIN[(i + (VISIT % PLAIN.length)) % PLAIN.length];
  return (
    <Board name={name} label={label} behind={name === 'sea' ? <div className="sea-floor scene" style={sceneStyle(DEEP)} aria-hidden="true" /> : null}>
      <Hang name={'plain' + i} items={items} by={by} straight={by === 'peg' || by === 'corners'} things={by === 'peg' || by === 'corners' ? 0 : 1} />
    </Board>
  );
}
