import { hint, hp } from '../engine/hints.js';
import { mis, misAdd, misSub } from '../engine/misconceptions.js';
import { MINUS, Q } from '../engine/question.js';
import { L, _lv, diff, pair, pick, riU, rnd, shuf } from '../engine/random.js';
import { NAMES } from '../engine/vocab.js';
import { barModel, baseTen, chartBit, jumpLine, numLine, tenFrame, tenFrame2 } from '../visuals/pictures.js';

/* ---------- named addition and subtraction strategies (MPA-46) ----------
   enVision teaches +/− through named strategies and asks children to USE one. STRATS holds one short Learn card per
   strategy (name, how it works, a worked example); topics list theirs in topic.st and the lesson page shows the cards.
   Strategy generators are tagged SG (f.strat) and tag their questions with q.st = strategy id. They are appended to
   the topic and listed in topic.s; makeSet keeps slots 3 and 8 of every 10 of a topic for them, so each round has
   at least one strategy question. Level profiles: Easy shows the model (ten frames, blocks, number line, chart) and
   asks for one step; Medium asks for a later step or the result with text only; Hard asks for the step that needs
   the most thought, the result with no help, or which strategy someone used (“show it two ways” at Hard). */
const STRATS = {
  countOn: { name: 'Count on', how: 'Start at the bigger number and count on the smaller one.', ex: '3 + 8: start at 8 and count 9, 10, 11. So 3 + 8 = 11.' },
  order: { name: 'Add in any order', how: 'Switching the order does not change the sum. Start with the number that makes it easier.', ex: '2 + 9 = 9 + 2 = 11.' },
  doubles: { name: 'Doubles', how: 'Add a number to itself.', ex: '7 + 7 = 14.' },
  nearDbl: { name: 'Near doubles', how: 'When the numbers are 1 apart, use the double you know, then 1 more.', ex: '6 + 7 is 6 + 6 and 1 more: 12 + 1 = 13.' },
  make10: { name: 'Make a ten', how: 'Break the smaller number apart to fill a ten, then add what is left.', ex: '8 + 5 → 8 + 2 = 10, then 10 + 3 = 13.' },
  three: { name: 'Add three numbers', how: 'Look for a ten or a double first, then add the third number.', ex: '4 + 7 + 6: 4 + 6 = 10, then 10 + 7 = 17.' },
  thinkAdd: { name: 'Think addition to subtract', how: 'Find the missing part with an addition fact you know.', ex: '13 − 5: think 5 + 8 = 13, so 13 − 5 = 8.' },
  sub10: { name: 'Subtract to make ten', how: 'Take away just enough to get to 10, then take away the rest.', ex: '14 − 6 → 14 − 4 = 10, then 10 − 2 = 8.' },
  chart: { name: 'Hundred chart', how: 'One step right is 1 more. One row down is 10 more. Left and up are 1 less and 10 less.', ex: '47 + 10: one row down from 47 is 57.' },
  numLine: { name: 'Open number line', how: 'Start at one number. Jump by tens, then by ones.', ex: '46 + 27: 46 → 66 (jump 20) → 73 (jump 7).' },
  breakApart: { name: 'Break apart by place value', how: 'Add the tens, add the ones, then put them together.', ex: '36 + 27 = 30 + 20 + 6 + 7 = 50 + 13 = 63.' },
  comp: { name: 'Make a friendly number', how: 'Move a little from one number to the other so one of them ends in 0. For subtraction, add the same amount to both numbers.', ex: '39 + 24 → 40 + 23 = 63. 52 − 29 → 53 − 30 = 23.' },
  countUp: { name: 'Count up to subtract', how: 'Start at the smaller number and jump up to the bigger one. Add up the jumps.', ex: '52 − 38: 38 → 40 is 2, 40 → 50 is 10, 50 → 52 is 2. 2 + 10 + 2 = 14.' }
};
const SG = f => { f.strat = true; return f; };
/* hint stages for a strategy question: the model, how the strategy works, the steps with “?” */
const ST = (q, id, pic, steps) => { q.st = id; return hint(q, [pic ? hp(pic, 'Use the picture to follow the strategy.') : null, hp('', `<b>${STRATS[id].name}:</b> ${STRATS[id].how}`), steps ? hp('', steps) : null]); };
/* 1.OA.C.5 count on from the bigger number. Easy: + 1 to 3 within 10 with a number line. Medium: within 20.
   Hard: which number to start at (the smaller one is written first), or counting on 3 or 4. */
const gSCountOn = SG(() => {
  const s = L(riU(1, 3), riU(1, 3), riU(2, 4)), b = L(riU(4, 10 - s), riU(5, 20 - s), riU(9, 20 - s)), e = `${s} + ${b}`;
  if (_lv === 3 && rnd() < .5) return ST(mis(Q(`To find ${e} by counting on, start at {_} and count on the other number.`, '', b, [s, b], `Start at the bigger number, ${b}, and count on ${s}: it is quicker than counting on ${b}.`), [[s, 'start-small', `Starting at ${s} means counting on ${b} times. Start at the bigger number, ${b}, and count on ${s}.`]]), 'countOn', null, `Which is bigger, ${s} or ${b}? Start there.`);
  const jumps = Array.from({ length: s }, (_, i) => ({ from: b + i, to: b + i + 1 }));
  return ST(mis(Q(`${e} = {_}. Start at ${b} and count on ${s}.`, _lv === 1 ? numLine(0, 10, 1, 5, { jumps, marks: [b] }) : '', b + s, null, `Start at ${b}, count on ${s}: ${jumps.map(j => j.to).join(', ')}. ${e} = ${b + s}.`),
    [[b + s - 1, 'count-start', `Don't count the ${b} you start on. The first number you say is ${b + 1}.`]]), 'countOn', null, `Say ${b}, then count ${s} more: ${b + 1}${s > 1 ? ', …' : ''} = ?`);
});
/* 1.OA.B.3 add in any order */
const gSOrder = SG(() => {
  const [a, b] = pair(1, 10, 20), x = a === b ? a + 1 : a;
  return ST(mis(Q(`${x} + ${b} = ${b} + {_}`, '', x, null, `Adding in any order gives the same sum: ${x} + ${b} = ${b} + ${x} = ${x + b}.`), [[x + b, 'equals-answer', 'Both sides must be worth the same. The same two numbers, switched around: what goes with ' + b + '?']]), 'order', null, `${x} + ${b} = ${b} + ?`);
});
/* 1.OA.C.6 near doubles. Easy: up to 5 + 6 with ten frames, the double is named. Medium: up to 8 + 9, “think” the double.
   Hard: no help, or pick the near-doubles fact. */
const gSNearDbl = SG(() => {
  const a = L(riU(1, 5), riU(2, 8), riU(5, 9)), up = rnd() < .5, x = up ? a : a + 1, y = up ? a + 1 : a, s = 2 * a + 1;
  const tags = [[2 * a, 'near-double', `${2 * a} is ${a} + ${a}. ${x} + ${y} is 1 more than that.`], [2 * a + 2, 'near-double', `${2 * a + 2} is ${a + 1} + ${a + 1}. ${x} + ${y} is 1 less than that.`]];
  const steps = `${a} + ${a} = ${2 * a}. Then 1 more: ${x} + ${y} = ?`;
  if (_lv === 3 && rnd() < .45) {
    const ok = `${x} + ${y}`, c = [ok, `${a} + ${a + 2}`, `${a + 1} + ${a + 1}`, `${a} + ${a + 3}`];
    return ST(Q('Which is a near-doubles fact (the two numbers are 1 apart)?', '', ok, shuf(c), `${ok}: ${x} and ${y} are 1 apart, so it is ${a} + ${a} and 1 more. ${a + 1} + ${a + 1} is a double.`), 'nearDbl', null, 'Look for two numbers that are 1 apart.');
  }
  const t = L(`${x} + ${y} is ${a} + ${a} and 1 more. ${x} + ${y} = {_}`, `${x} + ${y} = {_}. Think: ${a} + ${a} = ${2 * a}.`, `${x} + ${y} = {_}. Use near doubles.`);
  return ST(mis(Q(t, _lv === 1 ? tenFrame2(x, y) : '', s, null, `Near doubles: ${a} + ${a} = ${2 * a}, and 1 more is ${s}.`), tags), 'nearDbl', _lv === 1 ? null : tenFrame2(x, y), steps);
});
/* 1.OA.C.6 make ten, one step at a time. Easy: 8 or 9 + a small number, ten frames, how many fill the ten / what is left.
   Medium: any step. Hard: the smaller number first (5 + 8), what is left, or a + b = 10 + ? */
const gSMake10 = SG(() => {
  const a = riU(L(8, 7, 6), 9), b = riU(11 - a, L(Math.min(9, 13 - a), 9, 9)), need = 10 - a, rest = b - need, s = a + b, sh = _lv === 3 && rnd() < .5 ? `${b} + ${a}` : `${a} + ${b}`;
  const st = L(pick([0, 1]), pick([0, 1, 2]), pick([1, 3, 3]));
  const left = [[b, 'make10-rest', `${need} of the ${b} went into the ten. Only ${rest} ${rest === 1 ? 'is' : 'are'} left to add.`]];
  const T_ = [`${sh}: make a ten. ${a} + {_} = 10`, `${sh}: ${a} + ${need} = 10. ${b} is ${need} and {_} more.`, `${sh}: ${a} + ${need} = 10, then 10 + ${rest} = {_}`, `${sh} = 10 + {_}`][st], ans = [need, rest, s, rest][st];
  const q = mis(Q(T_, _lv === 1 ? tenFrame2(a, b) : '', ans, null, `Make a ten: ${a} + ${need} = 10. ${b} is ${need} and ${rest}, so ${sh} = 10 + ${rest} = ${s}.`), st === 1 || st === 3 ? left : st === 2 ? [[s - 1, 'count-start', `10 and ${rest} more is ${s}.`]] : []);
  return ST(q, 'make10', _lv === 1 ? null : tenFrame2(a, b), `${a} + ? = 10. Break ${b} into that number and the rest.`);
});
/* 1.OA.B.3, 1.OA.A.2 three addends: look for a ten (or, at Hard, a double) first. Easy: which two make 10, or add in any order.
   Medium: which two make 10, or a + b + c = 10 + ?. Hard: the sum with no help. */
const gSThree = SG(() => {
  if (_lv === 1 && rnd() < .4) return gSOrder();
  if (_lv === 3 && rnd() < .4) {
    const d = riU(3, 6); let z; do { z = riU(2, 8); } while (z === d || z + d === 10); const o = shuf([d, d, z]);
    return ST(Q(`${o.join(' + ')} = {_}`, '', 2 * d + z, null, `Find the double first: ${d} + ${d} = ${2 * d}. Then ${2 * d} + ${z} = ${2 * d + z}.`), 'three', null, `Is there a double? ${d} + ${d} = ?, then add ${z}.`);
  }
  const x = pick([1, 2, 3, 4, 6, 7, 8, 9]), y = 10 - x; let z; do { z = riU(2, L(5, 9, 9)); } while (z === x || z === y); const o = shuf([x, y, z]);
  const k = L(pick([0, 0, 1]), pick([0, 1]), pick([1, 2, 2]));
  if (k === 0) {
    const pairs = [[o[0], o[1]], [o[0], o[2]], [o[1], o[2]]].map(p => `${p[0]} + ${p[1]}`), ok = pairs.find(p => /^(\d+) \+ (\d+)$/.test(p) && p.split(' + ').reduce((u, v) => u + +v, 0) === 10);
    return ST(Q(`${o.join(' + ')}: which two numbers make 10?`, '', ok, pairs, `${x} + ${y} = 10. Then 10 + ${z} = ${10 + z}.`), 'three', null, 'Which two numbers are partners of 10?');
  }
  const t = k === 1 ? `${o.join(' + ')} = 10 + {_}` : `${o.join(' + ')} = {_}`;
  return ST(mis(Q(t, '', k === 1 ? z : 10 + z, null, `Make a ten first: ${x} + ${y} = 10. Then 10 + ${z} = ${10 + z}.`), k === 1 ? [[10 + z, 'equals-answer', `The 10 is already there. What is left to add after ${x} + ${y} = 10?`]] : []), 'three', null, `${x} + ${y} = 10. Then 10 + ${z} = ?`);
});
/* 1.OA.B.4, 1.OA.C.6 think addition to subtract. Easy: within 10. Medium: within 18. Hard: facts that bridge ten. */
const gSThinkAdd = SG(() => {
  let c, b; if (_lv === 3) [c, b] = diff(2, 18, 18); else if (_lv === 1) { c = riU(5, 10); b = riU(1, c - 1); } else { c = riU(8, 18); b = riU(2, Math.min(9, c - 1)); }
  const a = c - b;
  return ST(mis(Q(`${c} ${MINUS} ${b} = ? Think: ${b} + {_} = ${c}`, '', a, null, `${b} + ${a} = ${c}, so ${c} ${MINUS} ${b} = ${a}.`), [[c + b, 'added-both', `${c} is the total. What do you add to ${b} to make ${c}?`]]), 'thinkAdd', c <= 20 ? barModel(c, [b, '?']) : null, `${b} + ? = ${c}`);
});
/* 1.OA.C.6 subtract to make ten (14 − 6 → 14 − 4 − 2). Easy: the first step with ten frames. Medium: any step. Hard: 10 − ? or the result. */
const gSSub10 = SG(() => {
  const c = riU(11, L(15, 18, 18)), o = c % 10, b = riU(o + 1, 9), rest = b - o, st = L(pick([0, 1]), pick([0, 1, 2]), pick([2, 3]));
  const T_ = [`${c} ${MINUS} ${b}: first take away {_} to get to 10.`, `${c} ${MINUS} ${o} = 10. ${b} is ${o} and {_} more to take away.`, `${c} ${MINUS} ${b} = 10 ${MINUS} {_}`, `${c} ${MINUS} ${b} = {_}. Subtract to make ten first.`][st], ans = [o, rest, rest, c - b][st];
  const q = mis(Q(T_, _lv === 1 ? `<div class="two">${tenFrame(10)}${tenFrame(o)}</div>` : '', ans, null, `${c} ${MINUS} ${o} = 10, then 10 ${MINUS} ${rest} = ${c - b}.`), st === 1 || st === 2 ? [[b, 'make10-rest', `You already took away ${o} to get to 10. Only ${rest} more to take away.`]] : st === 3 ? [[c - b + 1, 'count-start', `10 ${MINUS} ${rest} = ${c - b}.`]] : []);
  return ST(q, 'sub10', _lv === 1 ? null : `<div class="two">${tenFrame(10)}${tenFrame(o)}</div>`, `${c} ${MINUS} ? = 10. Then take away the rest of ${b}.`);
});
/* 1.NBT.C.5 hundred chart: 1 more is one step right, 10 more is one row down. Easy: right, left or down, the whole piece shown.
   Medium: up or down (10 more / less) and left or right, only the row and column of n shown. Hard: diagonal (11 or 9 more or less), only n shown. */
const gSChart = SG(() => {
  let n; do { n = riU(12, 89); } while (n % 10 < 2);
  const off = pick(L([1, -1, 10], [10, -10, 10, -10, 1, -1], [11, 9, -9, -11])), v = n + off;
  const say = { 1: 'one step right is 1 more', '-1': 'one step left is 1 less', 10: 'one row down is 10 more', '-10': 'one row up is 10 less', 11: 'down a row is 10 more, then right is 1 more: 11 more', 9: 'down a row is 10 more, then left is 1 less: 9 more', '-9': 'up a row is 10 less, then right is 1 more: 9 less', '-11': 'up a row is 10 less, then left is 1 less: 11 less' }[off];
  const wrong = Math.abs(off) === 1 ? n + 10 * off : Math.abs(off) === 10 ? n + off / 10 : n - off;
  return ST(mis(Q('This is part of a hundred chart. Which number goes in the <b>?</b> square? {_}', chartBit(n, v, L('all', 'cross', 'one')), v, null, `From ${n}, ${say}: ${v}.`), [[wrong, 'wrong-place', `Across the chart the ones change by 1. Down or up a row the tens change by 1 (10 more or less).`]]), 'chart', null, `Start at ${n}. Which way is the ? square: across (1), up or down (10), or both?`);
});
/* ---------- Grade 2 and 3 strategies (2.NBT.B.5–9, 3.NBT.A.2). p = 1 (within 100) or 2 (within 1,000) ---------- */
const tensP = (n, p) => p === 2 ? Math.floor(n / 100) * 100 : Math.floor(n / 10) * 10;
/* open number line: Easy where the first (tens) jump lands; Medium that, or the size of a missing jump; Hard which equation the jumps show */
const gSOpenLine = sub => SG(() => {
  const tn = L(riU(1, 3), riU(1, 4), riU(2, 5)) * 10, on = riU(L(1, 2, 3), 9), b = tn + on, a = sub ? riU(b + 11, 99) : riU(11, 99 - b), mid = sub ? a - tn : a + tn, end = sub ? a - b : a + b, op = sub ? MINUS : '+';
  const pts = [a, mid, end], k = L(0, pick([0, 1]), pick([1, 2, 2]));
  if (k === 2) {
    const ok = `${a} ${op} ${b} = ${end}`, w1 = `${a} ${op} ${tn / 10 + on} = ${sub ? a - tn / 10 - on : a + tn / 10 + on}`, w2 = sub ? `${a} + ${b} = ${a + b}` : `${end} ${MINUS} ${b} = ${a}`, w3 = `${a} ${op} ${b} = ${sub ? end - 10 : end + 10}`;
    return ST(mis(Q('Which equation do the jumps show?', jumpLine(pts, [a, '', end], [`${op}${tn}`, `${op}${on}`], sub), ok, shuf([ok, w1, w2, w3]), `Start at ${a}. Jump ${sub ? 'back ' : ''}${tn}, then ${on}: that is ${op} ${b} in all, landing on ${end}.`), [[w1, 'tens-as-ones', `The first jump is ${tn}, not ${tn / 10}.`], [w2, 'op-swap', sub ? 'The jumps go back (to the left), so it is subtraction.' : `The jumps start at ${a} and go forward, so it is ${a} + ${b}.`]]), 'numLine', null, `${a} ${op} ${tn} ${op} ${on} = ?`);
  }
  if (k === 1) return ST(Q(`${a} ${op} ${b}: jump ${sub ? 'back ' : ''}${tn} to ${mid}, then jump ${sub ? 'back ' : ''}{_} to ${end}.`, jumpLine(pts, [a, mid, end], [`${op}${tn}`, `${op}?`], sub), on, null, `${b} is ${tn} and ${on}. ${mid} ${op} ${on} = ${end}.`), 'numLine', null, `${b} = ${tn} + ?`);
  return ST(mis(Q(`${a} ${op} ${b} on an open number line. Jump ${sub ? 'back ' : ''}${tn} first. Where do you land? {_}`, jumpLine(pts, [a, '?', ''], [`${op}${tn}`, `${op}${on}`], sub), mid, null, `${a} ${op} ${tn} = ${mid}. Then ${mid} ${op} ${on} = ${end}.`), [[sub ? a - tn / 10 : a + tn / 10, 'tens-as-ones', `${tn} is ${tn / 10} tens: the tens digit changes by ${tn / 10}.`]]), 'numLine', null, `${a} ${op} ${tn} = ?`);
});
/* break apart by place value: 36 + 27 = 30 + 20 + 6 + 7. Easy: no regrouping, blocks, add the tens. Medium: the ones or the total.
   Hard: ones that regroup, the total. p = 2: hundreds, tens and ones within 1,000 (3.NBT.A.2). */
const gSBreak = p => SG(() => {
  const big = p === 2; let a, b, g = 0;
  do { a = big ? riU(110, 699) : riU(11, 78); b = big ? riU(110, 999 - a) : riU(11, 99 - a); g++; }
  while (g < 200 && ((_lv === 1 && (a % 10) + (b % 10) >= 10) || (_lv === 3 && (a % 10) + (b % 10) < 10) || (big && (a % 10 === 0 || b % 10 === 0))));
  const parts = n => big ? [Math.floor(n / 100) * 100, Math.floor(n / 10) % 10 * 10, n % 10] : [Math.floor(n / 10) * 10, n % 10];
  const A = parts(a), B = parts(b), sums = A.map((x, i) => x + B[i]), s = a + b, split = A.map((x, i) => `${x} + ${B[i]}`).join(' + ');
  const k = L(0, pick([1, 2]), pick([1, 2, 2])), lastIdx = sums.length - 1;
  const T_ = k === 0 ? `${a} + ${b} = ${split}. Add the ${big ? 'hundreds' : 'tens'}: ${A[0]} + ${B[0]} = {_}` : k === 1 ? `${a} + ${b} = ${sums.slice(0, lastIdx).join(' + ')} + {_}` : big ? `${a} + ${b} = ${sums.join(' + ')} = {_}` : `${a} + ${b} = ${sums[0]} + ${sums[1]} = {_}`;
  const ans = k === 0 ? sums[0] : k === 1 ? sums[lastIdx] : s;
  const tags = k === 2 ? misAdd(a, b) : k === 0 ? [[A[0] / (big ? 100 : 10) + B[0] / (big ? 100 : 10), 'tens-as-ones', `${A[0]} and ${B[0]} are ${big ? 'hundreds' : 'tens'}: ${A[0]} + ${B[0]} = ${sums[0]}.`]] : [];
  return ST(mis(Q(T_, _lv === 1 && !big ? `<div class="two">${baseTen(0, Math.floor(a / 10), a % 10)}${baseTen(0, Math.floor(b / 10), b % 10)}</div>` : '', ans, null, `${split} = ${sums.join(' + ')} = ${s}.`), tags), 'breakApart', null, `${big ? 'Hundreds, tens, ones' : 'Tens, then ones'}: ${A.map((x, i) => `${x} + ${B[i]} = ?`).join('. ')}.`);
});
/* make a friendly number (compensation). Add: 39 + 24 → 40 + 23. Subtract: 52 − 29 → 53 − 30 (add the same to both).
   Easy: a number ending in 9, how much moves. Medium: the new other number. Hard: subtraction, or ending in 7 or 8 and the result. */
const gSComp = (sub, p) => SG(() => {
  const big = p === 2, U = big ? 100 : 10, ends = L([U - 1], [U - 1, U - 2], [U - 1, U - 2, U - 3, ...(big ? [U - 5] : [])]), e = pick(ends), k = U - e;
  if (sub) {
    const b = (big ? riU(1, 6) : riU(1, 7)) * U + e, a = riU(b + k + 1, big ? 999 - k : 99 - k), st = L(0, pick([0, 1]), pick([1, 2]));
    const T_ = [`${a} ${MINUS} ${b} → ${a + k} ${MINUS} ${b + k}. Add ${k} to both. What is ${a + k} ${MINUS} ${b + k}? {_}`, `${a} ${MINUS} ${b} → {_} ${MINUS} ${b + k}`, `${a} ${MINUS} ${b} = {_}. Make ${b} a friendly number first.`][st], ans = [a - b, a + k, a - b][st];
    return ST(mis(Q(T_, '', ans, null, `Add ${k} to both numbers: ${a + k} ${MINUS} ${b + k} = ${a - b}. The difference stays the same.`), st === 1 ? [[a - k, 'comp-both', `For subtraction, add the same amount to BOTH numbers. ${b} + ${k} = ${b + k}, so ${a} + ${k} = ?`]] : [[a - b - 2 * k, 'comp-both', `If you add ${k} to ${b}, add ${k} to ${a} too, so the difference stays the same.`]].concat(misSub(a, b))), 'comp', null, `${b} + ${k} = ${b + k}. ${a} + ${k} = ?. Then subtract.`);
  }
  const a = (big ? riU(1, 6) : riU(1, 7)) * U + e, b = riU(k + (big ? 11 : 2), big ? 999 - a : 99 - a), st = L(pick([0, 1]), pick([1, 2]), pick([1, 3]));
  const T_ = [`${a} + ${b}: ${a} needs {_} more to make ${a + k}.`, `${a} + ${b} → ${a + k} + {_}`, `${a} + ${b} → ${a + k} + ${b - k} = {_}`, `${a} + ${b} = {_}. Make a friendly number first.`][st], ans = [k, b - k, a + b, a + b][st];
  return ST(mis(Q(T_, '', ans, null, `Move ${k} from ${b} to ${a}: ${a + k} + ${b - k} = ${a + b}.`), st === 1 ? [[b + k, 'comp-both', `You gave ${k} to ${a}, so take ${k} away from ${b}: ${b} ${MINUS} ${k}.`], [b, 'comp-both', `${a} became ${a + k}, so ${b} must give up ${k}.`]] : st >= 2 ? [[a + b + k, 'comp-both', `When ${a} gets ${k} more, ${b} gets ${k} less. The total stays the same.`]] : []), 'comp', null, `${a} + ${k} = ${a + k}. ${b} ${MINUS} ${k} = ?`);
});
/* count up to subtract (52 − 38: 38 → 40 → 50 → 52). p = 0: within 20 (15 − 8: 8 → 10 → 15). Easy: the first jump. Medium: add the jumps
   shown on a line. Hard: the difference with no line. */
const gSCountUp = p => SG(() => {
  let a, b, pts;
  if (p === 0) { b = riU(L(7, 6, 5), 9); a = riU(11, L(14, 17, 18)); pts = [b, 10, a]; }
  else if (p === 1) { do { b = riU(L(12, 14, 15), L(48, 68, 79)); } while (b % 10 === 0); a = riU(Math.ceil(b / 10) * 10 + L(1, 5, 11), 99); pts = [b, Math.ceil(b / 10) * 10, tensP(a, 1), a]; }
  else { do { b = riU(L(120, 150, 180), L(450, 650, 780)); } while (b % 100 === 0); a = riU(Math.ceil(b / 100) * 100 + L(1, 11, 101), 999); pts = [b, Math.ceil(b / 100) * 100, tensP(a, 2), a]; }
  pts = pts.filter((v, i) => i === 0 || v !== pts[i - 1]);
  const js = pts.slice(1).map((v, i) => v - pts[i]), k = L(0, 1, pick([1, 2, 2]));
  const line = lbl => jumpLine(pts, pts, lbl);
  if (k === 0) return ST(mis(Q(`${a} ${MINUS} ${b}: count up from ${b}. ${b} → ${pts[1]} is a jump of {_}.`, line(['?', ...js.slice(1).map(j => '+' + j)]), js[0], null, `${b} + ${js[0]} = ${pts[1]}. Then ${js.slice(1).join(' + ')} more to reach ${a}: ${a} ${MINUS} ${b} = ${a - b}.`), [[pts[1], 'added-both', `How far is it from ${b} to ${pts[1]}? Count the jump, not where you land.`]]), 'countUp', null, `${b} + ? = ${pts[1]}`);
  if (k === 1) return ST(mis(Q(`${a} ${MINUS} ${b}: add up the jumps. ${js.join(' + ')} = {_}`, line(js.map(j => '+' + j)), a - b, null, `${js.join(' + ')} = ${a - b}, so ${a} ${MINUS} ${b} = ${a - b}.`), [[a, 'added-both', `${a} is where you land. The answer is how far you jumped.`]]), 'countUp', null, `Add the jumps: ${js.join(' + ')} = ?`);
  return ST(mis(Q(`${a} ${MINUS} ${b} = {_}. Count up from ${b}.`, '', a - b, null, `${pts.join(' → ')}: ${js.join(' + ')} = ${a - b}.`), [[a, 'added-both', 'Count how far you jump from the smaller number to the bigger one.']].concat(misSub(a, b))), 'countUp', null, `${b} → ${pts[1]} → … → ${a}. How far in all?`);
});
/* “Which strategy did Mia use?” A worked example built for one strategy; the choices are strategy names.
   Hard (Grade 2 set): “show it two ways”, two children solve the same sum with different strategies. */
const WHICH = {
  countOn: () => { const s = riU(2, 3), b = riU(6, 9); return [`${s} + ${b}`, `${b} … ${Array.from({ length: s }, (_, i) => b + i + 1).join(', ')}`]; },
  doubles: () => { const a = riU(3, 9); return [`${a} + ${a}`, `${a} + ${a} = ${2 * a}`]; },
  nearDbl: () => { const a = riU(3, 8); return [`${a} + ${a + 1}`, `${a} + ${a} = ${2 * a}, ${2 * a} + 1 = ${2 * a + 1}`]; },
  make10: () => { const a = riU(7, 9), b = riU(11 - a + 1, 9), n = 10 - a; return [`${a} + ${b}`, `${a} + ${n} = 10, 10 + ${b - n} = ${a + b}`]; },
  thinkAdd: () => { const c = riU(11, 17), b = riU(c - 9, 9); return [`${c} ${MINUS} ${b}`, `${b} + ${c - b} = ${c}, so ${c} ${MINUS} ${b} = ${c - b}`]; },
  sub10: () => { const c = riU(12, 17), o = c % 10, b = riU(o + 1, 9); return [`${c} ${MINUS} ${b}`, `${c} ${MINUS} ${o} = 10, 10 ${MINUS} ${b - o} = ${c - b}`]; },
  breakApart: (a, b) => { a = a || riU(2, 6) * 10 + riU(1, 8); if (!b) do { b = riU(12, 99 - a); } while (b % 10 === 0); return [`${a} + ${b}`, `${tensP(a, 1)} + ${tensP(b, 1)} = ${tensP(a, 1) + tensP(b, 1)}, ${a % 10} + ${b % 10} = ${a % 10 + b % 10}, ${tensP(a, 1) + tensP(b, 1)} + ${a % 10 + b % 10} = ${a + b}`]; },
  comp: (a, b) => { a = a || riU(2, 6) * 10 + pick([8, 9]); b = b || riU(13, 99 - a); const k = 10 - a % 10; return [`${a} + ${b}`, `${a + k} + ${b - k} = ${a + b}`]; },
  numLine: (a, b) => { a = a || riU(2, 6) * 10 + riU(1, 8); if (!b) do { b = riU(12, 99 - a); } while (b % 10 === 0); return [`${a} + ${b}`, `${a} → ${a + tensP(b, 1)} → ${a + b} (jump ${tensP(b, 1)}, then ${b % 10})`]; },
  countUp: () => { let b; do { b = riU(14, 68); } while (b % 10 === 0); const a = riU(Math.ceil(b / 10) * 10 + 11, 99), p = [b, Math.ceil(b / 10) * 10, tensP(a, 1), a].filter((v, i, r) => i === 0 || v !== r[i - 1]); return [`${a} ${MINUS} ${b}`, `${p.join(' → ')}: ${p.slice(1).map((v, i) => v - p[i]).join(' + ')} = ${a - b}`]; }
};
const gSWhich = set => SG(() => {
  const [P, R] = shuf(NAMES), name = id => STRATS[id].name;
  if (_lv === 3 && set.includes('comp') && rnd() < .5) {
    const a = riU(2, 6) * 10 + pick([8, 9]), b = riU(13, 99 - a), [s1, s2] = shuf(['comp', 'breakApart', 'numLine']).slice(0, 2), e = WHICH[s1](a, b)[0];
    return ST(Q(`${P} and ${R} both found ${e}.<br>${P}: ${WHICH[s1](a, b)[1]}<br>${R}: ${WHICH[s2](a, b)[1]}<br>Which strategy did <b>${R}</b> use?`, '', name(s2), shuf(['comp', 'breakApart', 'numLine', 'countUp'].map(name)), `${R} used ${name(s2)}: ${STRATS[s2].how} ${P} used ${name(s1)}. Both get ${a + b}: there is more than one good way.`), s2, null, `Look at ${R}'s first step. Did ${R} split by tens and ones, jump on a number line, or change a number to end in 0?`);
  }
  const id = pick(set), [e, how] = WHICH[id](), others = shuf(set.filter(x => x !== id)).slice(0, 3);
  return ST(Q(`${P} found ${e} like this:<div class="big2" style="font-size:1.25rem">${how}</div>Which strategy did ${P} use?`, '', name(id), shuf([id, ...others].map(name)), `${name(id)}: ${STRATS[id].how}`), id, null, 'Look at the first step. What did it change or count?');
});

export { STRATS, SG, ST, gSCountOn, gSOrder, gSNearDbl, gSMake10, gSThree, gSThinkAdd, gSSub10, gSChart, tensP, gSOpenLine, gSBreak, gSComp, gSCountUp, WHICH, gSWhich };
