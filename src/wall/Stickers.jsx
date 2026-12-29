import { Link } from '../app/router';
import { KIND_NAME } from '../letter/format';
import { paperOf } from '../letter/styles';
import { fontById } from '../fonts';
import { A } from '../ui/art';
import { At, Board, Pick, holdOf, linkOf, makerOf } from './parts';
import { dots, fit, titleOf } from './words';

const SCRIPT = "'Sacramento', cursive";

/** A die-cut sticker: the printed shape, a fat white margin round it, and the creases it has picked up. */
function Cut({ id, box, d, fill, creases = 'shared/creases.webp', shine = 0.75, children }) {
  const [, , w, h] = box.split(' ');
  return (
    <svg className="cut" viewBox={box} aria-hidden="true">
      <clipPath id={id}><path d={d} /></clipPath>
      <path d={d} className="cut-edge" />
      <path d={d} fill={fill} />
      <image href={A(creases)} width={w} height={h} preserveAspectRatio="none" clipPath={`url(#${id})`} opacity={shine} />
      {children}
    </svg>
  );
}

const ticket = (w, h, holes, r = 21) => `M14 14H${holes === 'ends' ? w - 14 : w / 2 - r}${holes === 'ends' ? '' : `A${r} ${r} 0 0 0 ${w / 2 + r} 14H${w - 14}`}V${holes === 'ends' ? `${h / 2 - r}A${r} ${r} 0 0 0 ${w - 14} ${h / 2 + r}V` : ''}${h - 14}H${holes === 'ends' ? 14 : w / 2 + r}${holes === 'ends' ? `V${h / 2 + r}A${r} ${r} 0 0 0 14 ${h / 2 - r}` : `A${r} ${r} 0 0 0 ${w / 2 - r} ${h - 14}H14`}Z`;

const HEART = 'M262 78C300 6 372-6 424 34C482 78 520 168 498 226C494 246 470 262 462 270C520 292 560 344 540 396C518 442 452 462 384 478C362 484 352 494 346 512C340 536 318 540 310 516C304 494 296 486 280 480C218 474 150 456 112 412C82 372 104 338 138 330C120 318 96 296 72 262C28 196 14 104 76 48C134 8 216 20 262 78Z';
const DOME = 'M14 366V178H50C24 92 116 14 260 14S496 92 470 178H506V366Z';
const PLAQUE = 'M14 206V88Q14 76 26 76H76Q84 76 88 66C104 28 148 14 214 14S324 28 340 66Q344 76 352 76H402Q414 76 414 88V206Q414 218 402 218H26Q14 218 14 206Z';
const GEM = 'M20 96L34 44Q38 32 50 29L148 14Q156 13 164 16L238 46Q247 50 249 60L256 112Q257 122 250 129L200 168Q194 173 186 173L62 172Q52 172 46 164L22 112Q19 104 20 96Z';

// the shapes' own middles, in the reference's pixels; on phones the sheet is longer
const SPOTS = [
  { kind: 'heart', at: { x: 184, y: 222, w: 600, m: [300, 502, 590] } },
  { kind: 'bloom', at: { x: 572, y: 505, w: 542, r: 6, m: [318, 958, 548, 4] } },
  { kind: 'echo', at: { x: 246, y: 838, w: 582, r: -3.6, m: [292, 1308, 560, -3.6] } },
  { kind: 'dome', at: { x: 626, y: 984, w: 500, r: 5, m: [308, 1656, 556, 4] } },
  { kind: 'mvp', at: { x: 268, y: 1288, w: 600, r: -5, m: [300, 2040, 572, -4] } },
];

function Credits({ it }) {
  const l = it.item.letter;
  return (
    <span className="stk-credits">
      <b>Written by</b> {makerOf(it).name}<br /><b>Paper</b> {paperOf(l.medium, l.paperId).label} {KIND_NAME[l.medium].toLowerCase()}<br /><b>Hand</b> {fontById(l.fontId).label}
    </span>
  );
}

const TYPE = {
  heart: { width: 42, max: 19, per: 0.5, lines: 2, box: 0.74, d: HEART, vb: '0 0 560 552', fill: '#f0a8cb' },
  bloom: { width: 45, max: 17, per: 0.47, lines: 2, box: 0.8, d: ticket(542, 330, 'ends'), vb: '0 0 542 330', fill: '#aeb6c3' },
  echo: { width: 36, max: 14, per: 0.42, lines: 2, box: 0.92, d: ticket(582, 336, 'sides'), vb: '0 0 582 336', fill: '#e30847' },
  dome: { width: 56, max: 17, per: 0.52, lines: 2, box: 0.86, d: DOME, vb: '0 0 520 380', fill: '#f1a5cb' },
  mvp: { width: 48, max: 17, per: 0.52, lines: 2, box: 0.94, d: ticket(600, 336, 'sides'), vb: '0 0 600 336', fill: '#dfdde6' },
};

function Sticker({ it, kind }) {
  const t = TYPE[kind];
  const { lines, size } = fit(titleOf(it, 26), t.width, t.max, t.lines, t.per);
  return (
    <>
      <Cut id={'cut-' + kind} box={t.vb} d={t.d} fill={t.fill} creases={kind === 'mvp' ? 'sticker/gloss.webp' : undefined} shine={kind === 'mvp' ? 0.95 : undefined} />
      <div className="stk-in">
        <Link to={linkOf(it)} className="stk-title" tabIndex={-1} style={{ fontSize: size.toFixed(2) + 'cqw' }}>{lines.map((l) => <span key={l}>{l}</span>)}</Link>
        <Credits it={it} />
        <Pick it={it} box={t.box} fill={1} className="stk-letter" />
      </div>
    </>
  );
}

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

/** Board three: a backing sheet of stickers, five of them with a letter printed on. */
export default function Stickers({ items, day }) {
  return (
    <Board name="sticker" label="The sticker sheet" size={[824, 1470]} phone={[600, 2250]} max={960} back={<Backing />}>
      <At x={634} y={130} w={428} r={4} m={[306, 104, 400, 3]} z={1} className="stk-plaque">
        <Cut id="cut-plaque" box="0 0 428 232" d={PLAQUE} fill="#d879a6"><path d={PLAQUE} transform="translate(9 5) scale(.958)" fill="none" stroke="#f6dbe8" strokeWidth="2" /></Cut>
        <h2><i>Dear</i><b>reader</b><small>A TIDINGS STICKER SHEET<br />{dots(day)}</small></h2>
      </At>
      {items.map((it, i) => <At key={holdOf(it)} {...SPOTS[i].at} z={i === 3 ? 4 : 2} className={'stk stk-' + SPOTS[i].kind}><Sticker it={it} kind={SPOTS[i].kind} /></At>)}

      <At x={202} y={516} w={76} r={-8} m={[560, 772, 72, -8]} z={1} className="stk-badge"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="38" fill="#d9699f" /><path d="M40 62C22 50 14 42 14 31c0-14 20-18 26-4 6-14 26-10 26 4 0 11-8 19-26 31z" fill="#fff" /></svg></At>
      <At x={92} y={566} w={258} r={4} m={[116, 764, 220, -5]} z={3} className="stk-badge">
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
      </At>
      <At x={762} y={764} w={222} r={-2} m={[490, 1466, 208, -3]} z={5} className="stk-badge">
        <svg viewBox="0 0 220 130"><defs><path id="oval-up" d="M34 60Q110 2 186 60" /></defs><ellipse cx="110" cy="65" rx="108" ry="63" fill="#e4193c" /><text fill="#fff" fontFamily="Anton, sans-serif" fontSize="15.500" letterSpacing="1.200"><textPath href="#oval-up" startOffset="50%" textAnchor="middle">· PEN AND PAPER ·</textPath></text><text x="140" y="59" fill="#fff" fontFamily="'Yellowtail', cursive" fontSize="20" textAnchor="middle">The best!</text><text x="104" y="95" fill="#fff" fontFamily="'Yellowtail', cursive" fontSize="52" textAnchor="middle">Letters</text><path d="M44 108q54-14 118-3" stroke="#fff" strokeWidth="3.500" strokeLinecap="round" fill="none" /></svg>
      </At>
      <At x={231} y={1106} w={152} m={[78, 1838, 128, -4]} z={5} className="stk-badge">
        <svg viewBox="0 0 156 150">
          {[['#d9699f', 30], ['#fff', 19], ['#d9699f', 3]].map(([c, w]) => <path key={w} d="M62 38C76 12 116 18 118 56C118 66 116 72 114 78C132 72 144 88 132 100C124 110 112 114 106 122L92 116C84 124 70 128 54 126C44 124 42 114 54 108C36 98 20 84 22 60C24 38 48 28 62 38Z" fill={c} stroke={c} strokeWidth={w} strokeLinejoin="round" />)}
          <g fill="#fff"><path d="M92 34q3 24 6 28 6 2 24-2-20 8-22 13 0 5 5 20-10-13-15-14-5 0-21 8 14-14 15-18-1-5-13-17 15 9 19 8 3-3 2-26z" /><path d="M46 48q3 17 6 20 5 2 22 0-18 7-20 11 0 4 4 16-8-11-12-12-4 0-15 5 9-9 10-13-1-4-15-13 14 5 18 3 3-3 2-17z" /><path d="M56 92l44 24-2-22-6 14z" /></g>
        </svg>
      </At>
      <At x={702} y={1200} w={194} r={5} m={[500, 1858, 176, 4]} z={5} className="stk-badge">
        <svg viewBox="0 0 194 88"><ellipse cx="97" cy="44" rx="95" ry="42" fill="#e8213f" /><ellipse cx="97" cy="44" rx="86" ry="34" fill="none" stroke="#fff" strokeWidth="2.500" /><text x="97" y="59" fill="#fff" fontFamily="'Yellowtail', cursive" fontSize="46" textAnchor="middle">Tidings</text></svg>
      </At>
    </Board>
  );
}
