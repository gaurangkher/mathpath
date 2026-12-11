
/* Grown-ups: how often each mode is started and finished (the MPA-15 experiment), plus "Show me how" use (MPA-12) */
import { topic } from '../../../content/index.js';
import * as PLAY from '../../../core/play.js';
import { me } from '../../../state/store.js';
import { esc } from '../../dom.js';

function modesHtml() {
  if (!me()) return '';
  const rows = PLAY.stats(me()), wk = me().wk || { n: 0, t: {} }, top = Object.entries(wk.t || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => topic(id) ? `${topic(id).icon} ${esc(topic(id).name)} (${n})` : '').filter(Boolean);
  return `<div class="card stack"><h3 style="margin:0">🎮 Play modes (trial)</h3><p class="muted" style="margin:0">New ways to practise that we are trying out. These counts stay on this device.</p>
    <table class="prog"><tr><th>Mode</th><th>Started</th><th>Finished</th><th>Finished %</th><th>Last played</th></tr>${rows.map(r => `<tr><td>${r.name}</td><td>${r.start}</td><td>${r.done}</td><td>${r.rate == null ? '–' : r.rate + '%'}</td><td>${r.last ? new Date(r.last).toLocaleDateString() : '–'}</td></tr>`).join('')}</table>
    <p class="muted" style="margin:0">📖 “Show me how” worked examples opened: ${wk.n || 0}${top.length ? ` · most in ${top.join(', ')}` : ''}.</p></div>`;
}

export { modesHtml };
