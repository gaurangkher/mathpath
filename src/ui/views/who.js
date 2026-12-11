/* "Who's learning today?": pick a learner or add a new one with an avatar. */
import { askPersist } from '../../features/backup.js';
import { AVS, addLearner } from '../../features/learner.js';
import { store } from '../../state/store.js';
import { app, esc, go, val } from '../dom.js';
import { persistState } from './grownups/backup.js';

let sel = AVS[0];
function viewWho() {
  const names = Object.keys(store.profiles);
  sel = AVS[0];
  app.innerHTML = `<div class="stack"><h1>Who’s learning today?</h1>
    ${names.length ? `<div class="profiles">${names.map(n => `<button data-act="pick" data-n="${esc(n)}"><span>${store.profiles[n].av}</span>${esc(n)}</button>`).join('')}</div><p class="muted">or add someone new:</p>` : '<p class="muted">Create a learner so progress and stars are saved on this device.</p>'}
    <div class="card"><input class="txt" id="newName" maxlength="16" placeholder="Name" autocomplete="off">
    <div class="avs" id="avs">${AVS.map((a, i) => `<button data-act="av" data-a="${a}" class="${i ? '' : 'on'}" aria-label="avatar ${a}">${a}</button>`).join('')}</div>
    <button class="btn go" data-act="create">Let’s go! 🎉</button></div></div>`;
}
function pickAvatar(el) {
  document.querySelectorAll('#avs button').forEach(b => b.classList.toggle('on', b === el));
  sel = el.dataset.a;
}
function createLearner() {
  if (!addLearner(val('newName'), sel)) { document.getElementById('newName').focus(); return; }
  /* MPA-32: ask the browser to keep the data once there is something to keep */
  askPersist(() => { if (location.hash === '#/grownups') persistState(); });
  go('/');
}

export { createLearner, pickAvatar, viewWho };
