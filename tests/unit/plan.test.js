/* contest calendar: weekly plan, progress, countdown, mock-session calendar file (MPA-28) */
import { test } from 'node:test';
import { ok, eq } from './helpers.js';
import * as PLAN from '../../src/core/plan.js';

test('plan', () => {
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
});
