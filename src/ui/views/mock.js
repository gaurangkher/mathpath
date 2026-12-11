
/* Mock contest screens: the timed contest (one question at a time, pills to jump, Finish to hand in) and the result. */
import { gradeMock, mock, mockClock, mockLeft, mockType, ptsOf, startMock } from '../../features/mock.js';
import { goalHtml, growHtml } from '../components/cards.js';
import { mmss } from '../components/format.js';
import { chBody, chCls } from '../components/question.js';
import { app, esc, go } from '../dom.js';
import { mockInsight } from './mock-stats.js';

let timer = null;
const timerText = left => (left >= 0 ? '⏱ ' + mmss(left) : '⏰ over by ' + mmss(left));
function stopMockTimer() { if (timer) { clearInterval(timer); timer = null; } }
function openMock(gid, kind) {
  if (!startMock(gid, kind)) return go('/');
  stopMockTimer();
  timer = setInterval(() => {
    const el = document.getElementById('mtimer'); if (!el) return;
    const left = mockLeft();
    el.textContent = timerText(left); el.classList.toggle('late', left < 0);
  }, 1000);
  drawMock();
}
function drawMock() {
  mockClock();
  const M = mock(), q = M.qs[M.i], g = M.g, n = M.qs.length, left = mockLeft(), cur = M.ans[M.i];
  const ans = q.c ? `<div class="choices${chCls(q)}">${q.c.map(c => `<button class="choice${cur === c ? ' sel' : ''}" data-act="mch" data-v="${esc(c)}">${chBody(q, c)}</button>`).join('')}</div>`
    : `<label class="muted" for="mAns">Type your answer (a whole number)</label><input class="txt mans" id="mAns" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${esc(cur)}" placeholder="Answer">`;
  const unanswered = M.ans.filter(a => a === '').length;
  app.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:8px"><a class="crumb" href="#/g/${g.id}" style="margin:0">✕ Leave mock</a><b id="mtimer" class="mtimer${left < 0 ? ' late' : ''}">${timerText(left)}</b></div>
    <div class="pills" role="group" aria-label="Questions">${M.qs.map((_, k) => `<button class="pill${k === M.i ? ' cur' : ''}${M.ans[k] !== '' ? ' done' : ''}" data-act="mgo" data-i="${k}" aria-label="Question ${k + 1}${M.ans[k] !== '' ? ', answered' : ''}">${k + 1}</button>`).join('')}</div>
    <div class="card qcard" style="--gc:${g.color}"><div class="row" style="justify-content:space-between"><b>Question ${M.i + 1} of ${n}</b><span class="lvb l${q.lv}">${ptsOf(M.i)} point${ptsOf(M.i) > 1 ? 's' : ''}</span></div>
      <div class="qprompt">${q.t}</div><div class="qvis">${q.v}</div>${ans}</div>
    <div class="row" style="justify-content:space-between;margin-top:14px"><button class="btn alt" data-act="mprev" ${M.i === 0 ? 'disabled' : ''}>← Back</button>
      ${M.i < n - 1 ? '<button class="btn" data-act="mnext">Next →</button>' : '<button class="btn go" data-act="mfinish">Finish ✔</button>'}</div>
    ${M.confirm ? `<div class="card" style="margin-top:14px"><b>${unanswered ? unanswered + ' question' + (unanswered > 1 ? 's' : '') + ' not answered yet.' : 'All questions answered.'}</b> Hand in your mock contest?<div class="row" style="margin-top:10px"><button class="btn go" data-act="msubmit">Hand it in</button><button class="btn alt" data-act="mkeep">Keep working</button></div></div>` : (M.i < n - 1 ? '<p style="text-align:center;margin-top:12px"><button class="btn alt sm" data-act="mfinish">Finish early</button></p>' : '')}`;
  window.scrollTo(0, 0);
}

/* typed answer: digits only */
function mockInput(el) {
  const v = el.value.replace(/\D/g, '').slice(0, 8); if (v !== el.value) el.value = v;
  mockType(v);
  const pill = document.querySelector('.pill.cur'); if (pill) pill.classList.toggle('done', v !== '');
}
function handIn() {
  stopMockTimer();
  const { g, kind, cfg, res, score, max, correct, secs, hit, entry: me1, gr } = gradeMock(), M = { kind, cfg };
  const pct = score / max, msg = pct >= .85 ? 'Contest star! 🌟' : pct >= .6 ? 'Strong work! 💪' : pct >= .35 ? 'Good start. Review and try again.' : 'Tough contest! Every puzzle you review makes the next one easier.';
  app.innerHTML = `<div class="card result stack"><div style="font-size:3rem">${pct >= .6 ? '🏅' : '🧩'}</div><h1>${msg}</h1>
    <div class="stats"><div class="stat"><b>${score}/${max}</b>${max === correct ? 'points' : 'points'}</div><div class="stat"><b>${correct}/${res.length}</b>correct</div><div class="stat"><b>${mmss(secs)}</b>of ${M.cfg.min}:00 used</div></div>
    ${goalHtml(hit)}${growHtml(gr)}<div class="row" style="justify-content:center"><a class="btn go" href="#/m/${g.id}?k=${M.kind}" data-remock="1">↻ New mock</a><a class="btn alt" href="#/g/${g.id}">Back to topics</a><a class="btn alt" href="#/w?g=${g.id}&l=4">🖨️ Print a mock</a></div></div>
    ${me1 ? mockInsight(me1, g) : ''}
    <h2 style="margin-top:20px">Review</h2>
    <div class="review">${res.map((r, i) => `<details class="rv ${r.ok ? 'ok' : 'no'}"${r.ok ? '' : ' open'}><summary>${r.ok ? '✅' : r.a === '' ? '⬜' : '❌'} <b>${i + 1}.</b> ${r.ok ? 'Correct' : r.a === '' ? 'Not answered' : 'Your answer: ' + esc(r.a)} <span class="muted">· ${r.pts} pt${r.pts > 1 ? 's' : ''}</span>${r.ok ? '' : ` · Answer: <b>${esc(r.q.a)}</b>`}</summary><div class="qprompt" style="font-size:1.05rem">${r.q.t}</div><div class="qvis">${r.q.v}</div>${r.hit ? `<div class="fb no">🤔 ${r.hit.msg}</div>` : ''}<div class="fb ${r.ok ? 'ok' : 'hint'}">${r.q.e}</div></details>`).join('')}</div>`;
  window.scrollTo(0, 0);
}

export { drawMock, handIn, mockInput, openMock, stopMockTimer };
