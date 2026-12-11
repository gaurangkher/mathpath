/* story adventure and fact game: stories, fact rounds of bare facts, personal best, mode counters (MPA-15) */
import { test } from 'node:test';
import { ok, eq } from './helpers.js';
import '../../src/content/index.js';
import * as PL from '../../src/core/play.js';

test('play', () => {
  const wplain = h => String(h || '').replace(/<[^>]*>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  ok(PL.STORIES.length >= 3 && PL.STORIES.every(s => s.ch.length === PL.STORY_N && s.ch.every(c => c.em && c.say && c.win && c.miss) && s.end && s.end.say), 'every story has 5 chapters with a scene, a win line and a gentle miss line');
  ok(PL.STORIES.every(s => s.ch.every(c => !/(lose|lost|fail|wrong|bad)/i.test(c.miss))), 'miss lines never say lost, failed or wrong');
  ok(PL.story(1, PL.story(1).id).id !== PL.story(1).id, 'the next story differs from the last one');
  let fBad = [];
  Object.keys(PL.FACTS).forEach(id => [1, 2, 3].forEach(l => [3, 77, 9001].forEach(sd => {
    const qs = PL.factRound(id, l, sd), fk = new Set();
    if (qs.length !== PL.FACT_N) fBad.push(`${id} L${l}: ${qs.length} facts`);
    qs.forEach(q => { if (!PL.isFact(q, PL.FACTS[id].ops, PL.FACTS[id].cap)) fBad.push(`${id} L${l}: not a bare fact: ${wplain(q.t)}`); (q.fk || []).forEach(k => { if (fk.has(k)) fBad.push(`${id} L${l}: repeated fact`); fk.add(k); }); if (q.lv !== l) fBad.push(`${id}: level ${q.lv} in an L${l} round`); });
  })));
  ok(!fBad.length, 'fact rounds: 10 different bare facts of the right kind at the chosen level: ' + fBad.slice(0, 4).join('; '));
  const fp = {};
  let rr = PL.record(fp, 'add20', 2, 6, 80, 1);
  ok(rr.first && rr.isNew && PL.best(fp, 'add20', 2).ok === 6, 'first fact round sets the best');
  rr = PL.record(fp, 'add20', 2, 5, 40, 2);
  ok(!rr.isNew && PL.best(fp, 'add20', 2).ok === 6 && /1 more/.test(PL.factMsg(rr, 5)), 'a lower score keeps the best and says how close it was');
  rr = PL.record(fp, 'add20', 2, 6, 70, 3);
  ok(rr.isNew && rr.faster && /10 seconds quicker/.test(PL.factMsg(rr, 6)), 'same score, faster: new best');
  rr = PL.record(fp, 'add20', 2, 8, 99, 4);
  ok(rr.isNew && PL.best(fp, 'add20', 2).ok === 8 && !PL.best(fp, 'add20', 3), 'a higher score is a new best, per level');
  ok(!/beat it/.test(PL.factMsg(PL.record({}, 'kadd', 1, 10, 50, 1), 10)), 'a perfect first score does not ask to beat it');
  const mp = {}; PL.count(mp, 's', 'start', 1); PL.count(mp, 's', 'start', 2); PL.count(mp, 's', 'done', 3);
  eq(PL.stats(mp).map(r => [r.k, r.start, r.done, r.rate]), [['s', 2, 1, 50], ['f', 0, 0, null]], 'mode counters and completion rate');
  eq(PL.topicFacts('g1_5'), ['add20'], 'a topic links to its fact set');
});
