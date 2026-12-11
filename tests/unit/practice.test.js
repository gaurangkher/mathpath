/* The question session engine (src/features/practice.js) without a browser: a practice round from start to stars, adaptive
   levels, tries per level, misconceptions, the review list, hints and the result summary. */
import { test } from 'node:test';
import { ok, eq } from './helpers.js';
import { withLearner } from './fixtures.js';
import { me } from '../../src/state/store.js';
import { startQuiz, startReview, session, current, beginQuestion, answer, advance, finishQuiz, finishReview, keyInput, hintStep, ladderStep, nextIsSolution, settle } from '../../src/features/practice.js';
import { revAll, revDue } from '../../src/features/review.js';
import { today } from '../../src/features/time.js';

const play = (right) => { beginQuestion(); const q = current(); return answer(right ? q.a : wrongOf(q)); };
const wrongOf = q => (q.c ? q.c.find(c => c !== q.a) : String(Number(q.a) + 1));

test('a practice round: 10 questions, stars from first-try points, progress saved', () => {
  withLearner();
  ok(!startQuiz('nope', 2), 'an unknown topic does not start');
  ok(startQuiz('g1_5', 2), 'starts');
  const Z = session();
  eq([Z.n, Z.l, Z.cur, Z.qs.length], [10, 2, 2, 1], 'round of 10 at Medium, first question drawn');
  for (let i = 0; i < 10; i++) { const r = play(true); ok(r.ok && r.first && r.done, 'right first time'); eq(advance(), i < 9 ? 'next' : 'quiz', 'advance'); }
  const res = finishQuiz();
  ok(res.score >= 9 && res.stars === 3, 'all right: 3 stars');
  eq([me().prog.g1_5.best, me().prog.g1_5.att], [3, 1], 'progress saved');
  ok(res.gr && res.gr.gain >= 3, 'the garden grew');
  ok((me().seen.g1_5 || []).length > 0, 'recent facts remembered');
  ok(me().log.length === 1 && me().log[0].k === 'p', 'round logged for the dashboard');
});

test('adaptive level: two right in a row step up, two misses step down', () => {
  withLearner();
  startQuiz('g1_5', 2);
  play(true); settleNext(); play(true);
  eq(session().cur, 3, 'two first-try answers in a row: Hard');
  advance(); play(false); play(false); /* Hard has 1 try: the first miss locks */
  advance(); play(false);
  eq(session().cur, 2, 'two misses in a row: back to Medium');
  function settleNext() { advance(); }
});

test('tries per level, misconception messages and the review list', () => {
  withLearner();
  startQuiz('g2_8', 1);
  beginQuestion();
  const q = current();
  eq(session().max, 3, 'Easy: 3 tries');
  const r1 = answer(wrongOf(q));
  ok(!r1.ok && !r1.done, 'first miss at Easy is not final');
  ok(session().tries === 1 && session().input === '', 'tries counted, typed input cleared');
  answer(wrongOf(q)); const r3 = answer(q.c ? q.c.filter(c => c !== q.a)[1] || wrongOf(q) : String(Number(q.a) + 2));
  ok(r3.done || session().locked, 'out of tries (or choices): locked');
  ok(revAll().some(r => r.topic === 'g2_8'), 'missed question goes to the review list');
  eq(revDue().length, 0, 'not due until tomorrow');
});

test('a fix on a later try counts as a fix, not a first-try point', () => {
  withLearner();
  startQuiz('g1_5', 2);
  beginQuestion(); const q = current();
  answer(wrongOf(q)); const r = answer(q.a);
  ok(r.ok && !r.first, 'right on the second try');
  eq([session().fix, session().score], [1, 0], 'fix counted, no point');
});

test('review round: due items come back; two right reviews retire an item', () => {
  withLearner();
  me().rev = { 'g1_5#0': { topic: 'g1_5', gen: 0, lv: 2, step: 0, ok: 1, due: today() - 1, misses: 1 } };
  ok(startReview(), 'starts with a due item');
  eq(session().n, 1, 'one question');
  play(true);
  eq(advance(), 'review', 'round over');
  const r = finishReview();
  eq([r.ok, r.retired, revAll().length], [1, 1, 0], 'second right review retires it');
  me().rev = {};
  ok(!startReview(), 'nothing due: no round');
});

test('typed answers, staged hints and the contest hint ladder', () => {
  withLearner();
  startQuiz('g1_5', 1); beginQuestion();
  keyInput('1'); keyInput('2'); keyInput('del'); keyInput('3');
  eq(session().input, '13', 'digits and delete');
  eq(keyInput('enter'), '13', 'enter gives the value');
  for (let i = 0; i < 10; i++) keyInput('9');
  eq(session().input.length, 8, 'at most 8 characters');
  session().qs[session().i] = Object.assign({}, current(), { h: ['a', 'b', 'c'] });
  eq([hintStep(), hintStep(), hintStep(), hintStep()], [1, 2, 3, 3], 'staged hints stop at the last stage');
  session().hs = 0;
  eq([ladderStep(), ladderStep()], [1, 2], 'nudge, strategy');
  ok(nextIsSolution(), 'the next step is the full solution');
  ladderStep();
  ok(session().sol, 'opening the full solution before answering is remembered');
  const q = current(); const r = answer(q.a);
  ok(r.ok && !r.first, 'a question answered after the full solution does not count for stars');
});

test('settle in a play mode never changes the level', () => {
  withLearner();
  startQuiz('g1_5', 2);
  session().story = { ch: [] };
  settle(true); settle(true); settle(true);
  eq([session().cur, session().score], [2, 3], 'story rounds count right answers only');
});
