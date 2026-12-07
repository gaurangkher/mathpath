/* MathPath parent dashboard maths (MPA-16). Pure functions over a learner's round log, so they can be tested in Node.

   Round log: profile.log = [{ d, k, sec, tp }, …], oldest first, at most LOG_MAX rounds.
     d    day number (local days since 1970, same as app.js today())
     k    'p' practice round, 'r' review round, 'm' mock contest
     sec  seconds spent on the round (capped so a round left open does not count as an hour of practice)
     tp   { topicId: { 1: [firstTryRight, asked], 2: […], 3: […] } }   counts per difficulty level

   summarize(log, today, days)  totals for the window ending today: time, rounds, questions, first-try accuracy, active days,
                                and per topic: questions, right, per level, highest level played
   strengths(sum, T) / gaps(sum, T, mis)  top 3 topics each, in plain language
   nextStep(…)                  one suggested action with a link                                                     */
(function (root) {
  'use strict';
  const LOG_MAX = 400, ROUND_CAP = 20 * 60, MIN_Q = 5;
  const LVN = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };

  /* one log entry from a finished round: qs (questions with .topic and .lv) and res (true = right on the first try) */
  function entry(kind, qs, res, sec, day) {
    const tp = {};
    qs.forEach((q, i) => {
      if (!q || !q.topic) return;
      const l = q.lv === 1 || q.lv === 3 ? q.lv : 2, t = (tp[q.topic] = tp[q.topic] || {}), c = (t[l] = t[l] || [0, 0]);
      c[1]++; if (res[i] === true) c[0]++;
    });
    return { d: day, k: kind, sec: Math.max(0, Math.min(ROUND_CAP, Math.round(sec || 0))), tp };
  }
  function push(log, e) { log.push(e); if (log.length > LOG_MAX) log.splice(0, log.length - LOG_MAX); return log; }

  function summarize(log, today, days) {
    const from = today - days + 1, s = { sec: 0, rounds: 0, q: 0, ok: 0, days: new Set(), topics: {} };
    (log || []).forEach(e => {
      if (!e || e.d < from || e.d > today) return;
      s.sec += e.sec || 0; s.rounds++; s.days.add(e.d);
      Object.entries(e.tp || {}).forEach(([id, lv]) => {
        const t = (s.topics[id] = s.topics[id] || { id, q: 0, ok: 0, lv: {}, top: 0, rounds: 0, last: 0 });
        t.rounds++; t.last = Math.max(t.last, e.d);
        Object.entries(lv).forEach(([l, [ok, n]]) => {
          t.q += n; t.ok += ok; s.q += n; s.ok += ok;
          const c = (t.lv[l] = t.lv[l] || [0, 0]); c[0] += ok; c[1] += n;
          if (n) t.top = Math.max(t.top, +l);
        });
      });
    });
    s.activeDays = s.days.size; delete s.days;
    s.min = Math.round(s.sec / 60);
    s.acc = s.q ? s.ok / s.q : null;
    return s;
  }
  const pct = x => Math.round(100 * x);
  /* the level a topic was mostly played at (most questions), ties toward the harder level */
  const mainLevel = t => +Object.entries(t.lv).sort((a, b) => b[1][1] - a[1][1] || b[0] - a[0])[0][0];

  function strengths(sum, T) {
    return Object.values(sum.topics).filter(t => t.q >= MIN_Q && t.ok / t.q >= .8 && T(t.id))
      .sort((a, b) => b.top - a.top || b.ok / b.q - a.ok / a.q || b.q - a.q).slice(0, 3)
      .map(t => ({ id: t.id, acc: t.ok / t.q, text: `${t.ok} of ${t.q} right on the first try, ${t.top > 1 ? `up to ${LVN[t.top]}` : 'on Easy'}.` }));
  }
  /* mis: profile.mis ({ id: { n, topics: { topicId: n } } }); MIS: grown-up wording for each misconception id */
  function gaps(sum, T, mis, MIS) {
    return Object.values(sum.topics).filter(t => t.q >= MIN_Q && t.ok / t.q < .7 && T(t.id))
      .sort((a, b) => a.ok / a.q - b.ok / b.q || b.q - a.q).slice(0, 3)
      .map(t => {
        const top = Object.entries(mis || {}).filter(([id, r]) => MIS[id] && r.topics && r.topics[t.id]).sort((a, b) => b[1].topics[t.id] - a[1].topics[t.id])[0];
        const l = mainLevel(t);
        return { id: t.id, acc: t.ok / t.q, level: l, text: `${t.ok} of ${t.q} right on the first try, mostly on ${LVN[l]}.`, mix: top ? MIS[top[0]] : null };
      });
  }
  /* one next action. o: { sum, gaps, strengths, reviewItems, reviewDue, lastTopic, nextTopic, T, firstTopic } */
  function nextStep(o) {
    const g = o.gaps[0];
    if (g) {
      const l = Math.max(1, g.level - 1), t = o.T(g.id);
      return { kind: 'practice', id: g.id, level: l, href: `#/q/${g.id}?l=${l}`, text: `Try ${t.name} on ${LVN[l]} together`, why: `It is the trickiest topic in the last 4 weeks (${pct(g.acc)}% right on the first try). ${l < g.level ? 'One level easier builds confidence before going back up.' : 'Easy has hints and three tries.'}` };
    }
    if (o.reviewItems >= 4) return { kind: 'worksheet', href: 'mistakes', text: 'Print a worksheet from mistakes', why: `${o.reviewItems} question types are waiting on the review list. A short paper sheet is a good change from the screen.` };
    if (o.reviewDue) return { kind: 'review', href: '#/r', text: 'Do today’s review round', why: `${o.reviewDue} missed question type${o.reviewDue > 1 ? 's are' : ' is'} due again today. Coming back to them helps them stick.` };
    if (!o.sum.q) {
      const t = o.lastTopic || o.firstTopic;
      return { kind: 'practice', id: t.id, level: 1, href: `#/t/${t.id}`, text: o.lastTopic ? `Pick up again with ${t.name}` : `Start with ${t.name}`, why: 'There is no practice this week yet. One 5-minute round is a great start.' };
    }
    const s = o.strengths[0], st = s && o.T(s.id), sum = s && o.sum.topics[s.id];
    if (st && sum && sum.top < 3) return { kind: 'practice', id: s.id, level: sum.top + 1, href: `#/q/${s.id}?l=${sum.top + 1}`, text: `Try ${st.name} on ${LVN[sum.top + 1]}`, why: `${pct(s.acc)}% right on the first try this week. Ready for the next level.` };
    if (o.nextTopic) return { kind: 'practice', id: o.nextTopic.id, level: 2, href: `#/t/${o.nextTopic.id}`, text: `Move on to ${o.nextTopic.name}`, why: 'This week went well. The next topic in the book builds on it.' };
    return { kind: 'print', href: '#/w', text: 'Print a mixed worksheet', why: 'Steady progress this week. A mixed sheet keeps earlier topics fresh.' };
  }

  /* grown-up PIN: stored as a salted hash, never as the digits */
  const pinHash = (pin, salt) => { let h = 2166136261; const s = salt + ':' + pin; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };

  root.MP = root.MP || {};
  root.MP.DASH = { entry, push, summarize, strengths, gaps, nextStep, mainLevel, pinHash, LOG_MAX, ROUND_CAP, MIN_Q };
})(typeof window !== 'undefined' ? window : globalThis);
