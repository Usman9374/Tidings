import { Link, paths } from '../app/router';
import { openDesk } from '../app/desk';
import { At, Board, Pick, holdOf } from './parts';
import { Die, Tag } from './shapes';

const spark = (x, y, r) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;
const drop = (x, y, a, s, c) => <path key={x + '-' + y} d="M0 0C16-6 26-24 18-38C-2-36-14-16 0 0Z" fill={c} transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`} />;
const ART = [
  <svg viewBox="0 0 300 300" aria-hidden="true"><rect width="300" height="300" fill="#fdf0d8" /><path d={[[30, 40, 14], [54, 22, 9], [16, 66, 8], [262, 268, 15], [236, 284, 9], [284, 240, 8]].map((s) => spark(...s)).join('')} fill="#ff6fb0" />{[[40, 118, -52, 1.1, '#0a78d8'], [28, 150, -80, 0.95, '#ff86bf'], [22, 190, -112, 0.9, '#f15216'], [258, 70, 38, 0.85, '#0a78d8'], [274, 96, 62, 1.05, '#f15216'], [276, 136, 92, 1.05, '#ff86bf'], [40, 262, -140, 0.9, '#0a78d8'], [120, 30, -8, 0.8, '#f15216'], [180, 30, 12, 0.8, '#0a78d8'], [150, 296, 176, 0.8, '#f15216']].map((p) => drop(...p))}</svg>,
  <svg viewBox="0 0 300 300" aria-hidden="true"><rect width="300" height="300" fill="#17121f" /><path d="M62 300L78 196 50 150 70 60 120 36 168 18 236 44 256 120 238 190 252 300Z" fill="#a583d6" /></svg>,
  <svg viewBox="0 0 300 300" aria-hidden="true"><rect width="300" height="300" fill="#fbccd4" /><g fill="none" stroke="#17121f" strokeWidth="3.200" strokeLinecap="round" strokeLinejoin="round"><path d="M66 274C96 282 176 284 214 276C236 272 240 252 236 236C234 226 222 226 220 236C218 250 210 256 196 258" fill="#fff" /><path d="M96 268C78 240 104 210 136 216C172 222 176 262 148 268C128 272 116 254 128 244C138 236 150 246 142 254" fill="#fff" /><path d="M224 230L216 214M234 230L240 214" /><path d="M232 246q4 4 7-1" /></g><circle cx="215" cy="211" r="3.500" fill="#17121f" /><circle cx="241" cy="211" r="3.500" fill="#17121f" /></svg>,
];
const STARS = [[34, 34, 62, 8, 'foil-07'], [96, 40, 34, 0, 'paper-03'], [268, 40, 58, -14, 'paper-05'], [30, 150, 58, 20, 'paper-10'], [28, 262, 64, -8, 'paper-07'], [276, 128, 40, 0, 'foil-06'], [272, 206, 60, 12, 'paper-12'], [222, 276, 44, 0, 'foil-08'], [150, 18, 40, 18, 'paper-01']];

const PRINTS = [
  { x: 210, y: 240, w: 340, r: -4, m: [164, 200, 280, -4] },
  { x: 206, y: 650, w: 340, r: 4, m: [434, 392, 280, 4] },
  { x: 214, y: 1064, w: 340, r: -3, m: [196, 1456, 320, -3] },
];

/** Board six, the last: three letters on flat blue, and how to start your own. */
export default function Notebook({ items }) {
  return (
    <Board name="notebook" label="Make it yours" size={[1080, 1330]} phone={[600, 1730]} max={1080} back={<><div className="nb-teeth" /><div className="nb-blue" /></>}>
      <At x={960} y={120} w={300} r={12} m={[486, 120, 160, 12]} z={0}><Die shape="flower" fill="#ffe27a" print="dots" ink="#ffeda8" edge="#07293f" margin={1.6} hard="#07293f" /></At>
      <At x={1010} y={1210} w={280} r={-10} m={[486, 1366, 150, -10]} z={0}><Die shape="heart" fill="#ff86bf" print="stripe" ink="#ff9fcd" edge="#07293f" margin={1.6} hard="#07293f" /></At>
      <At x={556} y={90} w={130} r={-14} m={null} z={0}><Die shape="star" fill="#fff" edge="#07293f" margin={3} hard="#07293f" /></At>

      {items.map((it, i) => (
        <At key={holdOf(it)} {...PRINTS[i]} m={PRINTS[i].m} z={i === 2 ? 1 : 2} className={'nb-print nb-' + 'abc'[i]}>
          <span className="nb-pic">
            {ART[i]}
            {i === 1 && STARS.map(([x, y, w, r, s]) => <img key={s} src={`/assets/st/star-${s}.png`} alt="" decoding="async" style={{ left: x / 3 + '%', top: y / 3 + '%', width: w / 3 + '%', rotate: r + 'deg' }} />)}
            <Pick it={it} box={i === 2 ? 0.78 : 1} fill={i === 2 ? 0.62 : 0.6} className={'nb-letter' + (i === 2 ? ' up' : '')} />
          </span>
          <Tag it={it} />
        </At>
      ))}

      <At x={742} y={680} w={680} r={3} m={[300, 936, 564, 2]} z={3} className="nb-tip">
        <Die shape="plump" fill="#fffaf0" print="grid" ink="#bcd3e0" edge="#07293f" margin={1.2} hard="#07293f" />
        <div className="nb-words">
          <h2><small>TIP #01</small><span>MAKE IT</span><span>YOURS</span></h2>
          <p>Got somebody to write to?</p>
          <p>Open any letter on this wall, take the whole design, and put your own words where the old ones were.</p>
          <p>Your paper. Your words. Your stamp.</p>
          <p className="nb-links"><button type="button" onClick={openDesk}>Start with a blank sheet</button><Link to={paths.templates()}>See the templates</Link></p>
        </div>
      </At>
      <At x={640} y={1240} w={380} r={-2} m={[470, 1560, 216, -2]} z={2} className="nb-end">That’s today’s wall. A new one goes up at midnight, UTC.</At>
    </Board>
  );
}
