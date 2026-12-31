/* This site's own copy of NOAA's chlorophyll pictures, so no device has to wait on NOAA's server (which takes 4 to 13 seconds for one day of
   one piece, refuses bursts of requests, and is down for hours at a time).

   How it fits together:
   - NOAA's daily chlorophyll grid is cut into fixed pieces at four widths (PIECES below: only the pieces with water inside the app's regions).
   - A scheduled job (job(), run by Cloudflare's clock: see "triggers" in wrangler.jsonc) asks NOAA for each piece of each new day once,
     one request at a time with pauses, and keeps NOAA's answers untouched (still compressed) in Workers KV, the binding CHL.
     For every piece there are two bundles: "new" (the newest three days of both satellites, and NOAA's gap-free picture of the same water)
     and "old" (the four days before those, and NOAA's weekly picture). A day is fetched once; after that it only moves from bundle to bundle.
   - /cwerd/kept/<width>/<row>/<column>/<new|old> hands a bundle to the app (bundle() below), which unpacks it on the device (app.js, chlBun).
     One request a piece gives the app everything for Live and 3-day, a second everything for 7-day and Clear, so changing between them needs no service.
   - Each answer inside a bundle carries NOAA's own time, and the app reads every date from those, so nothing is ever shown as newer than it is.
   - /cwerd/kept/chl.json says what the job is working on (for checking it from outside; the app does not need it).

   The answers are never opened here (the free plan allows 10 ms of processor time a run; joining a few small compressed answers costs almost none).
   Without the CHL binding everything in this file does nothing, and the app asks NOAA through /cwerd/griddap as it did before. */

export const GRID = {la0: 59.99625, lo0: -142.38375, d: .0075, n: 8000, m: 12000}; /* the daily pictures: row 0 is the north edge, 0.0075 of a degree to a dot */
export const DAILY = ['noaacwN20VIIRSchlNSWUSDaily', 'noaacwN21VIIRSchlaNSWUSDaily'], WEEK = 'noaacwN20VIIRSchlaWeekly', FILL = 'noaacwNPPN20S3ASCIDINEOF2kmDaily';
const HOST = 'https://coastwatch.noaa.gov/erddap/griddap/';

/* The pieces with water in them inside the six regions, as "row,column" at each width. A piece at level l is 128 dots a side, taking every
   (2 to the l)th dot of NOAA's grid: level 1 is 1.9 degrees wide with a reading every 0.9 nautical miles, level 4 is 15 degrees wide.
   Level 0 (every dot) is not stored: it would need more writes a day than the free plan allows; devices ask NOAA for those close-ups themselves.
   Made by counting water in NOAA's gap-free picture (December 2026). Add pieces here when a region is added. */
export const PIECES = {
  4: '0,4 1,4 1,3 2,3 2,4',
  3: '1,8 1,9 2,8 2,9 3,8 3,9 3,7 4,7 4,8',
  2: '3,17 3,18 3,19 4,17 4,18 4,19 5,17 5,18 5,19 5,16 6,16 6,17 6,18 6,15 7,15 7,16 7,17 8,15 8,16 9,15 9,16 7,14 8,14 9,14',
  1: '7,35 7,36 7,37 7,38 7,39 8,35 8,36 8,37 8,38 8,39 9,35 9,36 9,37 9,38 9,39 10,35 10,36 10,37 10,38 10,39 11,35 11,36 11,37 11,38 11,39 8,34 9,34 10,34 11,34 10,33 11,33 12,33 12,34 12,35 12,36 12,31 12,32 13,31 13,32 13,33 13,34 13,35 14,31 14,32 14,33 14,34 14,35 15,31 15,32 15,33 16,31 16,32 16,33 17,31 17,32 17,33 18,31 18,32 18,33 15,28 15,29 15,30 16,28 16,29 16,30 17,28 17,29 17,30 18,28 18,29 18,30',
};

const iso = t => new Date(t).toISOString().slice(0, 19) + 'Z';
/* The address of one piece at NOAA, without the host. The app never makes these: it asks for bundles by piece (app.js, chlPlan, cuts the grid the same way).
   Daily pictures (ta to tb: the oldest and newest of the days wanted) are cut by row and column numbers, so neighbouring pieces meet exactly.
   The weekly and gap-free pictures have grids of their own, so they are cut by the piece's corners, one of their dots wider all round. */
export function piece(id, ta, tb, l, i, j) {
  const z = 128 << l, st = 1 << l, i0 = i * z, j0 = j * z, i1 = i0 + Math.floor((Math.min(GRID.n - 1, i0 + z - st) - i0) / st) * st, j1 = j0 + Math.floor((Math.min(GRID.m - 1, j0 + z - st) - j0) / st) * st;
  if (DAILY.includes(id)) return `${id}.dods?chlor_a[(${iso(ta)}):1:(${iso(tb)})][0:1:0][${i0}:${st}:${i1}][${j0}:${st}:${j1}]`;
  const wk = id === WEEK, pad = wk ? .0375 : 1 / 48, s = (wk ? [1, 1, 1, 2, 4] : [1, 1, 2, 4, 8])[l], f = x => x.toFixed(4);
  return `${id}.dods?chlor_a[(${iso(tb)})][(0.0)][(${f(GRID.la0 - i0 * GRID.d + pad)}):${s}:(${f(GRID.la0 - i1 * GRID.d - pad)})][(${f(GRID.lo0 + j0 * GRID.d - pad)}):${s}:(${f(GRID.lo0 + j1 * GRID.d + pad)})]`;
}
/* The pieces in the order they are fetched: widest first, so a first picture of every coast is ready soonest. */
export const ORDER = [4, 3, 2, 1].flatMap(l => PIECES[l].split(' ').map(p => [l, ...p.split(',').map(Number)]));
const LISTED = new Set(ORDER.map(o => o.join('/')));
/* What a piece's two bundles should hold, given NOAA's newest times for each product (newest first): [product, time] pairs. */
export function wanted(T, old) {
  const d = (a, b) => DAILY.flatMap(id => (T[id] || []).slice(a, b).map(t => [id, t])), one = id => (T[id] || []).slice(0, 1).map(t => [id, t]);
  return old ? [...d(3, 7), ...one(WEEK)] : [...d(0, 3), ...one(FILL)];
}

/* A bundle: the letters GHB1, the length of a heading, the heading ({at, m: [{id, t, len, enc}]} as JSON), then each answer's bytes as NOAA sent them.
   The heading of a "new" bundle also says whether the piece's "old" bundle was in the store when it was written (old: 1 or 0), so the app does not ask for one that is not there.
   Bundles written before that was added have no such word, and the app then asks as it always did. */
export function pack(members, at, old) {
  const head = new TextEncoder().encode(JSON.stringify({at, ...(old == null ? {} : {old: old ? 1 : 0}), m: members.map(x => ({id: x.id, t: x.t, len: x.buf.byteLength, enc: x.enc}))}));
  const out = new Uint8Array(8 + head.length + members.reduce((n, x) => n + x.buf.byteLength, 0)); out.set([71, 72, 66, 49]); new DataView(out.buffer).setUint32(4, head.length); out.set(head, 8);
  let p = 8 + head.length; for (const x of members) { out.set(x.buf instanceof Uint8Array ? x.buf : new Uint8Array(x.buf), p); p += x.buf.byteLength; }
  return out.buffer;
}
export function unpack(buf) {
  try { const u = new Uint8Array(buf); if (u.length < 8 || u[0] !== 71 || u[1] !== 72 || u[2] !== 66 || u[3] !== 49) return null;
    const n = new DataView(u.buffer, u.byteOffset).getUint32(4), h = JSON.parse(new TextDecoder().decode(u.subarray(8, 8 + n))); let p = 8 + n;
    const m = h.m.map(x => { const o = {id: x.id, t: x.t, enc: x.enc, buf: u.subarray(p, p + x.len)}; p += x.len; return o; }); /* the answers are not copied out: each is a window on the bundle, and pack() copies it once into the next one */ return p === u.length ? {at: h.at, old: h.old, m} : null; } catch (_) { return null; }
}

/* /cwerd/kept/…: a bundle, or what the job is doing. Only GET; bundles only to this site's own pages, like every other pass-through path. */
export async function bundle(context, path, ours) {
  const {request, env} = context, no = (status, text, extra) => new Response(text, {status, headers: {'cache-control': 'no-store', ...extra}});
  if (request.method !== 'GET') return no(405, 'Method not allowed', {allow: 'GET'});
  const m = /^kept\/(?:(chl\.json)|([1-4])\/(\d{1,2})\/(\d{1,3})\/(new|old))$/.exec(path); if (!m) return no(404, 'Not found');
  if (!m[1] && !ours(request)) return no(403, 'Not allowed'); /* chl.json may be opened by hand, to see that the job is working: it holds NOAA's times and counts, nothing else */
  if (!m[1] && !LISTED.has(`${m[2]}/${+m[3]}/${+m[4]}`)) return new Response(null, {status: 204, headers: {'cache-control': 'public, max-age=3600'}}); /* not one of the pieces above: nothing is kept for it and nothing will be. Inside a region that means NOAA's picture has no water there, and the app leaves it empty; anywhere else the app asks NOAA itself */
  const kv = env && env.CHL, v = kv ? await kv.get(m[1] ? 'state' : `b/${m[2]}/${m[3]}/${m[4]}/${m[5]}`, {type: 'stream'}) : null;
  if (!v) return new Response('Not found', {status: 404, headers: {'cache-control': m[1] ? 'no-store' : 'public, max-age=120'}}); /* a piece that is not stored is not asked for again for two minutes */
  return new Response(v, {status: 200, headers: {'content-type': m[1] ? 'application/json' : 'application/octet-stream', 'cache-control': m[1] ? 'no-store' : 'public, max-age=300', 'x-content-type-options': 'nosniff'}});
}

/* ---------- the scheduled job ---------- */
const RUN_MS = 200000, MAX_ASKS = 24, MAX_PIECES = 30, PAUSE = 1200, TTL = 8 * 86400; /* one run: at most 200 seconds, 24 requests to NOAA (the free plan allows 50 outside requests a run) one at a time and 1.2 s apart, and 30 pieces (each costs a little processor time to read and write, and the free plan allows 10 ms a run). A day's new pictures are about 220 requests, so they are in within the hour. A bundle nobody has renewed for eight days goes */
const nap = ms => new Promise(r => setTimeout(r, ms));
/* NOAA's newest times for one product, newest first (seven for a daily product, one otherwise), or nothing if NOAA did not answer */
async function newest(id) {
  const n = DAILY.includes(id) ? 7 : 1;
  try { const r = await fetch(HOST + id + '.json?' + encodeURIComponent(`time[last-${n - 1}:1:last]`), {signal: AbortSignal.timeout(15000)}); if (!r.ok) { try { r.body && r.body.cancel(); } catch (_) {} return null; }
    const t = (await r.json()).table.rows.map(x => Date.parse(x[0])).filter(x => x === x).sort((a, b) => b - a); return t.length ? t : null; } catch (_) { return null; }
}
/* one answer from NOAA, still compressed: {enc, buf}, or a status number when there is none */
async function fetchOne(key) {
  const q = key.indexOf('?'), stop = new AbortController(), timer = setTimeout(() => stop.abort(), 40000);
  try { const r = await fetch(HOST + key.slice(0, q + 1) + encodeURIComponent(key.slice(q + 1)), {signal: stop.signal, headers: {'accept-encoding': 'gzip'}, encodeResponseBody: 'manual'});
    const type = r.headers.get('content-type') || ''; let enc = (r.headers.get('content-encoding') || '').toLowerCase(); if (enc === 'identity') enc = '';
    if (r.status !== 200 || /html|json|text/.test(type)) { try { r.body && r.body.cancel(); } catch (_) {} return r.status === 200 ? 502 : r.status; }
    if (enc && enc !== 'gzip') { try { r.body && r.body.cancel(); } catch (_) {} return 415; } /* packed some way the app cannot open: not kept */
    const buf = await r.arrayBuffer(); return buf.byteLength > 100 ? {enc, buf} : 502; } catch (_) { return 0; } finally { clearTimeout(timer); }
}
const sameT = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* One run. state (in the store, key "state"): {T: NOAA's newest times for each product, pos: how many pieces are up to date with T, deep: whether this sweep
   also fills the "old" bundles, full: a deep sweep has finished at least once, bad: {address: failed tries}, skip: {address: 1} for answers NOAA will not give, redo: pieces to come back to,
   wait: no asking before this time}. The first time through, every piece gets its "new" bundle before any gets its "old" one, so Live and 3-day
   work for every coast as early as possible. NOAA's lists of times are read in the first five minutes of each quarter hour when there is nothing
   to fetch, and of each hour while fetching, so an idle run writes nothing. Gives back a short text saying what it did, for testing. */
export async function job(env, now = Date.now(), force = false) {
  const kv = env && env.CHL; if (!kv) return 'no store bound';
  const t0 = Date.now(), ids = [...DAILY, FILL, WEEK], min = new Date(now).getUTCMinutes();
  const only = env.CHL_ONLY ? env.CHL_ONLY.split(' ') : null, order = only ? ORDER.filter(o => only.includes(o.join())) : ORDER, N = order.length; /* CHL_ONLY: a few pieces only, for testing on a developer's machine ("2,8,15 1,16,30"); never set on the real site */
  const st = (await kv.get('state', 'json')) || {T: {}, pos: N, deep: true, full: false, bad: {}, skip: {}, wait: 0};
  if (!force && st.wait > now) return 'waiting: NOAA was failing';
  const busy = () => st.pos < N || !st.deep || (st.redo || []).length > 0;
  let asks = 0, saved = 0; const said = [];
  const save = async () => { const gap = 1100 - (Date.now() - saved); if (gap > 0) await nap(gap); await kv.put('state', JSON.stringify(st)); saved = Date.now(); }; /* the store takes one write a second to the same name */
  if (force || (busy() ? min < 5 : min % 15 < 5)) {
    const T = {}; let heard = 0;
    for (const id of ids) { if (asks) await nap(PAUSE); const t = await newest(id); asks++; if (t) { T[id] = t; heard++; } else if (st.T[id]) T[id] = st.T[id]; }
    if (!heard) return 'NOAA did not answer'; /* nothing written: a later run looks again */
    if (!sameT(T, st.T)) { st.T = T; st.pos = 0; st.redo = []; st.deep = !!st.full; st.bad = {}; st.skip = {}; said.push('new times, newest ' + iso(Math.max(...DAILY.map(id => (T[id] || [0])[0])))); await save(); }
  }
  if (!busy()) return said.join('; ') || 'nothing new';
  try { await save(); } catch (_) { return 'the store is not taking writes (the day\u2019s allowance may be spent): NOAA was not asked for anything'; } /* one small write first: if the store refuses it, nothing is fetched that could not be kept */
  let fails = 0, got = 0, wrote = 0, since = 0, pieces = 0; const why = []; /* why: what NOAA said each time it gave no answer (its status number; 0 for no reply in 40 seconds) */ st.redo = st.redo || [];
  sweep: for (;;) {
    if (st.pos >= N && !st.redo.length) { if (st.deep) { st.full = true; break; } st.deep = true; st.pos = 0; continue; } /* every "new" bundle is in: go round again for the "old" ones */
    const again = st.pos >= N, at = again ? st.redo[0] : st.pos, [l, i, j] = order[at], names = ['new', 'old'].map(g => `b/${l}/${i}/${j}/${g}`);
    const have = await Promise.all(names.map(n => kv.get(n, 'arrayBuffer').then(b => b && unpack(b), () => null))), pool = new Map();
    for (const h of have) if (h) for (const x of h.m) pool.set(x.id + '|' + x.t, x);
    const want = [wanted(st.T, false), st.deep || have[1] ? wanted(st.T, true) : null]; let out = false, short = false;
    for (const [id, t] of want.flat().filter(Boolean)) { const k = id + '|' + t, key = piece(id, t, t, l, i, j); if (pool.has(k) || st.skip[key]) continue;
      if (asks >= MAX_ASKS || Date.now() - t0 > RUN_MS || fails >= 3) { out = true; break; }
      let r = 0; for (let tries = 0; tries < 2 && !r.buf; tries++) { if (asks) await nap(tries ? 5000 : PAUSE); asks++; r = await fetchOne(key); if (!r.buf && r >= 400 && r < 500) break; } /* NOAA says there is no such thing: not asked twice in a row */
      if (r.buf) { pool.set(k, {id, t, enc: r.enc, buf: r.buf}); fails = 0; got++; delete st.bad[key]; }
      else { fails++; why.push(r); short = true; const n = st.bad[key] = (st.bad[key] || 0) + 1; if (n >= 4) { st.skip[key] = 1; delete st.bad[key]; said.push('gave up on ' + key.slice(0, 70)); } } /* an answer NOAA will not give after four goes (two tries each) over several runs is left out; the app sees that the day is missing for that piece and says the picture is short */
    }
    /* write each bundle whose contents changed, even when an answer is still missing, so nothing fetched is fetched twice */
    const mem = [0, 1].map(g => want[g] ? want[g].map(([id, t]) => pool.get(id + '|' + t)).filter(Boolean) : []), older = mem[1].length || have[1] ? 1 : 0; /* older: the "old" bundle will be in the store after this */
    for (const g of [1, 0]) { if (!want[g]) continue; const m = mem[g], was = have[g] ? have[g].m.map(x => x.id + '|' + x.t).join() : null; /* the "old" one first, so a "new" one never says its partner is there before it is */
      if (m.length && (m.map(x => x.id + '|' + x.t).join() !== was || now - have[g].at > 3 * 86400000 || !g && older && have[g].old !== 1)) { await kv.put(names[g], g ? pack(m, now) : pack(m, now, older), {expirationTtl: TTL}); wrote++; } } /* also written again when unchanged for three days (NOAA has published nothing), so it does not expire; and a "new" bundle once more when its "old" partner first arrives, to say so */
    if (out) break sweep; /* out of time or asks, or NOAA is failing: this piece is taken up again next run */    if (again) st.redo.shift(); else st.pos++;
    if (short) st.redo.push(at); /* an answer is still missing: come back to this piece after the rest */
    if (++since >= 10) { since = 0; await save(); }
    if (++pieces >= MAX_PIECES) break; /* enough for one run; the next takes up where this stopped */
  }
  st.wait = fails >= 3 ? now + 15 * 60000 : 0; /* NOAA is failing: leave it alone for a quarter of an hour */
  const did = `${got} answers from NOAA in ${asks} asks, ${wrote} bundles written, ${why.length ? why.length + ' not given (' + [...new Set(why)].join(', ') + '), ' : ''}${fails >= 3 ? 'stopped early, ' : ''}${busy() ? 'piece ' + Math.min(st.pos, N) + ' of ' + N + (st.deep ? ' (older days too)' : ' (newest days)') + (st.redo.length ? ', ' + st.redo.length + ' to come back to' : '') : 'all up to date'}${said.length ? '; ' + said.join('; ') : ''}`;
  st.last = {at: now, did}; await save(); /* what the last working run did, readable at /cwerd/kept/chl.json */
  return did;
}
