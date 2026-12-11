/* How to put MathPath on the home screen of this device (MPA-36). */
import * as INST from '../../core/install.js';
import { instWay } from '../../features/install.js';
import { anEv } from '../../features/usage.js';
import { app, esc } from '../dom.js';

function viewInstall() {
  const w = instWay(), steps = INST.steps(w);
  if (!viewInstall.counted) { viewInstall.counted = 1; anEv('inst', { what: 'ask' }); }
  app.innerHTML = `<a class="crumb" href="#/">← Home</a><div class="stack"><h1>📲 Put MathPath on the home screen</h1>
    <div class="card stack"><h2 style="margin:0">${w === 'installed' ? 'You are using the app' : 'How to install on this device'}</h2>
      <ol class="isteps">${steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
      ${w === 'prompt' ? '<div class="row"><button class="btn go" data-act="install">⬇️ Install MathPath</button></div>' : ''}
      ${INST.ownStorage(w) ? '<p class="fb hint" style="margin:0"><b>Before you install on iPhone, iPad or Mac Safari:</b> the installed app keeps its own progress, separate from the browser. Back up first (Grown-ups → Back up progress), then open the app and restore the file there.</p>' : ''}</div>
    <div class="card stack"><h2 style="margin:0">Why install?</h2><ul style="margin:0">
      <li>Opens from its own icon, full screen, without the browser’s address bar or tabs.</li>
      <li>Works offline: after the first visit every topic, lesson, worksheet and mock contest is stored on the device.</li>
      <li>No account, no ads and nothing to buy. Progress stays on the device (back it up on the Grown-ups page).</li>
      <li>Updates arrive by themselves the next time the app is opened online.</li></ul></div>
    <p class="muted" style="margin:0;font-size:.9rem">MathPath is a web app, so installing takes a few seconds and very little space, and it can be removed like any other app.</p></div>`;
}

export { viewInstall };
