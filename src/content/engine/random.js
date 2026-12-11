/* ---------- seeded RNG (so worksheets and answer keys always match) ---------- */
let _s = 1;
function seed(n) { _s = (n >>> 0) || 1; }
function rnd() {
  _s |= 0; _s = (_s + 0x6D2B79F5) | 0;
  let t = Math.imul(_s ^ (_s >>> 15), 1 | _s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
/* difficulty level: 1 = easy (smaller numbers), 2 = medium (default, unchanged), 3 = hard (larger numbers).
   Wide ranges are skewed toward the low or high end; the range bounds never change, so answers stay valid. */
let _lv = 2;
const lv = () => _lv;
/* the generators read the level through lv(), L() and the skewed draws; only the set builders change it */
const setLevel = l => { _lv = l; };
const riU = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const ri = (a, b) => {
  let u = rnd();
  if (_lv !== 2 && b - a >= 4) u = _lv === 1 ? Math.pow(u, 2.4) : 1 - Math.pow(1 - u, 2.4);
  return a + Math.floor(u * (b - a + 1));
};
/* lists of 4+ items are usually ordered simplest-first, so easy leans toward the start and hard toward the end */
const pick = a => {
  let u = rnd();
  if (_lv !== 2 && a.length >= 4) u = _lv === 1 ? Math.pow(u, 1.8) : 1 - Math.pow(1 - u, 1.8);
  return a[Math.floor(u * a.length)];
};
/* ---------- explicit level profiles (MPA-44) ----------
   The skew in ri/pick above only leans toward one end of the SAME range, so on its own Hard is not harder. Generators
   that matter say what each level means instead, using the helpers below; their draws use riU (no skew).
     L(e, m, h)        the value for the current level
     pair(lo, max, hmax)  a + b for the level. Easy: small sums. Medium: unchanged (uniform, sum ≤ max).
                       Hard: sum up to hmax (default max) from the top of the range with neither part tiny, and when
                       hmax is 11–20, mostly facts that bridge ten (8 + 5, 7 + 6).
     diff(lo, max, hmax)  a − b with the same profile; Hard bridging means the ones digit of a is smaller than b (13 − 5).
   Dependent operands are drawn from the level's target region, never by skewing each draw on its own. */
const L = (e, m, h) => _lv === 1 ? e : _lv === 3 ? h : m;
const BR = .75;   /* share of bridging facts at Hard when the Hard range is within 20 */
function pair(lo, max, hmax) {
  if (_lv === 3) {
    const M = hmax || max;
    if (M > 10 && M <= 20 && rnd() < BR) { const a = riU(Math.max(3, lo), 9), b = riU(Math.max(11 - a, lo, 2), 9); return rnd() < .5 ? [a, b] : [b, a]; }
    const s = riU(Math.max(2 * lo, Math.ceil(M * .6)), M), m = Math.max(lo, Math.ceil(s * .3)), a = riU(m, s - m); return [a, s - a];
  }
  /* Easy: smaller sums (up to 80% of the range) and, within 10, no part bigger than 5 */
  if (_lv === 1) { const s = riU(2 * lo, Math.max(2 * lo, max <= 5 ? max : Math.round(max * .8))), p5 = max <= 10 ? 5 : s, a = riU(Math.max(lo, s - p5), Math.max(lo, Math.min(p5, s - lo))); return [a, s - a]; }
  const a = riU(lo, max - lo), b = riU(lo, max - a); return [a, b];
}
function diff(lo, max, hmax) {
  if (_lv === 3) {
    const M = hmax || max;
    if (M > 10 && M <= 20 && rnd() < BR) { const a = riU(11, Math.min(18, M)), b = riU(Math.max(a % 10 + 1, lo, 2), 9); return [a, b]; }
    const a = riU(Math.max(2 * lo, Math.ceil(M * .6)), M), m = Math.max(lo, Math.ceil(a * .25)), b = riU(m, a - m); return [a, b];
  }
  if (_lv === 1) { const a = riU(2 * lo, Math.max(2 * lo, max <= 5 ? max : Math.round(max * .8))), b = riU(lo, Math.max(lo, Math.min(max <= 10 ? 5 : a, a - lo))); return [a, b]; }
  const a = riU(2 * lo, max), b = riU(lo, a - lo); return [a, b];
}
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export { seed, rnd, _lv, lv, setLevel, riU, ri, pick, L, BR, pair, diff, shuf };
