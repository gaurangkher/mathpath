/* Contest skills map and mock trends (MPA-26): skills table, point tiers, "practise next", the trend chart and where the time went. */
import { topic, topicsOf } from '../../content/index.js';
import * as MSTAT from '../../core/mockstats.js';
import { me } from '../../state/store.js';
import { accBar } from '../components/badges.js';
import { mmss, pctTxt } from '../components/format.js';
import { esc } from '../dom.js';

function skillTable(rows, col, withTime) {
  return `<table class="prog skills"><tr><th>Skill</th><th>Right</th>${rows.some(r => r.pts !== r.n) ? '<th>Points missed</th>' : ''}${withTime ? '<th>Time per question</th>' : ''}</tr>${rows.map(r => {
    const t = topic(r.id);
    return `<tr><td>${t ? `<a href="#/t/${t.id}">${t.icon} ${esc(t.name)}</a>` : esc(r.id)}</td><td class="nowrap">${accBar(r.ok, r.n, col)} ${r.ok}/${r.n}</td>${rows.some(x => x.pts !== x.n) ? `<td>${r.lost}</td>` : ''}${withTime ? `<td>${r.sec ? mmss(r.avg) : '–'}</td>` : ''}</tr>`;
  }).join('')}</table>`;
}
const tierHtml = tr => tr.length ? `<div class="stats tiers">${tr.map(t => `<div class="stat"><b>${t.ok}/${t.n}</b>${t.p}-point questions (${pctTxt(t.ok / t.n)})</div>`).join('')}</div>` : '';
function nextHtml(sg) {
  if (!sg.length) return '';
  return `<div class="nextstep"><b>👉 Practise next</b><ol class="sugg">${sg.map(x => { const t = topic(x.id); return `<li><a class="btn alt sm" href="#/t/${t.id}">${t.icon} ${esc(t.name)}</a> <span class="muted">${esc(x.why)}</span></li>`; }).join('')}</ol></div>`;
}
/* score % per mock as a small line chart; full mocks are filled dots, mini mocks hollow */
function trendSvg(pts, col) {
  if (pts.length < 2) return '';
  const W = 340, H = 150, l = 34, r = 12, t = 12, b = 26, n = pts.length;
  const x = i => l + (n === 1 ? 0 : i * (W - l - r) / (n - 1)), y = v => t + (100 - v) * (H - t - b) / 100;
  const grid = [0, 50, 100].map(v => `<line x1="${l}" y1="${y(v)}" x2="${W - r}" y2="${y(v)}" stroke="#e3e7fb" stroke-width="1"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#5d6590">${v}%</text>`).join('');
  const line = `<polyline fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" points="${pts.map((p, i) => `${x(i).toFixed(1)},${y(p.pct).toFixed(1)}`).join(' ')}"/>`;
  const dots = pts.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.pct).toFixed(1)}" r="5" fill="${p.k === 'mini' ? '#fff' : col}" stroke="${col}" stroke-width="2.5"><title>${new Date(p.d).toLocaleDateString()} · ${p.k === 'mini' ? 'mini' : 'full'} mock · ${p.score}/${p.max} (${p.pct}%)</title></circle>`).join('');
  const lbl = [0, n - 1].map(i => `<text x="${x(i)}" y="${H - 8}" text-anchor="${i ? 'end' : 'start'}" font-size="11" fill="#5d6590">${new Date(pts[i].d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</text>`).join('');
  const said = `Mock scores from first to latest: ${pts.map(p => p.pct + '%').join(', ')}.`;
  return `<figure class="trend"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(said)}">${grid}${line}${dots}${lbl}</svg>
    <figcaption class="muted">Score in each mock (● full, ○ mini). ${pts.length >= 3 ? trendWords(pts) : ''}</figcaption></figure>`;
}
/* compares the average of the last 3 mocks with the 3 before them (or the first ones) */
function trendWords(pts) {
  const avg = a => a.reduce((s, p) => s + p.pct, 0) / a.length, last = pts.slice(-3), before = pts.slice(-6, -3).length ? pts.slice(-6, -3) : pts.slice(0, 1);
  const d = Math.round(avg(last) - avg(before));
  return d >= 5 ? `Up ${d} points lately. 📈` : d <= -5 ? 'A little lower lately. Mixed-up days happen; the skills below show what to practise.' : 'Holding steady.';
}
function timeHtml(e) {
  const ti = MSTAT.timeInsight(e); if (!ti) return '';
  const qn = r => { const t = topic(r.t); return `question ${r.i + 1}${t ? ` (${t.icon} ${esc(t.name)})` : ''}`; };
  const items = [];
  if (ti.slow.length) items.push(`Longest: ${ti.slow.map(r => `${qn(r)}, ${mmss(r.s)}${r.ok ? ' ✅' : r.a ? ' ❌' : ' ⬜'}`).join('; ')}.${ti.share >= 30 ? ` Together that was ${ti.share}% of your time.` : ''}`);
  if (ti.rushed.length) items.push(`Quick answers that missed: ${ti.rushed.map(qn).join(', ')}. Reading those once more might have caught it.`);
  if (ti.slowSkill && ti.slowSkill.n > 1) items.push(`Slowest skill: ${topic(ti.slowSkill.id) ? `${topic(ti.slowSkill.id).icon} ${esc(topic(ti.slowSkill.id).name)}` : ''}, about ${mmss(ti.slowSkill.avg)} per question.`);
  const budget = e.lim && e.q.length ? Math.round(e.lim / e.q.length) : 0;
  return `<div class="card stack"><h3 style="margin:0">⏱️ Where the time went</h3><p style="margin:0">About <b>${mmss(ti.avg)}</b> per question${budget ? ` (the time limit allows about ${mmss(budget)})` : ''}.</p>
    ${items.length ? `<ul style="margin:0">${items.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
    <p class="muted" style="margin:0;font-size:.9rem">Taking time to think is good, and accuracy matters more than speed. This is only for planning: if a puzzle takes more than about ${mmss(Math.max(120, 2 * (budget || ti.avg)))}, mark it, move on and come back at the end.</p></div>`;
}
function mockInsight(e, g) {
  const rows = MSTAT.skills([e]), tr = MSTAT.tiers([e]), hist = MSTAT.recent(me().mocks, g.id), ids = topicsOf(g.id).map(t => t.id);
  const sg = MSTAT.suggest(MSTAT.skills(hist), ids, topic);
  return `<div class="card stack"><h2 style="margin:0">🧭 Skills map</h2><p class="muted" style="margin:0">How each kind of problem went in this mock${tr.length ? ', and by point value' : ''}.</p>
    ${tierHtml(tr)}${skillTable(rows, g.color, false)}${nextHtml(sg)}
    ${hist.length > 1 ? `<p class="muted" style="margin:0;font-size:.9rem">“Practise next” uses your last ${hist.length} mocks. The contest page shows your trend.</p>` : ''}</div>
    ${timeHtml(e)}${trendSvg(MSTAT.trend(me().mocks, g.id).slice(-12), g.color) ? `<div class="card">${trendSvg(MSTAT.trend(me().mocks, g.id).slice(-12), g.color)}</div>` : ''}`;
}
/* on the contest page: trend of all mocks of this grade, skills over the last 5 mocks, and what to practise next */
function mockTrends(g) {
  if (!me()) return '';
  const hist = MSTAT.recent(me().mocks, g.id); if (!hist.length) return '';
  const rows = MSTAT.skills(hist), ids = topicsOf(g.id).map(t => t.id), tr = MSTAT.tiers(hist), pts = MSTAT.trend(me().mocks, g.id).slice(-12);
  return `<details class="mtrends"${hist.length > 1 ? ' open' : ''}><summary>📈 My mock trends and skills map (${MSTAT.trend(me().mocks, g.id).length} mock${MSTAT.trend(me().mocks, g.id).length === 1 ? '' : 's'})</summary><div class="stack">
    ${trendSvg(pts, g.color) || '<p class="muted" style="margin:0">Take one more mock to see your trend.</p>'}
    ${tierHtml(tr)}${skillTable(rows, g.color, true)}${nextHtml(MSTAT.suggest(rows, ids, topic))}
    <p class="muted" style="margin:0;font-size:.85rem">Skills and points from your last ${hist.length} mock${hist.length === 1 ? '' : 's'} (full and mini). Time per question is how long each question was on screen.</p></div></details>`;
}

export { mockInsight, mockTrends };
