/* Hash routes → screens. Every navigation first stops what the last screen left running (a round in progress counts as left
   early, speech, the mock countdown, the lesson player).

   #/            Home                         #/g/<grade>        topics of a grade (contest grades: mocks too)
   #/t/<topic>   topic page                   #/lesson/<topic>   short lesson
   #/q/<topic>?l= practice round              #/r                review round
   #/place[?go=1] placement check             #/m/<grade>?k=     mock contest (full | mini)
   #/s/<topic>?l= story adventure             #/f/<facts>?l=     fact game
   #/w?…         worksheet maker              #/grownups         Grown-ups (behind the PIN)
   #/garden #/play #/who #/display #/install */
import { adultOk } from '../features/gate.js';
import { closeLesson } from '../features/lesson-player.js';
import { anQuit } from '../features/usage.js';
import { stopSpeech } from '../platform/speech.js';
import { me } from '../state/store.js';
import { setChip } from './effects.js';
import { viewDisplay } from './views/display.js';
import { viewGarden } from './views/garden.js';
import { viewGate } from './views/gate.js';
import { viewGrade } from './views/grade.js';
import { viewGrown } from './views/grownups/index.js';
import { viewHome } from './views/home.js';
import { viewInstall } from './views/install.js';
import { openLesson } from './views/lesson.js';
import { openMock, stopMockTimer } from './views/mock.js';
import { viewPlace } from './views/placement.js';
import { viewPlay } from './views/play.js';
import { openFacts, openPlace, openQuiz, openReview, openStory } from './views/practice.js';
import { viewTopic } from './views/topic.js';
import { viewWho } from './views/who.js';
import { viewWS } from './views/worksheet.js';

function route() {
  anQuit();
  stopSpeech();
  stopMockTimer();
  closeLesson();
  setChip();
  const h = location.hash.slice(1) || '/', [path, qs] = h.split('?'), p = path.split('/').filter(Boolean), qp = new URLSearchParams(qs || '');
  if (p[0] === 'who') return viewWho();
  if (p[0] === 'display') return viewDisplay();
  if (p[0] === 'install') return viewInstall();
  if (!me()) return viewWho();
  if (!p.length) return viewHome();
  if (p[0] === 'g') return viewGrade(p[1]);
  if (p[0] === 't') return viewTopic(p[1]);
  if (p[0] === 'lesson') return openLesson(p[1]);
  if (p[0] === 'q') return openQuiz(p[1], +qp.get('l'));
  if (p[0] === 'r') return openReview();
  if (p[0] === 'place') return qp.get('go') ? openPlace() : viewPlace();
  if (p[0] === 'm') return openMock(p[1], qp.get('k'));
  if (p[0] === 'w') return viewWS(qp);
  if (p[0] === 'grownups') return adultOk() ? viewGrown() : viewGate();
  if (p[0] === 'garden') return viewGarden();
  if (p[0] === 'play') return viewPlay();
  if (p[0] === 's') return openStory(p[1], +qp.get('l'));
  if (p[0] === 'f') return openFacts(p[1], +qp.get('l'));
  viewHome();
}

export { route };
