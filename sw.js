// Offline cache for the app shell. Bump VERSION when files change.
const VERSION = 'qb-v1.0.2';
const FILES = ['./', 'index.html', 'input.html', 'styles.css', 'manifest.webmanifest',
  'js/app.js', 'js/store.js', 'js/voice.js', 'js/content.js', 'js/planner.js', 'js/kid.js', 'js/parent.js', 'js/report.js', 'js/ui.js', 'js/input.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// Network first (so updates land), cache fallback (so it works offline).
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
