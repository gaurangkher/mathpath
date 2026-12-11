/* usage counts (MPA-33): nothing counted unless opted in, weekly buckets, 26 weeks kept, no names or free text in the summary, strict validate(), merge and weekly report */
import { test } from 'node:test';
import { ok, eq } from './helpers.js';
import * as AN from '../../src/core/analytics.js';

test('analytics', () => {
  const D0 = 20437; /* 2025-12-15, a Monday */
  eq(AN.iso(AN.week(D0)), '2025-12-15', 'a Monday starts its own week');
  eq(AN.iso(AN.week(D0 + 6)), '2025-12-15', 'Sunday belongs to the week that started on Monday');
  eq(AN.iso(AN.week(D0 + 7)), '2025-12-22', 'next Monday starts a new week');
  const off = AN.start(false, D0);
  ok(!AN.ev(off, D0, 'start', { k: 'p', l: 2 }) && !Object.keys(off.wk).length, 'nothing is counted unless a grown-up opted in');
  ok(!AN.ev(undefined, D0, 'start', { k: 'p' }), 'no state: nothing counted');
  const a = AN.start(true, D0);
  AN.ev(a, D0, 'start', { k: 'p', l: 3 }); AN.ev(a, D0, 'start', { k: 'p', l: 3 }); AN.ev(a, D0, 'start', { k: 'm' });
  AN.ev(a, D0, 'quit', { k: 'p', i: 4 }); AN.ev(a, D0, 'quit', { k: 'p', i: 40 });
  AN.ev(a, D0, 'finish', { k: 'p', first: true, act: true, ret: false });
  AN.ev(a, D0 + 1, 'done', { t: 'g2_8', r: 4, days: 2 });
  AN.ev(a, D0 + 1, 'outcome', { l: 2, n: 1, ok: 6, q: 10 }); AN.ev(a, D0 + 1, 'outcome', { l: 2, n: 9, ok: 15, q: 10 });
  AN.ev(a, D0, 'inst', { what: 'ask' });
  ok(!AN.ev(a, D0, 'done', { t: 'Mia’s secret', r: 1 }), 'only curriculum-style topic ids are kept');
  ok(!AN.ev(a, D0, 'quit', { k: 'zzz', i: 1 }) && !AN.ev(a, D0, 'nope', {}), 'unknown kinds and events are refused');
  const b = a.wk[AN.week(D0)];
  eq([b.st.p, b.st.m, b.lv[3], b.fin.p, b.first, b.act], [2, 1, 2, 1, 1, 1], 'start, level, finish, first round and active learner counted');
  eq(b.quit.p, [0, 0, 0, 0, 1, 0, 0, 0, 0, 1], 'drop-off by question, late quits in the last bucket');
  eq([b.done.g2_8, b.t3r[3], b.t3d[1]], [1, 1, 1], 'topic completion with rounds (4–5) and days (1–3) to 3 stars');
  eq([b.oc[2][1], b.oc[2][6]], [[6, 10], [10, 10]], 'accuracy by attempt; repeats past 6 go together; right never above asked');
  /* per-learner weekly activity */
  const lp = {};
  eq(AN.seen(lp, D0), { act: true, ret: false }, 'first round of the week');
  eq(AN.seen(lp, D0 + 2), { act: false, ret: false }, 'same week: not counted again');
  eq(AN.seen(lp, D0 + 8), { act: true, ret: true }, 'active the week before: returning');
  /* only the last 26 weeks are kept */
  const old = AN.start(true, D0);
  for (let w = 0; w < 30; w++) AN.ev(old, D0 + 7 * w, 'start', { k: 'r' });
  ok(Object.keys(old.wk).length === AN.KEEP_WEEKS && !old.wk[D0] && old.wk[D0 + 7 * 29], 'keeps the last 26 weeks');
  /* the summary has no names, no free text and no identifiers */
  const store = { profiles: { Mia: { name: 'Mia', av: '🦊', prog: {} } }, an: a };
  const sum = AN.summary(a, D0 + 1, Object.keys(store.profiles).length), txt = JSON.stringify(sum);
  ok(!/Mia|🦊|"since"|"on"/.test(txt), 'summary holds no learner names, avatars or settings');
  eq([sum.kind, sum.week, sum.learners, Object.keys(sum.weeks)], ['mathpath-usage', '2025-12-15', 1, ['2025-12-15']], 'summary header');
  const strs = []; JSON.stringify(sum, (k, v) => { if (typeof v === 'string') strs.push(v); return v; });
  ok(strs.every(v => /^(MathPath|mathpath-usage|\d{4}-\d{2}-\d{2})$/.test(v)), 'the only string values are the app name, kind and week dates');
  /* the dashboard reads summaries strictly */
  const v = AN.validate(txt);
  ok(v.ok && v.sum.weeks['2025-12-15'].st.p === 2, 'a summary round-trips through validate()');
  const evil = JSON.parse(txt); evil.weeks['2025-12-15'].note = 'Mia lives at …'; evil.weeks['2025-12-15'].done['Mia Smith'] = 3; evil.weeks['2025-12-15'].st.p = -5; evil.name = 'Mia';
  evil.weeks['2025-12-16'] = { st: { p: 1 } }; evil.weeks.__proto__ = { x: 1 };
  const ve = AN.validate(JSON.stringify(evil)), vt = JSON.stringify(ve.sum);
  ok(ve.ok && !/Mia|note|lives/.test(vt) && ve.sum.weeks['2025-12-15'].st.p === 0 && !ve.sum.weeks['2025-12-16'], 'validate() drops unknown fields, free text, bad ids, negative counts and non-Monday weeks');
  ok(!AN.validate('{"kind":"mathpath-backup"}').ok && !AN.validate('nope').ok && !AN.validate(JSON.stringify({ kind: 'mathpath-usage', weeks: {} })).ok, 'validate() refuses other files');
  /* merging devices and the weekly report */
  const a2 = AN.start(true, D0); AN.ev(a2, D0, 'start', { k: 'p', l: 1 }); AN.ev(a2, D0, 'finish', { k: 'p', act: true, ret: true }); AN.ev(a2, D0 + 7, 'start', { k: 'm' }); AN.ev(a2, D0 + 7, 'finish', { k: 'm', act: true });
  const m = AN.merge([v.sum, AN.validate(JSON.stringify(AN.summary(a2, D0 + 7, 2))).sum]);
  eq([m.devices, m.learners, Object.keys(m.weeks).sort()], [2, 3, ['2025-12-15', '2025-12-22']], 'merge adds devices and weeks');
  const r = AN.report(m);
  eq(r.rows.map(x => [x.week, x.started, x.finished, x.act, x.ret]), [['2025-12-15', 4, 2, 2, 1], ['2025-12-22', 1, 1, 1, 0]], 'weekly rows');
  eq([r.rows[0].mockRate, r.rows[1].mockRate, r.lvMix], [0, 1, [1, 0, 2]], 'mock completion rate and level mix');
  eq([r.acc[1][0].acc, r.acc[1][5].acc, r.acc[0][0]], [.6, 1, null], 'accuracy by attempt number per level');
  eq(r.topDone, [['g2_8', 1]], 'topics completed');
  eq(AN.report(m, '2025-12-22').rows.length, 1, 'report for a range of weeks');
});
