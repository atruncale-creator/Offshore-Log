/* Keeps the whole app on the phone. Raise V whenever any file changes. */
const V = 'offshore-20', FILES = ['./', 'index.html', 'fonts.css', 'app.css', 'geo.js', 'wrecks.js', 'reefs.js', 'lanes.js', 'grounds.js', 'buoys.js', 'gulf-wrecks.js', 'rocks.js','gulf-reefs.js', 'gulf-places.js', 'gulf-buoys.js','coast.json', 'gulf-coast.json','logic.js', 'fishpics.js', 'fishpics.webp', 'app.js', 'asr.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('offshore-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  /* The speech library is kept the first time it loads, so recordings turn into words with no service. Its own store outlives app updates. */
  if (u.origin === 'https://cdn.jsdelivr.net' && u.pathname.startsWith('/npm/@huggingface/transformers@')) return e.respondWith(caches.open('speech-lib').then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok) e.waitUntil(c.put(e.request, n.clone())); return n; }))));
  if (u.origin !== location.origin || /\/(erddap|cwerd|ndbc|wx)\//.test(u.pathname)) return; /* satellite data is passed straight through */
  /* Only the app's own store is searched. Searching every store meant going through each saved map picture in turn on every request. A page asked for with no service falls back to the app itself. */
  e.respondWith(caches.open(V).then(c => c.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request).catch(x => e.request.mode === 'navigate' ? c.match('index.html').then(i => i || Promise.reject(x)) : Promise.reject(x)))));
});
