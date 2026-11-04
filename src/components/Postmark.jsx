import { useId } from 'react';

// A post office's date stamp gives the month in Roman numerals.
const MONTHS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export function postDate(d) {
  return d.getDate() + '·' + MONTHS[d.getMonth()] + '·' + String(d.getFullYear()).slice(-2);
}

// Three wavy cancelling bars, trailing off to the left of the ring.
const wave = (y) => {
  let p = 'M 6 ' + y;
  for (let i = 0; i < 12; i += 1) p += (i ? ' t ' : ' q 5.5 -9 ') + '11 0';
  return p;
};
const BARS = [41, 60, 79].map(wave);

/**
 * The cancellation struck on a posted letter's stamp: a double ring with the
 * stamp's country along its top and the date across its middle, and wavy bars
 * trailing away across the envelope. The ink is a blue-black the paper shows
 * through, laid unevenly — a rubber stamp never inks quite flat — by a grain
 * seeded per letter, so no two are franked alike.
 *
 * The ring's centre is 73.1% across and halfway down the drawing; callers place
 * that point over the stamp's edge (see renderVals, `postmark`).
 */
export default function Postmark({ country, date, seed, style }) {
  const id = 'pm' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const long = country.length > 9;
  return (
    <svg data-f-postmark="" aria-hidden="true" viewBox="0 0 260 120" style={style}>
      <defs>
        <filter id={id + 'ink'} x="-4%" y="-8%" width="108%" height="116%">
          <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed={seed} result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 3.2 -0.62" result="patches" />
          <feComposite in="SourceGraphic" in2="patches" operator="in" result="inked" />
          <feTurbulence type="turbulence" baseFrequency="0.05" numOctaves="1" seed={seed + 11} result="wobble" />
          <feDisplacementMap in="inked" in2="wobble" scale="1.8" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <linearGradient id={id + 'fade'} gradientUnits="userSpaceOnUse" x1="6" y1="0" x2="138" y2="0">
          <stop offset="0" stopColor="currentColor" stopOpacity="0" />
          <stop offset="0.45" stopColor="currentColor" stopOpacity="0.85" />
          <stop offset="1" stopColor="currentColor" stopOpacity="1" />
        </linearGradient>
        <path id={id + 'top'} d="M 158.5 60 A 31.5 31.5 0 0 1 221.5 60" />
        <path id={id + 'foot'} d="M 162 60 A 28 28 0 0 0 218 60" />
      </defs>
      <g filter={'url(#' + id + 'ink)'}>
        <g fill="none" stroke={'url(#' + id + 'fade)'} strokeWidth="2.3" strokeLinecap="round">
          {BARS.map((d) => <path key={d} d={d} />)}
        </g>
        <g fill="none" stroke="currentColor">
          <circle cx="190" cy="60" r="46" strokeWidth="2.6" />
          <circle cx="190" cy="60" r="39.5" strokeWidth="1.1" />
          <path d="M 170 48.5 H 210 M 170 71.5 H 210" strokeWidth="1.1" />
        </g>
        <g fill="currentColor" fontFamily="'Courier Prime', ui-monospace, monospace" fontWeight="700">
          <text fontSize={long ? 9.5 : 11} letterSpacing={long ? 0.4 : 1.4}>
            <textPath href={'#' + id + 'top'} startOffset="50%" textAnchor="middle"
              {...(long ? { textLength: 86, lengthAdjust: 'spacingAndGlyphs' } : {})}>{country}</textPath>
          </text>
          <text x="190" y="65" textAnchor="middle" fontSize="14" letterSpacing="0.2">{date}</text>
          <text fontSize="7.5" letterSpacing="1.6">
            <textPath href={'#' + id + 'foot'} startOffset="50%" textAnchor="middle">TIDINGS</textPath>
          </text>
        </g>
      </g>
    </svg>
  );
}
