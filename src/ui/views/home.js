/* Home: greeting, notices (install, backup), daily goal, contest plan, review, placement offer, garden, grades and stickers. */
import { GRADES, T, topicsOf } from '../../content/index.js';
import * as BK from '../../core/backup.js';
import * as HABIT from '../../core/habit.js';
import { cplan } from '../../features/contest-plan.js';
import { gardenItems, gardenNext, gardenOf } from '../../features/garden.js';
import { goalHref, goalState } from '../../features/goals.js';
import { countAppUse, inst, offerInstall } from '../../features/install.js';
import { prog } from '../../features/learner.js';
import { REVIEW_N, revDue } from '../../features/review.js';
import { isIOS, standalone } from '../../platform/device.js';
import { me, store } from '../../state/store.js';
import { goalDots } from '../components/badges.js';
import { app, esc } from '../dom.js';
import { planCard } from './contest-plan.js';
import { placeOffer } from './placement.js';

function goalCard() {
  if (!me()) return '';
  const g = goalState(), met = g.s.todayDone;
  return `<div class="card goalcard${met ? ' met' : ''}"><div class="row"><span class="goalic" aria-hidden="true">${met ? '🎯' : '🌤️'}</span>
    <div style="flex:1;min-width:180px"><b>Today’s goal: ${g.n === 1 ? 'one short round' : g.n + ' short rounds'}</b> ${goalDots(g)} <span class="sr">${g.done} of ${g.n} done</span>
    <div class="muted">${esc(HABIT.message(g.s, g.n, g.done))}</div></div>
    ${g.s.n ? `<div class="streak" title="Goal days in this streak"><b>🌟 ${g.s.n}</b><small>day streak</small></div>` : ''}
    ${met ? '' : `<a class="btn go sm" href="${goalHref()}">▶ Start a round</a>`}</div></div>`;
}
function gardenMini() {
  const g = gardenOf(me()), items = gardenItems(g.pts), nx = gardenNext(g.pts), prev = items[items.length - 1].at;
  const pct = Math.round(100 * (g.pts - prev) / (nx.at - prev));
  return `<a class="card gmini" href="#/garden"><div class="row"><h2 style="margin:0">🏡 My garden</h2><div class="spacer"></div><b>${g.pts} 💧</b></div>
    <div class="gplot sm">${items.slice(-14).map(x => `<span title="${esc(x.name)}">${x.em}</span>`).join('')}</div>
    <div class="meter"><i style="width:${pct}%"></i></div><small class="muted">${nx.at - g.pts} more 💧 to grow a ${esc(nx.name)} ${nx.em}</small></a>`;
}
function viewHome() {
  const p = me();
  countAppUse();
  const total = g => topicsOf(g).length * 3, got = g => topicsOf(g).reduce((s, t) => s + prog(t.id).best, 0);
  const earned = T.filter(t => prog(t.id).best > 0);
  const card = g => `<a class="gcard" style="background:${g.color}" href="#/g/${g.id}"><span class="big">${g.emoji}</span><h2>${g.name}</h2><div>${topicsOf(g.id).length} topics</div><div class="meter"><i style="width:${Math.round(100 * got(g.id) / total(g.id))}%"></i></div><small>★ ${got(g.id)} / ${total(g.id)}</small></a>`;
  app.innerHTML = `<div class="hello"><div class="avatar">${p.av}</div><div><h1>Hi, ${esc(p.name)}!</h1><div class="muted">Pick a grade and start learning.</div></div></div>
    ${instWelcome()}
    ${backupNote()}
    ${instCard()}
    ${goalCard()}
    ${planCard()}
    ${reviewCard()}
    ${placeOffer()}
    ${gardenMini()}
    <div class="grades">${GRADES.filter(g => !g.contest).map(card).join('')}</div>
    <h2 style="margin-top:26px">🏅 Contest Prep</h2><p class="muted" style="margin-top:0">Brain-teaser practice in the style of Math Kangaroo and MOEMS, with timed mock contests. Great once the grade topics feel comfortable.${!cplan() ? ' Preparing for a real contest? A grown-up can make a weekly plan with a countdown on the <a href="#/grownups">Grown-ups</a> page.' : ''}</p>
    <div class="grades">${GRADES.filter(g => g.contest).map(card).join('')}</div>
    <div class="row" style="margin:18px 0"><a class="btn go" href="#/play">🎮 Play: stories and fact challenges</a><a class="btn warn" href="#/w">🖨️ Printable worksheets</a><a class="btn alt" href="#/grownups">👩‍🏫 Grown-ups</a></div>
    <h2>My stickers</h2>${earned.length ? `<div class="shelf">${earned.map(t => `<span title="${esc(t.name)}">${t.icon}</span>`).join('')}</div>` : '<p class="muted">Finish a practice round to earn your first sticker!</p>'}`;
}
function reviewCard() {
  const due = revDue().length;
  if (!due) return '';
  const n = Math.min(due, REVIEW_N);
  return `<div class="card row" style="margin-bottom:16px"><span style="font-size:2.2rem" aria-hidden="true">🔁</span><div><b>Review time!</b><div class="muted">${n} question${n > 1 ? 's' : ''} from earlier days to try again. Remembering makes it stick.</div></div><div class="spacer"></div><a class="btn go" href="#/r">▶ Start review</a></div>`;
}
function backupNote() {
  const k = BK.notice(store, Date.now()); if (!k) return '';
  const body = k === 'first'
    ? '<b>Your stars are saved in this browser, on this device only.</b><div class="muted">Clearing the browser or changing devices would lose them. A grown-up can back them up on the Grown-ups page.</div>'
    : `<b>Time for a backup?</b><div class="muted">${store.bkAt ? `The last backup was ${Math.floor((Date.now() - store.bkAt) / 864e5)} days ago.` : 'Progress has never been backed up.'} A grown-up can save a backup file on the Grown-ups page.</div>`;
  return `<div class="card row bknote" style="margin-bottom:16px"><span style="font-size:2rem" aria-hidden="true">💾</span><div style="flex:1;min-width:200px">${body}</div><a class="btn alt sm" href="#/grownups">👩‍🏫 Grown-ups</a><button class="btn alt sm" data-act="${k === 'first' ? 'bkseen' : 'bklater'}">${k === 'first' ? 'Got it' : 'Later'}</button></div>`;
}
function instCard() {
  if (!me() || !offerInstall()) return '';
  return `<div class="card row instnote" style="margin-bottom:16px"><span style="font-size:2rem" aria-hidden="true">📲</span><div style="flex:1;min-width:200px"><b>Put MathPath on the home screen</b><div class="muted">For grown-ups: it opens like an app, full screen, and works offline.</div></div>
    <a class="btn go sm" href="#/install">How to install</a><button class="btn alt sm" data-act="instlater">Not now</button><button class="btn alt sm" data-act="instnever">Don’t show again</button></div>`;
}
/* first launch from the home screen: a one-time welcome */
function instWelcome() {
  if (!standalone() || inst().welcomed) return '';
  const ios = isIOS();
  return `<div class="card stack instnote" style="margin-bottom:16px"><div class="row"><span style="font-size:2rem" aria-hidden="true">🎉</span><div style="flex:1;min-width:200px"><b>MathPath is on your home screen!</b><div class="muted">It opens full screen and works without the internet. New questions and lessons arrive by themselves when you are online.</div></div></div>
    ${ios ? '<p style="margin:0"><b>Stars missing?</b> On iPhone and iPad the home-screen app keeps its own progress, separate from Safari. A grown-up can back up in Safari (Grown-ups → Back up progress) and restore the file here.</p>' : ''}
    <div class="row"><a class="btn alt sm" href="#/install">About the app</a><button class="btn go sm" data-act="instok">Got it</button></div></div>`;
}

export { viewHome };
