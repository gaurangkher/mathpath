/* The question screen and the round result screens, for every round that runs on the question session engine
   (src/features/practice.js): practice, review, placement check, story adventure and fact game.

   This module only draws and reacts: what an answer means, hints, scoring and saving are all decided by the engine. */
import { gradeOf } from '../../content/index.js';
import * as SAY from '../../core/speech-text.js';
import { LV } from '../../features/learner.js';
import { PLACE_MAX, finishPlace, startPlace } from '../../features/placement.js';
import { finishFacts, finishStory, startFacts, startStory } from '../../features/play-modes.js';
import { advance, answer, beginQuestion, closeWorked, current, finishQuiz, finishReview, hintStep, isLast, keyInput, ladderStep, nextIsSolution, openWorked, session, startQuiz, startReview, workedMore, workedOffered } from '../../features/practice.js';
import { REP_WHY, alreadyReported, reportQuestion } from '../../features/reports.js';
import { REVIEW_N } from '../../features/review.js';
import { calm, readOn } from '../../features/settings.js';
import { sayQ, speak } from '../../features/voice.js';
import { missLink } from '../../features/worksheet.js';
import { starsHtml } from '../components/badges.js';
import { goalHtml, growHtml } from '../components/cards.js';
import { fmtScore, lvTag } from '../components/format.js';
import { answerArea, misList } from '../components/question.js';
import { app, esc, go } from '../dom.js';
import { burst } from '../effects.js';
import { showPlaceResult } from './placement.js';
import * as IA from '../widgets/hands-on.js';

/* ---------- starting a round (from the router) ---------- */
const run = (ok, back) => (ok ? renderQ() : go(back));
const openQuiz = (id, l) => run(startQuiz(id, l), '/');
const openReview = () => run(startReview(), '/');
const openPlace = () => { startPlace(); renderQ(); };
const openStory = (id, l) => run(startStory(id, l), '/play');
const openFacts = (fid, l) => run(startFacts(fid, l), '/play');

/* ---------- the question ---------- */
function renderQ() {
  const Z = session(), q = current(), ql = beginQuestion();
  const g = gradeOf(Z.t.g), hasTok = q.t.includes('{_}');
  const blank = q.c ? '<span class="blank">?</span>' : '<span class="blank" id="blank">&nbsp;&nbsp;</span>';
  const bar = Z.place ? Math.round(Z.i * 100 / PLACE_MAX) : Math.round(Z.i * 100 / Z.n);
  app.innerHTML = `<a class="crumb" href="${Z.story || Z.facts ? '#/play' : Z.review || Z.place ? '#/' : '#/t/' + Z.t.id}">✕ Quit</a>
    <div class="qtop"><div class="bar"><i style="width:${bar}%;background:${g.color}"></i></div><b>${Z.place ? `Question ${Z.i + 1}` : `${Z.i + 1}/${Z.n}`}</b>${Z.place ? '<span class="lvb l2">🧭 Placement</span>' : `<span class="lvb l${ql}">${Z.review ? '🔁 ' : ''}${LV[ql].ic} ${LV[ql].name}</span>`}${(ql === 1 || q.cl) && !Z.place ? `<button class="speak" data-act="hint" id="hintBtn" aria-label="Hint${q.cl ? ', step 1 of 3' : q.h ? `, step 1 of ${q.h.length}` : ''}">💡</button>` : ''}<button class="speak" data-act="speak" aria-label="Read aloud">🔊</button><button class="speak rep" data-act="report" aria-label="Report this question" title="Report a confusing question">🚩</button></div>
    ${Z.review ? `<div class="muted" style="margin:-4px 0 8px">Review · ${Z.t.icon} ${esc(Z.t.name)}</div>` : ''}${Z.place ? `<div class="muted" style="margin:-4px 0 8px">${Z.t.icon} ${esc(Z.t.name)}</div>` : ''}${Z.story ? storyHead() : ''}${Z.facts ? factHead() : ''}<div class="card qcard"><div class="qprompt">${q.t.replace('{_}', blank)}</div><div class="qvis">${q.ia ? IA.html(q) : q.v}</div>${answerArea(q, readOn(Z.t), hasTok)}<div id="hintbox"></div><div id="fb"></div><div id="wkbox"></div><div id="repbox"></div></div>`;
  /* MPA-21: hands-on questions (q.ia) draw their own widget in place of the picture and answer with a Check button */
  if (q.ia) IA.mount(app.querySelector('.qvis'), q);
  if (readOn(Z.t)) { if (Z.story) speak([Z.i ? '' : Z.story.intro, Z.story.ch[Z.i].say, q.say || q.t, SAY.choices(q)]); else sayQ(q); }
  window.scrollTo(0, 0);
}
/* story adventure: the hero walks along a trail of the five scenes; scenes already passed are ticked */
function storyHead() {
  const Z = session(), st = Z.story, ch = st.ch[Z.i];
  const trail = st.ch.map((c, i) => `<span class="${i < Z.i ? 'done' : i === Z.i ? 'here' : ''}">${i === Z.i ? st.hero : i < Z.i ? '✔' : c.em}</span>`).join('<i></i>') + `<i></i><span>${st.end.em}</span>`;
  return `<div class="card scene"><div class="row" style="gap:8px"><b>📖 ${esc(st.title)}</b><span class="muted">Part ${Z.i + 1} of ${Z.n}</span></div>
    <div class="trail" aria-hidden="true">${trail}</div>${Z.i ? '' : `<p class="sintro">${esc(st.intro)}</p>`}<p class="ssay"><span class="sem" aria-hidden="true">${ch.em}</span> ${esc(ch.say)}</p></div>`;
}
const storyFb = ok => { const Z = session(); return Z.story ? `<div class="fb story">${Z.story.hero} ${esc(ok ? Z.story.ch[Z.i].win : Z.story.ch[Z.i].miss)}</div>` : ''; };
function factHead() {
  const Z = session(), b = Z.best;
  return `<div class="fhead card"><b>${Z.facts.ic} ${esc(Z.facts.name)}</b><span>Right first try: <b>${Z.score}</b></span>${b ? `<span>Your best: <b>${b.ok}</b> of ${b.n}</span>` : '<span class="muted">First try at this one!</span>'}<span class="muted">No clock. Take your time.</span></div>`;
}

/* ---------- answering ---------- */
function showBlank() { const b = document.getElementById('blank'); if (b) b.innerHTML = session().input || '&nbsp;&nbsp;'; }
/* a keypad button or a typed key: digits, '.', 'del' or 'enter' */
function keyPress(v) {
  const Z = session(); if (!Z || Z.locked) return;
  const val = keyInput(v);
  if (v === 'enter') { if (val != null) submit(val); return; }
  showBlank();
}
/* MPA-21: the Check button of a hands-on question */
function checkHandsOn() {
  const Z = session(); if (!Z || Z.locked) return;
  const v = IA.value();
  if (v == null) { const fb = document.getElementById('fb'); if (fb) fb.innerHTML = `<div class="fb hint">${esc(IA.needMsg())}</div>`; return; }
  submit(v);
}
function submit(val) {
  const Z = session(); if (!Z || Z.locked) return;
  const q = current(), fb = document.getElementById('fb'), r = answer(val);
  /* built after the engine settled the question: in a placement check, that decides whether another question follows */
  const next = () => { const last = isLast(); return `<div style="margin-top:12px;text-align:center"><button class="btn go" data-act="next" id="nextBtn">${last ? (Z.review ? 'Finish review ✅' : Z.place ? 'See my starting point 🧭' : Z.story ? 'See the ending 🎉' : Z.facts ? 'See my score ⚡' : 'See my stars ⭐') : Z.story ? 'On with the story →' : 'Next →'}</button></div>`; };
  const choices = () => document.querySelectorAll('.choice');
  const endHandsOn = ok => { if (q.ia) { IA.lock(ok); const cb = document.getElementById('iaCheck'); if (cb) cb.remove(); } };
  if (r.ok) {
    if (r.first) burst();
    endHandsOn(true);
    choices().forEach(b => { if (b.dataset.v === String(val)) b.classList.add('right'); });
    if (readOn(Z.t)) speak([Z.tries === 0 ? 'Great job!' : 'You got it!', Z.story ? Z.story.ch[Z.i].win : '']);
    fb.innerHTML = `<div class="fb ok">${r.first ? '🎉 Great job!' : '✅ You got it!'}${Z.sol && !Z.tries ? ' <span class="muted">You used the full solution, so this one does not count toward stars. Next time, try stopping at the strategy hint.</span>' : ''}${q.e ? `<p>${q.e}</p>` : ''}</div>` + storyFb(true) + (Z.tries ? wkBtn(q) : '') + next();
  } else {
    choices().forEach(b => { if (b.dataset.v === String(val)) { b.classList.add('wrong'); b.disabled = true; } });
    if (r.done) {
      choices().forEach(b => { if (b.dataset.v === q.a) b.classList.add('right'); });
      endHandsOn(false);
      if (readOn(Z.t)) speak([`${Z.place ? 'Good try!' : 'Not quite.'} The answer is ${q.cv ? 'picture ' + q.a : q.a}${q.u ? ' ' + q.u : ''}.`, Z.story ? Z.story.ch[Z.i].miss : '']);
      fb.innerHTML = Z.place ? `<div class="fb hint">Good try! The answer is <b>${esc(q.a)}</b>${q.u ? ' ' + q.u : ''}. Let’s keep going. 💪</div>` + next()
        : `<div class="fb no">Not quite. The answer is <b>${esc(q.a)}</b>${q.u ? ' ' + q.u : ''}.${Z.hit ? `<p class="mis">🤔 ${Z.hit.msg}</p>` : ''}${q.e ? `<p>${q.e}</p>` : ''}</div>` + storyFb(false) + wkBtn(q) + next();
    } else {
      showBlank();
      if (readOn(Z.t)) speak([r.hit ? r.hit.msg + ' Try again.' : 'Almost! Try one more time.']);
      fb.innerHTML = `<div class="fb hint">${r.hit ? `🤔 ${r.hit.msg} Try again. 💪` : `Almost! ${r.ladder ? '💡 Here is a hint. 👇' : q.lv === 1 ? (r.staged ? '💡 Here is a hint. 👇' : '💡 Hint: ' + Z.t.learn[0]) : 'Look again and try one more time. 💪'}`}</div>`;
      if (r.staged || r.ladder) showHint();
    }
  }
  const nb = document.getElementById('nextBtn'); if (nb) nb.focus({ preventScroll: true });
}
/* the Next button (or Enter): the next question, or the round's result screen */
function nextQ() {
  const r = advance();
  if (r === 'next') return renderQ();
  if (r === 'place') return showPlaceResult(finishPlace());
  if (r === 'review') return showReviewResult(finishReview());
  if (r === 'story') return showStoryResult(finishStory());
  if (r === 'facts') return showFactsResult(finishFacts());
  showQuizResult(finishQuiz());
}
const sayCurrent = () => sayQ(current());
const sayChoice = v => { const q = current(); if (q) speak(SAY.choices({ c: [v], cv: q.cv })); };

/* ---------- hints ----------
   MPA-39 staged hints: each 💡 press shows the next stage, from objects to a drawn model to the number sentence.
   Questions without q.h keep the topic's Learn card as the hint. */
const HSTAGE = ['🧸 Use objects', '✏️ Draw it', '🔢 Write it'];
/* MPA-27 contest hint ladder (q.cl): a nudge, then the strategy to use, then the full solution. Practice only (never in a
   mock), at every level. Opening the full solution before answering asks to press once more first, because the question
   then no longer counts toward stars. */
const CSTAGE = ['👉 Nudge', '🧭 Strategy', '📝 Full solution'];
const scrollNew = box => { const nw = box.querySelector('.hstage.new'); if (nw && nw.scrollIntoView) nw.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); };
function showLadder(q, hb, btn) {
  if (nextIsSolution() && btn && !btn.dataset.sure) { btn.dataset.sure = '1'; btn.setAttribute('aria-label', 'Show the full solution (this question will not count toward stars)'); hb.insertAdjacentHTML('beforeend', '<div class="fb hint solwarn">📝 Press 💡 again to see the full solution. If you look before answering, this question will not count toward your stars.</div>'); return; }
  const hs = ladderStep();
  hb.innerHTML = `<div class="fb hint hints ladder">${q.cl.slice(0, hs).map((h, i) => `<div class="hstage${i === hs - 1 ? ' new' : ''}"><b>${i + 1}. ${CSTAGE[i]}</b>${h}</div>`).join('')}</div>`;
  if (btn) { const done = hs >= 3; btn.disabled = done; btn.setAttribute('aria-label', done ? 'All hints shown' : `Hint, step ${hs + 1} of 3`); }
  scrollNew(hb);
}
function showHint() {
  const Z = session(), q = Z && current(), hb = document.getElementById('hintbox'), btn = document.getElementById('hintBtn');
  if (!q || !hb) return;
  if (q.cl) return showLadder(q, hb, btn);
  if (!q.h) { hb.innerHTML = `<div class="fb hint">💡 ${Z.t.learn.join(' ')}</div>`; return; }
  const hs = hintStep();
  hb.innerHTML = `<div class="fb hint hints">${q.h.slice(0, hs).map((h, i) => `<div class="hstage${i === hs - 1 ? ' new' : ''}"><b>${q.h.length > 1 ? `${i + 1}. ` : ''}${HSTAGE[q.h.length === 3 ? i : Math.min(2, i + 3 - q.h.length)]}</b>${h}</div>`).join('')}</div>`;
  if (btn) { const done = hs >= q.h.length; btn.disabled = done; btn.setAttribute('aria-label', done ? 'All hints shown' : `Hint, step ${hs + 1} of ${q.h.length}`); }
  scrollNew(hb);
}

/* ---------- worked examples (MPA-12): "Show me how" ---------- */
const wkBtn = q => workedOffered(q) ? `<div class="wkrow"><button class="btn alt sm" data-act="wk" id="wkBtn" aria-controls="wkbox" aria-expanded="false">📖 Show me how</button></div>` : '';
function showWorked() {
  const Z = session(), q = Z && current(), box = document.getElementById('wkbox'), btn = document.getElementById('wkBtn');
  if (!q || !box) return;
  if (Z.wk) { box.innerHTML = ''; closeWorked(); if (btn) { btn.setAttribute('aria-expanded', 'false'); btn.textContent = '📖 Show me how'; } return; }
  const w = openWorked();
  if (!w) { box.innerHTML = `<div class="fb hint">💡 ${Z.t.learn.join(' ')}</div>`; return; }
  if (btn) { btn.setAttribute('aria-expanded', 'true'); btn.textContent = '📖 Hide the example'; }
  drawWorked(false);
  if (readOn(Z.t)) sayWorked();
  const c = box.querySelector('.wk'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
}
function drawWorked(grew) {
  const Z = session(), w = Z && Z.wk, box = document.getElementById('wkbox'); if (!w || !box) return;
  const more = w.shown < w.steps.length, n = w.steps.length;
  const ch = w.choices ? `<div class="wk-ch">${w.choices.map(c => `<span class="${!more && c === w.a ? 'on' : ''}">${esc(c)}</span>`).join('')}</div>` : '';
  box.innerHTML = `<section class="card wk" aria-labelledby="wkh"><div class="row"><h3 id="wkh" style="margin:0">📖 Here’s how</h3><span class="lvb l${w.level}">${w.rep.ic} With ${w.rep.name}</span><div class="spacer"></div><button class="speak" data-act="wksay" aria-label="Read the example aloud">🔊</button></div>
    <p class="muted" style="margin:4px 0 8px">A new question of the same kind, with different numbers.</p>
    <div class="wk-q">${w.q}</div>${ch}${w.pic ? `<div class="wk-pic">${w.pic}</div>` : ''}
    <ol class="wk-steps" aria-live="polite">${w.steps.slice(0, w.shown).map((s, i) => `<li${grew && i === w.shown - 1 ? ' class="new"' : ''}>${s}</li>`).join('')}${more && w.mode === 'last' ? '<li class="wk-mine">🙋 Your turn: what is the last step?</li>' : ''}</ol>
    ${more ? `<button class="btn ${w.mode === 'last' ? 'warn' : 'alt'} sm" data-act="wkmore" id="wkMore">${w.mode === 'last' ? '✔ Check my thinking' : `Next step ▸ <span class="muted">(${w.shown} of ${n})</span>`}</button>` : ''}</section>`;
}
function moreWorked() {
  const Z = session(); if (!Z || !Z.wk) return;
  const step = workedMore(); drawWorked(true);
  if (readOn(Z.t)) speak([step]);
  const b = document.getElementById('wkMore') || document.getElementById('nextBtn'); if (b) b.focus({ preventScroll: true });
}
function sayWorked() {
  const Z = session(), w = Z && Z.wk; if (!w) return;
  speak([w.say || w.q].concat(w.steps.slice(0, w.shown)));
}

/* ---------- report a question (MPA-22) ---------- */
function repForm() {
  const box = document.getElementById('repbox'); if (!box || !session()) return;
  if (box.innerHTML) { box.innerHTML = ''; return; }
  if (alreadyReported()) { box.innerHTML = '<div class="fb hint">🚩 Thanks, this question is already reported.</div>'; return; }
  box.innerHTML = `<div class="card repform" role="group" aria-label="Report this question"><b>🚩 What is wrong with this question?</b>
    <div class="repwhy">${Object.entries(REP_WHY).map(([k, v]) => `<button class="btn alt sm" data-act="repwhy" data-w="${k}" aria-pressed="false">${v}</button>`).join('')}</div>
    <input class="txt sm" id="repNote" maxlength="140" placeholder="Anything else? (optional, for grown-ups)" autocomplete="off">
    <div class="row"><button class="btn warn sm" data-act="repsend" disabled>Send report</button><button class="btn alt sm" data-act="report">Cancel</button></div></div>`;
}
function repPick(el) {
  document.querySelectorAll('[data-act="repwhy"]').forEach(b => { b.classList.toggle('on', b === el); b.setAttribute('aria-pressed', b === el); });
  const s = document.querySelector('[data-act="repsend"]'); if (s) s.disabled = false;
}
function repSend() {
  const on = document.querySelector('[data-act="repwhy"].on'); if (!on) return;
  if (!reportQuestion(on.dataset.w, (document.getElementById('repNote') || {}).value || '')) return;
  document.getElementById('repbox').innerHTML = '<div class="fb ok">🚩 Thank you! A grown-up can send this report from the Grown-ups page.</div>';
}

/* ---------- result screens ---------- */
function showReviewResult(r) {
  const msg = r.ok === r.n ? 'You remembered them all! 🧠' : r.ok >= r.n / 2 ? 'Great remembering! 🧠' : 'Good practice! These will come back to help you remember.';
  app.innerHTML = `<div class="card result stack"><div style="font-size:3rem">🔁</div><h1>${msg}</h1>
    <div class="stats"><div class="stat"><b>${r.ok}/${r.n}</b>right on first try</div><div class="stat"><b>${r.retired}</b>learned for good 🌟</div>${r.later ? `<div class="stat"><b>${r.later}</b>coming back another day</div>` : ''}</div>
    <p class="muted" style="margin:0">Review rounds help you remember. They don’t change your stars.</p>${misList(r.mis)}${goalHtml(r.hit)}${growHtml(r.gr)}
    <div class="row" style="justify-content:center">${r.left ? `<a class="btn go" href="#/r" data-rerev="1">🔁 Review ${Math.min(r.left, REVIEW_N)} more</a>` : ''}<a class="btn" href="#/">🏠 Home</a></div></div>`;
  if (r.ok) burst();
  window.scrollTo(0, 0);
}
function showQuizResult(r) {
  const { t, l, stars, lvs, endL } = r, id = t.id;
  const msg = stars === 3 ? 'Amazing work! 🌟' : stars === 2 ? 'Great job! Keep going!' : stars === 1 ? 'Nice try! Practice makes it easier.' : 'Good effort! Read the lesson and try again.';
  app.innerHTML = `<div class="card result stack"><div style="font-size:3rem">${stars ? '🏆' : '💪'}</div><h1>${msg}</h1><div>${starsHtml(stars)}</div>
    <div class="stats"><div class="stat"><b>${fmtScore(r.score)}/10</b>points (right on first try)</div><div class="stat"><b>${lvTag(endL)}</b>level you ended on</div><div class="stat"><b>${lvs[l]}★</b>best on ${LV[l].name}</div></div>
    <p class="muted" style="margin:0">Your path: ${r.path.map(lvTag).join(' → ')}${r.half ? `<br>Questions easier than ${LV[l].name} count half a point.` : ''}</p>
    ${l === 3 && stars === 3 ? '<p><b>💎 Hard master!</b></p>' : ''}${misList(r.mis)}${goalHtml(r.hit)}${growHtml(r.gr)}
    ${r.missed.length ? `<p style="margin:0"><a class="btn alt sm" href="${missLink(r.missed, l)}">🖨️ Worksheet from this round’s mistakes</a></p>` : ''}
    <div class="row" style="justify-content:center">${r.up ? `<a class="btn warn" href="#/q/${id}?l=${r.up}">Try ${LV[r.up].name} ${LV[r.up].ic}</a>` : ''}${r.down ? `<a class="btn warn" href="#/q/${id}?l=${r.down}">Try ${LV[r.down].name} ${LV[r.down].ic} first</a>` : ''}<a class="btn go" href="#/q/${id}?l=${l}" data-redo="1">↻ Practice again</a>${r.reviewDue ? '<a class="btn alt" href="#/r">🔁 Review</a>' : ''}${r.next ? `<a class="btn" href="#/t/${r.next.id}">Next topic →</a>` : ''}<a class="btn alt" href="#/w?t=${id}">🖨️ Worksheet</a><a class="btn alt" href="#/g/${t.g}">All topics</a></div></div>`;
  if (stars) burst();
  window.scrollTo(0, 0);
}
function showStoryResult(r) {
  const Z = session(), st = Z.story;
  app.innerHTML = `<div class="card result stack"><div style="font-size:3rem">${st.end.em}</div><h1>The end!</h1><p class="story-end"><b>${esc(st.title)}:</b> ${esc(st.end.say)}</p>
    <div class="stats"><div class="stat"><b>${r.ok}/${Z.n}</b>right on the first try</div>${Z.fix ? `<div class="stat"><b>${Z.fix}</b>mistake${Z.fix > 1 ? 's' : ''} fixed 💪</div>` : ''}<div class="stat"><b>${lvTag(Z.l)}</b>level</div></div>
    <p class="muted" style="margin:0">Story rounds don’t change your stars. Any missed questions come back in Review.</p>${misList(Z.mis)}${goalHtml(r.hit)}${growHtml(r.gr)}
    <div class="row" style="justify-content:center"><a class="btn go" href="#/s/${Z.t.id}?l=${Z.l}" data-replay="1">📖 Another story</a><a class="btn alt" href="#/t/${Z.t.id}">${Z.t.icon} ${esc(Z.t.name)}</a><a class="btn alt" href="#/play">🎮 Play</a><a class="btn" href="#/">🏠 Home</a></div></div>`;
  if (readOn(Z.t)) speak([st.end.say]);
  burst(); window.scrollTo(0, 0);
}
function showFactsResult(r) {
  const Z = session(), ok = r.ok;
  app.innerHTML = `<div class="card result stack"><div style="font-size:3rem">${r.r.isNew ? '🏅' : '⚡'}</div><h1>${ok} right on the first try!</h1><p class="fmsg">${esc(r.msg)}</p>
    <div class="stats"><div class="stat"><b>${ok}/${Z.n}</b>this round</div><div class="stat"><b>${r.r.best.ok}/${r.r.best.n}</b>your best on ${LV[Z.l].name}</div>${Z.fix ? `<div class="stat"><b>${Z.fix}</b>fixed 💪</div>` : ''}</div>
    ${misList(Z.mis)}${goalHtml(r.hit)}${growHtml(r.gr)}
    <div class="row" style="justify-content:center"><a class="btn go" href="#/f/${Z.fid}?l=${Z.l}" data-replay="1">⚡ Try again</a>${Z.l < 3 && ok >= 9 ? `<a class="btn warn" href="#/f/${Z.fid}?l=${Z.l + 1}">Try ${LV[Z.l + 1].name} ${LV[Z.l + 1].ic}</a>` : ''}<a class="btn alt" href="#/play">🎮 Play</a><a class="btn" href="#/">🏠 Home</a></div></div>`;
  if (readOn(Z.t)) speak([r.msg]);
  if (ok) burst(); window.scrollTo(0, 0);
}

export { checkHandsOn, keyPress, moreWorked, nextQ, openFacts, openPlace, openQuiz, openReview, openStory, repForm, repPick, repSend, sayChoice, sayCurrent, sayWorked, showHint, showWorked, submit };
