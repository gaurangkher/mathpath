/* Daily goal, streak and practice reminders (MPA-14).
   A grown-up sets 1–3 short rounds a day (default 1). Any finished round counts (practice, review, mock). The streak counts
   goal days; one missed day in a row is a rest (grace) day and keeps it. Words stay positive: never "lost". The streak rules
   themselves are in src/core/habit.js.
   Reminders: no server yet, so (1) a daily calendar event the grown-up adds to their own calendar and (2) an on-device
   notification while MathPath is open (or installed and in the background), never during quiet hours. */
import { gradeOf, topic } from '../content/index.js';
import * as HABIT from '../core/habit.js';
import { myLv } from './learner.js';
import { revDue } from './review.js';
import { today } from './time.js';
import { download } from '../platform/files.js';
import { canNotify, notify, requestPermission } from '../platform/notify.js';
import { me, save, store } from '../state/store.js';

const goalState = () => {
  const p = me(), n = HABIT.goalN(p), done = HABIT.roundsOn(p.log, today()), s = HABIT.streak((p.goal && p.goal.met) || [], today());
  return { n, done: Math.min(done, n), s, best: Math.max((p.goal && p.goal.best) || 0, s.n) };
};
/* where "Start a round" goes: today's review, else the last topic at its last level, else the placement or Kindergarten */
function goalHref() {
  const p = me();
  if (revDue().length) return '#/r';
  const last = Object.entries(p.prog || {}).filter(([id]) => topic(id) && !gradeOf(topic(id).g).contest).sort((a, b) => (b[1].date || 0) - (a[1].date || 0))[0];
  if (last) return `#/q/${last[0]}?l=${last[1].lastL || myLv()}`;
  const pt = p.place && p.place.topics && topic(p.place.topics[0]);
  return pt ? `#/t/${pt.id}` : '#/g/K';
}
function setGoal(n) {
  const p = me(); p.goal = p.goal || { met: [] }; p.goal.n = Math.max(1, Math.min(3, +n || 1)); HABIT.mark(p, today()); save();
}

/* reminder settings live on the device (store.remind), not in a profile */
const remind = () => (store.remind = store.remind || { on: false, at: '17:00', qs: '19:30', qe: '07:30', notify: false });
const REMIND_FIELD = { remindAt: 'at', remindQs: 'qs', remindQe: 'qe' };
function setRemind(field, value) {
  if (field === 'on') remind().on = !!value;
  else if (/^\d{2}:\d{2}$/.test(value)) remind()[field] = value; else return;
  save();
}
function setRemindNotify(on, done) {
  const r = remind();
  if (!on) { r.notify = false; save(); return done(); }
  requestPermission(perm => { r.notify = perm === 'granted'; save(); done(); });
}
const remindIcs = () => download('mathpath-daily-goal.ics', HABIT.ics(remind().at, new Date()), 'text/calendar');

/* runs every minute (src/main.js): notifies once on a day the goal is not done yet, at the reminder time, outside quiet hours */
function remindTick() {
  const r = store.remind; if (!r || !r.on || !r.notify || !canNotify()) return;
  const p = me(), done = p ? HABIT.roundsOn(p.log, today()) >= HABIT.goalN(p) : false;
  if (!HABIT.due(r, new Date(), today(), done)) return;
  r.last = today(); save();
  notify('MathPath', { body: p ? `Time for ${p.name}’s 5-minute round. 🌱` : 'Time for a 5-minute round. 🌱', icon: 'icons/icon-192.png', tag: 'mathpath-goal' });
}

export { REMIND_FIELD, goalHref, goalState, remind, remindIcs, remindTick, setGoal, setRemind, setRemindNotify };
