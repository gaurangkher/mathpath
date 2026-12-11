/* hands-on question types: every generator × level gives a question its own answer scores, wrong answers do not (MPA-21) */
import { test } from 'node:test';
import { ok, eq } from './helpers.js';
import { T, makeOne, IA_TOPICS } from '../../src/content/index.js';
import * as IAM from '../../src/content/packs/hands-on.js';

test('hands-on', () => {
  eq(IA_TOPICS.length, 13, 'thirteen pilot topics (MPA-12 added K Topic 9 and G5 Topic 10)');
  /* MPA-12: number-line placement in every grade K–5 */
  eq(['K', '1', '2', '3', '4', '5'].filter(g => IA_TOPICS.some(id => { const t = T.find(x => x.id === id); return t.g === g && t.i.some(f => f.ia === 'nline'); })).length, 6, 'every grade K–5 has a number-line placement question');
  ok(IA_TOPICS.every(id => { const t = T.find(x => x.id === id); return t.i && t.i.length && t.i.every(f => f.ia && t.gens.includes(f)); }), 'pilot topics list their hands-on generators (topic.i)');
  let iaBad = [];
  const kinds = new Set();
  IA_TOPICS.forEach(id => {
    const t = T.find(x => x.id === id);
    t.i.forEach(f => [1, 2, 3].forEach(lv => {
      for (let s = 0; s < 40; s++) {
        const q = makeOne(id, t.gens.indexOf(f), 7000 + s * 13 + lv, lv), ia = q.ia, where = `${id} L${lv} ${ia.k}`;
        kinds.add(ia.k);
        const right = IAM.ansValue(q);
        if (!IAM.check(q, right)) iaBad.push(where + ' own answer not accepted');
        if (q.c || !q.a || /undefined|NaN/.test(q.t + q.a + q.e + q.v)) iaBad.push(where + ' broken text');
        if (q.m && Object.keys(q.m).some(k => IAM.check(q, k))) iaBad.push(where + ' a misconception tag is a right answer');
        if (ia.k === 'nline') { if (ia.show.includes(ia.ans) || ia.ans <= 0 || ia.ans >= ia.ticks.length - 1) iaBad.push(where + ' answer tick is labelled or an end'); if (IAM.check(q, String(ia.ans + 1))) iaBad.push(where + ' wrong tick accepted'); }
        if (ia.k === 'order') { if (ia.items.join('|') === right) iaBad.push(where + ' starts in order'); if (new Set(ia.items).size !== ia.items.length || ia.items.length < 3) iaBad.push(where + ' duplicate or too few cards'); const nm = ia.ans.map(Number); if (nm.some((x, i) => i && (ia.dir === 'up' ? x <= nm[i - 1] : x >= nm[i - 1]))) iaBad.push(where + ' answer not sorted'); }
        if (ia.k === 'group') { if (!/A/.test(ia.ans) || !/B/.test(ia.ans)) iaBad.push(where + ' one box is empty'); if (IAM.check(q, ia.ans.replace(/./g, c => c === 'A' ? 'B' : 'A'))) iaBad.push(where + ' swapped boxes accepted'); }
        if (ia.k === 'build') {
          if (ia.std.some(x => x < 0 || x > IAM.CAP)) iaBad.push(where + ' needs more than 19 blocks of a kind');
          const sum = ia.std.reduce((a, x, k) => a + x * { h: 100, t: 10, o: 1 }[ia.places[k]], 0); if (sum !== ia.target) iaBad.push(where + ' answer blocks do not make the target');
          if (ia.need && IAM.check(q, ia.std.map((x, k) => ia.places[k] === ia.need.p ? x + 1 : k === ia.places.indexOf(ia.need.p) + 1 ? x - 10 : x).join(','))) iaBad.push(where + ' ignores the exact-count rule');
        }
      }
    }));
  });
  eq(iaBad.slice(0, 5), [], 'hands-on questions are well formed');
  eq([...kinds].sort(), ['build', 'group', 'nline', 'order'], 'all four kinds appear');
  const bq = makeOne('g1_8', T.find(x => x.id === 'g1_8').gens.indexOf(IAM.gens.gBuild1), 5, 2);
  const bt = bq.ia.target;
  ok(IAM.check(bq, `${Math.floor(bt / 10) - 1},${bt % 10 + 10}`) || bt < 10, 'build accepts a traded ten when no exact count is asked');
  ok(!IAM.check(bq, `${Math.floor(bt / 10)},${bt % 10 + 1}`), 'build rejects the wrong total');
  const pr3 = makeOne('g4_7', T.find(x => x.id === 'g4_7').gens.indexOf(IAM.gens.gSortMult), 11, 3);
  ok(pr3.ia.items.every((x, i) => (pr3.ia.ans[i] === 'A') === IAM.isPrime(+x)), 'prime sorting is right');
});
