/* Placement check screens (MPA-11): the intro, the result card (on Home and after the check) and the offer on Home. */
import { gradeOf, topic } from '../../content/index.js';
import { prog } from '../../features/learner.js';
import { PG, placeTally } from '../../features/placement.js';
import { me } from '../../state/store.js';
import { starsHtml } from '../components/badges.js';
import { app, esc } from '../dom.js';
import { burst } from '../effects.js';

/* plain-language explanation, from the saved log so it can be shown again on Home */
function placeWhy(pl) {
  const by = placeTally(pl);
  const gi = PG.indexOf(pl.grade), nm = i => gradeOf(PG[i]).name, line = i => by[PG[i]] ? `${by[PG[i]][0]} of ${by[PG[i]][1]} ${nm(i)} questions` : '';
  const parts = [gi > 0 ? line(gi - 1) : '', line(gi)].filter(Boolean);
  const got = parts.length ? `${esc(me().name)} got ${parts.join(' and ')} right. ` : '';
  const here = by[pl.grade], allOk = here && here[0] * 3 >= here[1] * 2;
  if (gi === PG.length - 1 && allOk) return got + 'Every grade up to Grade 5 looked comfortable, so start with the Grade 5 topics below and try 🏅 Contest Prep for brain teasers.';
  if (gi === 0) return got + 'Kindergarten is a great place to start: counting, shapes and first adding and subtracting.';
  return got + `${nm(gi - 1)} looks comfortable, and ${nm(gi)} has new things to learn, so ${nm(gi)} is a good place to start. The topics below are the best first steps.`;
}
function placeCard(full) {
  const pl = me().place;
  if (!pl || !pl.grade) return '';
  const g = gradeOf(pl.grade), ts = (pl.topics || []).map(topic).filter(Boolean);
  return `<div class="card stack placecard"${full ? '' : ' style="margin-bottom:16px"'}><div class="row"><span style="font-size:2rem" aria-hidden="true">🧭</span><div><b>Start here: ${g.emoji} ${g.name}</b>
    ${full ? '' : `<div class="muted">From the placement check on ${new Date(pl.date).toLocaleDateString()}</div>`}</div></div>
    <p style="margin:0">${placeWhy(pl)}</p>
    <div class="topics" style="--gc:${g.color}">${ts.map(t => `<a class="tcard" href="#/t/${t.id}"><span class="ic">${t.icon}</span><span><b>${esc(t.name)}</b>${starsHtml(prog(t.id).best)}<br><small>${t.std}</small></span></a>`).join('')}</div>
    <p class="muted" style="margin:0;font-size:.9rem">This is only a starting point. Stars stay as they are, and every grade is still open.${full ? '' : ' <a href="#/place">Take the check again</a>'}</p></div>`;
}
/* Home: offer the check until it is taken or skipped */
function placeOffer() {
  const pl = me().place;
  if (pl && pl.grade) return placeCard(false);
  if (pl && pl.skipped) return '';
  return `<div class="card row" style="margin-bottom:16px"><span style="font-size:2.2rem" aria-hidden="true">🧭</span><div><b>Not sure where to start?</b><div class="muted">A quick placement check (about 6 to 15 questions) finds a good grade and three topics to begin with.</div></div><div class="spacer"></div><a class="btn go" href="#/place">▶ Start the check</a><button class="btn alt sm" data-act="placeskip">I’ll choose myself</button></div>`;
}
function viewPlace() {
  app.innerHTML = `<a class="crumb" href="#/">← Home</a><div class="card stack"><h1 style="margin:0">🧭 Placement check</h1>
    <p style="margin:0">Questions from Kindergarten up to Grade 5. They get harder after right answers and easier after tricky ones, and the check stops as soon as it knows a good place to start (about 6 to 15 questions).</p>
    <p class="muted" style="margin:0">Just do your best: it is fine to get some wrong. The check never changes stars.</p>
    <div class="row"><a class="btn go" href="#/place?go=1">▶ Start</a><button class="btn alt" data-act="placeskip">I’ll choose myself</button></div></div>`;
}

function showPlaceResult(pl) {
  app.innerHTML = `<div class="card result stack"><div style="font-size:3rem">🧭</div><h1>All done, ${esc(me().name)}!</h1>${placeCard(true)}
    <div class="row" style="justify-content:center"><a class="btn alt" href="#/place">↻ Take the check again</a><a class="btn" href="#/">🏠 Home</a></div></div>`;
  burst(); window.scrollTo(0, 0);
}

export { placeOffer, showPlaceResult, viewPlace };
