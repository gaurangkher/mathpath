/* Kindergarten–Grade 2 question generators. Each g… factory takes the topic's ranges and returns a generator: a function that
   draws one question object (see src/content/engine/question.js) at the current level (src/content/engine/random.js). */
import { mis, misAdd, misSub, placeWise, symWhy } from '../engine/misconceptions.js';
import { MINUS, Q, nChoices, wChoices } from '../engine/question.js';
import { L, _lv, diff, pair, pick, ri, riU, rnd, shuf } from '../engine/random.js';
import { EM, NAMES, THINGS } from '../engine/vocab.js';
import { COIN, array, barGraph, bars2, baseTen, clock, coins, fraction, linePlotW, numLine, objs, pictureGraph, ruler, shape, tally, tenFrame, unitBar } from '../visuals/pictures.js';

/* ---------- generators ---------- */
const gCount = (lo, hi) => () => { const n = ri(lo, hi), em = pick(EM); return Q('How many?', objs(em, n), n, nChoices(n, { min: 0, max: Math.max(10, hi + 2), spread: 2 }), `Touch and count each one. There are ${n}.`, { say: 'How many?' }); };
const gFrame = (lo, hi) => () => { const n = ri(lo, hi); return Q('How many dots are in the ten frame?', tenFrame(n), n, nChoices(n, { min: 0, max: 10, spread: 2 }), `${n} dots. ${10 - n} empty spaces make 10.`); };
const gMoreFewer = (lo, hi) => () => {
  let a = ri(lo, hi), b = ri(lo, hi); while (a === b) b = ri(lo, hi);
  const more = rnd() < .5, em = pick(EM);
  const v = `<div class="two"><div class="grp"><b>A</b>${objs(em, a)}</div><div class="grp"><b>B</b>${objs(em, b)}</div></div>`;
  return Q(`Which group has <b>${more ? 'more' : 'fewer'}</b>?`, v, more ? (a > b ? 'A' : 'B') : (a < b ? 'A' : 'B'), ['A', 'B'], `A has ${a}. B has ${b}.`);
};
const gGreater = max => () => {
  let a = ri(0, max), b = ri(0, max); while (a === b) b = ri(0, max);
  const g = rnd() < .5;
  return Q(`Which number is <b>${g ? 'greater' : 'less'}</b>?`, `<div class="big2"><span>${a}</span><span>${b}</span></div>`, g ? Math.max(a, b) : Math.min(a, b), [a, b], `${Math.max(a, b)} is greater than ${Math.min(a, b)}.`);
};
const gNeighbor = (lo, hi) => () => {
  const t = pick(['after', 'before', 'between']), n = ri(lo + 1, hi - 1);
  if (t === 'after') return Q(`What number comes <b>after</b> ${n}?`, '', n + 1, nChoices(n + 1, { min: lo, max: hi + 1, spread: 2 }), `Counting: ${n}, ${n + 1}.`);
  if (t === 'before') return Q(`What number comes <b>before</b> ${n}?`, '', n - 1, nChoices(n - 1, { min: Math.max(0, lo - 1), max: hi, spread: 2 }), `Counting: ${n - 1}, ${n}.`);
  return Q(`What number is <b>between</b> ${n - 1} and ${n + 1}?`, '', n, nChoices(n, { min: lo, max: hi, spread: 2 }), `${n - 1}, ${n}, ${n + 1}.`);
};
const gAddPic = (max, choice, hmax) => () => {
  const [a, b] = pair(1, max, hmax), e1 = pick(EM); let e2 = pick(EM); while (e2 === e1) e2 = pick(EM);
  return Q(`${a} + ${b} = {_}`, `<div class="eqv">${objs(e1, a)}<span class="op">+</span>${objs(e2, b)}</div>`, a + b, choice ? nChoices(a + b, { min: 0, max: Math.max(max, a + b + 2), spread: 2 }) : null, `Put them together: ${a} and ${b} make ${a + b}.`);
};
const gSubPic = (max, choice, hmax) => () => {
  const [a, b] = diff(1, max, hmax), em = pick(EM);
  return Q(`${a} ${MINUS} ${b} = {_}`, objs(em, a, 5, b), a - b, choice ? nChoices(a - b, { min: 0, max: Math.max(max, a), spread: 2 }) : null, `Start with ${a}. Take away ${b} (the faded ones). ${a - b} are left.`);
};
const gPartner10 = choice => () => {
  const a = ri(1, 9), b = 10 - a;
  return Q(`${a} and {_} make 10.`, tenFrame(a), b, choice ? nChoices(b, { min: 0, max: 10, spread: 2 }) : null, `${a} dots + ${b} empty spaces fill the frame to make 10.`);
};
const gDecompose = () => {
  const n = L(riU(3, 6), riU(3, 10), riU(7, 10)), a = _lv === 3 ? riU(2, n - 2) : riU(1, n - 1), em = pick(EM);
  return Q(`You have ${a}. You need ${n}. How many more? {_}`, objs(em, a), n - a, nChoices(n - a, { min: 0, max: 10, spread: 2 }), `${a} and ${n - a} make ${n}.`);
};
const gTeen = () => {
  const e = ri(1, 9);
  if (_lv === 3) return Q(`${10 + e} = 10 + {_}`, tenFrame(10), e, nChoices(e, { min: 1, max: 9, spread: 2 }), `${10 + e} is one ten and ${e} ones, so ${10 + e} = 10 + ${e}.`);
  return Q(`10 and ${e} is {_}`, `<div class="two">${tenFrame(10)}${tenFrame(e)}</div>`, 10 + e, nChoices(10 + e, { min: 11, max: 19, spread: 2 }), `One full ten and ${e} ones make ${10 + e}.`);
};
const gSkip = (steps, maxv, choice) => () => {
  const step = pick(steps);
  let start;
  if (step === 1) start = ri(1, maxv - 6); else start = step * ri(step >= 100 ? 1 : 0, Math.max(1, Math.floor((maxv - step * 5) / step)));
  if (step === 1 && maxv <= 20 && start < 1) start = 1;
  const seq = [0, 1, 2, 3, 4].map(i => start + i * step), bi = ri(1, 4), ans = seq[bi];
  const txt = seq.map((n, i) => i === bi ? '{_}' : n).join(', ');
  return mis(Q(`Count by ${step}s.<div class="seq">${txt}</div>`, '', ans, choice ? nChoices(ans, { min: 0, max: maxv, spread: 3, unit: step }) : null, `Count by ${step}s: ${seq.join(', ')}.`),
    step > 1 ? [[seq[bi - 1] + 1, 'count-by-ones', `This pattern jumps by ${step} each time, not by 1. ${seq[bi - 1]} + ${step} = ${ans}.`]] : [], true);
};
const SH2 = { circle: 0, square: 4, triangle: 3, rectangle: 4, hexagon: 6, pentagon: 5, trapezoid: 4, rhombus: 4 };
const gName2D = set => () => { const s = pick(set); return Q('What shape is this?', shape(s), s, wChoices(s, set), `This is a ${s}.`); };
const gName3D = () => { const set = ['cube', 'sphere', 'cone', 'cylinder'], s = pick(set); return Q('What solid shape is this?', shape(s), s, wChoices(s, set), `This is a ${s}.`); };
/* K.G.A.3 flat vs solid, and K.G.A.2 find a named shape among others (MPA-45: grows the K shapes pool past 9 facts) */
const S3 = ['cube', 'sphere', 'cone', 'cylinder'];
const gFlatSolid = set => () => { const s = pick([...set, ...S3]), solid = S3.includes(s); return Q('Is this shape <b>flat</b> or <b>solid</b>?', shape(s), solid ? 'solid' : 'flat', ['flat', 'solid'], `A ${s} is ${solid ? 'solid: it is not flat, you can hold it like a ball or a box' : 'flat: you can draw it on paper'}.`); };
const gFindShape = set => () => {
  const all = [...set, ...S3], s = pick(all), others = shuf(all.filter(x => x !== s)).slice(0, 2), row = shuf([s, ...others]), L3 = ['A', 'B', 'C'], ans = L3[row.indexOf(s)];
  return Q(`Which one is the <b>${s}</b>?`, `<div class="two">${row.map((x, i) => `<div class="grp"><b>${L3[i]}</b>${shape(x)}</div>`).join('')}</div>`, ans, L3, `The ${s} is ${ans}.`);
};
const gSides = set => () => { const s = pick(set), n = SH2[s]; return Q('How many sides does this shape have?', shape(s), n, nChoices(n, { min: 3, max: 8, spread: 2 }), `A ${s} has ${n} sides.`); };
const gLonger = () => {
  const a = ri(3, 12); let b = ri(3, 12); while (Math.abs(a - b) < 2) b = ri(3, 12);
  const lg = rnd() < .5;
  return Q(`Which is <b>${lg ? 'longer' : 'shorter'}</b>?`, bars2(a, b), lg ? (a > b ? 'A' : 'B') : (a < b ? 'A' : 'B'), ['A', 'B'], `A is ${a} units long and B is ${b} units long.`);
};
const gSort = () => {
  const ems = shuf(EM).slice(0, 3), cnt = ems.map(() => ri(1, 5)), list = [];
  ems.forEach((e, i) => { for (let k = 0; k < cnt[i]; k++) list.push(e); });
  const v = '<div class="objs mix">' + shuf(list).map(e => `<span class="o">${e}</span>`).join('') + '</div>';
  const t = ri(0, 2);
  return Q(`How many ${ems[t]} are there?`, v, cnt[t], nChoices(cnt[t], { min: 0, max: 8, spread: 2 }), `Sort them: ${ems.map((e, i) => cnt[i] + ' ' + e).join(', ')}.`);
};
const gWord = (lo, max, kinds, hmax) => () => {
  const k = pick(kinds || ['add', 'sub', 'cmp']), [n1, n2] = shuf(NAMES), th = pick(THINGS), p = th[0];
  if (k === 'add') { const [a, b] = pair(lo, max, hmax); return mis(Q(`${n1} has ${a} ${p}. ${n1} gets ${b} more ${p}. How many ${p} does ${n1} have now? {_}`, '', a + b, null, `Add: ${a} + ${b} = ${a + b}.`), [[Math.abs(a - b), 'op-swap', `${n1} gets more, so the number goes up. Add: ${a} + ${b}.`]]); }
  if (k === 'sub') { const [a, b] = diff(lo, max, hmax); return mis(Q(`${n1} has ${a} ${p}. ${n1} gives ${b} ${p} to ${n2}. How many ${p} does ${n1} have left? {_}`, '', a - b, null, `Subtract: ${a} ${MINUS} ${b} = ${a - b}.`), [[a + b, 'op-swap', `${n1} gives some away, so ${n1} ends up with fewer. Subtract: ${a} ${MINUS} ${b}.`]]); }
  const [a, b] = diff(lo, max, hmax); return mis(Q(`${n1} has ${a} ${p}. ${n2} has ${b} ${p}. How many more ${p} does ${n1} have than ${n2}? {_}`, '', a - b, null, `Compare by subtracting: ${a} ${MINUS} ${b} = ${a - b}.`), [[a + b, 'op-swap', `“How many more” asks for the difference between the two amounts, so subtract: ${a} ${MINUS} ${b}.`]]);
};
/* Hard within 20 (MPA-44) also asks for a missing addend or three addends (make a ten first), not only a + b = ? */
const gAddEq = (lo, max, hmax) => () => {
  const [a, b] = pair(lo, max, hmax), M = hmax || max, r = _lv === 3 && M > 10 && M <= 20 ? rnd() : 1;
  if (r < .2) { const x = riU(1, 9), y = 10 - x, z = riU(2, Math.min(9, M - 10)); return Q(`${x} + ${z} + ${y} = {_}`, '', 10 + z, null, `Make a ten first: ${x} + ${y} = 10. Then 10 + ${z} = ${10 + z}.`); }
  if (r < .4) return mis(Q(`${a} + {_} = ${a + b}`, '', b, null, `${a} + ${b} = ${a + b}, so the missing number is ${b}.`), [[2 * a + b, 'added-both', `${a + b} is the total. Find the missing part: what do you add to ${a} to make ${a + b}?`]]);
  return Q(`${a} + ${b} = {_}`, '', a + b, null, `${a} + ${b} = ${a + b}.`);
};
const gSubEq = (lo, max, hmax) => () => {
  const [a, b] = diff(lo, max, hmax), M = hmax || max;
  if (_lv === 3 && M > 10 && M <= 20 && rnd() < .25) return mis(Q(`${a} ${MINUS} {_} = ${a - b}`, '', b, null, `${a} ${MINUS} ${b} = ${a - b}. Think: ${a - b} + ${b} = ${a}.`), [[2 * a - b, 'added-both', `Start with ${a} and take some away to leave ${a - b}. The missing number is smaller than ${a}.`]]);
  return Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `${a} ${MINUS} ${b} = ${a - b}.`);
};
const gMissing = (max, hmax) => () => {
  const t = ri(0, 2);
  if (t === 0) { const [a, b] = pair(1, max, hmax); return mis(Q(`${a} + {_} = ${a + b}`, '', b, null, `${a} + ${b} = ${a + b}, so the missing number is ${b}.`), [[2 * a + b, 'added-both', `${a + b} is the total. Find the missing part: what do you add to ${a} to make ${a + b}?`]]); }
  if (t === 1) { const [a, b] = pair(1, max, hmax); return mis(Q(`{_} + ${b} = ${a + b}`, '', a, null, `${a} + ${b} = ${a + b}, so the missing number is ${a}.`), [[a + 2 * b, 'added-both', `${a + b} is the total. Find the missing part: what plus ${b} makes ${a + b}?`]]); }
  const [c, a] = diff(1, max, hmax); return mis(Q(`${c} ${MINUS} {_} = ${a}`, '', c - a, null, `${c} ${MINUS} ${c - a} = ${a}.`), [[c + a, 'added-both', `Start with ${c} and take some away to leave ${a}. The missing number is smaller than ${c}.`]]);
};
const gFactFamily = (max, hmax) => () => {
  const [a, b] = pair(1, max, hmax), s = a + b;
  return Q(`${a} + ${b} = ${s}, so ${s} ${MINUS} ${b} = {_}`, '', a, null, `Addition and subtraction are partners: ${s} ${MINUS} ${b} = ${a}.`);
};
const gDoubles = () => {
  const a = L(riU(1, 5), riU(1, 10), riU(5, 9));
  if (rnd() < L(.6, .5, .35)) return Q(`${a} + ${a} = {_}`, '', 2 * a, null, `Doubles: ${a} + ${a} = ${2 * a}.`);
  return Q(`${a} + ${a + 1} = {_}`, '', 2 * a + 1, null, `Near doubles: ${a} + ${a} = ${2 * a}, then 1 more is ${2 * a + 1}.`);
};
const gMake10 = () => {
  const a = ri(6, 9), b = ri(11 - a, 9), need = 10 - a;
  return Q(`${a} + ${b} = {_}`, '', a + b, null, `Make a ten: ${a} + ${need} = 10, then 10 + ${b - need} = ${a + b}.`);
};
const gTensOnes = () => {
  const t = ri(1, 9), o = ri(0, 9), n = t * 10 + o, k = ri(0, 2);
  const swap = o ? [o * 10 + t, 'digit-swap', `The tens come first. ${t} tens and ${o} ones is ${n}, not ${o * 10 + t}.`] : null;
  if (k === 0) return mis(Q('What number do the blocks show?', baseTen(0, t, o), n, nChoices(n, { min: 10, max: 99, spread: 3, unit: rnd() < .5 ? 1 : 10 }), `${t} tens and ${o} ones is ${n}.`),
    [swap, [t + o, 'blocks-as-ones', `Each long block is a ten, worth 10. Count the tens by 10s: ${t * 10}, then add ${o} ones.`]].filter(Boolean), true);
  if (k === 1) return mis(Q(`${n} is {_} tens and ${o} ones.`, baseTen(0, t, o), t, null, `The tens digit of ${n} is ${t}.`), [[o, 'tens-ones-mixup', `${o} is the ones digit. The tens digit is the one on the left.`]]);
  return mis(Q(`${t} tens and ${o} ones = {_}`, '', n, null, `${t * 10} + ${o} = ${n}.`), [swap, [t + o, 'tens-as-ones', `${t} tens is ${t * 10}, not ${t}. Then add ${o} ones.`]].filter(Boolean));
};
const gCompareNum = (lo, hi) => () => {
  const a = ri(lo, hi); let b = rnd() < .2 ? a : ri(lo, hi);
  const ans = a < b ? '<' : a > b ? '>' : '=';
  return mis(Q('Which symbol goes in the circle?', `<div class="big2">${a} <span class="circ">○</span> ${b}</div>`, ans, ['<', '>', '='], `${a} is ${ans === '<' ? 'less than' : ans === '>' ? 'greater than' : 'equal to'} ${b}.`),
    ans === '=' ? [] : [[ans === '<' ? '>' : '<', 'symbol-reversed', symWhy(Math.max(a, b), ans)]]);
};
const gOrder3 = (lo = 100, hi = 999) => () => {
  const s = new Set(); while (s.size < 3) s.add(ri(lo, hi));
  const arr = [...s], g = rnd() < .5;
  return Q(`Which number is the <b>${g ? 'greatest' : 'least'}</b>?`, '', g ? Math.max(...arr) : Math.min(...arr), arr, lo >= 100 ? 'Compare hundreds first, then tens, then ones.' : 'Compare the tens first. If the tens match, compare the ones.');
};
const gMoreLess = (lo, hi, steps, dir) => () => {
  const st = pick(steps), more = dir ? dir === 'more' : rnd() < .5; let n = ri(lo, hi);
  if (!more && n - st < 0) n += st;
  const how = st === 1 ? 'Count on or back by 1' : st === 10 ? 'The tens digit changes by 1' : 'The hundreds digit changes by 1';
  const place = st === 1 ? 'ones' : st === 10 ? 'tens' : 'hundreds', off = st === 1 ? 10 : st / 10;
  return mis(Q(`What is ${st} ${more ? 'more' : 'less'} than ${n}? {_}`, '', more ? n + st : n - st, null, `${how}: ${n} → ${more ? n + st : n - st}.`),
    [[more ? n + off : n - off, 'wrong-place', `${st} ${more ? 'more' : 'less'} changes the ${place} digit by 1.`], [more ? n - st : n + st, 'op-swap', `“${more ? 'More' : 'Less'}” means the number gets ${more ? 'bigger' : 'smaller'}.`]]);
};
const gAddTens1 = () => {
  /* Hard (MPA-44, 1.NBT.C.4): 2-digit + 1-digit with regrouping (47 + 6), or 2-digit + multiple of ten (36 + 40) */
  if (_lv === 3) {
    if (rnd() < .5) { const a = riU(11, 93), b = riU(Math.max(2, 10 - a % 10), 9); if (a + b <= 99) return mis(Q(`${a} + ${b} = {_}`, '', a + b, null, `Make a ten: ${a} + ${10 - a % 10} = ${a + 10 - a % 10}, then add ${b - (10 - a % 10)} more: ${a + b}.`), misAdd(a, b)); }
    const a = riU(11, 79), b = 10 * riU(1, Math.floor((99 - a) / 10)); return mis(Q(`${a} + ${b} = {_}`, '', a + b, null, `Add the tens: ${a} + ${b} = ${a + b}. The ones stay the same.`), [[a + b / 10, 'tens-as-ones', `${b} is ${b / 10} ten${b > 10 ? 's' : ''}, so the tens digit goes up by ${b / 10}. The ones stay the same.`]]);
  }
  const m = ri(0, 2);
  if (m === 0) { const a = 10 * ri(1, 5), b = 10 * ri(1, 4); return Q(`${a} + ${b} = {_}`, '', a + b, null, `${a / 10} tens + ${b / 10} tens = ${(a + b) / 10} tens = ${a + b}.`); }
  if (m === 1) { const a = ri(11, 60), b = 10 * ri(1, Math.floor((99 - a) / 10)); return mis(Q(`${a} + ${b} = {_}`, '', a + b, null, `Add the tens: ${a} + ${b} = ${a + b}.`), [[a + b / 10, 'tens-as-ones', `${b} is ${b / 10} ten${b > 10 ? 's' : ''}, so the tens digit goes up by ${b / 10}. The ones stay the same.`]]); }
  const a = ri(11, 89), b = ri(1, Math.min(9, 99 - a)); return Q(`${a} + ${b} = {_}`, '', a + b, null, `${a} + ${b} = ${a + b}.`);
};
const gSubTens = () => {
  /* Hard (MPA-44, 1.NBT.C.6): 2-digit − 1-digit across a ten (53 − 6), or 2-digit − multiple of ten (84 − 30) */
  if (_lv === 3) {
    if (rnd() < .5) { const a = riU(21, 99), b = riU(a % 10 + 1, 9); if (a % 10 < b && a - b > 9) return mis(Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `Not enough ones. ${a} ${MINUS} ${a % 10} = ${a - a % 10}, then take away ${b - a % 10} more: ${a - b}.`), misSub(a, b)); }
    const a = riU(31, 99), b = 10 * riU(1, Math.floor((a - 1) / 10)); return mis(Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `Take away ${b / 10} ${b / 10 === 1 ? 'ten' : 'tens'}: ${a} ${MINUS} ${b} = ${a - b}. The ones stay the same.`), [[a - b / 10, 'tens-as-ones', `${b} is ${b / 10} ten${b > 10 ? 's' : ''}. Take them from the tens digit; the ones stay the same.`]]);
  }
  if (rnd() < .5) { const a = 10 * ri(2, 9), b = 10 * ri(1, a / 10 - 1); return Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `${a / 10} tens ${MINUS} ${b / 10} tens = ${(a - b) / 10} tens = ${a - b}.`); }
  const a = ri(21, 99), b = 10 * ri(1, Math.floor((a - 1) / 10)); return mis(Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `Take away ${b / 10} ${b / 10 === 1 ? 'ten' : 'tens'}: ${a} ${MINUS} ${b} = ${a - b}. The ones stay the same.`), [[a - b / 10, 'tens-as-ones', `${b} is ${b / 10} ten${b > 10 ? 's' : ''}. Take them from the tens digit; the ones stay the same.`]]);
};
const gPartner5 = () => {
  if (_lv === 3) { const n = riU(6, 9), a = riU(1, n - 1); return Q(`${a} and {_} make ${n}.`, '', n - a, nChoices(n - a, { min: 0, max: 9, spread: 2 }), `${a} and ${n - a} make ${n}.`); }
  const a = ri(0, 5), b = 5 - a; return Q(`${a} and {_} make 5.`, objs(pick(EM), a), b, nChoices(b, { min: 0, max: 5, spread: 2 }), `${a} and ${b} make 5.`); };
const gThinkAdd = () => {
  let c, b; if (_lv === 3) [c, b] = diff(2, 18, 18); else { c = ri(6, 18); b = ri(2, Math.min(9, c - 1)); }
  const a = c - b; return Q(`${c} ${MINUS} ${b} = {_}`, `<div class="big2" style="font-size:1.4rem">Think: ${b} + ? = ${c}</div>`, a, null, `${b} + ${a} = ${c}, so ${c} ${MINUS} ${b} = ${a}.`);
};
const gSortMost = () => {
  const ems = shuf(EM).slice(0, 3); let cnt;
  do { cnt = ems.map(() => ri(1, 6)); } while (new Set(cnt).size < 3);
  const list = []; ems.forEach((e, i) => { for (let k = 0; k < cnt[i]; k++) list.push(e); });
  const v = '<div class="objs mix">' + shuf(list).map(e => `<span class="o">${e}</span>`).join('') + '</div>', most = rnd() < .5, idx = cnt.indexOf(most ? Math.max(...cnt) : Math.min(...cnt));
  return Q(`Which group has the <b>${most ? 'most' : 'fewest'}</b>?`, v, ems[idx], ems, `Count each group: ${ems.map((e, i) => cnt[i] + ' ' + e).join(', ')}.`);
};
/* MPA-45: more question forms for tiny fact pools (K.OA within 10, K.NBT teens) instead of repeating facts */
const gSubMissing = max => () => {
  const [a, b] = diff(1, max), em = pick(EM);
  return mis(Q(`${a} ${MINUS} {_} = ${a - b}`, objs(em, a, 5, b), b, nChoices(b, { min: 0, max: Math.max(max, a), spread: 2 }), `Start with ${a}. ${a - b} are left, so ${b} were taken away (the faded ones).`), [[a + (a - b), 'added-both', `Start with ${a} and take some away to leave ${a - b}. The missing number is smaller than ${a}.`]]);
};
const gSubTF = max => () => {
  const [a, b] = diff(1, max); let c = a - b; const ok = rnd() < .5; if (!ok) c += pick([-2, -1, 1, 2]); if (c < 0) c = a - b + 1;
  const tr = c === a - b;
  return Q('Is this true or false?', `<div class="big2">${a} ${MINUS} ${b} = ${c}</div>`, tr ? 'true' : 'false', ['true', 'false'], `${a} ${MINUS} ${b} = ${a - b}, so it is ${tr ? 'true' : 'false'}.`);
};
const gTeenEq = () => { const e = ri(1, 9); return Q(`10 + ${e} = {_}`, tenFrame(e), 10 + e, nChoices(10 + e, { min: 11, max: 19, spread: 2 }), `10 and ${e} more is ${10 + e}.`); };
const gTeenTens = () => { const e = ri(1, 9), n = 10 + e; return Q(`${n} is 1 ten and {_} ones.`, '', e, nChoices(e, { min: 0, max: 9, spread: 2 }), `${n} is 1 ten and ${e} ones.`); };
const gTeenDecomp = () => { const n = ri(11, 19), o = n - 10; return Q(`${n} is 10 and {_} more.`, `<div class="two">${tenFrame(10)}${tenFrame(o)}</div>`, o, nChoices(o, { min: 1, max: 9, spread: 2 }), `${n} is one ten and ${o} ones.`); };
const PAIRS = [['🐘', '🐭', 'heavier', 'lighter'], ['🚛', '🚲', 'heavier', 'lighter'], ['🦒', '🐰', 'taller', 'shorter'], ['🌲', '🌱', 'taller', 'shorter'], ['🏢', '🏠', 'taller', 'shorter'], ['🐻', '🐦', 'heavier', 'lighter']];
const gAttr = () => {
  const p = pick(PAIRS), big = rnd() < .5, w = big ? p[2] : p[3], flip = rnd() < .5, x = flip ? p[1] : p[0], y = flip ? p[0] : p[1];
  return Q(`Which is <b>${w}</b>?`, `<div class="big2"><span>${x}</span><span>${y}</span></div>`, big ? p[0] : p[1], [x, y], `The ${big ? p[0] : p[1]} is ${w}.`);
};
const gMoney2 = () => {
  const k = ri(0, 2);
  if (k === 0) { const c = pick([['dime', 10, 'D'], ['nickel', 5, 'N'], ['quarter', 25, 'Q']]), n = ri(2, 5); return Q(`${n} ${c[0]}s are worth {_}¢.`, coins(Array(n).fill(c[2])), n * c[1], null, `Count by ${c[1]}s: ${Array.from({ length: n }, (_, i) => (i + 1) * c[1]).join(', ')}.`); }
  if (k === 1) { const c = pick([['dime', 10], ['nickel', 5], ['quarter', 25], ['dollar', 100]]); return Q(`How many pennies make 1 ${c[0]}? {_}`, '', c[1], null, `1 ${c[0]} is worth ${c[1]}¢, the same as ${c[1]} pennies.`); }
  const d = ri(1, 3), c = pick([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 75]); return Q(`${d} dollar${d > 1 ? 's' : ''} and ${c}¢ = {_}¢`, '', 100 * d + c, null, `1 dollar = 100¢. ${100 * d}¢ + ${c}¢ = ${100 * d + c}¢.`);
};
const gUnitPick = () => {
  const it = pick([['a pencil', 'inches', 'feet'], ['a pool', 'feet', 'inches'], ['a crayon', 'centimeters', 'meters'], ['a school bus', 'meters', 'centimeters'], ['a book', 'inches', 'feet'], ['a hallway', 'feet', 'inches'], ['a paper clip', 'centimeters', 'meters'], ['a playground', 'meters', 'centimeters']]);
  return Q(`Which unit is best to measure the length of <b>${it[0]}</b>?`, '', it[1], shuf([it[1], it[2]]), `${it[1]} are the better size of unit for ${it[0]}.`);
};
const gMeasureDiff = () => {
  const o = pick([['rope', 'ribbon'], ['pencil', 'crayon'], ['scarf', 'belt'], ['stick', 'twig']]), u = pick(['cm', 'in']), a = ri(6, 18), b = ri(2, a - 2);
  const nm = pick(NAMES); return Q(`${nm}'s ${o[0]} is ${a} ${u} long. The ${o[1]} is ${b} ${u} long. How much longer is ${nm}'s ${o[0]}? {_} ${u}`, bars2(Math.min(a, 13), Math.min(b, 13)), a - b, null, `${a} ${MINUS} ${b} = ${a - b}.`);
};
const fmt = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
const gClock = mode => () => {
  const h = ri(1, 12), m = mode === 'hour' ? 0 : mode === 'half' ? pick([0, 30]) : 5 * ri(0, 11), ans = fmt(h, m);
  const pool = new Set([fmt(h, (m + 30) % 60), fmt(h % 12 + 1, m), fmt(h === 1 ? 12 : h - 1, m), fmt(h, m === 0 ? 30 : 0), fmt(m / 5 || 12, (h * 5) % 60), fmt(h, (m + 5) % 60)]);
  pool.delete(ans);
  const ch = shuf([ans, ...shuf([...pool]).slice(0, 3)]);
  const tags = [[fmt(m / 5 || 12, (h * 5) % 60), 'hands-swapped', 'The short hand shows the hour. The long hand shows the minutes.']];
  if (m >= 30) tags.push([fmt(h % 12 + 1, m), 'hour-hand-next', `The short hand has gone past ${h} but has not reached ${h % 12 + 1} yet, so the hour is still ${h}.`]);
  return mis(Q('What time does the clock show?', clock(h, m), ans, ch, m === 0 ? `The short hand points to ${h} and the long hand points to 12: ${h} o'clock.` : `The short hand is near ${h}. The long hand points to ${m / 5}, so it is ${m} minutes past.`), tags, true);
};
const gAmPm = () => {
  const ev = [['eats breakfast', '8:00', 'a.m.'], ['goes to school', '8:30', 'a.m.'], ['eats dinner', '6:00', 'p.m.'], ['goes to bed', '8:00', 'p.m.'], ['plays outside after school', '4:00', 'p.m.'], ['wakes up', '7:00', 'a.m.'], ['brushes teeth before bed', '8:30', 'p.m.']], e = pick(ev), n = pick(NAMES);
  return Q(`${n} ${e[0]} at ${e[1]}. Is that a.m. or p.m.?`, '', e[2], ['a.m.', 'p.m.'], `a.m. is from midnight to noon. p.m. is from noon to midnight.`);
};
const gCoins = () => {
  let q, d, n, p, tot;
  do { q = ri(0, 2); d = ri(0, 3); n = ri(0, 2); p = ri(0, 4); } while (q + d + n + p < 2);
  const list = [...Array(q).fill('Q'), ...Array(d).fill('D'), ...Array(n).fill('N'), ...Array(p).fill('P')];
  let run = 0; const steps = list.map(k => (run += parseInt(COIN[k].l, 10)));
  return mis(Q('How many cents in all? {_}¢', coins(list), run, null, `Count on: ${steps.map(x => x + '¢').join(', ')}.`), [[list.length, 'coins-counted', `There are ${list.length} coins, but each coin is worth a different amount. Add their values, biggest coins first.`]]);
};
const gRuler = () => { const len = ri(2, 9), u = pick(['in', 'cm']); return Q(`How long is the crayon? {_} ${u === 'in' ? 'inches' : 'centimeters'}`, ruler(len, u), len, null, `The crayon starts at 0 and ends at ${len}.`); };
const gUnits = () => { const n = ri(2, 9), em = pick(['📎', '🧱', '🍪']); return Q(`How many ${em} long is the pencil? {_}`, unitBar(n, em), n, null, `Count the ${em} under the pencil: ${n}.`); };
const gTally = () => { const n = ri(2, 20); return Q('How many tally marks? {_}', tally(n), n, null, `Count by fives: each group is 5. Then count the extras.`); };
const gGraph = kind => () => {
  const sets = [[['🍎', 'Apples'], ['🍌', 'Bananas'], ['🍇', 'Grapes'], ['🍊', 'Oranges']], [['🐶', 'Dogs'], ['🐱', 'Cats'], ['🐰', 'Rabbits'], ['🐟', 'Fish']], [['⚽', 'Soccer'], ['🏒', 'Hockey'], ['⚾', 'Baseball'], ['🎾', 'Tennis']]];
  const base = pick(sets), k = kind === 'pic' ? 3 : 4, vals = shuf([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, k);
  const cats = base.slice(0, k).map((b, i) => ({ em: b[0], label: kind === 'pic' ? b[1] : b[1], n: vals[i] }));
  const v = kind === 'pic' ? pictureGraph(cats) : barGraph(cats), t = ri(0, 2);
  if (t === 0) { const c = pick(cats); return Q(`How many ${c.label.toLowerCase()}?`, v, c.n, nChoices(c.n, { min: 0, max: 10, spread: 2 }), `Read the ${kind === 'pic' ? 'pictures' : 'bar'} for ${c.label}: ${c.n}.`); }
  if (t === 1) { const mx = Math.max(...vals), c = cats.find(x => x.n === mx); return Q('Which has the <b>most</b>?', v, c.label, cats.map(x => x.label), `${c.label} has the most (${c.n}).`); }
  const [c1, c2] = shuf(cats).slice(0, 2), hi = c1.n > c2.n ? c1 : c2, lo = hi === c1 ? c2 : c1;
  return Q(`How many more ${hi.label.toLowerCase()} than ${lo.label.toLowerCase()}? {_}`, v, hi.n - lo.n, null, `${hi.n} ${MINUS} ${lo.n} = ${hi.n - lo.n}.`);
};
const FR = { 2: ['one half'], 3: ['one third', 'two thirds'], 4: ['one fourth', 'three fourths'] };
const gFracName = set => () => {
  const p = pick(set);
  if (rnd() < .3) return Q('How many equal parts does the shape have? {_}', fraction(p, 0, pick(['circle', 'rect'])), p, null, `Count the equal parts: ${p}.`);
  const s = p === 2 ? 1 : pick([1, p - 1]), name = s === 1 ? FR[p][0] : FR[p][1];
  const pool = []; set.forEach(x => FR[x].forEach(n => pool.push(n))); pool.push('one whole');
  const other = p > 2 ? (s === 1 ? FR[p][1] : FR[p][0]) : null;
  return mis(Q('What part of the shape is shaded?', fraction(p, s, pick(['circle', 'rect'])), name, wChoices(name, pool), `${p} equal parts. ${s} ${s === 1 ? 'is' : 'are'} shaded: ${name}.`),
    other ? [[other, 'unshaded-parts', `That names the white parts. Count the shaded parts: ${s} of ${p}.`]] : [], true);
};
const gEvenOdd = max => () => {
  const n = ri(2, max), em = pick(EM), ans = n % 2 ? 'odd' : 'even';
  return Q(`Is ${n} even or odd?`, n <= 20 ? objs(em, n, 2) : '', ans, ['even', 'odd'], `Make pairs. ${ans === 'even' ? 'Nothing is left over, so it is even.' : 'One is left over, so it is odd.'}`);
};
const gArray = () => {
  /* Hard (MPA-44): bigger arrays, and half the time the total is given and one equal addend is missing (2.OA.C.4) */
  const r = _lv === 3 ? riU(3, 5) : ri(2, 5), c = _lv === 3 ? riU(3, 5) : ri(2, 5);
  if (_lv === 3 && rnd() < .5) return Q(`${r * c} = ${Array(r - 1).fill(c).join(' + ')} + {_}`, array(r, c), c, null, `${r} rows of ${c} make ${r * c}: ${Array(r).fill(c).join(' + ')} = ${r * c}.`);
  return Q(`${Array(r).fill(c).join(' + ')} = {_}`, array(r, c), r * c, null, `${r} rows of ${c}: ${Array(r).fill(c).join(' + ')} = ${r * c}.`);
};
const gPV3 = () => {
  const h = ri(1, 9), t = ri(0, 9), o = ri(0, 9), n = h * 100 + t * 10 + o, k = ri(0, 3);
  if (k === 0) { const hh = ri(1, 5); const m = hh * 100 + t * 10 + o; return Q('What number do the blocks show?', baseTen(hh, t, o), m, nChoices(m, { min: 100, max: 999, spread: 3, unit: pick([1, 10, 100]) }), `${hh} hundreds, ${t} tens, ${o} ones = ${m}.`); }
  if (k === 1) return Q(`${h * 100} + ${t * 10} + ${o} = {_}`, '', n, null, `Put the hundreds, tens and ones together: ${n}.`);
  if (k === 2) { const place = pick(['hundreds', 'tens', 'ones']), d = place === 'hundreds' ? h : place === 'tens' ? t : o; return Q(`What digit is in the ${place} place of ${n}?`, '', d, nChoices(d, { min: 0, max: 9, spread: 3 }), `In ${n}: ${h} hundreds, ${t} tens, ${o} ones.`); }
  return Q(`${h} hundreds ${t} tens ${o} ones = {_}`, '', n, null, `${h * 100} + ${t * 10} + ${o} = ${n}.`);
};
const gAdd2d = regroup => () => {
  /* Hard (MPA-44, 2.NBT.B.5–6): regrouping with a sum near 100, or four addends */
  if (_lv === 3) {
    if (!regroup) { let v, g = 0; do { v = [0, 1, 2, 3].map(() => riU(11, 30)); g++; } while (g < 200 && v.reduce((x, y) => x + y, 0) > 99); const t = v.reduce((x, y) => x + y, 0); return Q(`${v.join(' + ')} = {_}`, '', t, null, `Add two at a time: ${v[0]} + ${v[1]} = ${v[0] + v[1]}, ${v[2]} + ${v[3]} = ${v[2] + v[3]}, then ${v[0] + v[1]} + ${v[2] + v[3]} = ${t}.`); }
    let a, b, g = 0; do { a = riU(56, 79); b = riU(11, 43); g++; } while (g < 500 && (a + b < 86 || a + b > 99 || (a % 10) + (b % 10) < 10));
    return mis(Q(`${a} + ${b} = {_}`, '', a + b, null, `Add tens: ${Math.floor(a / 10) * 10} + ${Math.floor(b / 10) * 10} = ${(Math.floor(a / 10) + Math.floor(b / 10)) * 10}. Add ones: ${a % 10} + ${b % 10} = ${a % 10 + b % 10}. Total ${a + b}.`), misAdd(a, b));
  }
  let a, b, g = 0;
  do { a = ri(11, 88); b = ri(11, 88); g++; } while (g < 500 && (a + b > 99 || ((a % 10) + (b % 10) >= 10) !== regroup));
  return mis(Q(`${a} + ${b} = {_}`, '', a + b, null, `Add tens: ${Math.floor(a / 10) * 10} + ${Math.floor(b / 10) * 10} = ${(Math.floor(a / 10) + Math.floor(b / 10)) * 10}. Add ones: ${a % 10} + ${b % 10} = ${a % 10 + b % 10}. Total ${a + b}.`), misAdd(a, b));
};
const gSub2d = regroup => () => {
  /* Hard (MPA-44, 2.NBT.B.5): subtract across a zero (60 − 27) or from a number near 100 with regrouping */
  if (_lv === 3 && !regroup) { let a, b, g = 0; do { a = riU(60, 99); b = riU(21, a - 11); g++; } while (g < 500 && ((a % 10) < (b % 10) || b % 10 === 0)); return mis(Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `Subtract tens and ones: ${a} ${MINUS} ${b} = ${a - b}.`), misSub(a, b)); }
  if (_lv === 3 && regroup) {
    let a, b, g = 0;
    if (rnd() < .5) { a = 10 * riU(3, 9); do { b = riU(11, a - 1); g++; } while (g < 200 && b % 10 === 0); }
    else do { a = riU(81, 99); b = riU(12, 79); g++; } while (g < 500 && (a % 10) >= (b % 10));
    return mis(Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `Not enough ones, so trade 1 ten for 10 ones. ${a} ${MINUS} ${b} = ${a - b}.`), misSub(a, b));
  }
  let a, b, g = 0;
  do { a = ri(21, 99); b = ri(11, a - 1); g++; } while (g < 500 && ((a % 10) < (b % 10)) !== regroup);
  return mis(Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, regroup ? `Not enough ones, so trade 1 ten for 10 ones. ${a} ${MINUS} ${b} = ${a - b}.` : `Subtract tens and ones: ${a} ${MINUS} ${b} = ${a - b}.`), misSub(a, b));
};
/* Hard (MPA-47, 2.NBT.B.7): regroup in both the ones and the tens (367 + 285, 532 − 276) most of the time */
const both3 = sub => { let a, b, g = 0; do { a = riU(sub ? 300 : 150, sub ? 999 : 699); b = riU(111, sub ? a - 100 : 999 - a); g++; } while (g < 500 && (sub ? !(a % 10 < b % 10 && Math.floor(a / 10) % 10 <= Math.floor(b / 10) % 10) : !(a % 10 + b % 10 >= 10 && Math.floor(a / 10) % 10 + Math.floor(b / 10) % 10 >= 9))); return [a, b]; };
const gAdd3 = () => {
  if (_lv === 3 && rnd() < .6) { const [a, b] = both3(false); return mis(Q(`${a} + ${b} = {_}`, '', a + b, null, `Ones: ${a % 10} + ${b % 10} = ${a % 10 + b % 10}, regroup 1 ten. Tens: regroup again into hundreds. ${a} + ${b} = ${a + b}.`), misAdd(a, b)); }
  const m = ri(0, 2); let a, b;
  if (m === 0) { a = ri(1, 8) * 100; b = ri(1, 9 - a / 100) * 100; }
  else if (m === 1) { a = ri(1, 80) * 10; b = ri(1, Math.min(90, Math.floor((999 - a) / 10))) * 10; }
  else { a = ri(101, 899); b = ri(11, Math.min(99, 999 - a)); }
  return mis(Q(`${a} + ${b} = {_}`, '', a + b, null, `Add by place value: ${a} + ${b} = ${a + b}.`), misAdd(a, b));
};
const gSub3 = () => {
  if (_lv === 3 && rnd() < .6) { const [a, b] = both3(true); return mis(Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `Not enough ones: trade 1 ten for 10 ones. Then not enough tens: trade 1 hundred for 10 tens. ${a} ${MINUS} ${b} = ${a - b}.`), misSub(a, b)); }
  const m = ri(0, 2); let a, b;
  if (m === 0) { a = ri(2, 9) * 100; b = ri(1, a / 100 - 1) * 100; }
  else if (m === 1) { a = ri(20, 99) * 10; b = ri(1, a / 10 - 1) * 10; }
  else { a = ri(150, 999); b = ri(11, 99); }
  return mis(Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `Subtract by place value: ${a} ${MINUS} ${b} = ${a - b}.`), misSub(a, b));
};
const gShapes2 = () => {
  const s = pick(['triangle', 'quadrilateral', 'pentagon', 'hexagon']), draw = s === 'quadrilateral' ? pick(['square', 'rectangle', 'rhombus', 'trapezoid']) : s;
  const n = { triangle: 3, quadrilateral: 4, pentagon: 5, hexagon: 6 }[s];
  if (rnd() < .5) return Q('How many vertices (corners) does this shape have? {_}', shape(draw), n, null, `A shape with ${n} sides has ${n} vertices.`);
  return Q('What is the name of this shape?', shape(draw), s, ['triangle', 'quadrilateral', 'pentagon', 'hexagon'], `A shape with ${n} sides is a ${s}.`);
};
/* 1.OA.C.5: relate counting on / counting back to adding and subtracting.
   Easy: within 10, jumps of 1–3 shown. Medium: within 20, jumps of 1–4. Hard: count on to subtract (13 − 9: count on from 9),
   or jumps of 4–6 that cross ten. */
const gCountOn = sub => () => {
  const M = L(10, 20, 20);
  if (_lv === 3 && rnd() < .5) {
    const b = riU(5, 9), c = riU(11, Math.min(18, b + 6)), a = c - b, jumps = Array.from({ length: a }, (_, i) => ({ from: b + i, to: b + i + 1 }));
    return mis(Q(`${c} ${MINUS} ${b} = {_}. Count on from ${b} to ${c}. How many jumps?`, numLine(0, 20, 1, 5, { marks: [b, c] }), a, null, `Start at ${b} and count on to ${c}: ${jumps.map(j => j.to).join(', ')}. That is ${a} jumps, so ${c} ${MINUS} ${b} = ${a}.`), [[c, 'added-both', `Count the jumps from ${b} to ${c}, not the number you land on.`]]);
  }
  const b = L(riU(1, 3), riU(1, 4), riU(4, 6));
  let a;
  if (_lv === 3) a = sub ? riU(11, 16) : riU(5, 9); else a = sub ? riU(b + 1, M) : riU(0, M - b);
  if (sub && _lv === 3 && a % 10 >= b) a = 10 + riU(0, b - 1);   /* cross back over ten: 13 − 5 */
  if (!sub && _lv === 3 && a + b <= 10) a = 11 - b + riU(0, Math.min(3, 9 - (11 - b)));
  const end = sub ? a - b : a + b, jumps = Array.from({ length: b }, (_, i) => sub ? { from: a - i, to: a - i - 1 } : { from: a + i, to: a + i + 1 });
  const t = sub ? `Start at ${a}. Count back ${b}. ${a} ${MINUS} ${b} = {_}` : `Start at ${a}. Count on ${b}. ${a} + ${b} = {_}`;
  return mis(Q(t, numLine(0, M, 1, 5, { jumps, marks: [a] }), end, null, `${sub ? 'Count back' : 'Count on'} ${b} from ${a}: ${jumps.map(j => j.to).join(', ')}. You land on ${end}.`),
    [[sub ? a + b : a - b, 'op-swap', sub ? `Counting back means the number gets smaller.` : `Counting on means the number gets bigger.`], [sub ? end + 1 : end - 1, 'count-start', `Don't count the number you start on. The first jump lands on ${sub ? a - 1 : a + 1}.`]]);
};
/* 1.OA.D.7: is the equation true? Easy: a + b = c. Medium: also c = a + b (answer on the left) and n = n.
   Hard: operations on both sides (4 + 5 = 3 + 6), subtraction, and turn-around facts. */
const gTrueFalse = (max, hmax) => () => {
  const [a, b] = pair(1, max, hmax), s = a + b, near = () => s + pick([-2, -1, 1, 2]) || s + 1, k = L(0, ri(0, 2), riU(0, 3)), tr = rnd() < .5;
  let eq, ok, why;
  if (k === 0) { const c = tr ? s : near(); eq = `${a} + ${b} = ${c}`; ok = c === s; why = `${a} + ${b} = ${s}, so it is ${ok ? 'true' : 'false'}.`; }
  else if (k === 1) { const c = tr ? s : near(); eq = `${c} = ${a} + ${b}`; ok = c === s; why = `The = sign can come first. ${a} + ${b} is ${s}, so ${c} = ${a} + ${b} is ${ok ? 'true' : 'false'}.`; }
  else if (k === 2) { const c = riU(1, s - 1), d = tr ? s - c : s - c + pick([-1, 1]) || s - c + 1; eq = `${a} + ${b} = ${c} + ${d}`; ok = c + d === s; why = `Both sides must be worth the same. ${a} + ${b} = ${s} and ${c} + ${d} = ${c + d}, so it is ${ok ? 'true' : 'false'}.`; }
  else { const c = tr ? a : a + pick([-1, 1]) || a + 1; eq = `${s} ${MINUS} ${b} = ${c}`; ok = c === a; why = `${s} ${MINUS} ${b} = ${a}, so it is ${ok ? 'true' : 'false'}.`; }
  const q = Q(`Is this true or false?<div class="big2">${eq}</div>`, '', ok ? 'true' : 'false', ['true', 'false'], why);
  /* a false "answer first" equation such as 8 = 5 + 3 → children who read = as "the answer comes next" call it false */
  if (k === 1 && ok) return mis(q, [['false', 'equals-answer', 'The = sign means “is the same as”. The total can be on either side.']]);
  return q;
};
/* 1.OA.D.7–8 equal sign as balance: a + b = c + ?. Easy: totals to 10, the blank is a plain partner. Medium: totals to 18.
   Hard: totals 11–20 and the blank can be on either side (? + 6 = 7 + 8). */
const gEqSides = () => {
  const Tt = L(riU(4, 10), riU(6, 18), riU(11, 20)), a = riU(1, Tt - 1), c = riU(1, Tt - 1), left = _lv === 3 && rnd() < .5;
  const why = `The = sign means both sides are worth the same. ${a} + ${Tt - a} = ${Tt}, so the other side must also make ${Tt}.`;
  const t = left ? `{_} + ${c} = ${a} + ${Tt - a}` : `${a} + ${Tt - a} = ${c} + {_}`;
  return mis(Q(t, '', Tt - c, null, `${a} + ${Tt - a} = ${Tt}. ${c} + ${Tt - c} = ${Tt}.`), [[Tt, 'equals-answer', why], [Tt + c, 'equals-answer', why]]);
};
/* 1.OA.A.2 three addends in a story. Easy: total to 10. Medium/Hard: total to 20; Hard puts a make-ten pair first and last. */
const gWord3 = () => {
  const n1 = pick(NAMES), th = pick(THINGS)[0], M = L(10, 20, 20);
  let a, b, c;
  if (_lv === 3) { a = riU(2, 8); c = 10 - a; b = riU(2, Math.min(9, M - 10)); }
  else { a = riU(2, Math.floor(M / 3) + 1); b = riU(2, Math.floor(M / 3) + 1); c = riU(2, Math.max(2, Math.min(9, M - a - b))); }
  const places = shuf(['in a box', 'in a bag', 'on the table', 'on a shelf']);
  return Q(`${n1} has ${a} ${th} ${places[0]}, ${b} ${th} ${places[1]} and ${c} ${th} ${places[2]}. How many ${th} does ${n1} have in all? {_}`, '', a + b + c, null,
    a + c === 10 ? `Look for a ten: ${a} + ${c} = 10. Then 10 + ${b} = ${a + b + c}.` : `Add two numbers first: ${a} + ${b} = ${a + b}. Then ${a + b} + ${c} = ${a + b + c}.`);
};
/* 2.MD.B.6: whole numbers as points on a number line, and sums/differences as jumps (open number line).
   Easy: 0–100 by tens, points on tens. Medium: points on fives, jumps of one ten and some ones.
   Hard: ticks every 2 between labels (read 46), or two-digit ± two-digit as jumps of tens then ones. */
const gNumLine2 = () => {
  if (rnd() < .5) {
    const lo = L(0, 10 * riU(0, 5), 10 * riU(1, 6)), hi = lo + L(100, 50, 20), step = L(10, 5, 2), lab = L(20, 10, 10), p = lo + step * riU(1, (hi - lo) / step - 1);
    return Q('What number is at the red point? {_}', numLine(lo, hi, step, lab, { point: p }), p, null, `The ticks count by ${step}s. Count on from ${lo}: the point is at ${p}.`);
  }
  const sub = rnd() < .5, tens = L(riU(1, 3), riU(1, 3), riU(2, 4)) * 10, ones = L(0, riU(1, 9), riU(2, 9)), b = tens + ones;
  const a = sub ? riU(b + 10, 99) : riU(10, 99 - b), mid = sub ? a - tens : a + tens, end = sub ? a - b : a + b;
  const lo = Math.max(0, Math.floor(Math.min(a, end) / 10) * 10 - 10), hi = Math.min(lo + 100, Math.ceil(Math.max(a, end) / 10) * 10 + 10);
  const jumps = [{ from: a, to: mid, label: `${sub ? MINUS : '+'}${tens}` }]; if (ones) jumps.push({ from: mid, to: end, label: `${sub ? MINUS : '+'}${ones}` });
  return mis(Q(`The jumps show ${a} ${sub ? MINUS : '+'} ${b}. Where do they land? {_}`, numLine(lo, hi, 10, 10, { jumps, marks: [a] }), end, null, `${sub ? 'Jump back' : 'Jump'} ${tens} to ${mid}${ones ? `, then ${ones} more to ${end}` : ''}.`), sub ? misSub(a, b) : misAdd(a, b));
};
/* 2.MD.B.5 measurement word problems within 100 (same units). Hard adds "how much longer" and two-step. */
const gMeasureWord = () => {
  const o = pick([['ribbon', 'cm'], ['rope', 'feet'], ['string', 'inches'], ['path', 'meters'], ['scarf', 'inches']]), n = pick(NAMES), M = L(30, 70, 99), k = L(ri(0, 1), ri(0, 2), riU(1, 3));
  if (k === 0) { const [a, b] = pair(4, M); return mis(Q(`${n} has a ${o[0]} ${a} ${o[1]} long and another ${b} ${o[1]} long. How long are they put end to end? {_} ${o[1]}`, '', a + b, null, `${a} + ${b} = ${a + b} ${o[1]}.`), misAdd(a, b)); }
  if (k === 1) { const [a, b] = diff(4, M); return mis(Q(`A ${o[0]} is ${a} ${o[1]} long. ${n} cuts off ${b} ${o[1]}. How long is it now? {_} ${o[1]}`, '', a - b, null, `${a} ${MINUS} ${b} = ${a - b} ${o[1]}.`), misSub(a, b)); }
  if (k === 2) { const [a, b] = diff(4, M); return mis(Q(`${n}'s ${o[0]} is ${a} ${o[1]} long. A friend's ${o[0]} is ${b} ${o[1]} long. How much longer is ${n}'s ${o[0]}? {_} ${o[1]}`, '', a - b, null, `Compare by subtracting: ${a} ${MINUS} ${b} = ${a - b} ${o[1]}.`), [[a + b, 'op-swap', '“How much longer” asks for the difference, so subtract.']].concat(misSub(a, b))); }
  const a = riU(40, 90), b = riU(10, 30), c = riU(5, Math.min(30, a - b - 1));
  return Q(`A ${o[0]} is ${a} ${o[1]} long. ${n} cuts off ${b} ${o[1]}, then another ${c} ${o[1]}. How long is it now? {_} ${o[1]}`, '', a - b - c, null, `${a} ${MINUS} ${b} = ${a - b}. ${a - b} ${MINUS} ${c} = ${a - b - c} ${o[1]}.`);
};
/* 2.MD.D.9: measure several objects, show the lengths on a line plot, answer questions.
   Easy: read one column. Medium: how many in all, or most common length. Hard: how many longer/shorter than, or the
   difference between the longest and shortest. */
const gLinePlotM = () => {
  const it = pick([['pencils', 'inches'], ['crayons', 'centimeters'], ['leaves', 'inches'], ['shoes', 'inches'], ['sticks', 'inches']]), lo = riU(2, 6), w = L(4, 5, riU(5, 7));
  let counts; do { counts = Array.from({ length: w }, () => riU(0, 4)); } while (counts.reduce((x, y) => x + y, 0) < 5 || counts[0] === 0 || new Set(counts).size < 3);
  const last = counts.length - 1 - [...counts].reverse().findIndex(c => c > 0);
  const v = linePlotW(lo, counts, it[1]), n = pick(NAMES), intro = `${n} measured some ${it[0]} and made this line plot.`, k = L(0, ri(0, 2), riU(1, 3));
  if (k === 0) { const i = riU(0, w - 1); return Q(`${intro} How many ${it[0]} are ${lo + i} ${it[1]} long? {_}`, v, counts[i], null, `Count the ✕ marks above ${lo + i}: ${counts[i]}.`); }
  if (k === 1) { const t = counts.reduce((x, y) => x + y, 0); return Q(`${intro} How many ${it[0]} did ${n} measure? {_}`, v, t, null, `Each ✕ is one ${it[0].replace(/s$/, '')}: ${counts.join(' + ')} = ${t}.`); }
  if (k === 2) { const i = riU(1, w - 2), longer = rnd() < .5, c = longer ? counts.slice(i + 1).reduce((x, y) => x + y, 0) : counts.slice(0, i).reduce((x, y) => x + y, 0); return Q(`${intro} How many ${it[0]} are ${longer ? 'longer' : 'shorter'} than ${lo + i} ${it[1]}? {_}`, v, c, null, `Count the ✕ marks ${longer ? 'to the right' : 'to the left'} of ${lo + i}: ${c}.`); }
  return Q(`${intro} How much longer is the longest one than the shortest one? {_} ${it[1]}`, v, last, null, `The longest is ${lo + last} ${it[1]} and the shortest is ${lo} ${it[1]}: ${lo + last} ${MINUS} ${lo} = ${last}.`);
};
/* ---------- MPA-47: two-digit addition and subtraction, Grades 1–2 ---------- */
/* 1.NBT.C.4: 2-digit + 1-digit shown with blocks. Easy: no new ten (23 + 4). Medium: half make a new ten.
   Hard: always make a new ten, with the ones close to a ten (47 + 6, 58 + 7). */
const gAddOnes2d = () => {
  const newTen = L(false, rnd() < .5, true); let a, b, g = 0;
  do { a = L(riU(11, 49), riU(11, 79), riU(15, 89)); b = L(riU(1, 6), riU(1, 9), riU(4, 9)); g++; } while (g < 300 && (a + b > 99 || ((a % 10 + b % 10 >= 10) !== newTen) || (_lv === 3 && a % 10 < 5)));
  const t = Math.floor(a / 10), o = a % 10;
  return mis(Q(`${a} + ${b} = {_}`, `<div class="eqv">${baseTen(0, t, o)}<span class="op">+</span>${baseTen(0, 0, b)}</div>`, a + b, null,
    newTen ? `${o} ones + ${b} ones = ${o + b} ones. Make a new ten: ${t} tens + 1 ten = ${t + 1} tens, and ${o + b - 10} ones left. ${a + b}.` : `Add the ones: ${o} + ${b} = ${o + b}. The tens stay ${t}. ${a + b}.`), misAdd(a, b));
};
/* 2-digit − 1-digit shown with blocks (the last ones are crossed out). Easy: enough ones (37 − 4). Medium: half need a
   ten broken into ones. Hard: always break a ten (52 − 7). */
const gSubOnes2d = () => {
  const regroup = L(false, rnd() < .5, true); let a, b, g = 0;
  do { a = L(riU(15, 49), riU(21, 89), riU(21, 95)); b = L(riU(1, 5), riU(1, 9), riU(4, 9)); g++; } while (g < 300 && ((a % 10 < b) !== regroup || a - b < 10));
  const t = Math.floor(a / 10), o = a % 10;
  return mis(Q(`${a} ${MINUS} ${b} = {_}`, baseTen(0, t, o), a - b, null,
    regroup ? `Only ${o} ones, so break 1 ten into 10 ones: ${t - 1} tens and ${o + 10} ones. Take away ${b}: ${o + 10 - b} ones left. ${a - b}.` : `Take ${b} from the ${o} ones: ${o - b} left. The tens stay ${t}. ${a - b}.`), misSub(a, b));
};
/* 1.NBT.C.4 model question: which blocks show the sum? Choices are pictures A/B/C; the distractors show typical mistakes
   (the tens added as ones, or the ones not regrouped / tens not changed). Easy: tens + tens. Medium: 2-digit + tens.
   Hard: 2-digit + tens or 2-digit + 1-digit across a ten. Subtraction mirrors it (76 − 30). */
const gTensModel = sub => () => {
  const k = L(0, 1, rnd() < .5 ? 1 : 2); let a, b;
  if (k === 0) { a = 10 * riU(2, 6); b = 10 * riU(1, sub ? a / 10 - 1 : 9 - a / 10); }
  else if (k === 1) { a = riU(sub ? 31 : 11, sub ? 99 : 69); b = 10 * riU(1, sub ? Math.floor(a / 10) - 1 : Math.floor((99 - a) / 10)); }
  else { if (sub) { a = riU(21, 98); if (a % 10 > 7) a -= 2; b = riU(a % 10 + 1, 9); } else { a = riU(13, 88); if (a % 10 === 0) a += 3; b = riU(10 - a % 10, 9); if (a + b > 99) a -= 10; } }
  const r = sub ? a - b : a + b, bt = n => baseTen(0, Math.floor(n / 10), n % 10);
  const wrong = new Set([sub ? (k === 2 ? r + 10 : a - b / 10) : (k === 2 ? r - 10 : a + b / 10), r + (rnd() < .5 ? 10 : -10), r + (rnd() < .5 ? 1 : -1)].filter(v => v > 0 && v < 100 && v !== r));
  const opts = shuf([r, ...shuf([...wrong]).slice(0, 2)]), L3 = ['A', 'B', 'C'].slice(0, opts.length), ans = L3[opts.indexOf(r)];
  const q = Q(`Which blocks show ${a} ${sub ? MINUS : '+'} ${b}?`, `<div class="two">${opts.map((n, i) => `<div class="grp"><b>${L3[i]}</b>${bt(n)}</div>`).join('')}</div>`, ans, L3,
    `${a} ${sub ? MINUS : '+'} ${b} = ${r}: ${Math.floor(r / 10)} tens and ${r % 10} ones. That is picture ${ans}.`);
  const tw = sub ? a - b / 10 : a + b / 10, ti = opts.indexOf(tw);
  if (k <= 1 && ti >= 0) mis(q, [[L3[ti], 'tens-as-ones', `${b} is ${b / 10} tens. Only the tens change; the ones stay ${a % 10}.`]]);
  if (k === 2) { const ni = opts.indexOf(sub ? r + 10 : r - 10); if (ni >= 0) mis(q, [[L3[ni], sub ? 'regroup-no-reduce' : 'no-carry', sub ? 'After you trade a ten for 10 ones, there is one ten less.' : `The ones make ${a % 10 + b}. That is a new ten, so the tens go up by 1.`]]); }
  return q;
};
/* 2.NBT.B.6: add up to four two-digit numbers. Easy: three numbers, one pair makes a ten in the ones. Medium: three numbers.
   Hard: four numbers with a sum up to 200. */
const gAddMany = () => {
  const n = L(3, 3, 4), hi = L(30, 45, 60); let v, s, g = 0;
  do { v = Array.from({ length: n }, () => riU(11, hi)); if (_lv === 1) v[2] = 10 * riU(1, 2) + (10 - v[0] % 10) % 10; s = v.reduce((x, y) => x + y, 0); g++; } while (g < 300 && (s > L(99, 120, 200) || v.some(x => x < 10)));
  const tip = n === 4 ? `Add two at a time: ${v[0]} + ${v[1]} = ${v[0] + v[1]}, ${v[2]} + ${v[3]} = ${v[2] + v[3]}, then ${v[0] + v[1]} + ${v[2] + v[3]} = ${s}.` : `Add the tens: ${v.map(x => Math.floor(x / 10) * 10).join(' + ')} = ${v.reduce((x, y) => x + Math.floor(y / 10) * 10, 0)}. Add the ones: ${v.map(x => x % 10).join(' + ')} = ${v.reduce((x, y) => x + y % 10, 0)}. Total ${s}.`;
  const ones = v.reduce((x, y) => x + y % 10, 0), tens = v.reduce((x, y) => x + Math.floor(y / 10), 0);
  return mis(Q(`${v.join(' + ')} = {_}`, '', s, null, tip), [[tens * 10 + ones % 10, 'no-carry', `The ones add up to ${ones}. Regroup ${Math.floor(ones / 10)} ten${ones >= 20 ? 's' : ''} into the tens place.`]]);
};
/* 2.NBT.B.5 missing addend / count up to subtract: 45 + _ = 72. Easy: no regrouping. Medium: either. Hard: always across a ten,
   total near 100 (or within 1,000 at g2_11 via max). */
const gMissAdd2d = (max) => () => {
  max = max || 99; const regroup = L(false, rnd() < .5, true); let a, b, g = 0;
  do { a = riU(11, Math.round(max * .7)); b = riU(11, max - a); g++; } while (g < 400 && ((a % 10 + b % 10 >= 10) !== regroup || (_lv === 3 && a + b < max * .6)));
  const c = a + b, first = rnd() < .5;
  return mis(Q(first ? `${a} + {_} = ${c}` : `{_} + ${a} = ${c}`, '', b, null, `Count up from ${a} to ${c}${max <= 99 ? `: ${a} → ${Math.ceil(a / 10) * 10 === a ? a + 10 : Math.ceil(a / 10) * 10} → … → ${c}` : ''}. Or subtract: ${c} ${MINUS} ${a} = ${b}.`),
    [[c + a, 'added-both', `${c} is the total. Find the missing part: ${c} ${MINUS} ${a}.`]].concat(misSub(c, a)));
};
/* subtract across zero: 70 − 26 (2-digit) or 300 − 145 / 405 − 168 (3-digit). Easy: 2-digit from a ten. Medium: from tens or
   hundreds. Hard: 3-digit with a zero in the tens (or both zeros), so you regroup twice. */
const gSubZero = d => () => {
  let a, b;
  if (d === 2) { a = 10 * L(riU(3, 6), riU(3, 9), riU(5, 9)); do { b = riU(11, a - 2); } while (b % 10 === 0); }
  else if (_lv === 3) { a = rnd() < .5 ? 100 * riU(3, 9) : 100 * riU(3, 9) + riU(1, 5); do { b = riU(101, a - 11); } while (b % 10 <= a % 10 || Math.floor(b / 10) % 10 === 0); }
  else { a = L(100 * riU(2, 5), rnd() < .5 ? 100 * riU(2, 9) : 10 * riU(11, 99), 0); do { b = riU(11, Math.min(a - 2, L(99, 499, 0))); } while (b % 10 === 0); }
  return mis(Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `There are no ones to take from, so regroup${a % 100 === 0 && a >= 100 ? ': 1 hundred → 10 tens, then 1 ten → 10 ones' : ''}. ${a} ${MINUS} ${b} = ${a - b}. Check: ${a - b} + ${b} = ${a}.`), misSub(a, b));
};
/* check subtraction with addition (2.NBT.B.9), and estimate to see if an answer is reasonable */
const gCheckSub = max => () => {
  max = max || 99; let a, b, g = 0;
  do { a = riU(Math.round(max * .3), max); b = riU(11, a - 5); g++; } while (g < 300 && (_lv === 3 ? a % 10 >= b % 10 : _lv === 1 && a % 10 < b % 10));
  const r = a - b, k = L(0, ri(0, 1), riU(1, 2));
  if (k === 0) return mis(Q(`${a} ${MINUS} ${b} = ${r}. Check with addition: ${r} + ${b} = {_}`, '', a, null, `If ${a} ${MINUS} ${b} = ${r}, then ${r} + ${b} must be ${a}.`), misAdd(r, b));
  if (k === 1) { const wr = placeWise(a, b, true), shown = rnd() < .5 ? r : wr, ok = shown === r; return Q(`${pick(NAMES)} says ${a} ${MINUS} ${b} = ${shown}. Add to check: is it right?`, '', ok ? 'yes' : 'no', ['yes', 'no'], `${shown} + ${b} = ${shown + b}${ok ? `, which is ${a}. It checks!` : `, not ${a}. The answer is ${r}.`}`); }
  const ro = x => Math.round(x / 10) * 10, est = ro(a) - ro(b), shown = rnd() < .5 || r < 45 ? r : r + pick([-40, -30, 30, 40]), ok = Math.abs(shown - est) <= 10 && shown === r;
  return Q(`${a} ${MINUS} ${b}: is ${shown} a reasonable answer? Estimate: ${ro(a)} ${MINUS} ${ro(b)} = ${est}.`, '', ok ? 'yes' : 'no', ['yes', 'no'], `${shown} is ${Math.abs(shown - est) <= 10 ? 'close to' : 'far from'} ${est}. The exact answer is ${r}.`);
};

export { gCount, gFrame, gMoreFewer, gGreater, gNeighbor, gAddPic, gSubPic, gPartner10, gDecompose, gTeen, gSkip, SH2, gName2D, gName3D, S3, gFlatSolid, gFindShape, gSides, gLonger, gSort, gWord, gAddEq, gSubEq, gMissing, gFactFamily, gDoubles, gMake10, gTensOnes, gCompareNum, gOrder3, gMoreLess, gAddTens1, gSubTens, gPartner5, gThinkAdd, gSortMost, gSubMissing, gSubTF, gTeenEq, gTeenTens, gTeenDecomp, PAIRS, gAttr, gMoney2, gUnitPick, gMeasureDiff, fmt, gClock, gAmPm, gCoins, gRuler, gUnits, gTally, gGraph, FR, gFracName, gEvenOdd, gArray, gPV3, gAdd2d, gSub2d, both3, gAdd3, gSub3, gShapes2, gCountOn, gTrueFalse, gEqSides, gWord3, gNumLine2, gMeasureWord, gLinePlotM, gAddOnes2d, gSubOnes2d, gTensModel, gAddMany, gMissAdd2d, gSubZero, gCheckSub };
