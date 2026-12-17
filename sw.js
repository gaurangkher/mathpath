/* MathPath service worker: cache-first app shell so it works fully offline. */
const CACHE = 'mathpath-v21';
const ASSETS = ['./', './index.html', './styles.css', './app.js', './errlog.js', './curriculum.js', './curriculum35.js', './qtypes.js', './variety.js', './interact.js', './contest.js', './notes.js', './activities.js', './dashboard.js', './mockstats.js', './habit.js', './plan.js', './speech.js', './worked.js', './play.js', './lessons.js', './backup.js', './analytics.js', './install.js', './i18n.js', './i18n_es.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
    const copy = res.clone();
    if (res.ok && new URL(e.request.url).origin === location.origin) caches.open(CACHE).then(c => c.put(e.request, copy));
    return res;
  }).catch(() => e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
});
