/* On-device notifications (daily-goal and mock-day reminders). Shown through the service worker when one is running, so they
   also appear while an installed app is in the background; otherwise with the Notification constructor. */
import { httpOrigin } from './device.js';

const notifySupported = () => 'Notification' in window;
/* 'granted' | 'denied' | 'default', or 'none' when the browser has no notifications */
const permission = () => (notifySupported() ? Notification.permission : 'none');
const canNotify = () => permission() === 'granted';

/* asks once; cb(permission) */
function requestPermission(cb) {
  if (permission() === 'granted') return cb('granted');
  const pr = Notification.requestPermission(cb); if (pr && pr.then) pr.then(cb);
}

function notify(title, opt) {
  const direct = () => { try { new Notification(title, opt); } catch (e) { } };
  if (navigator.serviceWorker && navigator.serviceWorker.ready && httpOrigin()) navigator.serviceWorker.ready.then(reg => reg.showNotification(title, opt)).catch(direct);
  else direct();
}

export { canNotify, notify, permission, requestPermission };
