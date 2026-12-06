/* MathPath contest calendar, weekly plan, countdown and mock reminders (MPA-28). Pure functions, so they can be tested in Node.

   A grown-up enters the contest and its date (Math Kangaroo, MOEMS or another contest). Dates are never built in: the form links to
   the contest's official site and the plan is only saved after the grown-up ticks that they checked the date there.

   Plan: profile.cplan = { c, other, g, date, checked, wd, at, made, weeks }
     c        contest id from CONTESTS ('mk' | 'moems' | 'other')     other  the contest's name when c = 'other'
     g        contest grade practised for (KA12, KA34, KA56, MO)      date   contest day (local day number, same as app.js today())
     checked  day the grown-up confirmed the date on the official site
     wd       weekday for mock sessions (0 = Sunday … 6 = Saturday)    at     reminder time 'HH:MM'
     made     day the plan was built
     weeks    [{ s, e, t: [topic ids], m: { k: 'full' | 'mini', d: day } | null, last: true on the contest week }]
              Frozen when the plan is built, so progress does not move as mock results change. "Rebuild" replaces the weeks
              from the current one on and keeps the past ones.

   build(cfg, today, ids, weak)        the weekly plan from today (or at most MAX_WEEKS before the contest) to contest day
   rebuild(cfg, today, ids, weak)      the same, keeping weeks that already ended
   progress(cfg, log, mocks, today)    per week: topics practised and mock done; totals so far, open steps from past weeks, whole plan
   countdown(cfg, today)               days to go and a short label
   ics(cfg, name)                      a calendar file: one event per mock session (with an alert) and the contest day       */
(function (root) {
  'use strict';
  const MAX_WEEKS = 16, MAX_DAYS = 400, PER_WEEK = 2;
  const CONTESTS = [
    { id: 'mk', name: 'Math Kangaroo', url: 'https://mathkangaroo.org', grades: ['KA12', 'KA34', 'KA56'] },
    { id: 'moems', name: 'MOEMS', url: 'https://www.moems.org', grades: ['MO'] },
    { id: 'other', name: 'Another contest', url: '', grades: ['KA12', 'KA34', 'KA56', 'MO'] }
  ];
  const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const contestOf = id => CONTESTS.find(c => c.id === id) || CONTESTS[2];
  const nameOf = cfg => cfg ? (cfg.c === 'other' ? String(cfg.other || '').trim() || 'the contest' : contestOf(cfg.c).name) : '';

  /* local day numbers <-> calendar dates. Day d is the date whose UTC midnight is d × 86400000 ms. */
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => { const x = new Date(d * 86400000); return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())}`; };
  const dayOf = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return null; const t = Date.UTC(+m[1], +m[2] - 1, +m[3]); return isNaN(t) ? null : Math.round(t / 86400000); };
  const wdOf = d => new Date(d * 86400000).getUTCDay();
  const nice = d => { const x = new Date(d * 86400000); return `${WD[x.getUTCDay()].slice(0, 3)} ${x.getUTCDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][x.getUTCMonth()]}`; };

  /* is the date usable? returns null when fine, else a short reason for the form */
  function dateProblem(date, today) {
    if (date == null) return 'Enter the contest date.';
    if (date <= today) return 'That date has already passed. Enter the next contest date.';
    if (date - today > MAX_DAYS) return 'That date is more than a year away. Make the plan closer to the contest.';
    return null;
  }

  /* weeks from `from` to the contest. ids: the contest grade's topic ids in order; weak: ids to practise first (weakest skills) */
  function weeksFrom(cfg, from, today, ids, weak, had) {
    const out = [], date = cfg.date, mo = cfg.g === 'MO';
    if (date == null || from >= date) return out;
    const n = Math.ceil((date - from) / 7);
    /* topic order: weakest first, then topics not planned yet (had: topics of the weeks kept by rebuild), then every other topic in
       book order; cycles when the plan has more slots than topics */
    const order = [...new Set((weak || []).filter(id => ids.includes(id)).concat(ids.filter(id => !(had || []).includes(id)), ids))];
    let k = 0;
    for (let i = 0; i < n; i++) {
      const s = from + i * 7, e = Math.min(s + 6, date), last = e === date;
      /* the contest week: a light review of the weakest topics and a short mock, with the day before the contest kept free */
      const t = [];
      if (last) [...new Set((weak || []).filter(id => ids.includes(id)).concat(order))].slice(0, PER_WEEK).forEach(id => t.push(id));
      else for (let j = 0; j < PER_WEEK && order.length; j++) t.push(order[k++ % order.length]);
      /* mock day: the chosen weekday in this week, before the contest (and not the day before it in the contest week);
         if that weekday is not in range (or already passed this week), the last allowed day of the week */
      const lastOk = last ? date - 2 : e;
      const first = Math.max(s, today);
      let d = null;
      for (let x = first; x <= lastOk; x++) if (wdOf(x) === cfg.wd) { d = x; break; }
      if (d === null && lastOk >= first) d = lastOk;
      /* MOEMS: the 5-problem contest mock every week. Kangaroo: mini mocks (the first one too, as a baseline), a full mock every third week and in the last two
         weeks before the contest week (dress rehearsals), and a mini mock in the contest week */
      const left = Math.ceil((date - s) / 7);
      const kind = mo ? 'full' : last ? 'mini' : left <= 3 || (i > 0 && (n - i) % 3 === 0) ? 'full' : 'mini';
      out.push({ s, e, t: [...new Set(t)], m: d === null ? null : { k: kind, d }, last });
    }
    return out;
  }
  /* the plan starts today, or MAX_WEEKS before the contest when it is further away (the weeks before that are free practice) */
  const startOf = (date, today) => Math.max(today, date - MAX_WEEKS * 7);
  function build(cfg, today, ids, weak) {
    const c = Object.assign({}, cfg); c.made = today;
    c.weeks = weeksFrom(c, startOf(c.date, today), today, ids, weak, []);
    return c;
  }
  /* keep weeks that already ended; replace the current and later weeks (for a new mock day, or after mock results change) */
  function rebuild(cfg, today, ids, weak) {
    const keep = (cfg.weeks || []).filter(w => w.e < today), c = Object.assign({}, cfg);
    const w0 = (cfg.weeks || [])[0], from = keep.length ? keep[keep.length - 1].e + 1 : w0 && w0.s <= today ? w0.s : startOf(c.date, today);
    c.weeks = keep.concat(weeksFrom(c, from, today, ids, weak, [].concat(...keep.map(w => w.t))));
    return c;
  }

  /* log: profile.log (dashboard rounds: { d, k, tp }); mocks: profile.mocks (MPA-26: { g, k, d (ms) }). A topic counts as done for a week
     when it was practised (practice or review round) in that week; a mock counts when any mock of the plan's contest grade was
     handed in that week. dayOfMs converts a mock's timestamp to a local day (passed in so the tests can fix the time zone). */
  function progress(cfg, log, mocks, today, dayOfMs) {
    const toDay = dayOfMs || (ms => { const d = new Date(ms); return Math.floor((ms - d.getTimezoneOffset() * 60000) / 86400000); });
    const weeks = (cfg && cfg.weeks || []).map(w => {
      const t = w.t.map(id => ({ id, done: (log || []).some(e => e && e.d >= w.s && e.d <= w.e && e.k !== 'm' && e.tp && e.tp[id]) }));
      const m = w.m ? Object.assign({ done: (mocks || []).some(x => x && x.g === cfg.g && toDay(x.d) >= w.s && toDay(x.d) <= w.e) }, w.m) : null;
      const steps = t.length + (m ? 1 : 0), done = t.filter(x => x.done).length + (m && m.done ? 1 : 0);
      return { s: w.s, e: w.e, last: !!w.last, t, m, steps, done, now: w.s <= today && today <= w.e, past: w.e < today };
    });
    const sum = ws => ws.reduce((a, w) => [a[0] + w.done, a[1] + w.steps], [0, 0]);
    const [soFar, dueSoFar] = sum(weeks.filter(w => w.s <= today)), [all, total] = sum(weeks);
    const open = weeks.filter(w => w.past).reduce((a, w) => a + w.steps - w.done, 0);
    return { weeks, cur: weeks.find(w => w.now) || null, done: soFar, due: dueSoFar, open, all, total, pct: total ? Math.round(100 * all / total) : 0 };
  }
  function countdown(cfg, today) {
    if (!cfg || cfg.date == null) return null;
    const n = cfg.date - today;
    return { n, over: n < 0, today: n === 0, label: n > 1 ? `${n} days to go` : n === 1 ? 'Tomorrow!' : n === 0 ? 'Contest day!' : 'Contest day has passed' };
  }
  /* is today a mock day in the plan whose mock is not done yet? */
  function mockToday(cfg, prog, today) {
    const w = prog && prog.cur;
    return !!(w && w.m && w.m.d === today && !w.m.done);
  }

  /* calendar file: each mock session at the reminder time (45 min for a mini mock, 90 for a full one) with an alert, and the contest
     day as an all-day event reminding to check the official site. No child's name. */
  function ics(cfg, label) {
    const name = label || nameOf(cfg), at = /^(\d{1,2}):(\d{2})$/.exec(cfg.at || '') || [0, 16, 0], h = +at[1], mi = +at[2];
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const dt = (d, addMin) => { const t = h * 60 + mi + (addMin || 0); return `${ymd(d).replace(/-/g, '')}T${pad(Math.floor(t / 60) % 24)}${pad(t % 60)}00`; };
    const ev = [];
    (cfg.weeks || []).forEach(w => {
      if (!w.m) return;
      const len = w.m.k === 'full' ? 90 : 45;
      ev.push('BEGIN:VEVENT', `UID:mathpath-mock-${cfg.g}-${w.m.d}@mathpath`, `DTSTAMP:${stamp}`, `DTSTART:${dt(w.m.d)}`, `DTEND:${dt(w.m.d, len)}`,
        `SUMMARY:MathPath: ${w.m.k === 'full' ? 'full' : 'mini'} practice mock (${name} prep)`,
        `DESCRIPTION:Open MathPath > Contest Prep and start the ${w.m.k === 'full' ? 'full' : 'mini'} mock. Topics this week are in the plan on the Home screen.`,
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:MathPath practice mock', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
    });
    const c = contestOf(cfg.c), next = ymd(cfg.date + 1).replace(/-/g, '');
    ev.push('BEGIN:VEVENT', `UID:mathpath-contest-${cfg.g}-${cfg.date}@mathpath`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ymd(cfg.date).replace(/-/g, '')}`, `DTEND;VALUE=DATE:${next}`,
      `SUMMARY:${name} contest day`, `DESCRIPTION:Check the time and place on the official contest site${c.url ? ' (' + c.url + ')' : ''}. Dates can change.`, 'END:VEVENT');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MathPath//Contest plan//EN', 'CALSCALE:GREGORIAN'].concat(ev, ['END:VCALENDAR']).join('\r\n') + '\r\n';
  }

  root.MP = root.MP || {};
  root.MP.PLAN = { CONTESTS, WD, MAX_WEEKS, PER_WEEK, contestOf, nameOf, ymd, dayOf, wdOf, nice, dateProblem, build, rebuild, progress, countdown, mockToday, ics };
})(typeof window !== 'undefined' ? window : globalThis);
