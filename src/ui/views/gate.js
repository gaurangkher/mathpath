/* The grown-up PIN gate in front of the Grown-ups page (MPA-16): choose, enter or reset the PIN. */
import { gateState } from '../../features/gate.js';
import { app, esc } from '../dom.js';

const pinIn = (id, label) => `<input class="txt pin" id="${id}" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" aria-label="${label}" placeholder="••••">`;
function viewGate(err) {
  const { mode, q: gateQ } = gateState();
  const body = mode === 'set'
    ? `<h2 style="margin:0">Choose a grown-up PIN</h2><p class="muted" style="margin:0">The Grown-ups area shows progress and settings. Pick a 4-digit PIN so children go straight to practice. It is saved only on this device.</p>
       <label>New PIN ${pinIn('pin1', 'New PIN')}</label><label>Type it again ${pinIn('pin2', 'Repeat PIN')}</label><button class="btn go" data-act="pinset">Save PIN and open</button>`
    : mode === 'enter'
      ? `<h2 style="margin:0">Grown-ups only</h2><p class="muted" style="margin:0">Enter your 4-digit PIN.</p><label>PIN ${pinIn('pin1', 'PIN')}</label>
         <button class="btn go" data-act="pinok">Open</button><button class="btn alt sm" data-act="pinforgot">Forgot the PIN?</button>`
      : `<h2 style="margin:0">Reset the PIN</h2><p class="muted" style="margin:0">To check you are a grown-up, work this out (a calculator is fine):</p>
         <label><b style="font-size:1.4rem">${gateQ.t} =</b> <input class="txt" id="pinq" inputmode="numeric" pattern="[0-9]*" maxlength="5" autocomplete="off" aria-label="Answer"></label>
         <button class="btn go" data-act="pinreset">Reset PIN</button><button class="btn alt sm" data-act="pinback">Back</button>`;
  app.innerHTML = `<a class="crumb" href="#/">← Home</a><div class="card stack gate">${err ? `<div class="fb no" role="alert">${esc(err)}</div>` : ''}${body}</div>`;
  const f = document.getElementById('pin1') || document.getElementById('pinq'); if (f) f.focus();
}

export { viewGate };
