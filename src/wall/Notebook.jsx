import { Link, paths } from '../app/router';
import { openDesk } from '../app/desk';
import { At, Board, Pick, holdOf, linkOf, makerOf } from './parts';
import { titleOf } from './words';

/** A sheet pulled out of a spiral pad: squared, with every hole torn through to the edge. */
function Squared({ w, h, holes, first, gap, id, ink = 3 }) {
  const top = Array.from({ length: holes }, (_, i) => { const x = first + i * gap; return `H${x - 5}L${x - 6} 30A20 20 0 1 0 ${x + 9} 30L${x + 7} 0`; }).join('');
  const d = `M0 0${top}H${w}V${h}H0Z`;
  return (
    <svg className="nb-sheet" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <defs><pattern id={id} width="34.500" height="34.500" patternUnits="userSpaceOnUse"><path d="M34.500 0H0V34.500" fill="none" stroke="#c4d6dd" strokeWidth="1.700" /></pattern></defs>
      <path d={d} transform={`translate(${ink} ${ink * 1.5})`} fill="#07293f" /><path d={d} fill="#faf5ec" /><path d={d} fill={`url(#${id})`} />
    </svg>
  );
}

const spark = (x, y, r) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;
const drop = (x, y, a, s, c) => <path key={x + '-' + y} d="M0 0C16-6 26-24 18-38C-2-36-14-16 0 0Z" fill={c} transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`} />;
const ART = [
  <svg viewBox="0 0 300 300" aria-hidden="true"><rect width="300" height="300" fill="#fdf0d8" /><path d={[[30, 40, 14], [54, 22, 9], [16, 66, 8], [262, 268, 15], [236, 284, 9], [284, 240, 8]].map((s) => spark(...s)).join('')} fill="#ff6fb0" />{[[40, 118, -52, 1.1, '#0a78d8'], [28, 150, -80, 0.95, '#ff86bf'], [22, 190, -112, 0.9, '#f15216'], [258, 70, 38, 0.85, '#0a78d8'], [274, 96, 62, 1.05, '#f15216'], [276, 136, 92, 1.05, '#ff86bf'], [40, 262, -140, 0.9, '#0a78d8'], [120, 30, -8, 0.8, '#f15216'], [180, 30, 12, 0.8, '#0a78d8'], [150, 296, 176, 0.8, '#f15216']].map((p) => drop(...p))}</svg>,
  <svg viewBox="0 0 300 300" aria-hidden="true"><rect width="300" height="300" fill="#17121f" /><path d="M62 300L78 196 50 150 70 60 120 36 168 18 236 44 256 120 238 190 252 300Z" fill="#a583d6" /></svg>,
  <svg viewBox="0 0 300 300" aria-hidden="true"><rect width="300" height="300" fill="#fbccd4" /><g fill="none" stroke="#17121f" strokeWidth="3.200" strokeLinecap="round" strokeLinejoin="round"><path d="M66 274C96 282 176 284 214 276C236 272 240 252 236 236C234 226 222 226 220 236C218 250 210 256 196 258" fill="#fff" /><path d="M96 268C78 240 104 210 136 216C172 222 176 262 148 268C128 272 116 254 128 244C138 236 150 246 142 254" fill="#fff" /><path d="M224 230L216 214M234 230L240 214" /><path d="M232 246q4 4 7-1" /></g><circle cx="215" cy="211" r="3.500" fill="#17121f" /><circle cx="241" cy="211" r="3.500" fill="#17121f" /></svg>,
];
const STARS = [[34, 34, 62, 8, 'foil-07'], [96, 40, 34, 0, 'paper-03'], [268, 40, 58, -14, 'paper-05'], [30, 150, 58, 20, 'paper-10'], [28, 262, 64, -8, 'paper-07'], [276, 128, 40, 0, 'foil-06'], [272, 206, 60, 12, 'paper-12'], [222, 276, 44, 0, 'foil-08'], [150, 18, 40, 18, 'paper-01']];

const PRINTS = [
  { x: 222, y: 264, w: 331, r: -3.1, m: [160, 250, 270, -4] },
  { x: 220, y: 685, w: 331, r: -3.2, m: [444, 310, 270, 4] },
  { x: 221, y: 1106, w: 331, r: 3, m: [300, 1470, 300, -3] },
];

/** Board six, the last: three prints on flat blue, and the pad you start your own on. */
export default function Notebook({ items }) {
  return (
    <Board name="notebook" label="Make it yours" size={[1080, 1350]} phone={[600, 1760]} max={1080} back={<><div className="nb-teeth" /><div className="nb-blue" /></>}>
      <At x={872} y={-78} w={620} r={-36.500} m={[556, -8, 330, -36]} z={0}><div className="nb-flip"><Squared id="sq-a" w={620} h={330} holes={8} first={58} gap={69} ink={-3} /></div></At>
      <At x={690} y={1462} w={560} r={27} m={[66, 1762, 380, 24]} z={0}><Squared id="sq-b" w={560} h={330} holes={7} first={48} gap={71} /></At>

      {items.map((it, i) => (
        <At key={holdOf(it)} {...PRINTS[i]} m={PRINTS[i].m} z={i === 2 ? 1 : 2} className="nb-print">
          <span className="nb-pic">
            {ART[i]}
            {i === 1 && STARS.map(([x, y, w, r, s]) => <img key={s} src={`/assets/st/star-${s}.png`} alt="" loading="lazy" decoding="async" style={{ left: x / 3 + '%', top: y / 3 + '%', width: w / 3 + '%', rotate: r + 'deg' }} />)}
            <Pick it={it} box={i === 2 ? 0.78 : 1} fill={i === 2 ? 0.86 : 0.76} className={'nb-letter' + (i === 2 ? ' up' : '')} />
          </span>
          <Link to={linkOf(it)} className="nb-cap" tabIndex={-1}><b>{titleOf(it, 24)}</b><span>{makerOf(it).name}</span></Link>
        </At>
      ))}

      <At x={738} y={710} w={660} r={4.7} m={[304, 890, 560, 2.500]} z={3} className="nb-tip">
        <Squared id="sq-c" w={660} h={756} holes={9} first={54} gap={70} ink={4} />
        <div className="nb-words">
          <h2><small>TIP #01</small><span>MAKE IT</span><span>YOURS</span></h2>
          <p>Got somebody to write to?</p>
          <p>Open any letter on this wall, take the whole design, and put your own words where the old ones were.</p>
          <p>Your paper. Your words. Your stamp.</p>
          <p className="nb-links"><button type="button" onClick={openDesk}>Start with a blank sheet</button><Link to={paths.templates()}>See the templates</Link></p>
        </div>
      </At>
      <At x={924} y={1196} w={262} r={-2} m={[452, 1702, 250, -2]} z={2} className="nb-end">That’s today’s wall. A new one goes up at midnight, UTC.</At>
    </Board>
  );
}
