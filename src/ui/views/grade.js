/* A grade page: its topics with stars and level pips; contest grades also show mock contests and trends. */
import { gradeOf, topicsOf } from '../../content/index.js';
import { prog } from '../../features/learner.js';
import { me } from '../../state/store.js';
import { pips, starsHtml } from '../components/badges.js';
import { app, esc, go } from '../dom.js';
import { mockTrends } from './mock-stats.js';

function viewGrade(gid) {
  const g = gradeOf(gid); if (!g) return go('/');
  const mockBox = g.contest ? `<div class="card stack" style="margin-bottom:14px"><p style="margin:0">${g.about}</p>
    <div class="row"><a class="btn warn" href="#/m/${g.id}?k=full">⏱️ ${g.mock.full.label}</a><a class="btn alt" href="#/m/${g.id}?k=mini">${g.mock.mini.label}</a><a class="btn alt" href="#/w?g=${g.id}&l=4">🖨️ Print a mock</a></div>${mockBest(g)}${mockTrends(g)}
    <p class="muted" style="margin:0;font-size:.85rem">Questions are original practice problems in the style of the contest. They are not real contest questions, and MathPath is not affiliated with ${g.fmt === 'num' ? 'MOEMS' : 'Math Kangaroo'}.</p></div>` : '';
  app.innerHTML = `<a class="crumb" href="#/">← Home</a><div class="row" style="margin-bottom:12px"><h1 style="margin:0">${g.emoji} ${g.name}</h1><div class="spacer"></div><a class="btn alt sm" href="#/w?g=${g.id}">🖨️ Worksheets</a></div>${mockBox}
    <div class="topics" style="--gc:${g.color}">${topicsOf(gid).map((t, i) => `<a class="tcard" href="#/t/${t.id}"><span class="ic">${t.icon}</span><span><b>${i + 1}. ${esc(t.name)}</b>${starsHtml(prog(t.id).best)} ${pips(t.id)}<br><small>${t.std}</small></span></a>`).join('')}</div>`;
}
const mockBest = g => {
  const m = (me() && me().mock) || {}, rows = ['full', 'mini'].filter(k => m[g.id + ':' + k]).map(k => { const r = m[g.id + ':' + k]; return `<div class="stat"><b>${r.score}/${r.max}</b>best ${k === 'full' ? 'full' : 'mini'} mock · ${new Date(r.date).toLocaleDateString()}</div>`; });
  return rows.length ? `<div class="stats">${rows.join('')}</div>` : '';
};

export { mockBest, viewGrade };
