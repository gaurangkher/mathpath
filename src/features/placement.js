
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
import { T, makeOne, topic, topicsOf } from '../content/index.js';
import { prog } from './learner.js';
import { session, setSession } from './practice.js';
import { seedNow } from './time.js';
import { anFinish, anStart } from './usage.js';
import { me, save } from '../state/store.js';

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
  const Z = session(), P = Z.P, g = PG[P.gi], asked = P.asked[P.gi] = P.asked[P.gi] || [];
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
  setSession({ place: true, P: { gi, res: {}, asked: {} }, used: new Set(), t: topic(PROBE[PG[gi]][0]), l: 2, n: 3, qs: [], res: [], i: 0, score: 0, tries: 0, max: 1, input: '', locked: false, fix: 0, mis: [] });
  anStart('pl');
  session().qs.push(placeQ());
}
/* after each answer: record it, and once a block of 3 is done decide where to go next */
function placeSettle(ok) {
  const Z = session(), P = Z.P, q = Z.qs[Z.i];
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
  const Z = session(), missedIn = i => [...new Set(Z.qs.filter((q, k) => q.pg === i && Z.res[k] === false).map(q => q.topic))];
  const order = id => T.indexOf(topic(id));
  const picks = missedIn(gi).sort((a, b) => order(a) - order(b));
  if (gi > 0) missedIn(gi - 1).slice(0, 1).forEach(id => picks.push(id));
  topicsOf(PG[gi]).filter(t => !prog(t.id).best).forEach(t => picks.push(t.id));
  topicsOf(PG[gi]).forEach(t => picks.push(t.id));
  return { gi, topics: [...new Set(picks)].slice(0, 3) };
}
/* saves the result in profile.place and returns it */
function finishPlace() {
  const Z = session(), P = Z.P, r = placeResult(P), p = me(), right = Z.res.filter(Boolean).length;
  p.place = { date: Date.now(), grade: PG[r.gi], topics: r.topics, n: Z.n, right, log: Z.qs.map((q, k) => [q.topic, Z.res[k] ? 1 : 0]) };
  anFinish('pl');
  save();
  return p.place;
}
/* "I'll choose myself" */
function skipPlace() { me().place = Object.assign({}, me().place && me().place.grade ? me().place : {}, { skipped: Date.now() }); save(); }
/* per grade [right, asked] from a saved result's log, for the explanation on Home and the result screen */
function placeTally(pl) {
  const by = {}; (pl.log || []).forEach(([id, ok]) => { const t = topic(id); if (!t) return; const b = (by[t.g] = by[t.g] || [0, 0]); b[0] += ok; b[1]++; });
  return by;
}

export { PG, PLACE_MAX, finishPlace, placeNext, placeQ, placeSettle, placeStatus, placeTally, skipPlace, startPlace };
