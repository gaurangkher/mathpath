/* The learner's garden (MPA-13): everything grown so far, what grows next and how growth is earned. */
import { GROW, gardenItems, gardenNext, gardenOf } from '../../features/garden.js';
import { me } from '../../state/store.js';
import { app, esc } from '../dom.js';

function viewGarden() {
  const g = gardenOf(me()), items = gardenItems(g.pts), nx = gardenNext(g.pts);
  app.innerHTML = `<a class="crumb" href="#/">← Home</a><div class="stack"><h1>🏡 ${esc(me().name)}’s garden</h1>
    <div class="card"><div class="gplot">${items.map(x => `<span title="${esc(x.name)}"><i>${x.em}</i><small>${esc(x.name)}</small></span>`).join('')}<span class="locked" title="Coming next"><i>${nx.em}</i><small>${nx.at - g.pts} 💧 to go</small></span></div></div>
    <div class="stats"><div class="stat"><b>${g.pts} 💧</b>growth points</div><div class="stat"><b>${items.length}</b>plants and animals</div></div>
    <div class="card stack"><h3 style="margin:0">How your garden grows</h3><ul style="margin:0">
      <li>Finish a practice round, a review round or a mock contest: <b>+${GROW.round} 💧</b></li>
      <li>Fix a mistake by trying again: <b>+${GROW.fix} 💧</b> each time</li>
      <li>Come back on a new day: <b>+${GROW.day} 💧</b></li></ul>
      <p class="muted" style="margin:0">Your garden never wilts. If you miss a day, everything you grew stays right here, waiting for you.</p></div>
    <div class="row"><a class="btn go" href="#/">▶ Keep practicing</a></div></div>`;
}

export { viewGarden };
