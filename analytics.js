/* MathPath usage and learning-outcome counts (MPA-33). Pure functions (no DOM), tested in scripts/unit_test.js, also loaded by
   tools/analytics-dashboard.html.

   Privacy (MPA-30 approval: nothing is collected or stored remotely):
     - OFF by default. A grown-up turns it on in Grown-ups → "Help improve MathPath". Turning it off deletes the counts.
     - Only COUNTS are kept, in weekly buckets, on this device (store.an). No event log, no times of day, no names, no free text,
       no device or learner identifiers. Topic ids (like "g2_8") are the only strings, and they come from the curriculum.
     - Nothing is ever sent. A grown-up can look at the exact summary and download or copy it (summary()) to share it with the
       team by hand. The team's dashboard (tools/analytics-dashboard.html) reads such files and checks them with validate(),
       which keeps only the fields below and refuses anything else. Sending counts automatically would need the MPA-30 privacy
       review to be revisited first.

   Event plan (what is counted, per week starting Monday):
     st[k] / fin[k]   rounds started / finished, by kind: p practice, r review, m mock, s story, f fact game, pl placement
     quit[k][i]       rounds left before the end, by the question the learner was on (0–9, 9 = tenth or later): drop-off points
     lv[l]            level chosen when a practice round starts (1 Easy, 2 Medium, 3 Hard)
     first            learners who finished their first round ever
     act / ret        learners active this week / of those, also active the week before (returning)
     done[topic]      topics completed: the first time a topic reaches 3★
     inst             install flow (MPA-36): ask = install page opened, ok = installed from the prompt, app = weeks with a launch
                      from the home screen (one per learner and week)
   Learning outcomes:
     oc[l][n] = [firstTryRight, asked]   practice rounds by level and by how many times the learner has played that topic
                                         (n = 1…5, 6 = sixth or later): accuracy change over repeated rounds on the same topic
     t3r[b] / t3d[b]                     time to 3★: rounds it took (1, 2, 3, 4–5, 6–10, 11+) and days since the first round on
                                         the topic (same day, 1–3, 4–7, 8–14, 15–30, 31+)                                       */
(function (root) {
  'use strict';
  const KIND = 'mathpath-usage', VER = 1, KEEP_WEEKS = 26, QUIT_N = 10, OC_N = 6;
  const KINDS = ['p', 'r', 'm', 's', 'f', 'pl'];
  const KNAME = { p: 'Practice', r: 'Review', m: 'Mock contest', s: 'Story', f: 'Fact game', pl: 'Placement' };
  const T3R = [1, 2, 3, 5, 10, Infinity], T3R_LBL = ['1', '2', '3', '4–5', '6–10', '11+'];
  const T3D = [0, 3, 7, 14, 30, Infinity], T3D_LBL = ['same day', '1–3 days', '4–7 days', '8–14 days', '15–30 days', '31+ days'];
  const INST = ['ask', 'ok', 'app'];
  const TOPIC_RE = /^[a-z0-9_]{1,16}$/;
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const cnt = v => (typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(Math.floor(v), 1e7) : 0);

  /* weeks start on Monday; day numbers are local days since 1970-01-01 (a Thursday), as in app.js today() */
  const week = day => day - (((day + 3) % 7) + 7) % 7;
  const iso = day => new Date(day * 864e5).toISOString().slice(0, 10);
  const dayOfIso = s => Math.round(Date.parse(s + 'T00:00:00Z') / 864e5);
  const bucket = (cuts, v) => { const i = cuts.findIndex(c => v <= c); return i < 0 ? cuts.length - 1 : i; };

  const blank = () => ({ st: {}, fin: {}, quit: {}, lv: {}, first: 0, act: 0, ret: 0, done: {}, inst: {}, oc: {}, t3r: [0, 0, 0, 0, 0, 0], t3d: [0, 0, 0, 0, 0, 0] });
  const on = an => !!(an && an.on);
  function start(on0, day) { return { on: !!on0, since: day, wk: {} }; }
  function wk(an, day) {
    const w = week(day), ws = (an.wk = isObj(an.wk) ? an.wk : {});
    if (!ws[w]) {
      ws[w] = blank();
      Object.keys(ws).map(Number).sort((a, b) => b - a).slice(KEEP_WEEKS).forEach(k => delete ws[k]);
    }
    return ws[w];
  }
  const inc = (o, k, by) => { o[k] = (o[k] || 0) + (by == null ? 1 : by); };

  /* record one event; returns false (and keeps nothing) unless a grown-up opted in */
  function ev(an, day, name, d) {
    if (!on(an)) return false;
    d = d || {};
    const b = wk(an, day);
    if (name === 'start') { if (KINDS.includes(d.k)) inc(b.st, d.k); if (d.k === 'p' && [1, 2, 3].includes(d.l)) inc(b.lv, d.l); }
    else if (name === 'quit') { if (!KINDS.includes(d.k)) return false; const q = (b.quit[d.k] = b.quit[d.k] || Array(QUIT_N).fill(0)); q[Math.max(0, Math.min(QUIT_N - 1, d.i | 0))]++; }
    else if (name === 'finish') { if (KINDS.includes(d.k)) inc(b.fin, d.k); if (d.first) b.first++; if (d.act) b.act++; if (d.ret) b.ret++; }
    else if (name === 'done') {
      if (!TOPIC_RE.test(d.t || '')) return false;
      inc(b.done, d.t); b.t3r[bucket(T3R, Math.max(1, d.r | 0))]++;
      if (d.days >= 0) b.t3d[bucket(T3D, d.days)]++;
    }
    else if (name === 'outcome') {
      if (![1, 2, 3].includes(d.l) || !(d.q > 0)) return false;
      const n = Math.max(1, Math.min(OC_N, d.n | 0)), c = ((b.oc[d.l] = b.oc[d.l] || {})[n] = b.oc[d.l][n] || [0, 0]);
      c[0] += Math.max(0, Math.min(d.q, d.ok | 0)); c[1] += d.q | 0;
    }
    else if (name === 'inst') { if (INST.includes(d.what)) inc(b.inst, d.what); }
    else return false;
    return true;
  }
  /* per-learner weekly activity: marks p.anWk and says whether this is the learner's first round of the week and whether they
     were active the week before. Kept in the profile (never exported), updated whether or not counting is on. */
  function seen(p, day) {
    const w = week(day), prev = p.anWk, out = { act: prev !== w, ret: prev === w - 7 };
    p.anWk = w; return out;
  }

  /* ---------- the summary a grown-up can look at and share ---------- */
  function summary(an, today, learners) {
    const weeks = {};
    Object.keys((an && an.wk) || {}).map(Number).sort((a, b) => a - b).forEach(w => { weeks[iso(w)] = JSON.parse(JSON.stringify(an.wk[w])); });
    return { app: 'MathPath', kind: KIND, v: VER, week: iso(week(today)), learners: Math.max(0, Math.min(40, learners | 0)), weeks };
  }

  /* ---------- read a shared summary (dashboard): only known fields, only counts ---------- */
  const cleanMap = (o, keyOk, val) => { const r = {}; if (isObj(o)) Object.keys(o).forEach(k => { if (keyOk(k)) { const v = val(o[k]); if (v !== undefined) r[k] = v; } }); return r; };
  const cleanArr = (a, n) => Array.from({ length: n }, (_, i) => cnt(Array.isArray(a) ? a[i] : 0));
  function cleanWeek(b) {
    const kOk = k => KINDS.includes(k), lOk = k => ['1', '2', '3'].includes(k);
    return {
      st: cleanMap(b.st, kOk, cnt), fin: cleanMap(b.fin, kOk, cnt), quit: cleanMap(b.quit, kOk, a => cleanArr(a, QUIT_N)), lv: cleanMap(b.lv, lOk, cnt),
      first: cnt(b.first), act: cnt(b.act), ret: cnt(b.ret), done: cleanMap(b.done, k => TOPIC_RE.test(k), cnt), inst: cleanMap(b.inst, k => INST.includes(k), cnt),
      oc: cleanMap(b.oc, lOk, o => cleanMap(o, k => /^[1-6]$/.test(k), c => { const a = cleanArr(c, 2); return [Math.min(a[0], a[1]), a[1]]; })),
      t3r: cleanArr(b.t3r, 6), t3d: cleanArr(b.t3d, 6)
    };
  }
  function validate(text) {
    const bad = err => ({ ok: false, err });
    if (typeof text !== 'string' || text.length > 2e6) return bad('Not a MathPath usage summary (empty or too big).');
    let j; try { j = JSON.parse(text); } catch (e) { return bad('Not a MathPath usage summary (not JSON).'); }
    if (!isObj(j) || j.kind !== KIND || !isObj(j.weeks)) return bad('Not a MathPath usage summary.');
    if (j.v > VER) return bad('Made by a newer MathPath; update the dashboard.');
    const weeks = {};
    Object.keys(j.weeks).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && isObj(j.weeks[k]) && week(dayOfIso(k)) === dayOfIso(k)).slice(0, 400).forEach(k => { weeks[k] = cleanWeek(j.weeks[k]); });
    if (!Object.keys(weeks).length) return bad('The summary has no weeks in it.');
    return { ok: true, sum: { kind: KIND, v: VER, week: /^\d{4}-\d{2}-\d{2}$/.test(j.week) ? j.week : '', learners: Math.min(40, cnt(j.learners)), weeks } };
  }

  /* ---------- combine many devices' summaries into one weekly report (dashboard) ---------- */
  function addInto(a, b) {
    ['st', 'fin', 'lv', 'done', 'inst'].forEach(f => Object.keys(b[f]).forEach(k => inc(a[f], k, b[f][k])));
    Object.keys(b.quit).forEach(k => { const q = (a.quit[k] = a.quit[k] || Array(QUIT_N).fill(0)); b.quit[k].forEach((v, i) => { q[i] += v; }); });
    Object.keys(b.oc).forEach(l => Object.keys(b.oc[l]).forEach(n => { const c = ((a.oc[l] = a.oc[l] || {})[n] = a.oc[l][n] || [0, 0]); c[0] += b.oc[l][n][0]; c[1] += b.oc[l][n][1]; }));
    ['first', 'act', 'ret'].forEach(f => { a[f] += b[f]; });
    b.t3r.forEach((v, i) => { a.t3r[i] += v; }); b.t3d.forEach((v, i) => { a.t3d[i] += v; });
    return a;
  }
  function merge(sums) {
    const weeks = {};
    sums.forEach(s => Object.keys(s.weeks).forEach(k => { addInto(weeks[k] = weeks[k] || blank(), s.weeks[k]); }));
    return { devices: sums.length, learners: sums.reduce((n, s) => n + (s.learners || 0), 0), weeks };
  }
  const rate = (a, b) => (b ? a / b : null);
  const sum = o => Object.values(o || {}).reduce((n, v) => n + v, 0);
  /* numbers for the dashboard: one row per week, plus totals over the chosen weeks */
  function report(m, from, to) {
    const keys = Object.keys(m.weeks).sort().filter(k => (!from || k >= from) && (!to || k <= to));
    const rows = keys.map(k => {
      const b = m.weeks[k], started = sum(b.st), finished = sum(b.fin), quits = sum(Object.fromEntries(Object.entries(b.quit).map(([kk, a]) => [kk, a.reduce((x, y) => x + y, 0)])));
      return {
        week: k, started, finished, quits, first: b.first, act: b.act, ret: b.ret, retRate: rate(b.ret, b.act),
        byKind: Object.fromEntries(KINDS.map(kk => [kk, b.fin[kk] || 0])), lv: [1, 2, 3].map(l => b.lv[l] || 0),
        done: sum(b.done), mockRate: rate(b.fin.m || 0, b.st.m || 0), finishRate: rate(finished, started)
      };
    });
    const tot = keys.reduce((a, k) => addInto(a, m.weeks[k]), blank());
    const quitAt = Object.fromEntries(KINDS.filter(k => tot.quit[k]).map(k => [k, tot.quit[k]]));
    const finRate = Object.fromEntries(KINDS.filter(k => tot.st[k]).map(k => [k, rate(tot.fin[k] || 0, tot.st[k])]));
    const acc = [1, 2, 3].map(l => Array.from({ length: OC_N }, (_, i) => { const c = (tot.oc[l] || {})[i + 1]; return c && c[1] ? { acc: c[0] / c[1], q: c[1] } : null; }));
    const topDone = Object.entries(tot.done).sort((a, b) => b[1] - a[1]).slice(0, 10);
    return { rows, tot, quitAt, finRate, acc, topDone, t3r: tot.t3r, t3d: tot.t3d, lvMix: [1, 2, 3].map(l => tot.lv[l] || 0), inst: tot.inst };
  }

  root.MP = root.MP || {};
  root.MP.AN = { KIND, VER, KINDS, KNAME, QUIT_N, OC_N, T3R_LBL, T3D_LBL, KEEP_WEEKS, week, iso, start, on, ev, seen, summary, validate, merge, report };
})(typeof window !== 'undefined' ? window : globalThis);
