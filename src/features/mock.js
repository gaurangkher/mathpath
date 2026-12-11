/* Mock contests: a timed set of contest-style questions (MPA-26, MPA-27). The session M holds the questions, the answers
   typed so far, the seconds each question was on screen (tq) and the time limit. The countdown on screen is drawn by
   src/ui/views/mock.js; this module only keeps the state and grades the mock. */
import { gradeOf, makeSet, topicsOf } from '../content/index.js';
import * as MSTAT from '../core/mockstats.js';
import { growRound } from './garden.js';
import { logMis, misOf } from './misconceptions.js';
import { logRound } from './rounds.js';
import { seedNow } from './time.js';
import { anStart } from './usage.js';
import { me, save } from '../state/store.js';

let M = null;
const mock = () => M;
/* points for question i: the grade's point tiers spread over the mock (3, 4 and 5 points for Math Kangaroo) */
const ptsOf = i => { const p = M.g.mock.pts; return p.length === 1 ? p[0] : p[Math.min(p.length - 1, Math.floor(i * p.length / M.qs.length))]; };
/* returns false when gid is not a contest grade */
function startMock(gid, kind) {
  const g = gradeOf(gid); if (!g || !g.contest) return false;
  const cfg = g.mock[kind] || g.mock.full, ids = topicsOf(gid).map(t => t.id);
  M = { g, kind: g.mock[kind] ? kind : 'full', cfg, qs: makeSet(ids, cfg.n, seedNow(), 4), i: 0, t0: Date.now(), limit: cfg.min * 60, confirm: false, timer: null };
  M.ans = M.qs.map(() => ''); M.tq = M.qs.map(() => 0); M.on = null;
  anStart('m');
  return true;
}
/* seconds left (negative once the time is over) */
const mockLeft = () => M.limit - (Date.now() - M.t0) / 1000;
/* MPA-26: seconds each question was on screen, for the "where the time went" insight */
function mockClock(stop) {
  const now = Date.now();
  if (M.on) M.tq[M.on.i] += (now - M.on.t) / 1000;
  M.on = stop ? null : { i: M.i, t: now };
}
const mockGo = i => { M.i = Math.max(0, Math.min(M.qs.length - 1, i)); };
/* a choice: pressing the chosen one again clears it */
const mockChoose = v => { M.ans[M.i] = M.ans[M.i] === v ? '' : v; };
const mockType = v => { M.ans[M.i] = v; };
const mockConfirm = on => { M.confirm = on; };
/* hand the mock in: score, best per grade and kind, misconceptions, the round log, the skills history and garden growth */
function gradeMock() {
  mockClock(true);
  const g = M.g, secs = Math.round((Date.now() - M.t0) / 1000);
  const res = M.qs.map((q, i) => { const a = M.ans[i]; return { q, a, pts: ptsOf(i), ok: a !== '' && (q.c ? String(a) === q.a : Number(a) === Number(q.a)) }; });
  const score = res.reduce((s, r) => s + (r.ok ? r.pts : 0), 0), max = res.reduce((s, r) => s + r.pts, 0), correct = res.filter(r => r.ok).length;
  const p = me(); p.mock = p.mock || {}; const key = g.id + ':' + M.kind, prev = p.mock[key];
  if (!prev || score / max >= prev.score / prev.max) p.mock[key] = { score, max, correct, n: res.length, secs, date: Date.now() };
  res.forEach(r => { r.hit = r.ok ? null : misOf(r.q, r.a); if (r.hit) logMis(r.q, r.hit); });
  const hit = logRound('m', res.map(r => r.q), res.map(r => r.ok), secs);
  const entry = MSTAT.entry(g.id, M.kind, res, secs, M.limit, M.tq);
  p.mocks = MSTAT.push(p.mocks || [], entry);
  save();
  return { g, kind: M.kind, cfg: M.cfg, res, score, max, correct, secs, hit, entry, gr: growRound(0) };
}

export { gradeMock, mock, mockChoose, mockClock, mockConfirm, mockGo, mockLeft, mockType, ptsOf, startMock };
