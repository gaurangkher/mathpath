/* MathPath start-up: content is installed when src/content/index.js is first imported; then the saved store is loaded, the
   page-wide listeners are attached and the first screen is drawn. */
import { planTick } from './features/contest-plan.js';
import { remindTick } from './features/goals.js';
import { installed, setInstallPrompt } from './features/install.js';
import { anQuit } from './features/usage.js';
import { httpOrigin } from './platform/device.js';
import { initStore, onStatus, save, storeStatus } from './state/store.js';
import { applyA11y, warnBar } from './ui/effects.js';
import { bindEvents } from './ui/events.js';
import { route } from './ui/router.js';
import { installTestHooks } from './ui/test-hooks.js';

initStore();
onStatus(warnBar);
installTestHooks();
bindEvents();

/* a round left before the end counts as a drop-off at that question (usage counts, MPA-33) */
window.addEventListener('pagehide', () => anQuit());
window.addEventListener('hashchange', route);
/* MPA-36: the browser offers to install; the Grown-ups and Install pages show a button for it */
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); setInstallPrompt(e); if (/^#\/(grownups|install)$/.test(location.hash)) route(); });
window.addEventListener('appinstalled', installed);
/* reminders are checked every minute while the app is open (MPA-14, MPA-28) */
setInterval(remindTick, 60000);
setInterval(planTick, 60000);

applyA11y();
warnBar();
if (!storeStatus().saveErr) save();
route();
if ('serviceWorker' in navigator && httpOrigin()) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
}
