/* contest skills map, point tiers, trend, suggestions, time insight (MPA-26) */
import { test } from 'node:test';
import { ok, eq } from './helpers.js';
import * as MSTAT from '../../src/core/mockstats.js';

test('mockstats', () => {
  const T = id => /^ka34_\d$/.test(id) ? { id } : null;
  const mkRes = rows => rows.map(([t, pts, ok, a]) => ({ q: { topic: t }, pts, ok, a: a === undefined ? (ok ? '1' : '2') : a }));
  const e1 = MSTAT.entry('KA34', 'mini', mkRes([['ka34_1', 3, true], ['ka34_2', 3, false], ['ka34_1', 4, true], ['ka34_3', 4, false, ''], ['ka34_2', 5, false], ['ka34_1', 5, true]]), 900, 2100, [60, 300, 90, 0, 20, 120], 1000);
  eq([e1.score, e1.max], [12, 24], 'mock score');
  eq(e1.q.map(r => r.a), [1, 1, 1, 0, 1, 1], 'blank answers recorded');
  const sk = MSTAT.skills([e1]);
  eq(sk.map(s => [s.id, s.ok, s.n, s.lost]), [['ka34_2', 0, 2, 8], ['ka34_3', 0, 1, 4], ['ka34_1', 3, 3, 0]], 'skills weakest first');
  eq(MSTAT.tiers([e1]).map(t => [t.p, t.ok, t.n]), [[3, 1, 2], [4, 1, 2], [5, 1, 2]], 'point tiers');
  eq(MSTAT.tiers([{ q: [{ p: 1, ok: 1 }, { p: 1, ok: 0 }] }]), [], 'single tier (MOEMS) shows no tier split');
  const sg = MSTAT.suggest(sk, ['ka34_1', 'ka34_2', 'ka34_3', 'ka34_4'], T);
  eq(sg.map(x => x.id), ['ka34_2', 'ka34_3', 'ka34_4'], 'suggestions: points lost first, then unseen skills');
  ok(/blank/i.test(sg[1].why), 'blank-only skill says it was left blank');
  const ti = MSTAT.timeInsight(e1);
  eq(ti.slow.map(r => r.i), [1], 'slow question found');
  eq(ti.rushed.map(r => r.i), [4], 'rushed miss found');
  const e2 = Object.assign({}, e1, { d: 2000, score: 18 }), hist = MSTAT.push([], e1); MSTAT.push(hist, e2); MSTAT.push(hist, Object.assign({}, e1, { g: 'MO' }));
  eq(MSTAT.trend(hist, 'KA34').map(x => x.pct), [50, 75], 'trend per contest grade');
  eq(MSTAT.recent(hist, 'KA34').length, 2, 'recent filters by grade');
  const big = []; for (let i = 0; i < 70; i++) MSTAT.push(big, { g: 'KA12', q: [] });
  eq(big.length, MSTAT.HIST_MAX, 'history is capped');
});
