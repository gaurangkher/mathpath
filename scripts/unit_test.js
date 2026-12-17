/* Unit tests for the pure helper modules (no browser needed):
     habit.js     daily goal, streak with grace days, quiet hours, calendar reminder (MPA-14)
     mockstats.js contest skills map, point tiers, trend, suggestions, time insight (MPA-26)
     interact.js  hands-on question types: every generator × level gives a question its own answer scores, wrong answers do not (MPA-21)
     plan.js      contest calendar: weekly plan, progress, countdown, mock-session calendar file (MPA-28)
     worked.js    worked examples: every topic × question type × level gives one, fading by level, never the missed question (MPA-12)
     play.js      story adventure and fact game: stories, fact rounds of bare facts, personal best, mode counters (MPA-15)
     contest.js   hint ladder and named strategy on every contest question; truth-teller, cryptarithm, folding, figure-counting
                  and two-step families, each re-solved a second way with MP.debug on (MPA-27); typical wrong answers tagged
                  with a misconception and offered as choices (MPA-43)
     backup.js    back up / restore: a backup round-trips, restore never lowers stars or deletes, is idempotent, respects a later
                  reset, and rejects damaged or hostile files (MPA-32)
     analytics.js usage counts (MPA-33): nothing counted unless opted in, weekly buckets, 26 weeks kept, no names or free text in the
                  summary, strict validate() for the team dashboard, merge and weekly report
     install.js   install help (MPA-36): the install way for iPhone, iPad, Mac Safari, Android, Chrome / Edge, Firefox; when Home
                  offers the install card
     lessons.js   short lessons: 20 lessons, each for a real topic, 4–8 scenes, 30–90 seconds, every picture renders with a text
                  alternative and no broken values (MPA-20)
     i18n.js      translation engine (MPA-25): exact and pattern entries, noun gender, sentence-by-sentence with no half-translated
                  text, HTML segments and the blank, previous-word context, learner names kept, comma-decimal locales; Spanish
                  read-aloud maths (speech.js); every topic name has a Spanish title
     errlog.js    problem log (MPA-31): names, quoted data, addresses and full user agents never kept; same problem counted once
                  notes.js / activities.js: entry shape, real topic ids, no raw HTML characters in notes, every K–5 topic covered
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
eq(IA_TOPICS.length, 31, '31 topics with hands-on questions (13 pilot topics, 13 from the roll-out, 5 more with build-it questions)');
eq(['K', '1', '2', '3', '4', '5'].map(g => IA_TOPICS.filter(id => MP.T.find(x => x.id === id).g === g).length >= 4), [true, true, true, true, true, true], 'every grade has at least four topics with hands-on questions');
/* the size a card stands for, worked out from its label alone (numbers with commas, fractions, measurements in their smaller unit) */
const UNIT = { m: 100, cm: 1, km: 1e6, kg: 1000, g: 1, L: 1000, mL: 1, ft: 12, in: 1, hr: 60, min: 1 };
const cardSize = (x, all) => {
  const [v, u] = x.replace(/,/g, '').split(' '), n = v.includes('/') ? v.split('/')[0] / v.split('/')[1] : +v;
  return u ? n * (u === 'm' && all.some(y => / km$/.test(y)) ? 1000 : UNIT[u]) : n;
};
/* MPA-12: number-line placement in every grade K–5 */
eq(['K', '1', '2', '3', '4', '5'].filter(g => IA_TOPICS.some(id => { const t = MP.T.find(x => x.id === id); return t.g === g && t.i.some(f => f.ia === 'nline'); })).length, 6, 'every grade K–5 has a number-line placement question');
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
      if (ia.k === 'order') { if (ia.items.join('|') === right) iaBad.push(where + ' starts in order'); if (new Set(ia.items).size !== ia.items.length || ia.items.length < 3) iaBad.push(where + ' duplicate or too few cards'); const nm = ia.ans.map(x => cardSize(x, ia.ans)); if (nm.some(isNaN)) iaBad.push(where + ' card size not readable'); if (nm.some((x, i) => i && (ia.dir === 'up' ? x <= nm[i - 1] : x >= nm[i - 1]))) iaBad.push(where + ' answer not sorted'); }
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
eq([...kinds].sort(), ['build', 'group', 'make', 'nline', 'order'], 'all five kinds appear');
/* MPA-40: build it with counters and fraction pieces, scored again from the question text alone */
{
  const G = IAM.gens, at = (id, g, s, lv) => MP.makeOne(id, MP.T.find(x => x.id === id).gens.indexOf(G[g]), 400 + s * 23 + lv, lv), tx = q => q.t.replace(/<[^>]*>/g, ''), fr = f => { const [a, b] = f.split('/'); return a / b; }, bad = [];
  const MK = { k8: 'gMakeTwo', g3_4: 'gMakeGroups', g3_7: 'gMakeShare', g3_9: 'gMakeFrac', g4_9: 'gMakeLike', g5_9: 'gMakeUnlike' };
  Object.entries(MK).forEach(([id, g]) => [1, 2, 3].forEach(lv => { for (let s = 0; s < 120; s++) {
    const q = at(id, g, s, lv), ia = q.ia, t = tx(q), nums = t.match(/\d+/g).map(Number), w = `${id} L${lv} ${t}`, std = ia.std;
    if (!std.some(Boolean) || std.some(x => x > 24)) bad.push(w + ' needs no pieces or too many');
    if (ia.look === 'bars') {
      const want = t.match(/\d+\/\d+/g).slice(0, / \+ /.test(t) ? 2 : 1).reduce((a, f) => a + fr(f), 0), got = std.reduce((a, n, k) => a + n / ia.cols[k].i, 0);
      if (Math.abs(want - got) > 1e-9) bad.push(`${w}: pieces make ${got}`);
      if (!IAM.lay(ia, std) || IAM.lay(ia, std).length !== ia.bars) bad.push(w + ': the pieces do not fit on the strips');
    } else {
      const tot = std.reduce((a, b) => a + b, 0), want = /×/.test(t) ? nums[0] * nums[1] : nums[0]; if (tot !== want) bad.push(`${w}: ${tot} counters`);
      if (std.some(x => x > 12)) bad.push(w + ': more than 12 in one place');
    }
    if (q.m && q.m[MP.mkey(IAM.ansValue(q))]) bad.push(w + ' tags the right answer as a mistake');
    std.forEach((x, k) => { const o = std.slice(); o[k]++; if (IAM.check(q, o.join(','))) bad.push(w + ' accepts one too many'); });
  } }));
  eq(bad.slice(0, 5), [], 'build-it answers match the question text and fit on the mat');
  const two = at('k8', 'gMakeTwo', 1, 2), n = two.ia.target;
  ok(IAM.check(two, `1,${n - 1}`) && IAM.check(two, `${n - 1},1`) && !IAM.check(two, `${n},0`), 'two colors: any pair with both colors counts, one color does not');
  const gr = Array.from({ length: 60 }, (_, s) => at('g3_4', 'gMakeGroups', s, 2)).find(q => q.ia.rule.g !== q.ia.rule.e), { g, e } = gr.ia.rule;
  ok(!IAM.check(gr, Array.from({ length: 5 }, (_, i) => i < e ? g : 0).join(',')), 'g × e: swapping the groups and the group size is not accepted');
  const half = { ia: { k: 'make', look: 'bars', cols: [{ v: 2, i: 2 }, { v: 1, i: 4 }], whole: 4, bars: 1, target: 4, rule: null, std: [2, 0] } };
  ok(IAM.check(half, '1,2') && IAM.check(half, '0,4') && !IAM.check(half, '1,1'), 'fraction pieces: any mix of sizes that makes the fraction counts');
}
const bq = MP.makeOne('g1_8', MP.T.find(x => x.id === 'g1_8').gens.indexOf(IAM.gens.gBuild1), 5, 2);
const bt = bq.ia.target;
ok(IAM.check(bq, `${Math.floor(bt / 10) - 1},${bt % 10 + 10}`) || bt < 10, 'build accepts a traded ten when no exact count is asked');
ok(!IAM.check(bq, `${Math.floor(bt / 10)},${bt % 10 + 1}`), 'build rejects the wrong total');
/* roll-out topics: every sorting answer is worked out again from the card text, not from how the question was made */
const val = x => { const f = y => { const [w, r] = y.includes(' ') ? y.split(' ') : ['0', y]; return +w + (r.includes('/') ? r.split('/')[0] / r.split('/')[1] : +r); }; const [a, op, b] = x.split(/ ([×÷+]) /); return op ? (op === '×' ? f(a) * f(b) : op === '÷' ? f(a) / f(b) : f(a) + f(b)) : f(a); };
const inA = {
  g1_3: x => val(x) === 10, g3_1: (x, b) => { const [lo, hi] = b.map(s => +s.match(/\d+/)[0]); return Math.round(+x / (hi - lo)) * (hi - lo) === lo; },
  g3_5: x => val(x) % 2 === 0, g4_8: x => val(x) < .5, g4_15: x => val(x.replace(/°/g, '')) < 90, g5_11: (x, b) => val(x) < +b[0].match(/\d+/)[0]
};
const sortBad = [];
Object.entries(inA).forEach(([id, f]) => { const gi = MP.T.find(x => x.id === id).gens.findIndex(g => g.ia === 'group'); [1, 2, 3].forEach(lv => { for (let s = 0; s < 150; s++) {
  const { ia } = MP.makeOne(id, gi, 900 + s * 17 + lv, lv);
  if (new Set(ia.items).size !== ia.items.length || ia.items.length !== (lv === 1 ? 4 : 6)) sortBad.push(`${id} L${lv} cards ${ia.items}`);
  ia.items.forEach((x, i) => { if (f(x, ia.bins) !== (ia.ans[i] === 'A')) sortBad.push(`${id} L${lv} ${x} in the wrong box`); if ({ g4_8: .5, g4_15: 90 }[id] === val(x.replace(/°/g, ''))) sortBad.push(`${id} L${lv} ${x} is on the boundary`); });
} }); });
eq(sortBad.slice(0, 5), [], 'roll-out sorting answers are right when worked out from the cards');
const pr3 = MP.makeOne('g4_7', MP.T.find(x => x.id === 'g4_7').gens.indexOf(IAM.gens.gSortMult), 11, 3);
ok(pr3.ia.items.every((x, i) => (pr3.ia.ans[i] === 'A') === IAM.isPrime(+x)), 'prime sorting is right');

/* ---------- explicit level profiles (MPA-44) ---------- */
{
  const T5 = MP.T.filter(t => /^[K1-5]$/.test(t.g)), txt = q => q.t.replace(/<[^>]*>/g, ''), gen = (id, gi, lv, k = 200) => Array.from({ length: k }, (_, s) => MP.makeOne(id, gi, 50 + s * 31 + lv, lv));
  const lean = []; T5.forEach(t => t.gens.forEach((f, gi) => { const b = MP.skews(); [1, 3].forEach(lv => { for (let s = 0; s < 10; s++) MP.makeOne(t.id, gi, 60 + s, lv); }); if (MP.skews() > b) lean.push(`${t.id}#${gi}`); }));
  eq(lean, [], 'every K–5 question type has level ranges of its own');
  const gap = (id, gi, lv) => gen(id, gi, lv).map(q => q.c.map(Number)).map(([a, b]) => Math.abs(a - b));
  ok(gap('k4', 1, 1).every(d => d >= 2) && gap('k4', 1, 3).every(d => d <= 2), 'comparing numbers to 10: Easy numbers are apart, Hard numbers are close');
  ok(gen('g1_9', 1, 3).every(q => new Set(q.c.map(x => x[0])).size === 1), 'ordering to 99 at Hard: the tens match, so the ones decide');
  ok(gen('g3_3', 0, 3).every(q => { const [a, b] = txt(q).match(/\d+/g).map(Number); return a % 10 + b % 10 >= 10 && a + b <= 999; }), 'three-digit addition at Hard always regroups and stays within 999');
  const tri = [1, 2, 3].flatMap(lv => gen('g3_13', 0, lv)).filter(q => /triangle/.test(q.t)).map(q => txt(q).match(/\d+/g).map(Number).sort((a, b) => a - b));
  ok(tri.length > 50 && tri.every(([a, b, c]) => a + b > c), 'perimeter triangles can exist (two sides are longer than the third)');
  const mins = [1, 2, 3].flatMap(lv => gen('g3_12', 2, lv));
  ok(mins.every(q => txt(q).match(/:(\d+)/g).every(m => +m.slice(1) < 60) && +q.a > 0), 'elapsed time never shows 60 minutes past the hour');
  const isP = x => { for (let d = 2; d * d <= x; d++) if (x % d === 0) return false; return x > 1; };
  ok([1, 2, 3].flatMap(lv => gen('g4_7', 2, lv)).every(q => (q.a === 'prime') === isP(+txt(q).match(/\d+/)[0])), 'prime or composite is right up to 99');
}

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
/* MPA-31: the six older families that do not re-check themselves (number patterns, repeating patterns, who-has-what, fruit equations, angles,
   two-group counts) are solved here from the printed question alone, by trying every case or from the rule the numbers show */
{
  const bare = h => String(h).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(), done = {}, bad = [];
  const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(r => [x, ...r]));
  const solve = {
    seq(q) {
      const m = bare(q.t).match(/^(?:What number comes next\?|A pattern starts like this:) ([\d, ]+), …(?: What is the (\d+)\w\w number)?/); if (!m) return;
      const v = m[1].split(',').map(Number), n = m[2] ? +m[2] : v.length + 1, d = v.slice(1).map((x, i) => x - v[i]), dd = d.slice(1).map((x, i) => x - d[i]), all = a => a.every(x => x === a[0]);
      const fit = [];
      if (all(d)) fit.push(a => a[a.length - 1] + d[0]);
      else if (all(dd)) fit.push(a => 2 * a[a.length - 1] - a[a.length - 2] + dd[0]);
      else if (v.every((x, i) => !i || x * v[0] === v[i - 1] * v[1])) fit.push(a => a[a.length - 1] * v[1] / v[0]);
      else if (d.every((x, i) => x === d[i % 2])) fit.push(a => a[a.length - 1] + d[(a.length - 1) % 2]);
      if (!fit.length) return 'no rule fits'; while (v.length < n) v.push(fit[0](v)); return v[n - 1];
    },
    repeat(q) {
      const t = bare(q.t), which = t.match(/^The pattern repeats forever\. Which shape is number (\d+)/), many = t.match(/^The pattern repeats forever\. How many (\S+) are there in the first (\d+) shapes/); if (!which && !many) return;
      const p = bare(q.v).split(' ').filter(x => x !== '…'); let len = 1; while (!p.every((x, i) => x === p[i % len])) len++;
      return which ? p[(which[1] - 1) % len] : Array.from({ length: +many[2] }, (_, i) => p[i % len]).filter(x => x === many[1]).length;
    },
    logic(q) {
      const m = bare(q.t).match(/^(.+?) each (?:have a different pet|eat a different fruit|wear a different color hat|play a different sport): (.+?)\. (.+) (?:Which \w+ goes with (\w+)\?|Who goes with (?:the )?(\w+)(?: hat)?\?)$/); if (!m) return;
      const cut = x => x.replace(/,? and /, ', ').split(', ').map(y => y.replace(/^an? /, '')), who = cut(m[1]), items = cut(m[2]);
      const clues = m[3].split('. ').map(c => { const w = c.replace(/\.$/, '').split(' '), it = w.filter(x => items.includes(x))[0]; return { i: who.indexOf(w[0]), it, pos: !/ not /.test(c) }; });
      if (clues.some(c => c.i < 0 || !c.it)) return 'clue not understood';
      const fit = perms(items).filter(r => clues.every(c => (r[c.i] === c.it) === c.pos)), ans = new Set(fit.map(r => m[4] ? r[who.indexOf(m[4])] : who[r.indexOf(m[5])]));
      return ans.size === 1 ? [...ans][0] : `${ans.size} answers possible`;
    },
    fruit(q) {
      if (!/^Each fruit stands for a whole number/.test(bare(q.t))) return;
      const lines = q.v.replace(/<\/?(div|b)\b[^>]*>/g, '').split('<br>').map(x => x.trim().split(' = ')), want = lines.pop()[0], eqs = lines.map(([l, r]) => [l.split(' + '), +r]), em = [...new Set(eqs.flatMap(e => e[0]))], ans = new Set();
      /* any whole numbers at all, 0 too: a fruit can be at most the smallest total it is part of */
      const co = eqs.map(([l, r]) => [em.map(e => l.filter(x => x === e).length), r]), top = em.map((_, k) => Math.min(...co.filter(([c]) => c[k]).map(([c, r]) => Math.floor(r / c[k])))), v = em.map(() => 0);
      const go = k => { if (k === em.length) { if (co.every(([c, r]) => c.reduce((x, n, i) => x + n * v[i], 0) === r)) ans.add(v[em.indexOf(want)]); return; } for (let x = 0; x <= top[k]; x++) { v[k] = x; go(k + 1); } v[k] = 0; };
      go(0); return ans.size === 1 ? [...ans][0] : `${[...ans]} possible`;
    },
    angle(q) {
      const t = bare(q.t); let m;
      if ((m = t.match(/^An isosceles triangle .* sides is (\d+)°/))) { for (let b = 1; b < 90; b++) if (2 * b + +m[1] === 180) return b; }
      if ((m = t.match(/in the ratio (\d+) : (\d+) : (\d+)\./))) { for (let u = 1; u < 180; u++) if (u * (+m[1] + +m[2] + +m[3]) === 180) return u * Math.max(m[1], m[2], m[3]); }
      if ((m = t.match(/along a straight line .* are (\d+)° and (\d+)°/))) return 180 - m[1] - m[2];
      if ((m = t.match(/clock at (\d+) o'clock/))) return Math.min(m[1] * 30, 360 - m[1] * 30);
    },
    groups(q) {
      const t = bare(q.t), x = t.match(/ has (\d+) children\. (\d+) like \w+, (\d+) like \w+, and (\d+) like both\. How many like neither/), y = t.match(/^In a group of (\d+) children, (\d+) like \w+, (\d+) like \w+, and (\d+) like neither\. How many like \w+ but not/); if (!x && !y) return;
      /* try every size of the overlap */
      const [T, A, B, z] = (x || y).slice(1).map(Number); for (let both = 0; both <= Math.min(A, B); both++) { const none = T - A - B + both; if (none >= 0 && (x ? both === z : none === z)) return x ? none : A - both; }
      return 'no case fits';
    }
  };
  CT.forEach(t => t.gens.forEach((_, gi) => [1, 2, 3].forEach(lv => { for (let s = 0; s < 40; s++) {
    const q = MP.makeOne(t.id, gi, 61000 + s * 19 + lv, lv);
    for (const [k, f] of Object.entries(solve)) { const r = f(q); if (r === undefined) continue; done[k] = (done[k] || 0) + 1; if (String(r) !== String(q.a).replace(/,/g, '')) bad.push(`${t.id} type ${gi} L${lv} ${k}: solved ${r}, answer ${q.a}: ${bare(q.t).slice(0, 160)} ${bare(q.v).slice(0, 80)}`); break; }
  } })));
  eq(bad.slice(0, 5), [], 'contest answers match when solved again from the question');
  ok(Object.keys(solve).every(k => done[k] > 100), 'every one of the six families was solved again: ' + JSON.stringify(done));
}
/* MPA-43: contest problems tag typical wrong answers (posts vs gaps, steps done forward, halving unequal parts, …): every tag is a
   known misconception id with a message, never the answer, and in multiple choice the tagged value is one of the choices */
let mBad = [], mTag = 0; const mIds = new Set();
CT.forEach(t => t.gens.forEach((_, gi) => [1, 2, 3].forEach(lv => { for (let s = 0; s < 20; s++) {
  const q = MP.makeOne(t.id, gi, 5100 + s * 29 + lv, lv), where = `${t.id} type ${gi} L${lv}`;
  Object.entries(q.m || {}).forEach(([v, h]) => {
    mTag++; mIds.add(h.id);
    if (!MP.MIS[h.id] || !h.msg || /undefined|NaN/.test(h.msg)) mBad.push(where + ' bad tag ' + h.id);
    if (v === MP.mkey(q.a)) mBad.push(where + ' tag is the answer');
    if (q.c && !q.c.map(MP.mkey).includes(v)) mBad.push(where + ' tagged mistake is not a choice');
  });
}})));
eq(mBad.slice(0, 5), [], 'contest misconception tags are valid and offered as choices');
ok(mTag > 3000 && mIds.size >= 15, `contest problems tag many kinds of typical mistakes (${mTag} tags, ${mIds.size} kinds)`);
const fq = []; for (let s = 0; s < 400 && fq.length < 10; s++) { const q = MP.makeOne('ka12_7', 1, s, 2); if (/post is put at both ends/.test(q.t)) fq.push(q); }
ok(fq.length === 10 && fq.every(q => Object.values(q.m || {}).some(h => h.id === 'fence-post') && q.m[MP.mkey(q.a - 1)]), 'fence posts: counting the gaps is tagged as the fence-post mistake');

/* ---------- worked.js (MPA-12) ---------- */
require(path.join(__dirname, '..', 'worked.js'));
require(path.join(__dirname, '..', 'play.js'));
const WKM = MP.WK, wplain = h => String(h || '').replace(/<[^>]*>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
let wkBad = [], wkN = 0, wkAuth = 0;
MP.T.filter(t => !MP.GRADES.find(g => g.id === t.g).contest).forEach(t => t.gens.forEach((f, gi) => [1, 2, 3].forEach(l => {
  const q = MP.makeOne(t.id, gi, 300 + gi * 7 + l, l), w = WKM.build(q, 900 + gi, l); wkN++;
  const where = `${t.id}#${gi} L${l}`;
  if (!w) return wkBad.push(where + ': no example');
  if (w.src === 'authored') wkAuth++;
  const all = w.q + (w.pic || '') + w.steps.join(' ');
  if (/undefined|NaN|\[object/.test(all)) wkBad.push(where + ': broken text');
  if (w.steps.length < 2) wkBad.push(where + ': fewer than 2 steps');
  if (l === 3 && w.pic) wkBad.push(where + ': Hard shows a picture');
  if (w.mode !== { 1: 'all', 2: 'last', 3: 'step' }[l]) wkBad.push(where + ': wrong fading mode');
  if (w.src === 'generated' && w.a === q.a && wplain(w.q) === wplain(q.t).replace('{_}', '?')) wkBad.push(where + ': same as the missed question');
  if (!wplain(w.steps[w.steps.length - 1]).includes(wplain(w.a).split(' ')[0])) wkBad.push(where + ': last step does not give the answer');
})));
ok(!wkBad.length, `worked examples for every topic, question type and level (${wkN} checked): ${wkBad.slice(0, 5).join('; ')}`);
ok(wkAuth > 0, 'authored examples are used');
/* authored data: every example names real question types, draws its pictures, ends with its answer */
let waBad = [];
Object.entries(MP.WORKED).forEach(([id, list]) => {
  const t = MP.T.find(x => x.id === id); if (!t) return waBad.push(id + ': no such topic');
  list.forEach((w, k) => {
    if (w.gens && !w.gens.every(g => g >= 0 && g < t.gens.length)) waBad.push(`${id}[${k}]: gens out of range`);
    if (!w.q || w.a == null || !(w.steps && w.steps.length >= 2)) waBad.push(`${id}[${k}]: needs q, a and 2+ steps`);
    if (!w.steps[w.steps.length - 1].includes(String(w.a))) waBad.push(`${id}[${k}]: last step does not state the answer`);
    const pic = WKM.pics(w.pic || []) + WKM.pics(w.draw || []);
    if (/undefined|NaN|\[object/.test(pic)) waBad.push(`${id}[${k}]: picture is broken`);
    /* the example must apply to at least one question its gens make */
    if (w.gens && !w.gens.some(g => WKM.applies(w, MP.makeOne(id, g, 5, 2)))) waBad.push(`${id}[${k}]: never applies`);
  });
});
ok(!waBad.length, 'authored worked examples are well formed: ' + waBad.join('; '));
/* MPA-12 follow-up: authored examples in every grade K–5, and for at least 100 question types (most of them have no staged hint) */
ok(['K', '1', '2', '3', '4', '5'].every(g => Object.keys(MP.WORKED).some(id => (MP.T.find(t => t.id === id) || {}).g === g)), 'authored worked examples in every grade');
{ let na = 0; MP.T.filter(t => /^[K1-5]$/.test(t.g)).forEach(t => t.gens.forEach((g, i) => { const q = MP.makeOne(t.id, i, 11, 2); if (q && (WKM.build(q, 5, 1) || {}).src === 'authored') na++; }));
  ok(na >= 100, `authored worked examples cover at least 100 question types (${na})`); }
/* fading: Easy shows every step with a picture where there is one, Medium all but the last, Hard one at a time */
const wq = MP.makeOne('k6', 0, 11, 1);
eq([1, 2, 3].map(l => WKM.build(wq, 5, l).mode), ['all', 'last', 'step'], 'fading mode by level');
ok(!!WKM.build(wq, 5, 1).pic && !WKM.build(wq, 5, 3).pic, 'Easy has the objects picture, Hard has numbers only');
ok(WKM.build({ cl: ['a', 'b', 'c'], topic: 'k6', gen: 0 }, 1, 1) === null, 'no worked example for contest questions (they have the hint ladder)');
eq(WKM.fillQ('8 + 5 = ?', '13'), '8 + 5 = <b class="wk-ans">13</b>', 'the unknown in a hint becomes the answer');
eq(WKM.fillQ('How many?', '3'), 'How many?', 'a question mark in a sentence stays');
eq(WKM.sentences('Each jump is 0.1 (one tenth). So 0.3 is 3 jumps.').length, 2, 'decimals do not split sentences');

/* ---------- play.js (MPA-15) ---------- */
const PL = MP.PLAY;
ok(PL.STORIES.length >= 3 && PL.STORIES.every(s => s.ch.length === PL.STORY_N && s.ch.every(c => c.em && c.say && c.win && c.miss) && s.end && s.end.say), 'every story has 5 chapters with a scene, a win line and a gentle miss line');
ok(PL.STORIES.every(s => s.ch.every(c => !/(lose|lost|fail|wrong|bad)/i.test(c.miss))), 'miss lines never say lost, failed or wrong');
ok(PL.story(1, PL.story(1).id).id !== PL.story(1).id, 'the next story differs from the last one');
let fBad = [];
Object.keys(PL.FACTS).forEach(id => [1, 2, 3].forEach(l => [3, 77, 9001].forEach(sd => {
  const qs = PL.factRound(id, l, sd), fk = new Set();
  if (qs.length !== PL.FACT_N) fBad.push(`${id} L${l}: ${qs.length} facts`);
  qs.forEach(q => { if (!PL.isFact(q, PL.FACTS[id].ops, PL.FACTS[id].cap)) fBad.push(`${id} L${l}: not a bare fact: ${wplain(q.t)}`); (q.fk || []).forEach(k => { if (fk.has(k)) fBad.push(`${id} L${l}: repeated fact`); fk.add(k); }); if (q.lv !== l) fBad.push(`${id}: level ${q.lv} in an L${l} round`); });
})));
ok(!fBad.length, 'fact rounds: 10 different bare facts of the right kind at the chosen level: ' + fBad.slice(0, 4).join('; '));
const fp = {};
let rr = PL.record(fp, 'add20', 2, 6, 80, 1);
ok(rr.first && rr.isNew && PL.best(fp, 'add20', 2).ok === 6, 'first fact round sets the best');
rr = PL.record(fp, 'add20', 2, 5, 40, 2);
ok(!rr.isNew && PL.best(fp, 'add20', 2).ok === 6 && /1 more/.test(PL.factMsg(rr, 5)), 'a lower score keeps the best and says how close it was');
rr = PL.record(fp, 'add20', 2, 6, 70, 3);
ok(rr.isNew && rr.faster && /10 seconds quicker/.test(PL.factMsg(rr, 6)), 'same score, faster: new best');
rr = PL.record(fp, 'add20', 2, 8, 99, 4);
ok(rr.isNew && PL.best(fp, 'add20', 2).ok === 8 && !PL.best(fp, 'add20', 3), 'a higher score is a new best, per level');
ok(!/beat it/.test(PL.factMsg(PL.record({}, 'kadd', 1, 10, 50, 1), 10)), 'a perfect first score does not ask to beat it');
const mp = {}; PL.count(mp, 's', 'start', 1); PL.count(mp, 's', 'start', 2); PL.count(mp, 's', 'done', 3);
eq(PL.stats(mp).map(r => [r.k, r.start, r.done, r.rate]), [['s', 2, 1, 50], ['f', 0, 0, null]], 'mode counters and completion rate');
eq(PL.topicFacts('g1_5'), ['add20'], 'a topic links to its fact set');

/* ---------- backup.js (MPA-32) ---------- */
require(path.join(__dirname, '..', 'backup.js'));
const BK = globalThis.MP.BACKUP;
const NOW = new Date(2026, 11, 8, 12).getTime();
const prof = (name, prog, extra) => Object.assign({ name, av: '🦊', prog }, extra || {});
const local = { v: 2, current: 'Ana', pin: 'h', pinSalt: 's', profiles: {
  Ana: prof('Ana', { k1: { best: 3, att: 4, lvs: { 1: 3, 2: 2 }, date: 10 }, k2: { best: 1, att: 1, lvs: { 2: 1 }, date: 20 } },
    { rev: { 'k2#0': { topic: 'k2', gen: 0, step: 1, due: 5 } }, mis: { 'no-carry': { n: 2, topics: { k2: 2 } } }, log: [{ d: 1, k: 'q' }, { d: 3, k: 'q' }],
      goal: { n: 2, met: [1, 3] }, garden: { pts: 40, day: 3 }, fbest: { 'add20:2': { ok: 8, n: 10, sec: 90, d: 3 } }, modes: { s: { start: 2, done: 1 }, story: 'fox' } }) } };
const fileStore = { v: 2, profiles: {
  Ana: prof('Ana', { k1: { best: 2, att: 6, lvs: { 1: 2, 3: 1 }, date: 30 }, k3: { best: 2, att: 2, lvs: { 2: 2 }, date: 25 } },
    { rev: { 'k2#0': { topic: 'k2', gen: 0, step: 0, due: 2 }, 'k3#1': { topic: 'k3', gen: 1, step: 0, due: 9 } }, mis: { 'no-carry': { n: 5, topics: { k2: 1, k3: 4 } } },
      log: [{ d: 1, k: 'q' }, { d: 2, k: 'r' }], goal: { n: 1, met: [2] }, garden: { pts: 25, day: 9 }, fbest: { 'add20:2': { ok: 8, n: 10, sec: 70, d: 2 }, 'kadd:1': { ok: 5, n: 10, sec: 50, d: 1 } }, modes: { s: { start: 1, done: 1 }, f: { start: 3, done: 3 } } }),
  Ben: prof('Ben', { g1_1: { best: 3, att: 1, date: 5 } }, { av: '🐼' }) }, pin: 'other' };
const file = JSON.stringify(BK.pack(fileStore, NOW - 864e5));
ok(!/"pin"/.test(file) && /mathpath-backup/.test(file), 'backup file has the kind and no PIN');
eq(BK.fileName(NOW), 'mathpath-backup-2026-12-08.json', 'backup file name has the date');
const pf = BK.parse(file);
ok(pf.ok && Object.keys(pf.profiles).length === 2, 'backup file parses: ' + pf.err);
const before = JSON.stringify(local);
const m1 = BK.merge(local, pf);
eq(JSON.stringify(local), before, 'merge does not change the store passed in');
const A = m1.store.profiles.Ana;
eq([A.prog.k1.best, A.prog.k1.att, A.prog.k1.lvs], [3, 6, { 1: 3, 2: 2, 3: 1 }], 'stars and level stars take the higher value');
eq(A.prog.k2.best, 1, 'a topic only on the device is kept');
eq(A.prog.k3.best, 2, 'a topic only in the backup is added');
eq(A.rev['k2#0'].step, 1, 'the device\'s review schedule wins for an item on both');
ok(!!A.rev['k3#1'], 'review items from the backup are added');
eq(A.mis['no-carry'].n, 5, 'mix-up counts take the higher value');
eq(A.mis['no-carry'].topics, { k2: 2, k3: 4 }, 'mix-up topic counts merge per topic');
eq(A.log.map(e => e.d), [1, 2, 3], 'round logs are joined without duplicates, oldest first');
eq([A.goal.n, A.goal.met], [2, [1, 2, 3]], 'goal days joined; the device\'s goal setting stays');
eq(A.garden, { pts: 40, day: 9 }, 'garden points never go down');
eq([A.fbest['add20:2'].sec, !!A.fbest['kadd:1']], [70, true], 'the better fact-game best wins (same score, quicker)');
eq([A.modes.s.start, A.modes.f.done, A.modes.story], [2, 3, 'fox'], 'play-mode counters take the higher value');
eq(m1.store.pin, 'h', 'restore never changes the PIN');
eq([m1.res.added, m1.res.merged], [['Ben'], ['Ana']], 'new learner added, existing learner merged');
eq(m1.store.profiles.Ben.av, '🐼', 'added learner keeps its avatar');
const m2 = BK.merge(m1.store, pf);
eq(JSON.stringify(m2.store.profiles), JSON.stringify(m1.store.profiles), 'restoring the same file twice changes nothing (idempotent)');
/* never lowers: random stores, every topic's best after the merge is at least the device's and the file's */
let lowered = 0;
for (let k = 0; k < 200; k++) {
  const rnd = () => { const pr = {}; ['k1', 'k2', 'k3', 'g1_1'].forEach(id => { if (Math.random() < .7) pr[id] = { best: Math.floor(Math.random() * 4), att: Math.floor(Math.random() * 5), lvs: { 1: Math.floor(Math.random() * 4), 3: Math.floor(Math.random() * 4) }, date: Math.random() * 100 }; }); return { v: 2, profiles: { Kim: prof('Kim', pr) } }; };
  const a = rnd(), b = rnd(), r1 = BK.merge(a, BK.parse(JSON.stringify(BK.pack(b, NOW)))).store, r2 = BK.merge(b, BK.parse(JSON.stringify(BK.pack(a, NOW)))).store;
  ['k1', 'k2', 'k3', 'g1_1'].forEach(id => {
    const got = (r1.profiles.Kim.prog[id] || { best: 0 }).best, want = Math.max((a.profiles.Kim.prog[id] || { best: 0 }).best, (b.profiles.Kim.prog[id] || { best: 0 }).best);
    if (got !== want || (r2.profiles.Kim.prog[id] || { best: 0 }).best !== want) lowered++;
    [1, 3].forEach(l => { const lv = x => ((x.profiles.Kim.prog[id] || {}).lvs || {})[l] || 0; if (lv(r1) < Math.max(lv(a), lv(b))) lowered++; });
  });
  if (BK.stars(r1.profiles.Kim) !== BK.stars(r2.profiles.Kim)) lowered++;
}
eq(lowered, 0, 'restore never lowers stars and gives the same stars in either order (200 random pairs)');
/* reset after the backup: the backup does not bring the stars back */
const resetStore = { v: 2, profiles: { Ana: prof('Ana', {}, { resetAt: NOW }) } };
const pv = BK.preview(resetStore, pf);
eq(pv.map(r => [r.name, r.act]), [['Ana', 'skip'], ['Ben', 'add']], 'preview: a learner reset after the backup is skipped');
const m3 = BK.merge(resetStore, pf);
eq([BK.stars(m3.store.profiles.Ana), m3.res.skipped], [0, ['Ana']], 'reset after the backup sticks');
const oldReset = BK.merge({ v: 2, profiles: { Ana: prof('Ana', {}, { resetAt: NOW - 3 * 864e5 }) } }, pf);
eq(BK.stars(oldReset.store.profiles.Ana), 4, 'a backup made after the reset is restored');
eq(BK.preview(local, pf).find(r => r.name === 'Ana'), { name: 'Ana', av: '🦊', inFile: 4, onDevice: 4, after: 6, act: 'merge' }, 'preview shows stars before and after');
/* damaged and hostile files */
const bad = t => BK.parse(t);
ok(!bad('').ok && !bad('not json').ok && !bad('[]').ok && !bad('{"kind":"other","data":{}}').ok, 'non-backups are rejected');
ok(/newer/.test(bad(JSON.stringify({ kind: 'mathpath-backup', v: 9, at: 1, data: { profiles: { A: { prog: {} } } } })).err), 'a backup from a newer app version is refused with a clear message');
ok(!bad(JSON.stringify({ kind: 'mathpath-backup', v: 1, at: 1, data: { profiles: {} } })).ok, 'a backup with no learners is rejected');
ok(!bad(JSON.stringify({ kind: 'mathpath-backup', v: 1, at: 1, data: { profiles: { 'A name that is far too long': { prog: {} } } } })).ok, 'a learner name over 16 characters is rejected');
ok(!bad('{"kind":"mathpath-backup","v":1,"at":1,"data":{"profiles":{"__proto__":{"prog":{}}}}}').ok, 'a learner called __proto__ is rejected');
const hostile = bad('{"kind":"mathpath-backup","v":1,"at":1,"data":{"profiles":{"Eve":{"prog":{"__proto__":{"polluted":1},"k1":{"best":3}},"constructor":{"x":1}}}}}');
ok(hostile.ok && !('polluted' in {}) && !Object.prototype.hasOwnProperty.call(hostile.profiles.Eve.prog, '__proto__') && !Object.prototype.hasOwnProperty.call(hostile.profiles.Eve, 'constructor'), 'prototype keys are dropped');
let deep = '1'; for (let i = 0; i < 40; i++) deep = `{"a":${deep}}`;
ok(!bad(`{"kind":"mathpath-backup","v":1,"at":1,"data":{"profiles":{"A":{"prog":{},"x":${deep}}}}}`).ok, 'very deeply nested files are rejected');
ok(!bad('x'.repeat(BK.MAX_BYTES + 1)).ok, 'files over the size limit are rejected');
eq(bad(JSON.stringify({ kind: 'mathpath-backup', v: 1, at: 1, data: { profiles: { Zed: { prog: [], av: '<img src=x onerror=alert(1)>' } } } })).profiles.Zed, { prog: {}, av: '🦊', name: 'Zed' }, 'bad avatar and progress are replaced with safe defaults');
/* notices on Home */
eq(BK.notice({ profiles: { A: prof('A', {}) } }, NOW), null, 'no notice before any progress');
eq(BK.notice({ profiles: { A: prof('A', { k1: { best: 1 } }) } }, NOW), 'first', 'first notice once there are stars');
eq(BK.notice({ bkSeen: 1, since: NOW - 5 * 864e5, profiles: { A: prof('A', { k1: { best: 1 } }) } }, NOW), null, 'no reminder in the first 14 days');
eq(BK.notice({ bkSeen: 1, since: NOW - 15 * 864e5, profiles: { A: prof('A', { k1: { best: 1 } }) } }, NOW), 'remind', 'reminder after 14 days without a backup');
eq(BK.notice({ bkSeen: 1, since: NOW - 30 * 864e5, bkAt: NOW - 2 * 864e5, profiles: { A: prof('A', { k1: { best: 1 } }) } }, NOW), null, 'a recent backup stops the reminder');
eq(BK.notice({ bkSeen: 1, since: NOW - 30 * 864e5, bkSnooze: NOW + 864e5, profiles: { A: prof('A', { k1: { best: 1 } }) } }, NOW), null, '"Later" snoozes the reminder');

/* ---------- lessons.js (MPA-20) ---------- */
globalThis.window = globalThis;
['curriculum.js', 'curriculum35.js', 'speech.js', 'worked.js', 'lessons.js'].forEach(f => require(path.join(__dirname, '..', f)));
const LS = globalThis.MP.LESSON, LT = globalThis.MP.T;
const lids = Object.keys(LS.LESSONS);
ok(lids.length >= 20, `at least 20 lessons (${lids.length})`);
eq(lids.filter(id => !LT.some(t => t.id === id)), [], 'every lesson belongs to a real topic');
ok(['K', '1', '2', '3', '4', '5'].every(g => lids.some(id => LT.find(t => t.id === id).g === g)), 'every grade K–5 has a lesson');
lids.forEach(id => {
  const L = LS.LESSONS[id], sec = LS.totalMs(id) / 1000, slow = LS.totalMs(id, .7) / 1000;
  ok(L.name && L.scenes.length >= 4 && L.scenes.length <= 8, `${id}: 4–8 scenes (${L.scenes.length})`);
  ok(sec >= 30 && sec <= 90, `${id}: 30–90 seconds at normal speed (${Math.round(sec)} s)`);
  ok(slow > sec, `${id}: slow read-aloud gives more time per scene`);
  L.scenes.forEach((sc, i) => {
    const h = LS.pic(sc);
    ok(sc.cap && sc.cap.length <= 140, `${id} scene ${i + 1}: caption present and short`);
    ok(sc.pic.length && !/undefined|NaN|\[object|null/.test(h), `${id} scene ${i + 1}: picture renders (${h.slice(0, 80)})`);
    ok(/role="img"[^>]*aria-label="[^"]+"|aria-label="[^"]+"[^>]*role="img"/.test(h), `${id} scene ${i + 1}: picture has a text alternative`);
    ok(!/\{_\}|undefined/.test(globalThis.MP.SAY.text(sc.cap)), `${id} scene ${i + 1}: caption reads aloud cleanly`);
  });
});
ok(/3 fourths/.test(globalThis.MP.SAY.text(LS.LESSONS.g3_9.scenes[3].cap)), 'fractions in captions are read as words');

/* ---------- analytics.js (MPA-33) ---------- */
require(path.join(__dirname, '..', 'analytics.js'));
{
  const AN = globalThis.MP.AN, D0 = 20437; /* 2025-12-15, a Monday */
  eq(AN.iso(AN.week(D0)), '2025-12-15', 'a Monday starts its own week');
  eq(AN.iso(AN.week(D0 + 6)), '2025-12-15', 'Sunday belongs to the week that started on Monday');
  eq(AN.iso(AN.week(D0 + 7)), '2025-12-22', 'next Monday starts a new week');
  const off = AN.start(false, D0);
  ok(!AN.ev(off, D0, 'start', { k: 'p', l: 2 }) && !Object.keys(off.wk).length, 'nothing is counted unless a grown-up opted in');
  ok(!AN.ev(undefined, D0, 'start', { k: 'p' }), 'no state: nothing counted');
  const a = AN.start(true, D0);
  AN.ev(a, D0, 'start', { k: 'p', l: 3 }); AN.ev(a, D0, 'start', { k: 'p', l: 3 }); AN.ev(a, D0, 'start', { k: 'm' });
  AN.ev(a, D0, 'quit', { k: 'p', i: 4 }); AN.ev(a, D0, 'quit', { k: 'p', i: 40 });
  AN.ev(a, D0, 'finish', { k: 'p', first: true, act: true, ret: false });
  AN.ev(a, D0 + 1, 'done', { t: 'g2_8', r: 4, days: 2 });
  AN.ev(a, D0 + 1, 'outcome', { l: 2, n: 1, ok: 6, q: 10 }); AN.ev(a, D0 + 1, 'outcome', { l: 2, n: 9, ok: 15, q: 10 });
  AN.ev(a, D0, 'inst', { what: 'ask' });
  ok(!AN.ev(a, D0, 'done', { t: 'Mia’s secret', r: 1 }), 'only curriculum-style topic ids are kept');
  ok(!AN.ev(a, D0, 'quit', { k: 'zzz', i: 1 }) && !AN.ev(a, D0, 'nope', {}), 'unknown kinds and events are refused');
  const b = a.wk[AN.week(D0)];
  eq([b.st.p, b.st.m, b.lv[3], b.fin.p, b.first, b.act], [2, 1, 2, 1, 1, 1], 'start, level, finish, first round and active learner counted');
  eq(b.quit.p, [0, 0, 0, 0, 1, 0, 0, 0, 0, 1], 'drop-off by question, late quits in the last bucket');
  eq([b.done.g2_8, b.t3r[3], b.t3d[1]], [1, 1, 1], 'topic completion with rounds (4–5) and days (1–3) to 3 stars');
  eq([b.oc[2][1], b.oc[2][6]], [[6, 10], [10, 10]], 'accuracy by attempt; repeats past 6 go together; right never above asked');
  /* per-learner weekly activity */
  const lp = {};
  eq(AN.seen(lp, D0), { act: true, ret: false }, 'first round of the week');
  eq(AN.seen(lp, D0 + 2), { act: false, ret: false }, 'same week: not counted again');
  eq(AN.seen(lp, D0 + 8), { act: true, ret: true }, 'active the week before: returning');
  /* only the last 26 weeks are kept */
  const old = AN.start(true, D0);
  for (let w = 0; w < 30; w++) AN.ev(old, D0 + 7 * w, 'start', { k: 'r' });
  ok(Object.keys(old.wk).length === AN.KEEP_WEEKS && !old.wk[D0] && old.wk[D0 + 7 * 29], 'keeps the last 26 weeks');
  /* the summary has no names, no free text and no identifiers */
  const store = { profiles: { Mia: { name: 'Mia', av: '🦊', prog: {} } }, an: a };
  const sum = AN.summary(a, D0 + 1, Object.keys(store.profiles).length), txt = JSON.stringify(sum);
  ok(!/Mia|🦊|"since"|"on"/.test(txt), 'summary holds no learner names, avatars or settings');
  eq([sum.kind, sum.week, sum.learners, Object.keys(sum.weeks)], ['mathpath-usage', '2025-12-15', 1, ['2025-12-15']], 'summary header');
  const strs = []; JSON.stringify(sum, (k, v) => { if (typeof v === 'string') strs.push(v); return v; });
  ok(strs.every(v => /^(MathPath|mathpath-usage|\d{4}-\d{2}-\d{2})$/.test(v)), 'the only string values are the app name, kind and week dates');
  /* the dashboard reads summaries strictly */
  const v = AN.validate(txt);
  ok(v.ok && v.sum.weeks['2025-12-15'].st.p === 2, 'a summary round-trips through validate()');
  const evil = JSON.parse(txt); evil.weeks['2025-12-15'].note = 'Mia lives at …'; evil.weeks['2025-12-15'].done['Mia Smith'] = 3; evil.weeks['2025-12-15'].st.p = -5; evil.name = 'Mia';
  evil.weeks['2025-12-16'] = { st: { p: 1 } }; evil.weeks.__proto__ = { x: 1 };
  const ve = AN.validate(JSON.stringify(evil)), vt = JSON.stringify(ve.sum);
  ok(ve.ok && !/Mia|note|lives/.test(vt) && ve.sum.weeks['2025-12-15'].st.p === 0 && !ve.sum.weeks['2025-12-16'], 'validate() drops unknown fields, free text, bad ids, negative counts and non-Monday weeks');
  ok(!AN.validate('{"kind":"mathpath-backup"}').ok && !AN.validate('nope').ok && !AN.validate(JSON.stringify({ kind: 'mathpath-usage', weeks: {} })).ok, 'validate() refuses other files');
  /* merging devices and the weekly report */
  const a2 = AN.start(true, D0); AN.ev(a2, D0, 'start', { k: 'p', l: 1 }); AN.ev(a2, D0, 'finish', { k: 'p', act: true, ret: true }); AN.ev(a2, D0 + 7, 'start', { k: 'm' }); AN.ev(a2, D0 + 7, 'finish', { k: 'm', act: true });
  const m = AN.merge([v.sum, AN.validate(JSON.stringify(AN.summary(a2, D0 + 7, 2))).sum]);
  eq([m.devices, m.learners, Object.keys(m.weeks).sort()], [2, 3, ['2025-12-15', '2025-12-22']], 'merge adds devices and weeks');
  const r = AN.report(m);
  eq(r.rows.map(x => [x.week, x.started, x.finished, x.act, x.ret]), [['2025-12-15', 4, 2, 2, 1], ['2025-12-22', 1, 1, 1, 0]], 'weekly rows');
  eq([r.rows[0].mockRate, r.rows[1].mockRate, r.lvMix], [0, 1, [1, 0, 2]], 'mock completion rate and level mix');
  eq([r.acc[1][0].acc, r.acc[1][5].acc, r.acc[0][0]], [.6, 1, null], 'accuracy by attempt number per level');
  eq(r.topDone, [['g2_8', 1]], 'topics completed');
  eq(AN.report(m, '2025-12-22').rows.length, 1, 'report for a range of weeks');
}

/* ---------- install.js (MPA-36) ---------- */
require(path.join(__dirname, '..', 'install.js'));
{
  const I = globalThis.MP.INSTALL;
  const UA = {
    iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
    iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/122.0.6261.89 Mobile/15E148 Safari/604.1',
    ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
    macSafari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
    macSafari16: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Safari/605.1.15',
    android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36',
    winChrome: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    winEdge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36 Edg/122.0.0.0',
    firefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:123.0) Gecko/20100101 Firefox/123.0'
  };
  eq(I.way({ ua: UA.iphone }), 'ios', 'iPhone Safari');
  eq(I.way({ ua: UA.iphoneChrome }), 'ios-other', 'iPhone Chrome');
  eq(I.way({ ua: UA.ipad, touch: true }), 'ios', 'iPad (reports a Mac, has touch)');
  eq(I.way({ ua: UA.macSafari }), 'mac-safari', 'Safari 17 on a Mac');
  eq(I.way({ ua: UA.macSafari16 }), 'none', 'older Safari on a Mac cannot install');
  eq(I.way({ ua: UA.android }), 'android', 'Android before the prompt');
  eq(I.way({ ua: UA.android, prompt: true }), 'prompt', 'Android with the prompt');
  eq([I.way({ ua: UA.winChrome }), I.way({ ua: UA.winEdge }), I.way({ ua: UA.winEdge, prompt: true })], ['desktop', 'desktop', 'prompt'], 'Chrome / Edge on a computer');
  eq(I.way({ ua: UA.firefox }), 'none', 'Firefox on a computer cannot install');
  eq(I.way({ ua: UA.iphone, standalone: true }), 'installed', 'running from the home screen');
  eq(I.way({ ua: UA.iphone + ' MathPathApp' }), 'installed', 'inside the App Store wrapper');
  ['prompt', 'ios', 'ios-other', 'mac-safari', 'android', 'desktop', 'none', 'installed'].forEach(w => ok(I.steps(w).length >= 1 && I.steps(w).every(s => s.length > 10), `steps for ${w}`));
  ok(I.ownStorage('ios') && !I.ownStorage('android'), 'iOS home-screen apps keep their own storage');
  const now = 1.8e12;
  ok(!I.offer({}, now, 0, 'ios'), 'no install card before the first finished round');
  ok(I.offer({}, now, 1, 'ios') && I.offer(undefined, now, 3, 'prompt'), 'install card after a round');
  ok(!I.offer({}, now, 5, 'none') && !I.offer({}, now, 5, 'installed'), 'no card where install is impossible or done');
  ok(!I.offer({ never: 1 }, now, 5, 'ios') && !I.offer({ at: now }, now, 5, 'ios'), 'no card after "Don’t show again" or once installed');
  const sn = I.snooze({}, now);
  ok(!I.offer(sn, now + 13 * 864e5, 5, 'ios') && I.offer(sn, now + 15 * 864e5, 5, 'ios'), '"Not now" hides the card for 14 days');
}

/* ---------- i18n.js + i18n_es.js + speech.js Spanish (MPA-25) ---------- */
{
  globalThis.window = globalThis;
  require(path.join(__dirname, '..', 'curriculum.js')); require(path.join(__dirname, '..', 'curriculum35.js')); require(path.join(__dirname, '..', 'contest.js'));
  require(path.join(__dirname, '..', 'i18n.js')); require(path.join(__dirname, '..', 'i18n_es.js')); require(path.join(__dirname, '..', 'speech.js'));
  const I = globalThis.MP.I18N, S = globalThis.MP.SAY;
  eq(I.list().slice(0, 2), ['en', 'es'], 'English and Spanish are offered');
  eq(I.tr('Count Numbers to 20', 'es'), 'Contar números hasta 20', 'exact entry');
  eq(I.tr('  Count Numbers to 20 ', 'es'), ' Contar números hasta 20 ', 'leading and trailing spaces kept');
  eq(I.tr('Count Numbers to 20', 'en'), 'Count Numbers to 20', 'English is the source');
  eq(I.tr('How many dogs?', 'es'), '¿Cuántos perros hay?', 'noun, masculine');
  eq(I.tr('How many frogs?', 'es'), '¿Cuántas ranas hay?', 'noun, feminine');
  eq(I.tr('There are 5 frogs in the pond. Some frogs swim away. Now there are 2 frogs in the pond. How many frogs swam away?', 'es'),
    'Hay 5 ranas en el estanque. Se van nadando algunas ranas. Ahora hay 2 ranas en el estanque. ¿Cuántas ranas se fueron nadando?', 'word problem, sentence by sentence');
  eq(I.tr('Eli has 23 beads. Eli puts them in bags of 10. How many full bags can Eli make?', 'es'), 'Eli tiene 23 cuentas. Eli las pone en bolsas de 10. ¿Cuántas bolsas llenas puede hacer Eli?',
    'gender carried from an earlier sentence ([los|las])');
  eq(I.tr('1,000 + 250 = 1,250 so 1,250 − 250 = 1,000', 'es'), '1,000 + 250 = 1,250, así que 1,250 − 250 = 1,000', 'numbers with thousands separators');
  eq(I.tr('There are 5 frogs in the pond. Zork blorp the frogs.', 'es'), null, 'never half translated: one unknown sentence keeps it all in English');
  ok(I.missing.has('There are 5 frogs in the pond. Zork blorp the frogs.'), 'untranslated text is listed for the audit');
  eq(I.tr('12 + 5 = 17', 'es'), '12 + 5 = 17', 'no words: left as it is');
  eq(I.tr('K.CC.A.3, K.CC.B.4–5', 'es'), 'K.CC.A.3, K.CC.B.4–5', 'standard codes are left as they are');
  eq(I.tr('square?', 'es', '?'), '?', 'previous-word context (hundred chart "? square?")');
  eq(I.tr('square?', 'es', 'every'), 'cuadrado?', 'same word without that context');
  I.keep(['Zork']); eq(I.tr('Zork', 'es'), 'Zork', 'learner names are kept');
  eq(I.tr('¿Cuántos perros hay?', 'es'), '¿Cuántos perros hay?', 'a translation seen again is not translated twice');
  const h = I.html('Which number is <b>greater</b>? {_}', 'es');
  eq([h.ok, h.html], [true, '¿Qué número es <b>mayor</b>? {_}'], 'HTML: each piece between tags, the blank kept');
  const h2 = I.html('Zork <b>blorp</b>', 'es'); eq([h2.ok, h2.html, h2.lang], [false, 'Zork <b>blorp</b>', 'en'], 'HTML that cannot be translated stays English');
  I.add('xx', { exact: { 'Price': 'Prix' }, rules: [['{n} cents', '$1 c']] }, { name: 'Test', loc: 'fr-FR', dec: ',', group: '.', review: { status: 'pending' } });
  eq(I.tr('3.5 cents', 'xx'), '3,5 c', 'comma-decimal locale rewrites numbers in translated text');
  eq(I.tr('1,250.75 cents', 'xx'), '1.250,75 c', 'and the thousands separator');
  eq(I.label('es'), 'Español (beta)', 'an unreviewed language is labelled beta');
  delete I.LANGS.xx; delete I._tables.xx;
  const T = globalThis.MP.T, noName = T.filter(t => I.tr(t.name, 'es') == null).map(t => t.id);
  eq(noName, [], 'every topic has a Spanish title');
  eq(S.text('3/4 + 1/4 = {_}', 'es'), '3 cuartos más 1 cuarto es igual a cuánto?', 'Spanish read-aloud: fractions and symbols');
  eq(S.text('2 1/2 − 1 × 6 ÷ 3', 'es'), '2 y 1 medio menos 1 por 6 dividido entre 3', 'Spanish read-aloud: mixed number, ×, ÷');
  eq(S.choices({ c: ['5', '6', '7'] }, 'es'), '¿Es 5, 6 o 7?', 'Spanish choices sentence');
  eq(S.choices({ c: ['even', 'odd'] }, 'es', x => I.t(x, 'es')), '¿Es par o impar?', 'word choices are translated');
  eq(S.text('12 − 5 = {_}'), '12 minus 5 equals?', 'English read-aloud unchanged');
}

/* ---------- notes.js and activities.js (MPA-41, MPA-42) ---------- */
{
  for (const f of ['curriculum.js', 'curriculum35.js', 'notes.js', 'activities.js']) require(path.join(__dirname, '..', f));
  const { T, GRADES, NOTES, ACTS } = globalThis.MP, ids = new Set(T.map(t => t.id));
  const str = x => typeof x === 'string' && x.trim().length > 3;
  Object.entries(ACTS).forEach(([id, a]) => {
    ok(ids.has(id), `activity ${id}: no such topic`);
    ok(str(a.name) && str(a.time) && str(a.talk), `activity ${id}: name, time and talk question are required`);
    ok(Array.isArray(a.mat) && a.mat.length >= 1 && a.mat.every(str), `activity ${id}: needs at least one material`);
    ok(Array.isArray(a.steps) && a.steps.length >= 3 && a.steps.length <= 5 && a.steps.every(str), `activity ${id}: 3 to 5 steps`);
    ok(a.more === undefined || str(a.more), `activity ${id}: empty easier/harder tip`);
  });
  Object.entries(NOTES).forEach(([id, x]) => {
    ok(ids.has(id), `notes ${id}: no such topic`);
    ok(str(x.why), `notes ${id}: why it matters is required`);
    ok(Array.isArray(x.mis) && x.mis.length >= 2 && x.mis.length <= 4 && x.mis.every(m => str(m.m) && str(m.fix)), `notes ${id}: 2 to 4 misconceptions, each with a fix`);
    ok(Array.isArray(x.ask) && x.ask.length >= 2 && x.ask.length <= 3 && x.ask.every(str), `notes ${id}: 2 or 3 talk-about-it questions`);
    const all = [x.why, ...x.mis.flatMap(m => [m.m, m.fix]), ...x.ask].join(' ');
    ok(!/[<>&]/.test(all), `notes ${id}: notes are inserted as HTML, so < > & are not allowed`);
  });
  /* roll-outs 1 and 2: every K–5 topic has both a home activity and grown-up notes */
  const k5 = T.filter(t => ['K', '1', '2', '3', '4', '5'].includes(t.g));
  ok(k5.length >= 90, 'K–5 topics loaded');
  eq(k5.filter(t => !ACTS[t.id]).map(t => t.id), [], 'every K–5 topic has a Try it at home card');
  eq(k5.filter(t => !NOTES[t.id]).map(t => t.id), [], 'every K–5 topic has grown-up notes');
  const names = Object.values(ACTS).map(a => a.name);
  eq(names.filter((x, i) => names.indexOf(x) !== i), [], 'activity names are unique');
  ok(GRADES.length > 0, 'grades loaded');
}

/* ---------- errlog.js (MPA-31): problem log with no personal data ---------- */
{
  require(path.join(__dirname, '..', 'errlog.js'));
  const E = globalThis.MPERR, kids = ['Mia', 'Ana María', 'Al'];
  eq(E.clean("Cannot read properties of undefined (reading 'lvs')", kids), "Cannot read properties of undefined (reading 'lvs')", 'code words in an error are kept');
  eq(E.clean('Uncaught TypeError: no topic for Mia', kids), 'Uncaught TypeError: no topic for (name)', 'a learner name is replaced');
  ok(!/Ana|María/.test(E.clean('bad profile ana maría: x', kids)), 'names with spaces, accents or other case are replaced');
  ok(/Also/.test(E.clean('Also broken', kids)), 'a short name is not replaced inside another word');
  eq(E.clean('Unexpected token \'a\', "{"name":"Zed Smith"" is not valid JSON', []).includes('Smith'), false, 'saved data quoted by a JSON error is dropped');
  eq(E.clean('note "my son cannot see it" failed', []), 'note "…" failed', 'quoted free text is dropped');
  ok(!/Zed/.test(E.clean('cut short "Zed Smith was', [])), 'an unfinished quote is dropped');
  ok(!/@|example/.test(E.clean('mail me@example.com', [])), 'e-mail addresses are dropped');
  eq(E.clean('Failed to load https://site.example/a/app.js?x=secret now', []), 'Failed to load (app.js) now', 'web addresses keep only the file name');
  ok(E.clean('x '.repeat(900), []).length <= 160, 'long messages are cut');
  eq([E.file('https://a.b/c/app.js?v=1'), E.file('https://a.b/secret'), E.file('')], ['app.js', '', ''], 'file name only');
  eq([E.screen('#/q/g2_8?l=1'), E.screen(''), E.screen('#/w?c=4-c-x'), E.screen('#/x/Mia%20Smith/hello')], ['q/g2_8', 'home', 'w', 'x'], 'screen is the route and topic only');
  const UA = { 'Chrome 128 / Android': 'Mozilla/5.0 (Linux; Android 14; SM-X200) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36', 'Safari 17 / iPad': 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1', 'Edge 127 / Windows': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/127.0.0.0 Safari/537.36 Edg/127.0.0.0' };
  Object.entries(UA).forEach(([want, ua]) => eq(E.browser(ua), want, 'browser family and device kind only'));
  const e1 = { m: 'a', w: 'app.js:1:1', p: 'home', v: '1', b: 'x', d: '2026-12-01' };
  const l2 = E.push(E.push([], e1), Object.assign({}, e1, { d: '2026-12-02' }));
  eq([l2.length, l2[0].n, l2[0].d], [1, 2, '2026-12-02'], 'the same problem is one entry with a count and the last day');
  eq(E.push(l2, Object.assign({}, e1, { v: '2' })).length, 2, 'a new build starts a new entry');
  let many = []; for (let i = 0; i < 50; i++) many = E.push(many, Object.assign({}, e1, { m: 'm' + i }));
  eq([many.length, many[E.MAX - 1].m], [E.MAX, 'm49'], 'only the newest problems are kept');
  eq([E.valid(null), E.valid('x'), E.valid([1, null, { m: 5, n: 1 }, { m: 'ok', n: 2, extra: 'Mia' }])], [[], [], [{ m: 'ok', w: '', p: '', v: '', b: '', n: 2, d: '' }]], 'damaged storage is ignored and unknown fields are dropped');
  ok(/app\.js:1:1/.test(E.text(l2)) && /2×/.test(E.text(l2)), 'report text lists place and count');
}

console.log(`${n - fails}/${n} checks passed`);
process.exit(fails ? 1 : 0);
