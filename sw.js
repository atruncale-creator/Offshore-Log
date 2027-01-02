/* Keeps the whole app on the phone. Raise V whenever any file changes. */
const V = 'offshore-35', FILES = ['./', 'index.html', 'open.js', 'theme.css', 'fonts/Saira-400.woff2', 'fonts/Saira-500.woff2', 'fonts/Saira-700.woff2', 'fonts/SairaCondensed-700.woff2', 'fonts/ChakraPetch-500.woff2', 'fonts/ChakraPetch-600.woff2', 'fonts/ChakraPetch-700.woff2', 'app.css', 'geo.js', 'logic.js', 'fishpics.js', 'fishpics.webp', 'regionpics.js', 'regionpic.webp', 'app.js', 'asr.js', 'stations.js', 'lerc.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon.png', 'email-logo.png'];
/* The marks and shoreline of each region (regions/) are not in this list: the app fetches the ones its owner chose and keeps them in the map store, which outlives updates. */
/* An update only downloads the files that changed. For each file the copy from the last version is offered back to the server by its tag (ETag); "not changed" (304) costs a few bytes and the old copy is carried over, anything else is downloaded fresh. The server is asked about every file every time, so a changed file is never missed. With no earlier copy the file is checked against what the page itself just loaded, so a first visit does not download everything twice. If any file fails, the whole update fails and the phone keeps the version it has. */
const take = async (c, old, f) => {
  let was; for (const k of old) if ((was = await (await caches.open(k)).match(f))) break;
  const tag = was && was.ok && was.headers.get('etag'); let r = null;
  if (tag) { try { r = await fetch(f, {cache: 'no-store', headers: {'If-None-Match': tag}}); } catch (_) { r = null; } if (r && r.status === 304) r = was; else if (r && !r.ok) r = null; }
  if (!r) r = await fetch(f, {cache: 'no-cache'});
  if (!r.ok) throw new Error('could not get ' + f);
  /* Some hosts (Cloudflare Pages) answer "index.html" by sending the browser on to "/". A kept copy of such an answer cannot open a page, so it is kept as a plain answer instead. */
  return c.put(f, r.redirected ? new Response(r.body, {status: r.status, statusText: r.statusText, headers: r.headers}) : r);
};
self.addEventListener('install', e => e.waitUntil(Promise.all([caches.open(V), caches.keys()]).then(([c, k]) => { const old = k.filter(x => x.startsWith('offshore-') && x !== V); return Promise.all(FILES.map(f => take(c, old, f))); }).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('offshore-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  /* The speech library is kept the first time it loads, so recordings turn into words with no service. Its own store outlives app updates. */
  if (u.origin === 'https://cdn.jsdelivr.net' && u.pathname.startsWith('/npm/@huggingface/transformers@')) return e.respondWith(caches.open('speech-lib').then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok) e.waitUntil(c.put(e.request, n.clone())); return n; }))));
  if (u.origin !== location.origin || /\/(erddap|cwerd|ndbc|wx)\//.test(u.pathname)) return; /* satellite data is passed straight through */
  /* Only the app's own store is searched. Searching every store meant going through each saved map picture in turn on every request. A page asked for with no service falls back to the app itself. */
  e.respondWith(caches.open(V).then(c => c.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request).catch(x => e.request.mode === 'navigate' ? c.match('index.html').then(i => i || Promise.reject(x)) : Promise.reject(x)))));
});
