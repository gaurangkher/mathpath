/* MathPath app shell: routing, profiles, lessons, practice, worksheets, progress. */
(function () {
  'use strict';
  const { T, GRADES, MIS, mkey, makeSet, makeOne, MINUS } = window.MP;
  const NOTES = window.MP.NOTES || {};
  const ACTS = window.MP.ACTS || {};
  const DASH = window.MP.DASH;
  const MSTAT = window.MP.MSTAT, HABIT = window.MP.HABIT, PLAN = window.MP.PLAN, IA = window.MP.IA, WK = window.MP.WK, PLAY = window.MP.PLAY;
  const BK = window.MP.BACKUP, LESSON = window.MP.LESSON;
  const AN = window.MP.AN, INST = window.MP.INSTALL;
  const app = document.getElementById('app');
  const KEY = 'mathpath:v1';
  const AVS = ['🦊', '🐼', '🐯', '🐸', '🦄', '🐙', '🚀', '🦖'];

  /* ---------- storage ----------
     MPA-32: progress lives only in this browser. Nothing on the device is ever thrown away silently:
       - before an upgrade changes saved data, the raw original is copied aside (mathpath:v1:before-v2);
       - data that cannot be read is copied aside (mathpath:v1:unreadable) and a warning is shown, instead of being overwritten;
       - only data older than v2 is migrated (a newer version's data is kept as it is, never cleared);
       - when the browser refuses to save (private window, storage full or blocked) a banner says so.
     Back up / restore and the "progress lives on this device" notices are in backup.js and on the Grown-ups page. */
  let loadWarn = '', saveErr = false;
  function keepAside(k, raw) { try { if (localStorage.getItem(k) == null) localStorage.setItem(k, raw); } catch (e) { } }
  function load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { saveErr = true; }
    if (raw) {
      try {
        const s = JSON.parse(raw);
        if (s && typeof s === 'object' && s.profiles && typeof s.profiles === 'object') {
          /* v2: topic list was realigned to enVisionMath Common Core (2012); ids from before v2 no longer match, so their stars are
             cleared. The original is kept aside first so nothing is lost for good. */
          if (!(s.v >= 2)) { keepAside(KEY + ':before-v2', raw); Object.values(s.profiles).forEach(p => { if (p && typeof p === 'object') p.prog = {}; }); s.v = 2; }
          return s;
        }
      } catch (e) { }
      keepAside(KEY + ':unreadable', raw); loadWarn = 'unreadable';
    }
    return { profiles: {}, current: null, read: false, v: 2 };
  }
  let store = load();
  if (!store.since) store.since = Date.now();
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(store)); if (saveErr) { saveErr = false; warnBar(); } }
    catch (e) { if (!saveErr) { saveErr = true; warnBar(); } }
  };
  function warnBar() {
    const w = document.getElementById('warn'); if (!w) return;
    const msg = saveErr ? '⚠️ This browser is not saving progress (a private window, full storage or blocked site data). Stars earned now will be gone when MathPath is closed. A grown-up can open MathPath in a normal window, or back up progress on the Grown-ups page.'
      : loadWarn === 'unreadable' ? '⚠️ Saved progress on this device could not be read, so MathPath started fresh. The old data was kept aside, not deleted. If you have a backup file, a grown-up can restore it on the Grown-ups page.' : '';
    w.hidden = !msg; w.innerHTML = msg ? `<span>${msg}</span>${loadWarn && !saveErr ? '<button class="btn alt sm" data-act="warnok">OK</button>' : ''}` : '';
  }
  const me = () => store.profiles[store.current];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* MPA-40: a choice is a label with a picture when the question has picture choices (q.cv), otherwise plain text */
  const chBody = (q, c) => q.cv && q.cv[c] ? `<span class="cl">${esc(c)}</span>${q.cv[c]}` : esc(c);
  const chCls = q => q.cv ? ' pics' : q.c.some(c => String(c).length > 6) ? ' long' : '';
  const topicsOf = g => T.filter(t => t.g === g);
  const gradeOf = id => GRADES.find(g => g.id === id);
  const topic = id => T.find(t => t.id === id);
  const prog = id => (me() && me().prog[id]) || { best: 0, att: 0 };
  const starsHtml = n => `<span class="stars" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => `<span class="${i <= n ? '' : 'off'}">★</span>`).join('')}</span>`;
  const seedNow = () => (Math.random() * 2147483647) | 0 || 1;
  /* difficulty levels: Easy has hints and 3 tries, Medium has 2 tries, Hard has 1 try and no hints */
  const LV = { 1: { name: 'Easy', ic: '🟢', tries: 3 }, 2: { name: 'Medium', ic: '🟡', tries: 2 }, 3: { name: 'Hard', ic: '🔴', tries: 1 } };
  const LVNOTE = { 1: 'Smaller numbers, fewer answer choices, a 💡 hint button (objects, then a picture, then the number sentence), and 3 tries per question.', 2: 'Grade-level questions with 2 tries.', 3: 'Bigger numbers and trickier questions. One try per question and no hints.' };
  const myLv = () => (me() && me().lv) || 2;
  /* progress saved before levels existed counts as Medium */
  const lvStars = (id, l) => { const p = prog(id); return p.lvs ? (p.lvs[l] || 0) : (l === 2 ? p.best : 0); };
  const pips = id => `<span class="pips" aria-label="levels played">${[1, 2, 3].map(l => `<i class="pip l${l}${lvStars(id, l) ? ' on' : ''}" title="${LV[l].name}"></i>`).join('')}</span>`;

  /* ---------- spaced review (MPA-10) ----------
     A question missed in a practice round (not right on the first try) is logged per learner by topic + question type
     (generator index) and comes back in a Review round. Each correct review moves it up the gap ladder; two correct
     reviews in a row retire it, so the usual path is: miss → 1 day → 3 days → retired. A wrong review starts the
     ladder again. Stored in the learner profile in localStorage, so it works offline and survives app updates.
     Mock contests log their wrong answers the same way (by contest topic + problem type), so a missed puzzle comes back as a
     fresh puzzle of that kind. A question left blank is not logged: skipping is part of contest strategy. */
  const GAPS = [1, 3, 7], RETIRE_AFTER = 2, REVIEW_N = 10;
  const today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); };
  const revKey = q => q.topic + '#' + q.gen;
  const revs = () => (me().rev = me().rev || {});
  const revAll = () => (me() && me().rev ? Object.values(me().rev).filter(r => topic(r.topic)) : []);
  const revDue = () => revAll().filter(r => r.due <= today());
  function logMiss(q) {
    if (!(q.gen >= 0) || !topic(q.topic)) return;
    const k = revKey(q), old = revs()[k];
    revs()[k] = { topic: q.topic, gen: q.gen, lv: q.lv || 2, step: 0, ok: 0, due: today() + GAPS[0], misses: ((old && old.misses) || 0) + 1 };
  }
  /* returns true when the item retired */
  function logReview(q, ok) {
    const k = revKey(q), r = revs()[k]; if (!r) return false;
    if (!ok) { r.ok = 0; r.step = 0; r.due = today() + GAPS[0]; return false; }
    r.ok++;
    if (r.ok >= RETIRE_AFTER) { delete revs()[k]; return true; }
    r.step = Math.min(r.step + 1, GAPS.length - 1); r.due = today() + GAPS[r.step];
    return false;
  }
  /* ---------- misconceptions (MPA-43) ----------
     Generators tag typical wrong answers (q.m). A tagged wrong answer gets a tailored message instead of the generic
     "look again", and is tallied per learner in profile.mis = { id: { n, last, topics: { topicId: n } } } for the
     Grown-ups page now and the parent dashboard / targeted worksheets later. */
  const misOf = (q, v) => (q && q.m && v !== '' && v != null ? q.m[mkey(v)] || null : null);
  function logMis(q, hit) {
    const p = me(); if (!p || !hit || !MIS[hit.id]) return;
    const t = (p.mis = p.mis || {}), r = (t[hit.id] = t[hit.id] || { n: 0, topics: {} });
    r.n++; r.last = Date.now(); if (q.topic) r.topics[q.topic] = (r.topics[q.topic] || 0) + 1;
    save();
  }
  const misList = list => list.length ? `<div class="fb hint misbox"><b>🤔 Tricky spots this round</b><ul>${list.map(h => `<li>${h.msg}</li>`).join('')}</ul></div>` : '';
  function misRows() {
    const t = (me() && me().mis) || {}, ids = Object.keys(t).filter(id => MIS[id]).sort((a, b) => t[b].n - t[a].n);
    if (!ids.length) return '<p class="muted" style="margin:0">No common mix-ups yet. When a wrong answer matches a typical mistake (like forgetting to regroup), it is counted here.</p>';
    return `<table class="prog"><tr><th>Mix-up</th><th>Times</th><th>Seen in</th></tr>${ids.slice(0, 8).map(id => {
      const tp = Object.entries(t[id].topics || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([tid]) => topic(tid)).filter(Boolean);
      return `<tr><td>${esc(MIS[id])}</td><td>${t[id].n}</td><td>${tp.map(x => `${x.icon} ${esc(x.name)}`).join('<br>')}</td></tr>`;
    }).join('')}</table>`;
  }

  /* MPA-16: one entry per finished round for the parent dashboard (time, topics, first-try results by level) */
  function logRound(kind, qs, res, sec) {
    const p = me(); if (!p || !DASH) return false;
    anFinish(kind);
    p.log = DASH.push(p.log || [], DASH.entry(kind, qs, res, sec, today()));
    /* MPA-14: true when this round finished today's goal */
    return HABIT ? HABIT.mark(p, today()) : false;
  }

  /* ---------- usage counts (MPA-33) ----------
     Off unless a grown-up opts in (Grown-ups → Help improve MathPath). Weekly counts only, on this device (store.an); nothing
     is sent. RUN is the round in progress, so leaving it before the end counts as a drop-off at that question. */
  let RUN = null;
  function anEv(name, d) { if (AN && AN.on(store.an) && AN.ev(store.an, today(), name, d)) save(); }
  function anStart(k, l) { RUN = { k }; anEv('start', { k, l }); }
  function anQuit() {
    if (!RUN) return;
    const r = RUN; RUN = null;
    anEv('quit', { k: r.k, i: r.k === 'm' ? (M ? M.i : 0) : (Z ? Z.i : 0) });
  }
  /* a finished round: also the learner's first round ever, and first of the week / returning from last week */
  function anFinish(kind) {
    RUN = null;
    const p = me(); if (!p || !AN) return;
    const first = !p.anFirst && !(p.log && p.log.length) && !Object.keys(p.prog || {}).length;
    p.anFirst = 1;
    const s = AN.seen(p, today());
    anEv('finish', { k: kind, first, act: s.act, ret: s.ret });
  }
  window.addEventListener('pagehide', () => { if (RUN) { anQuit(); } });

  /* ---------- daily goal and streak (MPA-14) ----------
     A grown-up sets 1–3 short rounds a day (default 1). Any finished round counts (practice, review, mock). The streak
     counts goal days; one missed day in a row is a rest (grace) day and keeps it. Words stay positive: never "lost". */
  const goalState = () => {
    const p = me(), n = HABIT.goalN(p), done = HABIT.roundsOn(p.log, today()), s = HABIT.streak((p.goal && p.goal.met) || [], today());
    return { n, done: Math.min(done, n), s, best: Math.max((p.goal && p.goal.best) || 0, s.n) };
  };
  const goalDots = g => `<span class="gdots" aria-hidden="true">${Array.from({ length: g.n }, (_, i) => `<i class="${i < g.done ? 'on' : ''}"></i>`).join('')}</span>`;
  /* where "Start a round" goes: today's review, else the last topic at its last level, else the placement or Kindergarten */
  function goalHref() {
    const p = me();
    if (revDue().length) return '#/r';
    const last = Object.entries(p.prog || {}).filter(([id]) => topic(id) && !gradeOf(topic(id).g).contest).sort((a, b) => (b[1].date || 0) - (a[1].date || 0))[0];
    if (last) return `#/q/${last[0]}?l=${last[1].lastL || myLv()}`;
    const pt = p.place && p.place.topics && topic(p.place.topics[0]);
    return pt ? `#/t/${pt.id}` : '#/g/K';
  }
  function goalCard() {
    if (!HABIT || !me()) return '';
    const g = goalState(), met = g.s.todayDone;
    return `<div class="card goalcard${met ? ' met' : ''}"><div class="row"><span class="goalic" aria-hidden="true">${met ? '🎯' : '🌤️'}</span>
      <div style="flex:1;min-width:180px"><b>Today’s goal: ${g.n === 1 ? 'one short round' : g.n + ' short rounds'}</b> ${goalDots(g)} <span class="sr">${g.done} of ${g.n} done</span>
      <div class="muted">${esc(HABIT.message(g.s, g.n, g.done))}</div></div>
      ${g.s.n ? `<div class="streak" title="Goal days in this streak"><b>🌟 ${g.s.n}</b><small>day streak</small></div>` : ''}
      ${met ? '' : `<a class="btn go sm" href="${goalHref()}">▶ Start a round</a>`}</div></div>`;
  }
  /* the line on a result screen: a celebration when this round met the goal, otherwise how many rounds are left today */
  function goalHtml(hit) {
    if (!HABIT || !me()) return '';
    const g = goalState();
    if (hit) return `<div class="card goalcard met"><div class="row"><span class="goalic" aria-hidden="true">🎯</span><div><b>Daily goal done!</b><div class="muted">${esc(HABIT.message(g.s, g.n, g.done))}${g.best > g.s.n ? '' : g.s.n > 1 ? ' That’s your best streak so far!' : ''}</div></div></div></div>`;
    if (g.s.todayDone) return '';
    const left = g.n - g.done;
    return left > 0 ? `<p class="muted goalleft" style="margin:0">🎯 ${left} more round${left > 1 ? 's' : ''} for today’s goal ${goalDots(g)}</p>` : '';
  }
  /* MPA-14 reminders: no server yet, so (1) a daily calendar event the grown-up adds to their own calendar and (2) an
     on-device notification while MathPath is open (or installed and in the background), never during quiet hours. */
  const remind = () => (store.remind = store.remind || { on: false, at: '17:00', qs: '19:30', qe: '07:30', notify: false });
  function remindTick() {
    const r = store.remind; if (!HABIT || !r || !r.on || !r.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
    const p = me(), done = p ? HABIT.roundsOn(p.log, today()) >= HABIT.goalN(p) : false;
    if (!HABIT.due(r, new Date(), today(), done)) return;
    r.last = today(); save();
    const body = p ? `Time for ${p.name}’s 5-minute round. 🌱` : 'Time for a 5-minute round. 🌱', opt = { body, icon: 'icons/icon-192.png', tag: 'mathpath-goal' };
    if (navigator.serviceWorker && navigator.serviceWorker.ready && /^https?:$/.test(location.protocol)) navigator.serviceWorker.ready.then(reg => reg.showNotification('MathPath', opt)).catch(() => { try { new Notification('MathPath', opt); } catch (e) { } });
    else try { new Notification('MathPath', opt); } catch (e) { }
  }
  setInterval(remindTick, 60000);
  function remindIcs() {
    const r = remind(), blob = new Blob([HABIT.ics(r.at, new Date())], { type: 'text/calendar' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'mathpath-daily-goal.ics'; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function goalSettings() {
    if (!HABIT || !me()) return '';
    const g = goalState(), r = remind(), quiet = HABIT.inQuiet(r.at, r.qs, r.qe), perm = 'Notification' in window ? Notification.permission : 'none';
    const tm = (id, v, label) => `<label>${label} <input class="txt tm" type="time" id="${id}" value="${esc(v)}"></label>`;
    return `<div class="card stack"><h3 style="margin:0">🎯 Daily goal and reminders</h3>
      <div class="row"><label>Daily goal for ${esc(me().name)} <select id="goalN">${[1, 2, 3].map(n => `<option value="${n}" ${n === g.n ? 'selected' : ''}>${n} short round${n > 1 ? 's' : ''} (about ${n * 5} min)</option>`).join('')}</select></label></div>
      <p class="muted" style="margin:0">Today: ${g.done} of ${g.n} rounds. Current streak: ${g.s.n} goal day${g.s.n === 1 ? '' : 's'}${g.s.grace ? ` (including ${g.s.grace} rest day${g.s.grace > 1 ? 's' : ''})` : ''}; best: ${g.best}. One missed day in a row is a rest day and never resets the streak, and nothing is ever taken away.</p>
      <label class="row"><input type="checkbox" id="remindOn" ${r.on ? 'checked' : ''} style="width:22px;height:22px"> Remind us to practise</label>
      ${r.on ? `<div class="row">${tm('remindAt', r.at, 'Reminder time')}${tm('remindQs', r.qs, 'Quiet hours from')}${tm('remindQe', r.qe, 'to')}</div>
        ${quiet ? '<div class="fb no" role="alert">That reminder time is inside the quiet hours, so no reminder will be sent. Pick an earlier time or change the quiet hours.</div>' : ''}
        <div class="row"><button class="btn alt sm" data-act="remindics" ${quiet ? 'disabled' : ''}>📅 Add a daily reminder to my calendar</button>
        <label class="row" style="gap:8px"><input type="checkbox" id="remindNotify" ${r.notify && perm === 'granted' ? 'checked' : ''} ${perm === 'none' || perm === 'denied' ? 'disabled' : ''} style="width:22px;height:22px"> 🔔 Notify on this device</label></div>
        <p class="muted" style="margin:0;font-size:.9rem">The calendar reminder works on any phone or computer: open the downloaded file and your calendar adds a daily 10-minute event at that time. Device notifications are sent at the reminder time while MathPath is open or installed, only on days the goal is not done yet, and never in quiet hours.${perm === 'denied' ? ' <b>Notifications are blocked for MathPath in this browser’s settings.</b>' : perm === 'none' ? ' This browser does not support notifications.' : ''} Nothing is sent to a server; push and email reminders need parent accounts (coming with cloud sync).</p>` : ''}</div>`;
  }

  /* ---------- growing garden (MPA-13) ----------
     Effort, not speed or perfect scores, grows the garden: finishing any round (practice, review or mock), fixing a
     mistake on a later try, and coming back on a new day each add growth points. Points only ever go up, so a missed
     day never costs anything. No leaderboards, timers or purchases. Stored in profile.garden = { pts, day }. */
  const GROW = { round: 3, fix: 1, day: 2 };
  const GARDEN = [[0, '🌱', 'Sprout'], [4, '🌷', 'Tulip'], [10, '🌻', 'Sunflower'], [18, '🐞', 'Ladybug'], [28, '🌳', 'Tree'], [40, '🦋', 'Butterfly'],
    [54, '🐝', 'Bee'], [70, '🍄', 'Mushroom'], [88, '🐌', 'Snail'], [108, '🌼', 'Daisy'], [130, '🐿️', 'Squirrel'], [155, '🍓', 'Strawberry'],
    [182, '🐦', 'Bird'], [212, '🌵', 'Cactus'], [245, '🐢', 'Turtle'], [280, '🌸', 'Blossom'], [320, '🦔', 'Hedgehog'], [365, '🍎', 'Apple tree'],
    [415, '🦉', 'Owl'], [470, '🌈', 'Rainbow']];
  const EXTRA = [['🌺', 'Hibiscus'], ['🌹', 'Rose'], ['🪻', 'Hyacinth'], ['🌾', 'Wheat'], ['🍀', 'Clover'], ['🐇', 'Bunny']], EXTRA_EVERY = 60;
  const gardenOf = p => (p.garden = p.garden || { pts: 0, day: 0 });
  /* everything unlocked at a points total; past the list, a bonus plant every EXTRA_EVERY points so the garden keeps growing */
  function gardenItems(pts) {
    const out = GARDEN.filter(g => pts >= g[0]).map(g => ({ at: g[0], em: g[1], name: g[2] })), last = GARDEN[GARDEN.length - 1][0];
    for (let i = 0, at = last + EXTRA_EVERY; at <= pts; i++, at += EXTRA_EVERY) out.push({ at, em: EXTRA[i % EXTRA.length][0], name: EXTRA[i % EXTRA.length][1] });
    return out;
  }
  function gardenNext(pts) {
    const g = GARDEN.find(x => x[0] > pts); if (g) return { at: g[0], em: g[1], name: g[2] };
    const last = GARDEN[GARDEN.length - 1][0], i = Math.floor((pts - last) / EXTRA_EVERY), e = EXTRA[i % EXTRA.length];
    return { at: last + (i + 1) * EXTRA_EVERY, em: e[0], name: e[1] };
  }
  /* award growth for a finished round; returns what grew so the result screen can show it */
  function growRound(fixes) {
    const p = me(); if (!p) return null;
    const g = gardenOf(p), before = gardenItems(g.pts).length, parts = [['Finished a round', GROW.round]];
    if (fixes) parts.push([`Fixed ${fixes} mistake${fixes > 1 ? 's' : ''}`, fixes * GROW.fix]);
    if (g.day !== today()) parts.push([g.day ? 'Came back on a new day' : 'First day in the garden', GROW.day]);
    const gain = parts.reduce((s, x) => s + x[1], 0);
    g.pts += gain; g.day = today(); save();
    return { gain, parts, fresh: gardenItems(g.pts).slice(before) };
  }
  function growHtml(gr) {
    if (!gr) return '';
    return `<div class="card growbox"><div class="row"><span class="growic" aria-hidden="true">🌱</span><div><b>Your garden grew! +${gr.gain} 💧</b>
      <div class="muted">${gr.parts.map(x => `${x[0]} +${x[1]}`).join(' · ')}</div></div></div>
      ${gr.fresh.length ? `<p class="newgrow">New in your garden: ${gr.fresh.map(x => `<span>${x.em} ${esc(x.name)}</span>`).join(' ')}</p>` : ''}
      <a class="btn alt sm" href="#/garden">🏡 See my garden</a></div>`;
  }
  function gardenMini() {
    const g = gardenOf(me()), items = gardenItems(g.pts), nx = gardenNext(g.pts), prev = items[items.length - 1].at;
    const pct = Math.round(100 * (g.pts - prev) / (nx.at - prev));
    return `<a class="card gmini" href="#/garden"><div class="row"><h2 style="margin:0">🏡 My garden</h2><div class="spacer"></div><b>${g.pts} 💧</b></div>
      <div class="gplot sm">${items.slice(-14).map(x => `<span title="${esc(x.name)}">${x.em}</span>`).join('')}</div>
      <div class="meter"><i style="width:${pct}%"></i></div><small class="muted">${nx.at - g.pts} more 💧 to grow a ${esc(nx.name)} ${nx.em}</small></a>`;
  }
  function viewGarden() {
    const g = gardenOf(me()), items = gardenItems(g.pts), nx = gardenNext(g.pts);
    app.innerHTML = `<a class="crumb" href="#/">← Home</a><div class="stack"><h1>🏡 ${esc(me().name)}’s garden</h1>
      <div class="card"><div class="gplot">${items.map(x => `<span title="${esc(x.name)}"><i>${x.em}</i><small>${esc(x.name)}</small></span>`).join('')}<span class="locked" title="Coming next"><i>${nx.em}</i><small>${nx.at - g.pts} 💧 to go</small></span></div></div>
      <div class="stats"><div class="stat"><b>${g.pts} 💧</b>growth points</div><div class="stat"><b>${items.length}</b>plants and animals</div></div>
      <div class="card stack"><h3 style="margin:0">How your garden grows</h3><ul style="margin:0">
        <li>Finish a practice round, a review round or a mock contest: <b>+${GROW.round} 💧</b></li>
        <li>Fix a mistake by trying again: <b>+${GROW.fix} 💧</b> each time</li>
        <li>Come back on a new day: <b>+${GROW.day} 💧</b></li></ul>
        <p class="muted" style="margin:0">Your garden never wilts. If you miss a day, everything you grew stays right here, waiting for you.</p></div>
      <div class="row"><a class="btn go" href="#/">▶ Keep practicing</a></div></div>`;
  }

  /* half credit shown as ½ */
  const fmtScore = s => s % 1 ? `${Math.floor(s)}½` : String(s);
  const lvTag = l => `${LV[l].ic} ${LV[l].name}`;

  /* ---------- helpers ---------- */
  /* ---------- display and accessibility options (MPA-24) ----------
     store.a11y (this device): size 'lg' | 'xl', font 'easy' (dyslexia-friendly spacing and a plain sans-serif), motion 'calm'
     (no confetti, no animations) and contrast 'high'. Applied as classes on <html>; the device's reduce-motion setting is
     always respected as well. Reached from the "Aa" button in the top bar, without the grown-up PIN. */
  const A11Y = {
    size: { label: 'Text size', opts: [['', 'Normal'], ['lg', 'Large'], ['xl', 'Extra large']] },
    font: { label: 'Font', opts: [['', 'Standard'], ['easy', 'Easy-read (dyslexia-friendly spacing)']] },
    motion: { label: 'Motion', opts: [['', 'Normal'], ['calm', 'Reduced: no confetti or moving effects']] },
    contrast: { label: 'Colors', opts: [['', 'Standard'], ['high', 'High contrast']] }
  };
  const a11y = () => store.a11y || {};
  function applyA11y() {
    const o = a11y(), c = document.documentElement.classList;
    c.toggle('a11y-lg', o.size === 'lg'); c.toggle('a11y-xl', o.size === 'xl'); c.toggle('a11y-easy', o.font === 'easy');
    c.toggle('a11y-calm', o.motion === 'calm'); c.toggle('a11y-hc', o.contrast === 'high');
    const tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute('content', o.contrast === 'high' ? '#000000' : '#4f5bd5');
  }
  const calm = () => a11y().motion === 'calm' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  function viewDisplay() {
    const o = a11y();
    app.innerHTML = `<a class="crumb" href="#/">← Home</a><div class="card stack"><h1 style="margin:0">Display options</h1>
      <p class="muted" style="margin:0">Make MathPath easier to see and read on this device. Changes apply straight away.</p>
      ${Object.keys(A11Y).map(k => `<fieldset class="a11yset"><legend>${A11Y[k].label}</legend>${A11Y[k].opts.map(([v, l]) => `<label class="opt"><input type="radio" name="a11y-${k}" value="${v}" ${(o[k] || '') === v ? 'checked' : ''}> ${l}</label>`).join('')}</fieldset>`).join('')}
      <div class="card a11yprev" aria-label="Preview"><b>Preview:</b> Mia has 8 apples. She gives 3 away. How many apples are left? <span class="blank">?</span></div>
      <p class="muted" style="margin:0;font-size:.9rem">Reduced motion is also turned on automatically when this device asks for less motion. Read-aloud settings are on the Grown-ups page.</p>
      <div class="row"><a class="btn go" href="#/">✔ Done</a></div></div>`;
  }
  function burst() {
    if (calm()) return;
    const fx = document.getElementById('fx'), em = ['🎉', '⭐', '✨', '🌟', '🎈'];
    for (let i = 0; i < 22; i++) {
      const s = document.createElement('span'); s.className = 'conf'; s.textContent = em[i % em.length];
      s.style.left = Math.random() * 100 + '%'; s.style.animationDelay = Math.random() * .5 + 's';
      fx.appendChild(s); setTimeout(() => s.remove(), 2600);
    }
  }
  /* ---------- read-aloud (MPA-23) ----------
     store.readMode: 'auto' (default: on for Kindergarten and Grade 1 topics), 'on' (every grade) or 'off'.
     store.rate: 'slow' | 'normal' | 'fast'. Text goes through MP.SAY.text so fractions and symbols are read as words. */
  const SAY = window.MP.SAY;
  /* ---------- language (MPA-25) ----------
     Each learner has a language (profile.lang); store.lang is the device default, used before a learner is picked and for new
     learners. store.plang is the language of the Grown-ups pages ('' = same as the learner). Screens are written in English and
     translated as they are drawn (i18n.js); answers, progress and worksheets' answer keys do not depend on the language. */
  const I18N = window.MP.I18N;
  const kidLang = () => (me() && me().lang) || store.lang || 'en';
  const grownLang = () => store.plang || kidLang();
  function setLang(page) { if (I18N) I18N.keep(Object.keys(store.profiles).concat(Object.values(store.profiles).map(p => `${p.av} ${p.name}`))); if (I18N) I18N.set(/^(grownups|install)$/.test(page || '') ? grownLang() : kidLang()); }
  const langSel = (id, sel, same) => I18N && I18N.list().length > 1 ? `<select id="${id}" class="langsel" translate="no">${same ? `<option value=""${sel ? '' : ' selected'}>${esc(I18N.t(same))}</option>` : ''}${I18N.options(sel)}</select>` : '';
  const RATES = { slow: .7, normal: .9, fast: 1.1 };
  const readMode = () => store.readMode || (store.read ? 'on' : 'auto');
  const readOn = t => { const m = readMode(); return m === 'on' || (m === 'auto' && !!t && (t.g === 'K' || t.g === '1')); };
  /* parts: HTML or text strings, spoken one after another */
  /* MPA-25: in another language each part is translated first (MP.I18N.html) and read in that language; a part the table cannot
     translate yet is read in English with an English voice rather than half translated. Parts can also be { text, lang } already. */
  function speak(parts, done) {
    if (!SAY) return false;
    const L = I18N ? I18N.lang : 'en';
    const list = [].concat(parts).filter(Boolean).map(p => {
      if (typeof p === 'object') return p;
      if (L === 'en') return SAY.text(p);
      const r = I18N.html(p, L);
      return { text: SAY.text(r.html, r.lang), lang: r.lang };
    });
    return SAY.speak(list, RATES[store.rate] || .9, done);
  }
  const sayChoices = q => !SAY ? '' : I18N && I18N.lang !== 'en' ? { text: SAY.choices(q, I18N.lang, I18N.t), lang: I18N.lang } : SAY.choices(q);
  /* the spoken version of a question (q.say) when it can be read in the current language, else the prompt itself */
  const sayText = q => q.say && (!I18N || I18N.lang === 'en' || I18N.html(q.say).ok) ? q.say : q.t;
  const sayQ = q => speak([sayText(q), sayChoices(q)]);
  function setChip() {
    const c = document.getElementById('profileChip');
    c.textContent = me() ? `${me().av} ${me().name}` : '👋 Who’s playing?';
    /* the accessible name starts with the visible text (WCAG 2.5.3 Label in Name) */
    c.setAttribute('aria-label', me() ? `${me().av} ${me().name}, switch learner` : '👋 Who’s playing? Switch learner');
  }
  const go = h => { location.hash = h; };

  /* ---------- contest plan, countdown and mock reminders (MPA-28) ----------
     A grown-up enters the contest and its date on the Grown-ups page (checked against the official site; dates are never built in).
     plan.js turns it into a weekly plan of topics and mocks, frozen when it is made. Home shows the countdown, this week's steps
     and progress; mock sessions go to the grown-up's calendar (.ics) and, if allowed, an on-device notification on mock days. */
  const cplan = () => me() && me().cplan && me().cplan.date != null ? me().cplan : null;
  const contestIds = g => topicsOf(g).map(t => t.id);
  /* weakest skills from the last mocks (MPA-26), so the plan starts with them */
  const planWeak = g => { const p = me(); if (!MSTAT || !p) return []; return MSTAT.suggest(MSTAT.skills(MSTAT.recent(p.mocks || [], g)), contestIds(g), topic).filter(x => !/not come up/.test(x.why)).map(x => x.id); };
  const planProg = c => PLAN.progress(c, me().log || [], me().mocks || [], today());
  const planName = c => esc(PLAN.nameOf(c));
  function planStepRow(w, links) {
    const tick = d => `<span class="pstep${d ? ' on' : ''}" aria-hidden="true">${d ? '✓' : ''}</span>`;
    const ts = w.t.map(x => { const t = topic(x.id); return t ? `<li>${tick(x.done)}${links && !x.done ? `<a href="#/t/${t.id}">${t.icon} ${esc(t.name)}</a>` : `${t.icon} ${esc(t.name)}`}<span class="sr">${x.done ? ' (done)' : ''}</span></li>` : ''; });
    const m = w.m ? `<li>${tick(w.m.done)}${links && !w.m.done ? `<a href="#/m/${cplan().g}?k=${w.m.k}">⏱️ ${w.m.k === 'full' ? 'Full' : 'Mini'} mock</a>` : `⏱️ ${w.m.k === 'full' ? 'Full' : 'Mini'} mock`} <span class="muted">· ${w.m.d === today() ? 'today' : PLAN.nice(w.m.d)}</span><span class="sr">${w.m.done ? ' (done)' : ''}</span></li>` : '';
    return `<ul class="psteps">${ts.join('')}${m}</ul>`;
  }
  function planCard() {
    const c = cplan(); if (!c || !PLAN) return '';
    const cd = PLAN.countdown(c, today()), g = gradeOf(c.g);
    if (!g) return '';
    if (cd.over) return `<div class="card planc"><div class="row"><span class="goalic" aria-hidden="true">🏁</span><div><b>${planName(c)} is done. Well done for preparing! 🎉</b><div class="muted">A grown-up can set the next contest on the Grown-ups page.</div></div></div></div>`;
    const pr = planProg(c), w = pr.cur, mockDay = PLAN.mockToday(c, pr, today());
    return `<div class="card planc${mockDay ? ' due' : ''}"><div class="row"><span class="goalic" aria-hidden="true">🏁</span>
      <div style="flex:1;min-width:190px"><b>${planName(c)}</b> <span class="muted">· ${PLAN.nice(c.date)}</span>
        <div class="meter pmeter" role="img" aria-label="Plan progress: ${pr.all} of ${pr.total} steps done"><i style="width:${pr.pct}%"></i></div>
        <div class="muted" style="font-size:.9rem">${pr.all} of ${pr.total} plan steps done${pr.open ? ` · ${pr.open} from earlier weeks still open` : ''}</div></div>
      <div class="streak cdown"><b>${cd.n > 1 ? cd.n : cd.today ? '🎉' : '1'}</b><small>${cd.n > 1 ? 'days to go' : cd.today ? 'contest day' : 'day to go'}</small></div></div>
      ${cd.today ? '<p style="margin:8px 0 0">Good luck today! Take your time, read every question twice, and have fun. 🍀</p>' : w ? `<div class="pweek"><b>${mockDay ? '⏰ Mock day today!' : w.last ? 'Contest week: light review, and rest the day before.' : 'This week'}</b>${planStepRow(w, true)}</div>` : '<p class="muted" style="margin:8px 0 0">The plan starts soon. Free practice until then!</p>'}
      <p class="muted" style="margin:6px 0 0;font-size:.8rem">Date entered by a grown-up. Always check the official ${planName(c)} site for changes.</p></div>`;
  }
  /* on-device reminder on mock days (uses the quiet hours from the daily-goal reminders) */
  function planTick() {
    const c = cplan(); if (!c || !c.notify || !('Notification' in window) || Notification.permission !== 'granted' || c.last === today()) return;
    const now = new Date(), hm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0'), r = store.remind || {};
    if (!PLAN.mockToday(c, planProg(c), today()) || HABIT.mins(hm) < HABIT.mins(c.at) || HABIT.inQuiet(hm, r.qs, r.qe)) return;
    c.last = today(); save();
    const opt = { body: `Mock day: a ${planProg(c).cur.m.k === 'full' ? 'full' : 'mini'} practice mock for ${PLAN.nameOf(c)} is on the plan today. ⏱️`, icon: 'icons/icon-192.png', tag: 'mathpath-mock' };
    if (navigator.serviceWorker && navigator.serviceWorker.ready && /^https?:$/.test(location.protocol)) navigator.serviceWorker.ready.then(reg => reg.showNotification('MathPath', opt)).catch(() => { try { new Notification('MathPath', opt); } catch (e) { } });
    else try { new Notification('MathPath', opt); } catch (e) { }
  }
  if (PLAN && HABIT) setInterval(planTick, 60000);
  function planIcs() {
    const c = cplan(); if (!c) return;
    const blob = new Blob([PLAN.ics(c)], { type: 'text/calendar' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'mathpath-contest-plan.ics'; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  /* the form keeps a draft until "Make the plan" (dr = draft; starts from the saved plan or sensible defaults) */
  let planDr = null;
  function planDraft() {
    if (planDr && planDr.who === store.current) return planDr;
    const c = me().cplan || {}, mo = c.g === 'MO';
    planDr = { who: store.current, c: c.c || (mo ? 'moems' : 'mk'), other: c.other || '', g: c.g || 'KA34', date: c.date != null ? PLAN.ymd(c.date) : '', ok: false, wd: c.wd != null ? c.wd : 6, at: c.at || '10:00', err: '' };
    return planDr;
  }
  function planSettings() {
    if (!PLAN || !me()) return '';
    const c = cplan(), d = planDraft(), con = PLAN.contestOf(d.c), gs = con.grades.map(gradeOf).filter(Boolean);
    if (!con.grades.includes(d.g)) d.g = con.grades[0];
    const dd = PLAN.dayOf(d.date), prob = d.date ? PLAN.dateProblem(dd, today()) : null;
    const form = `<div class="pform stack">
      <div class="row"><label>Contest <select id="planC">${PLAN.CONTESTS.map(x => `<option value="${x.id}" ${x.id === d.c ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
        ${d.c === 'other' ? `<label>Name <input class="txt" id="planOther" maxlength="40" value="${esc(d.other)}" placeholder="Contest name" style="width:200px"></label>` : ''}
        <label>Practise with <select id="planG">${gs.map(g => `<option value="${g.id}" ${g.id === d.g ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></label></div>
      <div class="row"><label>Contest date <input class="txt" type="date" id="planDate" value="${esc(d.date)}" min="${PLAN.ymd(today() + 1)}" max="${PLAN.ymd(today() + 400)}"></label>
        <label>Mock day <select id="planWd">${PLAN.WD.map((n, i) => `<option value="${i}" ${i === d.wd ? 'selected' : ''}>${n}s</option>`).join('')}</select></label>
        <label>at <input class="txt tm" type="time" id="planAt" value="${esc(d.at)}"></label></div>
      ${prob ? `<div class="fb no" role="alert">${esc(prob)}</div>` : ''}
      <label class="row" style="gap:8px;align-items:flex-start"><input type="checkbox" id="planOk" ${d.ok ? 'checked' : ''} style="width:22px;height:22px;flex:none"> <span>I checked this date on the official ${con.url ? `<a href="${con.url}" target="_blank" rel="noopener">${esc(con.name)} site</a>` : 'contest site'}. <span class="muted">MathPath never fills in contest dates: they change every year and differ by region.</span></span></label>
      ${d.err ? `<div class="fb no" role="alert">${esc(d.err)}</div>` : ''}
      <div class="row"><button class="btn go sm" data-act="planmake" ${d.ok && dd != null && !prob && (d.c !== 'other' || d.other.trim()) ? '' : 'disabled'}>${c ? '↻ Update the plan' : '🏁 Make the plan'}</button>${c ? '<button class="btn alt sm" data-act="plancancel">Remove the plan</button>' : ''}</div></div>`;
    if (!c) return `<div class="card stack"><h3 style="margin:0">🏁 Contest plan</h3><p class="muted" style="margin:0">Preparing for a real contest? Enter its date and MathPath builds a steady weekly plan of contest topics and practice mocks up to the day (at most the last ${PLAN.MAX_WEEKS} weeks), with a countdown on the Home screen and reminders for each mock.</p>${form}</div>`;
    const pr = planProg(c), cd = PLAN.countdown(c, today());
    const rows = pr.weeks.map((w, i) => `<tr class="${w.now ? 'now' : ''}"><td class="nowrap">${w.last ? '🏁' : 'Week ' + (i + 1)}<br><small class="muted">${PLAN.nice(w.s)}–${PLAN.nice(w.e)}</small></td><td>${planStepRow(w, false)}</td><td class="nowrap">${w.past || w.now ? `${w.done}/${w.steps}` : ''}</td></tr>`).join('');
    return `<div class="card stack"><h3 style="margin:0">🏁 Contest plan: ${planName(c)} · ${esc(PLAN.nice(c.date))}</h3>
      <p style="margin:0">${esc(cd.label)}. ${pr.all} of ${pr.total} steps done (${pr.done} of ${pr.due} due so far). Practising with ${esc(gradeOf(c.g).name)}; mocks on ${PLAN.WD[c.wd]}s at ${esc(c.at)}. Weekly topics start with the skills that lost the most points in recent mocks.</p>
      <div class="row"><button class="btn alt sm" data-act="planics">📅 Add mock sessions to my calendar</button>
        <label class="row" style="gap:8px"><input type="checkbox" id="planNotify" ${c.notify && 'Notification' in window && Notification.permission === 'granted' ? 'checked' : ''} ${!('Notification' in window) || Notification.permission === 'denied' ? 'disabled' : ''} style="width:22px;height:22px"> 🔔 Notify on this device on mock days</label>
        <button class="btn alt sm" data-act="planrebuild">↻ Refresh this week and later</button></div>
      <p class="muted" style="margin:0;font-size:.9rem">The calendar file has one event per mock session (with an alert) and the contest day; open it and your calendar adds them. Device notifications use the quiet hours from the daily-goal reminders. Refresh re-plans from this week using the latest mock results; past weeks stay as they were.</p>
      <details><summary><b>Whole plan (${pr.weeks.length} week${pr.weeks.length === 1 ? '' : 's'})</b></summary><table class="prog ptable"><tr><th>Week</th><th>Topics and mock</th><th>Done</th></tr>${rows}</table></details>
      <details><summary><b>Change the contest or date</b></summary>${form}</details></div>`;
  }
  function planMake() {
    const d = planDraft(), dd = PLAN.dayOf(d.date), prob = PLAN.dateProblem(dd, today());
    if (prob || !d.ok) { d.err = prob || 'Tick the box once you have checked the date on the official site.'; return viewGrown(); }
    const old = me().cplan, cfg = { c: d.c, other: d.c === 'other' ? d.other.trim().slice(0, 40) : '', g: d.g, date: dd, checked: today(), wd: d.wd, at: d.at, notify: old ? !!old.notify : false };
    const same = old && old.g === cfg.g && old.date === cfg.date && old.weeks;
    me().cplan = same ? PLAN.rebuild(Object.assign({}, old, cfg), today(), contestIds(cfg.g), planWeak(cfg.g)) : PLAN.build(cfg, today(), contestIds(cfg.g), planWeak(cfg.g));
    planDr = null; save(); viewGrown();
  }

  /* ---------- screens ---------- */
  function viewWho() {
    const names = Object.keys(store.profiles);
    let sel = AVS[0];
    app.innerHTML = `<div class="stack">${I18N && I18N.list().length > 1 ? `<div class="row langrow"><span class="spacer"></span><label>🌐 Language ${langSel('devLang', store.lang || 'en')}</label></div>` : ''}<h1>Who’s learning today?</h1>
      ${names.length ? `<div class="profiles">${names.map(n => `<button data-act="pick" data-n="${esc(n)}"><span>${store.profiles[n].av}</span>${esc(n)}</button>`).join('')}</div><p class="muted">or add someone new:</p>` : '<p class="muted">Create a learner so progress and stars are saved on this device.</p>'}
      <div class="card"><input class="txt" id="newName" maxlength="16" placeholder="Name" autocomplete="off">
      <div class="avs" id="avs">${AVS.map((a, i) => `<button data-act="av" data-a="${a}" class="${i ? '' : 'on'}" aria-label="avatar ${a}">${a}</button>`).join('')}</div>
      <button class="btn go" data-act="create">Let’s go! 🎉</button></div></div>`;
    viewWho.sel = sel;
  }
  function viewHome() {
    const p = me();
    if (AN && standalone() && p.anAppWk !== AN.week(today())) { p.anAppWk = AN.week(today()); anEv('inst', { what: 'app' }); save(); }
    const total = g => topicsOf(g).length * 3, got = g => topicsOf(g).reduce((s, t) => s + prog(t.id).best, 0);
    const earned = T.filter(t => prog(t.id).best > 0);
    const card = g => `<a class="gcard" style="background:${g.color}" href="#/g/${g.id}"><span class="big">${g.emoji}</span><h2>${g.name}</h2><div>${topicsOf(g.id).length} topics</div><div class="meter"><i style="width:${Math.round(100 * got(g.id) / total(g.id))}%"></i></div><small>★ ${got(g.id)} / ${total(g.id)}</small></a>`;
    app.innerHTML = `<div class="hello"><div class="avatar">${p.av}</div><div><h1>Hi, ${esc(p.name)}!</h1><div class="muted">Pick a grade and start learning.</div></div></div>
      ${instWelcome()}
      ${backupNote()}
      ${instCard()}
      ${goalCard()}
      ${planCard()}
      ${reviewCard()}
      ${placeOffer()}
      ${gardenMini()}
      <div class="grades">${GRADES.filter(g => !g.contest).map(card).join('')}</div>
      <h2 style="margin-top:26px">🏅 Contest Prep</h2><p class="muted" style="margin-top:0">Brain-teaser practice in the style of Math Kangaroo and MOEMS, with timed mock contests. Great once the grade topics feel comfortable.${PLAN && !cplan() ? ' Preparing for a real contest? A grown-up can make a weekly plan with a countdown on the <a href="#/grownups">Grown-ups</a> page.' : ''}</p>
      <div class="grades">${GRADES.filter(g => g.contest).map(card).join('')}</div>
      <div class="row" style="margin:18px 0">${PLAY ? '<a class="btn go" href="#/play">🎮 Play: stories and fact challenges</a>' : ''}<a class="btn warn" href="#/w">🖨️ Printable worksheets</a><a class="btn alt" href="#/grownups">👩‍🏫 Grown-ups</a></div>
      <h2>My stickers</h2>${earned.length ? `<div class="shelf">${earned.map(t => `<span title="${esc(t.name)}">${t.icon}</span>`).join('')}</div>` : '<p class="muted">Finish a practice round to earn your first sticker!</p>'}`;
  }
  function reviewCard() {
    const due = revDue().length;
    if (!due) return '';
    const n = Math.min(due, REVIEW_N);
    return `<div class="card row" style="margin-bottom:16px"><span style="font-size:2.2rem" aria-hidden="true">🔁</span><div><b>Review time!</b><div class="muted">${n} question${n > 1 ? 's' : ''} from earlier days to try again. Remembering makes it stick.</div></div><div class="spacer"></div><a class="btn go" href="#/r">▶ Start review</a></div>`;
  }
  function viewGrade(gid) {
    const g = gradeOf(gid); if (!g) return go('/');
    const mockBox = g.contest ? `<div class="card stack" style="margin-bottom:14px"><p style="margin:0">${g.about}</p>
      <div class="row"><a class="btn warn" href="#/m/${g.id}?k=full">⏱️ ${g.mock.full.label}</a><a class="btn alt" href="#/m/${g.id}?k=mini">${g.mock.mini.label}</a><a class="btn alt" href="#/w?g=${g.id}&l=4">🖨️ Print a mock</a></div>${mockBest(g)}${mockTrends(g)}
      <p class="muted" style="margin:0;font-size:.85rem">Questions are original practice problems in the style of the contest. They are not real contest questions, and MathPath is not affiliated with ${g.fmt === 'num' ? 'MOEMS' : 'Math Kangaroo'}.</p></div>` : '';
    app.innerHTML = `<a class="crumb" href="#/">← Home</a><div class="row" style="margin-bottom:12px"><h1 style="margin:0">${g.emoji} ${g.name}</h1><div class="spacer"></div><a class="btn alt sm" href="#/w?g=${g.id}">🖨️ Worksheets</a></div>${mockBox}
      <div class="topics" style="--gc:${g.color}">${topicsOf(gid).map((t, i) => `<a class="tcard" href="#/t/${t.id}"><span class="ic">${t.icon}</span><span><b>${i + 1}. ${esc(t.name)}</b>${starsHtml(prog(t.id).best)} ${pips(t.id)}<br><small>${t.std}</small></span></a>`).join('')}</div>`;
  }
  /* MPA-42: adult-facing notes, hidden from learners unless a grown-up turns them on in Grown-ups settings */
  function notesHtml(t) {
    const n = NOTES[t.id];
    if (!store.notes || !n) return '';
    return `<details class="card gnotes"><summary>👩‍🏫 For grown-ups: about this topic</summary>
      <h4>Why it matters</h4><p style="margin:0">${n.why}</p>
      <h4>Common misconceptions</h4><ul>${n.mis.map(x => `<li>${x.m}<br><span class="fix">Try: ${x.fix}</span></li>`).join('')}</ul>
      <h4>Talk about it</h4><ol>${n.ask.map(q => `<li>${q}</li>`).join('')}</ol></details>`;
  }
  /* MPA-41: "Try it at home" hands-on activity for a grown-up and child, folded on the lesson page and printable as a card */
  function homeBody(a) {
    return `<p class="hmeta">⏱️ ${esc(a.time)}</p><h4>You need</h4><ul>${a.mat.map(m => `<li>${esc(m)}</li>`).join('')}</ul>
      <h4>What to do</h4><ol>${a.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
      <h4>Talk about it</h4><p class="htalk">💬 ${esc(a.talk)}</p>${a.more ? `<p class="hmore">${esc(a.more)}</p>` : ''}`;
  }
  function homeHtml(t, l) {
    const a = ACTS[t.id]; if (!a) return '';
    return `<details class="card homeact"><summary>🏠 Try it at home: ${esc(a.name)}</summary>${homeBody(a)}
      <div class="row"><a class="btn alt sm" href="#/w?t=${t.id}&l=${l}&home=1">🖨️ Print the activity card</a></div></details>`;
  }
  /* MPA-41/42: which topics have a home activity / grown-up notes, grouped by grade in curriculum order. A grade that has them for
     every topic is named once ("Kindergarten (all 14 topics)"); otherwise each topic is linked. plain = text only (for a title). */
  function coverage(map, plain) {
    return GRADES.filter(g => !g.contest).map(g => {
      const ts = topicsOf(g.id), has = ts.filter(t => map[t.id]), tag = g.short === 'K' ? 'K' : 'Gr ' + g.short;
      if (!has.length) return '';
      if (has.length === ts.length) return plain ? `${g.name} (all ${ts.length} topics)` : `<a href="#/g/${g.id}">${esc(g.name)}</a> (all ${ts.length} topics)`;
      return has.map(t => plain ? `${tag} · ${t.name}` : `<a href="#/t/${t.id}">${tag} · ${esc(t.name)}</a>`).join(', ');
    }).filter(Boolean).join('; ');
  }
  const homeCard = t => { const a = ACTS[t.id]; return a ? `<section class="sheet homecard"><header><h2>🏠 Try it at home: ${esc(a.name)}</h2><div>${esc(t.name)} · ${esc(gradeOf(t.g).name)} · ${t.std}</div></header>${homeBody(a)}<div class="footer-note">MathPath activity card · for a grown-up and a child together</div></section>` : ''; };
  /* MPA-46: one Learn card per named strategy the topic practises (name, how it works, a worked example) */
  function stratHtml(t) {
    const S = window.MP.STRATS || {}, ids = (t.st || []).filter(id => S[id]);
    /* MPA-27: contest topics list the problem-solving strategies their solutions use, and explain the hint ladder */
    const C = window.MP.CSTRAT || {}, cs = (t.cs || []).filter(k => C[k]);
    if (cs.length) return `<h3 style="margin-top:14px">Problem-solving strategies</h3><div class="strats">${cs.map(k => `<div class="strat"><b>${C[k].ic} ${C[k].n}</b><p>${C[k].how}</p></div>`).join('')}</div>
      <p class="muted" style="margin-bottom:0">💡 Stuck in practice? The hint button gives a nudge first, then the strategy to use, then the full solution. Every solution names its strategy.</p>`;
    if (!ids.length) return '';
    return `<h3 style="margin-top:14px">Strategies</h3><div class="strats">${ids.map(id => `<div class="strat"><b>${S[id].name}</b><p>${S[id].how}</p><p class="ex">${S[id].ex}</p></div>`).join('')}</div>`;
  }
  function viewTopic(id) {
    const t = topic(id); if (!t) return go('/');
    const g = gradeOf(t.g), l = myLv();
    app.innerHTML = `<a class="crumb" href="#/g/${g.id}">← ${g.name}</a>
      <div class="stack" style="--gc:${g.color}"><div class="card lesson"><div class="row"><span style="font-size:2.4rem">${t.icon}</span><div><h1 style="margin:0">${esc(t.name)}</h1><small class="muted">${t.std}</small></div></div>
      <div class="row" style="margin-top:14px"><h3 style="margin:0">Learn</h3>${lessonBtn(t)}</div><ul>${t.learn.map(l => `<li>${l}</li>`).join('')}</ul><div class="demo">${t.demo()}</div>${stratHtml(t)}</div>
      <div class="card stack"><h3 style="margin:0">Choose a level</h3>
        <div class="lvpick" role="group" aria-label="Difficulty level">${[1, 2, 3].map(n => `<button data-act="lvl" data-l="${n}" data-id="${t.id}" class="l${n}${n === l ? ' on' : ''}" aria-pressed="${n === l}"><span>${LV[n].ic} ${LV[n].name}</span>${starsHtml(lvStars(t.id, n))}</button>`).join('')}</div>
        <p class="muted lvnote">${LVNOTE[l]}</p></div>
      <div class="row"><a class="btn go" href="#/q/${t.id}?l=${l}">▶ Practice · ${LV[l].name}</a>${PLAY && !g.contest ? `<a class="btn alt" href="#/s/${t.id}?l=${l}">📖 Story adventure</a>${PLAY.topicFacts(t.id).map(f => `<a class="btn alt" href="#/f/${f}?l=${l}">⚡ Beat your best: ${esc(PLAY.FACTS[f].name)}</a>`).join('')}` : ''}<a class="btn alt" href="#/w?t=${t.id}&l=${l}">🖨️ Print worksheet</a></div>
      <div class="row muted">Best: ${starsHtml(prog(t.id).best)} &nbsp; Rounds played: ${prog(t.id).att}</div>${homeHtml(t, l)}${notesHtml(t)}</div>`;
  }

  /* ---------- short lessons (MPA-20) ----------
     #/lesson/<topic>: a 30–90 second illustrated walkthrough from lessons.js. Scenes play by themselves: the picture parts pop in,
     the caption is shown (always) and read aloud when read-aloud is on for the topic or the 🔊 button is on; the next scene starts
     when the voice has finished (or after a time based on the caption's length when there is no voice). Back, pause/play, next and
     sound buttons, ← / → keys. Views and finishes are counted per learner (profile.lessons) for the Grown-ups page. */
  let LS = null;
  const lessonBtn = t => LESSON && LESSON.has(t.id) ? `<a class="btn go sm lsbtn" href="#/lesson/${t.id}">🎬 Watch the lesson <span class="lsmin">(about ${LESSON.minutes(t.id)} min)</span></a>` : '';
  function lsStop() {
    if (!LS) return;
    if (LS.timer) { clearTimeout(LS.timer); LS.timer = null; }
    LS.tok = (LS.tok || 0) + 1;
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  }
  function startLesson(id) {
    const t = topic(id), L = LESSON && LESSON.LESSONS[id];
    if (!t || !L) return go(t ? '/t/' + id : '/');
    LS = { id, t, L, i: 0, play: true, sound: readOn(t), end: false, tok: 0 };
    const u = (me().lessons = me().lessons || {}), r = (u[id] = u[id] || { n: 0, done: 0 }); r.n++; r.last = Date.now(); save();
    drawLesson(); lsRun();
  }
  function lsRun() {
    if (!LS || LS.end) return;
    lsStop();
    const sc = LS.L.scenes[LS.i], tok = LS.tok, ms = LESSON.sceneMs(sc, RATES[store.rate] || .9);
    const next = () => { if (LS && LS.tok === tok && LS.play) lsGo(LS.i + 1); };
    const spoke = LS.sound && speak([sc.cap], LS.play ? () => { if (LS && LS.tok === tok) { clearTimeout(LS.timer); LS.timer = setTimeout(next, 1200); } } : null);
    /* with a voice, the end of speech moves on; the timer is only a fallback for voices that never report the end */
    if (LS.play) LS.timer = setTimeout(next, spoke ? ms * 2.5 : ms);
  }
  function lsGo(i) {
    if (!LS) return;
    if (i >= LS.L.scenes.length) { lsStop(); LS.end = true; LS.play = false; const r = me().lessons && me().lessons[LS.id]; if (r) { r.done++; save(); } return drawLesson(); }
    LS.i = Math.max(0, i); LS.end = false; drawLesson(); if (LS.play || LS.sound) lsRun();
  }
  function drawLesson() {
    const { t, L } = LS, g = gradeOf(t.g), n = L.scenes.length, sc = L.scenes[LS.i], l = myLv();
    const fa = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.act : '';
    const dots = `<div class="ls-dots" aria-hidden="true">${L.scenes.map((x, i) => `<i class="${LS.end || i < LS.i ? 'done' : i === LS.i ? 'on' : ''}"></i>`).join('')}</div>`;
    const body = LS.end
      ? `<div class="ls-end"><div style="font-size:3rem" aria-hidden="true">🎉</div><h2 style="margin:0">That’s the lesson!</h2><p class="muted" style="margin:0">Now try it yourself.</p>
         <div class="row" style="justify-content:center"><a class="btn go" href="#/q/${t.id}?l=${l}">▶ Practice · ${LV[l].name}</a><button class="btn alt" data-act="lsreplay">🔁 Watch again</button><a class="btn alt" href="#/t/${t.id}">${t.icon} Back to the topic</a></div></div>`
      : `<div class="ls-stage" id="lsStage">${LESSON.pic(sc)}</div><p class="ls-cap" id="lsCap"${LS.sound ? '' : ' aria-live="polite"'}>${esc(sc.cap)}</p>`;
    app.innerHTML = `<a class="crumb" href="#/t/${t.id}">✕ Close the lesson</a>
      <section class="card lsplay" aria-labelledby="lsh" style="--gc:${g.color}"><div class="row"><h1 id="lsh">🎬 ${esc(L.name)}</h1><div class="spacer"></div><span class="muted">${LS.end ? `${n} of ${n}` : `Part ${LS.i + 1} of ${n}`}</span></div>
      ${body}${dots}
      ${LS.end ? '' : `<div class="row ls-ctl"><button class="btn alt sm" data-act="lsback" ${LS.i ? '' : 'disabled'} aria-label="Back">◀ Back</button>
        <button class="btn ${LS.play ? 'alt' : 'go'} sm" data-act="lsplay" aria-label="${LS.play ? 'Pause' : 'Play'}">${LS.play ? '⏸ Pause' : '▶ Play'}</button>
        <button class="btn alt sm" data-act="lsnext" aria-label="${LS.i === n - 1 ? 'Finish' : 'Next'}">${LS.i === n - 1 ? 'Finish ▶' : 'Next ▶'}</button>
        <button class="btn alt sm" data-act="lssound" aria-pressed="${LS.sound}" aria-label="${LS.sound ? 'Sound on' : 'Sound off'}: read the captions aloud">${LS.sound ? '🔊 Sound on' : '🔇 Sound off'}</button></div>`}
      <p class="muted" style="margin:0;font-size:.85rem">${esc(t.name)} · ${t.std}</p></section>`;
    const f = fa && document.querySelector(`.lsplay [data-act="${fa}"]:not([disabled])`); if (f) f.focus({ preventScroll: true });
  }
  function lessonsHtml() {
    if (!LESSON) return '';
    const ids = Object.keys(LESSON.LESSONS).filter(topic), w = (me() && me().lessons) || {}, seen = ids.filter(id => w[id]);
    return `<p class="muted" style="margin:0;font-size:.9rem">🎬 Short lessons (about a minute, with captions and read-aloud) play from the lesson page${me() ? `; ${esc(me().name)} has watched ${seen.length} of ${ids.length}` : ''}. Replay one: ${ids.map(id => { const t = topic(id); return `<a href="#/lesson/${id}">${gradeOf(t.g).short === 'K' ? 'K' : 'Gr ' + gradeOf(t.g).short} · ${esc(LESSON.LESSONS[id].name)}</a>${w[id] && w[id].done ? ' ✓' : ''}`; }).join(', ')}.</p>`;
  }

  /* ---------- report a question (MPA-22) ----------
     A 🚩 button on every practice, review and placement question lets a family flag a confusing item. Reports are kept on
     this device in store.reports (newest last, at most REP_MAX) with what is needed to find the item again: topic, question
     type (generator), level, the question text, choices and answer, plus the reason and an optional note. Nothing about the
     learner is stored. The Grown-ups page lists them and copies them as text to send to the MathPath team. */
  const REP_MAX = 50;
  const REP_WHY = { confusing: 'The question is confusing', answer: 'The answer looks wrong', picture: 'The picture is wrong or hard to see', other: 'Something else' };
  const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  function repForm() {
    const box = document.getElementById('repbox'); if (!box || !Z) return;
    if (box.innerHTML) { box.innerHTML = ''; return; }
    if (Z.rep && Z.rep[Z.i]) { box.innerHTML = '<div class="fb hint">🚩 Thanks, this question is already reported.</div>'; return; }
    box.innerHTML = `<div class="card repform" role="group" aria-label="Report this question"><b>🚩 What is wrong with this question?</b>
      <div class="repwhy">${Object.entries(REP_WHY).map(([k, v]) => `<button class="btn alt sm" data-act="repwhy" data-w="${k}" aria-pressed="false">${v}</button>`).join('')}</div>
      <input class="txt sm" id="repNote" maxlength="140" placeholder="Anything else? (optional, for grown-ups)" autocomplete="off">
      <div class="row"><button class="btn warn sm" data-act="repsend" disabled>Send report</button><button class="btn alt sm" data-act="report">Cancel</button></div></div>`;
  }
  function repSend() {
    const q = Z && Z.qs[Z.i], on = document.querySelector('[data-act="repwhy"].on'); if (!q || !on) return;
    const note = ((document.getElementById('repNote') || {}).value || '').trim().slice(0, 140);
    const list = (store.reports = store.reports || []);
    list.push({ d: Date.now(), topic: q.topic || Z.t.id, gen: q.gen, lv: q.lv || Z.l, x: q.x || '', t: plain(q.t).slice(0, 240), c: q.c ? q.c.join(' | ') : '', a: q.a, why: on.dataset.w, note });
    if (list.length > REP_MAX) list.splice(0, list.length - REP_MAX);
    save(); (Z.rep = Z.rep || {})[Z.i] = true;
    document.getElementById('repbox').innerHTML = '<div class="fb ok">🚩 Thank you! A grown-up can send this report from the Grown-ups page.</div>';
  }
  const repText = r => { const t = topic(r.topic), g = t && gradeOf(t.g); return `${new Date(r.d).toLocaleDateString()} · ${g ? g.name : '?'} · ${t ? t.name : r.topic} (${r.topic}, type ${r.gen + 1}) · ${LV[r.lv] ? LV[r.lv].name : ''}${r.x ? ' [' + r.x + ']' : ''}\n  Q: ${r.t}${r.c ? `\n  Choices: ${r.c}` : ''}\n  Answer: ${r.a}\n  Reason: ${REP_WHY[r.why] || r.why}${r.note ? ` · Note: ${r.note}` : ''}`; };
  function repRows() {
    const list = store.reports || [];
    if (!list.length) return '<p class="muted" style="margin:0">Nothing reported. When a learner taps 🚩 on a question that is confusing or looks wrong, it is listed here so you can send it to the MathPath team.</p>';
    return `<p class="muted" style="margin:0">Reports stay on this device. Copy the list and send it to the MathPath team (for example by email) so the questions can be checked and fixed.</p>
      <table class="prog"><tr><th>Question</th><th>Reason</th></tr>${list.slice().reverse().map(r => { const t = topic(r.topic); return `<tr><td><small class="muted">${new Date(r.d).toLocaleDateString()} · ${t ? `${t.icon} ${esc(t.name)}` : esc(r.topic)} · ${LV[r.lv] ? LV[r.lv].name : ''}</small><br>${esc(r.t)}<br><small>Answer: <b>${esc(r.a)}</b>${r.c ? ` · Choices: ${esc(r.c)}` : ''}</small></td><td>${esc(REP_WHY[r.why] || r.why)}${r.note ? `<br><small>${esc(r.note)}</small>` : ''}</td></tr>`; }).join('')}</table>
      <div class="row"><button class="btn alt sm" data-act="repcopy">📋 Copy the list</button><button class="btn alt sm" data-act="repclear">Clear the list</button></div><textarea id="repOut" class="txt" rows="4" readonly hidden></textarea>`;
  }

  /* ---------- problem log (MPA-31) ---------- errors the app ran into on this device (errlog.js); shown to grown-ups, never sent */
  const ERRS = window.MPERR;
  function errRows() {
    const list = ERRS.read();
    if (!list.length) return '<p class="muted" style="margin:0">No problems recorded. If MathPath runs into an error on this device, it is listed here so you can send it to the MathPath team.</p>';
    return `<p class="muted" style="margin:0">Errors MathPath ran into on this device. The list stays on this device and is never sent automatically. It has no names, answers or typed text. Copy it and send it to the MathPath team so the problem can be fixed.</p>
      <table class="prog"><tr><th>Problem</th><th>Times</th></tr>${list.slice().reverse().map(e => `<tr><td><small class="muted">${esc(e.d)} · ${esc(e.p)} · ${esc(e.b)}</small><br><span style="overflow-wrap:anywhere">${esc(e.m)}</span>${e.w ? `<br><small>${esc(e.w)}</small>` : ''}</td><td>${e.n}</td></tr>`).join('')}</table>
      <div class="row"><button class="btn alt sm" data-act="errcopy">📋 Copy the problems</button><button class="btn alt sm" data-act="errclear">Clear the problems</button></div><textarea id="errOut" class="txt" rows="4" readonly hidden aria-label="Problem list"></textarea>`;
  }

  /* ---------- placement check (MPA-11) ----------
     A short staircase across Kindergarten to Grade 5. Each step is a block of 3 Medium questions from 3 different strands
     of one grade (PROBE: operations, place value or fractions, and measurement or geometry). It starts at Grade 2, or at the
     highest grade where the learner already has stars. A grade is passed with 3/3 and failed with 0/3; 2/3 and 1/3 are
     tentative, and a tentative result at the boundary is checked with a second block (pass = 4 of 6 or better).
     The check goes up after a pass and down after a fail, and stops as soon as it has a firm pass right below a firm fail
     (or a firm pass in Grade 5, or a firm fail in Kindergarten), and never after more than PLACE_MAX questions. That is
     6 questions when the level is very clear and up to 15 when answers are mixed.
     Recommended start: the lowest grade that was not passed. Three topics: missed questions in that grade first, then a
     missed topic from the grade below, then the first topics of that grade with no stars yet.
     The result is saved in profile.place = { date, grade, topics, n, right, log }; "I'll choose myself" saves { skipped }.
     Placement never changes stars, review lists, mix-up counts or the garden. */
  const PG = ['K', '1', '2', '3', '4', '5'], PLACE_MAX = 15;
  const PROBE = { K: ['k4', 'k8', 'k9', 'k12'], 1: ['g1_5', 'g1_6', 'g1_8', 'g1_13'], 2: ['g2_8', 'g2_9', 'g2_10', 'g2_13'], 3: ['g3_6', 'g3_8', 'g3_9', 'g3_14'], 4: ['g4_3', 'g4_5', 'g4_9', 'g4_12'], 5: ['g5_2', 'g5_3', 'g5_9', 'g5_11'] };
  function placeStatus(P, i) {
    const a = P.res[i] || []; if (a.length < 3) return '';
    const ok = a.filter(Boolean).length;
    if (a.length >= 6) return ok * 3 >= a.length * 2 ? 'P' : 'F';
    return ok === 3 ? 'P' : ok === 0 ? 'F' : ok === 2 ? 'p' : 'f';
  }
  /* which grade to ask next, or -1 when the starting point is clear */
  function placeNext(P) {
    const st = i => placeStatus(P, i), pass = i => /p/i.test(st(i)), fail = i => /f/i.test(st(i)), firm = i => /[PF]/.test(st(i)), g = P.gi;
    if (pass(g)) {
      if (g === PG.length - 1) return firm(g) ? -1 : g;
      if (fail(g + 1)) return !firm(g) ? g : !firm(g + 1) ? g + 1 : -1;
      return g + 1;
    }
    if (g === 0) return firm(g) ? -1 : g;
    if (pass(g - 1)) return !firm(g) ? g : !firm(g - 1) ? g - 1 : -1;
    return g - 1;
  }
  function placeQ() {
    const P = Z.P, g = PG[P.gi], asked = P.asked[P.gi] = P.asked[P.gi] || [];
    /* each block uses 3 different strands; across two blocks of a grade every strand is asked before any repeats */
    const blockPos = asked.length % 3, block = asked.slice(asked.length - blockPos), seen = new Set(asked);
    const opts = shuffle(PROBE[g].filter(id => topic(id) && !block.includes(id)));
    const id = opts.find(x => !seen.has(x)) || opts[0], t = topic(id), plainGens = t.gens.map((f, i) => i).filter(i => !t.gens[i].word && !t.gens[i].act && !t.gens[i].strat);
    const q = makeOne(id, plainGens[Math.floor(Math.random() * plainGens.length)], seedNow(), 2, Z.used);
    (q.fk || []).forEach(k => Z.used.add(k)); asked.push(id); q.pg = P.gi;
    return q;
  }
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function startPlace() {
    const starred = PG.map((g, i) => topicsOf(g).some(t => prog(t.id).best > 0) ? i : -1).filter(i => i >= 0);
    const gi = starred.length ? Math.max(...starred) : 2;
    Z = { place: true, P: { gi, res: {}, asked: {} }, used: new Set(), t: topic(PROBE[PG[gi]][0]), l: 2, n: 3, qs: [], res: [], i: 0, score: 0, tries: 0, max: 1, input: '', locked: false, fix: 0, mis: [] };
    anStart('pl');
    Z.qs.push(placeQ());
    renderQ();
  }
  /* after each answer: record it, and once a block of 3 is done decide where to go next */
  function placeSettle(ok) {
    const P = Z.P, q = Z.qs[Z.i];
    (P.res[q.pg] = P.res[q.pg] || []).push(ok);
    if ((P.res[q.pg].length % 3) !== 0) { Z.n = Z.i + 2; return; }
    const nx = Z.qs.length >= PLACE_MAX ? -1 : placeNext(P);
    if (nx < 0 || Z.qs.length + 3 > PLACE_MAX) { Z.n = Z.i + 1; P.done = true; return; }
    P.gi = nx; Z.n = Z.i + 2;
  }
  function placeResult(P) {
    const st = i => placeStatus(P, i), tested = Object.keys(P.res).map(Number).sort((a, b) => a - b);
    const failed = tested.filter(i => /f/i.test(st(i)));
    let gi = failed.length ? failed[0] : Math.min(PG.length - 1, Math.max(...tested) + 1);
    if (!failed.length && /p/i.test(st(PG.length - 1))) gi = PG.length - 1;
    const missedIn = i => [...new Set(Z.qs.filter((q, k) => q.pg === i && Z.res[k] === false).map(q => q.topic))];
    const order = id => T.indexOf(topic(id));
    const picks = missedIn(gi).sort((a, b) => order(a) - order(b));
    if (gi > 0) missedIn(gi - 1).slice(0, 1).forEach(id => picks.push(id));
    topicsOf(PG[gi]).filter(t => !prog(t.id).best).forEach(t => picks.push(t.id));
    topicsOf(PG[gi]).forEach(t => picks.push(t.id));
    return { gi, topics: [...new Set(picks)].slice(0, 3) };
  }
  function finishPlace() {
    const P = Z.P, r = placeResult(P), p = me(), right = Z.res.filter(Boolean).length;
    p.place = { date: Date.now(), grade: PG[r.gi], topics: r.topics, n: Z.n, right, log: Z.qs.map((q, k) => [q.topic, Z.res[k] ? 1 : 0]) };
    anFinish('pl');
    save();
    app.innerHTML = `<div class="card result stack"><div style="font-size:3rem">🧭</div><h1>All done, ${esc(p.name)}!</h1>${placeCard(true)}
      <div class="row" style="justify-content:center"><a class="btn alt" href="#/place">↻ Take the check again</a><a class="btn" href="#/">🏠 Home</a></div></div>`;
    burst(); window.scrollTo(0, 0);
  }
  /* plain-language explanation, from the saved log so it can be shown again on Home */
  function placeWhy(pl) {
    const by = {}; (pl.log || []).forEach(([id, ok]) => { const t = topic(id); if (!t) return; const b = (by[t.g] = by[t.g] || [0, 0]); b[0] += ok; b[1]++; });
    const gi = PG.indexOf(pl.grade), nm = i => gradeOf(PG[i]).name, line = i => by[PG[i]] ? `${by[PG[i]][0]} of ${by[PG[i]][1]} ${nm(i)} questions` : '';
    const parts = [gi > 0 ? line(gi - 1) : '', line(gi)].filter(Boolean);
    const got = parts.length ? `${esc(me().name)} got ${parts.join(' and ')} right. ` : '';
    const here = by[pl.grade], allOk = here && here[0] * 3 >= here[1] * 2;
    if (gi === PG.length - 1 && allOk) return got + 'Every grade up to Grade 5 looked comfortable, so start with the Grade 5 topics below and try 🏅 Contest Prep for brain teasers.';
    if (gi === 0) return got + 'Kindergarten is a great place to start: counting, shapes and first adding and subtracting.';
    return got + `${nm(gi - 1)} looks comfortable, and ${nm(gi)} has new things to learn, so ${nm(gi)} is a good place to start. The topics below are the best first steps.`;
  }
  function placeCard(full) {
    const pl = me().place;
    if (!pl || !pl.grade) return '';
    const g = gradeOf(pl.grade), ts = (pl.topics || []).map(topic).filter(Boolean);
    return `<div class="card stack placecard"${full ? '' : ' style="margin-bottom:16px"'}><div class="row"><span style="font-size:2rem" aria-hidden="true">🧭</span><div><b>Start here: ${g.emoji} ${g.name}</b>
      ${full ? '' : `<div class="muted">From the placement check on ${new Date(pl.date).toLocaleDateString()}</div>`}</div></div>
      <p style="margin:0">${placeWhy(pl)}</p>
      <div class="topics" style="--gc:${g.color}">${ts.map(t => `<a class="tcard" href="#/t/${t.id}"><span class="ic">${t.icon}</span><span><b>${esc(t.name)}</b>${starsHtml(prog(t.id).best)}<br><small>${t.std}</small></span></a>`).join('')}</div>
      <p class="muted" style="margin:0;font-size:.9rem">This is only a starting point. Stars stay as they are, and every grade is still open.${full ? '' : ' <a href="#/place">Take the check again</a>'}</p></div>`;
  }
  /* Home: offer the check until it is taken or skipped */
  function placeOffer() {
    const pl = me().place;
    if (pl && pl.grade) return placeCard(false);
    if (pl && pl.skipped) return '';
    return `<div class="card row" style="margin-bottom:16px"><span style="font-size:2.2rem" aria-hidden="true">🧭</span><div><b>Not sure where to start?</b><div class="muted">A quick placement check (about 6 to 15 questions) finds a good grade and three topics to begin with.</div></div><div class="spacer"></div><a class="btn go" href="#/place">▶ Start the check</a><button class="btn alt sm" data-act="placeskip">I’ll choose myself</button></div>`;
  }
  function viewPlace() {
    app.innerHTML = `<a class="crumb" href="#/">← Home</a><div class="card stack"><h1 style="margin:0">🧭 Placement check</h1>
      <p style="margin:0">Questions from Kindergarten up to Grade 5. They get harder after right answers and easier after tricky ones, and the check stops as soon as it knows a good place to start (about 6 to 15 questions).</p>
      <p class="muted" style="margin:0">Just do your best: it is fine to get some wrong. The check never changes stars.</p>
      <div class="row"><a class="btn go" href="#/place?go=1">▶ Start</a><button class="btn alt" data-act="placeskip">I’ll choose myself</button></div></div>`;
  }

  /* ---------- practice ---------- */
  let Z = null;
  function startQuiz(id, l) {
    const t = topic(id); if (!t) return go('/');
    l = LV[l] ? l : myLv();
    if (me().lv !== l) { me().lv = l; save(); }
    /* MPA-9 adaptive difficulty: one question pool per level; the chosen level is only the starting point.
       2 first-try answers in a row step up one level, 2 misses in a row step down one level. */
    /* MPA-45: pools skip facts this learner saw in their last few rounds of the topic, and are a little larger than the
       round so the round can still avoid repeats when it moves between levels */
    const sd = seedNow(), avoid = recentSet(id), pools = { 1: makeSet([id], POOL, sd, 1, avoid), 2: makeSet([id], POOL, sd + 1, 2, avoid), 3: makeSet([id], POOL, sd + 2, 3, avoid) };
    Z = { t, l, cur: l, up: 0, down: 0, pools, used: new Set(), ans: {}, n: 10, qs: [], res: [], i: 0, score: 0, tries: 0, max: LV[l].tries, input: '', locked: false, fix: 0, mis: [], t0: Date.now() };
    anStart('p', l);
    Z.qs.push(drawQ());
    renderQ();
  }
  /* next question from the current level's pool: never a fact already shown this round (same math, any picture or
     wording, MPA-45), and while possible no answer more than twice in the round */
  function drawQ() {
    const pool = Z.pools[Z.cur], fresh = x => !(x.fk || []).some(k => Z.used.has(k)), okAns = x => (Z.ans[mkey(x.a)] || 0) < ANS_CAP;
    /* MPA-48: slots 2, 5, 8 of a round are word problems when the topic has them (same rule as makeSet) */
    const story = x => !Z.t.w || Z.qs.length % 3 !== 1 || x.w;
    /* MPA-21: question 6 of a round is the hands-on one when the topic has them, whichever level's pool the round is on */
    const hands = x => !Z.t.i || (Z.qs.length === 5) === !!x.ia;
    const q = pool.find(x => fresh(x) && okAns(x) && story(x) && hands(x)) || (Z.t.i && Z.qs.length === 5 && pool.find(x => fresh(x) && x.ia)) || pool.find(x => fresh(x) && okAns(x) && story(x)) || pool.find(x => fresh(x) && okAns(x)) || pool.find(fresh) || pool[Z.qs.length % pool.length];
    (q.fk || []).forEach(k => Z.used.add(k)); Z.ans[mkey(q.a)] = (Z.ans[mkey(q.a)] || 0) + 1;
    return q;
  }
  /* ---------- recent facts per learner and topic (MPA-45) ----------
     profile.seen = { topicId: [fact keys…] }, newest last, at most RECENT keys per topic (about 3 rounds). Keys are short
     hashes, so this stays small. Used only to prefer fresh facts; it never blocks a round. */
  const POOL = 14, ANS_CAP = 2, RECENT = 30;
  const recentSet = id => new Set(((me() && me().seen) || {})[id] || []);
  function remember(id, qs) {
    const p = me(); if (!p) return;
    const sn = (p.seen = p.seen || {}), list = (sn[id] || []).concat(...qs.map(q => q.fk || []));
    sn[id] = [...new Set(list.reverse())].reverse().slice(-RECENT);
  }
  function startReview() {
    const due = revDue().sort((a, b) => a.due - b.due).slice(0, REVIEW_N);
    if (!due.length) return go('/');
    for (let i = due.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [due[i], due[j]] = [due[j], due[i]]; }
    /* spread topics out so the same topic is not shown twice in a row when avoidable */
    for (let i = 1; i < due.length; i++) if (due[i].topic === due[i - 1].topic) { const j = due.findIndex((r, k) => k > i && r.topic !== due[i - 1].topic); if (j > 0) [due[i], due[j]] = [due[j], due[i]]; }
    const sd = seedNow(), used = new Set(), qs = due.map((r, k) => { const q = makeOne(r.topic, r.gen, sd + k, r.lv, used); if (q) (q.fk || []).forEach(x => used.add(x)); return q; }).filter(Boolean);
    if (!qs.length) return go('/');
    Z = { review: true, t: topic(qs[0].topic), l: qs[0].lv, n: qs.length, qs, res: [], retired: 0, i: 0, score: 0, tries: 0, max: LV[qs[0].lv].tries, input: '', locked: false, fix: 0, mis: [], t0: Date.now() };
    anStart('r');
    renderQ();
  }
  /* called once per question when it locks (right, or out of tries) */
  function settle(first) {
    const q = Z.qs[Z.i];
    Z.res[Z.i] = first;
    if (Z.place) return placeSettle(first);
    if (Z.review) { if (logReview(q, first)) Z.retired++; save(); return; }
    /* MPA-15 play modes: no stars and no level changes; misses still go to the review list */
    if (Z.story || Z.facts) { if (first) Z.score++; else { logMiss(q); save(); } return; }
    if (first) Z.score += q.lv < Z.l ? .5 : 1; /* easier-than-chosen questions count half so adaptivity cannot inflate stars */
    else { logMiss(q); save(); }
    if (first) { Z.up++; Z.down = 0; if (Z.up >= 2 && Z.cur < 3) { Z.cur++; Z.up = 0; } }
    else { Z.down++; Z.up = 0; if (Z.down >= 2 && Z.cur > 1) { Z.cur--; Z.down = 0; } }
  }
  function renderQ() {
    const q = Z.qs[Z.i], ql = LV[q.lv] ? q.lv : Z.l;
    if (Z.review || Z.place || Z.facts) Z.t = topic(q.topic);
    const g = gradeOf(Z.t.g), hasTok = q.t.includes('{_}');
    const blank = q.c ? '<span class="blank">?</span>' : '<span class="blank" id="blank">&nbsp;&nbsp;</span>';
    /* MPA-21: hands-on questions (q.ia) draw their own widget in place of the picture and answer with a Check button */
    const ans = q.ia && IA ? `<div class="iabar"><button class="btn go" data-act="iacheck" id="iaCheck">✔ Check</button></div>`
      : q.c
      ? `<div class="choices${chCls(q)}${readOn(Z.t) ? ' say' : ''}">${q.c.map(c => { const b = `<button class="choice" data-act="ch" data-v="${esc(c)}"${q.cv ? ` aria-label="Picture ${esc(c)}"` : ''}>${chBody(q, c)}</button>`;
          return readOn(Z.t) ? `<div class="chw">${b}<button class="chsay" data-act="saych" data-v="${esc(c)}" aria-label="Read answer ${esc(c)} aloud">🔊</button></div>` : b; }).join('')}</div>`
      : `${hasTok ? '' : `<div class="ansbox" id="blank"></div>${q.u ? ' ' + q.u : ''}`}
         <div class="pad${q.k === 'dec' ? ' dec' : ''}">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-act="k" data-v="${n}">${n}</button>`).join('')}${q.k === 'dec' ? `<button data-act="k" data-v="." aria-label="Decimal point">${decMark()}</button>` : '<button class="del" data-act="k" data-v="del" aria-label="Delete">⌫</button>'}<button data-act="k" data-v="0">0</button>${q.k === 'dec' ? '<button class="del" data-act="k" data-v="del" aria-label="Delete">⌫</button>' : ''}<button class="enter${q.k === 'dec' ? ' wide' : ''}" data-act="k" data-v="enter" aria-label="Check">✔</button></div>`;
    const bar = Z.place ? Math.round(Z.i * 100 / PLACE_MAX) : Math.round(Z.i * 100 / Z.n);
    app.innerHTML = `<a class="crumb" href="${Z.story || Z.facts ? '#/play' : Z.review || Z.place ? '#/' : '#/t/' + Z.t.id}">✕ Quit</a>
      <div class="qtop"><div class="bar"><i style="width:${bar}%;background:${g.color}"></i></div><b>${Z.place ? `Question ${Z.i + 1}` : `${Z.i + 1}/${Z.n}`}</b>${Z.place ? '<span class="lvb l2">🧭 Placement</span>' : `<span class="lvb l${ql}">${Z.review ? '🔁 ' : ''}${LV[ql].ic} ${LV[ql].name}</span>`}${(ql === 1 || q.cl) && !Z.place ? `<button class="speak" data-act="hint" id="hintBtn" aria-label="Hint${q.cl ? ', step 1 of 3' : q.h ? `, step 1 of ${q.h.length}` : ''}">💡</button>` : ''}<button class="speak" data-act="speak" aria-label="Read aloud">🔊</button><button class="speak rep" data-act="report" aria-label="Report this question" title="Report a confusing question">🚩</button></div>
      ${Z.review ? `<div class="muted" style="margin:-4px 0 8px">Review · ${Z.t.icon} ${esc(Z.t.name)}</div>` : ''}${Z.place ? `<div class="muted" style="margin:-4px 0 8px">${Z.t.icon} ${esc(Z.t.name)}</div>` : ''}${Z.story ? storyHead() : ''}${Z.facts ? factHead() : ''}<div class="card qcard"><div class="qprompt">${q.t.replace('{_}', blank)}</div><div class="qvis">${q.ia && IA ? IA.html(q) : q.v}</div>${ans}<div id="hintbox"></div><div id="fb"></div><div id="wkbox"></div><div id="repbox"></div></div>`;
    Z.tries = 0; Z.locked = false; Z.input = ''; Z.max = Z.place ? 1 : LV[ql].tries; Z.hit = null; Z.hs = 0; Z.sol = false; Z.wk = null;
    if (q.ia && IA) IA.mount(app.querySelector('.qvis'), q);
    if (readOn(Z.t)) { if (Z.story) speak([Z.i ? '' : Z.story.intro, Z.story.ch[Z.i].say, sayText(q), sayChoices(q)]); else sayQ(q); }
    window.scrollTo(0, 0);
  }
  /* MPA-39 staged hints: each 💡 press shows the next stage, from objects to a drawn model to the number sentence.
     Questions without q.h keep the topic's Learn card as the hint. */
  const HSTAGE = ['🧸 Use objects', '✏️ Draw it', '🔢 Write it'];
  /* MPA-27 contest hint ladder (q.cl): a nudge, then the strategy to use, then the full solution. Practice only (never in a
     mock), at every level. Opening the full solution before answering means the question no longer counts toward stars. */
  const CSTAGE = ['👉 Nudge', '🧭 Strategy', '📝 Full solution'];
  function showLadder(q, hb, btn) {
    const nextIsSol = (Z.hs || 0) === 2 && !Z.locked;
    if (nextIsSol && btn && !btn.dataset.sure) { btn.dataset.sure = '1'; btn.setAttribute('aria-label', 'Show the full solution (this question will not count toward stars)'); hb.insertAdjacentHTML('beforeend', '<div class="fb hint solwarn">📝 Press 💡 again to see the full solution. If you look before answering, this question will not count toward your stars.</div>'); return; }
    Z.hs = Math.min(3, (Z.hs || 0) + 1);
    if (Z.hs === 3 && !Z.locked) Z.sol = true;
    hb.innerHTML = `<div class="fb hint hints ladder">${q.cl.slice(0, Z.hs).map((h, i) => `<div class="hstage${i === Z.hs - 1 ? ' new' : ''}"><b>${i + 1}. ${CSTAGE[i]}</b>${h}</div>`).join('')}</div>`;
    if (btn) { const done = Z.hs >= 3; btn.disabled = done; btn.setAttribute('aria-label', done ? 'All hints shown' : `Hint, step ${Z.hs + 1} of 3`); }
    const nw = hb.querySelector('.hstage.new'); if (nw && nw.scrollIntoView) nw.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }
  function showHint() {
    const q = Z && Z.qs[Z.i], hb = document.getElementById('hintbox'), btn = document.getElementById('hintBtn');
    if (!q || !hb) return;
    if (q.cl) return showLadder(q, hb, btn);
    if (!q.h) { hb.innerHTML = `<div class="fb hint">💡 ${Z.t.learn.join(' ')}</div>`; return; }
    Z.hs = Math.min(q.h.length, (Z.hs || 0) + 1);
    hb.innerHTML = `<div class="fb hint hints">${q.h.slice(0, Z.hs).map((h, i) => `<div class="hstage${i === Z.hs - 1 ? ' new' : ''}"><b>${q.h.length > 1 ? `${i + 1}. ` : ''}${HSTAGE[q.h.length === 3 ? i : Math.min(2, i + 3 - q.h.length)]}</b>${h}</div>`).join('')}</div>`;
    if (btn) { const done = Z.hs >= q.h.length; btn.disabled = done; btn.setAttribute('aria-label', done ? 'All hints shown' : `Hint, step ${Z.hs + 1} of ${q.h.length}`); }
    const nw = hb.querySelector('.hstage.new'); if (nw && nw.scrollIntoView) nw.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }
  /* MPA-25: the decimal mark of the language's locale (answers are always stored with a point) */
  const decMark = () => (I18N && I18N.LANGS[I18N.lang] && I18N.LANGS[I18N.lang].dec) || '.';
  function showBlank() { const b = document.getElementById('blank'); if (b) b.innerHTML = Z.input ? (decMark() === '.' ? Z.input : Z.input.replace('.', decMark())) : '&nbsp;&nbsp;'; }
  function submit(val) {
    if (!Z || Z.locked) return;
    const q = Z.qs[Z.i], fb = document.getElementById('fb'), ok = q.ia && IA ? IA.check(q, val) : q.c ? String(val) === q.a : (val !== '' && Number(val) === Number(q.a));
    /* built after settle(): in a placement check, settle decides whether another question follows */
    const next = () => { const last = Z.i === Z.n - 1; return `<div style="margin-top:12px;text-align:center"><button class="btn go" data-act="next" id="nextBtn">${last ? (Z.review ? 'Finish review ✅' : Z.place ? 'See my starting point 🧭' : Z.story ? 'See the ending 🎉' : Z.facts ? 'See my score ⚡' : 'See my stars ⭐') : Z.story ? 'On with the story →' : 'Next →'}</button></div>`; };
    if (ok) {
      const first = Z.tries === 0 && !Z.sol;
      Z.locked = true; settle(first); if (first) burst(); else if (Z.tries) Z.fix++;
      if (q.ia && IA) { IA.lock(true); const cb = document.getElementById('iaCheck'); if (cb) cb.remove(); }
      document.querySelectorAll('.choice').forEach(b => { if (b.dataset.v === String(val)) b.classList.add('right'); });
      if (readOn(Z.t)) speak([Z.tries === 0 ? 'Great job!' : 'You got it!', Z.story ? Z.story.ch[Z.i].win : '']);
      fb.innerHTML = `<div class="fb ok">${first ? '🎉 Great job!' : '✅ You got it!'}${Z.sol && !Z.tries ? ' <span class="muted">You used the full solution, so this one does not count toward stars. Next time, try stopping at the strategy hint.</span>' : ''}${q.e ? `<p>${q.e}</p>` : ''}</div>` + storyFb(true) + (Z.tries ? wkBtn(q) : '') + next();
    } else {
      Z.tries++;
      const hit = misOf(q, val);
      if (hit && !Z.place) { Z.hit = hit; logMis(q, hit); if (!Z.mis.some(h => h.id === hit.id)) Z.mis.push(hit); }
      document.querySelectorAll('.choice').forEach(b => { if (b.dataset.v === String(val)) { b.classList.add('wrong'); b.disabled = true; } });
      if (Z.tries >= Z.max || (q.c && q.c.length - Z.tries <= 1)) {
        Z.locked = true; settle(false);
        document.querySelectorAll('.choice').forEach(b => { if (b.dataset.v === q.a) b.classList.add('right'); });
        if (q.ia && IA) { IA.lock(false); const cb = document.getElementById('iaCheck'); if (cb) cb.remove(); }
        if (readOn(Z.t)) speak([`${Z.place ? 'Good try!' : 'Not quite.'} The answer is ${q.cv ? 'picture ' + q.a : q.a}${q.u ? ' ' + q.u : ''}.`, Z.story ? Z.story.ch[Z.i].miss : '']);
        fb.innerHTML = Z.place ? `<div class="fb hint">Good try! The answer is <b>${esc(q.a)}</b>${q.u ? ' ' + q.u : ''}. Let’s keep going. 💪</div>` + next()
          : `<div class="fb no">Not quite. The answer is <b>${esc(q.a)}</b>${q.u ? ' ' + q.u : ''}.${Z.hit ? `<p class="mis">🤔 ${Z.hit.msg}</p>` : ''}${q.e ? `<p>${q.e}</p>` : ''}</div>` + storyFb(false) + wkBtn(q) + next();
      } else {
        Z.input = ''; showBlank();
        /* MPA-39: at Easy a wrong try reveals the next staged hint (objects → picture → number sentence) when the question has one */
        const staged = q.lv === 1 && q.h && Z.hs < q.h.length;
        /* MPA-27: a wrong try on a contest question opens the next hint step (nudge, then strategy), never the full solution */
        const ladderNext = q.cl && (Z.hs || 0) < 2;
        if (readOn(Z.t)) speak([hit ? hit.msg + ' Try again.' : 'Almost! Try one more time.']);
        fb.innerHTML = `<div class="fb hint">${hit ? `🤔 ${hit.msg} Try again. 💪` : `Almost! ${ladderNext ? '💡 Here is a hint. 👇' : q.lv === 1 ? (staged ? '💡 Here is a hint. 👇' : '💡 Hint: ' + Z.t.learn[0]) : 'Look again and try one more time. 💪'}`}</div>`;
        if (staged || ladderNext) showHint();
      }
    }
    const nb = document.getElementById('nextBtn'); if (nb) nb.focus({ preventScroll: true });
  }
  /* ---------- worked examples (MPA-12) ----------
     After a missed question (or one fixed on a later try), "Show me how" opens a worked example of the same question type with
     different numbers (worked.js). It fades with the level: Easy shows the objects and every step; Medium shows the drawn model
     and leaves the last step for the child ("Your turn"); Hard shows numbers only, one step at a time. Not in the placement
     check or contest questions (those have their own full solution). Each opening is counted per learner for the Grown-ups page. */
  const wkBtn = q => WK && !Z.place && !q.cl ? `<div class="wkrow"><button class="btn alt sm" data-act="wk" id="wkBtn" aria-controls="wkbox" aria-expanded="false">📖 Show me how</button></div>` : '';
  function showWorked() {
    const q = Z && Z.qs[Z.i], box = document.getElementById('wkbox'), btn = document.getElementById('wkBtn');
    if (!q || !box || !WK) return;
    if (Z.wk) { box.innerHTML = ''; Z.wk = null; if (btn) { btn.setAttribute('aria-expanded', 'false'); btn.textContent = '📖 Show me how'; } return; }
    const w = WK.build(q, seedNow(), q.lv);
    if (!w) { box.innerHTML = `<div class="fb hint">💡 ${Z.t.learn.join(' ')}</div>`; return; }
    w.shown = w.mode === 'all' ? w.steps.length : w.mode === 'last' ? w.steps.length - 1 : 1;
    Z.wk = w;
    const p = me(), u = (p.wk = p.wk || { n: 0, t: {} }); u.n++; u.t[q.topic] = (u.t[q.topic] || 0) + 1; u.last = Date.now(); save();
    if (btn) { btn.setAttribute('aria-expanded', 'true'); btn.textContent = '📖 Hide the example'; }
    drawWorked(false);
    if (readOn(Z.t)) sayWorked();
    const c = box.querySelector('.wk'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }
  function drawWorked(grew) {
    const w = Z && Z.wk, box = document.getElementById('wkbox'); if (!w || !box) return;
    const more = w.shown < w.steps.length, n = w.steps.length;
    const ch = w.choices ? `<div class="wk-ch">${w.choices.map(c => `<span class="${!more && c === w.a ? 'on' : ''}">${esc(c)}</span>`).join('')}</div>` : '';
    box.innerHTML = `<section class="card wk" aria-labelledby="wkh"><div class="row"><h3 id="wkh" style="margin:0">📖 Here’s how</h3><span class="lvb l${w.level}">${w.rep.ic} With ${w.rep.name}</span><div class="spacer"></div><button class="speak" data-act="wksay" aria-label="Read the example aloud">🔊</button></div>
      <p class="muted" style="margin:4px 0 8px">A new question of the same kind, with different numbers.</p>
      <div class="wk-q">${w.q}</div>${ch}${w.pic ? `<div class="wk-pic">${w.pic}</div>` : ''}
      <ol class="wk-steps" aria-live="polite">${w.steps.slice(0, w.shown).map((s, i) => `<li${grew && i === w.shown - 1 ? ' class="new"' : ''}>${s}</li>`).join('')}${more && w.mode === 'last' ? '<li class="wk-mine">🙋 Your turn: what is the last step?</li>' : ''}</ol>
      ${more ? `<button class="btn ${w.mode === 'last' ? 'warn' : 'alt'} sm" data-act="wkmore" id="wkMore">${w.mode === 'last' ? '✔ Check my thinking' : `Next step ▸ <span class="muted">(${w.shown} of ${n})</span>`}</button>` : ''}</section>`;
  }
  function sayWorked() {
    const w = Z && Z.wk; if (!w) return;
    speak([w.say || w.q].concat(w.steps.slice(0, w.shown)));
  }
  function nextQ() {
    if (Z.i < Z.n - 1) { Z.i++; if (!Z.review && Z.qs.length <= Z.i) Z.qs.push(Z.place ? placeQ() : drawQ()); renderQ(); }
    else if (Z.place) finishPlace();
    else if (Z.review) finishReview();
    else if (Z.story) finishStory();
    else if (Z.facts) finishFacts();
    else finishQuiz();
  }
  function finishReview() {
    const hit = logRound('r', Z.qs, Z.res, (Date.now() - Z.t0) / 1000); save();
    const ok = Z.res.filter(Boolean).length, left = revDue().length, later = revAll().length - left;
    const msg = ok === Z.n ? 'You remembered them all! 🧠' : ok >= Z.n / 2 ? 'Great remembering! 🧠' : 'Good practice! These will come back to help you remember.', gr = growRound(Z.fix);
    app.innerHTML = `<div class="card result stack"><div style="font-size:3rem">🔁</div><h1>${msg}</h1>
      <div class="stats"><div class="stat"><b>${ok}/${Z.n}</b>right on first try</div><div class="stat"><b>${Z.retired}</b>learned for good 🌟</div>${later ? `<div class="stat"><b>${later}</b>coming back another day</div>` : ''}</div>
      <p class="muted" style="margin:0">Review rounds help you remember. They don’t change your stars.</p>${misList(Z.mis)}${goalHtml(hit)}${growHtml(gr)}
      <div class="row" style="justify-content:center">${left ? `<a class="btn go" href="#/r" data-rerev="1">🔁 Review ${Math.min(left, REVIEW_N)} more</a>` : ''}<a class="btn" href="#/">🏠 Home</a></div></div>`;
    if (ok) burst();
    window.scrollTo(0, 0);
  }
  function finishQuiz() {
    const s = Z.score, stars = s >= 9 ? 3 : s >= 7 ? 2 : s >= 5 ? 1 : 0, p = me(), id = Z.t.id;
    const old = p.prog[id] || { best: 0, att: 0 };
    const lvs = Object.assign({}, old.lvs || (old.best ? { 2: old.best } : {}));
    lvs[Z.l] = Math.max(lvs[Z.l] || 0, stars);
    const endL = Z.qs[Z.n - 1].lv, path = Z.qs.map(q => q.lv).filter((l, i, a) => i === 0 || l !== a[i - 1]);
    p.prog[id] = { best: Math.max(old.best, stars), att: old.att + 1, last: s, lastL: Z.l, endL, lvs, date: Date.now() };
    /* MPA-33: day of the first round on the topic (for "time to 3★"), accuracy by how often the topic was played, completion */
    const d0 = old.d0 != null ? old.d0 : !old.att ? today() : null; if (d0 != null) p.prog[id].d0 = d0;
    anEv('outcome', { l: Z.l, n: old.att + 1, ok: Z.res.filter(r => r === true).length, q: Z.n });
    if (old.best < 3 && stars === 3) anEv('done', { t: id, r: old.att + 1, days: d0 != null ? today() - d0 : -1 });
    remember(id, Z.qs);
    const hit = logRound('p', Z.qs, Z.res, (Date.now() - Z.t0) / 1000);
    save();
    const gr = growRound(Z.fix);
    const list = topicsOf(Z.t.g), nx = list[list.findIndex(t => t.id === id) + 1];
    /* suggest starting next time where the round ended, otherwise the usual star-based nudge */
    const up = endL > Z.l ? endL : stars === 3 && Z.l < 3 ? Z.l + 1 : 0, down = endL < Z.l ? endL : stars <= 1 && Z.l > 1 ? Z.l - 1 : 0;
    const half = Z.qs.some((q, i) => Z.res[i] && q.lv < Z.l), missed = roundMisses();
    const msg = stars === 3 ? 'Amazing work! 🌟' : stars === 2 ? 'Great job! Keep going!' : stars === 1 ? 'Nice try! Practice makes it easier.' : 'Good effort! Read the lesson and try again.';
    app.innerHTML = `<div class="card result stack"><div style="font-size:3rem">${stars ? '🏆' : '💪'}</div><h1>${msg}</h1><div>${starsHtml(stars)}</div>
      <div class="stats"><div class="stat"><b>${fmtScore(s)}/10</b>points (right on first try)</div><div class="stat"><b>${lvTag(endL)}</b>level you ended on</div><div class="stat"><b>${lvs[Z.l]}★</b>best on ${LV[Z.l].name}</div></div>
      <p class="muted" style="margin:0">Your path: ${path.map(lvTag).join(' → ')}${half ? `<br>Questions easier than ${LV[Z.l].name} count half a point.` : ''}</p>
      ${Z.l === 3 && stars === 3 ? '<p><b>💎 Hard master!</b></p>' : ''}${misList(Z.mis)}${goalHtml(hit)}${growHtml(gr)}
      ${missed.length ? `<p style="margin:0"><a class="btn alt sm" href="${missLink(missed, Z.l)}">🖨️ Worksheet from this round’s mistakes</a></p>` : ''}
      <div class="row" style="justify-content:center">${up ? `<a class="btn warn" href="#/q/${id}?l=${up}">Try ${LV[up].name} ${LV[up].ic}</a>` : ''}${down ? `<a class="btn warn" href="#/q/${id}?l=${down}">Try ${LV[down].name} ${LV[down].ic} first</a>` : ''}<a class="btn go" href="#/q/${id}?l=${Z.l}" data-redo="1">↻ Practice again</a>${revDue().length ? '<a class="btn alt" href="#/r">🔁 Review</a>' : ''}${nx ? `<a class="btn" href="#/t/${nx.id}">Next topic →</a>` : ''}<a class="btn alt" href="#/w?t=${id}">🖨️ Worksheet</a><a class="btn alt" href="#/g/${Z.t.g}">All topics</a></div></div>`;
    if (stars) burst();
    window.scrollTo(0, 0);
  }

  /* ---------- play modes (MPA-15): story adventure and "beat your own best" (play.js) ---------- */
  const lastStory = () => (me().modes && me().modes.story) || null;
  function startStory(id, l) {
    const t = topic(id); if (!t || !PLAY || gradeOf(t.g).contest) return go('/play');
    l = LV[l] ? l : myLv();
    const sd = seedNow(), st = PLAY.story(sd, lastStory()), qs = makeSet([id], PLAY.STORY_N, sd, l, recentSet(id));
    PLAY.count(me(), 's', 'start', Date.now()); me().modes.story = st.id; save();
    Z = { story: st, t, l, n: qs.length, qs, res: [], i: 0, score: 0, tries: 0, max: LV[l].tries, input: '', locked: false, fix: 0, mis: [], t0: Date.now() };
    anStart('s');
    renderQ();
  }
  function startFacts(fid, l) {
    const fs = PLAY && PLAY.FACTS[fid]; if (!fs) return go('/play');
    l = LV[l] ? l : myLv();
    const qs = PLAY.factRound(fid, l, seedNow()); if (!qs.length) return go('/play');
    PLAY.count(me(), 'f', 'start', Date.now()); save();
    Z = { facts: fs, fid, t: topic(qs[0].topic), l, n: qs.length, qs, res: [], i: 0, score: 0, tries: 0, max: LV[l].tries, input: '', locked: false, fix: 0, mis: [], t0: Date.now(), best: PLAY.best(me(), fid, l) };
    anStart('f');
    renderQ();
  }
  /* the hero walks along a trail of the five scenes; scenes already passed are ticked */
  function storyHead() {
    const st = Z.story, ch = st.ch[Z.i];
    const trail = st.ch.map((c, i) => `<span class="${i < Z.i ? 'done' : i === Z.i ? 'here' : ''}">${i === Z.i ? st.hero : i < Z.i ? '✔' : c.em}</span>`).join('<i></i>') + `<i></i><span>${st.end.em}</span>`;
    return `<div class="card scene"><div class="row" style="gap:8px"><b>📖 ${esc(st.title)}</b><span class="muted">Part ${Z.i + 1} of ${Z.n}</span></div>
      <div class="trail" aria-hidden="true">${trail}</div>${Z.i ? '' : `<p class="sintro">${esc(st.intro)}</p>`}<p class="ssay"><span class="sem" aria-hidden="true">${ch.em}</span> ${esc(ch.say)}</p></div>`;
  }
  const storyFb = ok => Z.story ? `<div class="fb story">${Z.story.hero} ${esc(ok ? Z.story.ch[Z.i].win : Z.story.ch[Z.i].miss)}</div>` : '';
  function factHead() {
    const b = Z.best;
    return `<div class="fhead card"><b>${Z.facts.ic} ${esc(Z.facts.name)}</b><span>Right first try: <b>${Z.score}</b></span>${b ? `<span>Your best: <b>${b.ok}</b> of ${b.n}</span>` : '<span class="muted">First try at this one!</span>'}<span class="muted">No clock. Take your time.</span></div>`;
  }
  function finishStory() {
    const hit = logRound('s', Z.qs, Z.res, (Date.now() - Z.t0) / 1000); PLAY.count(me(), 's', 'done', Date.now()); save();
    const ok = Z.res.filter(Boolean).length, st = Z.story, gr = growRound(Z.fix);
    app.innerHTML = `<div class="card result stack"><div style="font-size:3rem">${st.end.em}</div><h1>The end!</h1><p class="story-end"><b>${esc(st.title)}:</b> ${esc(st.end.say)}</p>
      <div class="stats"><div class="stat"><b>${ok}/${Z.n}</b>right on the first try</div>${Z.fix ? `<div class="stat"><b>${Z.fix}</b>mistake${Z.fix > 1 ? 's' : ''} fixed 💪</div>` : ''}<div class="stat"><b>${lvTag(Z.l)}</b>level</div></div>
      <p class="muted" style="margin:0">Story rounds don’t change your stars. Any missed questions come back in Review.</p>${misList(Z.mis)}${goalHtml(hit)}${growHtml(gr)}
      <div class="row" style="justify-content:center"><a class="btn go" href="#/s/${Z.t.id}?l=${Z.l}" data-replay="1">📖 Another story</a><a class="btn alt" href="#/t/${Z.t.id}">${Z.t.icon} ${esc(Z.t.name)}</a><a class="btn alt" href="#/play">🎮 Play</a><a class="btn" href="#/">🏠 Home</a></div></div>`;
    if (readOn(Z.t)) speak([st.end.say]);
    burst(); window.scrollTo(0, 0);
  }
  function finishFacts() {
    const sec = (Date.now() - Z.t0) / 1000, ok = Z.score, hit = logRound('f', Z.qs, Z.res, sec);
    const r = PLAY.record(me(), Z.fid, Z.l, ok, sec, Date.now()); PLAY.count(me(), 'f', 'done', Date.now()); save();
    const gr = growRound(Z.fix), msg = PLAY.factMsg(r, ok);
    app.innerHTML = `<div class="card result stack"><div style="font-size:3rem">${r.isNew ? '🏅' : '⚡'}</div><h1>${ok} right on the first try!</h1><p class="fmsg">${esc(msg)}</p>
      <div class="stats"><div class="stat"><b>${ok}/${Z.n}</b>this round</div><div class="stat"><b>${r.best.ok}/${r.best.n}</b>your best on ${LV[Z.l].name}</div>${Z.fix ? `<div class="stat"><b>${Z.fix}</b>fixed 💪</div>` : ''}</div>
      ${misList(Z.mis)}${goalHtml(hit)}${growHtml(gr)}
      <div class="row" style="justify-content:center"><a class="btn go" href="#/f/${Z.fid}?l=${Z.l}" data-replay="1">⚡ Try again</a>${Z.l < 3 && ok >= 9 ? `<a class="btn warn" href="#/f/${Z.fid}?l=${Z.l + 1}">Try ${LV[Z.l + 1].name} ${LV[Z.l + 1].ic}</a>` : ''}<a class="btn alt" href="#/play">🎮 Play</a><a class="btn" href="#/">🏠 Home</a></div></div>`;
    if (readOn(Z.t)) speak([msg]);
    if (ok) burst(); window.scrollTo(0, 0);
  }
  /* topics for "start a story": the 3 most recently practised, then the placement topics, then the first topics of K–2 */
  function storyTopics() {
    const p = me(), ids = Object.entries(p.prog || {}).filter(([id]) => topic(id) && !gradeOf(topic(id).g).contest).sort((a, b) => (b[1].date || 0) - (a[1].date || 0)).map(x => x[0]);
    ((p.place && p.place.topics) || []).concat(['k1', 'g1_1', 'g2_1']).forEach(id => { if (topic(id) && !ids.includes(id)) ids.push(id); });
    return ids.slice(0, 3).map(topic);
  }
  function viewPlay() {
    if (!PLAY) return go('/');
    const l = myLv();
    app.innerHTML = `<a class="crumb" href="#/">← Home</a><div class="stack"><h1 style="margin:0">🎮 Play</h1>
      <p class="muted" style="margin:0">Two more ways to practise, with the same questions and levels. No timers, no leaderboards.</p>
      <div class="card stack"><h3 style="margin:0">Level</h3><div class="lvpick" role="group" aria-label="Difficulty level">${[1, 2, 3].map(n => `<button data-act="plvl" data-l="${n}" class="l${n}${n === l ? ' on' : ''}" aria-pressed="${n === l}"><span>${LV[n].ic} ${LV[n].name}</span></button>`).join('')}</div></div>
      <div class="card stack"><h2 style="margin:0">📖 Story adventure</h2><p style="margin:0">Answer ${PLAY.STORY_N} questions to move a short story along. A miss never stops the story.</p>
        <div class="row">${storyTopics().map(t => `<a class="btn go" href="#/s/${t.id}?l=${l}">${t.icon} ${esc(t.name)}</a>`).join('')}</div>
        <p class="muted" style="margin:0">Or open any topic and press <b>📖 Story adventure</b>.</p></div>
      <div class="card stack"><h2 style="margin:0">⚡ Beat your own best</h2><p style="margin:0">${PLAY.FACT_N} quick facts. There is no clock: just try to get more right on the first try than last time.</p>
        <div class="fsets">${Object.entries(PLAY.FACTS).map(([id, f]) => { const b = PLAY.best(me(), id, l); return `<a class="fset" href="#/f/${id}?l=${l}"><span class="ic" aria-hidden="true">${f.ic}</span><b>${esc(f.name)}</b><small>${f.grade}</small><small class="fbest">${b ? `Best: ${b.ok}/${b.n}` : 'No score yet'}</small></a>`; }).join('')}</div></div></div>`;
  }
  /* Grown-ups: how often each mode is started and finished (the MPA-15 experiment), plus "Show me how" use (MPA-12) */
  function modesHtml() {
    if (!PLAY || !me()) return '';
    const rows = PLAY.stats(me()), wk = me().wk || { n: 0, t: {} }, top = Object.entries(wk.t || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => topic(id) ? `${topic(id).icon} ${esc(topic(id).name)} (${n})` : '').filter(Boolean);
    return `<div class="card stack"><h3 style="margin:0">🎮 Play modes (trial)</h3><p class="muted" style="margin:0">New ways to practise that we are trying out. These counts stay on this device.</p>
      <table class="prog"><tr><th>Mode</th><th>Started</th><th>Finished</th><th>Finished %</th><th>Last played</th></tr>${rows.map(r => `<tr><td>${r.name}</td><td>${r.start}</td><td>${r.done}</td><td>${r.rate == null ? '–' : r.rate + '%'}</td><td>${r.last ? new Date(r.last).toLocaleDateString() : '–'}</td></tr>`).join('')}</table>
      <p class="muted" style="margin:0">📖 “Show me how” worked examples opened: ${wk.n || 0}${top.length ? ` · most in ${top.join(', ')}` : ''}.</p></div>`;
  }

  /* ---------- mock contests ---------- */
  let M = null;
  const mmss = sec => { const s = Math.abs(Math.round(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const mockBest = g => {
    const m = (me() && me().mock) || {}, rows = ['full', 'mini'].filter(k => m[g.id + ':' + k]).map(k => { const r = m[g.id + ':' + k]; return `<div class="stat"><b>${r.score}/${r.max}</b>best ${k === 'full' ? 'full' : 'mini'} mock · ${new Date(r.date).toLocaleDateString()}</div>`; });
    return rows.length ? `<div class="stats">${rows.join('')}</div>` : '';
  };
  const ptsOf = i => { const p = M.g.mock.pts; return p.length === 1 ? p[0] : p[Math.min(p.length - 1, Math.floor(i * p.length / M.qs.length))]; };
  function startMock(gid, kind) {
    const g = gradeOf(gid); if (!g || !g.contest) return go('/');
    const cfg = g.mock[kind] || g.mock.full, ids = topicsOf(gid).map(t => t.id);
    M = { g, kind: g.mock[kind] ? kind : 'full', cfg, qs: makeSet(ids, cfg.n, seedNow(), 4), i: 0, t0: Date.now(), limit: cfg.min * 60, confirm: false, timer: null };
    M.ans = M.qs.map(() => ''); M.tq = M.qs.map(() => 0); M.on = null;
    anStart('m');
    M.timer = setInterval(() => {
      const el = document.getElementById('mtimer'); if (!el) return;
      const left = M.limit - (Date.now() - M.t0) / 1000;
      el.textContent = left >= 0 ? '⏱ ' + mmss(left) : '⏰ over by ' + mmss(left); el.classList.toggle('late', left < 0);
    }, 1000);
    drawMock();
  }
  /* MPA-26: seconds each question was on screen, for the "where the time went" insight */
  function mockClock(stop) {
    const now = Date.now();
    if (M.on) M.tq[M.on.i] += (now - M.on.t) / 1000;
    M.on = stop ? null : { i: M.i, t: now };
  }
  function drawMock() {
    mockClock();
    const q = M.qs[M.i], g = M.g, n = M.qs.length, left = M.limit - (Date.now() - M.t0) / 1000, cur = M.ans[M.i];
    const ans = q.c ? `<div class="choices${chCls(q)}">${q.c.map(c => `<button class="choice${cur === c ? ' sel' : ''}" data-act="mch" data-v="${esc(c)}">${chBody(q, c)}</button>`).join('')}</div>`
      : `<label class="muted" for="mAns">Type your answer (a whole number)</label><input class="txt mans" id="mAns" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${esc(cur)}" placeholder="Answer">`;
    const unanswered = M.ans.filter(a => a === '').length;
    app.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:8px"><a class="crumb" href="#/g/${g.id}" style="margin:0">✕ Leave mock</a><b id="mtimer" class="mtimer${left < 0 ? ' late' : ''}">${left >= 0 ? '⏱ ' + mmss(left) : '⏰ over by ' + mmss(left)}</b></div>
      <div class="pills" role="group" aria-label="Questions">${M.qs.map((_, k) => `<button class="pill${k === M.i ? ' cur' : ''}${M.ans[k] !== '' ? ' done' : ''}" data-act="mgo" data-i="${k}" aria-label="Question ${k + 1}${M.ans[k] !== '' ? ', answered' : ''}">${k + 1}</button>`).join('')}</div>
      <div class="card qcard" style="--gc:${g.color}"><div class="row" style="justify-content:space-between"><b>Question ${M.i + 1} of ${n}</b><span class="lvb l${q.lv}">${ptsOf(M.i)} point${ptsOf(M.i) > 1 ? 's' : ''}</span></div>
        <div class="qprompt">${q.t}</div><div class="qvis">${q.v}</div>${ans}</div>
      <div class="row" style="justify-content:space-between;margin-top:14px"><button class="btn alt" data-act="mprev" ${M.i === 0 ? 'disabled' : ''}>← Back</button>
        ${M.i < n - 1 ? '<button class="btn" data-act="mnext">Next →</button>' : '<button class="btn go" data-act="mfinish">Finish ✔</button>'}</div>
      ${M.confirm ? `<div class="card" style="margin-top:14px"><b>${unanswered ? unanswered + ' question' + (unanswered > 1 ? 's' : '') + ' not answered yet.' : 'All questions answered.'}</b> Hand in your mock contest?<div class="row" style="margin-top:10px"><button class="btn go" data-act="msubmit">Hand it in</button><button class="btn alt" data-act="mkeep">Keep working</button></div></div>` : (M.i < n - 1 ? '<p style="text-align:center;margin-top:12px"><button class="btn alt sm" data-act="mfinish">Finish early</button></p>' : '')}`;
    window.scrollTo(0, 0);
  }
  function gradeMock() {
    clearInterval(M.timer); M.timer = null; mockClock(true);
    const g = M.g, secs = Math.round((Date.now() - M.t0) / 1000);
    const res = M.qs.map((q, i) => { const a = M.ans[i]; return { q, a, pts: ptsOf(i), ok: a !== '' && (q.c ? String(a) === q.a : Number(a) === Number(q.a)) }; });
    const score = res.reduce((s, r) => s + (r.ok ? r.pts : 0), 0), max = res.reduce((s, r) => s + r.pts, 0), correct = res.filter(r => r.ok).length;
    const p = me(); p.mock = p.mock || {}; const key = g.id + ':' + M.kind, prev = p.mock[key];
    if (!prev || score / max >= prev.score / prev.max) p.mock[key] = { score, max, correct, n: res.length, secs, date: Date.now() };
    res.forEach(r => { r.hit = r.ok ? null : misOf(r.q, r.a); if (r.hit) logMis(r.q, r.hit); });
    /* MPA-10: wrong answers (not blanks) go to the review list */
    const missed = res.filter(r => !r.ok && r.a !== ''); missed.forEach(r => logMiss(r.q));
    const rvN = new Set(missed.filter(r => r.q.gen >= 0 && topic(r.q.topic)).map(r => revKey(r.q))).size;
    const hit = logRound('m', res.map(r => r.q), res.map(r => r.ok), secs);
    const me1 = MSTAT ? MSTAT.entry(g.id, M.kind, res, secs, M.limit, M.tq) : null;
    if (me1) p.mocks = MSTAT.push(p.mocks || [], me1);
    save();
    const gr = growRound(0);
    const pct = score / max, msg = pct >= .85 ? 'Contest star! 🌟' : pct >= .6 ? 'Strong work! 💪' : pct >= .35 ? 'Good start. Review and try again.' : 'Tough contest! Every puzzle you review makes the next one easier.';
    app.innerHTML = `<div class="card result stack"><div style="font-size:3rem">${pct >= .6 ? '🏅' : '🧩'}</div><h1>${msg}</h1>
      <div class="stats"><div class="stat"><b>${score}/${max}</b>${max === correct ? 'points' : 'points'}</div><div class="stat"><b>${correct}/${res.length}</b>correct</div><div class="stat"><b>${mmss(secs)}</b>of ${M.cfg.min}:00 used</div></div>
      ${rvN ? `<p class="muted mrev" style="margin:0">🔁 ${rvN === 1 ? 'A puzzle like the one you missed comes' : `Puzzles like the ${rvN} kinds you missed come`} back in Review tomorrow.</p>` : ''}${goalHtml(hit)}${growHtml(gr)}<div class="row" style="justify-content:center"><a class="btn go" href="#/m/${g.id}?k=${M.kind}" data-remock="1">↻ New mock</a><a class="btn alt" href="#/g/${g.id}">Back to topics</a><a class="btn alt" href="#/w?g=${g.id}&l=4">🖨️ Print a mock</a></div></div>
      ${me1 ? mockInsight(me1, g) : ''}
      <h2 style="margin-top:20px">Review</h2>
      <div class="review">${res.map((r, i) => `<details class="rv ${r.ok ? 'ok' : 'no'}"${r.ok ? '' : ' open'}><summary>${r.ok ? '✅' : r.a === '' ? '⬜' : '❌'} <b>${i + 1}.</b> ${r.ok ? 'Correct' : r.a === '' ? 'Not answered' : 'Your answer: ' + esc(r.a)} <span class="muted">· ${r.pts} pt${r.pts > 1 ? 's' : ''}</span>${r.ok ? '' : ` · Answer: <b>${esc(r.q.a)}</b>`}</summary><div class="qprompt" style="font-size:1.05rem">${r.q.t}</div><div class="qvis">${r.q.v}</div>${r.hit ? `<div class="fb no">🤔 ${r.hit.msg}</div>` : ''}<div class="fb ${r.ok ? 'ok' : 'hint'}">${r.q.e}</div></details>`).join('')}</div>`;
    window.scrollTo(0, 0);
  }

  /* ---------- contest skills map and mock trends (MPA-26) ----------
     Each finished mock adds an entry to profile.mocks (MP.MSTAT): per question the skill (contest topic), point tier,
     right or not and seconds on screen. The result screen shows this mock; the contest page shows the last 5 and a trend. */
  const pctTxt = x => Math.round(100 * x) + '%';
  const accBar = (ok, n, col) => `<span class="sbar" aria-hidden="true"><i style="width:${n ? Math.round(100 * ok / n) : 0}%;background:${col}"></i></span>`;
  function skillTable(rows, col, withTime) {
    return `<table class="prog skills"><tr><th>Skill</th><th>Right</th>${rows.some(r => r.pts !== r.n) ? '<th>Points missed</th>' : ''}${withTime ? '<th>Time per question</th>' : ''}</tr>${rows.map(r => {
      const t = topic(r.id);
      return `<tr><td>${t ? `<a href="#/t/${t.id}">${t.icon} ${esc(t.name)}</a>` : esc(r.id)}</td><td class="nowrap">${accBar(r.ok, r.n, col)} ${r.ok}/${r.n}</td>${rows.some(x => x.pts !== x.n) ? `<td>${r.lost}</td>` : ''}${withTime ? `<td>${r.sec ? mmss(r.avg) : '–'}</td>` : ''}</tr>`;
    }).join('')}</table>`;
  }
  const tierHtml = tr => tr.length ? `<div class="stats tiers">${tr.map(t => `<div class="stat"><b>${t.ok}/${t.n}</b>${t.p}-point questions (${pctTxt(t.ok / t.n)})</div>`).join('')}</div>` : '';
  function nextHtml(sg) {
    if (!sg.length) return '';
    return `<div class="nextstep"><b>👉 Practise next</b><ol class="sugg">${sg.map(x => { const t = topic(x.id); return `<li><a class="btn alt sm" href="#/t/${t.id}">${t.icon} ${esc(t.name)}</a> <span class="muted">${esc(x.why)}</span></li>`; }).join('')}</ol></div>`;
  }
  /* score % per mock as a small line chart; full mocks are filled dots, mini mocks hollow */
  function trendSvg(pts, col) {
    if (pts.length < 2) return '';
    const W = 340, H = 150, l = 34, r = 12, t = 12, b = 26, n = pts.length;
    const x = i => l + (n === 1 ? 0 : i * (W - l - r) / (n - 1)), y = v => t + (100 - v) * (H - t - b) / 100;
    const grid = [0, 50, 100].map(v => `<line x1="${l}" y1="${y(v)}" x2="${W - r}" y2="${y(v)}" stroke="#e3e7fb" stroke-width="1"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#5d6590">${v}%</text>`).join('');
    const line = `<polyline fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" points="${pts.map((p, i) => `${x(i).toFixed(1)},${y(p.pct).toFixed(1)}`).join(' ')}"/>`;
    const dots = pts.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.pct).toFixed(1)}" r="5" fill="${p.k === 'mini' ? '#fff' : col}" stroke="${col}" stroke-width="2.5"><title>${new Date(p.d).toLocaleDateString()} · ${p.k === 'mini' ? 'mini' : 'full'} mock · ${p.score}/${p.max} (${p.pct}%)</title></circle>`).join('');
    const lbl = [0, n - 1].map(i => `<text x="${x(i)}" y="${H - 8}" text-anchor="${i ? 'end' : 'start'}" font-size="11" fill="#5d6590">${new Date(pts[i].d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</text>`).join('');
    const said = `Mock scores from first to latest: ${pts.map(p => p.pct + '%').join(', ')}.`;
    return `<figure class="trend"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(said)}">${grid}${line}${dots}${lbl}</svg>
      <figcaption class="muted">Score in each mock (● full, ○ mini). ${pts.length >= 3 ? trendWords(pts) : ''}</figcaption></figure>`;
  }
  /* compares the average of the last 3 mocks with the 3 before them (or the first ones) */
  function trendWords(pts) {
    const avg = a => a.reduce((s, p) => s + p.pct, 0) / a.length, last = pts.slice(-3), before = pts.slice(-6, -3).length ? pts.slice(-6, -3) : pts.slice(0, 1);
    const d = Math.round(avg(last) - avg(before));
    return d >= 5 ? `Up ${d} points lately. 📈` : d <= -5 ? 'A little lower lately. Mixed-up days happen; the skills below show what to practise.' : 'Holding steady.';
  }
  function timeHtml(e) {
    const ti = MSTAT.timeInsight(e); if (!ti) return '';
    const qn = r => { const t = topic(r.t); return `question ${r.i + 1}${t ? ` (${t.icon} ${esc(t.name)})` : ''}`; };
    const items = [];
    if (ti.slow.length) items.push(`Longest: ${ti.slow.map(r => `${qn(r)}, ${mmss(r.s)}${r.ok ? ' ✅' : r.a ? ' ❌' : ' ⬜'}`).join('; ')}.${ti.share >= 30 ? ` Together that was ${ti.share}% of your time.` : ''}`);
    if (ti.rushed.length) items.push(`Quick answers that missed: ${ti.rushed.map(qn).join(', ')}. Reading those once more might have caught it.`);
    if (ti.slowSkill && ti.slowSkill.n > 1) items.push(`Slowest skill: ${topic(ti.slowSkill.id) ? `${topic(ti.slowSkill.id).icon} ${esc(topic(ti.slowSkill.id).name)}` : ''}, about ${mmss(ti.slowSkill.avg)} per question.`);
    const budget = e.lim && e.q.length ? Math.round(e.lim / e.q.length) : 0;
    return `<div class="card stack"><h3 style="margin:0">⏱️ Where the time went</h3><p style="margin:0">About <b>${mmss(ti.avg)}</b> per question${budget ? ` (the time limit allows about ${mmss(budget)})` : ''}.</p>
      ${items.length ? `<ul style="margin:0">${items.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
      <p class="muted" style="margin:0;font-size:.9rem">Taking time to think is good, and accuracy matters more than speed. This is only for planning: if a puzzle takes more than about ${mmss(Math.max(120, 2 * (budget || ti.avg)))}, mark it, move on and come back at the end.</p></div>`;
  }
  function mockInsight(e, g) {
    const rows = MSTAT.skills([e]), tr = MSTAT.tiers([e]), hist = MSTAT.recent(me().mocks, g.id), ids = topicsOf(g.id).map(t => t.id);
    const sg = MSTAT.suggest(MSTAT.skills(hist), ids, topic);
    return `<div class="card stack"><h2 style="margin:0">🧭 Skills map</h2><p class="muted" style="margin:0">How each kind of problem went in this mock${tr.length ? ', and by point value' : ''}.</p>
      ${tierHtml(tr)}${skillTable(rows, g.color, false)}${nextHtml(sg)}
      ${hist.length > 1 ? `<p class="muted" style="margin:0;font-size:.9rem">“Practise next” uses your last ${hist.length} mocks. The contest page shows your trend.</p>` : ''}</div>
      ${timeHtml(e)}${trendSvg(MSTAT.trend(me().mocks, g.id).slice(-12), g.color) ? `<div class="card">${trendSvg(MSTAT.trend(me().mocks, g.id).slice(-12), g.color)}</div>` : ''}`;
  }
  /* on the contest page: trend of all mocks of this grade, skills over the last 5 mocks, and what to practise next */
  function mockTrends(g) {
    if (!MSTAT || !me()) return '';
    const hist = MSTAT.recent(me().mocks, g.id); if (!hist.length) return '';
    const rows = MSTAT.skills(hist), ids = topicsOf(g.id).map(t => t.id), tr = MSTAT.tiers(hist), pts = MSTAT.trend(me().mocks, g.id).slice(-12);
    return `<details class="mtrends"${hist.length > 1 ? ' open' : ''}><summary>📈 My mock trends and skills map (${MSTAT.trend(me().mocks, g.id).length} mock${MSTAT.trend(me().mocks, g.id).length === 1 ? '' : 's'})</summary><div class="stack">
      ${trendSvg(pts, g.color) || '<p class="muted" style="margin:0">Take one more mock to see your trend.</p>'}
      ${tierHtml(tr)}${skillTable(rows, g.color, true)}${nextHtml(MSTAT.suggest(rows, ids, topic))}
      <p class="muted" style="margin:0;font-size:.85rem">Skills and points from your last ${hist.length} mock${hist.length === 1 ? '' : 's'} (full and mini). Time per question is how long each question was on screen.</p></div></details>`;
  }

  /* ---------- worksheets ---------- */
  let W = { g: 'K', ids: [], mix: null, n: 12, l: 2, seed: seedNow(), key: true, head: true, home: true, err: '' };
  const WS_N = [8, 10, 12, 16, 20, 24, 30];
  const ramp = (i, n) => i < n / 3 ? 1 : i < 2 * n / 3 ? 2 : 3;
  const itemKey = m => m.topic + '.' + m.gen;
  /* ---------- targeted worksheets + worksheet codes (MPA-17) ----------
     A worksheet is fully decided by its level, question count, seed and what it draws from, so that tuple is its short code:
       L-N-SEED-item-item…   (N and SEED in base 36)
     An item is a topic id (normal worksheet) or topicId.gen (one question type of a topic, used by mistake worksheets).
     Example: 4-c-k3x9q-g2_8.1-g2_9.0 → Easy→Hard ramp, 12 questions, two question types. Same code, same sheet and key. */
  function wsCode() {
    return [W.l, W.n.toString(36), (W.seed >>> 0).toString(36)].concat(W.mix ? W.mix.map(itemKey) : W.ids).join('-');
  }
  /* returns { l, n, seed, ids } or { l, n, seed, mix }, or null when the code is not valid */
  function parseCode(c) {
    const p = String(c || '').trim().replace(/\s+/g, '').split('-');
    if (p.length < 4) return null;
    const l = +p[0], n = parseInt(p[1], 36), seed = parseInt(p[2], 36), its = p.slice(3);
    if (![1, 2, 3, 4].includes(l) || !WS_N.includes(n) || !(seed > 0) || its.length > 24) return null;
    if (its.every(x => !x.includes('.'))) {
      if (!its.every(id => topic(id)) || new Set(its.map(id => topic(id).g)).size > 1) return null;
      return { l, n, seed, ids: its };
    }
    const mix = its.map(x => { const [id, g] = x.split('.'), t = topic(id), gen = +g; return t && /^\d+$/.test(g || '') && gen < t.gens.length ? { topic: id, gen } : null; });
    return mix.every(Boolean) ? { l, n, seed, mix } : null;
  }
  function applyCode(c) {
    const r = parseCode(c);
    if (!r) { W.err = 'That code was not recognised. Check it and try again.'; return false; }
    Object.assign(W, { l: r.l, n: r.n, seed: r.seed, err: '' });
    if (r.mix) { W.mix = r.mix; W.ids = []; W.g = topic(r.mix[0].topic).g; }
    else { W.mix = null; W.ids = r.ids; W.g = topic(r.ids[0]).g; }
    return true;
  }
  /* questions from a list of {topic, gen} question types, round-robin, deterministic for a seed */
  function makeMix(items, n, sd, level) {
    const out = [], seen = new Set();
    for (let i = 0; out.length < n && i < n * 20; i++) {
      const it = items[out.length % items.length], q = makeOne(it.topic, it.gen, ((sd + i * 7919) >>> 0) || 1, level === 4 ? ramp(out.length, n) : level);
      if (!q) continue;
      const k = q.t + '|' + q.v;
      if (!seen.has(k) || i >= n * 12) { seen.add(k); out.push(q); }
    }
    return out;
  }
  /* unique question types, most-missed first */
  const uniqItems = list => { const s = new Set(); return list.filter(m => topic(m.topic) && !s.has(itemKey(m)) && s.add(itemKey(m))); };
  const roundMisses = () => uniqItems(Z.qs.filter((q, i) => q.gen >= 0 && Z.res[i] === false).map(q => ({ topic: q.topic, gen: q.gen })));
  const listMisses = () => uniqItems(revAll().sort((a, b) => (b.misses || 1) - (a.misses || 1) || a.due - b.due).map(r => ({ topic: r.topic, gen: r.gen }))).slice(0, 8);
  /* link to a worksheet built from these question types (level 4 = Easy → Hard ramp) */
  const missLink = (items, l) => '#/w?c=' + encodeURIComponent([l, (12).toString(36), (seedNow() >>> 0).toString(36)].concat(items.map(itemKey)).join('-'));
  const PAPER = { letter: { name: 'US Letter', css: 'letter' }, a4: { name: 'A4', css: 'A4' } };
  const paper = () => (PAPER[store.paper] ? store.paper : 'letter');
  function setPage() {
    let el = document.getElementById('pageSize');
    if (!el) { el = document.createElement('style'); el.id = 'pageSize'; document.head.appendChild(el); }
    el.textContent = `@page{size:${PAPER[paper()].css};margin:.45in}`;
  }
  function sheetQ(q, i) {
    const hasTok = q.t.includes('{_}');
    const t = q.t.replace('{_}', '<span class="blank w"></span>');
    /* MPA-21: hands-on questions print their picture (number line, cards, boxes or place-value chart); only ordering needs an answer line */
    const ans = q.ia ? (q.ia.k === 'order' ? `<div class="ansline">Answer: <span class="blank w"></span></div>` : '') : q.c ? `<div class="opts${q.cv ? ' pics' : ''}">${q.c.map(c => `<span class="opt"><i>○</i> ${chBody(q, c)}</span>`).join('')}</div>` : (hasTok ? '' : `<div class="ansline">Answer: <span class="blank w"></span> ${q.u || ''}</div>`);
    return `<div class="sq"><span class="num">${i + 1}</span><div class="sqb"><div class="sqt">${t}</div>${q.v}${ans}</div></div>`;
  }
  function sheetsHtml() {
    if (!W.mix && !W.ids.length) return '<div class="card"><p>Choose at least one topic to build a worksheet.</p></div>';
    const qs = W.mix ? makeMix(W.mix, W.n, W.seed, W.l) : makeSet(W.ids, W.n, W.seed, W.l), lvName = W.l === 4 ? 'Easy → Hard' : LV[W.l].name;
    const mixTs = W.mix ? uniqItems(W.mix.map(m => ({ topic: m.topic, gen: 0 }))).map(m => topic(m.topic)) : [];
    const gNames = W.mix ? GRADES.filter(x => mixTs.some(t => t.g === x.id)) : [gradeOf(W.g)], g = gNames[0];
    const gLabel = gNames.map(x => x.contest ? x.name : x.name + ' Math').join(' · ');
    const title = W.mix ? 'Practice from Mistakes' : W.ids.length === 1 ? topic(W.ids[0]).name : 'Mixed Math Practice';
    const tsShown = W.mix ? mixTs : W.ids.length > 1 ? W.ids.map(topic) : [];
    const sub = tsShown.length ? `<div class="footer-note" style="font-size:12px;margin-top:4px">Topics: ${tsShown.map(t => esc(t.name)).join(' · ')}</div>` : '';
    const code = wsCode(), a4 = paper() === 'a4' ? ' a4' : '';
    const meta = W.head ? `<div class="meta"><div>Name: <span class="ln" style="width:200px"></span></div><div>Date: <span class="ln" style="width:110px"></span></div><div>Score: ____ / ${qs.length}</div></div>` : '';
    const sheet = `<section class="sheet${['K', '1', '2'].includes(g.id) ? '' : ' up'}${a4}"><header><h2>${esc(title)}</h2><div>${gLabel} · ${lvName}</div>${sub}${meta}</header><div class="sgrid">${qs.map(sheetQ).join('')}</div><div class="footer-note">MathPath practice sheet · code ${esc(code)}</div></section>`;
    const key = W.key ? `<section class="sheet key${a4}"><header><h2>Answer Key</h2><div>${esc(title)} · ${gNames.map(x => x.name).join(' · ')} · ${lvName} · code ${esc(code)}</div></header><div class="keygrid">${qs.map((q, i) => `<div><b>${i + 1}.</b> ${esc(q.a)}${q.u ? ' ' + q.u : ''}</div>`).join('')}</div></section>` : '';
    /* MPA-41: activity cards for the sheet's topics, each on its own page after the worksheet and key */
    const homeTs = (W.mix ? mixTs : W.ids.map(topic)).filter(t => t && ACTS[t.id]);
    return sheet + key + (W.home ? homeTs.map(homeCard).join('') : '');
  }
  function viewWS(qp) {
    const tid = qp.get('t'), wl = +qp.get('l');
    W.err = '';
    if (qp.get('c')) { applyCode(qp.get('c')); return drawWS(); }
    if ([1, 2, 3, 4].includes(wl)) W.l = wl;
    if (qp.get('home') === '1') W.home = true;
    if (tid && topic(tid)) { W.g = topic(tid).g; W.ids = [tid]; W.mix = null; W.seed = seedNow(); }
    else if (qp.get('g') && gradeOf(qp.get('g'))) { W.g = qp.get('g'); W.ids = []; W.mix = null; }
    drawWS();
  }
  function drawWS() {
    const ts = topicsOf(W.g);
    setPage();
    const pick = W.mix
      ? `<div class="mixbox"><b>🎯 Practice from mistakes</b><p class="muted" style="margin:4px 0">Built from ${W.mix.length} question type${W.mix.length > 1 ? 's' : ''} your learner missed:</p>
        <ul class="mixlist">${W.mix.map(m => { const t = topic(m.topic); return `<li>${t.icon} ${esc(t.name)} <small class="muted">(${gradeOf(t.g).name}, type ${m.gen + 1})</small></li>`; }).join('')}</ul>
        <button class="btn alt sm" data-act="wsplain">Make a topic worksheet instead</button></div>`
      : `<label>Grade<select data-ws="g">${GRADES.map(g => `<option value="${g.id}" ${g.id === W.g ? 'selected' : ''}>${g.name}</option>`).join('')}</select></label>
      <div><b>Topics</b> <button class="btn alt sm" data-act="wsall">All</button> <button class="btn alt sm" data-act="wsnone">None</button>
      <div class="tlist">${ts.map(t => `<label><input type="checkbox" data-ws="t" value="${t.id}" ${W.ids.includes(t.id) ? 'checked' : ''}> ${t.icon} ${esc(t.name)}</label>`).join('')}</div></div>`;
    app.innerHTML = `<a class="crumb noprint" href="#/">← Home</a><div class="wsgrid"><div class="card controls noprint stack">
      <h2>🖨️ Worksheet maker</h2>
      ${W.err ? `<div class="fb no" role="alert">${esc(W.err)}</div>` : ''}
      ${pick}
      <label>Level<select data-ws="l">${[[1, '🟢 Easy'], [2, '🟡 Medium'], [3, '🔴 Hard'], [4, '📈 Easy → Hard']].map(o => `<option value="${o[0]}" ${o[0] === W.l ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label>
      <label>Questions<select data-ws="n">${WS_N.map(n => `<option ${n === W.n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Paper<select data-ws="paper">${Object.keys(PAPER).map(k => `<option value="${k}" ${k === paper() ? 'selected' : ''}>${PAPER[k].name}</option>`).join('')}</select></label>
      <label><input type="checkbox" data-ws="head" ${W.head ? 'checked' : ''}> Name / date / score line</label>
      <label><input type="checkbox" data-ws="key" ${W.key ? 'checked' : ''}> Answer key on a separate page</label>
      <label title="Available for: ${esc(coverage(ACTS, true))}"><input type="checkbox" data-ws="home" ${W.home ? 'checked' : ''}> 🏠 “Try it at home” card when a topic has one</label>
      <button class="btn alt" data-act="wsnew">🔀 New questions</button>
      <button class="btn warn" data-act="print">🖨️ Print worksheet</button>
      <p class="muted" style="font-size:.85rem;margin:0">Tip: choose “Save as PDF” in the print dialog to keep a copy. Print answer key pages only for grown-ups.</p>
      <div class="wscode"><div>Worksheet code: <b id="wsCode">${W.mix || W.ids.length ? esc(wsCode()) : '–'}</b></div>
        <p class="muted" style="font-size:.85rem;margin:2px 0 6px">Enter a code to print exactly the same sheet and answer key again.</p>
        <div class="row"><input class="txt sm" id="codeIn" placeholder="e.g. 2-c-1a2b3c-g1_5" autocomplete="off" spellcheck="false" aria-label="Worksheet code"><button class="btn alt sm" data-act="wscode">Open</button></div></div></div>
      <div class="preview" id="sheets" tabindex="0" role="region" aria-label="Worksheet preview">${sheetsHtml()}</div></div>`;
  }
  const refreshSheets = () => {
    const el = document.getElementById('sheets'); if (el) el.innerHTML = sheetsHtml();
    const c = document.getElementById('wsCode'); if (c) c.textContent = W.mix || W.ids.length ? wsCode() : '–';
  };

  /* ---------- grown-up check (MPA-16) ----------
     The Grown-ups area (dashboard, settings, reset) sits behind a 4-digit PIN chosen by the grown-up. The PIN is stored as a
     salted hash on this device only. It stays unlocked for 15 minutes. Forgot the PIN: answer a two-digit multiplication
     (easy for an adult with a phone calculator, hard for a 5–9-year-old) to clear it and choose a new one. */
  let adultUntil = 0, gateMode = '', gateQ = null;
  const UNLOCK_MS = 15 * 60 * 1000;
  const adultOk = () => Date.now() < adultUntil;
  const pinIn = (id, label) => `<input class="txt pin" id="${id}" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" aria-label="${label}" placeholder="••••">`;
  function viewGate(err) {
    const mode = !store.pin ? 'set' : gateMode === 'forgot' ? 'forgot' : 'enter';
    if (mode === 'forgot' && !gateQ) { const a = 12 + Math.floor(Math.random() * 38), b = 12 + Math.floor(Math.random() * 18); gateQ = { t: `${a} × ${b}`, a: a * b }; }
    const body = mode === 'set'
      ? `<h2 style="margin:0">Choose a grown-up PIN</h2><p class="muted" style="margin:0">The Grown-ups area shows progress and settings. Pick a 4-digit PIN so children go straight to practice. It is saved only on this device.</p>
         <label>New PIN ${pinIn('pin1', 'New PIN')}</label><label>Type it again ${pinIn('pin2', 'Repeat PIN')}</label><button class="btn go" data-act="pinset">Save PIN and open</button>`
      : mode === 'enter'
        ? `<h2 style="margin:0">Grown-ups only</h2><p class="muted" style="margin:0">Enter your 4-digit PIN.</p><label>PIN ${pinIn('pin1', 'PIN')}</label>
           <button class="btn go" data-act="pinok">Open</button><button class="btn alt sm" data-act="pinforgot">Forgot the PIN?</button>`
        : `<h2 style="margin:0">Reset the PIN</h2><p class="muted" style="margin:0">To check you are a grown-up, work this out (a calculator is fine):</p>
           <label><b style="font-size:1.4rem">${gateQ.t} =</b> <input class="txt" id="pinq" inputmode="numeric" pattern="[0-9]*" maxlength="5" autocomplete="off" aria-label="Answer"></label>
           <button class="btn go" data-act="pinreset">Reset PIN</button><button class="btn alt sm" data-act="pinback">Back</button>`;
    app.innerHTML = `<a class="crumb" href="#/">← Home</a><div class="card stack gate">${err ? `<div class="fb no" role="alert">${esc(err)}</div>` : ''}${body}</div>`;
    const f = document.getElementById('pin1') || document.getElementById('pinq'); if (f) f.focus();
  }
  const okPin = v => /^\d{4}$/.test(v);
  function gateAct(a) {
    const v = id => ((document.getElementById(id) || {}).value || '').trim();
    if (a === 'pinset') {
      if (!okPin(v('pin1'))) return viewGate('Use exactly 4 digits.');
      if (v('pin1') !== v('pin2')) return viewGate('The two PINs do not match. Try again.');
      store.pinSalt = Math.random().toString(36).slice(2, 10); store.pin = DASH.pinHash(v('pin1'), store.pinSalt); save();
      adultUntil = Date.now() + UNLOCK_MS; gateMode = ''; return viewGrown();
    }
    if (a === 'pinok') {
      if (DASH.pinHash(v('pin1'), store.pinSalt || '') !== store.pin) return viewGate('That PIN is not right.');
      adultUntil = Date.now() + UNLOCK_MS; gateMode = ''; return viewGrown();
    }
    if (a === 'pinforgot') { gateMode = 'forgot'; gateQ = null; return viewGate(); }
    if (a === 'pinback') { gateMode = ''; return viewGate(); }
    if (a === 'pinreset') {
      if (Number(v('pinq')) !== gateQ.a) { gateQ = null; return viewGate('Not quite. Here is a new one.'); }
      delete store.pin; delete store.pinSalt; save(); gateMode = ''; gateQ = null; return viewGate();
    }
    if (a === 'lock') { adultUntil = 0; return go('/'); }
    if (a === 'pinchange') { delete store.pin; delete store.pinSalt; save(); adultUntil = 0; return viewGate(); }
  }

  /* ---------- parent dashboard (MPA-16) ---------- */
  const DAYS = 7;
  const tName = t => `${gradeOf(t.g).short === 'K' ? 'K' : (gradeOf(t.g).contest ? gradeOf(t.g).name : 'Gr ' + gradeOf(t.g).short)} · ${t.name}`;
  function dashHtml() {
    const p = me(); if (!p || !DASH) return '';
    const log = p.log || [], d = today(), wk = DASH.summarize(log, d, DAYS), prev = DASH.summarize(log, d - DAYS, DAYS), month = DASH.summarize(log, d, 28);
    /* strengths and gaps use the last 4 weeks so one short week still has enough questions */
    const st = DASH.strengths(month, topic), gp = DASH.gaps(month, topic, p.mis, MIS);
    const recent = Object.entries(p.prog || {}).filter(([id]) => topic(id)).sort((a, b) => (b[1].date || 0) - (a[1].date || 0))[0];
    const lastT = recent ? topic(recent[0]) : null, sib = lastT ? topicsOf(lastT.g) : [], nextT = lastT ? sib[sib.indexOf(lastT) + 1] : null;
    /* MPA-11: with no practice yet, the placement check's first recommended topic is the starting point */
    const nx = DASH.nextStep({ sum: wk, gaps: gp, strengths: st, reviewItems: revAll().length, reviewDue: revDue().length, lastTopic: lastT, nextTopic: nextT, firstTopic: (p.place && p.place.topics && topic(p.place.topics[0])) || T[0], T: topic });
    const href = nx.href === 'mistakes' ? missLink(listMisses(), 4) : nx.href;
    const delta = wk.min - prev.min, trend = prev.rounds ? ` <small class="muted">(${delta >= 0 ? '+' : '−'}${Math.abs(delta)} min vs the week before)</small>` : '';
    const rows = Object.values(wk.topics).filter(t => topic(t.id)).sort((a, b) => b.q - a.q);
    const cell = c => c ? `${c[0]}/${c[1]}` : '<span class="muted">–</span>';
    const item = (x, kind) => { const t = topic(x.id); return `<li><a href="#/t/${t.id}">${t.icon} ${esc(tName(t))}</a><br><span class="muted">${x.text}${x.mix ? ` Common mix-up: ${esc(x.mix.charAt(0).toLowerCase() + x.mix.slice(1))}.` : ''}</span></li>`; };
    return `<div class="card stack dash"><h2 style="margin:0">📊 ${esc(p.name)}’s week</h2>
      <div class="stats"><div class="stat"><b>${wk.min} min</b>practised${trend}</div><div class="stat"><b>${wk.rounds}</b>round${wk.rounds === 1 ? '' : 's'} on ${wk.activeDays} day${wk.activeDays === 1 ? '' : 's'}</div><div class="stat"><b>${wk.q ? Math.round(100 * wk.acc) + '%' : '–'}</b>right on the first try (${wk.q} questions)</div><div class="stat"><b>${rows.length}</b>topic${rows.length === 1 ? '' : 's'} worked on</div></div>
      <div class="nextstep"><b>👉 Suggested next step:</b> <a class="btn go sm" href="${href}">${esc(nx.text)}</a><p class="muted" style="margin:6px 0 0">${esc(nx.why)}</p></div>
      <div class="sg"><div><h3>💪 Strengths</h3>${st.length ? `<ol>${st.map(x => item(x)).join('')}</ol>` : '<p class="muted">Topics with at least 80% right on the first try (5+ questions in the last 4 weeks) show here.</p>'}</div>
        <div><h3>🌱 Still growing</h3>${gp.length ? `<ol>${gp.map(x => item(x)).join('')}</ol>` : '<p class="muted">No topic under 70% right on the first try in the last 4 weeks. 🎉</p>'}</div></div>
      ${rows.length ? `<details><summary>Topics this week, by level (right on first try / asked)</summary><table class="prog"><tr><th>Topic</th><th>🟢</th><th>🟡</th><th>🔴</th></tr>${rows.map(t => `<tr><td>${topic(t.id).icon} ${esc(tName(topic(t.id)))}</td>${[1, 2, 3].map(l => `<td>${cell(t.lv[l])}</td>`).join('')}</tr>`).join('')}</table></details>` : '<p class="muted" style="margin:0">No practice in the last 7 days yet.</p>'}
      <p class="muted" style="margin:0;font-size:.85rem">Time counts finished rounds (practice, review and mocks), up to 20 minutes per round. Rounds played before this update are not included.</p></div>`;
  }

  /* ---------- back up and restore (MPA-32) ----------
     Home shows a one-time notice that progress lives in this browser only, then a reminder 14 days after the last backup (or
     first use). The Grown-ups page downloads a backup file (or shares it where the browser can share files), restores one with a
     preview first (a merge that never lowers or deletes, see backup.js), asks the browser to keep the data (persistent storage),
     and deletes everything on the device only after typing DELETE. */
  let bkPend = null, bkMsg = '';
  function backupNote() {
    const k = BK && BK.notice(store, Date.now()); if (!k) return '';
    const body = k === 'first'
      ? '<b>Your stars are saved in this browser, on this device only.</b><div class="muted">Clearing the browser or changing devices would lose them. A grown-up can back them up on the Grown-ups page.</div>'
      : `<b>Time for a backup?</b><div class="muted">${store.bkAt ? `The last backup was ${Math.floor((Date.now() - store.bkAt) / 864e5)} days ago.` : 'Progress has never been backed up.'} A grown-up can save a backup file on the Grown-ups page.</div>`;
    return `<div class="card row bknote" style="margin-bottom:16px"><span style="font-size:2rem" aria-hidden="true">💾</span><div style="flex:1;min-width:200px">${body}</div><a class="btn alt sm" href="#/grownups">👩‍🏫 Grown-ups</a><button class="btn alt sm" data-act="${k === 'first' ? 'bkseen' : 'bklater'}">${k === 'first' ? 'Got it' : 'Later'}</button></div>`;
  }
  function askPersist() {
    if (store.persistAsked || !(navigator.storage && navigator.storage.persist)) return;
    store.persistAsked = Date.now(); save();
    navigator.storage.persist().then(() => { if (location.hash === '#/grownups') persistState(); }, () => { });
  }
  function persistState() {
    const el = document.getElementById('persistState'); if (!el) return;
    if (!(navigator.storage && navigator.storage.persisted)) { el.textContent = 'This browser does not say whether it keeps site data, so back up now and then.'; return; }
    navigator.storage.persisted().then(on => { el.textContent = on ? '✅ The browser has agreed to keep MathPath’s data (it will not clear it to save space).' : 'The browser may clear MathPath’s data if the device runs low on space, or after a long time unused (Safari). A backup file keeps it safe.'; }, () => { });
  }
  const canShareFiles = () => { try { return !!(navigator.canShare && window.File && navigator.canShare({ files: [new File(['{}'], 'x.json', { type: 'application/json' })] })); } catch (e) { return false; } };
  function bkBlob() { const now = Date.now(); return { now, name: BK.fileName(now), text: JSON.stringify(BK.pack(store, now)) }; }
  function bkDone(now) { store.bkAt = now; store.bkSeen = 1; delete store.bkSnooze; save(); bkMsg = '✅ Backup saved. Keep the file somewhere safe (for example email it to yourself or save it to cloud storage).'; viewGrown(); }
  function bkDownload() {
    const b = bkBlob(), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([b.text], { type: 'application/json' })); a.download = b.name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    bkDone(b.now);
  }
  function bkShare() {
    const b = bkBlob(), f = new File([b.text], b.name, { type: 'application/json' });
    navigator.share({ files: [f], title: 'MathPath backup' }).then(() => bkDone(b.now), e => { if (e && e.name !== 'AbortError') { bkMsg = 'Sharing did not work here. Use “Back up progress” to download the file instead.'; viewGrown(); } });
  }
  function bkRead(file) {
    if (!file) return;
    if (file.size > BK.MAX_BYTES) { bkPend = null; bkMsg = '❌ That file is too big to be a MathPath backup.'; return viewGrown(); }
    const r = new FileReader();
    r.onload = () => { const res = BK.parse(String(r.result || '')); bkPend = res.ok ? res : null; bkMsg = res.ok ? '' : '❌ ' + res.err; viewGrown(); };
    r.onerror = () => { bkPend = null; bkMsg = '❌ The file could not be read.'; viewGrown(); };
    r.readAsText(file);
  }
  function bkRestore() {
    if (!bkPend) return;
    const { store: next, res } = BK.merge(store, bkPend);
    store = next; save(); bkPend = null; setChip();
    const nm = a => a.map(esc).join(', ');
    bkMsg = `✅ Restored. ${res.added.length ? `Added: ${nm(res.added)}. ` : ''}${res.merged.length ? `Combined with this device: ${nm(res.merged)}. ` : ''}${res.skipped.length ? `Not changed (reset on this device after the backup was made): ${nm(res.skipped)}. ` : ''}Nothing on this device was lowered or deleted.`;
    viewGrown();
  }
  function bkHtml() {
    if (!BK) return '';
    const when = store.bkAt ? new Date(store.bkAt).toLocaleDateString() : 'never';
    const prev = bkPend ? BK.preview(store, bkPend) : null;
    const ACT = { add: 'New learner: added', merge: 'Combined (higher stars kept)', skip: 'Not changed: reset here after this backup' };
    const pv = prev ? `<div class="bkprev" role="region" aria-label="Restore preview"><p style="margin:0"><b>Backup from ${new Date(bkPend.at).toLocaleString()}</b>. Restoring adds to what is on this device. It never lowers stars or deletes anything.</p>
      <table class="prog"><tr><th>Learner</th><th>Stars in the file</th><th>On this device</th><th>After restoring</th><th></th></tr>${prev.map(r => `<tr><td>${esc(r.av)} ${esc(r.name)}</td><td>★ ${r.inFile}</td><td>${r.onDevice == null ? '–' : '★ ' + r.onDevice}</td><td>★ ${r.after}</td><td class="muted">${ACT[r.act]}</td></tr>`).join('')}</table>
      <div class="row"><button class="btn go sm" data-act="bkrestore">📥 Restore</button><button class="btn alt sm" data-act="bkcancel">Cancel</button></div></div>` : '';
    return `<div class="card stack bkcard"><h3 style="margin:0">💾 Back up and restore</h3>
      <p style="margin:0">Progress, stars, review lists and mock results are stored <b>only in this browser on this device</b>. Clearing browsing data, a private window or a new device starts empty. A backup file brings everything back on any device.</p>
      <p class="muted" style="margin:0">Last backup: <b>${when}</b>. <span id="persistState"></span></p>
      ${bkMsg ? `<div class="fb ${/^❌/.test(bkMsg) ? 'no' : 'ok'}" role="status" style="margin:0">${bkMsg}</div>` : ''}
      <div class="row"><button class="btn go sm" data-act="bkdown">⬇️ Back up progress</button>${canShareFiles() ? '<button class="btn alt sm" data-act="bkshare">📤 Share a backup</button>' : ''}
        <label class="btn alt sm bkpick">📥 Restore from backup<input type="file" id="bkFile" accept=".json,application/json" class="sr"></label></div>
      ${pv}
      <p class="muted" style="margin:0;font-size:.85rem">The backup holds every learner’s progress on this device. It does not hold the grown-up PIN or device settings. Cloud sync across devices will come with parent accounts.</p>
      <details class="bkdel"><summary>🗑️ Delete all MathPath data on this device</summary>
        <p style="margin:6px 0">This removes every learner, all stars and settings from this browser. It cannot be undone, so back up first if you might want them again. Type <b>DELETE</b> to confirm.</p>
        <div class="row"><input class="txt" id="delConfirm" autocomplete="off" aria-label="Type DELETE to confirm" style="max-width:180px"><button class="btn warn sm" data-act="bkwipe">Delete everything</button></div></details></div>`;
  }

  /* ---------- install the app (MPA-36) ----------
     #/install explains how to put MathPath on the home screen for this browser (install.js picks the way), with a one-tap button
     where the browser offers an install prompt. Home shows a small card after the learner finished a round (until installed,
     "Don't show again", or for 14 days after "Not now"). The first launch from the home screen shows a welcome card, and on
     iPhone / iPad (where the app keeps its own storage, separate from Safari) it says how to bring progress across. */
  let installEv = null;
  const standalone = () => !!((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone || /MathPathApp\b/.test(navigator.userAgent));
  const instWay = () => INST ? INST.way({ ua: navigator.userAgent, standalone: standalone(), prompt: !!installEv, touch: navigator.maxTouchPoints > 1 }) : 'none';
  const inst = () => (store.inst = store.inst || {});
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; if (/^#\/(grownups|install)$/.test(location.hash)) route(); });
  window.addEventListener('appinstalled', () => { installEv = null; inst().at = inst().at || Date.now(); save(); });
  function instPrompt() {
    if (!installEv) return;
    const ev = installEv; installEv = null;
    ev.prompt();
    (ev.userChoice || Promise.resolve({})).then(c => { if (c && c.outcome === 'accepted') { inst().at = Date.now(); anEv('inst', { what: 'ok' }); save(); } route(); }, () => route());
  }
  function instCard() {
    if (!INST || !me()) return '';
    const w = instWay(), rounds = ((me().log || []).length) + Object.values(me().prog || {}).reduce((n, p) => n + (p.att || 0), 0);
    if (!INST.offer(store.inst, Date.now(), rounds, w)) return '';
    return `<div class="card row instnote" style="margin-bottom:16px"><span style="font-size:2rem" aria-hidden="true">📲</span><div style="flex:1;min-width:200px"><b>Put MathPath on the home screen</b><div class="muted">For grown-ups: it opens like an app, full screen, and works offline.</div></div>
      <a class="btn go sm" href="#/install">How to install</a><button class="btn alt sm" data-act="instlater">Not now</button><button class="btn alt sm" data-act="instnever">Don’t show again</button></div>`;
  }
  /* first launch from the home screen: a one-time welcome */
  function instWelcome() {
    if (!standalone() || inst().welcomed) return '';
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    return `<div class="card stack instnote" style="margin-bottom:16px"><div class="row"><span style="font-size:2rem" aria-hidden="true">🎉</span><div style="flex:1;min-width:200px"><b>MathPath is on your home screen!</b><div class="muted">It opens full screen and works without the internet. New questions and lessons arrive by themselves when you are online.</div></div></div>
      ${ios ? '<p style="margin:0"><b>Stars missing?</b> On iPhone and iPad the home-screen app keeps its own progress, separate from Safari. A grown-up can back up in Safari (Grown-ups → Back up progress) and restore the file here.</p>' : ''}
      <div class="row"><a class="btn alt sm" href="#/install">About the app</a><button class="btn go sm" data-act="instok">Got it</button></div></div>`;
  }
  function viewInstall() {
    const w = instWay(), steps = INST ? INST.steps(w) : [];
    if (!viewInstall.counted) { viewInstall.counted = 1; anEv('inst', { what: 'ask' }); }
    app.innerHTML = `<a class="crumb" href="#/">← Home</a><div class="stack"><h1>📲 Put MathPath on the home screen</h1>
      <div class="card stack"><h2 style="margin:0">${w === 'installed' ? 'You are using the app' : 'How to install on this device'}</h2>
        <ol class="isteps">${steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
        ${w === 'prompt' ? '<div class="row"><button class="btn go" data-act="install">⬇️ Install MathPath</button></div>' : ''}
        ${INST && INST.ownStorage(w) ? '<p class="fb hint" style="margin:0"><b>Before you install on iPhone, iPad or Mac Safari:</b> the installed app keeps its own progress, separate from the browser. Back up first (Grown-ups → Back up progress), then open the app and restore the file there.</p>' : ''}</div>
      <div class="card stack"><h2 style="margin:0">Why install?</h2><ul style="margin:0">
        <li>Opens from its own icon, full screen, without the browser’s address bar or tabs.</li>
        <li>Works offline: after the first visit every topic, lesson, worksheet and mock contest is stored on the device.</li>
        <li>No account, no ads and nothing to buy. Progress stays on the device (back it up on the Grown-ups page).</li>
        <li>Updates arrive by themselves the next time the app is opened online.</li></ul></div>
      <p class="muted" style="margin:0;font-size:.9rem">MathPath is a web app, so installing takes a few seconds and very little space, and it can be removed like any other app.</p></div>`;
  }

  /* ---------- usage counts card (MPA-33) ---------- */
  let anMsg = '';
  function anHtml() {
    if (!AN) return '';
    const a = store.an, onNow = AN.on(a), sum = onNow ? AN.summary(a, today(), Object.keys(store.profiles).length) : null;
    const nW = sum ? Object.keys(sum.weeks).length : 0;
    return `<div class="card stack ancard"><h3 style="margin:0">📊 Help improve MathPath (optional)</h3>
      <p style="margin:0">If you turn this on, MathPath counts how it is used on this device (rounds started and finished, levels chosen, topics completed, where rounds are left early, and whether accuracy improves when a topic is practised again). The counts help decide what to build next. It is off unless you turn it on.</p>
      <label class="row"><input type="checkbox" id="anToggle" ${onNow ? 'checked' : ''} style="width:22px;height:22px"> Count usage on this device</label>
      <details><summary><b>What is counted, and what is not</b></summary><ul style="margin:6px 0">
        <li>Only weekly totals for this whole device. No list of what happened when, no times of day.</li>
        <li>No names, no typed text, no answers, no device or learner ID.</li>
        <li><b>Nothing is sent anywhere.</b> MathPath has no server. You can look at the exact summary below and, if you want, download it and share it with the MathPath team yourself.</li>
        <li>Turning this off deletes the counts. “Delete all MathPath data” also deletes them.</li></ul></details>
      ${anMsg ? `<div class="fb ok" role="status" style="margin:0">${anMsg}</div>` : ''}
      ${onNow ? `<p class="muted" style="margin:0">Counting since ${new Date((a.since || today()) * 864e5).toLocaleDateString(undefined, { timeZone: 'UTC' })} · ${nW} week${nW === 1 ? '' : 's'} so far (the last ${AN.KEEP_WEEKS} weeks are kept).</p>
      <details><summary><b>See the exact summary</b></summary><pre class="ansum" tabindex="0" aria-label="Usage summary">${esc(JSON.stringify(sum, null, 1))}</pre></details>
      <div class="row"><button class="btn alt sm" data-act="andown">⬇️ Download the summary</button><button class="btn alt sm" data-act="ancopy">📋 Copy it</button></div>` : ''}</div>`;
  }
  function anDownload() {
    const sum = AN.summary(store.an, today(), Object.keys(store.profiles).length), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(sum, null, 1)], { type: 'application/json' })); a.download = `mathpath-usage-${sum.week}.json`; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  /* ---------- grown-ups ---------- */
  function viewGrown() {
    const rows = GRADES.map(g => `<h3>${g.name}</h3>${g.contest ? mockBest(g) : ''}<table class="prog"><tr><th>Topic</th><th>🟢</th><th>🟡</th><th>🔴</th><th>Rounds</th></tr>${topicsOf(g.id).map(t => `<tr><td>${t.icon} ${esc(t.name)}</td>${[1, 2, 3].map(l => `<td>${starsHtml(lvStars(t.id, l))}</td>`).join('')}<td>${prog(t.id).att}</td></tr>`).join('')}</table>`).join('');
    app.innerHTML = `<a class="crumb" href="#/">← Home</a><div class="stack"><div class="row"><h1 style="margin:0">Grown-ups</h1><div class="spacer"></div><button class="btn alt sm" data-act="lock">🔒 Lock</button><button class="btn alt sm" data-act="pinchange">Change PIN</button></div>
      ${dashHtml()}
      ${bkHtml()}
      ${modesHtml()}
      ${goalSettings()}
      ${planSettings()}
      ${anHtml()}
      <div class="card stack"><h3>Settings for ${me() ? esc(me().name) : 'this learner'}</h3>
        ${I18N && I18N.list().length > 1 ? `<div class="row readset"><label>🌐 Language for ${me() ? esc(me().name) : 'this learner'} ${langSel('kidLang', kidLang())}</label><label>Grown-ups pages ${langSel('parentLang', store.plang || '', 'Same as the learner')}</label></div>
        <p class="muted" style="margin:-4px 0 0;font-size:.9rem">Spanish is a beta translation that a native speaker has not checked yet. Questions it cannot translate yet stay in English, and read-aloud uses an English voice for them. Answers and stars are the same in every language.</p>` : ''}
        <p style="margin:0"><a href="#/display">Aa Display options</a>: larger text, an easy-read font, reduced motion and high contrast (for this device).</p>
        <div class="row readset"><label>🔊 Read questions aloud <select id="readMode">${[['auto', 'Kindergarten and Grade 1 (default)'], ['on', 'Every grade'], ['off', 'Off (🔊 button only)']].map(o => `<option value="${o[0]}" ${o[0] === readMode() ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label>
          <label>Speed <select id="readRate">${[['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']].map(o => `<option value="${o[0]}" ${o[0] === (store.rate || 'normal') ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label>
          <button class="btn alt sm" data-act="testvoice">▶ Test the voice</button></div>
        <p class="muted" style="margin:-4px 0 0;font-size:.9rem">When reading is on, each question and its answer choices are read out, and every choice has its own 🔊 button. Uses the best voice on this device; voices stored on the device also work offline.${'speechSynthesis' in window ? '' : ' <b>This browser has no speech voices.</b>'}</p>
        <label class="row"><input type="checkbox" id="notesToggle" ${store.notes ? 'checked' : ''} style="width:22px;height:22px"> Show teacher/parent notes on lesson pages</label>
        <p class="muted" style="margin:-4px 0 0;font-size:.9rem">Background, common misconceptions and discussion questions, folded away at the bottom of the lesson. Available for: ${coverage(NOTES)}.</p>
        ${lessonsHtml()}
        <p class="muted" style="margin:0;font-size:.9rem">🏠 “Try it at home” activities (everyday objects, about 15 minutes) are on the lesson page and print with worksheets for: ${coverage(ACTS)}.</p>
        ${installEv ? '<div class="row"><button class="btn" data-act="install">⬇️ Install MathPath on this device</button><a class="btn alt sm" href="#/install">More about installing</a></div>' : `<p class="muted" style="margin:0">${standalone() ? '📲 MathPath is installed on this device.' : '📲 <a href="#/install">Put MathPath on the home screen</a>: step-by-step for this device. After the first visit the app works offline.'}</p>`}
        ${me() ? `<p class="muted" style="margin:0">🔁 Review list: ${revAll().length} question type${revAll().length === 1 ? '' : 's'} to revisit (${revDue().length} due today). Missed questions come back after 1 and 3 days and leave the list after two correct reviews in a row.</p>` : ''}
        ${me() ? `<p class="muted" style="margin:0">🏡 Garden: ${gardenOf(me()).pts} growth points, ${gardenItems(gardenOf(me()).pts).length} plants and animals. Points come from effort (finishing rounds, fixing mistakes, coming back on a new day), never from speed or perfect scores, and are never taken away.</p>` : ''}
        <div class="row"><a class="btn warn" href="#/w">🖨️ Make a worksheet</a>${me() && listMisses().length ? `<a class="btn warn" href="${missLink(listMisses(), 4)}">🎯 Worksheet from mistakes</a>` : ''}<button class="btn alt" data-act="who">Switch learner</button></div>
        ${me() && !listMisses().length ? '<p class="muted" style="margin:0;font-size:.9rem">🎯 A worksheet from mistakes appears here once there are missed questions on the review list.</p>' : ''}</div>
      ${me() ? `<div class="card stack"><h3 style="margin:0">🧭 Placement check</h3>${me().place && me().place.grade ? `<p style="margin:0">Last result (${new Date(me().place.date).toLocaleDateString()}): start in <b>${gradeOf(me().place.grade).name}</b> with ${me().place.topics.map(topic).filter(Boolean).map(t => `<a href="#/t/${t.id}">${esc(t.name)}</a>`).join(', ')}. ${me().place.right} of ${me().place.n} answers were right.</p>` : `<p class="muted" style="margin:0">${me().place && me().place.skipped ? 'Skipped: the learner chose where to start.' : 'Not taken yet.'} The check takes about 6 to 15 questions and never changes stars.</p>`}<div class="row"><a class="btn alt sm" href="#/place">🧭 ${me().place && me().place.grade ? 'Take it again' : 'Take the check'}</a></div></div>` : ''}
      <div class="card stack"><h3 style="margin:0">🚩 Reported questions (${(store.reports || []).length})</h3>${repRows()}</div>
      ${ERRS ? `<div class="card stack"><h3 style="margin:0">🛠️ App problems (${ERRS.read().length})</h3>${errRows()}</div>` : ''}
      ${me() ? `<div class="card stack"><h3 style="margin:0">🤔 Common mix-ups</h3><p class="muted" style="margin:0">Wrong answers that match a typical mistake. Useful for choosing what to practice together.</p>${misRows()}</div>` : ''}
      <div class="card">${rows}<button class="btn alt sm" data-act="reset" style="margin-top:14px">Reset progress for this learner</button></div>
      <p class="muted" style="font-size:.85rem">Progress is stored only on this device (see Back up and restore above). Grade 1, 2, 3 and 5 topic titles and order follow enVisionMath Common Core (Pearson, 2012–2015). Kindergarten and Grade 4 use the 14- and 16-topic Common Core lists from secondary sources and may differ slightly from your edition. Questions are original practice items, not copied from the books. MathPath is an independent project and is not affiliated with or endorsed by Pearson or Savvas Learning Company.</p></div>`;
    persistState(); askPersist();
  }

  /* read-only hooks for the browser test (scripts/ui_test.js, MPA-31): the question on screen and the running mock */
  window.MP._cur = () => (Z && Z.qs ? Z.qs[Z.i] : null);
  window.MP._mock = () => (M ? { i: M.i, q: M.qs[M.i], n: M.qs.length } : null);
  window.MP._iaSolve = wrong => (IA ? IA.solve(wrong) : false);

  /* ---------- router ---------- */
  function route() {
    anQuit();
    window.speechSynthesis && window.speechSynthesis.cancel();
    if (M && M.timer) { clearInterval(M.timer); M.timer = null; }
    if (LS) { lsStop(); LS = null; }
    const h = location.hash.slice(1) || '/', [path, qs] = h.split('?'), p = path.split('/').filter(Boolean), qp = new URLSearchParams(qs || '');
    setLang(me() ? p[0] : 'who');
    setChip();
    if (p[0] === 'who') return viewWho();
    if (p[0] === 'display') return viewDisplay();
    if (p[0] === 'install') return viewInstall();
    if (!me()) return viewWho();
    if (!p.length) return viewHome();
    if (p[0] === 'g') return viewGrade(p[1]);
    if (p[0] === 't') return viewTopic(p[1]);
    if (p[0] === 'lesson') return startLesson(p[1]);
    if (p[0] === 'q') return startQuiz(p[1], +qp.get('l'));
    if (p[0] === 'r') return startReview();
    if (p[0] === 'place') return qp.get('go') ? startPlace() : viewPlace();
    if (p[0] === 'm') return startMock(p[1], qp.get('k'));
    if (p[0] === 'w') return viewWS(qp);
    if (p[0] === 'grownups') return adultOk() ? viewGrown() : viewGate();
    if (p[0] === 'garden') return viewGarden();
    if (p[0] === 'play') return viewPlay();
    if (p[0] === 's') return startStory(p[1], +qp.get('l'));
    if (p[0] === 'f') return startFacts(p[1], +qp.get('l'));
    viewHome();
  }
  window.addEventListener('hashchange', route);

  /* ---------- events ---------- */
  document.addEventListener('click', e => {
    const redo = e.target.closest('[data-redo]');
    if (redo && location.hash === redo.getAttribute('href')) { e.preventDefault(); startQuiz(Z.t.id, Z.l); return; }
    const rp = e.target.closest('a[href="#/place?go=1"]');
    if (rp && location.hash === '#/place?go=1') { e.preventDefault(); startPlace(); return; }
    const rr = e.target.closest('[data-rerev]');
    if (rr && location.hash === rr.getAttribute('href')) { e.preventDefault(); startReview(); return; }
    const rm = e.target.closest('[data-remock]');
    if (rm && location.hash === rm.getAttribute('href')) { e.preventDefault(); startMock(M.g.id, M.kind); return; }
    const rpl = e.target.closest('[data-replay]');
    if (rpl && location.hash === rpl.getAttribute('href')) { e.preventDefault(); route(); return; }
    const el = e.target.closest('[data-act]'); if (!el) return;
    const a = el.dataset.act;
    if (a === 'profile' || a === 'who') return go('/who');
    if (a === 'av') { document.querySelectorAll('#avs button').forEach(b => b.classList.toggle('on', b === el)); viewWho.sel = el.dataset.a; return; }
    if (a === 'create') {
      const n = (document.getElementById('newName').value || '').trim().slice(0, 16);
      if (!n) { document.getElementById('newName').focus(); return; }
      store.profiles[n] = store.profiles[n] || { name: n, av: viewWho.sel || AVS[0], prog: {}, lang: store.lang || 'en' };
      store.current = n; save(); askPersist(); return go('/');
    }
    if (a === 'pick') { store.current = el.dataset.n; save(); return go('/'); }
    if (a === 'ch') return submit(el.dataset.v);
    if (a === 'iacheck') {
      if (!Z || Z.locked || !IA) return;
      const v = IA.value();
      if (v == null) { const fb = document.getElementById('fb'); if (fb) fb.innerHTML = `<div class="fb hint">${esc(IA.needMsg())}</div>`; return; }
      return submit(v);
    }
    if (a === 'k') {
      if (!Z || Z.locked) return;
      const v = el.dataset.v;
      if (v === 'del') Z.input = Z.input.slice(0, -1);
      else if (v === 'enter') { if (Z.input) submit(Z.input.replace(/\.$/, '')); return; }
      else if (v === '.') { if (!Z.input.includes('.') && Z.input.length < 8) Z.input = (Z.input || '0') + '.'; }
      else if (Z.input.length < 8) Z.input += v;
      return showBlank();
    }
    if (a === 'lvl') { me().lv = +el.dataset.l; save(); return viewTopic(el.dataset.id); }
    if (a === 'plvl') { me().lv = +el.dataset.l; save(); return viewPlay(); }
    if (a === 'hint') return showHint();
    if (a === 'wk') return showWorked();
    if (a === 'wkmore') { if (Z && Z.wk) { Z.wk.shown = Math.min(Z.wk.steps.length, Z.wk.shown + 1); drawWorked(true); if (readOn(Z.t)) speak([Z.wk.steps[Z.wk.shown - 1]]); const b = document.getElementById('wkMore') || document.getElementById('nextBtn'); if (b) b.focus({ preventScroll: true }); } return; }
    if (a === 'wksay') return sayWorked();
    if (a === 'report') return repForm();
    if (a === 'repwhy') { document.querySelectorAll('[data-act="repwhy"]').forEach(b => { b.classList.toggle('on', b === el); b.setAttribute('aria-pressed', b === el); }); const s = document.querySelector('[data-act="repsend"]'); if (s) s.disabled = false; return; }
    if (a === 'repsend') return repSend();
    if (a === 'repcopy') {
      const txt = 'MathPath reported questions\n\n' + (store.reports || []).map(repText).join('\n\n'), done = () => { el.textContent = '✅ Copied'; };
      const ta = document.getElementById('repOut');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => { if (ta) { ta.hidden = false; ta.value = txt; ta.select(); } });
      else if (ta) { ta.hidden = false; ta.value = txt; ta.select(); }
      return;
    }
    if (a === 'repclear') { if (confirm('Clear the list of reported questions on this device?')) { store.reports = []; save(); viewGrown(); } return; }
    if (a === 'errcopy') {
      const txt = ERRS.text(ERRS.read()), ta = document.getElementById('errOut'), show = () => { ta.hidden = false; ta.value = txt; ta.select(); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => { el.textContent = '✅ Copied'; }, show); else show();
      return;
    }
    if (a === 'errclear') { ERRS.clear(); return viewGrown(); }
    if (a === 'placeskip') { me().place = Object.assign({}, me().place && me().place.grade ? me().place : {}, { skipped: Date.now() }); save(); return /^#?\/?$/.test(location.hash) ? viewHome() : go('/'); }
    if (a === 'mgo') { M.i = +el.dataset.i; M.confirm = false; return drawMock(); }
    if (a === 'mch') { M.ans[M.i] = M.ans[M.i] === el.dataset.v ? '' : el.dataset.v; return drawMock(); }
    if (a === 'mprev') { M.i = Math.max(0, M.i - 1); M.confirm = false; return drawMock(); }
    if (a === 'mnext') { M.i = Math.min(M.qs.length - 1, M.i + 1); return drawMock(); }
    if (a === 'mfinish') { M.confirm = true; return drawMock(); }
    if (a === 'mkeep') { M.confirm = false; return drawMock(); }
    if (a === 'msubmit') return gradeMock();
    if (a === 'next') return nextQ();
    if (a === 'speak') return sayQ(Z.qs[Z.i]);
    if (a === 'saych') { const q = Z && Z.qs[Z.i]; return q && speak(sayChoices({ c: [el.dataset.v], cv: q.cv })); }
    if (a === 'testvoice') return speak(['Hi! 3/4 + 1/4 = 1. 12 − 5 = {_}']);
    if (a === 'wsall') { W.ids = topicsOf(W.g).map(t => t.id); return drawWS(); }
    if (a === 'wsnone') { W.ids = []; return drawWS(); }
    if (a === 'wsnew') { W.seed = seedNow(); return refreshSheets(); }
    if (a === 'wsplain') { W.mix = null; W.ids = []; return drawWS(); }
    if (a === 'wscode') { const v = (document.getElementById('codeIn') || {}).value; if (applyCode(v)) history.replaceState(null, '', '#/w?c=' + encodeURIComponent(wsCode())); return drawWS(); }
    if (a === 'print') { if (!W.mix && !W.ids.length) return; return window.print(); }
    if (a === 'remindics') return remindIcs();
    /* MPA-28: contest plan */
    if (a === 'planmake') return planMake();
    if (a === 'planics') return planIcs();
    if (a === 'planrebuild') { const c = cplan(); if (c) { me().cplan = PLAN.rebuild(c, today(), contestIds(c.g), planWeak(c.g)); save(); } return viewGrown(); }
    if (a === 'plancancel') { if (confirm('Remove the contest plan for ' + me().name + '? Stars and mock results stay.')) { delete me().cplan; planDr = null; save(); viewGrown(); } return; }
    /* MPA-20: lesson player */
    if (a === 'lsnext') { if (LS) lsGo(LS.i + 1); return; }
    if (a === 'lsback') { if (LS) lsGo(LS.i - 1); return; }
    if (a === 'lsplay') { if (!LS) return; LS.play = !LS.play; if (LS.play) { drawLesson(); lsRun(); } else { lsStop(); drawLesson(); } return; }
    if (a === 'lssound') { if (!LS) return; LS.sound = !LS.sound; if (!LS.sound) { lsStop(); drawLesson(); if (LS.play) lsRun(); } else { drawLesson(); lsRun(); } return; }
    if (a === 'lsreplay') { if (LS) { LS.i = 0; LS.end = false; LS.play = true; const r = me().lessons && me().lessons[LS.id]; if (r) { r.n++; save(); } drawLesson(); lsRun(); } return; }
    /* MPA-32: back up, restore, delete everything, Home notices */
    if (a === 'bkdown') return bkDownload();
    if (a === 'bkshare') return bkShare();
    if (a === 'bkrestore') return bkRestore();
    if (a === 'bkcancel') { bkPend = null; bkMsg = ''; return viewGrown(); }
    if (a === 'bkseen') { store.bkSeen = 1; save(); return viewHome(); }
    if (a === 'bklater') { store.bkSnooze = Date.now() + 3 * 864e5; save(); return viewHome(); }
    if (a === 'warnok') { loadWarn = ''; return warnBar(); }
    if (a === 'bkwipe') {
      const f = document.getElementById('delConfirm');
      if (!f || f.value.trim() !== 'DELETE') { bkMsg = '❌ Type DELETE (in capital letters) to delete everything.'; return viewGrown(); }
      try { Object.keys(localStorage).filter(k => k === KEY || k.indexOf(KEY + ':') === 0).forEach(k => localStorage.removeItem(k)); } catch (e) { }
      store = { profiles: {}, current: null, read: false, v: 2, since: Date.now() }; save(); bkPend = null; bkMsg = ''; adultUntil = 0; setChip(); return go('/who');
    }
    if (a === 'install' && installEv) return instPrompt();
    /* MPA-36: install card and welcome */
    if (a === 'instlater') { store.inst = INST.snooze(inst(), Date.now()); save(); return viewHome(); }
    if (a === 'instnever') { inst().never = 1; save(); return viewHome(); }
    if (a === 'instok') { inst().welcomed = Date.now(); if (!inst().at) inst().at = Date.now(); save(); return viewHome(); }
    /* MPA-33: usage summary */
    if (a === 'andown') return anDownload();
    if (a === 'ancopy') {
      const txt = JSON.stringify(AN.summary(store.an, today(), Object.keys(store.profiles).length), null, 1), done = () => { anMsg = '✅ Copied. Paste it into an email or message to share it.'; viewGrown(); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => { const d = document.querySelector('.ancard details:last-of-type'); if (d) d.open = true; });
      return;
    }
    if (/^(pin|lock$)/.test(a)) return gateAct(a);
    if (a === 'reset') { if (confirm('Reset all stars, stickers, review questions, mix-up counts, mock history, the streak, the garden and fact-game best scores for ' + me().name + '?')) { me().fbest = {}; me().prog = {}; me().rev = {}; me().mis = {}; me().seen = {}; me().garden = { pts: 0, day: 0 }; me().log = []; me().mocks = []; me().goal = { n: HABIT ? HABIT.goalN(me()) : 1, met: [] }; me().resetAt = Date.now(); save(); viewGrown(); } return; }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'planOther') { const d = planDraft(), was = !!d.other.trim(); d.other = e.target.value; if (was !== !!d.other.trim()) { const b = document.querySelector('[data-act="planmake"]'); if (b) b.disabled = !(d.ok && d.date && d.other.trim() && !PLAN.dateProblem(PLAN.dayOf(d.date), today())); } return; }
    if (e.target.id === 'mAns' && M) {
      const v = e.target.value.replace(/\D/g, '').slice(0, 8); if (v !== e.target.value) e.target.value = v;
      M.ans[M.i] = v;
      const pill = document.querySelector('.pill.cur'); if (pill) pill.classList.toggle('done', v !== '');
    }
  });
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.name && el.name.startsWith('a11y-')) { const o = Object.assign({}, a11y()); o[el.name.slice(5)] = el.value; Object.keys(o).forEach(k => { if (!o[k]) delete o[k]; }); store.a11y = o; save(); applyA11y(); return; }
    if (el.id === 'devLang') { store.lang = el.value; save(); return route(); }
    if (el.id === 'kidLang') { if (me()) { me().lang = el.value; save(); } return route(); }
    if (el.id === 'parentLang') { store.plang = el.value; if (!el.value) delete store.plang; save(); return route(); }
    if (el.id === 'readMode') { store.readMode = el.value; delete store.read; save(); return; }
    if (el.id === 'readRate') { store.rate = el.value; save(); speak(['This is how fast I will read.']); return; }
    if (el.id === 'notesToggle') { store.notes = el.checked; save(); return; }
    if (el.id === 'anToggle') {
      if (el.checked) { store.an = AN.start(true, today()); anMsg = '✅ Counting is on. Thank you!'; }
      else if (!store.an || !Object.keys(store.an.wk || {}).length || confirm('Turn off counting and delete the usage counts on this device?')) { delete store.an; anMsg = ''; }
      else el.checked = true;
      save(); return viewGrown();
    }
    if (el.id === 'bkFile') { bkMsg = ''; return bkRead(el.files && el.files[0]); }
    /* MPA-14: daily goal (per learner) and reminders (per device) */
    if (el.id === 'goalN') { const p = me(); p.goal = p.goal || { met: [] }; p.goal.n = Math.max(1, Math.min(3, +el.value || 1)); HABIT.mark(p, today()); save(); return viewGrown(); }
    if (el.id === 'remindOn') { remind().on = el.checked; save(); return viewGrown(); }
    if (/^remind(At|Qs|Qe)$/.test(el.id)) { if (/^\d{2}:\d{2}$/.test(el.value)) { remind()[{ remindAt: 'at', remindQs: 'qs', remindQe: 'qe' }[el.id]] = el.value; save(); } return viewGrown(); }
    if (el.id === 'remindNotify') {
      const r = remind();
      if (!el.checked) { r.notify = false; save(); return viewGrown(); }
      const set = perm => { r.notify = perm === 'granted'; save(); viewGrown(); };
      if (Notification.permission === 'granted') return set('granted');
      const pr = Notification.requestPermission(set); if (pr && pr.then) pr.then(set);
      return;
    }
    /* MPA-28: contest plan form (a draft until "Make the plan") */
    if (/^plan(C|G|Date|Wd|At|Ok)$/.test(el.id)) {
      const d = planDraft(), f = el.id.slice(4);
      if (f === 'C') { d.c = el.value; d.ok = false; } else if (f === 'G') d.g = el.value; else if (f === 'Date') { d.date = el.value; d.ok = false; } else if (f === 'Wd') d.wd = +el.value; else if (f === 'At') { if (/^\d{2}:\d{2}$/.test(el.value)) d.at = el.value; } else d.ok = el.checked;
      d.err = ''; return viewGrown();
    }
    if (el.id === 'planNotify') {
      const c = cplan(); if (!c) return;
      if (!el.checked) { c.notify = false; save(); return viewGrown(); }
      const set = perm => { c.notify = perm === 'granted'; save(); viewGrown(); };
      if (Notification.permission === 'granted') return set('granted');
      const pr = Notification.requestPermission(set); if (pr && pr.then) pr.then(set);
      return;
    }
    const k = el.dataset && el.dataset.ws; if (!k) return;
    if (k === 'g') { W.g = el.value; W.ids = []; W.mix = null; return drawWS(); }
    if (k === 'paper') { store.paper = el.value; save(); return drawWS(); }
    if (k === 't') { W.ids = [...document.querySelectorAll('[data-ws="t"]:checked')].map(c => c.value); return refreshSheets(); }
    if (k === 'n') W.n = +el.value;
    if (k === 'l') W.l = +el.value;
    if (k === 'head') W.head = el.checked;
    if (k === 'key') W.key = el.checked;
    if (k === 'home') W.home = el.checked;
    refreshSheets();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && /^(pin1|pin2|pinq)$/.test(e.target.id)) { e.preventDefault(); const b = document.querySelector('.gate .btn.go'); if (b) b.click(); return; }
    if (LS && /^#\/lesson\//.test(location.hash) && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); if (!LS.end) lsGo(LS.i + (e.key === 'ArrowRight' ? 1 : -1)); return; }
    if (e.target.id === 'codeIn' && e.key === 'Enter') { e.preventDefault(); const b = document.querySelector('[data-act="wscode"]'); if (b) b.click(); return; }
    if (!Z || !/^#\/(q\/|r\b|place\b|s\/|f\/)/.test(location.hash) || Z.locked && e.key !== 'Enter') return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    const q = Z.qs[Z.i];
    if (Z.locked && e.key === 'Enter') { const nb = document.getElementById('nextBtn'); if (nb) { e.preventDefault(); nextQ(); } return; }
    if (q.c || q.ia) return;
    if (/^\d$/.test(e.key) && Z.input.length < 8) { Z.input += e.key; showBlank(); }
    else if (e.key === '.' && q.k === 'dec') { if (!Z.input.includes('.') && Z.input.length < 8) { Z.input = (Z.input || '0') + '.'; showBlank(); } }
    else if (e.key === 'Backspace') { Z.input = Z.input.slice(0, -1); showBlank(); }
    /* preventDefault: submit() focuses the Next button, and an unprevented Enter would also click it and skip the feedback */
    else if (e.key === 'Enter' && Z.input) { e.preventDefault(); submit(Z.input.replace(/\.$/, '')); }
  });

  applyA11y();
  warnBar();
  if (!saveErr) save();
  route();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
  }
})();
