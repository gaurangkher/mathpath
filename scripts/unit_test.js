/* Unit tests for the pure helper modules (no browser needed):
     habit.js     daily goal, streak with grace days, quiet hours, calendar reminder (MPA-14)
     mockstats.js contest skills map, point tiers, trend, suggestions, time insight (MPA-26)
   Run: node scripts/unit_test.js   (exit 1 on any failure; CI runs it in the content-audit job) */
'use strict';
const path = require('path');
require(path.join(__dirname, '..', 'habit.js'));
require(path.join(__dirname, '..', 'mockstats.js'));
const { HABIT, MSTAT } = globalThis.MP;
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

console.log(`${n - fails}/${n} checks passed`);
process.exit(fails ? 1 : 0);
