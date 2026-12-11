
/* ---------- misconceptions (MPA-43) ----------
   Generators tag typical wrong answers (q.m). A tagged wrong answer gets a tailored message instead of the generic
   "look again", and is tallied per learner in profile.mis = { id: { n, last, topics: { topicId: n } } } for the
   Grown-ups page now and the parent dashboard / targeted worksheets later. */
import { MIS, mkey } from '../content/index.js';
import { me, save } from '../state/store.js';

const misOf = (q, v) => (q && q.m && v !== '' && v != null ? q.m[mkey(v)] || null : null);
function logMis(q, hit) {
  const p = me(); if (!p || !hit || !MIS[hit.id]) return;
  const t = (p.mis = p.mis || {}), r = (t[hit.id] = t[hit.id] || { n: 0, topics: {} });
  r.n++; r.last = Date.now(); if (q.topic) r.topics[q.topic] = (r.topics[q.topic] || 0) + 1;
  save();
}

export { logMis, misOf };
