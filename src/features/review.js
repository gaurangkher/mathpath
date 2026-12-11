
/* ---------- spaced review (MPA-10) ----------
   A question missed in a practice round (not right on the first try) is logged per learner by topic + question type
   (generator index) and comes back in a Review round. Each correct review moves it up the gap ladder; two correct
   reviews in a row retire it, so the usual path is: miss → 1 day → 3 days → retired. A wrong review starts the
   ladder again. Stored in the learner profile in localStorage, so it works offline and survives app updates. */
import { topic } from '../content/index.js';
import { today } from './time.js';
import { me } from '../state/store.js';

const GAPS = [1, 3, 7], RETIRE_AFTER = 2, REVIEW_N = 10;
const revKey = q => q.topic + '#' + q.gen;
const revs = () => (me().rev = me().rev || {});
const revAll = () => (me() && me().rev ? Object.values(me().rev).filter(r => topic(r.topic)) : []);
const revDue = () => revAll().filter(r => r.due <= today());
function logMiss(q) {
  if (!(q.gen >= 0) || !topic(q.topic)) return;
  const k = revKey(q), old = revs()[k];
  revs()[k] = { topic: q.topic, gen: q.gen, lv: q.lv || 2, step: 0, ok: 0, due: today() + GAPS[0], misses: ((old && old.misses) || 0) + 1 };
}
/* returns true when the item retired */
function logReview(q, ok) {
  const k = revKey(q), r = revs()[k]; if (!r) return false;
  if (!ok) { r.ok = 0; r.step = 0; r.due = today() + GAPS[0]; return false; }
  r.ok++;
  if (r.ok >= RETIRE_AFTER) { delete revs()[k]; return true; }
  r.step = Math.min(r.step + 1, GAPS.length - 1); r.due = today() + GAPS[r.step];
  return false;
}

export { REVIEW_N, logMiss, logReview, revAll, revDue };
