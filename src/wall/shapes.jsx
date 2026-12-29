// Tidings — the shapes things on the wall are cut to: flowers, hearts, clouds,
// scallops and bubbles. Each is drawn in a space 100 wide, printed, and given
// the fat margin a die-cut sticker has.

import { useId } from 'react';
import { Link } from '../app/router';
import { holdOf, linkOf, makerOf } from './parts';
import { titleOf } from './words';

const f = (n) => +n.toFixed(2);

/** Points spaced evenly round an oval; `square` above 2 fills its corners out. */
export function round(cx, cy, rx, ry, n, square = 2, from = -90) {
  const fine = Array.from({ length: 721 }, (_, i) => {
    const a = ((from + i / 2) * Math.PI) / 180; const c = Math.cos(a); const s = Math.sin(a); const e = 2 / square;
    return [cx + rx * Math.sign(c) * Math.abs(c) ** e, cy + ry * Math.sign(s) * Math.abs(s) ** e];
  });
  const run = [0];
  for (let i = 1; i < fine.length; i += 1) run.push(run[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const all = run[run.length - 1];
  return Array.from({ length: n }, (_, k) => fine[run.findIndex((d) => d >= (all * k) / n - 1e-6)]);
}

/** Bumps all the way round: many small ones make a scallop, five or six a flower, uneven ones a cloud. */
export function bumps(points, puff = 0.56) {
  const n = points.length;
  return `M${f(points[0][0])} ${f(points[0][1])}` + points.map((p, i) => { const q = points[(i + 1) % n]; const r = Math.hypot(q[0] - p[0], q[1] - p[1]) * (Array.isArray(puff) ? puff[i % puff.length] : puff); return `A${f(r)} ${f(r)} 0 ${puff < 0.5 ? 1 : 0} 1 ${f(q[0])} ${f(q[1])}`; }).join('') + 'Z';
}

const CLOUD = [[14, 58], [9, 38], [25, 20], [50, 13], [75, 19], [91, 37], [87, 58], [66, 64], [38, 65]];
const CLOUDY = [0.56, 0.55, 0.55, 0.55, 0.55, 0.55, 0.62, 0.62, 0.62];
export const cloud = (k) => bumps(CLOUD.map(([x, y]) => [x * k, y * k]), CLOUDY);

export const SHAPES = {
  scallop: { h: 100, d: bumps(round(50, 50, 46, 46, 18), 0.54) },
  flower: { h: 98, d: bumps(round(50, 49, 38, 38, 6, 2, -120), 0.55) },
  daisy: { h: 100, d: bumps(round(50, 50, 42, 42, 9), 0.53) },
  heart: { h: 92, d: 'M50 90C22 71 2 52 2 29C2 12 14 2 28 2C38 2 46 8 50 18C54 8 62 2 72 2C86 2 98 12 98 29C98 52 78 71 50 90Z' },
  cloud: { h: 72, d: cloud(1) },
  puff: { h: 64, d: bumps(round(50, 32, 45, 27.5, 14, 2.9, -100), 0.55) },
  frill: { h: 64, d: bumps(round(50, 32, 47.5, 29.5, 34, 3, -92), 0.54) },
  plump: { h: 112, d: bumps(round(50, 56, 46, 52, 22, 3), 0.54) },
  bubble: { h: 76, d: 'M50 2C79 2 98 15 98 34C98 53 79 65 52 65.500C46 65.600 41 65 36 64C31 70 23 74 13 74.500C18 70 20 65 20 59C8 53 2 45 2 34C2 15 21 2 50 2Z' },
  star: { h: 96, d: 'M50 4C54 4 57 14 62 27C63 30 66 32 69 32C84 32 96 33 97 37C98 41 90 48 78 58C76 60 75 63 76 66C80 80 83 91 79 93C75 95 66 89 54 81C51 79 49 79 46 81C34 89 25 95 21 93C17 91 20 80 24 66C25 63 24 60 22 58C10 48 2 41 3 37C4 33 16 32 31 32C34 32 37 30 38 27C43 14 46 4 50 4Z' },
};

const PRINT = {
  dots: (ink) => ({ size: 9, art: <><circle cx="2.250" cy="2.250" r="1.150" fill={ink} /><circle cx="6.750" cy="6.750" r="1.150" fill={ink} /></> }),
  gingham: (ink) => ({ size: 10, art: <><path d="M0 0h5v10H0z" fill={ink} opacity=".5" /><path d="M0 0h10v5H0z" fill={ink} opacity=".5" /></> }),
  stripe: (ink) => ({ size: 7, turn: 45, art: <path d="M0 0h3.500v7H0z" fill={ink} /> }),
  grid: (ink) => ({ size: 5, art: <path d="M5 0H0V5" fill="none" stroke={ink} strokeWidth=".300" /> }),
};

/**
 * One cut shape. `print` is the pattern on it and `ink` its colour; `stitch`
 * sews a dashed line round the inside; `image` prints a picture on it instead.
 * `hard` is a flat shadow in one colour, for the boards that are drawn flat.
 */
export function Die({ shape, fill, print, ink, edge = '#fff', margin = 5, stitch, image, hard, shade = '#3b1226' }) {
  const id = 'die' + useId().replace(/:/g, '');
  const { h, d } = SHAPES[shape];
  const p = print && PRINT[print](ink);
  const line = { stroke: edge, strokeWidth: margin, strokeLinejoin: 'round' };
  return (
    <svg className="die" viewBox={`0 0 100 ${h}`} aria-hidden="true">
      {p && <defs><pattern id={id} width={p.size} height={p.size} patternUnits="userSpaceOnUse" patternTransform={p.turn ? `rotate(${p.turn})` : undefined}>{p.art}</pattern></defs>}
      {image && <clipPath id={id + 'c'}><path d={d} /></clipPath>}
      {hard ? <path d={d} transform="translate(1.500 2)" fill={hard} stroke={hard} strokeWidth={margin} strokeLinejoin="round" />
        : [[0.4, 1, 0.26], [0.9, 2.3, 0.13], [1.4, 3.6, 0.07]].map(([x, y, o]) => <path key={y} d={d} transform={`translate(${x} ${y})`} fill={shade} stroke={shade} strokeWidth={margin} strokeLinejoin="round" opacity={o} />)}
      <path d={d} fill={edge} {...line} />
      <path d={d} fill={fill} />
      {p && <path d={d} fill={`url(#${id})`} />}
      {image && <image href={image} width="100" height={h} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}c)`} />}
      {stitch && <path d={d} transform={`translate(${50 * 0.09} ${(h / 2) * 0.09}) scale(.91)`} fill="none" stroke={stitch} strokeWidth=".900" strokeDasharray="2.200 1.900" strokeLinecap="round" />}
    </svg>
  );
}

/** What a letter is called and who wrote it, on a little rounded tag. */
export const Tag = ({ it, className = '', children }) => (
  <Link to={linkOf(it)} className={'name-tag ' + className} tabIndex={-1} data-for={holdOf(it)}><b>{titleOf(it, 24)}</b><small>{makerOf(it).name}</small>{children}</Link>
);
