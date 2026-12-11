/* Cards on the result screens: garden growth and the daily goal. */
import * as HABIT from '../../core/habit.js';
import { goalState } from '../../features/goals.js';
import { me } from '../../state/store.js';
import { goalDots } from './badges.js';
import { esc } from '../dom.js';

function growHtml(gr) {
  if (!gr) return '';
  return `<div class="card growbox"><div class="row"><span class="growic" aria-hidden="true">🌱</span><div><b>Your garden grew! +${gr.gain} 💧</b>
    <div class="muted">${gr.parts.map(x => `${x[0]} +${x[1]}`).join(' · ')}</div></div></div>
    ${gr.fresh.length ? `<p class="newgrow">New in your garden: ${gr.fresh.map(x => `<span>${x.em} ${esc(x.name)}</span>`).join(' ')}</p>` : ''}
    <a class="btn alt sm" href="#/garden">🏡 See my garden</a></div>`;
}
/* a celebration when this round met the goal, otherwise how many rounds are left today */
function goalHtml(hit) {
  if (!me()) return '';
  const g = goalState();
  if (hit) return `<div class="card goalcard met"><div class="row"><span class="goalic" aria-hidden="true">🎯</span><div><b>Daily goal done!</b><div class="muted">${esc(HABIT.message(g.s, g.n, g.done))}${g.best > g.s.n ? '' : g.s.n > 1 ? ' That’s your best streak so far!' : ''}</div></div></div></div>`;
  if (g.s.todayDone) return '';
  const left = g.n - g.done;
  return left > 0 ? `<p class="muted goalleft" style="margin:0">🎯 ${left} more round${left > 1 ? 's' : ''} for today’s goal ${goalDots(g)}</p>` : '';
}

export { goalHtml, growHtml };
