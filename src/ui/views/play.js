/* Play screen (MPA-15): level, story adventure topics and the fact games with best scores. */
import * as PLAY from '../../core/play.js';
import { LV, myLv } from '../../features/learner.js';
import { storyTopics } from '../../features/play-modes.js';
import { me } from '../../state/store.js';
import { app, esc } from '../dom.js';

function viewPlay() {
  const l = myLv();
  app.innerHTML = `<a class="crumb" href="#/">← Home</a><div class="stack"><h1 style="margin:0">🎮 Play</h1>
    <p class="muted" style="margin:0">Two more ways to practise, with the same questions and levels. No timers, no leaderboards.</p>
    <div class="card stack"><h3 style="margin:0">Level</h3><div class="lvpick" role="group" aria-label="Difficulty level">${[1, 2, 3].map(n => `<button data-act="plvl" data-l="${n}" class="l${n}${n === l ? ' on' : ''}" aria-pressed="${n === l}"><span>${LV[n].ic} ${LV[n].name}</span></button>`).join('')}</div></div>
    <div class="card stack"><h2 style="margin:0">📖 Story adventure</h2><p style="margin:0">Answer ${PLAY.STORY_N} questions to move a short story along. A miss never stops the story.</p>
      <div class="row">${storyTopics().map(t => `<a class="btn go" href="#/s/${t.id}?l=${l}">${t.icon} ${esc(t.name)}</a>`).join('')}</div>
      <p class="muted" style="margin:0">Or open any topic and press <b>📖 Story adventure</b>.</p></div>
    <div class="card stack"><h2 style="margin:0">⚡ Beat your own best</h2><p style="margin:0">${PLAY.FACT_N} quick facts. There is no clock: just try to get more right on the first try than last time.</p>
      <div class="fsets">${Object.entries(PLAY.FACTS).map(([id, f]) => { const b = PLAY.best(me(), id, l); return `<a class="fset" href="#/f/${id}?l=${l}"><span class="ic" aria-hidden="true">${f.ic}</span><b>${esc(f.name)}</b><small>${f.grade}</small><small class="fbest">${b ? `Best: ${b.ok}/${b.n}` : 'No score yet'}</small></a>`; }).join('')}</div></div></div>`;
}

export { viewPlay };
