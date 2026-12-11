/* Install the app (MPA-36). #/install explains how to put MathPath on the home screen for this browser (src/core/install.js
   picks the way), with a one-tap button where the browser offers an install prompt. Home shows a small card after the learner
   finished a round (until installed, "Don't show again", or for 14 days after "Not now"). The first launch from the home
   screen shows a welcome card, and on iPhone / iPad (where the app keeps its own storage, separate from Safari) it says how
   to bring progress across. Install settings are per device: store.inst = { at, never, snooze, welcomed }. */
import * as AN from '../core/analytics.js';
import * as INST from '../core/install.js';
import { today } from './time.js';
import { anEv } from './usage.js';
import { installEnv, standalone } from '../platform/device.js';
import { me, save, store } from '../state/store.js';

/* the browser's deferred install prompt (beforeinstallprompt), when it offered one */
let installEv = null;
const canPrompt = () => !!installEv;
const setInstallPrompt = ev => { installEv = ev; };
const instWay = () => INST.way(installEnv(!!installEv));
const inst = () => (store.inst = store.inst || {});
/* shows the browser's install prompt; done() after the user answered */
function instPrompt(done) {
  if (!installEv) return;
  const ev = installEv; installEv = null;
  ev.prompt();
  (ev.userChoice || Promise.resolve({})).then(c => { if (c && c.outcome === 'accepted') { inst().at = Date.now(); anEv('inst', { what: 'ok' }); save(); } done(); }, () => done());
}
/* the app was installed (appinstalled event) */
function installed() { installEv = null; inst().at = inst().at || Date.now(); save(); }
/* how many rounds the learner finished, for when to offer the install card */
const roundsPlayed = () => ((me().log || []).length) + Object.values(me().prog || {}).reduce((n, p) => n + (p.att || 0), 0);
const offerInstall = () => INST.offer(store.inst, Date.now(), roundsPlayed(), instWay());
const installLater = () => { store.inst = INST.snooze(inst(), Date.now()); save(); };
const installNever = () => { inst().never = 1; save(); };
const installWelcomed = () => { inst().welcomed = Date.now(); if (!inst().at) inst().at = Date.now(); save(); };
/* MPA-33: one "used as an app" count per week */
function countAppUse() { const p = me(); if (standalone() && p.anAppWk !== AN.week(today())) { p.anAppWk = AN.week(today()); anEv('inst', { what: 'app' }); save(); } }

export { canPrompt, countAppUse, inst, instPrompt, instWay, installLater, installNever, installWelcomed, installed, offerInstall, setInstallPrompt };
