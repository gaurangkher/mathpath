import { hint, hp } from '../engine/hints.js';
import { mis, misAdd, misSub } from '../engine/misconceptions.js';
import { MINUS, Q } from '../engine/question.js';
import { L, _lv, pair, pick, ri, riU, rnd, shuf } from '../engine/random.js';
import { NAMES, THINGS } from '../engine/vocab.js';
import { array, barModel, baseTen, coins, objs, openLine, tenFrame } from '../visuals/pictures.js';

/* ---------- word problems (MPA-48) ----------
   One engine for the Common Core addition and subtraction situations (CCSS Table 1):
     add to          result / change / start unknown         addR addC addS
     take from       result / change / start unknown         takeR takeC takeS
     put together    total / one addend / both addends       ptT ptA ptB
     compare         difference (“more” / “fewer” wording)  cmpD cmpDf
                     bigger unknown (“more” / “fewer”)       cmpBm cmpBf
                     smaller unknown (“fewer” / “more”)      cmpSf cmpSm
   Contexts give short read-aloud sentences with singular/plural handled. Level profiles:
     Easy    result unknown, total, one addend, difference; a bar-model picture
     Medium  + change unknown, “fewer” wording, bigger/smaller unknown with the helpful keyword; text only
     Hard    start unknown, both addends unknown, and compare problems whose keyword points the wrong way
             (“Mia has 4 more than Leo” → subtract to find Leo), tagged op-swap when the keyword misleads. */
/* story generators are tagged so makeSet can reserve word-problem slots (topic.w) */
const W = f => { f.word = true; return f; };
const n1 = n => n === 1;
/* thing: [plural, singular, emoji] */
const CTX = [
  { id: 'pond', th: [['ducks', 'duck', '🦆'], ['frogs', 'frog', '🐸'], ['fish', 'fish', '🐟']], scene: true,
    has: (n, t) => `There ${n1(n) ? 'is' : 'are'} ${n} ${t} in the pond.`, join: (n, t) => `${n} more ${t} ${n1(n) ? 'swims' : 'swim'} over.`, joinS: t => `Some more ${t} swim over.`,
    leave: (n, t) => `${n} ${t} ${n1(n) ? 'swims' : 'swim'} away.`, leaveS: t => `Some ${t} swim away.`, now: (n, t) => `Now there ${n1(n) ? 'is' : 'are'} ${n} ${t} in the pond.`,
    had: t => `There were some ${t} in the pond.`, qNow: t => `How many ${t} are in the pond now?`, qLeft: t => `How many ${t} are still in the pond?`, qStart: t => `How many ${t} were in the pond at first?`, qJoin: t => `How many ${t} swam over?`, qLeave: t => `How many ${t} swam away?` },
  { id: 'bus', th: [['kids', 'kid', '🧒']], scene: true,
    has: (n, t) => `There ${n1(n) ? 'is' : 'are'} ${n} ${t} on the bus.`, join: (n, t) => `At the next stop, ${n} more ${n1(n) ? 'gets' : 'get'} on.`, joinS: () => 'At the next stop, some more get on.',
    leave: (n, t) => `At the next stop, ${n} ${n1(n) ? 'gets' : 'get'} off.`, leaveS: () => 'At the next stop, some get off.', now: (n, t) => `Now there ${n1(n) ? 'is' : 'are'} ${n} ${t} on the bus.`,
    had: t => `There were some ${t} on the bus.`, qNow: t => `How many ${t} are on the bus now?`, qLeft: t => `How many ${t} are still on the bus?`, qStart: t => `How many ${t} were on the bus at first?`, qJoin: t => `How many ${t} got on?`, qLeave: t => `How many ${t} got off?` },
  { id: 'tree', th: [['birds', 'bird', '🐦'], ['squirrels', 'squirrel', '🐿️']], scene: true,
    has: (n, t) => `There ${n1(n) ? 'is' : 'are'} ${n} ${t} in a tree.`, join: (n, t) => `${n} more ${t} ${n1(n) ? 'comes' : 'come'} to the tree.`, joinS: t => `Some more ${t} come to the tree.`,
    leave: (n, t) => `${n} ${t} ${n1(n) ? 'leaves' : 'leave'} the tree.`, leaveS: t => `Some ${t} leave the tree.`, now: (n, t) => `Now there ${n1(n) ? 'is' : 'are'} ${n} ${t} in the tree.`,
    had: t => `There were some ${t} in a tree.`, qNow: t => `How many ${t} are in the tree now?`, qLeft: t => `How many ${t} are still in the tree?`, qStart: t => `How many ${t} were in the tree at first?`, qJoin: t => `How many ${t} came?`, qLeave: t => `How many ${t} left?` },
  { id: 'park', th: [['dogs', 'dog', '🐶']], scene: true,
    has: (n, t) => `There ${n1(n) ? 'is' : 'are'} ${n} ${t} at the park.`, join: (n, t) => `${n} more ${t} ${n1(n) ? 'comes' : 'come'} to play.`, joinS: t => `Some more ${t} come to play.`,
    leave: (n, t) => `${n} ${t} ${n1(n) ? 'goes' : 'go'} home.`, leaveS: t => `Some ${t} go home.`, now: (n, t) => `Now there ${n1(n) ? 'is' : 'are'} ${n} ${t} at the park.`,
    had: t => `There were some ${t} at the park.`, qNow: t => `How many ${t} are at the park now?`, qLeft: t => `How many ${t} are still at the park?`, qStart: t => `How many ${t} were at the park at first?`, qJoin: t => `How many ${t} came?`, qLeave: t => `How many ${t} went home?` },
  { id: 'garden', th: [['flowers', 'flower', '🌷'], ['carrots', 'carrot', '🥕'], ['tomatoes', 'tomato', '🍅']],
    has: (n, t, p) => `${p} picks ${n} ${t} in the garden.`, join: (n, t, p) => `Then ${p} picks ${n} more.`, joinS: (t, p) => `Then ${p} picks some more.`,
    leave: (n, t, p, q) => `${p} gives ${n} to ${q}.`, leaveS: (t, p, q) => `${p} gives some to ${q}.`, now: (n, t, p) => `Now ${p} has ${n} ${t}.`,
    had: (t, p) => `${p} had some ${t} from the garden.`, qNow: (t, p) => `How many ${t} does ${p} have now?`, qLeft: (t, p) => `How many ${t} does ${p} have left?`, qStart: (t, p) => `How many ${t} did ${p} have at first?`, qJoin: (t, p) => `How many more did ${p} pick?`, qLeave: (t, p, q) => `How many did ${p} give to ${q}?` },
  { id: 'class', th: [['crayons', 'crayon', '🖍️'], ['stickers', 'sticker', '⭐'], ['books', 'book', '📘']],
    has: (n, t, p) => `${p} has ${n} ${t} at school.`, join: (n, t, p) => `The teacher gives ${p} ${n} more.`, joinS: (t, p) => `The teacher gives ${p} some more.`,
    leave: (n, t, p, q) => `${p} shares ${n} with ${q}.`, leaveS: (t, p, q) => `${p} shares some with ${q}.`, now: (n, t, p) => `Now ${p} has ${n} ${t}.`,
    had: (t, p) => `${p} had some ${t} at school.`, qNow: (t, p) => `How many ${t} does ${p} have now?`, qLeft: (t, p) => `How many ${t} does ${p} have left?`, qStart: (t, p) => `How many ${t} did ${p} have at first?`, qJoin: (t, p) => `How many did the teacher give ${p}?`, qLeave: (t, p, q) => `How many did ${p} share with ${q}?` },
  { id: 'store', th: [['toy cars', 'toy car', '🚗'], ['apples', 'apple', '🍎'], ['balloons', 'balloon', '🎈']],
    has: (n, t) => `A store has ${n} ${t}.`, join: (n, t) => `A truck brings ${n} more.`, joinS: () => 'A truck brings some more.',
    leave: (n, t) => `The store sells ${n}.`, leaveS: () => 'The store sells some.', now: (n, t) => `Now the store has ${n} ${t}.`,
    had: t => `A store had some ${t}.`, qNow: t => `How many ${t} does the store have now?`, qLeft: t => `How many ${t} does the store have left?`, qStart: t => `How many ${t} did the store have at first?`, qJoin: () => 'How many did the truck bring?', qLeave: () => 'How many did the store sell?' },
  { id: 'sports', th: [['balls', 'ball', '⚽'], ['cones', 'cone', '🔶']],
    has: (n, t, p) => `The team has ${n} ${t}.`, join: (n, t, p) => `${p} brings ${n} more.`, joinS: (t, p) => `${p} brings some more.`,
    leave: (n, t) => `${n} ${t} ${n1(n) ? 'gets' : 'get'} lost.`, leaveS: t => `Some ${t} get lost.`, now: (n, t) => `Now the team has ${n} ${t}.`,
    had: t => `The team had some ${t}.`, qNow: t => `How many ${t} does the team have now?`, qLeft: t => `How many ${t} does the team have left?`, qStart: t => `How many ${t} did the team have at first?`, qJoin: (t, p) => `How many did ${p} bring?`, qLeave: t => `How many ${t} got lost?` }
];
/* put together / compare frames: two kinds of one thing, or two people */
const KINDS = [['red', 'blue'], ['big', 'small'], ['green', 'yellow'], ['striped', 'spotted']];
const PT_THINGS = [['balloons', 'balloon', '🎈'], ['fish', 'fish', '🐟'], ['marbles', 'marble', '🔵'], ['blocks', 'block', '🧱'], ['buttons', 'button', '🔘'], ['beads', 'bead', '📿'], ['shells', 'shell', '🐚'], ['cars', 'car', '🚗']];
const nn = (n, th) => `${n} ${n1(n) ? th[1] : th[0]}`;
const STORY_LV = {
  1: ['addR', 'takeR', 'ptT', 'ptA', 'cmpD'],
  2: ['addR', 'takeR', 'ptT', 'addC', 'takeC', 'ptA', 'cmpD', 'cmpDf', 'cmpBm', 'cmpSf'],
  3: ['addS', 'takeS', 'addC', 'takeC', 'ptB', 'cmpBf', 'cmpSm', 'cmpDf', 'ptA']
};
/* Kindergarten (K.OA.A.2–4): within 10, result unknown and put together at Easy/Medium; Hard adds missing parts and both addends */
const STORY_K = { 1: ['addR', 'takeR', 'ptT'], 2: ['addR', 'takeR', 'ptT', 'ptA'], 3: ['ptA', 'ptB', 'addC', 'takeC', 'addR', 'takeR'] };
const FAM = { add: ['addR', 'addC', 'addS', 'ptT', 'ptA', 'ptB', 'cmpBm', 'cmpBf'], sub: ['takeR', 'takeC', 'takeS', 'ptA', 'cmpD', 'cmpDf', 'cmpSf', 'cmpSm'] };
const STORY_TYPES = ['addR', 'addC', 'addS', 'takeR', 'takeC', 'takeS', 'ptT', 'ptA', 'ptB', 'cmpD', 'cmpDf', 'cmpBm', 'cmpBf', 'cmpSf', 'cmpSm'];
/* o: { lo, max, hmax, fam: 'add' | 'sub', k: true for Kindergarten, types: force a list } */
const gStory = o => W(() => {
  o = o || {};
  let types = o.types || (o.k ? STORY_K : STORY_LV)[_lv];
  if (o.fam) { const f = types.filter(x => FAM[o.fam].includes(x)); if (f.length) types = f; }
  const ty = pick(types), [p1, p2] = pair(o.lo || 1, _lv === 2 && o.mmax ? o.mmax : o.max || 10, o.hmax), s = p1 + p2, [P, R] = shuf(NAMES);
  let txt, ans, eq, model, tags = [], cx, th;
  const say = x => x.replace(/\s*\{_\}\s*$/, '');
  if (/^(add|take)/.test(ty)) {
    cx = pick(CTX); th = pick(cx.th); const T0 = th[0], N = n => n1(n) ? th[1] : th[0];
    const h = n => cx.has(n, N(n), P, R), jn = n => cx.join(n, N(n), P, R), lv_ = n => cx.leave(n, N(n), P, R), nw = n => cx.now(n, N(n), P, R);
    if (ty === 'addR') { txt = `${h(p1)} ${jn(p2)} ${cx.qNow(T0, P, R)}`; ans = s; eq = `${p1} + ${p2} = ?`; model = barModel('?', [p1, p2]); tags = [[Math.abs(p1 - p2), 'op-swap', 'More are coming, so the number goes up. Add.']]; }
    else if (ty === 'addC') { txt = `${h(p1)} ${cx.joinS(T0, P, R)} ${nw(s)} ${cx.qJoin(T0, P, R)}`; ans = p2; eq = `${p1} + ? = ${s}`; model = barModel(s, [p1, '?']); tags = [[s + p1, 'added-both', `${s} is how many there are at the end. Find the part that came: ${p1} + ? = ${s}.`]]; }
    else if (ty === 'addS') { txt = `${cx.had(T0, P, R)} ${jn(p2)} ${nw(s)} ${cx.qStart(T0, P, R)}`; ans = p1; eq = `? + ${p2} = ${s}`; model = barModel(s, ['?', p2]); tags = [[s + p2, 'op-swap', `“More” came, but you are finding how many there were before they came. Before is fewer: ${s} ${MINUS} ${p2}.`]]; }
    else if (ty === 'takeR') { txt = `${h(s)} ${lv_(p2)} ${cx.qLeft(T0, P, R)}`; ans = p1; eq = `${s} ${MINUS} ${p2} = ?`; model = barModel(s, ['?', p2]); tags = [[s + p2, 'op-swap', 'Some go away, so there are fewer. Subtract.']]; }
    else if (ty === 'takeC') { txt = `${h(s)} ${cx.leaveS(T0, P, R)} ${nw(p1)} ${cx.qLeave(T0, P, R)}`; ans = p2; eq = `${s} ${MINUS} ? = ${p1}`; model = barModel(s, [p1, '?']); tags = [[s + p1, 'added-both', `Start with ${s}. ${p1} are left. How many went away? ${s} ${MINUS} ${p1}.`]]; }
    else { txt = `${cx.had(T0, P, R)} ${lv_(p2)} ${nw(p1)} ${cx.qStart(T0, P, R)}`; ans = s; eq = `? ${MINUS} ${p2} = ${p1}`; model = barModel('?', [p1, p2]); tags = [[Math.abs(p1 - p2), 'op-swap', `Some went away, but you are finding how many there were before. Before is more: ${p1} + ${p2}.`]]; }
  } else if (/^pt/.test(ty)) {
    th = pick(PT_THINGS); const [k1, k2] = pick(KINDS);
    if (ty === 'ptT') { txt = `${P} has ${p1} ${k1} ${n1(p1) ? th[1] : th[0]} and ${p2} ${k2} ${n1(p2) ? th[1] : th[0]}. How many ${th[0]} does ${P} have in all?`; ans = s; eq = `${p1} + ${p2} = ?`; model = barModel('?', [p1, p2]); }
    else if (ty === 'ptA') { txt = `${P} has ${nn(s, th)}. ${p1} ${n1(p1) ? 'is' : 'are'} ${k1}. The rest are ${k2}. How many ${th[0]} are ${k2}?`; ans = p2; eq = `${p1} + ? = ${s}`; model = barModel(s, [p1, '?']); tags = [[s + p1, 'added-both', `${s} is all of them. Find the part that is ${k2}: ${s} ${MINUS} ${p1}.`]]; }
    else {
      const opt = (a, b) => `${a} ${k1} and ${b} ${k2}`, ok = opt(p1, p2), wrong = new Set();
      [[p1, p2 + 1], [p1 + 1, p2 + 1], [Math.max(0, p1 - 1), p2], [p1 + 1, p2], [p1, Math.max(0, p2 - 2)], [p2 + 1, p1 + 1]].forEach(([a, b]) => { if (a + b !== s && wrong.size < 3) wrong.add(opt(a, b)); });
      const q = Q(`${P} has ${nn(s, th)}. Some are ${k1} and some are ${k2}. Which one could be true?`, _lv === 1 ? barModel(s, ['?', '?']) : '', ok, shuf([ok, ...wrong]), `${p1} + ${p2} = ${s}. Other pairs work too, like ${s - 1} and 1 or ${Math.floor(s / 2)} and ${s - Math.floor(s / 2)}: the two parts must make ${s}.`, { say: `${P} has ${nn(s, th)}. Some are ${k1} and some are ${k2}. Which one could be true?`, sty: ty });
      return hint(q, [s <= 20 ? hp(objs(th[2], s), `Make ${s} counters. Split them into two groups. Count each group.`) : null, hp(barModel(s, ['?', '?']), `The two parts must make ${s} together.`), hp('', `Check each choice: do the two numbers add up to ${s}?`)]);
    }
  } else {
    th = pick(PT_THINGS.concat(THINGS.map(x => [x[0], x[1], '🔴']))); const big = s, small = p1, d = p2;
    if (ty === 'cmpD') { txt = `${P} has ${nn(big, th)}. ${R} has ${nn(small, th)}. How many more ${th[0]} does ${P} have than ${R}?`; ans = d; eq = `${small} + ? = ${big}`; model = barModel(null, null, { big, small, diff: '?' }); tags = [[big + small, 'op-swap', '“How many more” asks for the difference between the two amounts, so subtract.']]; }
    else if (ty === 'cmpDf') { txt = `${P} has ${nn(big, th)}. ${R} has ${nn(small, th)}. How many fewer ${th[0]} does ${R} have than ${P}?`; ans = d; eq = `${big} ${MINUS} ${small} = ?`; model = barModel(null, null, { big, small, diff: '?' }); tags = [[big + small, 'op-swap', '“How many fewer” asks for the difference, so subtract.']]; }
    else if (ty === 'cmpBm') { txt = `${R} has ${nn(small, th)}. ${P} has ${d} more than ${R}. How many ${th[0]} does ${P} have?`; ans = big; eq = `${small} + ${d} = ?`; model = barModel(null, null, { big: '?', small, diff: d }); tags = [[Math.abs(small - d), 'op-swap', `${P} has more than ${R}, so ${P}'s number is bigger. Add.`]]; }
    else if (ty === 'cmpBf') { txt = `${R} has ${nn(small, th)}. ${R} has ${d} fewer than ${P}. How many ${th[0]} does ${P} have?`; ans = big; eq = `${small} + ${d} = ?`; model = barModel(null, null, { big: '?', small, diff: d }); tags = [[Math.abs(small - d), 'op-swap', `“Fewer” is about ${R}. ${R} has fewer, so ${P} has more: add ${small} + ${d}.`]]; }
    else if (ty === 'cmpSf') { txt = `${P} has ${nn(big, th)}. ${R} has ${d} fewer than ${P}. How many ${th[0]} does ${R} have?`; ans = small; eq = `${big} ${MINUS} ${d} = ?`; model = barModel(null, null, { big, small: '?', diff: d }); tags = [[big + d, 'op-swap', `${R} has fewer, so ${R}'s number is smaller. Subtract.`]]; }
    else { txt = `${P} has ${nn(big, th)}. ${P} has ${d} more than ${R}. How many ${th[0]} does ${R} have?`; ans = small; eq = `${big} ${MINUS} ${d} = ?`; model = barModel(null, null, { big, small: '?', diff: d }); tags = [[big + d, 'op-swap', `The word “more” is about ${P}, not ${R}. ${P} has more, so ${R} has fewer: ${big} ${MINUS} ${d}.`]]; }
  }
  const q = mis(Q(`${txt} {_}`, _lv === 1 ? model : '', ans, null, `${eq.replace('?', ans)}.`, { say: say(txt), sty: ty }), tags);
  /* the concrete stage shows only what the story tells you: two known groups, or the whole with a known part faded */
  const e = th[2], two = (x, y) => [`<div class="eqv">${objs(e, x)}<span class="op">+</span>${objs(e, y)}</div>`, `Make a group of ${x} and a group of ${y} with counters.`], fade = (x, y) => [objs(e, x, 5, y), `Make ${x} counters. The ${y} faded ones are the part you know. What about the rest?`];
  const conc = { addR: () => two(p1, p2), ptT: () => two(p1, p2), takeS: () => two(p1, p2), cmpBm: () => two(p1, p2), cmpBf: () => two(p1, p2), takeR: () => fade(s, p2),
    addC: () => fade(s, p1), ptA: () => fade(s, p1), takeC: () => fade(s, p1), addS: () => fade(s, p2), cmpSf: () => fade(s, p2), cmpSm: () => fade(s, p2),
    cmpD: () => [`<div class="two"><div class="grp"><b>${P}</b>${objs(e, s)}</div><div class="grp"><b>${R}</b>${objs(e, p1)}</div></div>`, 'Line up the two groups, one under the other. How many extra are in the longer row?'], cmpDf: () => conc.cmpD() };
  const pic = s <= 20 ? conc[ty]() : s <= 99 && /^(addR|ptT|takeS|cmpB)/.test(ty) ? [`<div class="two">${baseTen(0, Math.floor(p1 / 10), p1 % 10)}${baseTen(0, Math.floor(p2 / 10), p2 % 10)}</div>`, `Show ${p1} and ${p2} with blocks.`] : s <= 99 ? [baseTen(0, Math.floor(s / 10), s % 10), `Show ${s} with blocks.`] : null;
  return hint(q, [pic ? hp(pic[0], pic[1]) : null,
    hp(model, 'Draw a bar model. The “?” is what you need to find.'), hp('', `Write a number sentence: ${eq}`)]);
});
/* 2.OA.A.1 two-step stories within 100: join then separate (or two separations), and compare-then-join. Tag one-step answers. */
const gStory2 = (max) => W(() => {
  max = max || 99; const P = pick(NAMES), th = pick(THINGS)[0], k = L(0, ri(0, 1), riU(1, 2));
  if (k === 2) { const a = riU(12, Math.round(max * .4)), d = riU(5, 20); return mis(Q(`${P} has ${a} ${th}. ${pick(NAMES.filter(x => x !== P))} has ${d} more ${th} than ${P}. How many ${th} do they have in all? {_}`, '', a + a + d, null, `First: ${a} + ${d} = ${a + d}. Then: ${a} + ${a + d} = ${2 * a + d}.`, { say: `${P} has ${a} ${th}. A friend has ${d} more than ${P}. How many do they have in all?`, sty: '2step' }), [[a + d, 'one-step', `${a + d} is how many the friend has. Now add ${P}'s ${a} too.`]]); }
  let a, b, c, g = 0; do { a = riU(L(10, 20, 40), Math.round(max * .7)); b = riU(5, L(20, 30, 45)); c = riU(5, L(20, 30, 45)); g++; } while (g < 200 && (a + b > max || a + b - c < 1 || (k === 1 && a - b - c < 1)));
  if (k === 0) return mis(hint(Q(`${P} has ${a} ${th}. ${P} gets ${b} more, then gives ${c} away. How many ${th} does ${P} have now? {_}`, _lv === 1 ? openLine(a, [b]) : '', a + b - c, null, `${a} + ${b} = ${a + b}. ${a + b} ${MINUS} ${c} = ${a + b - c}.`, { say: `${P} has ${a} ${th}. ${P} gets ${b} more, then gives ${c} away. How many does ${P} have now?`, sty: '2step' }),
    [null, hp(barModel('?', [a, b]), 'Step 1: how many after getting more?'), hp('', `${a} + ${b} = ?, then take away ${c}.`)]), [[a + b, 'one-step', `${a + b} is after the first step. ${P} also gives ${c} away.`], [a - b - c, 'op-swap', `${P} gets ${b} more first, so add ${b}, then subtract ${c}.`]]);
  return mis(hint(Q(`There are ${a} kids on the bus. At one stop ${b} get off. At the next stop ${c} more get off. How many kids are on the bus now? {_}`, '', a - b - c, null, `${a} ${MINUS} ${b} = ${a - b}. ${a - b} ${MINUS} ${c} = ${a - b - c}.`, { say: `There are ${a} kids on the bus. At one stop ${b} get off. At the next stop ${c} more get off. How many kids are on the bus now?`, sty: '2step' }),
    [null, hp(openLine(a, [b, c], true), 'Two jumps back.'), hp('', `${a} ${MINUS} ${b} ${MINUS} ${c} = ?`)]), [[a - b, 'one-step', `${a - b} is after the first stop. ${c} more kids get off after that.`], [a - b + c, 'op-swap', `At both stops kids get off, so subtract both times.`]]);
});
/* place-value stories (1.NBT.B.2, 2.NBT.A.1, K.NBT.A.1): packs of 10 (or 100) and some loose ones */
const gStoryPV = big => W(() => {
  const P = pick(NAMES), c = pick([['crayons', 'box'], ['pencils', 'pack'], ['stickers', 'sheet'], ['marbles', 'bag'], ['beads', 'bag']]), u = big === 100 ? 100 : 10;
  if (big === 'teen') { const e = riU(1, 9); if (_lv === 3 || (_lv === 2 && rnd() < .5)) return mis(Q(`${P} has ${10 + e} ${c[0]}. 10 of them fit in a ${c[1]}. How many ${c[0]} are not in the ${c[1]}? {_}`, '', e, null, `${10 + e} is 10 and ${e} more.`, { say: `${P} has ${10 + e} ${c[0]}. 10 fit in a ${c[1]}. How many are not in the ${c[1]}?` }), [[10 + e + 10, 'op-swap', `The ${c[1]} holds 10 of the ${10 + e}. Find the rest: ${10 + e} is 10 and how many more?`]]); return Q(`${P} has a ${c[1]} of 10 ${c[0]} and ${e} more ${c[0]}. How many ${c[0]} does ${P} have? {_}`, _lv === 1 ? `<div class="two">${tenFrame(10)}${tenFrame(e)}</div>` : '', 10 + e, null, `10 and ${e} make ${10 + e}.`, { say: `${P} has a ${c[1]} of 10 ${c[0]} and ${e} more. How many does ${P} have?` }); }
  const t = riU(1, u === 100 ? 9 : 9), o = riU(0, u === 100 ? 99 : 9), n = t * u + o, k = L(0, ri(0, 1), 1);
  if (k === 0) return mis(Q(`${P} has ${t} ${c[1]}${t > 1 ? (c[1] === 'box' ? 'es' : 's') : ''} of ${u} ${c[0]} and ${o} loose ${c[0]}. How many ${c[0]} is that in all? {_}`, _lv === 1 && u === 10 ? baseTen(0, t, o) : '', n, null, `${t} ${u === 100 ? 'hundreds' : 'tens'} and ${o} ones: ${t * u} + ${o} = ${n}.`, { say: `${P} has ${t} ${c[1]}s of ${u} ${c[0]} and ${o} loose ${c[0]}. How many in all?` }), [[t + o, 'tens-as-ones', `Each ${c[1]} holds ${u}, not 1. Count the ${c[1]}s by ${u}s.`]]);
  const m = u === 10 ? riU(L(12, 12, 40), 99) : riU(L(120, 120, 400), 999);
  return mis(Q(`${P} has ${m} ${c[0]}. ${P} puts them in ${c[1]}${c[1] === 'box' ? 'es' : 's'} of ${u}. How many full ${c[1]}${c[1] === 'box' ? 'es' : 's'} can ${P} make? {_}`, '', Math.floor(m / u), null, `${m} has ${Math.floor(m / u)} ${u === 10 ? 'tens' : 'hundreds'}, so ${Math.floor(m / u)} full ${c[1]}${c[1] === 'box' ? 'es' : 's'} and ${m % u} left over.`, { say: `${P} has ${m} ${c[0]} and puts them in groups of ${u}. How many full groups?` }), [[m % 10, 'tens-ones-mixup', `${m % 10} is the ones digit, the left-over ${c[0]}. Count the ${u === 10 ? 'tens' : 'hundreds'}.`]]);
});
/* compare numbers in a story (1.NBT.B.3, 2.NBT.A.4) */
const gStoryCmp = (lo, hi) => W(() => {
  const [P, R] = shuf(NAMES), th = pick(THINGS)[0], a = ri(lo, hi); let b = ri(lo, hi); while (b === a) b = ri(lo, hi);
  const more = rnd() < .5, ans = (more ? a > b : a < b) ? P : R;
  return mis(Q(`${P} has ${a} ${th}. ${R} has ${b} ${th}. Who has <b>${more ? 'more' : 'fewer'}</b> ${th}?`, '', ans, [P, R], `${Math.max(a, b)} is greater than ${Math.min(a, b)}${hi > 99 ? ': compare the hundreds, then the tens' : ': compare the tens first'}.`, { say: `${P} has ${a} ${th}. ${R} has ${b} ${th}. Who has ${more ? 'more' : 'fewer'}?` }), []);
});
/* tens stories for mental math (1.NBT.C.5, 2.NBT.B.8): 10 more / 10 less, add or take away tens */
const gStoryTens = (sub, hi, hardHi) => W(() => {
  const P = pick(NAMES), hiN = _lv === 3 && hardHi ? hardHi : hi || 99;
  if (_lv === 3 && hardHi && rnd() < .7) { const t = pick([10, 100]), b = riU(sub ? 100 + t : 110, sub ? hardHi : hardHi - t); return mis(Q(sub ? `${P} has ${b} points in a game. ${P} loses ${t} points. How many points does ${P} have now? {_}` : `${P} has ${b} points in a game. ${P} wins ${t} more points. How many points does ${P} have now? {_}`, '', sub ? b - t : b + t, null, `${t} ${sub ? 'less' : 'more'} changes the ${t === 10 ? 'tens' : 'hundreds'} digit by 1.`, { say: `${P} has ${b} points and ${sub ? 'loses' : 'wins'} ${t}. How many points now?` }), [[sub ? b - t / 10 : b + t / 10, 'wrong-place', `${t} is 1 ${t === 10 ? 'ten' : 'hundred'}, so change the ${t === 10 ? 'tens' : 'hundreds'} digit.`]]); }
  if (rnd() < .5) { const pg = ri(11, hiN - 10 * L(1, 1, 3)), t = 10 * L(1, ri(1, 2), riU(2, 3)), b = sub ? pg + t : pg; return mis(Q(sub ? `${P} is on page ${b} of a book. ${P} goes back ${t} pages. What page is ${P} on now? {_}` : `${P} is on page ${b} of a book. ${P} reads ${t} more pages. What page is ${P} on now? {_}`, '', sub ? b - t : b + t, null, `${t / 10} ten${t > 10 ? 's' : ''} ${sub ? 'less' : 'more'}: the tens digit changes by ${t / 10}.`, { say: `${P} is on page ${b}. ${P} ${sub ? 'goes back' : 'reads'} ${t} ${sub ? '' : 'more '}pages. What page now?` }), [[sub ? b - t / 10 : b + t / 10, 'wrong-place', `${t} pages is ${t / 10} ten${t > 10 ? 's' : ''}, so change the tens digit.`]]); }
  const a = 10 * ri(2, 9), b = 10 * ri(1, sub ? a / 10 - 1 : Math.max(1, Math.min(9, 10 - a / 10))), th = pick(THINGS)[0];
  if (!sub && a + b > 100) return gStoryTens(true, hi, hardHi)();
  return Q(sub ? `${P} has ${a} ${th}. ${P} gives ${b} ${th} to a friend. How many ${th} are left? {_}` : `${P} has ${a} ${th}. ${P} gets ${b} more ${th}. How many ${th} does ${P} have now? {_}`, '', sub ? a - b : a + b, null, `${a / 10} tens ${sub ? MINUS : '+'} ${b / 10} tens = ${(sub ? a - b : a + b) / 10} tens.`, { say: `${P} has ${a} ${th} and ${sub ? 'gives away' : 'gets'} ${b}. How many now?` });
});
/* equal groups and even/odd stories (2.OA.C.3–4) */
const gStoryGroups = () => {
  const P = pick(NAMES);
  if (rnd() < .4) { const n = ri(L(4, 6, 11), L(10, 20, 20)); return Q(`${P} has ${n} socks. Can ${P} put all of them in pairs with none left over?`, '', n % 2 ? 'no' : 'yes', ['yes', 'no'], n % 2 ? `${n} is odd: ${Math.floor(n / 2)} pairs and 1 left over.` : `${n} is even: ${n / 2} pairs, none left over.`, { say: `${P} has ${n} socks. Can ${P} put them all in pairs with none left over?` }); }
  const r = ri(2, L(3, 4, 5)), c = ri(2, 5), th = pick([['chairs', 'rows'], ['plants', 'rows'], ['cupcakes', 'rows'], ['stamps', 'rows']]);
  return mis(Q(`${P} puts ${th[0]} in ${r} ${th[1]}. There are ${c} ${th[0]} in each row. How many ${th[0]} are there in all? {_}`, _lv === 1 ? array(r, c) : '', r * c, null, `Add the rows: ${Array(r).fill(c).join(' + ')} = ${r * c}.`, { say: `${P} puts ${th[0]} in ${r} rows with ${c} in each row. How many in all?` }), [[r + c, 'mul-as-add', `There are ${r} rows with ${c} in each. Add ${c} ${r} times.`]]);
};
/* money stories (2.MD.C.8): spend, save, how much more, coins in a story */
const gStoryMoney = () => {
  const P = pick(NAMES), it = pick(['a pencil', 'a sticker', 'a toy car', 'a ball', 'a book', 'a yo-yo']), k = L(ri(0, 1), ri(0, 3), riU(1, 3));
  if (k === 0) { const q = ri(0, 2), d = ri(1, 3), n = ri(0, 2), tot = 25 * q + 10 * d + 5 * n; return mis(Q(`${P} has ${q ? q + ' quarter' + (q > 1 ? 's, ' : ', ') : ''}${d} dime${d > 1 ? 's' : ''}${n ? ' and ' + n + ' nickel' + (n > 1 ? 's' : '') : ''}. How many cents does ${P} have? {_}¢`, _lv === 1 ? coins([...Array(q).fill('Q'), ...Array(d).fill('D'), ...Array(n).fill('N')]) : '', tot, null, `Count the biggest coins first: ${tot}¢.`, { say: `${P} has ${q} quarters, ${d} dimes and ${n} nickels. How many cents?` }), [[q + d + n, 'coins-counted', 'Add the value of each coin, not the number of coins.']]); }
  const have = 5 * riU(L(4, 8, 10), L(12, 19, 19)), cost = 5 * riU(2, have / 5 - 1);
  if (k === 1) return mis(Q(`${P} has ${have}¢. ${P} buys ${it} for ${cost}¢. How much money does ${P} have left? {_}¢`, '', have - cost, null, `${have} ${MINUS} ${cost} = ${have - cost}¢.`, { say: `${P} has ${have} cents and buys ${it} for ${cost} cents. How much is left?` }), [[have + cost, 'op-swap', 'Spending money leaves less, so subtract.']].concat(misSub(have, cost)));
  if (k === 2) return mis(Q(`${it[0].toUpperCase() + it.slice(1)} costs ${have}¢. ${P} has ${cost}¢. How much more money does ${P} need? {_}¢`, '', have - cost, null, `Count up from ${cost}¢ to ${have}¢: ${have - cost}¢.`, { say: `${it} costs ${have} cents. ${P} has ${cost} cents. How much more does ${P} need?` }), [[have + cost, 'op-swap', '“How much more” asks for the difference, so subtract.']]);
  const d1 = riU(1, 5), d5 = riU(1, 3); return Q(`${P} has ${d5} five-dollar bill${d5 > 1 ? 's' : ''} and ${d1} one-dollar bill${d1 > 1 ? 's' : ''}. How many dollars does ${P} have? \${_}`, '', 5 * d5 + d1, null, `${d5} × $5 = $${5 * d5}, plus $${d1} = $${5 * d5 + d1}.`, { say: `${P} has ${d5} five-dollar bills and ${d1} one-dollar bills. How many dollars?` });
};
/* three-digit stories (2.NBT.B.7) */
const gStory3 = () => {
  const P = pick(NAMES), sub = rnd() < .5, [th, gets, uses] = pick([['points', 'wins', 'loses'], ['stickers', 'gets', 'uses'], ['beads', 'gets', 'uses'], ['pennies', 'saves', 'spends']]);
  let a, b; if (sub) { a = riU(L(200, 300, 500), L(700, 800, 999)); b = riU(L(100, 110, 150), a - 50); if (_lv === 1) b = 100 * Math.floor(b / 100) + Math.min(b % 10, a % 10); } else { a = riU(L(100, 150, 300), L(500, 600, 700)); b = riU(100, L(800, 850, 999) - a); if (_lv === 1) b = 100 * Math.floor(b / 100); }
  return mis(Q(sub ? `${P} has ${a} ${th}. ${P} ${uses} ${b} ${th}. How many ${th} does ${P} have left? {_}` : `${P} has ${a} ${th}. ${P} ${gets} ${b} more ${th}. How many ${th} does ${P} have now? {_}`, '', sub ? a - b : a + b, null, `${sub ? `${a} ${MINUS} ${b}` : `${a} + ${b}`} = ${sub ? a - b : a + b}. Work hundreds, tens, then ones.`, { say: `${P} has ${a} ${th} and ${sub ? uses : gets} ${b}. How many now?` }), sub ? misSub(a, b) : misAdd(a, b));
};
/* count-on story (K.CC.A.2, 1.NBT.A.1) */
const gStoryCount = hi => W(() => {
  const P = pick(NAMES), a = ri(Math.round(hi * .3), hi - 10), b = L(ri(2, 3), ri(2, 5), riU(5, 9));
  return mis(Q(`${P} counts ${a} jumps with a jump rope. Then ${P} does ${b} more jumps. What number does ${P} count to? {_}`, '', a + b, null, `Count on ${b} from ${a}: ${Array.from({ length: b }, (_, i) => a + i + 1).join(', ')}.`, { say: `${P} counts ${a} jumps, then ${b} more. What number does ${P} count to?` }), [[a + b - 1, 'count-start', `Start at ${a} and count ${b} more numbers after it.`]]);
});

export { W, n1, CTX, KINDS, PT_THINGS, nn, STORY_LV, STORY_K, FAM, STORY_TYPES, gStory, gStory2, gStoryPV, gStoryCmp, gStoryTens, gStoryGroups, gStoryMoney, gStory3, gStoryCount };
