
/* Short lesson screen (MPA-20); the player itself is src/features/lesson-player.js */
import { gradeOf, topic } from '../../content/index.js';
import { pic as LESSON_PIC } from '../../content/visuals/lesson-parts.js';
import { LV, myLv } from '../../features/learner.js';
import { lesson, onLessonChange, startLesson } from '../../features/lesson-player.js';
import { app, esc, go } from '../dom.js';

const openLesson = id => { onLessonChange(drawLesson); if (!startLesson(id)) go(topic(id) ? '/t/' + id : '/'); };
function drawLesson() {
  const LS = lesson(), { t, L } = LS, g = gradeOf(t.g), n = L.scenes.length, sc = L.scenes[LS.i], l = myLv();
  const fa = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.act : '';
  const dots = `<div class="ls-dots" aria-hidden="true">${L.scenes.map((x, i) => `<i class="${LS.end || i < LS.i ? 'done' : i === LS.i ? 'on' : ''}"></i>`).join('')}</div>`;
  const body = LS.end
    ? `<div class="ls-end"><div style="font-size:3rem" aria-hidden="true">🎉</div><h2 style="margin:0">That’s the lesson!</h2><p class="muted" style="margin:0">Now try it yourself.</p>
       <div class="row" style="justify-content:center"><a class="btn go" href="#/q/${t.id}?l=${l}">▶ Practice · ${LV[l].name}</a><button class="btn alt" data-act="lsreplay">🔁 Watch again</button><a class="btn alt" href="#/t/${t.id}">${t.icon} Back to the topic</a></div></div>`
    : `<div class="ls-stage" id="lsStage">${LESSON_PIC(sc)}</div><p class="ls-cap" id="lsCap"${LS.sound ? '' : ' aria-live="polite"'}>${esc(sc.cap)}</p>`;
  app.innerHTML = `<a class="crumb" href="#/t/${t.id}">✕ Close the lesson</a>
    <section class="card lsplay" aria-labelledby="lsh" style="--gc:${g.color}"><div class="row"><h1 id="lsh">🎬 ${esc(L.name)}</h1><div class="spacer"></div><span class="muted">${LS.end ? `${n} of ${n}` : `Part ${LS.i + 1} of ${n}`}</span></div>
    ${body}${dots}
    ${LS.end ? '' : `<div class="row ls-ctl"><button class="btn alt sm" data-act="lsback" ${LS.i ? '' : 'disabled'} aria-label="Back">◀ Back</button>
      <button class="btn ${LS.play ? 'alt' : 'go'} sm" data-act="lsplay" aria-label="${LS.play ? 'Pause' : 'Play'}">${LS.play ? '⏸ Pause' : '▶ Play'}</button>
      <button class="btn alt sm" data-act="lsnext" aria-label="${LS.i === n - 1 ? 'Finish' : 'Next'}">${LS.i === n - 1 ? 'Finish ▶' : 'Next ▶'}</button>
      <button class="btn alt sm" data-act="lssound" aria-pressed="${LS.sound}" aria-label="Read the captions aloud">${LS.sound ? '🔊 Sound on' : '🔇 Sound off'}</button></div>`}
    <p class="muted" style="margin:0;font-size:.85rem">${esc(t.name)} · ${t.std}</p></section>`;
  const f = fa && document.querySelector(`.lsplay [data-act="${fa}"]:not([disabled])`); if (f) f.focus({ preventScroll: true });
}

export { openLesson };
