/* Read-only hooks for the browser tests (tests/e2e, MPA-31): the question on screen, the running mock, a way to solve or
   miss a hands-on question, and the content lists the tests loop over. Nothing in the app reads them. */
import { GRADES, IA_TOPICS, T } from '../content/index.js';
import * as LESSON from '../content/lessons.js';
import * as AN from '../core/analytics.js';
import { mock } from '../features/mock.js';
import { current } from '../features/practice.js';
import * as IA from './widgets/hands-on.js';

function installTestHooks() {
  window.MP = Object.assign(window.MP || {}, {
    _cur: () => current(),
    _mock: () => { const M = mock(); return M ? { i: M.i, q: M.qs[M.i], n: M.qs.length } : null; },
    _iaSolve: wrong => IA.solve(wrong),
    T, GRADES, IA_TOPICS, LESSONS: LESSON.LESSONS, IA, AN,
  });
}

export { installTestHooks };
