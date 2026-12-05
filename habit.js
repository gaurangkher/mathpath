/* MathPath daily goal and streak (MPA-14). Pure functions, so they can be tested in Node.

   Goal: profile.goal = { n: 1..3 short rounds a day (default 1, a grown-up can change it), met: [day, …] }.
   A day joins `met` when the learner finishes the day's goal (counted from profile.log, so practice, review and mock rounds
   all count). Day numbers are local days since 1970, the same as app.js today().

   Streak with grace days: the streak counts days the goal was met. One missed day in a row is a grace day and does not
   break it; it only ends after two missed days in a row. Today never counts against the streak before it is over.
   Wording is always positive: a streak that ended is "a fresh start", never "lost".

   Reminders (device-level, grown-up controlled): store.remind = { on, at: 'HH:MM', qs: 'HH:MM', qe: 'HH:MM', notify, last }.
   No server yet, so reminders are a daily calendar event (.ics) and an on-device notification while MathPath is open. */
(function (root) {
  'use strict';
  const MET_MAX = 400, GRACE = 1;
  const goalN = p => { const n = p && p.goal && p.goal.n; return n >= 1 && n <= 3 ? n : 1; };
  const roundsOn = (log, day) => (log || []).filter(e => e && e.d === day).length;

  /* call after a round is logged; returns true when this round finished today's goal */
  function mark(p, day) {
    const g = (p.goal = p.goal || { n: 1, met: [] }); g.met = g.met || [];
    if (g.met.includes(day) || roundsOn(p.log, day) < goalN(p)) return false;
    g.met.push(day); g.met.sort((a, b) => a - b); if (g.met.length > MET_MAX) g.met.splice(0, g.met.length - MET_MAX);
    const s = streak(g.met, day); g.best = Math.max(g.best || 0, s.n);
    return true;
  }
  /* { n: goal days in the current streak, grace: missed days bridged inside it, alive, todayDone, rest: yesterday was a grace day,
       lastDay: the most recent goal day } */
  function streak(met, today) {
    const days = [...new Set(met || [])].filter(d => d <= today).sort((a, b) => b - a);
    const todayDone = days[0] === today;
    if (!days.length || today - days[0] > GRACE + 1) return { n: 0, grace: 0, alive: false, todayDone: false, rest: false, lastDay: days.length ? days[0] : null };
    let n = 1, grace = 0;
    for (let i = 1; i < days.length; i++) {
      const gap = days[i - 1] - days[i] - 1;
      if (gap > GRACE) break;
      n++; grace += gap;
    }
    /* rest: yesterday was missed, so today is the grace day (the streak is safe, and a round today continues it) */
    return { n, grace, alive: true, todayDone, rest: !todayDone && today - days[0] === 2, lastDay: days[0] };
  }
  /* one short, positive line for the child; done = rounds already finished today */
  function message(s, n, done) {
    const left = Math.max(1, n - (done || 0)), more = done ? ' more' : '', rounds = left === 1 ? `One${more} short round` : `${left}${more} short rounds`;
    if (s.todayDone) return s.n > 1 ? `Goal done! Your streak is ${s.n} goal days. 🌟` : 'Goal done for today! 🌟';
    if (s.rest) return `Welcome back! Your ${s.n}-day streak is safe: one missed day is a rest day. ${rounds} today keeps it going.`;
    if (s.alive) return `${s.n}-day streak. ${rounds} today keeps it growing!`;
    if (s.lastDay !== null) return 'Welcome back! Today is a great day to start a new streak.';
    return `Your goal: ${n === 1 ? 'one short round' : n + ' short rounds'} a day. About 5 minutes each.`;
  }

  /* ---------- reminders ---------- */
  const mins = hm => { const m = /^(\d{1,2}):(\d{2})$/.exec(hm || ''); return m ? +m[1] * 60 + +m[2] : null; };
  /* quiet hours can wrap past midnight (e.g. 19:30 → 07:30) */
  function inQuiet(at, qs, qe) {
    const a = mins(at), s = mins(qs), e = mins(qe);
    if (a === null || s === null || e === null || s === e) return false;
    return s < e ? a >= s && a < e : a >= s || a < e;
  }
  /* should the on-device reminder fire now? r: store.remind; now: Date; done: today's goal is met for the current learner */
  function due(r, now, day, done) {
    if (!r || !r.on || !r.notify || done || r.last === day) return false;
    const hm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    return mins(hm) >= mins(r.at) && !inQuiet(hm, r.qs, r.qe);
  }
  const pad = n => String(n).padStart(2, '0');
  /* a daily repeating calendar event at the reminder time, floating local time, with an alert at the start. No child's name in it. */
  function ics(at, from, uid) {
    const t = mins(at) || 17 * 60, d = from || new Date();
    const day = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`, start = `${day}T${pad(Math.floor(t / 60))}${pad(t % 60)}00`;
    const end = `${day}T${pad(Math.floor((t + 10) / 60) % 24)}${pad((t + 10) % 60)}00`;
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MathPath//Daily goal//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      `UID:${uid || 'mathpath-daily-goal'}@mathpath`, `DTSTAMP:${stamp}`, `DTSTART:${start}`, `DTEND:${end}`, 'RRULE:FREQ=DAILY',
      'SUMMARY:MathPath: 5-minute practice', 'DESCRIPTION:Time for a short MathPath round. No pressure: a missed day is fine.',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:MathPath practice', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n') + '\r\n';
  }

  root.MP = root.MP || {};
  root.MP.HABIT = { goalN, roundsOn, mark, streak, message, mins, inQuiet, due, ics, GRACE, MET_MAX };
})(typeof window !== 'undefined' ? window : globalThis);
