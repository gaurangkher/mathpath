/* Play modes (MPA-15): a story adventure and a "beat your own best" fact game. Both reuse the question session engine
   (src/features/practice.js) and the stories and fact rounds in src/core/play.js. No stars and no level changes; misses still
   go to the review list. */
import { gradeOf, makeSet, topic } from '../content/index.js';
import * as PLAY from '../core/play.js';
import { growRound } from './garden.js';
import { LV, myLv } from './learner.js';
import { recentSet, session, setSession } from './practice.js';
import { logRound } from './rounds.js';
import { seedNow } from './time.js';
import { anStart } from './usage.js';
import { me, save } from '../state/store.js';

const lastStory = () => (me().modes && me().modes.story) || null;
/* both return false when the topic or fact set cannot be played */
function startStory(id, l) {
  const t = topic(id); if (!t || gradeOf(t.g).contest) return false;
  l = LV[l] ? l : myLv();
  const sd = seedNow(), st = PLAY.story(sd, lastStory()), qs = makeSet([id], PLAY.STORY_N, sd, l, recentSet(id));
  PLAY.count(me(), 's', 'start', Date.now()); me().modes.story = st.id; save();
  setSession({ story: st, t, l, n: qs.length, qs, res: [], i: 0, score: 0, tries: 0, max: LV[l].tries, input: '', locked: false, fix: 0, mis: [], t0: Date.now() });
  anStart('s');
  return true;
}
function startFacts(fid, l) {
  const fs = PLAY.FACTS[fid]; if (!fs) return false;
  l = LV[l] ? l : myLv();
  const qs = PLAY.factRound(fid, l, seedNow()); if (!qs.length) return false;
  PLAY.count(me(), 'f', 'start', Date.now()); save();
  setSession({ facts: fs, fid, t: topic(qs[0].topic), l, n: qs.length, qs, res: [], i: 0, score: 0, tries: 0, max: LV[l].tries, input: '', locked: false, fix: 0, mis: [], t0: Date.now(), best: PLAY.best(me(), fid, l) });
  anStart('f');
  return true;
}
function finishStory() {
  const Z = session(), hit = logRound('s', Z.qs, Z.res, (Date.now() - Z.t0) / 1000); PLAY.count(me(), 's', 'done', Date.now()); save();
  return { ok: Z.res.filter(Boolean).length, hit, gr: growRound(Z.fix) };
}
function finishFacts() {
  const Z = session(), sec = (Date.now() - Z.t0) / 1000, ok = Z.score, hit = logRound('f', Z.qs, Z.res, sec);
  const r = PLAY.record(me(), Z.fid, Z.l, ok, sec, Date.now()); PLAY.count(me(), 'f', 'done', Date.now()); save();
  return { ok, r, hit, gr: growRound(Z.fix), msg: PLAY.factMsg(r, ok) };
}
/* topics for "start a story": the 3 most recently practised, then the placement topics, then the first topics of K–2 */
function storyTopics() {
  const p = me(), ids = Object.entries(p.prog || {}).filter(([id]) => topic(id) && !gradeOf(topic(id).g).contest).sort((a, b) => (b[1].date || 0) - (a[1].date || 0)).map(x => x[0]);
  ((p.place && p.place.topics) || []).concat(['k1', 'g1_1', 'g2_1']).forEach(id => { if (topic(id) && !ids.includes(id)) ids.push(id); });
  return ids.slice(0, 3).map(topic);
}

export { finishFacts, finishStory, startFacts, startStory, storyTopics };
