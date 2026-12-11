/* Page-wide event delegation. Buttons and links carry data-act="name" (and data-* values); form controls are matched by
   id. Each handler calls a feature (src/features) to change state and then the view that redraws. ACTIONS maps every
   data-act name to its handler, so adding a button means adding one entry here. */
import { backupDownload, backupLater, backupRead, backupRestore, backupSeen, backupShare, cancelRestore, wipeAll } from '../features/backup.js';
import { planDraft, planField, planIcs, planMake, planReady, planRebuild, planRemove, setPlanNotify } from '../features/contest-plan.js';
import { changePin, enterPin, forgotPin, gateBack, lockGate, resetPin, setPin } from '../features/gate.js';
import { REMIND_FIELD, remindIcs, setGoal, setRemind, setRemindNotify } from '../features/goals.js';
import { canPrompt, instPrompt, installLater, installNever, installWelcomed } from '../features/install.js';
import { pickLearner, resetLearner, setLevel } from '../features/learner.js';
import { lesson, lsGo, lsReplay, lsTogglePlay, lsToggleSound } from '../features/lesson-player.js';
import { mock, mockChoose, mockConfirm, mockGo } from '../features/mock.js';
import { skipPlace } from '../features/placement.js';
import { current, session } from '../features/practice.js';
import { clearReports, reportsText } from '../features/reports.js';
import { setA11y, setNotes, setRate, setReadMode } from '../features/settings.js';
import { hasCounts, setCounting, usageDownload, usageSummary } from '../features/usage.js';
import { speak } from '../features/voice.js';
import { applyCode, hasSheet, wsAllTopics, wsCode, wsNewSeed, wsNoTopics, wsPlain, wsSet, wsSetTopics } from '../features/worksheet.js';
import { copyText } from '../platform/files.js';
import { dismissLoadWarn, me } from '../state/store.js';
import { go, val } from './dom.js';
import { applyA11y, setChip } from './effects.js';
import { route } from './router.js';
import { viewGate } from './views/gate.js';
import { viewGrown } from './views/grownups/index.js';
import { setAnMsg } from './views/grownups/usage.js';
import { viewHome } from './views/home.js';
import { drawMock, handIn, mockInput, openMock } from './views/mock.js';
import { viewPlay } from './views/play.js';
import { checkHandsOn, keyPress, moreWorked, nextQ, openPlace, openQuiz, openReview, repForm, repPick, repSend, sayChoice, sayCurrent, sayWorked, showHint, showWorked, submit } from './views/practice.js';
import { viewTopic } from './views/topic.js';
import { createLearner, pickAvatar } from './views/who.js';
import { drawWS, refreshSheets } from './views/worksheet.js';

/* links to the page that is already showing: start again instead of doing nothing */
const SAME_PAGE = [
  ['[data-redo]', () => { const Z = session(); openQuiz(Z.t.id, Z.l); }],
  ['a[href="#/place?go=1"]', () => openPlace()],
  ['[data-rerev]', () => openReview()],
  ['[data-remock]', () => { const M = mock(); openMock(M.g.id, M.kind); }],
  ['[data-replay]', () => route()],
];

const ACTIONS = {
  /* learners */
  profile: () => go('/who'),
  who: () => go('/who'),
  av: el => pickAvatar(el),
  create: () => createLearner(),
  pick: el => { pickLearner(el.dataset.n); go('/'); },
  lvl: el => { setLevel(el.dataset.l); viewTopic(el.dataset.id); },
  plvl: el => { setLevel(el.dataset.l); viewPlay(); },
  placeskip: () => { skipPlace(); return /^#?\/?$/.test(location.hash) ? viewHome() : go('/'); },

  /* answering */
  ch: el => submit(el.dataset.v),
  iacheck: () => checkHandsOn(),
  k: el => keyPress(el.dataset.v),
  next: () => nextQ(),
  hint: () => showHint(),
  speak: () => sayCurrent(),
  saych: el => sayChoice(el.dataset.v),
  wk: () => showWorked(),
  wkmore: () => moreWorked(),
  wksay: () => sayWorked(),
  report: () => repForm(),
  repwhy: el => repPick(el),
  repsend: () => repSend(),

  /* mock contests */
  mgo: el => { mockGo(+el.dataset.i); mockConfirm(false); drawMock(); },
  mch: el => { mockChoose(el.dataset.v); drawMock(); },
  mprev: () => { mockGo(mock().i - 1); mockConfirm(false); drawMock(); },
  mnext: () => { mockGo(mock().i + 1); drawMock(); },
  mfinish: () => { mockConfirm(true); drawMock(); },
  mkeep: () => { mockConfirm(false); drawMock(); },
  msubmit: () => handIn(),

  /* worksheets */
  wsall: () => { wsAllTopics(); drawWS(); },
  wsnone: () => { wsNoTopics(); drawWS(); },
  wsnew: () => { wsNewSeed(); refreshSheets(); },
  wsplain: () => { wsPlain(); drawWS(); },
  wscode: () => { if (applyCode(val('codeIn'))) history.replaceState(null, '', '#/w?c=' + encodeURIComponent(wsCode())); drawWS(); },
  print: () => { if (hasSheet()) window.print(); },

  /* short lessons */
  lsnext: () => { if (lesson()) lsGo(lesson().i + 1); },
  lsback: () => { if (lesson()) lsGo(lesson().i - 1); },
  lsplay: () => lsTogglePlay(),
  lssound: () => lsToggleSound(),
  lsreplay: () => lsReplay(),

  /* read-aloud */
  testvoice: () => speak(['Hi! 3/4 + 1/4 = 1. 12 − 5 = {_}']),

  /* grown-up PIN */
  pinset: () => gateDone(setPin(val('pin1'), val('pin2'))),
  pinok: () => gateDone(enterPin(val('pin1'))),
  pinforgot: () => { forgotPin(); viewGate(); },
  pinback: () => { gateBack(); viewGate(); },
  pinreset: () => viewGate(resetPin(val('pinq'))),
  pinchange: () => { changePin(); viewGate(); },
  lock: () => { lockGate(); go('/'); },
  reset: () => { if (confirm('Reset all stars, stickers, review questions, mix-up counts, mock history, the streak, the garden and fact-game best scores for ' + me().name + '?')) { resetLearner(); viewGrown(); } },

  /* daily goal reminders and the contest plan (MPA-14, MPA-28) */
  remindics: () => remindIcs(),
  planmake: () => { planMake(); viewGrown(); },
  planics: () => planIcs(),
  planrebuild: () => { planRebuild(); viewGrown(); },
  plancancel: () => { if (confirm('Remove the contest plan for ' + me().name + '? Stars and mock results stay.')) { planRemove(); viewGrown(); } },

  /* reported questions */
  repcopy: el => copyOrShow(reportsText(), () => { el.textContent = '✅ Copied'; }, () => { const ta = document.getElementById('repOut'); if (ta) { ta.hidden = false; ta.value = reportsText(); ta.select(); } }),
  repclear: () => { if (confirm('Clear the list of reported questions on this device?')) { clearReports(); viewGrown(); } },

  /* back up, restore, delete everything, Home notices (MPA-32) */
  bkdown: () => { backupDownload(); viewGrown(); },
  bkshare: () => backupShare(viewGrown),
  bkrestore: () => { if (backupRestore()) { setChip(); viewGrown(); } },
  bkcancel: () => { cancelRestore(); viewGrown(); },
  bkseen: () => { backupSeen(); viewHome(); },
  bklater: () => { backupLater(); viewHome(); },
  bkwipe: () => { if (!wipeAll(val('delConfirm'))) return viewGrown(); setChip(); go('/who'); },
  warnok: () => dismissLoadWarn(),

  /* install (MPA-36) */
  install: () => { if (canPrompt()) instPrompt(route); },
  instlater: () => { installLater(); viewHome(); },
  instnever: () => { installNever(); viewHome(); },
  instok: () => { installWelcomed(); viewHome(); },

  /* usage counts (MPA-33) */
  andown: () => usageDownload(),
  ancopy: () => copyOrShow(JSON.stringify(usageSummary(), null, 1), () => { setAnMsg('✅ Copied. Paste it into an email or message to share it.'); viewGrown(); }, () => { const d = document.querySelector('.ancard details:last-of-type'); if (d) d.open = true; }),
};

/* the PIN gate: open the Grown-ups page, or show the gate again with the problem */
const gateDone = err => (err ? viewGate(err) : viewGrown());
/* copy text to the clipboard; fallback() when that is not possible here */
function copyOrShow(text, done, fallback) { copyText(text).then(done, fallback); }

/* form controls by id: change events */
const CHANGES = {
  readMode: el => setReadMode(el.value),
  readRate: el => { setRate(el.value); speak(['This is how fast I will read.']); },
  notesToggle: el => setNotes(el.checked),
  anToggle: el => {
    if (el.checked) { setCounting(true); setAnMsg('✅ Counting is on. Thank you!'); }
    else if (!hasCounts() || confirm('Turn off counting and delete the usage counts on this device?')) { setCounting(false); setAnMsg(''); }
    else el.checked = true;
    viewGrown();
  },
  bkFile: el => backupRead(el.files && el.files[0], viewGrown),
  goalN: el => { setGoal(el.value); viewGrown(); },
  remindOn: el => { setRemind('on', el.checked); viewGrown(); },
  remindAt: el => { setRemind(REMIND_FIELD.remindAt, el.value); viewGrown(); },
  remindQs: el => { setRemind(REMIND_FIELD.remindQs, el.value); viewGrown(); },
  remindQe: el => { setRemind(REMIND_FIELD.remindQe, el.value); viewGrown(); },
  remindNotify: el => setRemindNotify(el.checked, viewGrown),
  planNotify: el => setPlanNotify(el.checked, viewGrown),
};

function onClick(e) {
  for (const [sel, fn] of SAME_PAGE) {
    const a = e.target.closest(sel);
    if (a && location.hash === a.getAttribute('href')) { e.preventDefault(); return fn(); }
  }
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act;
  if (ACTIONS[a]) ACTIONS[a](el);
}
function onInput(e) {
  const el = e.target;
  if (el.id === 'planOther') {
    const d = planDraft(), was = !!d.other.trim(); d.other = el.value;
    if (was !== !!d.other.trim()) { const b = document.querySelector('[data-act="planmake"]'); if (b) b.disabled = !planReady(d); }
    return;
  }
  if (el.id === 'mAns' && mock()) mockInput(el);
}
function onChange(e) {
  const el = e.target;
  if (el.name && el.name.startsWith('a11y-')) { setA11y(el.name.slice(5), el.value); applyA11y(); return; }
  if (CHANGES[el.id]) return CHANGES[el.id](el);
  /* MPA-28: contest plan form (a draft until "Make the plan") */
  const pf = /^plan(C|G|Date|Wd|At|Ok)$/.exec(el.id);
  if (pf) { planField(pf[1], el); return viewGrown(); }
  /* worksheet maker controls */
  const k = el.dataset && el.dataset.ws; if (!k) return;
  if (k === 't') { wsSetTopics([...document.querySelectorAll('[data-ws="t"]:checked')].map(c => c.value)); return refreshSheets(); }
  if (wsSet(k, el) === 'draw') drawWS(); else refreshSheets();
}
function onKey(e) {
  if (e.key === 'Enter' && /^(pin1|pin2|pinq)$/.test(e.target.id)) { e.preventDefault(); const b = document.querySelector('.gate .btn.go'); if (b) b.click(); return; }
  if (lesson() && /^#\/lesson\//.test(location.hash) && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); if (!lesson().end) lsGo(lesson().i + (e.key === 'ArrowRight' ? 1 : -1)); return; }
  if (e.target.id === 'codeIn' && e.key === 'Enter') { e.preventDefault(); const b = document.querySelector('[data-act="wscode"]'); if (b) b.click(); return; }
  /* typing answers on a question screen */
  const Z = session();
  if (!Z || !/^#\/(q\/|r\b|place\b|s\/|f\/)/.test(location.hash) || Z.locked && e.key !== 'Enter') return;
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  const q = current();
  if (Z.locked && e.key === 'Enter') { const nb = document.getElementById('nextBtn'); if (nb) { e.preventDefault(); nextQ(); } return; }
  if (q.c || q.ia) return;
  if (/^\d$/.test(e.key)) keyPress(e.key);
  else if (e.key === '.' && q.k === 'dec') keyPress('.');
  else if (e.key === 'Backspace') keyPress('del');
  /* preventDefault: submit() focuses the Next button, and an unprevented Enter would also click it and skip the feedback */
  else if (e.key === 'Enter' && Z.input) { e.preventDefault(); keyPress('enter'); }
}

function bindEvents() {
  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('keydown', onKey);
}

export { bindEvents };
