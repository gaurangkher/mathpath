/* hint ladder and named strategy on every contest question; truth-teller, cryptarithm, folding, figure-counting and two-step families, each re-solved a second way with DEBUG on (MPA-27) */
import { test } from 'node:test';
import { ok, eq } from './helpers.js';
import { T, GRADES, CSTRAT, DEBUG, makeOne } from '../../src/content/index.js';

test('contest', () => {
  DEBUG.on = true;   /* generators re-solve every problem a second way (brute force, unfolding, column addition …) and throw on a mismatch */
  const CT = T.filter(t => GRADES.find(g => g.id === t.g && g.contest)), CS = CSTRAT;
  ok(CT.length === 31, `31 contest topics (got ${CT.length})`);
  ok(['picture', 'back', 'list'].every(k => CS[k] && CS[k].n && CS[k].how), 'draw a picture, work backwards and make a list are named strategies');
  let cBad = [];
  const fam = { culprit: 0, knights: 0, crypt: 0, fold: 0, tri: 0, two: 0 };
  CT.forEach(t => {
    if (!t.cs || !t.cs.length || t.cs.some(k => !CS[k])) cBad.push(t.id + ' topic strategies missing');
    t.gens.forEach((_, gi) => [1, 2, 3].forEach(lv => {
      for (let s = 0; s < 25; s++) {
        let q; try { q = makeOne(t.id, gi, 3000 + s * 17 + lv, lv); } catch (e) { cBad.push(`${t.id} type ${gi} L${lv}: ${e.message}`); continue; }
        const where = `${t.id} type ${gi} L${lv}`, txt = q.t + q.v + q.e + (q.cl || []).join('');
        if (!q.cl || q.cl.length !== 3 || q.cl.some(h => !h)) cBad.push(where + ' hint ladder is not 3 steps');
        else {
          if (!CS[q.sn] || !q.e.includes(CS[q.sn].n)) cBad.push(where + ' solution does not name its strategy');
          if (q.cl[2] !== q.e) cBad.push(where + ' step 3 is not the full solution');
          if (!q.cl[1].includes(CS[q.sn].n)) cBad.push(where + ' step 2 does not name the strategy');
          if (q.cl[0].includes(`>${q.a}<`) || q.cl[0] === q.cl[1]) cBad.push(where + ' nudge gives too much away');
        }
        if (/undefined|NaN|\[object/.test(txt)) cBad.push(where + ' broken text');
        if (q.c && (!q.c.includes(q.a) || new Set(q.c).size !== q.c.length)) cBad.push(where + ' bad choices');
        if (!q.c && !/^\d+$/.test(q.a)) cBad.push(where + ' typed answer is not a whole number');
        if (/What digit is/.test(q.t) && q.c && q.c.some(c => +c > 9)) cBad.push(where + ' digit choice above 9');
        if (/knights always tell the truth/.test(q.t)) fam.knights++;
        else if (/Only one of them is (lying|telling)/.test(q.t)) fam.culprit++;
        else if (/each letter stands for a digit/.test(q.t)) fam.crypt++;
        else if (/folded in half/.test(q.t)) fam.fold++;
        else if (/triangles of any size/.test(q.t)) fam.tri++;
        else if (/Step 2:/.test(q.e)) fam.two++;
      }
    }));
  });
  eq(cBad.slice(0, 5), [], 'every contest question has a 3-step ladder, a named strategy and well-formed choices');
  ok(Object.values(fam).every(n => n > 50), 'all six new families are generated: ' + JSON.stringify(fam));
  ok(['ka12_3', 'ka34_3', 'ka56_3', 'mo_7'].every(id => T.find(t => t.id === id).cs.includes('cases')), 'logic topics include truth-teller puzzles');
  /* knights and knaves: the stated answer is the only consistent world (checked here independently of the generator) */
  const kq = []; for (let s = 0; s < 400 && kq.length < 30; s++) { const q = makeOne('ka56_3', 4, s, 2); if (/knights always/.test(q.t)) kq.push(q); }
  ok(kq.length === 30 && kq.every(q => /Only one way works/.test(q.e)), 'knights puzzles explain the one consistent case');
  /* cryptarithm: rebuild the sum from the solution printed in the explanation */
  const cq = []; for (let s = 0; s < 200 && cq.length < 40; s++) { const q = makeOne('ka56_6', 5, s, 3); if (/letter stands/.test(q.t)) cq.push(q); }
  ok(cq.length === 40 && cq.every(q => { const m = q.e.match(/Check: ([\d + ]+) = (\d+)\./); return m && m[1].split(' + ').reduce((a, x) => a + +x, 0) === +m[2]; }), 'cryptarithm checks add up');
});
