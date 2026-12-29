// Tidings — what every board on the wall is put together from.
//
// A board is drawn on a sheet of the reference's own size: everything on it is
// placed by the pixel it had there, and the sheet then scales to whatever room
// it is given. Phones have a sheet of their own, with the same things put
// somewhere else on it.

import { createContext, startTransition, useContext, useEffect, useRef, useState } from 'react';
import { Link, paths } from '../app/router';
import { userOf } from '../store/accounts';
import { paperOf } from '../letter/styles';
import { excerpt } from '../letter/format';
import { LetterView } from '../social/LetterView';
import { A } from '../ui/art';
import { ART } from './assets';
import { titleOf } from './words';

const Sheet = createContext(null);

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

/** `size` and `phone` are [width, height] of the two sheets; `max` is as wide as the big one gets. */
export function Board({ name, label, size, phone, max = 1080, back, children }) {
  const el = useRef(null);
  const [near, setNear] = useState(false);
  // what is far off is only its own shape at first. It is filled in while nothing
  // else is going on, one board at a time, and in any case before you get to it
  useEffect(() => {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { startTransition(() => setNear(true)); io.disconnect(); } }, { rootMargin: '1100px 0px' });
    io.observe(el.current);
    const forget = whenQuiet(() => startTransition(() => setNear(true)));
    return () => { io.disconnect(); forget(); };
  }, []);
  // and what is out of sight keeps still
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => el.current && el.current.toggleAttribute('data-still', !e.isIntersecting), { rootMargin: '80px 0px' });
    io.observe(el.current);
    return () => io.disconnect();
  }, []);
  return (
    <section ref={el} className={'board board-' + name} aria-label={label} style={{ '--ratio': size[0] + ' / ' + size[1], '--phone-ratio': phone[0] + ' / ' + phone[1], '--max': max + 'px' }}>
      {near && back}
      <div className="board-in"><Sheet.Provider value={{ size, phone }}>{near && children}</Sheet.Provider></div>
    </section>
  );
}

const pose = (sheet, [x, y, w, r = 0], p = '') => ({ ['--' + p + 'x']: ((x / sheet[0]) * 100).toFixed(3) + '%', ['--' + p + 'y']: ((y / sheet[1]) * 100).toFixed(3) + '%', ['--' + p + 'w']: ((w / sheet[0]) * 100).toFixed(3) + '%', ['--' + p + 'r']: r + 'deg' });

/** Something put down: its middle at x, y, so wide, turned so far. `m` is where it goes on a phone; null leaves it off. */
export function At({ x, y, w, r, m, z, className = '', style, as: Tag = 'div', children, ...rest }) {
  const { size, phone } = useContext(Sheet);
  return (
    <div className={'at' + (m === null ? ' at-big' : '') + (x === undefined ? ' at-small' : '')} style={{ ...(x === undefined ? null : pose(size, [x, y, w, r])), ...(m ? pose(phone, m, 'm') : null), zIndex: z }}>
      <Tag className={'it ' + className} style={style} {...rest}>{children}</Tag>
    </div>
  );
}

/** A picture put down somewhere. */
export const Bit = ({ src, className = '', ...at }) => <At {...at} className={'bit ' + className}><img src={A(src)} width={ART[src][0]} height={ART[src][1]} alt="" draggable="false" decoding="async" /></At>;

export const Pin = ({ colour = 'red', push = false, ...at }) => <Bit src={`shared/pin-${push ? 'push' : 'ball'}-${colour}.svg`} className="pin" z={6} {...at} />;

export const shapeOf = (it) => paperOf(it.item.letter.medium, it.item.letter.paperId).aspect;
export const linkOf = (it) => (it.type === 'post' ? paths.post(it.item) : paths.template(it.item));
export const holdOf = (it) => it.type + '/' + it.item.id;
export const makerOf = (it) => userOf(it.item.authorId) || { name: 'Somebody', username: '' };

/**
 * A letter you can pick up, as large as it will go inside a space of the given
 * shape (`box` is height over width) without being cut or stretched.
 */
export function Pick({ it, box = 1, fill = 0.88, turn = 0, className = '' }) {
  const width = Math.min(1, box / shapeOf(it)) * fill;
  return (
    <span className={'pick ' + className} style={{ aspectRatio: '1 / ' + box }}>
      <Link to={linkOf(it)} className="pick-letter" data-hold={holdOf(it)} style={{ width: (width * 100).toFixed(2) + '%', rotate: turn ? turn + 'deg' : undefined }} aria-label={`Read ${titleOf(it)}, by ${makerOf(it).name}`}>
        <LetterView letter={it.item.letter} eager label={excerpt(it.item.letter, 90)} />
      </Link>
    </span>
  );
}
