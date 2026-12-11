/* Short lesson player (MPA-20). #/lesson/<topic>: a 30–90 second illustrated walkthrough from src/content/lessons.js. Scenes
   play by themselves: the caption is shown (always) and read aloud when read-aloud is on for the topic or the 🔊 button is on;
   the next scene starts when the voice has finished (or after a time based on the caption's length when there is no voice).
   Back, pause/play, next and sound; views and finishes are counted per learner (profile.lessons) for the Grown-ups page.

   State LS = { id, t topic, L lesson, i scene, play, sound, end, timer, tok }. tok invalidates timers and speech callbacks
   from an earlier scene. The screen (src/ui/views/lesson.js) subscribes with onLessonChange and redraws on every change. */
import { topic } from '../content/index.js';
import * as LESSON from '../content/lessons.js';
import { rate, readOn } from './settings.js';
import { speak } from './voice.js';
import { stopSpeech } from '../platform/speech.js';
import { me, save } from '../state/store.js';

let LS = null;
let redraw = () => { };
const lesson = () => LS;
const onLessonChange = f => { redraw = f; };
function lsStop() {
  if (!LS) return;
  if (LS.timer) { clearTimeout(LS.timer); LS.timer = null; }
  LS.tok = (LS.tok || 0) + 1;
  stopSpeech();
}
/* leaving the lesson screen */
function closeLesson() { if (LS) { lsStop(); LS = null; } }
/* returns false when the topic has no lesson */
function startLesson(id) {
  const t = topic(id), L = LESSON.LESSONS[id];
  if (!t || !L) return false;
  LS = { id, t, L, i: 0, play: true, sound: readOn(t), end: false, tok: 0 };
  const u = (me().lessons = me().lessons || {}), r = (u[id] = u[id] || { n: 0, done: 0 }); r.n++; r.last = Date.now(); save();
  redraw(); lsRun();
  return true;
}
function lsRun() {
  if (!LS || LS.end) return;
  lsStop();
  const sc = LS.L.scenes[LS.i], tok = LS.tok, ms = LESSON.sceneMs(sc, rate());
  const next = () => { if (LS && LS.tok === tok && LS.play) lsGo(LS.i + 1); };
  const spoke = LS.sound && speak([sc.cap], LS.play ? () => { if (LS && LS.tok === tok) { clearTimeout(LS.timer); LS.timer = setTimeout(next, 1200); } } : null);
  /* with a voice, the end of speech moves on; the timer is only a fallback for voices that never report the end */
  if (LS.play) LS.timer = setTimeout(next, spoke ? ms * 2.5 : ms);
}
function lsGo(i) {
  if (!LS) return;
  if (i >= LS.L.scenes.length) { lsStop(); LS.end = true; LS.play = false; const r = me().lessons && me().lessons[LS.id]; if (r) { r.done++; save(); } return redraw(); }
  LS.i = Math.max(0, i); LS.end = false; redraw(); if (LS.play || LS.sound) lsRun();
}
function lsTogglePlay() { if (!LS) return; LS.play = !LS.play; if (LS.play) { redraw(); lsRun(); } else { lsStop(); redraw(); } }
function lsToggleSound() { if (!LS) return; LS.sound = !LS.sound; if (!LS.sound) { lsStop(); redraw(); if (LS.play) lsRun(); } else { redraw(); lsRun(); } }
function lsReplay() { if (!LS) return; LS.i = 0; LS.end = false; LS.play = true; const r = me().lessons && me().lessons[LS.id]; if (r) { r.n++; save(); } redraw(); lsRun(); }

export { closeLesson, lesson, lsGo, lsReplay, lsTogglePlay, lsToggleSound, onLessonChange, startLesson };
