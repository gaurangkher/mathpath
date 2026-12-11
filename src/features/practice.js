/* The question session engine: practice rounds, review rounds, and the shared steps every round type uses (placement
   check, story adventure and fact game build their own session object and then run through the same functions).

   No DOM and no HTML here. The practice screen (src/ui/views/practice.js) calls these functions and draws what they return.

   Session object Z (one at a time):
     t topic · l chosen level · n questions · qs questions so far · res first-try results · i current index
     score · tries · max tries for this question · input (keypad digits) · locked (answered) · fix (mistakes fixed later)
     mis (misconceptions hit this round) · hs (hint stage shown) · sol (full contest solution opened) · wk (worked example)
     practice only: cur level now, up / down streaks, pools per level, used fact keys, ans answer counts
     flags for the other round types: review, place (+ P), story, facts */
import { makeOne, makeSet, mkey, topic, topicsOf } from '../content/index.js';
import { check as handsOnCheck } from '../content/packs/hands-on.js';
import * as WK from '../content/worked.js';
import { growRound } from './garden.js';
import { LV, myLv } from './learner.js';
import { logMis, misOf } from './misconceptions.js';
import { placeQ, placeSettle } from './placement.js';
import { REVIEW_N, logMiss, logReview, revAll, revDue } from './review.js';
import { logRound } from './rounds.js';
import { seedNow, today } from './time.js';
import { anEv, anStart } from './usage.js';
import { roundMisses } from './worksheet.js';
import { me, save } from '../state/store.js';

let Z = null;
const session = () => Z;
const setSession = z => { Z = z; };
/* the question on screen */
const current = () => (Z && Z.qs ? Z.qs[Z.i] : null);
const freshRound = extra => Object.assign({ res: [], i: 0, score: 0, tries: 0, input: '', locked: false, fix: 0, mis: [], t0: Date.now() }, extra);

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

/* ---------- practice rounds ----------
   MPA-9 adaptive difficulty: one question pool per level; the chosen level is only the starting point.
   2 first-try answers in a row step up one level, 2 misses in a row step down one level.
   MPA-45: pools skip facts this learner saw in their last few rounds of the topic, and are a little larger than the round
   so the round can still avoid repeats when it moves between levels. Returns false for an unknown topic. */
function startQuiz(id, l) {
  const t = topic(id); if (!t) return false;
  l = LV[l] ? l : myLv();
  if (me().lv !== l) { me().lv = l; save(); }
  const sd = seedNow(), avoid = recentSet(id), pools = { 1: makeSet([id], POOL, sd, 1, avoid), 2: makeSet([id], POOL, sd + 1, 2, avoid), 3: makeSet([id], POOL, sd + 2, 3, avoid) };
  Z = freshRound({ t, l, cur: l, up: 0, down: 0, pools, used: new Set(), ans: {}, n: 10, qs: [], max: LV[l].tries });
  anStart('p', l);
  Z.qs.push(drawQ());
  return true;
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

/* ---------- review rounds (MPA-10): the due items, shuffled, topics spread out. Returns false when nothing is due. ---------- */
function startReview() {
  const due = revDue().sort((a, b) => a.due - b.due).slice(0, REVIEW_N);
  if (!due.length) return false;
  for (let i = due.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [due[i], due[j]] = [due[j], due[i]]; }
  /* spread topics out so the same topic is not shown twice in a row when avoidable */
  for (let i = 1; i < due.length; i++) if (due[i].topic === due[i - 1].topic) { const j = due.findIndex((r, k) => k > i && r.topic !== due[i - 1].topic); if (j > 0) [due[i], due[j]] = [due[j], due[i]]; }
  const sd = seedNow(), used = new Set(), qs = due.map((r, k) => { const q = makeOne(r.topic, r.gen, sd + k, r.lv, used); if (q) (q.fk || []).forEach(x => used.add(x)); return q; }).filter(Boolean);
  if (!qs.length) return false;
  Z = freshRound({ review: true, t: topic(qs[0].topic), l: qs[0].lv, n: qs.length, qs, retired: 0, max: LV[qs[0].lv].tries });
  anStart('r');
  return true;
}

/* ---------- one question ---------- */
/* resets the per-question state before a question is shown; returns the level the question is shown at */
function beginQuestion() {
  const q = current(), ql = LV[q.lv] ? q.lv : Z.l;
  if (Z.review || Z.place || Z.facts) Z.t = topic(q.topic);
  Z.tries = 0; Z.locked = false; Z.input = ''; Z.max = Z.place ? 1 : LV[ql].tries; Z.hit = null; Z.hs = 0; Z.sol = false; Z.wk = null;
  return ql;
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
const isRight = (q, val) => (q.ia ? handsOnCheck(q, val) : q.c ? String(val) === q.a : (val !== '' && Number(val) === Number(q.a)));
/* an answer to the question on screen. Returns what happened, for the screen to show:
     ok · first (right on the first try, counts for stars) · hit (misconception matched) · done (the question is locked)
     staged (Easy: show the next staged hint) · ladder (contest: show the next hint step) */
function answer(val) {
  const q = current(), ok = isRight(q, val);
  if (ok) {
    const first = Z.tries === 0 && !Z.sol;
    Z.locked = true; settle(first); if (!first && Z.tries) Z.fix++;
    return { ok, first, hit: null, done: true };
  }
  Z.tries++;
  const hit = misOf(q, val);
  if (hit && !Z.place) { Z.hit = hit; logMis(q, hit); if (!Z.mis.some(h => h.id === hit.id)) Z.mis.push(hit); }
  const done = Z.tries >= Z.max || !!(q.c && q.c.length - Z.tries <= 1);
  if (done) { Z.locked = true; settle(false); return { ok, first: false, hit, done }; }
  Z.input = '';
  /* MPA-39: at Easy a wrong try reveals the next staged hint (objects → picture → number sentence) when the question has one.
     MPA-27: a wrong try on a contest question opens the next hint step (nudge, then strategy), never the full solution. */
  return { ok, first: false, hit, done, staged: !!(q.lv === 1 && q.h && Z.hs < q.h.length), ladder: !!(q.cl && (Z.hs || 0) < 2) };
}
const isLast = () => Z.i === Z.n - 1;
/* keypad and keyboard digits for typed answers (8 characters at most); returns the value to check on enter */
function keyInput(v) {
  if (v === 'del') Z.input = Z.input.slice(0, -1);
  else if (v === 'enter') return Z.input ? Z.input.replace(/\.$/, '') : null;
  else if (v === '.') { if (!Z.input.includes('.') && Z.input.length < 8) Z.input = (Z.input || '0') + '.'; }
  else if (Z.input.length < 8) Z.input += v;
  return null;
}

/* ---------- hints ----------
   MPA-39 staged hints (q.h): each 💡 press shows the next stage, from objects to a drawn model to the number sentence.
   MPA-27 contest hint ladder (q.cl): a nudge, then the strategy to use, then the full solution. Opening the full solution
   before answering means the question no longer counts toward stars. Both return the number of stages now shown. */
const hintStep = () => { const q = current(); Z.hs = Math.min(q.h.length, (Z.hs || 0) + 1); return Z.hs; };
const ladderStep = () => { Z.hs = Math.min(3, (Z.hs || 0) + 1); if (Z.hs === 3 && !Z.locked) Z.sol = true; return Z.hs; };
const nextIsSolution = () => (Z.hs || 0) === 2 && !Z.locked;

/* ---------- worked examples (MPA-12) ----------
   After a missed question (or one fixed on a later try), "Show me how" opens a worked example of the same question type with
   different numbers (src/content/worked.js). It fades with the level: Easy shows the objects and every step; Medium shows the
   drawn model and leaves the last step for the child ("Your turn"); Hard shows numbers only, one step at a time. Not in the
   placement check or contest questions (those have their own full solution). Each opening is counted per learner. */
const workedOffered = q => !Z.place && !q.cl;
/* opens the example (or returns null when there is none for this question) */
function openWorked() {
  const q = current(), w = WK.build(q, seedNow(), q.lv);
  if (!w) return null;
  w.shown = w.mode === 'all' ? w.steps.length : w.mode === 'last' ? w.steps.length - 1 : 1;
  Z.wk = w;
  const p = me(), u = (p.wk = p.wk || { n: 0, t: {} }); u.n++; u.t[q.topic] = (u.t[q.topic] || 0) + 1; u.last = Date.now(); save();
  return w;
}
const closeWorked = () => { Z.wk = null; };
/* shows one more step; returns the new step's text */
function workedMore() { const w = Z.wk; w.shown = Math.min(w.steps.length, w.shown + 1); return w.steps[w.shown - 1]; }

/* ---------- moving on ----------
   'next' when another question follows (already drawn), otherwise which round just ended: 'place' | 'review' | 'story' |
   'facts' | 'quiz' */
function advance() {
  if (Z.i < Z.n - 1) { Z.i++; if (!Z.review && Z.qs.length <= Z.i) Z.qs.push(Z.place ? placeQ() : drawQ()); return 'next'; }
  return Z.place ? 'place' : Z.review ? 'review' : Z.story ? 'story' : Z.facts ? 'facts' : 'quiz';
}

/* review round done: log it, grow the garden; the summary for the result screen */
function finishReview() {
  const hit = logRound('r', Z.qs, Z.res, (Date.now() - Z.t0) / 1000); save();
  const ok = Z.res.filter(Boolean).length, left = revDue().length, later = revAll().length - left;
  return { ok, n: Z.n, retired: Z.retired, left, later, hit, gr: growRound(Z.fix), mis: Z.mis };
}
/* practice round done: stars (3 for 9+ points, 2 for 7+, 1 for 5+), per-level best, usage counts, recent facts, the round log
   and garden growth. Returns the summary for the result screen. */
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
  const list = topicsOf(Z.t.g), next = list[list.findIndex(t => t.id === id) + 1];
  /* suggest starting next time where the round ended, otherwise the usual star-based nudge */
  const up = endL > Z.l ? endL : stars === 3 && Z.l < 3 ? Z.l + 1 : 0, down = endL < Z.l ? endL : stars <= 1 && Z.l > 1 ? Z.l - 1 : 0;
  const half = Z.qs.some((q, i) => Z.res[i] && q.lv < Z.l);
  return { t: Z.t, l: Z.l, score: s, stars, lvs, endL, path, half, up, down, next, hit, gr, mis: Z.mis, missed: roundMisses(), reviewDue: revDue().length };
}

export { advance, answer, beginQuestion, closeWorked, current, finishQuiz, finishReview, hintStep, isLast, keyInput, ladderStep, nextIsSolution, openWorked, recentSet, session, setSession, settle, startQuiz, startReview, workedMore, workedOffered };
