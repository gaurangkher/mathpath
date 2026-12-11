/* Contest plan, countdown and mock reminders (MPA-28).
   A grown-up enters the contest and its date on the Grown-ups page (checked against the official site; dates are never built
   in). src/core/plan.js turns it into a weekly plan of topics and mocks, frozen when it is made. Home shows the countdown, this
   week's steps and progress; mock sessions go to the grown-up's calendar (.ics) and, if allowed, an on-device notification on
   mock days. */
import { topic, topicsOf } from '../content/index.js';
import * as HABIT from '../core/habit.js';
import * as MSTAT from '../core/mockstats.js';
import * as PLAN from '../core/plan.js';
import { today } from './time.js';
import { download } from '../platform/files.js';
import { canNotify, notify, requestPermission } from '../platform/notify.js';
import { me, save, store } from '../state/store.js';

const cplan = () => me() && me().cplan && me().cplan.date != null ? me().cplan : null;
const contestIds = g => topicsOf(g).map(t => t.id);
/* weakest skills from the last mocks (MPA-26), so the plan starts with them */
const planWeak = g => { const p = me(); if (!p) return []; return MSTAT.suggest(MSTAT.skills(MSTAT.recent(p.mocks || [], g)), contestIds(g), topic).filter(x => !/not come up/.test(x.why)).map(x => x.id); };
const planProg = c => PLAN.progress(c, me().log || [], me().mocks || [], today());

/* the form keeps a draft until "Make the plan" (starts from the saved plan or sensible defaults) */
let planDr = null;
function planDraft() {
  if (planDr && planDr.who === store.current) return planDr;
  const c = me().cplan || {}, mo = c.g === 'MO';
  planDr = { who: store.current, c: c.c || (mo ? 'moems' : 'mk'), other: c.other || '', g: c.g || 'KA34', date: c.date != null ? PLAN.ymd(c.date) : '', ok: false, wd: c.wd != null ? c.wd : 6, at: c.at || '10:00', err: '' };
  return planDr;
}
/* one form field changed (C contest, G grade, Date, Wd mock weekday, At time, Ok "I checked the date") */
function planField(f, el) {
  const d = planDraft();
  if (f === 'C') { d.c = el.value; d.ok = false; } else if (f === 'G') d.g = el.value; else if (f === 'Date') { d.date = el.value; d.ok = false; }
  else if (f === 'Wd') d.wd = +el.value; else if (f === 'At') { if (/^\d{2}:\d{2}$/.test(el.value)) d.at = el.value; } else d.ok = el.checked;
  d.err = '';
}
/* the "Make the plan" button is enabled only for a complete, checked draft */
const planReady = d => !!(d.ok && d.date && (d.c !== 'other' || d.other.trim()) && !PLAN.dateProblem(PLAN.dayOf(d.date), today()));
/* saves the plan from the draft; on a problem sets draft.err and returns false */
function planMake() {
  const d = planDraft(), dd = PLAN.dayOf(d.date), prob = PLAN.dateProblem(dd, today());
  if (prob || !d.ok) { d.err = prob || 'Tick the box once you have checked the date on the official site.'; return false; }
  const old = me().cplan, cfg = { c: d.c, other: d.c === 'other' ? d.other.trim().slice(0, 40) : '', g: d.g, date: dd, checked: today(), wd: d.wd, at: d.at, notify: old ? !!old.notify : false };
  const same = old && old.g === cfg.g && old.date === cfg.date && old.weeks;
  me().cplan = same ? PLAN.rebuild(Object.assign({}, old, cfg), today(), contestIds(cfg.g), planWeak(cfg.g)) : PLAN.build(cfg, today(), contestIds(cfg.g), planWeak(cfg.g));
  planDr = null; save();
  return true;
}
function planRebuild() { const c = cplan(); if (c) { me().cplan = PLAN.rebuild(c, today(), contestIds(c.g), planWeak(c.g)); save(); } }
function planRemove() { delete me().cplan; planDr = null; save(); }
function setPlanNotify(on, done) {
  const c = cplan(); if (!c) return;
  if (!on) { c.notify = false; save(); return done(); }
  requestPermission(perm => { c.notify = perm === 'granted'; save(); done(); });
}
const planIcs = () => { const c = cplan(); if (c) download('mathpath-contest-plan.ics', PLAN.ics(c), 'text/calendar'); };

/* runs every minute (src/main.js): on mock days, once, after the mock time and outside the daily-goal quiet hours */
function planTick() {
  const c = cplan(); if (!c || !c.notify || !canNotify() || c.last === today()) return;
  const now = new Date(), hm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0'), r = store.remind || {};
  if (!PLAN.mockToday(c, planProg(c), today()) || HABIT.mins(hm) < HABIT.mins(c.at) || HABIT.inQuiet(hm, r.qs, r.qe)) return;
  c.last = today(); save();
  notify('MathPath', { body: `Mock day: a ${planProg(c).cur.m.k === 'full' ? 'full' : 'mini'} practice mock for ${PLAN.nameOf(c)} is on the plan today. ⏱️`, icon: 'icons/icon-192.png', tag: 'mathpath-mock' });
}

export { cplan, planDraft, planField, planIcs, planMake, planProg, planReady, planRebuild, planRemove, planTick, setPlanNotify };
