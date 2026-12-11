import { autoHint } from './hints.js';
import { mkey } from './question.js';
import { _lv, pick, rnd, seed, setLevel } from './random.js';
import { T } from '../registry.js';

/* ---------- question set builders ---------- */
/* MPA-45: questions are de-duplicated by the math behind them, not by their HTML.
   factKeys(q) gives short hashed keys; two questions that share any key count as the same fact:
     shape  prompt text (HTML stripped) + answer + picture, where each distinct emoji is renamed a, b, c… in order of
            first appearance and a + b / a × b are written smallest first. So 9 + 1 drawn with apples or stars is one
            fact, and so are 3 + 7 and 7 + 3; two different rectangles under "Find the area." are not.
     nums   the numbers in the prompt (sorted) + the answer, when the prompt has 2 or more numbers. So the same fact as an
            equation, a missing-part question or a story ("Mia has 9 … gets 1 more") also counts once.
   makeSet then also caps repeated answers (at most 2 in 10) and, given a learner's recent keys, prefers facts they have
   not just seen. Each rule is relaxed only when the topic cannot satisfy it (tiny answer space or fact pool). */
const EMO = /\p{Extended_Pictographic}(\u{FE0F}|\u{200D}\p{Extended_Pictographic})*/gu;
const plainText = s => String(s).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
function factKeys(q) {
  const t = plainText(q.t).replace(/(\d[\d,]*) ([+×]) (\d[\d,]*)/g, (m, a, op, b) => {
    const x = +a.replace(/,/g, ''), y = +b.replace(/,/g, ''); return x <= y ? m : `${b} ${op} ${a}`; });
  const ids = new Map(), ren = e => { if (!ids.has(e)) ids.set(e, String.fromCharCode(97 + ids.size)); return ids.get(e); };
  /* picture-choice questions (MPA-40, q.cv): the answer is a shuffled label, so the same question with the pictures in
     another order must still count as the same fact */
  const pic = String(q.v || '').replace(EMO, ren), ans = q.cv ? '#pic' : String(q.a).replace(EMO, e => ids.get(e) || e);
  const keys = ['s' + hash(t + '=>' + ans + '|' + pic)];
  const ns = (plainText(q.t).match(/\d[\d,]*\.?\d*/g) || []).map(x => x.replace(/,/g, ''));
  if (ns.length >= 2) keys.push('n' + hash(ns.sort().join(',') + '=>' + (q.cv ? ans : mkey(q.a))));
  return keys;
}
const ansCap = n => Math.max(2, Math.ceil(n / 5));
/* Easy: drop one distractor from 4+ choices (the numerically closest one when choices are numbers). */
function easier(q) {
  if (_lv !== 1 || !q.c || q.c.length < 4) return q;
  const val = c => Number(String(c).replace(/,/g, '')), numeric = q.c.every(c => String(c).trim() !== '' && !isNaN(val(c)));
  let drop;
  if (numeric) { const a = val(q.a); drop = q.c.filter(c => c !== q.a).sort((x, y) => Math.abs(val(x) - a) - Math.abs(val(y) - a))[0]; }
  else drop = pick(q.c.filter(c => c !== q.a));
  /* keep misconception distractors (MPA-43) when a plain one can go instead */
  if (q.m && q.m[mkey(drop)]) { const plain = q.c.filter(c => c !== q.a && !q.m[mkey(c)]); if (plain.length) drop = numeric ? plain.sort((x, y) => Math.abs(val(x) - val(q.a)) - Math.abs(val(y) - val(q.a)))[0] : plain[0]; }
  q.c = q.c.filter(c => c !== drop);
  return q;
}
/* level: 1 easy, 2 medium (default), 3 hard, 4 = ramp from easy to hard across the set.
   avoid (optional): a Set of fact keys the learner saw recently; those facts are skipped while fresh ones are easy to find.
   Per slot the rules relax in steps: first everything (new fact, answer cap, not recently seen), then without the recent
   list, then without the answer cap, and only as a last resort a repeated fact (a topic with fewer facts than questions). */
function makeSet(topicIds, n, sd, level, avoid) {
  seed(sd);
  const ts = topicIds.map(id => T.find(t => t.id === id)).filter(Boolean);
  const out = [], seen = new Set(), ansN = {}, cap = ansCap(n);
  try {
    for (let tries = 0, total = 0; out.length < n && total < n * 400; tries++, total++) {
      setLevel(level === 4 ? (out.length < n / 3 ? 1 : out.length < 2 * n / 3 ? 2 : 3) : (level || 2));
      const t = ts[out.length % ts.length], gens = t.gens, k = Math.floor(out.length / ts.length), gi = k % gens.length;
      /* MPA-48: slots 2, 5, 8 … of each topic are word problems when the topic has story generators (≥ 25% of a round) */
      /* MPA-46: slots 3, 8 … are strategy questions when the topic has strategy generators (topic.s) */
      /* MPA-40: slot 6 of every 10 is an activity-style question (match the model, spot the mistake, two ways) when the topic has them (topic.a) */
      /* MPA-21: slot 5 of every 10 is a hands-on question (drag to order or sort, number-line placement, build a number) when the topic has them (topic.i) */
      const plain = gens.filter(f => !(t.w && f.word) && !(t.s && f.strat) && !(t.a && f.act) && !(t.i && f.ia)), pg = plain.length ? plain : gens;
      const fn = t.w && k % 3 === 1 && tries < 160 ? pick(t.w) : t.s && k % 5 === 3 && tries < 160 ? pick(t.s) : t.a && k % 10 === 6 && tries < 160 ? pick(t.a) : t.i && k % 10 === 5 && tries < 160 ? pick(t.i) : rnd() < .6 ? pg[k % pg.length] : pick(pg), q = autoHint(easier(fn()));
      const ks = factKeys(q), a = mkey(q.a);
      const fresh = !ks.some(k => seen.has(k)), okAns = (ansN[a] || 0) < cap, notRecent = !avoid || !ks.some(k => avoid.has(k));
      const ok = tries < 60 ? fresh && okAns && notRecent : tries < 120 ? fresh && okAns : tries < 200 ? fresh : true;
      if (!ok) continue;
      ks.forEach(k => seen.add(k)); ansN[a] = (ansN[a] || 0) + 1;
      /* gen = which generator (question type) of the topic made it; used by spaced review. fk = fact keys (history, adaptive pools) */
      q.topic = t.id; q.lv = _lv; q.gen = gens.indexOf(fn); q.fk = ks; if (fn.word) q.w = true; out.push(q); tries = -1;
    }
  } finally { setLevel(2); }
  return out;
}
/* one fresh question of a given topic and question type (generator index) at a level; used by spaced review.
   avoid (optional): fact keys already used in this review round, so two items of the same type do not show the same fact */
function makeOne(topicId, gen, sd, level, avoid) {
  seed(sd);
  const t = T.find(x => x.id === topicId); if (!t) return null;
  const gi = gen >= 0 && gen < t.gens.length ? gen : 0;
  setLevel(level || 2);
  try {
    let q; for (let i = 0; i < 30; i++) { q = autoHint(easier(t.gens[gi]())); q.fk = factKeys(q); if (!avoid || !q.fk.some(k => avoid.has(k))) break; }
    q.topic = t.id; q.lv = _lv; q.gen = gi; if (t.gens[gi].word) q.w = true; return q;
  } finally { setLevel(2); }
}

export { EMO, plainText, hash, factKeys, ansCap, easier, makeSet, makeOne };
