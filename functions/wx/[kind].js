/* /wx/forecast, /wx/marine, /wx/ok  →  the weather service's paid plan.
   It does nothing until a key is set: in Cloudflare, Workers & Pages > the project > Settings > Variables and Secrets, press Add, choose the type Secret, and name it OPEN_METEO_KEY.
   Without it /wx/ok says so and the app keeps using the free service. The key never reaches the device and is not part of what is kept or logged.
   Good answers are kept for an hour, which is about how often the models change. */
import {relay} from '../_relay.js';
const HOSTS = {forecast: 'https://customer-api.open-meteo.com/v1/forecast', marine: 'https://customer-marine-api.open-meteo.com/v1/marine'};
export const onRequest = context => {
  const key = context.env.OPEN_METEO_KEY, kind = context.params.kind;
  if (kind === 'ok') return new Response(JSON.stringify({ok: Boolean(key)}), {headers: {'content-type': 'application/json', 'cache-control': 'no-store'}});
  if (!key || !HOSTS[kind]) return new Response('Not found', {status: 404, headers: {'cache-control': 'no-store'}});
  const u = new URL(context.request.url); if (u.searchParams.has('apikey')) return new Response('Not allowed', {status: 403, headers: {'cache-control': 'no-store'}}); /* a page never sends a key; refuse rather than pass one on */
  return relay(context, {base: HOSTS[kind], path: '', allow: /^$/, keep: () => ({browser: 300, edge: 3600}), extra: (u.search ? '&' : '') + 'apikey=' + encodeURIComponent(key)});
};
