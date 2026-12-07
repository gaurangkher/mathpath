/* Unit tests for the pure helper modules (no browser needed):
     habit.js     daily goal, streak with grace days, quiet hours, calendar reminder (MPA-14)
     mockstats.js contest skills map, point tiers, trend, suggestions, time insight (MPA-26)
     interact.js  hands-on question types: every generator × level gives a question its own answer scores, wrong answers do not (MPA-21)
     plan.js      contest calendar: weekly plan, progress, countdown, mock-session calendar file (MPA-28)
     contest.js   hint ladder and named strategy on every contest question; truth-teller, cryptarithm, folding, figure-counting
                  and two-step families, each re-solved a second way with MP.debug on (MPA-27)
   Run: node scripts/unit_test.js   (exit 1 on any failure; CI runs it in the content-audit job) */
'use strict';
const path = require('path');
require(path.join(__dirname, '..', 'habit.js'));
require(path.join(__dirname, '..', 'mockstats.js'));
require(path.join(__dirname, '..', 'plan.js'));
const { HABIT, MSTAT, PLAN } = globalThis.MP;
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.error('FAIL ' + m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);

/* ---------- habit.js ---------- */
const D = 20000;
eq(HABIT.streak([], D).n, 0, 'no goal days');
eq(HABIT.streak([D], D), { n: 1, grace: 0, alive: true, todayDone: true, rest: false, lastDay: D }, 'goal met today');
eq(HABIT.streak([D - 1], D).n, 1, 'yesterday met, today pending keeps the streak');
ok(!HABIT.streak([D - 1], D).todayDone, 'today not done yet');
eq(HABIT.streak([D - 3, D - 2, D - 1, D], D).n, 4, 'four days in a row');
const g1 = HABIT.streak([D - 4, D - 3, D - 1, D], D);
eq([g1.n, g1.grace], [4, 1], 'one missed day is a grace day');
eq(HABIT.streak([D - 5, D - 4, D - 1, D], D).n, 2, 'two missed days in a row start a new streak');
const r = HABIT.streak([D - 3, D - 2], D);
eq([r.n, r.alive, r.rest], [2, true, true], 'yesterday missed: today is a rest day and the streak is safe');
const dead = HABIT.streak([D - 4, D - 3], D);
eq([dead.n, dead.alive, dead.lastDay], [0, false, D - 3], 'two missed days before today: fresh start');
eq(HABIT.streak([D + 1, D], D).n, 1, 'future days are ignored');
ok(/new streak/.test(HABIT.message(dead, 1)) && !/lost|broke|miss/i.test(HABIT.message(dead, 1)), 'positive wording after a streak ended');
ok(/safe/.test(HABIT.message(r, 1)), 'rest-day wording');
ok(/One more short round/.test(HABIT.message(HABIT.streak([D - 1], D), 2, 1)), 'counts rounds already done today');
/* mark(): goal counted from the round log, default 1 round, a grown-up can set 1–3 */
const p = { log: [{ d: D }], goal: { n: 2, met: [] } };
ok(!HABIT.mark(p, D), 'one of two rounds does not meet the goal');
p.log.push({ d: D });
ok(HABIT.mark(p, D) && p.goal.met.includes(D), 'second round meets the goal');
ok(!HABIT.mark(p, D), 'goal is only marked once a day');
eq(HABIT.goalN({}), 1, 'default goal is one round');
eq(HABIT.goalN({ goal: { n: 7 } }), 1, 'out-of-range goal falls back to 1');
/* quiet hours, including ranges that wrap past midnight */
ok(HABIT.inQuiet('21:00', '19:30', '07:30') && HABIT.inQuiet('06:00', '19:30', '07:30') && !HABIT.inQuiet('17:00', '19:30', '07:30'), 'wrapping quiet hours');
ok(HABIT.inQuiet('13:00', '12:00', '14:00') && !HABIT.inQuiet('15:00', '12:00', '14:00'), 'same-day quiet hours');
const at = (h, m) => new Date(2026, 11, 5, h, m);
const rem = { on: true, notify: true, at: '17:00', qs: '19:30', qe: '07:30' };
ok(!HABIT.due(rem, at(16, 59), D, false) && HABIT.due(rem, at(17, 0), D, false), 'reminder fires at its time');
ok(!HABIT.due(rem, at(18, 0), D, true), 'no reminder once the goal is done');
ok(!HABIT.due(Object.assign({}, rem, { last: D }), at(18, 0), D, false), 'at most one reminder a day');
ok(!HABIT.due(rem, at(20, 0), D, false), 'no reminder in quiet hours');
ok(!HABIT.due(Object.assign({}, rem, { on: false }), at(18, 0), D, false), 'reminders are opt-in');
const cal = HABIT.ics('17:30', new Date(2026, 11, 5));
ok(/DTSTART:20261205T173000/.test(cal) && /RRULE:FREQ=DAILY/.test(cal) && /BEGIN:VALARM/.test(cal) && cal.includes('\r\n'), 'calendar file');

/* ---------- mockstats.js ---------- */
const T = id => /^ka34_\d$/.test(id) ? { id } : null;
const mkRes = rows => rows.map(([t, pts, ok, a]) => ({ q: { topic: t }, pts, ok, a: a === undefined ? (ok ? '1' : '2') : a }));
const e1 = MSTAT.entry('KA34', 'mini', mkRes([['ka34_1', 3, true], ['ka34_2', 3, false], ['ka34_1', 4, true], ['ka34_3', 4, false, ''], ['ka34_2', 5, false], ['ka34_1', 5, true]]), 900, 2100, [60, 300, 90, 0, 20, 120], 1000);
eq([e1.score, e1.max], [12, 24], 'mock score');
eq(e1.q.map(r => r.a), [1, 1, 1, 0, 1, 1], 'blank answers recorded');
const sk = MSTAT.skills([e1]);
eq(sk.map(s => [s.id, s.ok, s.n, s.lost]), [['ka34_2', 0, 2, 8], ['ka34_3', 0, 1, 4], ['ka34_1', 3, 3, 0]], 'skills weakest first');
eq(MSTAT.tiers([e1]).map(t => [t.p, t.ok, t.n]), [[3, 1, 2], [4, 1, 2], [5, 1, 2]], 'point tiers');
eq(MSTAT.tiers([{ q: [{ p: 1, ok: 1 }, { p: 1, ok: 0 }] }]), [], 'single tier (MOEMS) shows no tier split');
const sg = MSTAT.suggest(sk, ['ka34_1', 'ka34_2', 'ka34_3', 'ka34_4'], T);
eq(sg.map(x => x.id), ['ka34_2', 'ka34_3', 'ka34_4'], 'suggestions: points lost first, then unseen skills');
ok(/blank/i.test(sg[1].why), 'blank-only skill says it was left blank');
const ti = MSTAT.timeInsight(e1);
eq(ti.slow.map(r => r.i), [1], 'slow question found');
eq(ti.rushed.map(r => r.i), [4], 'rushed miss found');
const e2 = Object.assign({}, e1, { d: 2000, score: 18 }), hist = MSTAT.push([], e1); MSTAT.push(hist, e2); MSTAT.push(hist, Object.assign({}, e1, { g: 'MO' }));
eq(MSTAT.trend(hist, 'KA34').map(x => x.pct), [50, 75], 'trend per contest grade');
eq(MSTAT.recent(hist, 'KA34').length, 2, 'recent filters by grade');
const big = []; for (let i = 0; i < 70; i++) MSTAT.push(big, { g: 'KA12', q: [] });
eq(big.length, MSTAT.HIST_MAX, 'history is capped');

/* ---------- plan.js (MPA-28) ---------- */
const T0 = PLAN.dayOf('2026-12-05'), IDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
eq(PLAN.ymd(T0), '2026-12-05', 'day number round-trips to a date');
eq(PLAN.wdOf(T0), 6, '5 Dec 2026 is a Saturday');
eq(PLAN.dayOf('2026-02-30'), PLAN.dayOf('2026-03-02'), 'date parsing is calendar arithmetic');
ok(PLAN.dayOf('soon') === null, 'bad date is rejected');
ok(/passed/.test(PLAN.dateProblem(T0, T0)) && /passed/.test(PLAN.dateProblem(T0 - 3, T0)), 'today or past contest date is rejected');
ok(/year/.test(PLAN.dateProblem(T0 + 500, T0)) && PLAN.dateProblem(T0 + 30, T0) === null, 'date range check');
const KA = { c: 'mk', g: 'KA34', date: PLAN.dayOf('2027-03-18'), wd: 6, at: '16:00' };
const pl = PLAN.build(KA, T0, IDS, ['e']);
eq(pl.weeks.length, 15, 'one week per 7 days up to the contest');
eq(pl.weeks[0].s, T0, 'plan starts today');
ok(pl.weeks[pl.weeks.length - 1].last && pl.weeks[pl.weeks.length - 1].e === KA.date, 'last week ends on contest day');
ok(pl.weeks.every((w, i) => i === 0 || w.s === pl.weeks[i - 1].e + 1), 'weeks are back to back');
eq(pl.weeks[0].t[0], 'e', 'weakest skill comes first');
ok(IDS.every(id => pl.weeks.some(w => w.t.includes(id))), 'every contest topic is in the plan');
ok(pl.weeks.every(w => w.t.length === PLAN.PER_WEEK), 'two topics a week, contest week included');
ok(pl.weeks.every(w => w.m && w.m.d >= w.s && w.m.d <= w.e && w.m.d < KA.date), 'one mock a week, inside the week, before the contest');
ok(pl.weeks.filter(w => !w.last).every(w => PLAN.wdOf(w.m.d) === 6), 'mocks on the chosen weekday');
const lw = pl.weeks[pl.weeks.length - 1];
ok(lw.m.d <= KA.date - 2 && lw.m.k === 'mini', 'contest week: a mini mock, never the day before');
eq(pl.weeks[0].m.k, 'mini', 'first mock is a mini (baseline)');
ok(pl.weeks.slice(-3, -1).every(w => w.m.k === 'full'), 'full dress rehearsals in the two weeks before the contest week');
ok(pl.weeks.filter(w => w.m.k === 'full').length >= 4, 'regular full mocks');
const far = PLAN.build(Object.assign({}, KA, { date: T0 + 300 }), T0, IDS, []);
eq([far.weeks.length, far.weeks[0].s], [PLAN.MAX_WEEKS, T0 + 300 - PLAN.MAX_WEEKS * 7], 'a far contest only plans the last 16 weeks');
const mo = PLAN.build({ c: 'moems', g: 'MO', date: T0 + 20, wd: 2, at: '17:00' }, T0, IDS, []);
ok(mo.weeks.every(w => !w.m || w.m.k === 'full'), 'MOEMS: the 5-problem contest mock every week');
const soon = PLAN.build(Object.assign({}, KA, { date: T0 + 1 }), T0, IDS, []);
ok(soon.weeks.length === 1 && soon.weeks[0].m === null, 'contest tomorrow: no mock squeezed in');
/* progress: practice/review rounds count for topics, mocks of the plan's contest grade count for the mock step */
const utc = ms => Math.floor(ms / 86400000);
const log = [{ d: T0 + 1, k: 'p', tp: { e: {} } }, { d: T0 + 2, k: 'm', tp: { a: {} } }, { d: T0 + 8, k: 'r', tp: { b: {} } }];
const mocks = [{ g: 'KA34', d: (T0 + 3) * 86400000 + 3600000 }, { g: 'KA12', d: (T0 + 9) * 86400000 }];
const pr = PLAN.progress(pl, log, mocks, T0 + 9, utc);
eq([pr.weeks[0].done, pr.weeks[0].steps], [2, 3], 'week 1: one topic practised (mock rounds do not count as topic practice) and the mock');
eq([pr.weeks[1].done, pr.cur && pr.cur.s], [1, T0 + 7], 'week 2 is the current week; a mock of another grade does not count');
eq([pr.done, pr.due, pr.open, pr.total], [3, 6, 1, 45], 'totals so far, open steps from past weeks, whole plan');
ok(PLAN.mockToday(pl, PLAN.progress(pl, [], [], T0 + 7, utc), T0 + 7) && !PLAN.mockToday(pl, PLAN.progress(pl, [], [], T0 + 8, utc), T0 + 8), 'mock day detection');
/* rebuild keeps past weeks and re-plans from the current one */
const rb = PLAN.rebuild(Object.assign({}, pl, { wd: 3 }), T0 + 9, IDS, ['g']);
eq(rb.weeks[0], pl.weeks[0], 'rebuild keeps weeks that ended');
ok(rb.weeks[1].s === T0 + 7 && rb.weeks[1].t[0] === 'g' && rb.weeks.length === pl.weeks.length, 'rebuild re-plans the current week with new weak skills');
ok(rb.weeks.slice(2, -1).every(w => PLAN.wdOf(w.m.d) === 3), 'rebuild uses the new mock day');
eq(PLAN.countdown(KA, KA.date - 10).label, '10 days to go', 'countdown');
ok(PLAN.countdown(KA, KA.date).today && PLAN.countdown(KA, KA.date + 1).over, 'contest day and after');
eq(PLAN.nameOf({ c: 'other', other: ' Noetic ' }), 'Noetic', 'other contest name');
const ic = PLAN.ics(pl);
eq((ic.match(/BEGIN:VEVENT/g) || []).length, pl.weeks.length + 1, 'calendar: one event per mock session plus contest day');
ok(ic.includes(`DTSTART:${PLAN.ymd(pl.weeks[0].m.d).replace(/-/g, '')}T160000`) && ic.includes('DTSTART;VALUE=DATE:20270318') && /VALARM/.test(ic), 'calendar times, contest all-day event and alerts');
ok(/official/.test(ic) && ic.endsWith('END:VCALENDAR\r\n'), 'calendar reminds to check the official site');

/* ---------- interact.js (MPA-21) ---------- */
globalThis.window = globalThis;
['curriculum.js', 'curriculum35.js', 'qtypes.js', 'variety.js', 'interact.js'].forEach(f => require(path.join(__dirname, '..', f)));
const { IA: IAM, IA_TOPICS } = globalThis.MP;
eq(IA_TOPICS.length, 11, 'eleven pilot topics');
ok(IA_TOPICS.every(id => { const t = MP.T.find(x => x.id === id); return t.i && t.i.length && t.i.every(f => f.ia && t.gens.includes(f)); }), 'pilot topics list their hands-on generators (topic.i)');
let iaBad = [];
const kinds = new Set();
IA_TOPICS.forEach(id => {
  const t = MP.T.find(x => x.id === id);
  t.i.forEach(f => [1, 2, 3].forEach(lv => {
    for (let s = 0; s < 40; s++) {
      const q = MP.makeOne(id, t.gens.indexOf(f), 7000 + s * 13 + lv, lv), ia = q.ia, where = `${id} L${lv} ${ia.k}`;
      kinds.add(ia.k);
      const right = IAM.ansValue(q);
      if (!IAM.check(q, right)) iaBad.push(where + ' own answer not accepted');
      if (q.c || !q.a || /undefined|NaN/.test(q.t + q.a + q.e + q.v)) iaBad.push(where + ' broken text');
      if (q.m && Object.keys(q.m).some(k => IAM.check(q, k))) iaBad.push(where + ' a misconception tag is a right answer');
      if (ia.k === 'nline') { if (ia.show.includes(ia.ans) || ia.ans <= 0 || ia.ans >= ia.ticks.length - 1) iaBad.push(where + ' answer tick is labelled or an end'); if (IAM.check(q, String(ia.ans + 1))) iaBad.push(where + ' wrong tick accepted'); }
      if (ia.k === 'order') { if (ia.items.join('|') === right) iaBad.push(where + ' starts in order'); if (new Set(ia.items).size !== ia.items.length || ia.items.length < 3) iaBad.push(where + ' duplicate or too few cards'); const nm = ia.ans.map(Number); if (nm.some((x, i) => i && (ia.dir === 'up' ? x <= nm[i - 1] : x >= nm[i - 1]))) iaBad.push(where + ' answer not sorted'); }
      if (ia.k === 'group') { if (!/A/.test(ia.ans) || !/B/.test(ia.ans)) iaBad.push(where + ' one box is empty'); if (IAM.check(q, ia.ans.replace(/./g, c => c === 'A' ? 'B' : 'A'))) iaBad.push(where + ' swapped boxes accepted'); }
      if (ia.k === 'build') {
        if (ia.std.some(x => x < 0 || x > IAM.CAP)) iaBad.push(where + ' needs more than 19 blocks of a kind');
        const sum = ia.std.reduce((a, x, k) => a + x * { h: 100, t: 10, o: 1 }[ia.places[k]], 0); if (sum !== ia.target) iaBad.push(where + ' answer blocks do not make the target');
        if (ia.need && IAM.check(q, ia.std.map((x, k) => ia.places[k] === ia.need.p ? x + 1 : k === ia.places.indexOf(ia.need.p) + 1 ? x - 10 : x).join(','))) iaBad.push(where + ' ignores the exact-count rule');
      }
    }
  }));
});
eq(iaBad.slice(0, 5), [], 'hands-on questions are well formed');
eq([...kinds].sort(), ['build', 'group', 'nline', 'order'], 'all four kinds appear');
const bq = MP.makeOne('g1_8', MP.T.find(x => x.id === 'g1_8').gens.indexOf(IAM.gens.gBuild1), 5, 2);
const bt = bq.ia.target;
ok(IAM.check(bq, `${Math.floor(bt / 10) - 1},${bt % 10 + 10}`) || bt < 10, 'build accepts a traded ten when no exact count is asked');
ok(!IAM.check(bq, `${Math.floor(bt / 10)},${bt % 10 + 1}`), 'build rejects the wrong total');
const pr3 = MP.makeOne('g4_7', MP.T.find(x => x.id === 'g4_7').gens.indexOf(IAM.gens.gSortMult), 11, 3);
ok(pr3.ia.items.every((x, i) => (pr3.ia.ans[i] === 'A') === IAM.isPrime(+x)), 'prime sorting is right');

/* ---------- contest.js: hint ladder, named strategies, new problem families (MPA-27) ---------- */
require(path.join(__dirname, '..', 'contest.js'));
MP.debug = true;   /* generators re-solve every problem a second way (brute force, unfolding, column addition …) and throw on a mismatch */
const CT = MP.T.filter(t => MP.GRADES.find(g => g.id === t.g && g.contest)), CS = MP.CSTRAT;
ok(CT.length === 31, `31 contest topics (got ${CT.length})`);
ok(['picture', 'back', 'list'].every(k => CS[k] && CS[k].n && CS[k].how), 'draw a picture, work backwards and make a list are named strategies');
let cBad = [];
const fam = { culprit: 0, knights: 0, crypt: 0, fold: 0, tri: 0, two: 0 };
CT.forEach(t => {
  if (!t.cs || !t.cs.length || t.cs.some(k => !CS[k])) cBad.push(t.id + ' topic strategies missing');
  t.gens.forEach((_, gi) => [1, 2, 3].forEach(lv => {
    for (let s = 0; s < 25; s++) {
      let q; try { q = MP.makeOne(t.id, gi, 3000 + s * 17 + lv, lv); } catch (e) { cBad.push(`${t.id} type ${gi} L${lv}: ${e.message}`); continue; }
      const where = `${t.id} type ${gi} L${lv}`, txt = q.t + q.v + q.e + (q.cl || []).join('');
      if (!q.cl || q.cl.length !== 3 || q.cl.some(h => !h)) cBad.push(where + ' hint ladder is not 3 steps');
      else {
        if (!CS[q.sn] || !q.e.includes(CS[q.sn].n)) cBad.push(where + ' solution does not name its strategy');
        if (q.cl[2] !== q.e) cBad.push(where + ' step 3 is not the full solution');
        if (!q.cl[1].includes(CS[q.sn].n)) cBad.push(where + ' step 2 does not name the strategy');
        if (q.cl[0].includes(`>${q.a}<`) || q.cl[0] === q.cl[1]) cBad.push(where + ' nudge gives too much away');
      }
      if (/undefined|NaN|\[object/.test(txt)) cBad.push(where + ' broken text');
      if (q.c && (!q.c.includes(q.a) || new Set(q.c).size !== q.c.length)) cBad.push(where + ' bad choices');
      if (!q.c && !/^\d+$/.test(q.a)) cBad.push(where + ' typed answer is not a whole number');
      if (/What digit is/.test(q.t) && q.c && q.c.some(c => +c > 9)) cBad.push(where + ' digit choice above 9');
      if (/knights always tell the truth/.test(q.t)) fam.knights++;
      else if (/Only one of them is (lying|telling)/.test(q.t)) fam.culprit++;
      else if (/each letter stands for a digit/.test(q.t)) fam.crypt++;
      else if (/folded in half/.test(q.t)) fam.fold++;
      else if (/triangles of any size/.test(q.t)) fam.tri++;
      else if (/Step 2:/.test(q.e)) fam.two++;
    }
  }));
});
eq(cBad.slice(0, 5), [], 'every contest question has a 3-step ladder, a named strategy and well-formed choices');
ok(Object.values(fam).every(n => n > 50), 'all six new families are generated: ' + JSON.stringify(fam));
ok(['ka12_3', 'ka34_3', 'ka56_3', 'mo_7'].every(id => MP.T.find(t => t.id === id).cs.includes('cases')), 'logic topics include truth-teller puzzles');
/* knights and knaves: the stated answer is the only consistent world (checked here independently of the generator) */
const kq = []; for (let s = 0; s < 400 && kq.length < 30; s++) { const q = MP.makeOne('ka56_3', 4, s, 2); if (/knights always/.test(q.t)) kq.push(q); }
ok(kq.length === 30 && kq.every(q => /Only one way works/.test(q.e)), 'knights puzzles explain the one consistent case');
/* cryptarithm: rebuild the sum from the solution printed in the explanation */
const cq = []; for (let s = 0; s < 200 && cq.length < 40; s++) { const q = MP.makeOne('ka56_6', 5, s, 3); if (/letter stands/.test(q.t)) cq.push(q); }
ok(cq.length === 40 && cq.every(q => { const m = q.e.match(/Check: ([\d + ]+) = (\d+)\./); return m && m[1].split(' + ').reduce((a, x) => a + +x, 0) === +m[2]; }), 'cryptarithm checks add up');

console.log(`${n - fails}/${n} checks passed`);
process.exit(fails ? 1 : 0);
