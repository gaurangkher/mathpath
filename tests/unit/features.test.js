/* App features without a browser (src/features): worksheets and their codes, the grown-up PIN, the garden, the placement
   staircase, reported questions, the contest plan form, mock grading, learners and settings. */
import { test } from 'node:test';
import { ok, eq } from './helpers.js';
import { withLearner } from './fixtures.js';
import { store, me } from '../../src/state/store.js';
import { W, wsCode, parseCode, applyCode, sheetQuestions, wsFromQuery, wsSet, missLink, hasSheet } from '../../src/features/worksheet.js';
import { gateState, setPin, enterPin, adultOk, forgotPin, resetPin, lockGate, changePin } from '../../src/features/gate.js';
import { gardenItems, gardenNext, growRound, gardenOf } from '../../src/features/garden.js';
import { placeStatus, placeNext, PG } from '../../src/features/placement.js';
import { reportQuestion, alreadyReported, reportsText, REP_MAX } from '../../src/features/reports.js';
import { startQuiz, beginQuestion } from '../../src/features/practice.js';
import { planDraft, planField, planMake, planReady, cplan, planRemove } from '../../src/features/contest-plan.js';
import { startMock, mockChoose, mockGo, gradeMock, mock } from '../../src/features/mock.js';
import { addLearner, pickLearner, resetLearner, lvStars, setLevel, myLv } from '../../src/features/learner.js';
import { readOn, setReadMode, setA11y, a11y } from '../../src/features/settings.js';
import { setGoal } from '../../src/features/goals.js';
import { today } from '../../src/features/time.js';
import * as PLAN from '../../src/core/plan.js';

test('worksheet codes: a code reproduces the same sheet and key', () => {
  withLearner();
  wsFromQuery(new URLSearchParams('t=g2_8&l=3'));
  ok(hasSheet() && W.g === '2' && W.l === 3, 'a topic link fills the form');
  const code = wsCode(), qs = sheetQuestions().map(q => q.t + '=' + q.a);
  W.seed = 12345; W.ids = ['k1'];
  ok(applyCode(code) && W.ids[0] === 'g2_8', 'the code is applied');
  eq(sheetQuestions().map(q => q.t + '=' + q.a), qs, 'same questions and answers');
  ok(!applyCode('2-c-zz-nope') && /not recognised/.test(W.err), 'an unknown topic is refused');
  eq(parseCode('2-c-1a-k1-g1_1'), null, 'topics from two grades are refused');
  eq(parseCode('4-c-1a-g2_8.1-g2_9.0').mix, [{ topic: 'g2_8', gen: 1 }, { topic: 'g2_9', gen: 0 }], 'question-type (mistake) codes');
  ok(/^#\/w\?c=4-c-/.test(missLink([{ topic: 'g2_8', gen: 1 }], 4)), 'mistake worksheet link');
  eq(wsSet('g', { value: '3' }), 'draw', 'changing the grade redraws the form');
  ok(!hasSheet(), 'and clears the topics');
});

test('grown-up PIN: set, enter, forget and reset', () => {
  withLearner();
  lockGate();
  eq(gateState().mode, 'set', 'no PIN yet');
  eq(setPin('12', '12'), 'Use exactly 4 digits.', 'four digits');
  eq(setPin('1234', '1235'), 'The two PINs do not match. Try again.', 'must match');
  eq(setPin('1234', '1234'), '', 'PIN saved');
  ok(adultOk() && store.pin && store.pin !== '1234', 'unlocked; only a hash is stored');
  lockGate();
  eq([gateState().mode, enterPin('0000'), adultOk()], ['enter', 'That PIN is not right.', false], 'wrong PIN');
  eq([enterPin('1234'), adultOk()], ['', true], 'right PIN');
  forgotPin();
  const g = gateState();
  ok(g.mode === 'forgot' && /^\d+ × \d+$/.test(g.q.t), 'forgot: a multiplication to answer');
  eq(resetPin(g.q.a + 1), 'Not quite. Here is a new one.', 'wrong answer');
  eq(resetPin(gateState().q.a), '', 'right answer clears the PIN');
  eq(gateState().mode, 'set', 'choose a new one');
  setPin('4321', '4321'); changePin();
  ok(!store.pin && !adultOk(), 'change PIN clears it and locks');
});

test('garden: effort grows it, it never shrinks, bonus plants after the list', () => {
  withLearner();
  const g1 = growRound(2);
  eq([g1.gain, g1.parts.map(p => p[1])], [7, [3, 2, 2]], 'a round, two fixes and the first day');
  const g2 = growRound(0);
  eq(g2.gain, 3, 'same day: only the round');
  eq(gardenOf(me()).pts, 10, 'points add up');
  eq(gardenItems(10).map(x => x.name), ['Sprout', 'Tulip', 'Sunflower'], 'plants unlocked by points');
  eq(gardenNext(10).name, 'Ladybug', 'next plant');
  eq(gardenItems(470 + 120).slice(-2).map(x => x.name), ['Hibiscus', 'Rose'], 'bonus plants every 60 points past the list');
});

test('placement staircase: block results and where to go next', () => {
  const P = (gi, res) => ({ gi, res });
  eq([placeStatus(P(2, { 2: [1, 1, 1] }), 2), placeStatus(P(2, { 2: [0, 0, 0] }), 2), placeStatus(P(2, { 2: [1, 1, 0] }), 2), placeStatus(P(2, { 2: [1, 0, 0] }), 2)], ['P', 'F', 'p', 'f'], 'pass, fail and tentative');
  eq(placeStatus(P(2, { 2: [1, 1, 0, 1, 0, 1] }), 2), 'P', 'two blocks: 4 of 6 passes');
  eq(placeNext(P(2, { 2: [1, 1, 1] })), 3, 'firm pass: up a grade');
  eq(placeNext(P(2, { 2: [0, 0, 0] })), 1, 'firm fail: down a grade');
  eq(placeNext(P(2, { 1: [1, 1, 1], 2: [0, 0, 0] })), -1, 'firm pass right below a firm fail: done');
  eq(placeNext(P(2, { 1: [1, 1, 1], 2: [1, 0, 0] })), 2, 'tentative at the boundary: check again');
  eq(placeNext(P(PG.length - 1, { 5: [1, 1, 1] })), -1, 'firm pass in Grade 5: done');
});

test('reported questions: kept on the device, one per question, at most REP_MAX', () => {
  withLearner();
  startQuiz('g1_5', 2); beginQuestion();
  ok(!alreadyReported() && reportQuestion('answer', '  looks off  '), 'reported');
  ok(alreadyReported(), 'the same question is not reported twice');
  const r = store.reports[0];
  eq([r.topic, r.why, r.note, typeof r.t], ['g1_5', 'answer', 'looks off', 'string'], 'what is stored (no learner name)');
  ok(!JSON.stringify(r).includes('Mia'), 'nothing about the learner');
  ok(/Reason: The answer looks wrong · Note: looks off/.test(reportsText()), 'copyable text');
  for (let i = 0; i < REP_MAX + 5; i++) store.reports.push(r);
  reportQuestion('other', '');
  ok(store.reports.length === REP_MAX, 'the list is capped');
});

test('contest plan form: a plan is only made for a checked, future date', () => {
  withLearner();
  const d = planDraft();
  eq([d.c, d.g, d.ok], ['mk', 'KA34', false], 'defaults');
  planField('Date', { value: PLAN.ymd(today() + 60) });
  ok(!planReady(d), 'not until the date is ticked as checked');
  ok(!planMake() && /Tick the box/.test(d.err), 'making it anyway explains why not');
  planField('Ok', { checked: true });
  ok(planReady(d) && planMake(), 'plan made');
  ok(cplan() && cplan().weeks.length > 0 && cplan().g === 'KA34', 'saved on the learner');
  planRemove();
  ok(!cplan(), 'removed');
  planField('Date', { value: PLAN.ymd(today() - 1) }); planField('Ok', { checked: true });
  ok(!planMake() && /passed/.test(planDraft().err), 'a past date is refused');
});

test('mock contest: points per tier, best kept, skills history saved', () => {
  withLearner();
  ok(!startMock('3', 'full'), 'only contest grades have mocks');
  ok(startMock('KA34', 'mini'), 'mini mock');
  const M = mock();
  M.qs.forEach((q, i) => { mockGo(i); if (q.c) mockChoose(q.a); else M.ans[i] = q.a; });
  mockGo(0); if (M.qs[0].c) { mockChoose(M.qs[0].a); eq(M.ans[0], '', 'choosing the same answer again clears it'); mockChoose(M.qs[0].a); }
  const r = gradeMock();
  ok(r.correct === r.res.length && r.score === r.max, 'all right: full points');
  ok(me().mock['KA34:mini'].score === r.score && me().mocks.length === 1, 'best and history saved');
});

test('learners: add, switch, level, reset keeps the name', () => {
  withLearner('Mia');
  addLearner('  Ben  ', '🐼');
  eq([store.current, Object.keys(store.profiles)], ['Ben', ['Mia', 'Ben']], 'added and current');
  ok(!addLearner('   '), 'a blank name is refused');
  pickLearner('Mia');
  setLevel('3'); eq(myLv(), 3, 'level saved');
  me().prog.k1 = { best: 2, att: 3, lvs: { 1: 2 } };
  eq([lvStars('k1', 1), lvStars('k1', 2)], [2, 0], 'stars per level');
  me().prog.k2 = { best: 3, att: 1 };
  eq(lvStars('k2', 2), 3, 'progress from before levels counts as Medium');
  setGoal(2); resetLearner();
  eq([me().name, me().prog, me().goal.n, me().goal.met], ['Mia', {}, 2, []], 'reset clears progress, keeps the name and goal setting');
});

test('device settings: read-aloud and display options', () => {
  withLearner();
  ok(readOn({ g: 'K' }) && !readOn({ g: '3' }), 'auto: Kindergarten and Grade 1');
  setReadMode('on'); ok(readOn({ g: '3' }), 'on: every grade');
  setReadMode('off'); ok(!readOn({ g: 'K' }), 'off');
  setA11y('size', 'lg'); setA11y('contrast', 'high'); setA11y('size', '');
  eq(a11y(), { contrast: 'high' }, 'empty values are removed');
});
