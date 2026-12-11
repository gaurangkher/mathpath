/* MathPath question objects and answer choices.
   Every generator returns a question object:
     { t: html prompt ('{_}' marks the blank), v: html visual, a: answer string,
       c: choices[] or null (null => numeric keypad), e: explanation, u: unit (optional) }  */
import { riU, rnd, shuf } from './random.js';

/* numeric distractors near the answer */
function nChoices(ans, o) {
  o = Object.assign({ min: 0, max: 1e9, n: 4, spread: 3, unit: 1 }, o || {});
  const s = new Set([ans]); let g = 0;
  while (s.size < o.n && g++ < 200) {
    const v = ans + riU(1, o.spread) * o.unit * (rnd() < .5 ? -1 : 1);
    if (v >= o.min && v <= o.max) s.add(v);
  }
  return shuf([...s]);
}
function wChoices(ans, pool, n) {
  n = n || 4;
  const others = shuf(pool.filter(x => x !== ans)).slice(0, n - 1);
  return shuf([ans, ...others]);
}
const Q = (t, v, a, c, e, x) => Object.assign({ t, v: v || '', a: String(a), c: c ? c.map(String) : null, e: e || '' }, x || {});
const MINUS = '−';
/* numbers compare by value (so 1,250 / 1250 / 1250.0 match); anything else, like 3/4 or 4:30, compares as text */
const mkey = v => { const s = String(v).replace(/,/g, '').trim(); return s !== '' && /^-?\d*\.?\d+$/.test(s) ? String(Number(s)) : String(v).trim(); };

export { nChoices, wChoices, Q, MINUS, mkey };
