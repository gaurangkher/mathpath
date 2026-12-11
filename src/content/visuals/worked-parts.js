/* Picture parts for worked examples (MPA-12): an authored example lists parts like { objs: [em, n] } and these draw them. */
import { array, barModel, baseTen, fraction, numLine, objs, openLine, tenFrame2 } from './pictures.js';

/* ---------- picture parts ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const PARTS = {
  objs: ([em, n, cut]) => objs(em, n, 5, cut || 0),
  tf: ([a, b]) => tenFrame2(a, b),
  bar: ([w, p1, p2]) => barModel(w, [p1, p2]),
  cmp: ([big, small, d]) => barModel(null, null, { big, small, diff: d }),
  hop: ([lo, hi, from, to]) => { const j = [], d = to > from ? 1 : -1; for (let v = from; v !== to; v += d) j.push({ from: v, to: v + d }); return numLine(lo, hi, 1, hi - lo > 10 ? 5 : 1, { jumps: j, marks: [from] }); },
  open: (js, p) => openLine(js[0], js.slice(1), !!p.back),
  blocks: ns => `<div class="two">${ns.map(n => baseTen(Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10)).join('')}</div>`,
  frac: ([d, k]) => fraction(d, k, 'rect'),
  arr: ([r, c]) => array(r, c),
  cols: rows => `<div class="wk-cols" role="img" aria-label="${esc(rows.join(', '))}">${rows.map(r => `<div>${esc(r)}</div>`).join('')}</div>`
};
function part(p) {
  if (typeof p === 'string') return `<span class="wk-op" aria-hidden="true">${esc(p)}</span>`;
  const k = Object.keys(p).find(x => PARTS[x]);
  return k ? PARTS[k](p[k], p) : '';
}
const pics = list => list && list.length ? `<div class="wk-pics">${list.map(part).join('')}</div>` : '';

export { esc, PARTS, part, pics };
