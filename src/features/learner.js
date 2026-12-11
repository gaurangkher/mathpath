
/* Learners on this device and their levels and stars. Profiles live in store.profiles by name; store.current is the learner
   playing now. */
import * as HABIT from '../core/habit.js';
import { me, save, store } from '../state/store.js';

const AVS = ['🦊', '🐼', '🐯', '🐸', '🦄', '🐙', '🚀', '🦖'];
const prog = id => (me() && me().prog[id]) || { best: 0, att: 0 };
/* difficulty levels: Easy has hints and 3 tries, Medium has 2 tries, Hard has 1 try and no hints */
const LV = { 1: { name: 'Easy', ic: '🟢', tries: 3 }, 2: { name: 'Medium', ic: '🟡', tries: 2 }, 3: { name: 'Hard', ic: '🔴', tries: 1 } };
const myLv = () => (me() && me().lv) || 2;
/* progress saved before levels existed counts as Medium */
const lvStars = (id, l) => { const p = prog(id); return p.lvs ? (p.lvs[l] || 0) : (l === 2 ? p.best : 0); };

/* new learner (or an existing name picks that learner) */
function addLearner(name, av) {
  const n = String(name || '').trim().slice(0, 16); if (!n) return false;
  store.profiles[n] = store.profiles[n] || { name: n, av: av || AVS[0], prog: {} };
  store.current = n; save();
  return true;
}
function pickLearner(n) { store.current = n; save(); }
function setLevel(l) { me().lv = +l; save(); }
/* Grown-ups → Reset progress: everything earned and logged for this learner (the name, avatar and settings stay) */
function resetLearner() {
  const p = me();
  p.fbest = {}; p.prog = {}; p.rev = {}; p.mis = {}; p.seen = {}; p.garden = { pts: 0, day: 0 }; p.log = []; p.mocks = []; p.goal = { n: HABIT.goalN(p), met: [] }; p.resetAt = Date.now();
  save();
}

export { AVS, LV, addLearner, lvStars, myLv, pickLearner, prog, resetLearner, setLevel };
