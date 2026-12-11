
/* Worksheet maker (MPA-17): the form state W, worksheet codes, and the questions for a sheet. Drawing the sheet is in
   src/ui/views/worksheet.js. W = { g grade, ids topics, mix question types (mistake sheets), n questions, l level (4 = Easy →
   Hard ramp), seed, key, head, home, err }. */
import { gradeOf, makeOne, makeSet, topic, topicsOf } from '../content/index.js';
import { session } from './practice.js';
import { revAll } from './review.js';
import { paperSize } from './settings.js';
import { seedNow } from './time.js';
import { store } from '../state/store.js';

let W = { g: 'K', ids: [], mix: null, n: 12, l: 2, seed: seedNow(), key: true, head: true, home: true, err: '' };
const WS_N = [8, 10, 12, 16, 20, 24, 30];
const ramp = (i, n) => i < n / 3 ? 1 : i < 2 * n / 3 ? 2 : 3;
const itemKey = m => m.topic + '.' + m.gen;
/* ---------- targeted worksheets + worksheet codes (MPA-17) ----------
   A worksheet is fully decided by its level, question count, seed and what it draws from, so that tuple is its short code:
     L-N-SEED-item-item…   (N and SEED in base 36)
   An item is a topic id (normal worksheet) or topicId.gen (one question type of a topic, used by mistake worksheets).
   Example: 4-c-k3x9q-g2_8.1-g2_9.0 → Easy→Hard ramp, 12 questions, two question types. Same code, same sheet and key. */
function wsCode() {
  return [W.l, W.n.toString(36), (W.seed >>> 0).toString(36)].concat(W.mix ? W.mix.map(itemKey) : W.ids).join('-');
}
/* returns { l, n, seed, ids } or { l, n, seed, mix }, or null when the code is not valid */
function parseCode(c) {
  const p = String(c || '').trim().replace(/\s+/g, '').split('-');
  if (p.length < 4) return null;
  const l = +p[0], n = parseInt(p[1], 36), seed = parseInt(p[2], 36), its = p.slice(3);
  if (![1, 2, 3, 4].includes(l) || !WS_N.includes(n) || !(seed > 0) || its.length > 24) return null;
  if (its.every(x => !x.includes('.'))) {
    if (!its.every(id => topic(id)) || new Set(its.map(id => topic(id).g)).size > 1) return null;
    return { l, n, seed, ids: its };
  }
  const mix = its.map(x => { const [id, g] = x.split('.'), t = topic(id), gen = +g; return t && /^\d+$/.test(g || '') && gen < t.gens.length ? { topic: id, gen } : null; });
  return mix.every(Boolean) ? { l, n, seed, mix } : null;
}
function applyCode(c) {
  const r = parseCode(c);
  if (!r) { W.err = 'That code was not recognised. Check it and try again.'; return false; }
  Object.assign(W, { l: r.l, n: r.n, seed: r.seed, err: '' });
  if (r.mix) { W.mix = r.mix; W.ids = []; W.g = topic(r.mix[0].topic).g; }
  else { W.mix = null; W.ids = r.ids; W.g = topic(r.ids[0]).g; }
  return true;
}
/* questions from a list of {topic, gen} question types, round-robin, deterministic for a seed */
function makeMix(items, n, sd, level) {
  const out = [], seen = new Set();
  for (let i = 0; out.length < n && i < n * 20; i++) {
    const it = items[out.length % items.length], q = makeOne(it.topic, it.gen, ((sd + i * 7919) >>> 0) || 1, level === 4 ? ramp(out.length, n) : level);
    if (!q) continue;
    const k = q.t + '|' + q.v;
    if (!seen.has(k) || i >= n * 12) { seen.add(k); out.push(q); }
  }
  return out;
}
/* unique question types, most-missed first */
const uniqItems = list => { const s = new Set(); return list.filter(m => topic(m.topic) && !s.has(itemKey(m)) && s.add(itemKey(m))); };
const roundMisses = () => { const Z = session(); return uniqItems(Z.qs.filter((q, i) => q.gen >= 0 && Z.res[i] === false).map(q => ({ topic: q.topic, gen: q.gen }))); };
const listMisses = () => uniqItems(revAll().sort((a, b) => (b.misses || 1) - (a.misses || 1) || a.due - b.due).map(r => ({ topic: r.topic, gen: r.gen }))).slice(0, 8);
/* link to a worksheet built from these question types (level 4 = Easy → Hard ramp) */
const missLink = (items, l) => '#/w?c=' + encodeURIComponent([l, (12).toString(36), (seedNow() >>> 0).toString(36)].concat(items.map(itemKey)).join('-'));
const PAPER = { letter: { name: 'US Letter', css: 'letter' }, a4: { name: 'A4', css: 'A4' } };
const paper = () => (PAPER[store.paper] ? store.paper : 'letter');
/* the questions for the sheet as the form describes it (same code → same questions) */
const sheetQuestions = () => (W.mix ? makeMix(W.mix, W.n, W.seed, W.l) : makeSet(W.ids, W.n, W.seed, W.l));
const hasSheet = () => !!(W.mix || W.ids.length);
/* the link a worksheet code opens (#/w?c=…), from the worksheet maker's query: c code, t topic, g grade, l level, home=1 */
function wsFromQuery(qp) {
  const tid = qp.get('t'), wl = +qp.get('l');
  W.err = '';
  if (qp.get('c')) { applyCode(qp.get('c')); return; }
  if ([1, 2, 3, 4].includes(wl)) W.l = wl;
  if (qp.get('home') === '1') W.home = true;
  if (tid && topic(tid)) { W.g = topic(tid).g; W.ids = [tid]; W.mix = null; W.seed = seedNow(); }
  else if (qp.get('g') && gradeOf(qp.get('g'))) { W.g = qp.get('g'); W.ids = []; W.mix = null; }
}
/* a form control changed (data-ws key); returns 'draw' when the whole form must be redrawn, else 'sheets' */
function wsSet(k, el) {
  if (k === 'g') { W.g = el.value; W.ids = []; W.mix = null; return 'draw'; }
  if (k === 'paper') { paperSize(el.value); return 'draw'; }
  if (k === 'n') W.n = +el.value;
  if (k === 'l') W.l = +el.value;
  if (k === 'head') W.head = el.checked;
  if (k === 'key') W.key = el.checked;
  if (k === 'home') W.home = el.checked;
  return 'sheets';
}
const wsSetTopics = ids => { W.ids = ids; };
const wsAllTopics = () => { W.ids = topicsOf(W.g).map(t => t.id); };
const wsNoTopics = () => { W.ids = []; };
const wsNewSeed = () => { W.seed = seedNow(); };
const wsPlain = () => { W.mix = null; W.ids = []; };

export { PAPER, W, WS_N, applyCode, hasSheet, listMisses, missLink, paper, parseCode, roundMisses, sheetQuestions, uniqItems, wsAllTopics, wsCode, wsFromQuery, wsNewSeed, wsNoTopics, wsPlain, wsSet, wsSetTopics };
