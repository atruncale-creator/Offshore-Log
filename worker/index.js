/* The Cloudflare Worker that serves this site (see wrangler.jsonc).

   The app's own files are served by Cloudflare straight from the repository without running this script, free and unlimited.
   This script runs only for the few pass-through paths (wrangler.jsonc lists them under run_worker_first) and for addresses that match no file.
   It holds no rules of its own: each path is handed to the same module that serves it under functions/, so there is one implementation
   of what may pass (functions/_relay.js: GET only, this site's own pages only, fixed far host, allow-listed paths, kept copies, nothing logged).

   One more thing lives here: the scheduled job that keeps this site's own copy of NOAA's chlorophyll pictures (functions/_chl.js).

   Adding a pass-through path takes three steps: a file under functions/, a line in ROUTES below, and its prefix in run_worker_first in wrangler.jsonc
   (plus the pass-through list in sw.js and, while Netlify is still in use, netlify.toml). */
import {onRequest as erddap} from '../functions/erddap/[[path]].js';
import {onRequest as cwerd} from '../functions/cwerd/[[path]].js';
import {onRequest as ndbc} from '../functions/ndbc/[[path]].js';
import {onRequest as wx} from '../functions/wx/[kind].js';
import {job as chlJob} from '../functions/_chl.js';

/* many: the rest of the path may have several parts (functions/<name>/[[path]].js). Otherwise exactly one part (functions/wx/[kind].js). */
const ROUTES = {erddap: {run: erddap, many: true}, cwerd: {run: cwerd, many: true}, ndbc: {run: ndbc, many: true}, wx: {run: wx, many: false}};

export default {
  async fetch(request, env, ctx) {
    const m = /^\/([a-z0-9]+)\/(.*)$/.exec(new URL(request.url).pathname), route = m && ROUTES[m[1]];
    if (!route) return env.ASSETS.fetch(request); /* not a pass-through path: the file, or the 404 page */
    const context = {request, env, waitUntil: p => ctx.waitUntil(p)};
    if (route.many) return route.run({...context, params: {path: m[2].split('/')}});
    if (!m[2] || m[2].includes('/')) return new Response('Not found', {status: 404, headers: {'cache-control': 'no-store'}});
    return route.run({...context, params: {kind: m[2]}});
  },
  /* Run by Cloudflare's clock ("triggers" in wrangler.jsonc): fetches NOAA's new chlorophyll pictures into this site's own store, a few at a time. */
  async scheduled(event, env, ctx) { ctx.waitUntil(chlJob(env, event.scheduledTime).catch(() => {})); },
};
