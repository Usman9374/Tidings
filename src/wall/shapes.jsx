// Tidings — the small felt shapes pinned up between letters. Each is drawn in a
// space 100 wide and given a hem of its own colour.

const f = (n) => +n.toFixed(2);

/** Points spaced evenly round an oval; `square` above 2 fills its corners out. */
function round(cx, cy, rx, ry, n, square = 2, from = -90) {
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
function bumps(points, puff = 0.56) {
  const n = points.length;
  return `M${f(points[0][0])} ${f(points[0][1])}` + points.map((p, i) => { const q = points[(i + 1) % n]; const r = Math.hypot(q[0] - p[0], q[1] - p[1]) * (Array.isArray(puff) ? puff[i % puff.length] : puff); return `A${f(r)} ${f(r)} 0 ${puff < 0.5 ? 1 : 0} 1 ${f(q[0])} ${f(q[1])}`; }).join('') + 'Z';
}

export const SHAPES = {
  flower: { h: 98, d: bumps(round(50, 49, 38, 38, 6, 2, -120), 0.55) },
  daisy: { h: 100, d: bumps(round(50, 50, 42, 42, 9), 0.53) },
  heart: { h: 92, d: 'M50 90C22 71 2 52 2 29C2 12 14 2 28 2C38 2 46 8 50 18C54 8 62 2 72 2C86 2 98 12 98 29C98 52 78 71 50 90Z' },
  star: { h: 96, d: 'M50 4C54 4 57 14 62 27C63 30 66 32 69 32C84 32 96 33 97 37C98 41 90 48 78 58C76 60 75 63 76 66C80 80 83 91 79 93C75 95 66 89 54 81C51 79 49 79 46 81C34 89 25 95 21 93C17 91 20 80 24 66C25 63 24 60 22 58C10 48 2 41 3 37C4 33 16 32 31 32C34 32 37 30 38 27C43 14 46 4 50 4Z' },
};

/** One cut shape, with a dashed line sewn round the inside of it in `stitch`. */
export function Die({ shape, fill, stitch }) {
  const { h, d } = SHAPES[shape];
  return (
    <svg className="die" viewBox={`0 0 100 ${h}`} aria-hidden="true">
      {[[0.4, 1, 0.26], [0.9, 2.3, 0.13], [1.4, 3.6, 0.07]].map(([x, y, o]) => <path key={y} d={d} transform={`translate(${x} ${y})`} fill="#04090b" stroke="#04090b" strokeWidth="3" strokeLinejoin="round" opacity={o} />)}
      <path d={d} fill={fill} stroke={fill} strokeWidth="3" strokeLinejoin="round" />
      <path d={d} transform={`translate(4.500 ${(h / 2) * 0.09}) scale(.91)`} fill="none" stroke={stitch} strokeWidth="1" strokeDasharray="3 2.200" strokeLinecap="round" />
    </svg>
  );
}
