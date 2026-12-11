/* short lessons: 20 lessons, each for a real topic, 4–8 scenes, 30–90 seconds, every picture renders with a text alternative (MPA-20) */
import { test } from 'node:test';
import { ok, eq } from './helpers.js';
import { T as LT } from '../../src/content/index.js';
import * as LS from '../../src/content/lessons.js';
import { pic } from '../../src/content/visuals/lesson-parts.js';
import * as SAY from '../../src/core/speech-text.js';

test('lessons', () => {
  const lids = Object.keys(LS.LESSONS);
  ok(lids.length >= 20, `at least 20 lessons (${lids.length})`);
  eq(lids.filter(id => !LT.some(t => t.id === id)), [], 'every lesson belongs to a real topic');
  ok(['K', '1', '2', '3', '4', '5'].every(g => lids.some(id => LT.find(t => t.id === id).g === g)), 'every grade K–5 has a lesson');
  lids.forEach(id => {
    const L = LS.LESSONS[id], sec = LS.totalMs(id) / 1000, slow = LS.totalMs(id, .7) / 1000;
    ok(L.name && L.scenes.length >= 4 && L.scenes.length <= 8, `${id}: 4–8 scenes (${L.scenes.length})`);
    ok(sec >= 30 && sec <= 90, `${id}: 30–90 seconds at normal speed (${Math.round(sec)} s)`);
    ok(slow > sec, `${id}: slow read-aloud gives more time per scene`);
    L.scenes.forEach((sc, i) => {
      const h = pic(sc);
      ok(sc.cap && sc.cap.length <= 140, `${id} scene ${i + 1}: caption present and short`);
      ok(sc.pic.length && !/undefined|NaN|\[object|null/.test(h), `${id} scene ${i + 1}: picture renders (${h.slice(0, 80)})`);
      ok(/role="img"[^>]*aria-label="[^"]+"|aria-label="[^"]+"[^>]*role="img"/.test(h), `${id} scene ${i + 1}: picture has a text alternative`);
      ok(!/\{_\}|undefined/.test(SAY.text(sc.cap)), `${id} scene ${i + 1}: caption reads aloud cleanly`);
    });
  });
  ok(/3 fourths/.test(SAY.text(LS.LESSONS.g3_9.scenes[3].cap)), 'fractions in captions are read as words');
});
