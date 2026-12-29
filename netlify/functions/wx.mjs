/* Passes forecast requests to the weather service's paid plan, so the app has no daily limit and every phone looking at the same water shares one answer.
   It does nothing until a key is set: in Netlify, Site configuration > Environment variables, add OPEN_METEO_KEY. Without it /wx/ok says so and the app keeps using the free service.
   The key never reaches the phone. Answers are kept by Netlify for an hour, which is about how often the models change. Only this site's own pages may use it. */
const HOSTS = {forecast: 'customer-api.open-meteo.com/v1/forecast', marine: 'customer-marine-api.open-meteo.com/v1/marine'};
export default async req => {
  const key = process.env.OPEN_METEO_KEY, u = new URL(req.url), kind = u.pathname.split('/').pop();
  if (kind === 'ok') return Response.json({ok: Boolean(key)}, {headers: {'cache-control': 'no-store'}});
  const site = req.headers.get('sec-fetch-site'), ref = req.headers.get('referer') || '';
  if (!key || !HOSTS[kind] || req.method !== 'GET') return new Response('Not found', {status: 404});
  if (site ? site !== 'same-origin' : !ref.startsWith(u.origin + '/')) return new Response('Not allowed', {status: 403});
  u.searchParams.delete('apikey');
  try { const r = await fetch('https://' + HOSTS[kind] + '?' + u.searchParams + '&apikey=' + encodeURIComponent(key));
    return new Response(await r.arrayBuffer(), {status: r.status, headers: {'content-type': r.headers.get('content-type') || 'application/json', 'cache-control': 'public, max-age=300', 'netlify-cdn-cache-control': r.ok ? 'public, max-age=3600, stale-while-revalidate=7200' : 'no-store'}});
  } catch (_) { return new Response('{"error":true,"reason":"The weather service could not be reached"}', {status: 502, headers: {'content-type': 'application/json', 'cache-control': 'no-store'}}); }
};
export const config = {path: '/wx/:kind'};
