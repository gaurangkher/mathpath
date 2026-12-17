#!/usr/bin/env node
/* MathPath content audit: generates many practice rounds for every topic at Easy, Medium and Hard
   and measures what children actually see.

   Per topic and level it reports:
     size      median and 90th-percentile of the largest number in the prompt (a proxy for difficulty)
     distinct  distinct questions out of ROUNDS x 10 generated (see factKey: the same fact with a different
               picture counts once; a + b and b + a count once)
     repAns    average number of questions per 10-question round whose answer repeats an earlier one
     dupFact   rounds (out of ROUNDS) that contain the same fact twice
     word      share of word problems (a named person or real-world context, 9+ words)

   Checks (with --check, exit code 1 if any error):
     ERROR  hard-not-harder  numeric topic whose Hard median size is not above Medium (MPA-44)
     ERROR  hard-same-range  numeric topic whose Hard 90th-percentile size is not above Medium: Hard only leans
                             toward the top of the same range instead of reaching further (MPA-44)
                             Both pass when Hard is harder by structure: within-20 facts written a + b / a − b
                             bridge ten in at least 60% of Hard facts and 20+ points more often than at Medium.
                             hard-same-range also passes when the topic has a cap (its standard tops out, e.g.
                             K within 10) and Hard reaches it.
     ERROR  implicit-level   a K-5 question type still draws a number with the old lean toward one end of one shared range
                             (ri on a wide range) instead of saying what Easy and Hard mean: use rl, band, lpick, pair or diff (MPA-44)
     ERROR  g1-bridge        Grade 1 topic with 20+ Hard facts within 20 where under 60% bridge ten (MPA-44)
     ERROR  duplicate-fact   a round contains the same fact twice (MPA-45)
     ERROR  answer-cap       a round has 3+ questions with the same answer, in a topic with 5+ possible answers (MPA-45)
     WARN   small-pool       numeric topic with fewer than 100 distinct questions at a level (MPA-45)
     ERROR  few-word         K-2 operations topic (OA/NBT) or G2 money/measurement topic (2.MD.B.5, 2.MD.C.8) with a round
                             under 25% word problems, at any level (MPA-48)
     ERROR  no-strategy      G1 Topics 5-6 or G2 Topics 2, 3, 6-9 without a named-strategy question in every round (MPA-46)
     ERROR  few-word (G3-5)  Grades 3-5 operations topic (MP.OPS35) with a round under 20% word problems (MPA-49)
     ERROR  two-step         a grade 3-5 whose Hard rounds never show a two-step word problem (MPA-49)
     ERROR  remainder        Grade 4 or 5 without remainder-interpretation word problems (MPA-49)
     ERROR  no-activity      MPA-40 pilot topic (MP.ACT_TOPICS) with a round that has no activity-style question (q.ty:
                             match the model, spot the mistake, show it two ways)
     ERROR  no-hands-on      MPA-21 pilot topic (MP.IA_TOPICS) with a round that has no hands-on question (q.ia: drag to order or sort,
                             number-line placement, build a number, build it with counters or fraction pieces), or a hands-on question whose own answer does not score as right
     ERROR  level-split      MPA-22 topic (MP.LEVEL_TOPICS: shapes, clocks, money, fractions of shapes) whose levels are not clearly
                             apart: more than 20% of Hard questions are facts that also appear at Easy, under 50% of Hard questions
                             use a harder variant (q.x: turned or stretched shape, NOT question, near distractors, two steps…), or
                             any Easy question does. These topics are checked this way instead of by number size, which cannot see
                             a turned shape or a mixed-up row of coins.
     ERROR  story-types      a Common Core add/subtract problem type (CCSS Table 1) never appears in Grades 1-2, or Hard
                             rounds in Grades 1-2 never show start-unknown or compare bigger/smaller-unknown problems (MPA-48)

   "Size" is a rough proxy: it sees numbers in the prompt text only, not structure (bridging ten, regrouping,
   start-unknown) or numbers drawn in pictures. A topic passing the size checks is not proof that Hard is hard.

   Usage:  node scripts/content_audit.js [--check] [--md] [--json FILE] [--grade 1] [--rounds 40]
   Needs only Node.js (no packages). Deterministic: the same code always gives the same report. */
'use strict';
const path = require('path'), fs = require('fs');

const args = process.argv.slice(2);
const flag = f => args.includes(f);
const opt = (f, d) => { const i = args.indexOf(f); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const ROUNDS = +opt('--rounds', 40), ONLY = opt('--grade', null), PER = 10;

const ROOT = path.resolve(__dirname, '..');
globalThis.window = globalThis;
require(path.join(ROOT, 'curriculum.js'));
require(path.join(ROOT, 'curriculum35.js'));
require(path.join(ROOT, 'qtypes.js'));
require(path.join(ROOT, 'variety.js'));
require(path.join(ROOT, 'interact.js'));
const MP = globalThis.MP;

const NAMES = ['Mia', 'Leo', 'Ava', 'Sam', 'Zoe', 'Ben', 'Ivy', 'Max', 'Nora', 'Eli'];
const text = s => String(s).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const isWord = q => {
  const t = text(q.t);
  return t.split(' ').length >= 9 && (NAMES.some(n => new RegExp('\\b' + n + '\\b').test(t)) ||
    /\b(There are|There is|bag|box|pack|class|garden|store|tank|jug|bottle|rope|ribbon|team|bus|farm|pond|park|tree|page|points)/i.test(t));
};
/* the fact behind a question, so that a repeat is caught even when it looks different:
   prompt text + answer + picture, with each distinct emoji renamed a, b, c… in order of first appearance, so
   counts and arrangement in a picture still matter but which emoji was drawn does not. 9 + 1 drawn with apples and with stars is one fact,
   and so are 3 + 7 and 7 + 3 (a + b is sorted); two different rectangles under "Find the area." are not. */
const EMOJI = /\p{Extended_Pictographic}(\u{FE0F}|\u{200D}\p{Extended_Pictographic})*/gu;
const factKey = q => {
  const t = text(q.t), m = t.match(/^(\d+) \+ (\d+) = \{_\}$/);
  const base = m ? [+m[1], +m[2]].sort((a, b) => a - b).join(' + ') + ' = {_}' : t;
  const ids = new Map(), pic = String(q.v || '').replace(EMOJI, e => { if (!ids.has(e)) ids.set(e, String.fromCharCode(97 + ids.size)); return ids.get(e); });
  const ans = String(q.a).replace(EMOJI, e => ids.get(e) || e);
  return base + ' => ' + ans + ' | ' + pic;
};
/* MPA-44: a fact within 20 written as a + b or a − b (also with a blank), and whether it bridges ten:
   8 + 5 (ones make 10 or more), 13 − 5 (not enough ones). Size cannot see this, so the level checks also use it. */
const bridge = q => {
  const t = text(q.t), A = +q.a, m = t.match(/^(\d+|\{_\}) ([+−]) (\d+|\{_\})(?: \+ (\d+))? = (\d+|\{_\})$/);
  if (!m || m[4]) return null;
  let [, x, op, y, , z] = m; const v = s => s === '{_}' ? A : +s; x = v(x); y = v(y); z = v(z);
  if (op === '+') return z <= 20 ? x < 10 && y < 10 && x + y > 10 : null;
  return x <= 20 ? x > 10 && y < 10 && x % 10 < y : null;
};
const nums = q => (text(q.t).match(/\d[\d,]*\.?\d*/g) || []).map(x => +x.replace(/,/g, '')).filter(isFinite);
const median = a => a.length ? a[Math.floor(a.length / 2)] : 0;
const OPS = /\.(OA|NBT)\./, MONEY_LEN = /2\.MD\.(B\.5|C\.8)/;
const storyTypes = { all: new Set(), hard: new Set() };
/* MPA-46: topics that must have a named-strategy question in every round */
const STRAT_REQ = ['g1_5', 'g1_6', 'g2_2', 'g2_3', 'g2_6', 'g2_7', 'g2_8', 'g2_9'];
/* MPA-49: Grades 3-5 operations topics need 20%+ word problems per round; Hard shows two-step problems in every grade;
   Grades 4 and 5 interpret remainders */
const OPS35 = MP.OPS35 || [], twoStep = {}, remainder = new Set();

const LV = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };
/* MPA-22: topics whose levels are told apart by structure (q.x) rather than number size */
const SPLIT = MP.LEVEL_TOPICS || [];
const topics = MP.T.filter(t => !ONLY || t.g === ONLY);
const rows = [], issues = [];

for (const t of topics) {
  const r = { grade: t.g, id: t.id, name: t.name, std: t.std, levels: {} };
  for (const lv of [1, 2, 3]) {
    const sizes = [], distinct = new Set(), allAns = new Set(), keyList = []; let xq = 0, minIa = PER, iaBad = 0, iaBadEx = '', minAct = PER, minStrat = PER, minWord = PER, word = 0, n = 0, repAns = 0, dupRounds = 0, facts = 0, bridged = 0, ansCap = 0;
    for (let s = 0; s < ROUNDS; s++) {
      const qs = MP.makeSet([t.id], PER, 1000 + s * 7 + lv, lv), keys = new Set(), ans = new Set(), ansN = {}; let dup = false, rw = 0, rs = 0, ra = 0, ri = 0;
      for (const q of qs) {
        n++; if (isWord(q)) { word++; rw++; }
        if (q.st) rs++;
        if (q.ty) ra++;
        if (q.ia) { ri++; if (!(MP.IA && MP.IA.check(q, MP.IA.ansValue(q)))) { iaBad++; iaBadEx = q.t; } }
        if (q.sty === '2step') twoStep[t.g + lv] = true;
        if (q.sty === 'rem') remainder.add(t.g);
        if (q.sty && (t.g === '1' || t.g === '2')) { storyTypes.all.add(q.sty); if (lv === 3) storyTypes.hard.add(q.sty); }
        const br = bridge(q); if (br !== null) { facts++; if (br) bridged++; }
        ansN[q.a] = (ansN[q.a] || 0) + 1; allAns.add(q.a);
        /* MPA-21: hands-on questions get harder by scaffolding (fewer labels, more cards, a trade), not number size, so they stay out of the size check */
        const ns = nums(q); if (!q.ia) sizes.push(ns.length ? Math.max(...ns) : 0);
        const k = factKey(q); distinct.add(k); keyList.push(k); if (q.x) xq++;
        if (keys.has(k)) dup = true; keys.add(k);
        if (ans.has(q.a)) repAns++; ans.add(q.a);
      }
      if (dup) dupRounds++;
      minWord = Math.min(minWord, rw); minStrat = Math.min(minStrat, rs); minAct = Math.min(minAct, ra); minIa = Math.min(minIa, ri);
      if (Math.max(...Object.values(ansN)) > 2) ansCap++;
    }
    sizes.sort((a, b) => a - b);
    r.levels[lv] = { med: median(sizes), p90: sizes[Math.floor(sizes.length * 0.9)] || 0, distinct: distinct.size, of: n,
      repAns: +(repAns / ROUNDS).toFixed(1), dupFact: dupRounds, ansCap, word: Math.round(100 * word / n), minWord: Math.round(100 * minWord / PER), minStrat, minAct, minIa, iaBad, iaBadEx,
      distinctAns: allAns.size, facts, bridge: facts ? Math.round(100 * bridged / facts) : null, x: Math.round(100 * xq / n), keys: keyList, keySet: distinct };
  }
  const L = r.levels, split = SPLIT.includes(t.id), numeric = L[2].med >= 5 && !split;
  if (split) {
    const ov = Math.round(100 * L[3].keys.filter(k => L[1].keySet.has(k)).length / L[3].keys.length);
    r.split = { overlap: ov, easyX: L[1].x, medX: L[2].x, hardX: L[3].x };
    if (ov > 20) issues.push(['ERROR', 'level-split', t, `${ov}% of Hard questions also appear at Easy (max 20%)`]);
    if (L[3].x < 50) issues.push(['ERROR', 'level-split', t, `only ${L[3].x}% of Hard questions use a harder variant (need 50%)`]);
    if (L[1].x > 0) issues.push(['ERROR', 'level-split', t, `${L[1].x}% of Easy questions use a Hard variant (need 0%)`]);
  }
  for (const lv of [1, 2, 3]) { delete L[lv].keys; delete L[lv].keySet; }
  r.numeric = numeric;
  /* Hard can be harder by structure: within-20 facts that bridge ten, at least 60% of them and 20 points more than Medium */
  const within20 = L[3].facts >= 20, byStructure = within20 && L[3].bridge >= 60 && L[3].bridge >= (L[2].bridge || 0) + 20;
  const capped = t.cap && L[3].p90 >= Math.round(t.cap * .9);   /* the standard caps the range (e.g. K within 10) and Hard reaches 90% of it */
  r.byStructure = byStructure;
  if (numeric && L[3].med <= L[2].med && !byStructure) issues.push(['ERROR', 'hard-not-harder', t, `Hard median ${L[3].med} ≤ Medium median ${L[2].med}`]);
  else if (numeric && L[3].p90 <= L[2].p90 && !byStructure && !capped) issues.push(['ERROR', 'hard-same-range', t, `Hard never goes beyond Medium's range (p90 ${L[3].p90} ≤ ${L[2].p90})`]);
  if (MP.skews) t.gens.forEach((f, gi) => {
    const before = MP.skews(); for (const lv of [1, 3]) for (let s = 0; s < 25; s++) MP.makeOne(t.id, gi, 4000 + s * 11, lv);
    if (MP.skews() > before) issues.push(['ERROR', 'implicit-level', t, `question type ${gi} has no level ranges of its own`]);
  });
  if (t.g === '1' && within20 && L[3].bridge < 60) issues.push(['ERROR', 'g1-bridge', t, `only ${L[3].bridge}% of Hard facts within 20 bridge ten (need 60%)`]);
  for (const lv of [1, 2, 3]) if (L[lv].ansCap && L[lv].distinctAns >= 5) issues.push(['ERROR', 'answer-cap', t, `${LV[lv]}: ${L[lv].ansCap}/${ROUNDS} rounds have 3+ questions with the same answer`]);
  for (const lv of [1, 2, 3]) if (L[lv].dupFact) issues.push(['ERROR', 'duplicate-fact', t, `${LV[lv]}: ${L[lv].dupFact}/${ROUNDS} rounds repeat a fact`]);
  if (numeric) for (const lv of [1, 2, 3]) if (L[lv].distinct < 100) issues.push(['WARN', 'small-pool', t, `${LV[lv]}: only ${L[lv].distinct} distinct questions in ${L[lv].of}`]);
  if ((['K', '1', '2'].includes(t.g) && OPS.test(t.std)) || (t.g === '2' && MONEY_LEN.test(t.std)))
    for (const lv of [1, 2, 3]) if (L[lv].minWord < 25) issues.push(['ERROR', 'few-word', t, `${LV[lv]}: a round has only ${L[lv].minWord}% word problems (need 25%)`]);
  if (OPS35.includes(t.id)) for (const lv of [1, 2, 3]) if (L[lv].minWord < 20) issues.push(['ERROR', 'few-word', t, `${LV[lv]}: a round has only ${L[lv].minWord}% word problems (need 20%)`]);
  if (t.s) for (const lv of [1, 2, 3]) if (!L[lv].minStrat) issues.push(['ERROR', 'no-strategy', t, `${LV[lv]}: a round has no strategy question`]);
  if ((MP.IA_TOPICS || []).includes(t.id)) for (const lv of [1, 2, 3]) {
    if (!L[lv].minIa) issues.push(['ERROR', 'no-hands-on', t, `${LV[lv]}: a round has no hands-on question`]);
    if (L[lv].iaBad) issues.push(['ERROR', 'no-hands-on', t, `${LV[lv]}: ${L[lv].iaBad} hands-on question(s) whose own answer does not score as right, e.g. ${L[lv].iaBadEx}`]);
  }
  if ((MP.ACT_TOPICS || []).includes(t.id)) for (const lv of [1, 2, 3]) if (!L[lv].minAct) issues.push(['ERROR', 'no-activity', t, `${LV[lv]}: a round has no activity-style question`]);
  if (STRAT_REQ.includes(t.id) && !t.s) issues.push(['ERROR', 'no-strategy', t, 'topic has no strategy question types']);
  rows.push(r);
}
for (const g of ['3', '4', '5']) if ((!ONLY || ONLY === g) && OPS35.length && !twoStep[g + 3]) issues.push(['ERROR', 'two-step', { id: 'G' + g, name: 'word problems' }, 'Hard never shows a two-step word problem']);
for (const g of ['4', '5']) if ((!ONLY || ONLY === g) && OPS35.length && !remainder.has(g)) issues.push(['ERROR', 'remainder', { id: 'G' + g, name: 'word problems' }, 'no remainder-interpretation word problems']);

/* MPA-48: all 15 CCSS Table 1 situation types reachable in Grades 1-2, and Hard shows the hardest ones */
if (!ONLY || ONLY === '1' || ONLY === '2') {
  const miss = (MP.STORY_TYPES || []).filter(x => !storyTypes.all.has(x)), dummy = { id: 'G1-2', name: 'word problems' };
  if (miss.length) issues.push(['ERROR', 'story-types', dummy, `problem types never shown: ${miss.join(', ')}`]);
  const hardNeed = [['addS', 'takeS'], ['cmpBm', 'cmpBf'], ['cmpSm', 'cmpSf']].filter(g => !g.some(x => storyTypes.hard.has(x)));
  if (hardNeed.length) issues.push(['ERROR', 'story-types', dummy, `Hard never shows: ${hardNeed.map(g => g.join('/')).join(', ')}`]);
}

/* ---------- report ---------- */
const lvCols = (r, k) => [1, 2, 3].map(l => r.levels[l][k]).join(' / ');
let out = '';
if (flag('--md')) {
  out += `# MathPath content audit\n\n${ROUNDS} rounds × ${PER} questions per topic and level. Columns show Easy / Medium / Hard.\n\n`;
  let g = null;
  for (const r of rows) {
    if (r.grade !== g) { g = r.grade; out += `\n## Grade ${g}\n\n| Topic | Size (median) | Size (p90) | Distinct | Repeated answers / round | Word % |\n|---|---|---|---|---|---|\n`; }
    out += `| ${r.id} ${r.name} | ${lvCols(r, 'med')} | ${lvCols(r, 'p90')} | ${lvCols(r, 'distinct')} | ${lvCols(r, 'repAns')} | ${lvCols(r, 'word')} |\n`;
  }
  const sp = rows.filter(r => r.split);
  if (sp.length) {
    out += `\n## Level split (MPA-22)\n\nShare of Hard questions that also appear at Easy, and share of questions using a harder variant (q.x) at Easy / Medium / Hard.\n\n| Topic | Hard ∩ Easy | Harder variants E / M / H | Distinct E / M / H |\n|---|---|---|---|\n`;
    for (const r of sp) out += `| ${r.id} ${r.name} | ${r.split.overlap}% | ${r.split.easyX}% / ${r.split.medX}% / ${r.split.hardX}% | ${lvCols(r, 'distinct')} |\n`;
  }
  const errs = issues.filter(i => i[0] === 'ERROR'), warns = issues.filter(i => i[0] === 'WARN');
  out += `\n## Checks: ${errs.length} errors, ${warns.length} warnings\n\n`;
  for (const [lvl, code, t, msg] of issues) out += `- **${lvl}** \`${code}\` ${t.id} ${t.name}: ${msg}\n`;
} else {
  for (const r of rows) out += `${r.grade.padEnd(2)} ${r.id.padEnd(6)} ${r.name.slice(0, 40).padEnd(41)} size ${lvCols(r, 'med').padEnd(16)} distinct ${lvCols(r, 'distinct').padEnd(14)} repAns ${lvCols(r, 'repAns').padEnd(14)} word% ${lvCols(r, 'word')}\n`;
  out += '\n';
  for (const r of rows.filter(r => r.split)) out += `split ${r.id.padEnd(6)} ${r.name.slice(0, 40).padEnd(41)} Hard∩Easy ${String(r.split.overlap).padStart(3)}%   harder variants E/M/H ${r.split.easyX}% / ${r.split.medX}% / ${r.split.hardX}%\n`;
  if (rows.some(r => r.split)) out += '\n';
  for (const [lvl, code, t, msg] of issues) out += `${lvl.padEnd(5)} ${code.padEnd(16)} ${t.id.padEnd(6)} ${t.name}: ${msg}\n`;
  const e = issues.filter(i => i[0] === 'ERROR').length;
  out += `\n${e} errors, ${issues.length - e} warnings\n`;
}
process.stdout.write(out);
if (process.env.GITHUB_STEP_SUMMARY && flag('--md')) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, out);
const jf = opt('--json', null);
if (jf) fs.writeFileSync(jf, JSON.stringify({ rounds: ROUNDS, rows, issues: issues.map(([l, c, t, m]) => ({ level: l, code: c, topic: t.id, msg: m })) }, null, 1));
if (flag('--check') && issues.some(i => i[0] === 'ERROR')) process.exit(1);
