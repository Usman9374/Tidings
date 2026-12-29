import { Board, Cell, holdOf } from './parts';
import { dots } from './words';

const SCRIPT = "'Sacramento', cursive";
const GEM = 'M20 96L34 44Q38 32 50 29L148 14Q156 13 164 16L238 46Q247 50 249 60L256 112Q257 122 250 129L200 168Q194 173 186 173L62 172Q52 172 46 164L22 112Q19 104 20 96Z';

const CUTS = [
  { shape: 'heart', fill: '#f58ab8', print: 'dots', ink: '#f9a8cb', fits: 0.56, box: 0.86, top: 43, turn: -2 },
  { shape: 'cloud', fill: '#8fc4f0', print: 'stripe', ink: '#a6d1f5', fits: 0.52, box: 0.8, top: 52, turn: 2 },
  { shape: 'scallop', fill: '#e30847', print: 'dots', ink: '#f0416f', fits: 0.62, turn: -2 },
  { shape: 'daisy', fill: '#ffcf6b', print: 'dots', ink: '#ffe09c', fits: 0.6, turn: 2 },
  { shape: 'flower', fill: '#b99bee', print: 'gingham', ink: '#c9b0f4', fits: 0.54, box: 1.1, top: 49, turn: -2 },
];

function Backing() {
  const heart = 'M20 14C24 2 42 2 44 16C54 10 64 22 56 32C50 42 36 48 30 52C20 44 4 38 4 24C4 14 14 8 20 14Z';
  return (
    <div className="stk-back" aria-hidden="true">
      <svg width="100%" height="100%">
        <defs>
          <linearGradient id="foil" x1="0" y1="0" x2="1" y2=".6"><stop offset="0" stopColor="#e9a3d6" /><stop offset=".3" stopColor="#d978bd" /><stop offset=".5" stopColor="#f1c3e4" /><stop offset=".72" stopColor="#cf5fae" /><stop offset="1" stopColor="#e6a0d8" /></linearGradient>
          <pattern id="backing" width="330" height="236" patternUnits="userSpaceOnUse" patternTransform="rotate(-37)">
            {[[4, 92], [169, 210], [334, 210], [-161, 210]].map(([x, y]) => <text key={x + '-' + y} x={x} y={y} fontSize="74" fontFamily={SCRIPT} fill="url(#foil)" stroke="url(#foil)" strokeWidth="1.500">Tidings</text>)}
            {[[196, 46], [32, 164]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y}) rotate(20) scale(1.08)`}><path d={heart} fill="url(#foil)" /><path d="M20 14l8 14 16-12M28 28l2 24M28 28L6 32M30 40l24-6" stroke="#e9e8ec" strokeWidth="2" fill="none" /></g>)}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#backing)" />
      </svg>
    </div>
  );
}

const berry = (cx, cy, r, c, n = 19) => Array.from({ length: n }, (_, i) => { const a = i * 2.4, q = r * 0.98 * Math.sqrt((n - i) / n); return <circle key={i} cx={(cx + q * Math.cos(a)).toFixed(1)} cy={(cy + q * Math.sin(a)).toFixed(1)} r={(r * 0.31).toFixed(1)} fill={`url(#${c})`} />; });

/** Board three: a backing sheet of stickers, five of them with a letter on. */
export default function Stickers({ items, day }) {
  return (
    <Board name="sticker" label="The sticker sheet" title="The sticker sheet" say="Five to peel off, and one for luck.">
      <Backing />
      <div className="cells three">
        {items.map((it, i) => <Cell key={holdOf(it)} it={it} {...CUTS[i]} margin={6} />)}
        <div className="badge-cell" aria-hidden="true">
        <svg viewBox="0 0 276 188">
          <defs>
            <radialGradient id="bk" cx=".35" cy=".3"><stop offset="0" stopColor="#8a7f98" /><stop offset=".35" stopColor="#372c40" /><stop offset="1" stopColor="#120c18" /></radialGradient>
            <radialGradient id="rd" cx=".35" cy=".3"><stop offset="0" stopColor="#ffb3a6" /><stop offset=".4" stopColor="#ea3440" /><stop offset="1" stopColor="#a40d22" /></radialGradient>
            <radialGradient id="bl" cx=".34" cy=".3"><stop offset="0" stopColor="#a5b3cf" /><stop offset=".45" stopColor="#4c5c85" /><stop offset="1" stopColor="#1d2543" /></radialGradient>
            <path id="gem-up" d="M44 78Q140 14 226 84" /><path id="gem-dn" d="M210 122Q130 166 50 124" />
          </defs>
          <path d={GEM} className="cut-edge" style={{ strokeWidth: 22 }} /><path d={GEM} fill="#dd6ba3" />
          <g fill="#fff" fontFamily="Anton, sans-serif" fontSize="27" letterSpacing="1.500"><text><textPath href="#gem-up" startOffset="50%" textAnchor="middle">FRESHLY INKED</textPath></text><text fontSize="22"><textPath href="#gem-dn" startOffset="50%" textAnchor="middle">FRESHLY INKED</textPath></text></g>
          <path d="M112 74q-2-26 18-34 14 18 4 36z" fill="#7ab82c" /><path d="M128 76q8-22 30-22-2 20-22 28z" fill="#97cf43" /><path d="M118 72l11-30M132 76l24-20" stroke="#cfeb9a" strokeWidth="1.200" />
          {berry(72, 80, 21, 'bk')}{berry(54, 106, 22, 'rd')}{berry(160, 98, 25, 'rd')}{berry(104, 108, 26, 'bk', 23)}
          <circle cx="138" cy="124" r="21" fill="url(#bl)" /><path d="M130 112l5 3 4-5 3 5 6-1-3 6 3 5-6-1-4 4-3-5-6 0 3-5z" fill="#161c36" />
          <text x="212" y="114" fontFamily="Anton, sans-serif" fontSize="25" fill="#1a1014" textAnchor="middle">{day.getDate()}</text>
        </svg>
          <p>{dots(day)}</p>
        </div>
      </div>
    </Board>
  );
}
