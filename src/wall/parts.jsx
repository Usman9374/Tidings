// Tidings — what every board on the wall is put together from.
//
// A board is a panel with letters hung on it in rows. Letters come in every
// shape and in a different order each time, so nothing here counts on which one
// goes where: a row is filled with as many as it holds, and they grow together,
// all to one height, until they fill it (.hang in wall.css). Nothing on a board
// can come to lie over anything else, however wide the page is.

import { createContext, startTransition, useContext, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import * as M from '../motion';
import { Link, paths } from '../app/router';
import { userOf } from '../store/accounts';
import { paperOf } from '../letter/styles';
import { excerpt, nothingOnBack } from '../letter/format';
import { LetterView } from '../social/LetterView';
import { A } from '../ui/art';
import { R } from '../assets';
import { OBJECTS } from '../data';
import { Mark } from '../social/bits';
import { Die } from './shapes';
import { titleOf } from './words';

const Near = createContext(false);

// Boards waiting to be filled in, taken one at a time when the page is at rest.
const waiting = [];
let turn = 0;
const next = () => {
  turn = 0;
  if (!waiting.length) return;
  if (!document.documentElement.hasAttribute('data-scrolling')) waiting.shift()();
  turn = setTimeout(next, 260);
};
function whenQuiet(fn) {
  waiting.push(fn);
  if (!turn) turn = setTimeout(next, 1500);
  return () => { const i = waiting.indexOf(fn); if (i >= 0) waiting.splice(i, 1); };
}

/** A panel of the wall: `title` and `say` head it, `aside` stands at the other end of that line. */
export function Board({ name, label, title, say, aside, behind, children }) {
  const el = useRef(null);
  const [near, setNear] = useState(false);
  // the letters of a board far off are only the room they will take. They are
  // drawn while nothing else is going on, one board at a time, and in any case
  // before you get to it
  useEffect(() => {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { startTransition(() => setNear(true)); io.disconnect(); } }, { rootMargin: '1100px 0px' });
    io.observe(el.current);
    const forget = whenQuiet(() => startTransition(() => setNear(true)));
    return () => { io.disconnect(); forget(); };
  }, []);
  // the papers are unpacked ahead of time, so that none turns up after its writing
  useEffect(() => {
    if (!near) return undefined;
    let on = true;
    const ready = async () => { for (const i of el.current ? el.current.querySelectorAll('.pick-letter img') : []) { if (!on) return; await i.decode().catch(() => {}); } };
    const forget = whenQuiet(ready);
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) ready(); }, { rootMargin: '1400px 0px' });
    io.observe(el.current);
    return () => { on = false; forget(); io.disconnect(); };
  }, [near]);
  // and what is out of sight keeps still
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => el.current && el.current.toggleAttribute('data-still', !e.isIntersecting), { rootMargin: '80px 0px' });
    io.observe(el.current);
    return () => io.disconnect();
  }, []);
  return (
    <section ref={el} className={'board board-' + name} aria-label={label}>
      {behind}
      <div className="board-in">
        {title && <header className="board-top"><div><h2>{title}</h2>{say && <p>{say}</p>}</div>{aside}</header>}
        <Near.Provider value={near}>{children}</Near.Provider>
      </div>
    </section>
  );
}

export const shapeOf = (it) => paperOf(it.item.letter.medium, it.item.letter.paperId).aspect;
export const linkOf = (it) => (it.type === 'post' ? paths.post(it.item) : paths.template(it.item));
export const holdOf = (it) => it.type + '/' + it.item.id;
export const makerOf = (it) => userOf(it.item.authorId) || { name: 'Somebody', username: '' };

/** Turn a letter over where it is: which side is up, and what turns it. */
export function useTurn(ref) {
  const [side, setSide] = useState('front');
  const busy = useRef(false);
  const turn = () => {
    if (busy.current) return;
    busy.current = true;
    Promise.resolve(M.turn(ref.current, () => flushSync(() => setSide((s) => (s === 'front' ? 'back' : 'front'))))).finally(() => { busy.current = false; });
  };
  return [side, turn];
}

/** The letter itself. Pressing it opens it. */
export function Letter({ it, side = 'front', sheetRef }) {
  const near = useContext(Near);
  return (
    <Link to={linkOf(it)} className="pick-letter" data-hold={holdOf(it)} style={{ aspectRatio: near ? undefined : '1 / ' + shapeOf(it) }} aria-label={`Read ${titleOf(it)}, by ${makerOf(it).name}`}>
      {near && <LetterView letter={it.item.letter} side={side} sheetRef={sheetRef} at={it.item.createdAt} eager label={side === 'front' ? excerpt(it.item.letter, 90) : 'The back of the letter'} />}
    </Link>
  );
}

export function TurnButton({ side, onClick, what }) {
  return <button type="button" className="turn-over" onClick={onClick} aria-pressed={side === 'back'} aria-label={`Turn ${what} over`} title="Turn it over"><Mark name="turn" size={20} /></button>;
}

/** What a letter is called and who wrote it, or what turned up on its back. */
export function Says({ it, side, children }) {
  const bare = side === 'back' && nothingOnBack(it.item.letter);
  return <Link to={linkOf(it)} tabIndex={-1} className="says"><b>{titleOf(it, 34)}</b><small aria-live="polite">{bare ? 'Nothing on the back' : makerOf(it).name}{!bare && children}</small></Link>;
}

/** One letter, hung up: what holds it there, the letter, and under it whose it is. */
export function Hung({ it, by, turn = 0, children }) {
  const sheet = useRef(null);
  const [side, flip] = useTurn(sheet);
  return (
    <figure className="cell" style={{ '--r': (1 / shapeOf(it)).toFixed(4), '--turn': turn + 'deg' }}>
      <div className="cell-art">
        <Letter it={it} side={side} sheetRef={sheet} />
        <Fixing by={by} cut={!!paperOf(it.item.letter.medium, it.item.letter.paperId).cut} />
      </div>
      <figcaption><Says it={it} side={side}>{children}</Says><TurnButton side={side} onClick={flip} what={titleOf(it, 34)} /></figcaption>
    </figure>
  );
}

function Fixing({ by, cut }) {
  // corners need corners: a torn or bound thing is pinned instead
  if (/^pin/.test(by) || (by === 'corners' && cut)) return <img src={A(`shared/${cut && by === 'corners' ? 'pin-ball-brass' : by}.svg`)} width="60" height="60" alt="" className="pin" />;
  if (by === 'peg') return <svg className="peg" viewBox="0 0 18 52" aria-hidden="true"><path d="M3 2h12l1.500 22-2 26h-4L9 31l-1.500 19h-4l-2-26z" fill="#c79a5e" /><path d="M9 2h6l1.500 22-2 26h-4L9 31z" fill="#a87a42" /><path d="M1.500 21h15v4h-15z" fill="#8d9499" /><path d="M1.500 21h15v1.500h-15z" fill="#d5dade" /></svg>;
  if (by === 'corners') return <span className="corners" aria-hidden="true"><i /><i /><i /><i /></span>;
  return null;
}

// The small things pinned up between letters: from the sticker drawer, or cut
// from felt. They are never bigger than a hand, and never behind a letter.
const FELT = [['flower', '#a5323b', '#e8b7a0'], ['heart', '#8f2631', '#e8a79a'], ['daisy', '#b9862f', '#f1d79a'], ['star', '#4d7a78', '#b9d8d2']];
const FOUND = ['goldfish', 'jellyfish', 'stampMalta', 'foil01', 'foil07', 'gold07', 'seal_crown_wine', 'paper04'].filter((k) => OBJECTS[k]);
export const SMALL_THINGS = FELT.map(([shape]) => shape).concat(FOUND);
export function SmallThing({ name }) {
  const felt = FELT.find(([shape]) => shape === name);
  return <span className="small-thing" aria-hidden="true">{felt ? <Die shape={felt[0]} fill={felt[1]} edge={felt[1]} margin={3} stitch={felt[2]} shade="#04090b" /> : <img src={R(OBJECTS[name].src)} alt="" draggable="false" decoding="async" />}</span>;
}
