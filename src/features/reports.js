
/* ---------- report a question (MPA-22) ----------
   A 🚩 button on every practice, review and placement question lets a family flag a confusing item. Reports are kept on
   this device in store.reports (newest last, at most REP_MAX) with what is needed to find the item again: topic, question
   type (generator), level, the question text, choices and answer, plus the reason and an optional note. Nothing about the
   learner is stored. The Grown-ups page lists them and copies them as text to send to the MathPath team. */
import { gradeOf, topic } from '../content/index.js';
import { LV } from './learner.js';
import { session } from './practice.js';
import { save, store } from '../state/store.js';

const REP_MAX = 50;
const REP_WHY = { confusing: 'The question is confusing', answer: 'The answer looks wrong', picture: 'The picture is wrong or hard to see', other: 'Something else' };
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const repText = r => { const t = topic(r.topic), g = t && gradeOf(t.g); return `${new Date(r.d).toLocaleDateString()} · ${g ? g.name : '?'} · ${t ? t.name : r.topic} (${r.topic}, type ${r.gen + 1}) · ${LV[r.lv] ? LV[r.lv].name : ''}${r.x ? ' [' + r.x + ']' : ''}\n  Q: ${r.t}${r.c ? `\n  Choices: ${r.c}` : ''}\n  Answer: ${r.a}\n  Reason: ${REP_WHY[r.why] || r.why}${r.note ? ` · Note: ${r.note}` : ''}`; };

/* the question on screen was already reported in this round */
const alreadyReported = () => { const Z = session(); return !!(Z && Z.rep && Z.rep[Z.i]); };
function reportQuestion(why, note) {
  const Z = session(), q = Z && Z.qs[Z.i]; if (!q || !why) return false;
  const list = (store.reports = store.reports || []);
  list.push({ d: Date.now(), topic: q.topic || Z.t.id, gen: q.gen, lv: q.lv || Z.l, x: q.x || '', t: plain(q.t).slice(0, 240), c: q.c ? q.c.join(' | ') : '', a: q.a, why, note: String(note || '').trim().slice(0, 140) });
  if (list.length > REP_MAX) list.splice(0, list.length - REP_MAX);
  save(); (Z.rep = Z.rep || {})[Z.i] = true;
  return true;
}
const reportsText = () => 'MathPath reported questions\n\n' + (store.reports || []).map(repText).join('\n\n');
function clearReports() { store.reports = []; save(); }

export { REP_MAX, REP_WHY, alreadyReported, clearReports, reportQuestion, reportsText };
