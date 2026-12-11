import { mkey } from './question.js';

/* ---------- misconceptions (MPA-43) ----------
   A generator tags likely wrong answers with a misconception id and a child-friendly message:
     mis(q, [[wrongValue, id, message], ...], inject)
   q.m maps a wrong answer (as typed or chosen, normalised by mkey) to { id, msg }. With inject, a tagged value that is
   not already a choice replaces a plain distractor so the typical mistake is actually on offer.
   MIS holds the grown-up wording used for per-learner tallies (Grown-ups page now; parent dashboard and targeted
   worksheets later, MPA-16 / MPA-17). */
const MIS = {
  'no-carry': 'Forgets to regroup (carry) when a place adds up to 10 or more',
  'ones-sum-written': 'Writes the whole ones total (like 15) instead of regrouping',
  'smaller-from-larger': 'Subtracts the smaller digit from the larger one instead of regrouping',
  'regroup-no-reduce': 'Regroups but forgets to take the ten away from the tens place',
  'op-swap': 'Goes the wrong way: adds instead of subtracting, or more instead of less',
  'tens-as-ones': 'Adds or subtracts tens as if they were ones',
  'wrong-place': 'Changes the wrong digit when finding 10 or 100 more or less',
  'digit-swap': 'Mixes up the tens digit and the ones digit',
  'blocks-as-ones': 'Counts every base-ten block as 1',
  'tens-ones-mixup': 'Gives the ones when asked for the tens',
  'symbol-reversed': 'Mixes up the < and > symbols',
  'unshaded-parts': 'Names the unshaded parts instead of the shaded parts',
  'hands-swapped': 'Mixes up the hour hand and the minute hand',
  'hour-hand-next': 'Reads the hour as the next number once the hour hand moves past',
  'coins-counted': 'Counts the coins instead of adding their values',
  'equals-answer': 'Reads the equal sign as “the answer comes next”',
  'count-start': 'Counts the starting number when counting on or back',
  'drop-zero': 'Drops a zero when multiplying by a multiple of 10',
  'one-step': 'Stops after the first step of a two-step problem',
  'area-perimeter': 'Mixes up area and perimeter',
  'half-perimeter': 'Adds only two sides (or uses half the perimeter) for a rectangle’s perimeter',
  'added-both': 'Adds the numbers shown instead of finding the missing part',
  'count-by-ones': 'Counts on by ones instead of by the skip-count number',
  'add-denominators': 'Adds or subtracts the denominators too',
  'bigger-denominator': 'Thinks a bigger denominator means a bigger fraction',
  'longer-decimal': 'Thinks a decimal with more digits is bigger',
  'decimal-align': 'Lines up the last digits instead of the decimal points',
  'mul-as-add': 'Adds the numbers instead of multiplying',
  'start-small': 'Counts on from the smaller number instead of the bigger one',
  'near-double': 'Uses the double but forgets the extra 1 in a near-doubles fact',
  'make10-rest': 'Adds or takes away the whole second number after already using part of it to make a ten',
  'comp-both': 'Changes the numbers the wrong way when making a friendly number, so the sum or difference changes'
};
function mis(q, list, inject) {
  const ans = mkey(q.a);
  (list || []).forEach(([v, id, msg]) => {
    if (v === null || v === undefined || (typeof v === 'number' && (!isFinite(v) || v < 0))) return;
    const k = mkey(v);
    if (k === ans || (q.m && q.m[k])) return;
    q.m = q.m || {}; q.m[k] = { id, msg };
    if (inject && q.c && !q.c.some(c => mkey(c) === k)) {
      const i = q.c.findIndex(c => mkey(c) !== ans && !q.m[mkey(c)]);
      if (i >= 0) q.c[i] = String(v);
    }
  });
  return q;
}
const digs = n => String(n).split('').reverse().map(Number);
/* place-by-place result with no regrouping: adding keeps the top place whole (58 + 67 → 115), subtracting flips digits (52 − 38 → 26) */
function placeWise(a, b, sub) {
  const x = digs(a), y = digs(b), n = Math.max(x.length, y.length); let r = 0;
  for (let i = n - 1; i >= 0; i--) { const p = x[i] || 0, q = y[i] || 0; r = sub ? r * 10 + Math.abs(p - q) : (i === n - 1 ? p + q : r * 10 + (p + q) % 10); }
  return r;
}
function misAdd(a, b) {
  const out = [[placeWise(a, b), 'no-carry', 'Check for regrouping: when a place adds up to 10 or more, carry 1 to the next place.']], os = a % 10 + b % 10;
  if (a < 100 && b < 100 && os >= 10) out.push([Number(String(Math.floor(a / 10) + Math.floor(b / 10)) + String(os)), 'ones-sum-written', `The ones make ${os}. That is 1 ten and ${os - 10} ones, so write ${os - 10} and add the 1 ten to the tens.`]);
  return out;
}
function misSub(a, b) {
  const out = [[placeWise(a, b, true), 'smaller-from-larger', 'Careful: you can’t flip the digits around. If the top digit is smaller, regroup 1 from the next place.']];
  if (a % 10 < b % 10) out.push([a - b + 10, 'regroup-no-reduce', 'You traded 1 ten for 10 ones. Remember the tens place now has 1 ten less.']);
  return out;
}
const symWhy = (bigger, sym) => `The open side of ${sym === '<' ? '&lt;' : '&gt;'} faces the bigger number, and ${bigger} is bigger.`;

export { MIS, mis, digs, placeWise, misAdd, misSub, symWhy };
