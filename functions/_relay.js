/* Shared by the pass-through modules in this folder, which the Cloudflare Worker runs (worker/index.js). They keep the shape of Cloudflare Pages Functions (onRequest, [[path]] file names) but nothing here depends on Pages. This file exports no onRequest, so it is not a route itself.

   The app cannot read NOAA's satellite and buoy servers straight from a web page, and the paid weather key must never reach the device,
   so a few fixed paths on this site pass requests on. This file is the one place that decides what may pass:
   - only GET, only from this site's own pages, only to the fixed host of that path, only for paths on its allow-list (it is not an open proxy);
   - the answer keeps its status and type and stays compressed as the far server sent it;
   - good answers are kept at Cloudflare's edge for a while, so many devices looking at the same water share one request to NOAA;
   - nothing is logged, so positions in the requests are not written down here.
   On Netlify the same paths are served by netlify.toml and netlify/functions/wx.mjs. */

const TIMEOUT = 25000; /* NOAA's satellite servers can take 10 to 15 s for a first picture; the app gives up at 12 to 20 s itself */
const SPARE = 2 * 86400, SPARE_WAIT = 12000; /* how long past fresh a kept copy is held in case NOAA fails, and how long NOAA gets when such a copy is on hand */

const json = (status, o, cc = 'no-store') => new Response(JSON.stringify(o), {status, headers: {'content-type': 'application/json', 'cache-control': cc}});

/* Only this site's own pages may use a relay. Browsers say so in sec-fetch-site; older ones are judged by the page address they send. */
export function ours(request) {
  const site = request.headers.get('sec-fetch-site'), ref = request.headers.get('referer') || '';
  return site ? site === 'same-origin' : ref.startsWith(new URL(request.url).origin + '/');
}

/* base: the far address the path is added to. allow: what the rest of the path must look like. keep(url): {browser, edge} seconds for a good answer.
   extra: text added to the far query (the weather key), never part of what is kept or sent back. */
export async function relay(context, {base, path, allow, keep, extra = ''}) {
  const {request} = context;
  if (request.method !== 'GET') return new Response('Method not allowed', {status: 405, headers: {allow: 'GET'}});
  if (!allow.test(path)) return new Response('Not found', {status: 404, headers: {'cache-control': 'no-store'}});
  if (!ours(request)) return new Response('Not allowed', {status: 403, headers: {'cache-control': 'no-store'}});
  const u = new URL(request.url), k = keep(u), gz = /\bgzip\b/.test(request.headers.get('accept-encoding') || '');
  const head = (type, enc, ok) => { const h = new Headers({'content-type': type, 'cache-control': ok ? `public, max-age=${k.browser}` : 'no-store', vary: 'accept-encoding', 'x-content-type-options': 'nosniff'}); if (enc) h.set('content-encoding', enc); return h; };
  /* One kept copy per address, held at Cloudflare's edge exactly as NOAA sent it (still compressed). It is stored as plain bytes with its type and
     compression noted beside it, so nothing between here and the device compresses it a second time. A device that cannot take gzip (none in practice) skips the kept copies.
     A copy is fresh for k.edge seconds and is held for SPARE longer. Past fresh, NOAA is asked again; if NOAA does not answer or answers with a fault,
     the held copy is sent instead (for a minute at a time on the device), so a slow or broken hour at NOAA does not leave the map empty. */
  const cache = gz && k.edge > 0 && typeof caches !== 'undefined' && caches.default, key = new Request(u.origin + u.pathname + u.search, {method: 'GET'});
  const from = (hit, fresh) => { const enc = hit.headers.get('x-enc') || '', h = head(hit.headers.get('x-type') || 'application/octet-stream', enc, true); if (!fresh) h.set('cache-control', 'public, max-age=60'); return new Response(hit.body, {status: 200, headers: h, encodeBody: enc ? 'manual' : 'automatic'}); };
  let spare = null;
  if (cache) { try { const hit = await cache.match(key); if (hit) { const until = +hit.headers.get('x-until'); if (!until || Date.now() < until) return from(hit, true); spare = hit; } } catch (_) {} }
  const far = base + path + (u.search || (extra ? '?' : '')) + extra, stop = new AbortController(), t = setTimeout(() => stop.abort(), spare ? k.wait || SPARE_WAIT : TIMEOUT);
  let r;
  try { r = await fetch(far, gz ? {signal: stop.signal, headers: {'accept-encoding': 'gzip'}, encodeResponseBody: 'manual'} : {signal: stop.signal}); }
  catch (_) { clearTimeout(t); return spare ? from(spare, false) : json(502, {error: true, reason: 'The data service could not be reached'}); }
  clearTimeout(t);
  if (spare && r.status >= 500) { try { r.body && r.body.cancel(); } catch (_) {} return from(spare, false); }
  const type = r.headers.get('content-type') || 'application/octet-stream'; let enc = gz ? (r.headers.get('content-encoding') || '').toLowerCase() : ''; if (enc === 'identity') enc = '';
  let body = r.body;
  if (cache && r.status === 200 && body) { try { const two = body.tee(); body = two[0]; context.waitUntil(cache.put(key, new Response(two[1], {status: 200, headers: {'content-type': 'application/octet-stream', 'cache-control': `public, max-age=${k.edge + SPARE}`, 'x-type': type, 'x-enc': enc, 'x-until': String(Date.now() + k.edge * 1000)}})).catch(() => {})); } catch (_) {} }
  return new Response(body, {status: r.status, headers: head(type, enc, r.ok), encodeBody: enc ? 'manual' : 'automatic'});
}

/* How long a satellite answer may be kept (browser: on the device, edge: at this site, both in seconds). A request for named past days is settled data, so it is kept long; anything asking for the newest
   picture ("last"), a list of times, or a recent day is kept only briefly, because NOAA adds and corrects recent days.
   How recent is "recent" depends on the product. The daily chlorophyll pictures are written once, a day or so after the pass, and not written again
   (checked against the dates on NOAA's own files, December 2026), so a named pass more than two days old is settled; younger ones are kept two hours.
   Everything else waits ten days, as before. The gap-free and weekly chlorophyll pictures change at most once a day, so their "last" is kept six hours. */
export function satKeep(u) {
  let q; try { q = decodeURIComponent(u.search); } catch (_) { q = u.search; }
  const days = [...q.matchAll(/\((\d{4})-(\d{2})-(\d{2})/g)].map(m => Date.UTC(+m[1], +m[2] - 1, +m[3])), last = /[[(]last/i.test(q), chl = /VIIRSchl\w*Daily\./.test(u.pathname);
  if (days.length && !last && Math.max(...days) < Date.now() - (chl ? 2 : 10) * 864e5) return {browser: 86400, edge: 7 * 86400};
  if (days.length && !last && chl) return {browser: 1200, edge: 7200};
  if (last && /(DINEOF2kmDaily|VIIRSchlaWeekly)\./.test(u.pathname)) return {browser: 3600, edge: 6 * 3600};
  return {browser: 600, edge: 1800, wait: days.length || last ? 0 : 4000}; /* wait: a list of times is small and NOAA sends it in a tenth of a second, so with a held copy on hand NOAA gets 4 seconds for a new one, not 12 */
}
