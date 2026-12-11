/* The Grown-ups page: dashboard, backup, play stats, goal and contest plan settings, usage counts, learner settings, placement, reports and progress tables. */
import { ACTS } from '../../../content/activities.js';
import { GRADES, gradeOf, topic, topicsOf } from '../../../content/index.js';
import * as LESSON from '../../../content/lessons.js';
import { NOTES } from '../../../content/notes.js';
import { askPersist } from '../../../features/backup.js';
import { gardenItems, gardenOf } from '../../../features/garden.js';
import { canPrompt } from '../../../features/install.js';
import { lvStars, prog } from '../../../features/learner.js';
import { revAll, revDue } from '../../../features/review.js';
import { readMode } from '../../../features/settings.js';
import { listMisses, missLink } from '../../../features/worksheet.js';
import { hasSpeech, standalone } from '../../../platform/device.js';
import { me, store } from '../../../state/store.js';
import { starsHtml } from '../../components/badges.js';
import { gradeShort } from '../../components/format.js';
import { app, esc } from '../../dom.js';
import { planSettings } from '../contest-plan.js';
import { mockBest } from '../grade.js';
import { bkHtml, persistState } from './backup.js';
import { dashHtml, misRows } from './dashboard.js';
import { goalSettings } from './goals.js';
import { modesHtml } from './play-stats.js';
import { repRows } from './reports.js';
import { anHtml } from './usage.js';

function lessonsHtml() {
  const ids = Object.keys(LESSON.LESSONS).filter(topic), w = (me() && me().lessons) || {}, seen = ids.filter(id => w[id]);
  return `<p class="muted" style="margin:0;font-size:.9rem">🎬 Short lessons (about a minute, with captions and read-aloud) play from the lesson page${me() ? `; ${esc(me().name)} has watched ${seen.length} of ${ids.length}` : ''}. Replay one: ${ids.map(id => { const t = topic(id); return `<a href="#/lesson/${id}">${gradeShort(t)} · ${esc(LESSON.LESSONS[id].name)}</a>${w[id] && w[id].done ? ' ✓' : ''}`; }).join(', ')}.</p>`;
}
/* ---------- grown-ups ---------- */
function viewGrown() {
  const rows = GRADES.map(g => `<h3>${g.name}</h3>${g.contest ? mockBest(g) : ''}<table class="prog"><tr><th>Topic</th><th>🟢</th><th>🟡</th><th>🔴</th><th>Rounds</th></tr>${topicsOf(g.id).map(t => `<tr><td>${t.icon} ${esc(t.name)}</td>${[1, 2, 3].map(l => `<td>${starsHtml(lvStars(t.id, l))}</td>`).join('')}<td>${prog(t.id).att}</td></tr>`).join('')}</table>`).join('');
  app.innerHTML = `<a class="crumb" href="#/">← Home</a><div class="stack"><div class="row"><h1 style="margin:0">Grown-ups</h1><div class="spacer"></div><button class="btn alt sm" data-act="lock">🔒 Lock</button><button class="btn alt sm" data-act="pinchange">Change PIN</button></div>
    ${dashHtml()}
    ${bkHtml()}
    ${modesHtml()}
    ${goalSettings()}
    ${planSettings()}
    ${anHtml()}
    <div class="card stack"><h3>Settings for ${me() ? esc(me().name) : 'this learner'}</h3>
      <p style="margin:0"><a href="#/display">Aa Display options</a>: larger text, an easy-read font, reduced motion and high contrast (for this device).</p>
      <div class="row readset"><label>🔊 Read questions aloud <select id="readMode">${[['auto', 'Kindergarten and Grade 1 (default)'], ['on', 'Every grade'], ['off', 'Off (🔊 button only)']].map(o => `<option value="${o[0]}" ${o[0] === readMode() ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label>
        <label>Speed <select id="readRate">${[['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']].map(o => `<option value="${o[0]}" ${o[0] === (store.rate || 'normal') ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label>
        <button class="btn alt sm" data-act="testvoice">▶ Test the voice</button></div>
      <p class="muted" style="margin:-4px 0 0;font-size:.9rem">When reading is on, each question and its answer choices are read out, and every choice has its own 🔊 button. Uses the best voice on this device; voices stored on the device also work offline.${hasSpeech() ? '' : ' <b>This browser has no speech voices.</b>'}</p>
      <label class="row"><input type="checkbox" id="notesToggle" ${store.notes ? 'checked' : ''} style="width:22px;height:22px"> Show teacher/parent notes on lesson pages</label>
      <p class="muted" style="margin:-4px 0 0;font-size:.9rem">Background, common misconceptions and discussion questions, folded away at the bottom of the lesson. Available so far for: ${Object.keys(NOTES).filter(topic).map(id => { const t = topic(id); return `<a href="#/t/${id}">${gradeShort(t)} · ${esc(t.name)}</a>`; }).join(', ')}.</p>
      ${lessonsHtml()}
      <p class="muted" style="margin:0;font-size:.9rem">🏠 “Try it at home” activities (everyday objects, about 15 minutes) are on the lesson page and print with worksheets for: ${Object.keys(ACTS).filter(topic).map(id => { const t = topic(id); return `<a href="#/t/${id}">${gradeShort(t)} · ${esc(t.name)}</a>`; }).join(', ')}.</p>
      ${canPrompt() ? '<div class="row"><button class="btn" data-act="install">⬇️ Install MathPath on this device</button><a class="btn alt sm" href="#/install">More about installing</a></div>' : `<p class="muted" style="margin:0">${standalone() ? '📲 MathPath is installed on this device.' : '📲 <a href="#/install">Put MathPath on the home screen</a>: step-by-step for this device. After the first visit the app works offline.'}</p>`}
      ${me() ? `<p class="muted" style="margin:0">🔁 Review list: ${revAll().length} question type${revAll().length === 1 ? '' : 's'} to revisit (${revDue().length} due today). Missed questions come back after 1 and 3 days and leave the list after two correct reviews in a row.</p>` : ''}
      ${me() ? `<p class="muted" style="margin:0">🏡 Garden: ${gardenOf(me()).pts} growth points, ${gardenItems(gardenOf(me()).pts).length} plants and animals. Points come from effort (finishing rounds, fixing mistakes, coming back on a new day), never from speed or perfect scores, and are never taken away.</p>` : ''}
      <div class="row"><a class="btn warn" href="#/w">🖨️ Make a worksheet</a>${me() && listMisses().length ? `<a class="btn warn" href="${missLink(listMisses(), 4)}">🎯 Worksheet from mistakes</a>` : ''}<button class="btn alt" data-act="who">Switch learner</button></div>
      ${me() && !listMisses().length ? '<p class="muted" style="margin:0;font-size:.9rem">🎯 A worksheet from mistakes appears here once there are missed questions on the review list.</p>' : ''}</div>
    ${me() ? `<div class="card stack"><h3 style="margin:0">🧭 Placement check</h3>${me().place && me().place.grade ? `<p style="margin:0">Last result (${new Date(me().place.date).toLocaleDateString()}): start in <b>${gradeOf(me().place.grade).name}</b> with ${me().place.topics.map(topic).filter(Boolean).map(t => `<a href="#/t/${t.id}">${esc(t.name)}</a>`).join(', ')}. ${me().place.right} of ${me().place.n} answers were right.</p>` : `<p class="muted" style="margin:0">${me().place && me().place.skipped ? 'Skipped: the learner chose where to start.' : 'Not taken yet.'} The check takes about 6 to 15 questions and never changes stars.</p>`}<div class="row"><a class="btn alt sm" href="#/place">🧭 ${me().place && me().place.grade ? 'Take it again' : 'Take the check'}</a></div></div>` : ''}
    <div class="card stack"><h3 style="margin:0">🚩 Reported questions (${(store.reports || []).length})</h3>${repRows()}</div>
    ${me() ? `<div class="card stack"><h3 style="margin:0">🤔 Common mix-ups</h3><p class="muted" style="margin:0">Wrong answers that match a typical mistake. Useful for choosing what to practice together.</p>${misRows()}</div>` : ''}
    <div class="card">${rows}<button class="btn alt sm" data-act="reset" style="margin-top:14px">Reset progress for this learner</button></div>
    <p class="muted" style="font-size:.85rem">Progress is stored only on this device (see Back up and restore above). Grade 1, 2, 3 and 5 topic titles and order follow enVisionMath Common Core (Pearson, 2012–2015). Kindergarten and Grade 4 use the 14- and 16-topic Common Core lists from secondary sources and may differ slightly from your edition. Questions are original practice items, not copied from the books. MathPath is an independent project and is not affiliated with or endorsed by Pearson or Savvas Learning Company.</p></div>`;
  persistState(); askPersist();
}

export { viewGrown };
