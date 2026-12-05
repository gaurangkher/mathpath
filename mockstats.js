/* MathPath contest skills map and mock trends (MPA-26). Pure functions over a learner's mock history, so they can be tested in Node.

   History: profile.mocks = [{ g, k, d, score, max, secs, lim, q }, …], oldest first, at most HIST_MAX mocks.
     g      contest grade id (KA12, KA34, KA56, MO)        k   'full' | 'mini'
     d      when it was handed in (ms since 1970)           secs / lim  seconds used / time limit
     q      one row per question: { t: topicId (= skill), p: points, ok: 1|0, a: 1 answered | 0 blank, s: seconds on screen }

   entry(…)                   one history entry from a graded mock
   skills(entries)            accuracy, points lost and time per skill (contest topic), weakest first
   tiers(entries)             accuracy per point tier (3 / 4 / 5 points); empty for single-tier contests (MOEMS)
   trend(hist, g)             score % per mock, oldest first, for the trend chart
   suggest(rows, ids, T)      the next three topics to practise, with a plain-language reason
   timeInsight(e)             where time went in one mock: slow questions, rushed misses, slowest skills                 */
(function (root) {
  'use strict';
  const HIST_MAX = 60, LAST = 5;

  function entry(g, kind, res, secs, lim, tq, now) {
    return {
      g, k: kind, d: now || Date.now(), score: res.reduce((s, r) => s + (r.ok ? r.pts : 0), 0), max: res.reduce((s, r) => s + r.pts, 0),
      secs: Math.round(secs), lim: Math.round(lim || 0),
      q: res.map((r, i) => ({ t: r.q.topic, p: r.pts, ok: r.ok ? 1 : 0, a: r.a === '' || r.a == null ? 0 : 1, s: Math.round((tq && tq[i]) || 0) }))
    };
  }
  function push(hist, e) { hist.push(e); if (hist.length > HIST_MAX) hist.splice(0, hist.length - HIST_MAX); return hist; }
  /* the last n mocks of one contest grade (any length), newest last */
  const recent = (hist, g, n) => (hist || []).filter(e => e && e.g === g).slice(-(n || LAST));

  function skills(entries) {
    const by = {};
    entries.forEach(e => e.q.forEach(r => {
      const s = (by[r.t] = by[r.t] || { id: r.t, n: 0, ok: 0, pts: 0, got: 0, sec: 0, blank: 0 });
      s.n++; s.ok += r.ok; s.pts += r.p; s.got += r.ok ? r.p : 0; s.sec += r.s || 0; if (!r.a) s.blank++;
    }));
    return Object.values(by).map(s => Object.assign(s, { acc: s.ok / s.n, lost: s.pts - s.got, avg: s.sec / s.n }))
      .sort((a, b) => a.acc - b.acc || b.lost - a.lost || b.n - a.n);
  }
  function tiers(entries) {
    const by = {};
    entries.forEach(e => e.q.forEach(r => { const t = (by[r.p] = by[r.p] || { p: r.p, n: 0, ok: 0 }); t.n++; t.ok += r.ok; }));
    const out = Object.values(by).sort((a, b) => a.p - b.p);
    return out.length > 1 ? out : [];
  }
  function trend(hist, g) {
    return (hist || []).filter(e => e && e.g === g && e.max).map(e => ({ d: e.d, k: e.k, pct: Math.round(100 * e.score / e.max), score: e.score, max: e.max }));
  }
  /* rows: skills() rows; ids: every topic id of the contest grade; T: id → topic. Weakest skills by points lost first; when fewer
     than three skills lost points, fill with skills that have not come up yet, then with the lowest accuracy among the rest. */
  function suggest(rows, ids, T, n) {
    n = n || 3;
    const out = [], has = id => out.some(x => x.id === id);
    rows.filter(r => r.ok < r.n && T(r.id)).sort((a, b) => b.lost - a.lost || a.acc - b.acc).forEach(r => {
      if (out.length >= n) return;
      out.push({ id: r.id, why: r.blank === r.n ? `Left blank ${r.n === 1 ? 'once' : r.n + ' times'}: practise a few so they feel familiar.` : `${r.ok} of ${r.n} right, ${r.lost} point${r.lost === 1 ? '' : 's'} missed.` });
    });
    ids.filter(id => T(id) && !rows.some(r => r.id === id)).forEach(id => { if (out.length < n && !has(id)) out.push({ id, why: 'Has not come up in your recent mocks yet.' }); });
    rows.slice().sort((a, b) => a.acc - b.acc).forEach(r => { if (out.length < n && !has(r.id) && T(r.id)) out.push({ id: r.id, why: `${r.ok} of ${r.n} right. Keep it sharp with harder problems.` }); });
    return out;
  }
  /* slow: well above this mock's average time per question (at least 1.75× and a minute); rushed: a wrong answer given in under
     a third of the average. Only questions that were looked at count (s > 0). */
  function timeInsight(e) {
    const seen = e.q.map((r, i) => Object.assign({ i }, r)).filter(r => r.s > 0);
    if (!seen.length) return null;
    const avg = seen.reduce((s, r) => s + r.s, 0) / seen.length;
    const slow = seen.filter(r => r.s >= Math.max(60, 1.75 * avg)).sort((a, b) => b.s - a.s).slice(0, 3);
    const rushed = seen.filter(r => r.a && !r.ok && r.s < avg / 3 && r.s < 60).slice(0, 3);
    const sk = skills([e]).filter(s => s.sec > 0).sort((a, b) => b.avg - a.avg);
    const share = e.secs ? Math.round(100 * slow.reduce((s, r) => s + r.s, 0) / e.secs) : 0;
    return { avg, slow, rushed, slowSkill: sk[0] || null, share };
  }

  root.MP = root.MP || {};
  root.MP.MSTAT = { entry, push, recent, skills, tiers, trend, suggest, timeInsight, HIST_MAX, LAST };
})(typeof window !== 'undefined' ? window : globalThis);
