// Tidings — what every board on the wall is put together from.
//
// A board is a panel with a heading and rows of cells. Whatever is on it, a
// letter, its name, a sticker, has a cell to itself, so nothing can come to lie
// over anything else, however wide the page is.

import { createContext, startTransition, useContext, useEffect, useRef, useState } from 'react';
import { Link, paths } from '../app/router';
import { userOf } from '../store/accounts';
import { paperOf } from '../letter/styles';
import { excerpt } from '../letter/format';
import { LetterView } from '../social/LetterView';
import { A } from '../ui/art';
import { ART } from './assets';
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
export function Board({ name, label, title, say, aside, children }) {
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
      <div className="board-in">
        <header className="board-top"><div><h2>{title}</h2>{say && <p>{say}</p>}</div>{aside}</header>
        <Near.Provider value={near}>{children}</Near.Provider>
      </div>
    </section>
  );
}

/** A picture with a cell to itself. */
export const Bit = ({ src, className = '', style }) => <img src={A(src)} width={ART[src][0]} height={ART[src][1]} alt="" draggable="false" decoding="async" className={'bit ' + className} style={style} />;

export const shapeOf = (it) => paperOf(it.item.letter.medium, it.item.letter.paperId).aspect;
export const linkOf = (it) => (it.type === 'post' ? paths.post(it.item) : paths.template(it.item));
export const holdOf = (it) => it.type + '/' + it.item.id;
export const makerOf = (it) => userOf(it.item.authorId) || { name: 'Somebody', username: '' };

/**
 * A letter you can pick up, as large as it will go inside a space of the given
 * shape (`box` is height over width) without being cut or stretched.
 */
export function Pick({ it, box = 1, fill = 0.88 }) {
  const near = useContext(Near);
  const width = Math.min(1, box / shapeOf(it)) * fill;
  return (
    <span className="pick" style={{ aspectRatio: '1 / ' + box }}>
      <Link to={linkOf(it)} className="pick-letter" data-hold={holdOf(it)} style={{ width: (width * 100).toFixed(2) + '%', aspectRatio: near ? undefined : '1 / ' + shapeOf(it) }} aria-label={`Read ${titleOf(it)}, by ${makerOf(it).name}`}>
        {near && <LetterView letter={it.item.letter} eager label={excerpt(it.item.letter, 90)} />}
      </Link>
    </span>
  );
}

/**
 * One letter on the wall: what it lies on, and under it what it is called and
 * who wrote it. With no `shape` it is the letter alone, straight on the board.
 */
export function Cell({ it, shape, fits = 0.6, box = 1, top = 50, turn = 0, pin, pinAt = 0, className = '', children, ...die }) {
  return (
    <figure className={'cell ' + (shape ? 'cut ' : 'bare ') + className}>
      <div className="cell-art" style={{ rotate: turn + 'deg' }}>
        {shape && <Die shape={shape} {...die} />}
        <span className="cell-letter" style={shape ? { width: fits * 100 + '%', top: top + '%' } : undefined}><Pick it={it} box={shape ? box : Math.min(box, shapeOf(it))} fill={1} /></span>
        {pin && <img src={A(`shared/pin-ball-${pin}.svg`)} width="60" height="60" alt="" className="cell-pin" style={{ top: pinAt + '%' }} />}
      </div>
      <figcaption><Link to={linkOf(it)} tabIndex={-1}><b>{titleOf(it, 30)}</b><small>{makerOf(it).name}</small></Link>{children}</figcaption>
    </figure>
  );
}
