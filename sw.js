// Offline cache for the app shell. Bump VERSION when files change.
const VERSION = 'qb-v2.5.0';
// Voice clips are named after their content and never change, so they outlive app updates.
const AUDIO = 'qb-audio';
const FILES = ['./', 'index.html', 'input.html', 'styles.css', 'manifest.webmanifest',
  'js/app.js', 'js/store.js', 'js/voice.js', 'js/content.js', 'js/planner.js', 'js/kid.js', 'js/parent.js', 'js/report.js', 'js/ui.js', 'js/input.js',
  'js/adventure.js', 'js/art.js', 'js/art-worlds.js', 'js/fx.js', 'js/packs.js', 'js/stage.js', 'js/plan.js', 'js/topics.js', 'js/sheets.js', 'js/parentplan.js', 'js/today.js', 'js/weather.js', 'js/levels.js', 'js/everyday.js', 'js/record.js', 'js/preview.js', 'js/places.js', 'changes.json',
  'fonts/sora-latin-600-normal.woff2', 'fonts/sora-latin-700-normal.woff2',
  'fonts/andika-latin-400-normal.woff2', 'packs/index.json', 'packs/underwater-1.json', 'packs/underwater-2.json', 'packs/space-1.json', 'packs/space-2.json', 'packs/earth-1.json', 'packs/earth-2.json', 'packs/animals-1.json', 'packs/animals-2.json', 'packs/nature-1.json', 'packs/nature-2.json', 'packs/history-1.json', 'packs/history-2.json', 'packs/money-1.json', 'packs/money-2.json', 'audio/manifest.json',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== AUDIO).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// Network first (so updates land), cache fallback (so it works offline).
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (/\/audio\/.+\.mp3$/.test(e.request.url)) { e.respondWith(caches.open(AUDIO).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })))); return; }
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
