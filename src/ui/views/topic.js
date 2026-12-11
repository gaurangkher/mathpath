/* A topic page: Learn card, short lesson button, strategies, level picker, practice and play links, the "Try it at home" activity and grown-up notes. */
import { ACTS } from '../../content/activities.js';
import { CSTRAT, STRATS, gradeOf, topic } from '../../content/index.js';
import * as LESSON from '../../content/lessons.js';
import { NOTES } from '../../content/notes.js';
import * as PLAY from '../../core/play.js';
import { LV, lvStars, myLv, prog } from '../../features/learner.js';
import { store } from '../../state/store.js';
import { starsHtml } from '../components/badges.js';
import { app, esc, go } from '../dom.js';

const LVNOTE = { 1: 'Smaller numbers, fewer answer choices, a 💡 hint button (objects, then a picture, then the number sentence), and 3 tries per question.', 2: 'Grade-level questions with 2 tries.', 3: 'Bigger numbers and trickier questions. One try per question and no hints.' };
/* MPA-42: adult-facing notes, hidden from learners unless a grown-up turns them on in Grown-ups settings */
function notesHtml(t) {
  const n = NOTES[t.id];
  if (!store.notes || !n) return '';
  return `<details class="card gnotes"><summary>👩‍🏫 For grown-ups: about this topic</summary>
    <h4>Why it matters</h4><p style="margin:0">${n.why}</p>
    <h4>Common misconceptions</h4><ul>${n.mis.map(x => `<li>${x.m}<br><span class="fix">Try: ${x.fix}</span></li>`).join('')}</ul>
    <h4>Talk about it</h4><ol>${n.ask.map(q => `<li>${q}</li>`).join('')}</ol></details>`;
}
/* MPA-41: "Try it at home" hands-on activity for a grown-up and child, folded on the lesson page and printable as a card */
function homeBody(a) {
  return `<p class="hmeta">⏱️ ${esc(a.time)}</p><h4>You need</h4><ul>${a.mat.map(m => `<li>${esc(m)}</li>`).join('')}</ul>
    <h4>What to do</h4><ol>${a.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
    <h4>Talk about it</h4><p class="htalk">💬 ${esc(a.talk)}</p>${a.more ? `<p class="hmore">${esc(a.more)}</p>` : ''}`;
}
function homeHtml(t, l) {
  const a = ACTS[t.id]; if (!a) return '';
  return `<details class="card homeact"><summary>🏠 Try it at home: ${esc(a.name)}</summary>${homeBody(a)}
    <div class="row"><a class="btn alt sm" href="#/w?t=${t.id}&l=${l}&home=1">🖨️ Print the activity card</a></div></details>`;
}
const homeCard = t => { const a = ACTS[t.id]; return a ? `<section class="sheet homecard"><header><h2>🏠 Try it at home: ${esc(a.name)}</h2><div>${esc(t.name)} · ${esc(gradeOf(t.g).name)} · ${t.std}</div></header>${homeBody(a)}<div class="footer-note">MathPath activity card · for a grown-up and a child together</div></section>` : ''; };
/* MPA-46: one Learn card per named strategy the topic practises (name, how it works, a worked example) */
function stratHtml(t) {
  const S = STRATS || {}, ids = (t.st || []).filter(id => S[id]);
  /* MPA-27: contest topics list the problem-solving strategies their solutions use, and explain the hint ladder */
  const C = CSTRAT || {}, cs = (t.cs || []).filter(k => C[k]);
  if (cs.length) return `<h3 style="margin-top:14px">Problem-solving strategies</h3><div class="strats">${cs.map(k => `<div class="strat"><b>${C[k].ic} ${C[k].n}</b><p>${C[k].how}</p></div>`).join('')}</div>
    <p class="muted" style="margin-bottom:0">💡 Stuck in practice? The hint button gives a nudge first, then the strategy to use, then the full solution. Every solution names its strategy.</p>`;
  if (!ids.length) return '';
  return `<h3 style="margin-top:14px">Strategies</h3><div class="strats">${ids.map(id => `<div class="strat"><b>${S[id].name}</b><p>${S[id].how}</p><p class="ex">${S[id].ex}</p></div>`).join('')}</div>`;
}
function viewTopic(id) {
  const t = topic(id); if (!t) return go('/');
  const g = gradeOf(t.g), l = myLv();
  app.innerHTML = `<a class="crumb" href="#/g/${g.id}">← ${g.name}</a>
    <div class="stack" style="--gc:${g.color}"><div class="card lesson"><div class="row"><span style="font-size:2.4rem">${t.icon}</span><div><h1 style="margin:0">${esc(t.name)}</h1><small class="muted">${t.std}</small></div></div>
    <div class="row" style="margin-top:14px"><h3 style="margin:0">Learn</h3>${lessonBtn(t)}</div><ul>${t.learn.map(l => `<li>${l}</li>`).join('')}</ul><div class="demo">${t.demo()}</div>${stratHtml(t)}</div>
    <div class="card stack"><h3 style="margin:0">Choose a level</h3>
      <div class="lvpick" role="group" aria-label="Difficulty level">${[1, 2, 3].map(n => `<button data-act="lvl" data-l="${n}" data-id="${t.id}" class="l${n}${n === l ? ' on' : ''}" aria-pressed="${n === l}"><span>${LV[n].ic} ${LV[n].name}</span>${starsHtml(lvStars(t.id, n))}</button>`).join('')}</div>
      <p class="muted lvnote">${LVNOTE[l]}</p></div>
    <div class="row"><a class="btn go" href="#/q/${t.id}?l=${l}">▶ Practice · ${LV[l].name}</a>${!g.contest ? `<a class="btn alt" href="#/s/${t.id}?l=${l}">📖 Story adventure</a>${PLAY.topicFacts(t.id).map(f => `<a class="btn alt" href="#/f/${f}?l=${l}">⚡ Beat your best: ${esc(PLAY.FACTS[f].name)}</a>`).join('')}` : ''}<a class="btn alt" href="#/w?t=${t.id}&l=${l}">🖨️ Print worksheet</a></div>
    <div class="row muted">Best: ${starsHtml(prog(t.id).best)} &nbsp; Rounds played: ${prog(t.id).att}</div>${homeHtml(t, l)}${notesHtml(t)}</div>`;
}
const lessonBtn = t => LESSON.has(t.id) ? `<a class="btn go sm lsbtn" href="#/lesson/${t.id}">🎬 Watch the lesson <span class="lsmin">(about ${LESSON.minutes(t.id)} min)</span></a>` : '';

export { homeCard, viewTopic };
