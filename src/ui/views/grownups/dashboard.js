/* Grown-ups: the learner's week (MPA-16) and the common mix-ups table (MPA-43). */
import { MIS, T, gradeOf, topic, topicsOf } from '../../../content/index.js';
import * as DASH from '../../../core/dashboard.js';
import { revAll, revDue } from '../../../features/review.js';
import { today } from '../../../features/time.js';
import { listMisses, missLink } from '../../../features/worksheet.js';
import { me } from '../../../state/store.js';
import { esc } from '../../dom.js';

function misRows() {
  const t = (me() && me().mis) || {}, ids = Object.keys(t).filter(id => MIS[id]).sort((a, b) => t[b].n - t[a].n);
  if (!ids.length) return '<p class="muted" style="margin:0">No common mix-ups yet. When a wrong answer matches a typical mistake (like forgetting to regroup), it is counted here.</p>';
  return `<table class="prog"><tr><th>Mix-up</th><th>Times</th><th>Seen in</th></tr>${ids.slice(0, 8).map(id => {
    const tp = Object.entries(t[id].topics || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([tid]) => topic(tid)).filter(Boolean);
    return `<tr><td>${esc(MIS[id])}</td><td>${t[id].n}</td><td>${tp.map(x => `${x.icon} ${esc(x.name)}`).join('<br>')}</td></tr>`;
  }).join('')}</table>`;
}
/* ---------- parent dashboard (MPA-16) ---------- */
const DAYS = 7;
const tName = t => `${gradeOf(t.g).short === 'K' ? 'K' : (gradeOf(t.g).contest ? gradeOf(t.g).name : 'Gr ' + gradeOf(t.g).short)} · ${t.name}`;
function dashHtml() {
  const p = me(); if (!p) return '';
  const log = p.log || [], d = today(), wk = DASH.summarize(log, d, DAYS), prev = DASH.summarize(log, d - DAYS, DAYS), month = DASH.summarize(log, d, 28);
  /* strengths and gaps use the last 4 weeks so one short week still has enough questions */
  const st = DASH.strengths(month, topic), gp = DASH.gaps(month, topic, p.mis, MIS);
  const recent = Object.entries(p.prog || {}).filter(([id]) => topic(id)).sort((a, b) => (b[1].date || 0) - (a[1].date || 0))[0];
  const lastT = recent ? topic(recent[0]) : null, sib = lastT ? topicsOf(lastT.g) : [], nextT = lastT ? sib[sib.indexOf(lastT) + 1] : null;
  /* MPA-11: with no practice yet, the placement check's first recommended topic is the starting point */
  const nx = DASH.nextStep({ sum: wk, gaps: gp, strengths: st, reviewItems: revAll().length, reviewDue: revDue().length, lastTopic: lastT, nextTopic: nextT, firstTopic: (p.place && p.place.topics && topic(p.place.topics[0])) || T[0], T: topic });
  const href = nx.href === 'mistakes' ? missLink(listMisses(), 4) : nx.href;
  const delta = wk.min - prev.min, trend = prev.rounds ? ` <small class="muted">(${delta >= 0 ? '+' : '−'}${Math.abs(delta)} min vs the week before)</small>` : '';
  const rows = Object.values(wk.topics).filter(t => topic(t.id)).sort((a, b) => b.q - a.q);
  const cell = c => c ? `${c[0]}/${c[1]}` : '<span class="muted">–</span>';
  const item = (x, kind) => { const t = topic(x.id); return `<li><a href="#/t/${t.id}">${t.icon} ${esc(tName(t))}</a><br><span class="muted">${x.text}${x.mix ? ` Common mix-up: ${esc(x.mix.charAt(0).toLowerCase() + x.mix.slice(1))}.` : ''}</span></li>`; };
  return `<div class="card stack dash"><h2 style="margin:0">📊 ${esc(p.name)}’s week</h2>
    <div class="stats"><div class="stat"><b>${wk.min} min</b>practised${trend}</div><div class="stat"><b>${wk.rounds}</b>round${wk.rounds === 1 ? '' : 's'} on ${wk.activeDays} day${wk.activeDays === 1 ? '' : 's'}</div><div class="stat"><b>${wk.q ? Math.round(100 * wk.acc) + '%' : '–'}</b>right on the first try (${wk.q} questions)</div><div class="stat"><b>${rows.length}</b>topic${rows.length === 1 ? '' : 's'} worked on</div></div>
    <div class="nextstep"><b>👉 Suggested next step:</b> <a class="btn go sm" href="${href}">${esc(nx.text)}</a><p class="muted" style="margin:6px 0 0">${esc(nx.why)}</p></div>
    <div class="sg"><div><h3>💪 Strengths</h3>${st.length ? `<ol>${st.map(x => item(x)).join('')}</ol>` : '<p class="muted">Topics with at least 80% right on the first try (5+ questions in the last 4 weeks) show here.</p>'}</div>
      <div><h3>🌱 Still growing</h3>${gp.length ? `<ol>${gp.map(x => item(x)).join('')}</ol>` : '<p class="muted">No topic under 70% right on the first try in the last 4 weeks. 🎉</p>'}</div></div>
    ${rows.length ? `<details><summary>Topics this week, by level (right on first try / asked)</summary><table class="prog"><tr><th>Topic</th><th>🟢</th><th>🟡</th><th>🔴</th></tr>${rows.map(t => `<tr><td>${topic(t.id).icon} ${esc(tName(topic(t.id)))}</td>${[1, 2, 3].map(l => `<td>${cell(t.lv[l])}</td>`).join('')}</tr>`).join('')}</table></details>` : '<p class="muted" style="margin:0">No practice in the last 7 days yet.</p>'}
    <p class="muted" style="margin:0;font-size:.85rem">Time counts finished rounds (practice, review and mocks), up to 20 minutes per round. Rounds played before this update are not included.</p></div>`;
}

export { dashHtml, misRows };
