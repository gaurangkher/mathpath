/* Grown-ups: questions learners reported with 🚩 (MPA-22). */
import { topic } from '../../../content/index.js';
import { LV } from '../../../features/learner.js';
import { REP_WHY } from '../../../features/reports.js';
import { store } from '../../../state/store.js';
import { esc } from '../../dom.js';

function repRows() {
  const list = store.reports || [];
  if (!list.length) return '<p class="muted" style="margin:0">Nothing reported. When a learner taps 🚩 on a question that is confusing or looks wrong, it is listed here so you can send it to the MathPath team.</p>';
  return `<p class="muted" style="margin:0">Reports stay on this device. Copy the list and send it to the MathPath team (for example by email) so the questions can be checked and fixed.</p>
    <table class="prog"><tr><th>Question</th><th>Reason</th></tr>${list.slice().reverse().map(r => { const t = topic(r.topic); return `<tr><td><small class="muted">${new Date(r.d).toLocaleDateString()} · ${t ? `${t.icon} ${esc(t.name)}` : esc(r.topic)} · ${LV[r.lv] ? LV[r.lv].name : ''}</small><br>${esc(r.t)}<br><small>Answer: <b>${esc(r.a)}</b>${r.c ? ` · Choices: ${esc(r.c)}` : ''}</small></td><td>${esc(REP_WHY[r.why] || r.why)}${r.note ? `<br><small>${esc(r.note)}</small>` : ''}</td></tr>`; }).join('')}</table>
    <div class="row"><button class="btn alt sm" data-act="repcopy">📋 Copy the list</button><button class="btn alt sm" data-act="repclear">Clear the list</button></div><textarea id="repOut" class="txt" rows="4" readonly hidden></textarea>`;
}

export { repRows };
