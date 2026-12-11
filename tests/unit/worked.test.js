/* worked examples: every topic × question type × level gives one, fading by level, never the missed question (MPA-12) */
import { test } from 'node:test';
import { ok, eq } from './helpers.js';
import { T, GRADES, makeOne } from '../../src/content/index.js';
import * as WKM from '../../src/content/worked.js';
import { pics } from '../../src/content/visuals/worked-parts.js';

test('worked', () => {
  const wplain = h => String(h || '').replace(/<[^>]*>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  let wkBad = [], wkN = 0, wkAuth = 0;
  T.filter(t => !GRADES.find(g => g.id === t.g).contest).forEach(t => t.gens.forEach((f, gi) => [1, 2, 3].forEach(l => {
    const q = makeOne(t.id, gi, 300 + gi * 7 + l, l), w = WKM.build(q, 900 + gi, l); wkN++;
    const where = `${t.id}#${gi} L${l}`;
    if (!w) return wkBad.push(where + ': no example');
    if (w.src === 'authored') wkAuth++;
    const all = w.q + (w.pic || '') + w.steps.join(' ');
    if (/undefined|NaN|\[object/.test(all)) wkBad.push(where + ': broken text');
    if (w.steps.length < 2) wkBad.push(where + ': fewer than 2 steps');
    if (l === 3 && w.pic) wkBad.push(where + ': Hard shows a picture');
    if (w.mode !== { 1: 'all', 2: 'last', 3: 'step' }[l]) wkBad.push(where + ': wrong fading mode');
    if (w.src === 'generated' && w.a === q.a && wplain(w.q) === wplain(q.t).replace('{_}', '?')) wkBad.push(where + ': same as the missed question');
    if (!wplain(w.steps[w.steps.length - 1]).includes(wplain(w.a).split(' ')[0])) wkBad.push(where + ': last step does not give the answer');
  })));
  ok(!wkBad.length, `worked examples for every topic, question type and level (${wkN} checked): ${wkBad.slice(0, 5).join('; ')}`);
  ok(wkAuth > 0, 'authored examples are used');
  /* authored data: every example names real question types, draws its pictures, ends with its answer */
  let waBad = [];
  Object.entries(WKM.WORKED).forEach(([id, list]) => {
    const t = T.find(x => x.id === id); if (!t) return waBad.push(id + ': no such topic');
    list.forEach((w, k) => {
      if (w.gens && !w.gens.every(g => g >= 0 && g < t.gens.length)) waBad.push(`${id}[${k}]: gens out of range`);
      if (!w.q || w.a == null || !(w.steps && w.steps.length >= 2)) waBad.push(`${id}[${k}]: needs q, a and 2+ steps`);
      if (!w.steps[w.steps.length - 1].includes(String(w.a))) waBad.push(`${id}[${k}]: last step does not state the answer`);
      const pic = pics(w.pic || []) + pics(w.draw || []);
      if (/undefined|NaN|\[object/.test(pic)) waBad.push(`${id}[${k}]: picture is broken`);
      /* the example must apply to at least one question its gens make */
      if (w.gens && !w.gens.some(g => WKM.applies(w, makeOne(id, g, 5, 2)))) waBad.push(`${id}[${k}]: never applies`);
    });
  });
  ok(!waBad.length, 'authored worked examples are well formed: ' + waBad.join('; '));
  /* fading: Easy shows every step with a picture where there is one, Medium all but the last, Hard one at a time */
  const wq = makeOne('k6', 0, 11, 1);
  eq([1, 2, 3].map(l => WKM.build(wq, 5, l).mode), ['all', 'last', 'step'], 'fading mode by level');
  ok(!!WKM.build(wq, 5, 1).pic && !WKM.build(wq, 5, 3).pic, 'Easy has the objects picture, Hard has numbers only');
  ok(WKM.build({ cl: ['a', 'b', 'c'], topic: 'k6', gen: 0 }, 1, 1) === null, 'no worked example for contest questions (they have the hint ladder)');
  eq(WKM.fillQ('8 + 5 = ?', '13'), '8 + 5 = <b class="wk-ans">13</b>', 'the unknown in a hint becomes the answer');
  eq(WKM.fillQ('How many?', '3'), 'How many?', 'a question mark in a sentence stays');
  eq(WKM.sentences('Each jump is 0.1 (one tenth). So 0.3 is 3 jumps.').length, 2, 'decimals do not split sentences');
});
