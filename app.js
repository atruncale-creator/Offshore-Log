{
'use strict';
const L = window.L, $ = id => document.getElementById(id), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const PREVIEW = window.self !== window.top || !!window.claude;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
/* Formatters are made once. Making one on every call (what toLocaleTimeString does) was a large share of each map redraw. */
const fmt = o => { const f = new Intl.DateTimeFormat([], o); return t => { const d = new Date(t); return isNaN(d) ? 'Invalid Date' : f.format(d); }; };
const clock = fmt({hour: 'numeric', minute: '2-digit'}), day = fmt({month: 'short', day: 'numeric', year: 'numeric'}), wkHour = fmt({weekday: 'short', hour: 'numeric'});
const num = v => { const n = parseFloat(v); return isNaN(n) ? null : n; };
const plural = (n, s, p) => n + ' ' + (n === 1 ? s : p || s + 's');
const lsGet = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const css = n => { const e = document.createElement('i'); e.style.color = 'var(--' + n + ')'; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };

/* ---------- storage: everything stays on this phone ---------- */
let db = null, items = new Map(), mem = new Map(), author = '';
const req = r => new Promise((a, b) => { r.onsuccess = () => a(r.result); r.onerror = () => b(r.error); });
const openDb = () => new Promise((a, b) => { const r = indexedDB.open('offshorelog', 1); r.onupgradeneeded = () => { r.result.createObjectStore('items', {keyPath: 'id'}); r.result.createObjectStore('blobs'); }; r.onsuccess = () => a(r.result); r.onerror = () => b(r.error); r.onblocked = () => b(Error('blocked')); });
let saveBad = false;
const store = (n, fn) => db ? new Promise((a, b) => { const t = db.transaction(n, 'readwrite'); fn(t.objectStore(n)); t.oncomplete = a; t.onerror = t.onabort = () => b(t.error); }) : Promise.resolve();
const failed = e => { saveBad = true; status(); toast('This phone could not save that: ' + (e && e.name === 'QuotaExceededError' ? 'storage is full' : 'storage error') + '. Make a backup now.'); };
let rev = 0;
function put(o) { rev++; o.u = Date.now(); if (!o.sample && !o.author) o.author = author; items.set(o.id, o); return store('items', s => s.put(o)).catch(failed); }
const putMany = a => { rev++; a.forEach(o => items.set(o.id, o)); return store('items', s => a.forEach(o => s.put(o))).catch(failed); };
const putBlob = (id, b) => { mem.set(id, b); return store('blobs', s => s.put(b, id)).then(() => { if (db) mem.delete(id); }).catch(failed); };
const getBlob = id => mem.has(id) ? Promise.resolve(mem.get(id)) : db ? req(db.transaction('blobs').objectStore('blobs').get(id)) : Promise.resolve(null);
const all = k => [...items.values()].filter(o => o.kind === k && !o.deleted);
const cfg = () => items.get('cfg') || {id: 'cfg', kind: 'cfg'};
const trips = () => all('trip').sort((a, b) => b.start - a.start), entries = () => all('entry');
const active = () => trips().find(t => !t.end && !t.sample);
const tname = t => { if (!t) return 'Trip'; if (t.name) return t.name; const s = (join().by.get(t.id) || []).filter(e => e.type === 'start').sort((a, b) => a.t - b.t).map(e => e.spot || (L.MODES[e.mode] || '') + ' trip'); return s.length ? [...new Set(s)].slice(0, 2).join(', ') : t.end ? 'Trip' : 'Trip under way'; };
const photosOf = id => all('photo').filter(p => p.tripId === id);

/* ---------- spots: saved ones plus every approved start with a name ---------- */
let spotsWas = '', spotsList = [];
function spots() { /* worked out again only after something was saved or removed: the map asks for this on every redraw */
  const key = rev + '|' + items.size; if (key === spotsWas) return spotsList.slice(); spotsWas = key;
  const m = new Map();
  for (const s of all('spot')) m.set(s.name.toLowerCase(), {name: s.name, lat: s.lat, lon: s.lon, n: 1, id: s.id});
  for (const e of entries()) if (e.type === 'start' && e.status === 'approved' && e.spot && e.lat != null) { const k = e.spot.toLowerCase(), x = m.get(k); if (!x) m.set(k, {name: e.spot, lat: e.lat, lon: e.lon, n: 1}); }
  return (spotsList = [...m.values()]).slice();
}
/* a view of every entry joined to its stop; rebuilt when data changes */
let joined = null;
function join() {
  if (joined) return joined;
  const by = new Map(), stops = [];
  for (const e of entries()) { if (!by.has(e.tripId)) by.set(e.tripId, []); by.get(e.tripId).push(e); }
  const inStop = new Map();
  for (const t of trips()) for (const s of L.stops(t, by.get(t.id) || [])) { s.trip = t; stops.push(s); s.fish.forEach(e => inStop.set(e.id, s)); }
  return joined = {by, stops, inStop};
}
const changed = () => { joined = null; draw(); };
function ctx(e) {
  const j = join(), near = e.type === 'start' ? L.matchSpot(e, spots()) : null;
  let target = null;
  if (e.type === 'update') target = items.get(e.target) || (j.by.get(e.tripId) || []).filter(x => x.type === 'fish' && x.t <= e.t && x.count == null && x.lost == null).sort((a, b) => b.t - a.t)[0];
  return {inStop: j.inStop.has(e.id), near, target};
}
const F = {start: ['mode', 'spot', 'hold', 'heading', 'rods', 'spread'], fish: ['species', 'count', 'kept', 'lost', 'sizeMin', 'sizeMax', 'weight', 'bait', 'position', 'gear', 'depthCaught'], all: ['type', 'waterDepth', 'waterTemp', 'clarity', 'structure']};
function readWords(e, only) {
  const p = L.parse(e.text), keys = [...F.all, ...F.start, ...F.fish];
  for (const k of keys) if (!only || e[k] == null) { if (p[k] != null) e[k] = p[k]; else if (!only) delete e[k]; }
  if (e.type === 'start') { const n = L.matchSpot(e, spots()); if (n && (!e.spot || n.close) && e.mode !== 'troll') e.spot = n.name; }
  e.status = 'draft';
}

/* ---------- GPS and trip track ---------- */
let meWait = false; /* the map's "where am I" button was pressed before a position was in */
let fix = null, watch = null, lock = null, gpsErr = '', gpsAt = 0;
const pending = new Set(), LATE = 6e5;
const wantGps = () => !PREVIEW && !!navigator.geolocation && document.visibilityState === 'visible' && !!(active() || cfg().loc);
function onFix(p) {
  const n = {lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, t: Date.now()};
  if (fix && n.t - fix.t < 2e4 && n.acc > fix.acc * 3 && n.acc > 60) return; /* do not swap a good fix for a rough one */
  fix = n; gpsErr = ''; if (!cfg().loc) put(Object.assign(cfg(), {loc: 1}));
  let hit = false;
  for (const id of pending) { const e = items.get(id), gap = e ? n.t - e.t : Infinity; if (!e || gap > LATE) { pending.delete(id); continue; } if (e.lat == null || (gap < 6e4 && n.acc < e.acc)) { Object.assign(e, {lat: n.lat, lon: n.lon, acc: n.acc}); if (gap > 6e4) e.late = Math.round(gap / 6e4); put(e); hit = true; } if (n.acc < 50 || gap > 6e4) pending.delete(id); }
  const t = active();
  if (t && n.acc < 150) { const k = t.track || (t.track = []), l = k[k.length - 1]; if (!l || (n.t - l[0] > 2e4 && L.nm(l[1], l[2], n.lat, n.lon) > .015) || n.t - l[0] > 12e4) { k.push([n.t, +n.lat.toFixed(6), +n.lon.toFixed(6)]); put(t); } }
  status(); if (hit) { joined = null; if (!$('dlg').open) draw(); }
  if (view === 'map' && cam) { if (meWait) { meWait = false; goMe(); } else paint(); }
}
function gps(again) {
  if (PREVIEW) return; if (!navigator.geolocation) { gpsErr = 'none'; return status(); }
  if (watch !== null) { if (!again) return; navigator.geolocation.clearWatch(watch); watch = null; }
  gpsAt = Date.now(); if (gpsErr !== 'blocked') gpsErr = 'looking';
  const bad = e => { if (e.code === 1) { gpsErr = 'blocked'; if (watch !== null) navigator.geolocation.clearWatch(watch); watch = null; } else if (!fix || Date.now() - fix.t > 6e4) gpsErr = 'looking'; status(); if (view === 'log') drawLog(); };
  watch = navigator.geolocation.watchPosition(onFix, bad, {enableHighAccuracy: true, maximumAge: 5e3, timeout: 3e4});
  navigator.geolocation.getCurrentPosition(onFix, () => {}, {enableHighAccuracy: false, maximumAge: 1e4, timeout: 2e4}); /* a rough fix fast, while the good one warms up */
  status();
}
/* phones quietly stop location after a lock or app switch, so check and restart it */
function gpsCheck() { if (wantGps() && gpsErr !== 'blocked' && (watch === null || Date.now() - Math.max(gpsAt, fix ? fix.t : 0) > 45e3)) gps(true); else if (!wantGps() && watch !== null && !active()) { navigator.geolocation.clearWatch(watch); watch = null; } status(); }
function fillFromTrack() { let n = 0; for (const e of entries()) if (e.lat == null) { const t = items.get(e.tripId), p = t && L.at(t.track, e.t); if (p) { e.lat = p[0]; e.lon = p[1]; e.acc = 0; put(e); n++; } } if (n) joined = null; }
async function wake() { try { if (active() && !cfg().dim && navigator.wakeLock && document.visibilityState === 'visible') { if (!lock || lock.released) lock = await navigator.wakeLock.request('screen'); } else if (lock) { lock.release(); lock = null; } } catch (_) {} }
document.addEventListener('visibilitychange', () => { wake(); if (wantGps() && gpsErr !== 'blocked') gps(true); status(); });
function gpsState() {
  if (PREVIEW) return ['off', 'Preview, no GPS'];
  if (gpsErr === 'blocked') return ['bad', 'Location blocked']; if (gpsErr === 'none') return ['bad', 'No GPS here'];
  if (fix && Date.now() - fix.t < 9e4) { const ft = Math.max(1, Math.round(fix.acc * 3.281)); return [ft < 200 ? 'ok' : 'mid', ft < 5280 ? 'GPS ±' + ft + ' ft' : 'GPS rough']; }
  return wantGps() ? ['mid', 'Finding GPS'] : ['off', 'Location off'];
}
let statusWas = '';
function status() { const [c, m] = gpsState(), h = (saveBad ? '<span class="pill bad">Not saving</span>' : '') + (navigator.onLine ? '' : '<span class="pill off">Offline</span>') + `<button type="button" class="pill ${c}" data-a="gpsinfo">${m}</button>`; if (h !== statusWas) $('status').innerHTML = statusWas = h; } /* rewritten only when it changes: it is asked for on every GPS fix, and a button replaced mid-press loses the press */

/* ---------- logging ---------- */
function newTrip() { const t = {id: uid(), kind: 'trip', start: Date.now(), track: [], name: '', boat: cfg().boat || '', port: cfg().port || ''}; put(t); gps(true); wake(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); return t; }
function stamp(o) {
  if (!PREVIEW && all('trip').some(t => t.sample)) dropSample(true);
  const t = active() || newTrip(), now = Date.now(), ok = fix && now - fix.t < 3e4; if (!PREVIEW && !ok) gps(true);
  const e = Object.assign({id: uid(), kind: 'entry', tripId: t.id, t: now, type: 'note', status: 'raw'}, ok ? {lat: fix.lat, lon: fix.lon, acc: fix.acc} : {}, o);
  if (!ok || fix.acc > 50) pending.add(e.id);
  if (e.text) readWords(e);
  put(e); changed(); return e;
}
let rec = null;
async function talk() {
  if (rec) return stopTalk();
  const e = stamp({audio: false}), r = rec = {e, chunks: [], start: Date.now()};
  live.add(e.id); if (auto() && !ear) hear(null).catch(() => {}); /* wake the speech model while you talk */
  if (navigator.vibrate) navigator.vibrate(60);
  $('talk').classList.add('on'); $('talkMain').textContent = 'Getting the mic'; $('talkSub').textContent = 'Position and time are saved';
  try {
    if (!navigator.mediaDevices || !window.MediaRecorder) throw Error('nomic');
    r.stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: true, autoGainControl: true}});
    if (rec !== r) { live.delete(e.id); r.stream.getTracks().forEach(x => x.stop()); return; }
    const type = ['audio/webm;codecs=opus', 'audio/mp4'].find(x => MediaRecorder.isTypeSupported(x));
    r.mr = new MediaRecorder(r.stream, type ? {mimeType: type} : {});
    const save = () => { if (r.chunks.length) { if (!e.audio) { e.audio = true; put(e); } return putBlob('a-' + e.id, new Blob(r.chunks, {type: r.mr.mimeType || type || 'audio/mp4'})); } };
    r.mr.ondataavailable = v => { if (v.data.size) { r.chunks.push(v.data); save(); } };
    r.mr.onstop = async () => { r.stream.getTracks().forEach(x => x.stop()); await save(); live.delete(e.id); e.secs = Math.round((Date.now() - r.start) / 1000); await put(e); changed(); toast(e.audio ? 'Saved ' + e.secs + ' seconds, ' + clock(e.t) : 'Time and place saved, but no sound was recorded', e); autoWords(); };
    r.start = Date.now(); r.mr.start(4000);
    $('talkMain').textContent = 'Listening'; const tick = () => { if (rec !== r) return; const s = Math.floor((Date.now() - r.start) / 1000); $('talkSub').textContent = 'Press to finish. ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (s > 300) stopTalk(); else setTimeout(tick, 500); }; tick();
  } catch (x) {
    rec = null; live.delete(e.id); resetTalk();
    toast(PREVIEW ? 'The mic does not work in this preview. Type the entry instead.' : x.name === 'NotAllowedError' ? 'The mic is blocked, but the time and place were saved' : 'No mic available, but the time and place were saved', e);
    if (PREVIEW) { items.delete(e.id); store('items', s => s.delete(e.id)); const t = items.get(e.tripId); if (!entries().some(y => y.tripId === t.id)) { items.delete(t.id); store('items', s => s.delete(t.id)); } changed(); $('typed').focus(); }
  }
}
function stopTalk() { const r = rec; rec = null; resetTalk(); if (navigator.vibrate) navigator.vibrate([40, 60, 40]); if (r.mr && r.mr.state !== 'inactive') r.mr.stop(); }
function resetTalk() { $('talk').classList.remove('on'); $('talkMain').textContent = 'Talk'; $('talkSub').textContent = 'Time and position save the moment you press'; }

/* ---------- words for a row ---------- */
function headline(e) {
  if (e.type === 'fish') {
    const sp = e.species || 'Fish';
    const r = e.count == null && e.lost == null ? 'on, no result yet' : [e.count ? e.count + (e.kept == null ? ' landed' : e.kept === e.count ? ' kept' : e.kept === 0 ? ' released' : ' landed, ' + e.kept + ' kept') : '', e.lost ? e.lost + ' lost' : ''].filter(Boolean).join(', ');
    const z = e.sizeMax != null ? (e.sizeMin != null && e.sizeMin !== e.sizeMax ? e.sizeMin + ' to ' : '') + e.sizeMax + ' in' : e.sizeMin != null ? 'from ' + e.sizeMin + ' in' : '';
    return [sp + (r[0] === 'o' ? ' ' : ', ') + r, z, e.weight ? e.weight + ' lb' : ''].filter(Boolean).join(', ');
  }
  if (e.type === 'start') return (e.mode === 'troll' ? 'Started trolling' + (e.heading ? ' ' + e.heading : '') : 'Started fishing' + (e.spot ? ', ' + e.spot : '')) + (e.waterDepth ? ', ' + e.waterDepth + ' ft' : '');
  if (e.type === 'water') return ['Water check', e.waterTemp ? e.waterTemp + '°F' : '', e.clarity].filter(Boolean).join(', ');
  return L.TYPES[e.type] || 'Entry';
}
const flagHtml = f => f.length ? '<span class="fl">' + f.map(x => '<span>' + esc(x[1]) + '</span>').join('') + '</span>' : '';
function row(e, flags, noLoc) {
  const sub = e.type === 'fish' ? [e.bait, e.position].filter(Boolean).join(', ') : e.type === 'start' ? e.spread || '' : '';
  return `<button type="button" class="item" data-e="${esc(e.id)}"><span class="lead">${icon(e.audio && !e.text && !e.touched ? 'audio' : e.type)}<time>${clock(e.t)}</time></span><span><b>${esc(rec && rec.e === e ? 'Recording now' : e.audio && !e.text && !e.touched ? hearing === e.id ? 'Processing' : 'Recording, ' + (e.secs || '?') + ' seconds' : headline(e))}</b>${sub ? '<span>' + esc(sub) + '</span>' : ''}${e.text ? '<q>“' + esc(e.text) + '”</q>' : e.notes ? '<q>' + esc(e.notes) + '</q>' : ''}${noLoc ? `<span class="fl"><span>${pending.has(e.id) ? 'Finding location' : 'No location'}</span></span>` : ''}${flags ? flagHtml(flags) : ''}</span></button>`;
}

/* ---------- screens ---------- */
let view = '';
function route() { const h = location.hash.slice(1); view = ['log', 'review', 'map', 'trips', 'more'].includes(h) ? h : all('trip').some(t => t.sample) && !active() ? 'map' : 'log'; document.querySelectorAll('.view').forEach(v => v.hidden = v.id !== 'v-' + view); document.querySelectorAll('nav a').forEach(a => a.dataset.v === view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); draw(); scrollTo(0, 0); }
const waiting = () => entries().filter(e => e.status !== 'approved').sort((a, b) => a.t - b.t);
function draw() {
  if (view !== 'map') setFull(false);
  $('sampleBar').hidden = !all('trip').some(t => t.sample);
  const n = waiting().length; $('badge').hidden = !n; $('badge').textContent = n; status();
  ({log: drawLog, review: drawReview, map: drawMap, trips: drawTrips, more: drawMore})[view]();
}
const ICON = {fish: 'M3 12c4-6 11-6 15 0-4 6-11 6-15 0Zm15 0 4-4v8ZM8 11h.01', start: 'M12 21V7m0 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm-8 6c0 5 4 8 8 8s8-3 8-8M8 11h8', leave: 'M4 12h15m-6-6 6 6-6 6', update: 'M4 12l5 5L20 6', sighting: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Zm10 2a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z', report: 'M5 9v6h4l5 4V5L9 9Zm12 0a4 4 0 0 1 0 6', water: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11Z', issue: 'M12 4 2 20h20ZM12 10v4m0 3h.01', note: 'M6 3h9l4 4v14H6ZM9 12h7M9 16h5', audio: 'M12 15a4 4 0 0 0 4-4V7a4 4 0 0 0-8 0v4a4 4 0 0 0 4 4Zm7-4a7 7 0 0 1-14 0M12 18v3'};
const icon = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k] || ICON.note}"/></svg>`;
function drawLog() {
  const t = active(), es = t ? entries().filter(e => e.tripId === t.id).sort((a, b) => b.t - a.t) : [], sum = k => es.reduce((a, e) => a + (e.type === 'fish' || e.type === 'update' ? e[k] || 0 : 0), 0), g = gpsErr === 'blocked';
  $('tripHead').innerHTML = t ? `<div class="hd"><div><h1>${esc(tname(t))}</h1><p>Since ${clock(t.start)}</p></div><button type="button" data-a="end">End trip</button></div><dl class="stats"><div><dt>Hours</dt><dd>${((Date.now() - t.start) / 36e5).toFixed(1)}</dd></div><div><dt>Fish</dt><dd>${sum('count')}</dd></div><div><dt>Entries</dt><dd>${es.length}</dd></div></dl>` : `<div class="hd"><div><h1>Ready to go</h1><p>Start at the dock to record your track</p></div><button type="button" class="go" data-a="start">Start trip</button></div>`;
  $('setup').innerHTML = PREVIEW ? '' : g ? blockedHtml() : !cfg().loc && !t ? `<div class="card"><h2>Turn on location first</h2><p>Every entry needs a position to show on the map.</p><button type="button" class="go" data-a="locon">Allow location</button></div>` : '';
  $('feedTitle').textContent = es.length ? 'This trip' : ''; $('feed').innerHTML = es.map(e => row(e, null, e.lat == null)).join('');
}
const blockedHtml = () => `<div class="card warn"><h2>Your iPhone is blocking location</h2><p>Entries still save, but without a position. To fix it:</p><ol><li>Open Settings, then Privacy &amp; Security, then Location Services, and turn it on.</li><li>In that same list, open Safari Websites. Choose While Using the App and turn on Precise Location.</li><li>Come back here and press Try again. If it still fails, close the app fully and reopen it.</li></ol><button type="button" class="go" data-a="locon">Try again</button></div>`;

/* one-tap answers for the usual gaps */
function quick(e, f) {
  const has = q => f.some(x => x[1] === q), out = [], B = (k, v, n) => `<button type="button" class="chip" data-q="${esc(e.id)}" data-k="${k}" data-v="${esc(v)}">${esc(n)}</button>`, ask = (q, b) => out.push(`<div class="ask"><span>${q}</span><div>${b}</div></div>`);
  const top = (k, n) => { const m = {}; for (const x of entries()) if (x[k] && x.type === 'fish') m[x[k]] = (m[x[k]] || 0) + 1; return Object.keys(m).sort((a, b) => m[b] - m[a]).slice(0, n); };
  if (has('Which species?')) ask('Which species?', [...new Set([...top('species', 4), 'Black sea bass', 'Bluefin tuna', 'Striped bass', 'Tautog'])].slice(0, 5).map(x => B('species', x, x)).join(''));
  if (has('Landed or lost?')) ask('Landed or lost?', B('res', 'kept', 'Kept') + B('res', 'rel', 'Released') + B('res', 'lost', 'Lost'));
  if (has('How many kept?')) ask(e.count === 1 ? 'Kept it?' : 'How many of the ' + e.count + ' kept?', e.count === 1 ? B('kept', 1, 'Kept') + B('kept', 0, 'Released') : e.count <= 8 ? Array.from({length: e.count + 1}, (_, i) => B('kept', i, i)).join('') : B('kept', 0, 'None') + B('kept', e.count, 'All') + B('edit', '', 'Enter number'));
  if (has('Bait or lure?')) { const b = top('bait', 3); if (b.length) ask('Bait or lure?', b.map(x => B('bait', x, x)).join('') + B('edit', '', 'Other')); }
  if (has('Anchored or drifting?')) ask('Anchored or drifting?', B('hold', 'anchored', 'Anchored') + B('hold', 'drifting', 'Drifting') + B('hold', 'spot lock', 'Spot lock'));
  if (has('No location')) ask('Where was this?', B('place', '', 'Pick on the map'));
  return out.join('');
}
const QUICK = new Set(['Landed or lost?', 'Which species?', 'How many kept?', 'Anchored or drifting?', 'No location']);
function drawReview() {
  fillFromTrack();
  const w = waiting(), raw = w.filter(e => e.status === 'raw' && e.text);
  raw.forEach(e => { readWords(e); put(e); }); if (raw.length) joined = null; /* read every sentence before judging any, since stops depend on each other */
  const c = w.map(e => [e, L.flags(e, ctx(e))]), clear = c.filter(x => !x[1].length), audio = w.filter(e => e.audio && !e.text);
  $('revTitle').textContent = w.length ? plural(w.length, 'entry', 'entries') + ' to review' : 'All caught up';
  $('revSub').textContent = w.length ? 'Answer the gaps, then approve. Approved fish go on the heat map.' : 'New entries show up here after you log them.';
  $('revTools').innerHTML = (audio.length ? busy ? `<button type="button" disabled>Processing ${plural(audio.length, 'recording')}</button>` : `<button type="button" class="go" data-a="transcribe">Process ${plural(audio.length, 'recording')}</button>` : '') + (clear.length ? `<button type="button" class="${audio.length ? '' : 'go'}" data-a="clear">Approve ${plural(clear.length, 'complete entry', 'complete entries')}</button>` : '') + (audio.length ? '<p class="procNote">Process turns recordings into words and adds weather and tide. It needs a connection, so do it back on land.</p>' : '');
  let last = ''; $('revList').innerHTML = c.map(([e, f]) => { const t = items.get(e.tripId), h = e.tripId !== last ? `<h2>${esc(tname(t))}, ${day(e.t)}</h2>` : ''; last = e.tripId; const q = quick(e, f), rest = f.filter(x => !(QUICK.has(x[1]) || (x[1] === 'Bait or lure?' && q.includes('data-k="bait"')))); return h + `<article class="rev${f.length ? '' : ' done'}">${row(e, rest)}${q}<div class="revact"><button type="button" data-e="${esc(e.id)}">Edit</button><button type="button" class="${f.length ? '' : 'go'}" data-a="ok1" data-id="${esc(e.id)}">Approve</button></div></article>`; }).join('');
}
async function approve(e) {
  if (e.type === 'update') { const g = ctx(e).target; if (g) { for (const k of F.fish) if (g[k] == null && e[k] != null) g[k] = e[k]; g.notes = [g.notes, e.text].filter(Boolean).join('. '); e.target = g.id; await put(g); } }
  if (e.type === 'start' && e.mode !== 'troll') { const n = L.matchSpot(e, spots()); if (n && n.close) e.spot = n.name; }
  e.status = 'approved'; await put(e);
}
function drawTrips() {
  const j = join(), y = {};
  $('trips').innerHTML = `<div class="row wrap"><h1 style="flex:1">Captain's log</h1><button type="button" data-a="past">Add a past trip</button></div>` + trips().map(t => {
    const es = (j.by.get(t.id) || []).sort((a, b) => a.t - b.t), fish = es.filter(e => e.type === 'fish'), tally = {}; fish.forEach(e => { const k = e.species || 'unknown'; tally[k] = (tally[k] || 0) + (e.count || 0); });
    const lost = fish.reduce((a, e) => a + (e.lost || 0), 0), c = es.find(e => e.cond), ph = photosOf(t.id);
    return `<article class="trip"><h2>${esc(tname(t))}</h2><p>${day(t.start)}, ${t.end ? ((t.end - t.start) / 36e5).toFixed(1) + ' hours' : 'under way'}${c ? `. Wind ${c.cond.wind ?? '?'} kt ${c.cond.windDir != null ? L.compass(c.cond.windDir) : ''}, seas ${c.cond.wave ?? '?'} ft, ${L.moon(t.start).toLowerCase()} moon` : ''}</p><b class="big">${esc(Object.entries(tally).filter(x => x[1]).map(([k, n]) => n + ' ' + k.toLowerCase()).join(', ') || 'No fish landed')}${lost ? ', ' + lost + ' lost' : ''}</b>
    <div class="photos" data-ph="${esc(ph.map(p => p.id).join())}"></div><details data-t="${esc(t.id)}"><summary>Open the log, ${plural(es.length, 'entry', 'entries')}</summary></details></article>`;
  }).join('') + (trips().length ? '' : '<p>No trips yet.</p>');
  $('trips').querySelectorAll('details').forEach(d => d.addEventListener('toggle', () => { if (d.open && d.children.length === 1) tripBody(d); }));
  $('trips').querySelectorAll('[data-ph]').forEach(el => el.dataset.ph ? thumbs(el, el.dataset.ph.split(',')) : el.remove());
}
function tripBody(d) {
  const t = items.get(d.dataset.t), j = join(), es = j.by.get(t.id) || [], st = j.stops.filter(s => s.trip === t);
  const HOW = {moved: 'the boat moved off', said: 'you said so', next: 'the next stop began', trip: 'the trip ended', open: 'still there'};
  const div = document.createElement('div');
  div.innerHTML = (t.notes ? `<p>${esc(t.notes)}</p>` : '') + st.map(s => `<p>${esc(L.MODES[s.entry.mode] || 'Stop')}${s.entry.spot ? ' at ' + esc(s.entry.spot) : ''}: ${clock(s.start)} to ${clock(s.end)}, ${s.hours.toFixed(1)} hours (${HOW[s.how]})</p>`).join('') + es.map(e => row(e)).join('') +
    `<div class="row wrap" style="margin-top:12px"><label class="btn"><button type="button" data-a="photos" data-t="${esc(t.id)}">Add photos</button></label><button type="button" data-a="onmap" data-t="${esc(t.id)}">Show on map</button><button type="button" data-a="gpx" data-t="${esc(t.id)}">Import track</button><button type="button" data-a="addto" data-t="${esc(t.id)}">Add entry</button><button type="button" data-a="tripedit" data-t="${esc(t.id)}">Edit trip</button></div>`;
  d.append(div);
}
const urls = new Map();
async function thumbs(el, ids) { for (const id of ids) { if (!urls.has(id)) { const b = await getBlob('p-' + id); if (!b) continue; urls.set(id, URL.createObjectURL(b)); } const b = document.createElement('button'); b.type = 'button'; b.dataset.p = id; const i = new Image(); i.src = urls.get(id); const p = items.get(id), e = p && items.get(p.entryId); i.alt = e ? 'Photo: ' + headline(e) : 'Trip photo'; b.append(i); el.append(b); } }

/* ---------- entry editor ---------- */
const opt = (o, v) => o.map(([k, n]) => `<option value="${esc(k)}"${String(v ?? '') === k ? ' selected' : ''}>${esc(n)}</option>`).join('');
const local = t => { const d = new Date(t); return new Date(t - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
const used = k => [...new Set(entries().map(e => e[k]).filter(Boolean))].slice(0, 60);
let ed = null;
let dlgDirty = false, dlgDown = null;
function show(html) { dlgDirty = false; $('dlgF').innerHTML = html; if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; }
function edit(e) {
  ed = e; const c = ctx(e), f = e.status === 'approved' ? [] : L.flags(e, c), t = items.get(e.tripId);
  const I = (k, n, ty, full) => `<label${full ? ' class="full"' : ''}>${n}<input id="e-${k}" data-k="${k}" ${ty ? 'type="number" step="any" inputmode="decimal"' : 'list="dl-' + k + '" autocomplete="off"'} value="${esc(e[k])}"></label>${ty ? '' : `<datalist id="dl-${k}">${(k === 'species' ? L.SPECIES.map(x => x[0]) : k === 'spot' ? spots().map(s => s.name) : used(k)).map(x => `<option value="${esc(x)}">`).join('')}</datalist>`}`;
  const S = (k, n, o) => `<label>${n}<select id="e-${k}" data-k="${k}">${opt([['', 'Not set'], ...o], e[k])}</select></label>`;
  const C = e.cond, W = C ? [C.wind != null ? 'Wind ' + C.wind + ' kt ' + (C.windDir != null ? L.compass(C.windDir) : '') : '', C.wave != null ? 'seas ' + C.wave + ' ft' + (C.period ? ' at ' + C.period + ' s' : '') : '', C.sat != null ? 'satellite water ' + C.sat + '°F' : '', C.sst != null ? 'model water ' + C.sst + '°F' : '', C.air != null ? 'air ' + C.air + '°F' : '', C.press ? C.press + ' mb' : '', C.cur != null ? 'current ' + C.cur + ' kt' + (C.curDir != null ? ' toward ' + L.compass(C.curDir) : '') : '', L.tideText(C.tide)].filter(Boolean).join(', ') : '';
  show(`<h2 id="dlgT">${esc(L.TYPES[e.type] || 'Entry')}, ${clock(e.t)}</h2>${f.length ? flagHtml(f) : ''}<div id="aud"></div>
  <label style="margin-top:12px">What you said<textarea id="e-text" data-k="text" rows="3">${esc(e.text)}</textarea></label><button type="button" class="quiet" data-a="reread" style="margin-top:6px">Fill the fields from these words</button>
  ${c.near && e.spot && c.near.name.toLowerCase() !== e.spot.toLowerCase() ? `<button type="button" data-a="usespot" data-n="${esc(c.near.name)}">Use ${esc(c.near.name)}</button>` : ''}
  ${e.type === 'update' && c.target ? `<p style="margin-top:12px">Approving adds this to: <b>${esc(headline(c.target))}, ${clock(c.target.t)}</b></p>` : ''}
  <div class="fields">${S('type', 'Kind of entry', Object.entries(L.TYPES))}
  ${e.type === 'start' ? S('mode', 'Fishing', Object.entries(L.MODES)) + I('spot', 'Spot') + S('hold', 'Boat was', [['anchored', 'Anchored'], ['drifting', 'Drifting'], ['spot lock', 'On spot lock']]) + (e.mode === 'troll' ? I('heading', 'Heading') + I('rods', 'Rods', 1) + I('spread', 'What is on each rod', 0, 1) : '') : ''}
  ${e.type === 'fish' || e.type === 'update' ? I('species', 'Species') + I('count', 'Landed', 1) + I('kept', 'Kept', 1) + I('lost', 'Lost', 1) + I('sizeMin', 'Smallest, in', 1) + I('sizeMax', 'Biggest, in', 1) + I('weight', 'Weight, lb', 1) + I('depthCaught', 'Caught at, ft down', 1) + I('bait', 'Bait or lure', 0, 1) + I('position', 'Rod position') + I('gear', 'Rod, reel, leader') : ''}
  </div><details class="grp"${e.type === 'water' || e.type === 'start' ? ' open' : ''}><summary>Water and bottom</summary><div class="fields">${I('waterDepth', 'Water depth, ft', 1) + I('waterTemp', 'Boat water temp, °F', 1) + I('clarity', 'Water color') + I('structure', 'Structure')}</div></details><div class="fields" hidden>
</div><details class="grp"${e.lat == null ? ' open' : ''}><summary>Place and time</summary><div class="fields">
  <label class="full">Time<input id="e-t" type="datetime-local" value="${local(e.t)}"></label>
  <label>Latitude<input id="e-lat" value="${e.lat == null ? '' : esc(L.ddm(e.lat, 1))}" placeholder="39 35.200 N"></label><label>Longitude<input id="e-lon" value="${e.lon == null ? '' : esc(L.ddm(e.lon, 0))}" placeholder="72 24.500 W"></label>
  ${t && L.at(t.track, e.t) ? `<label class="full">Move back along the track: <span id="slideV">${e.slide || 0} seconds</span><input id="slide" type="range" min="0" max="180" step="5" value="${e.slide || 0}"></label>` : ''}<label class="full">Or choose a place by name<input id="e-place" list="placeDl" autocomplete="off" placeholder="Start typing a spot, wreck, reef or ground"></label>${placeDl()}<div class="row wrap full"><button type="button" data-a="pick">Pick on the map</button>${PREVIEW ? '' : '<button type="button" data-a="here">Use where I am now</button>'}</div></div></details><div class="fields"><label class="full">Notes<textarea id="e-notes" data-k="notes" rows="2">${esc(e.notes)}</textarea></label>
</div>
  <p>${W ? 'From satellite and weather models: ' + esc(W) : 'Weather and tide fill in when you are back online.'}</p><div class="photos" id="ePh"></div>
  <div class="acts"><button type="button" class="go" data-a="save">${e.status === 'approved' ? 'Save' : 'Approve'}</button><button type="button" class="quiet" data-a="close">Close</button><button type="button" class="quiet" data-a="del">Delete</button></div>`);
  if (e.audio) getBlob('a-' + e.id).then(b => { if (b && ed === e && $('aud')) { const a = document.createElement('audio'); a.controls = true; a.src = URL.createObjectURL(b); $('aud').append(a); } });
  const ph = all('photo').filter(p => p.entryId === e.id).map(p => p.id); if (ph.length) thumbs($('ePh'), ph);
}
const setLoc = (e, la, lo) => { if (e.lat !== la || e.lon !== lo) delete e.cond; e.lat = la; e.lon = lo; e.acc = 0; pending.delete(e.id); delete e.late; };
/* every change saves at once, so closing by accident loses nothing */
$('dlgF').addEventListener('change', v => {
  const el = v.target, e = ed; if (!e || !el.id) return;
  if (el.dataset.k) { const k = el.dataset.k, x = el.type === 'number' ? num(el.value) : el.value.trim(); if (x === null || x === '') delete e[k]; else e[k] = x; if (k !== 'text') e.touched = 1; if (e.status === 'raw') e.status = 'draft'; }
  else if (el.id === 'e-t') { const n = new Date(el.value).getTime(); if (n) e.t = n; }
  else if (el.id === 'e-lat' || el.id === 'e-lon') { const both = L.pair(el.value); if (both) { $('e-lat').value = L.ddm(both[0], 1); $('e-lon').value = L.ddm(both[1], 0); } /* both halves pasted into one box */
    const la = L.coord($('e-lat').value, 1), lo = L.coord($('e-lon').value, 0); if (la != null && lo != null) { setLoc(e, la, lo); toast('Location set: ' + L.ddm(la, 1) + ', ' + L.ddm(lo, 0)); } else if (el.value.trim() && L.coord(el.value, el.id === 'e-lat') == null) toast((el.id === 'e-lat' ? 'Latitude' : 'Longitude') + ' could not be read. Try it like ' + (el.id === 'e-lat' ? '41 40.500 N' : '69 55.200 W') + ', or as decimal degrees'); else if (el.value.trim()) toast('Now the ' + (el.id === 'e-lat' ? 'longitude' : 'latitude')); } /* said out loud: a number that silently did nothing looked like a broken box */
  else if (el.id === 'e-place') { const g = placeFind(el.value); if (!g || g === 2) { if (el.value.trim()) toast(placeNo(g)); } else { setLoc(e, g[0], g[1]); $('e-lat').value = L.ddm(g[0], 1); $('e-lon').value = L.ddm(g[1], 0); toast('Location set to ' + g[2]); } }
  else if (el.id === 'slide') { const t = items.get(e.tripId), p = L.at(t.track, e.t - el.value * 1000); if (p) { if (e.lat0 == null) { e.lat0 = e.lat; e.lon0 = e.lon; } const s = +el.value; e.slide = s; e.lat = s ? p[0] : e.lat0 ?? p[0]; e.lon = s ? p[1] : e.lon0 ?? p[1]; $('e-lat').value = L.ddm(e.lat, 1); $('e-lon').value = L.ddm(e.lon, 0); } }
  else return;
  put(e); changed(); if (el.id === 'e-type' || el.id === 'e-mode') edit(e);
});
$('dlg').addEventListener('pointerdown', v => { dlgDown = v.target; });
$('dlg').addEventListener('click', v => { if (v.target === $('dlg') && dlgDown === $('dlg') && (ed || !dlgDirty)) $('dlg').close(); }); /* a tap on the dimmed page behind closes it, unless something typed here has not been saved yet. The entry editor saves as you go, so it always can. */
$('dlgF').addEventListener('input', v => { if (!v.target.dataset.ml) dlgDirty = true; if (v.target.id === 'slide') $('slideV').textContent = v.target.value + ' seconds'; });
$('dlgF').addEventListener('keydown', v => { if (v.key === 'Enter' && v.target.tagName === 'INPUT') { v.preventDefault(); v.target.blur(); } });
$('dlgF').addEventListener('change', v => { const el = v.target, k = el.dataset.ml; if (!k) return; const c = cfg(); if (k === 'base') c.base = el.value; else c[k] = el.checked ? 0 : 1; put(c); if (k === 'base') layUi(); else paint(); }); /* Map layers panel: each switch saves and redraws at once */
$('dlg').addEventListener('close', () => { ed = null; $('dlgF').innerHTML = ''; draw(); });

let undo = null, tt = 0;
function toast(m, e, un) { $('toast').hidden = false; $('toast').innerHTML = `<span>${esc(m)}</span>` + (un ? '<button type="button" data-a="undo">Undo</button>' : ''); undo = un || null; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, un ? 8000 : 4500); }

/* ---------- recordings to words, on this phone, a few seconds after each one ends ---------- */
/* The model runs in asr.js, off this page, so the Talk button never freezes while it works. */
let ear = null, earN = 0, earSay = null, busy = false, hearing = '';
const earWait = new Map(), tried = new Set(), live = new Set(); /* live: still recording, so not ready to read */
const auto = () => !PREVIEW && !!cfg().asr && !cfg().later, autoWords = () => { if (auto()) transcribe(); };
function hear(pcm) { /* one job for the speech model. With no sound it only loads the model. */
  if (!ear) {
    const w = ear = new Worker('asr.js', {type: 'module'});
    w.onmessage = v => { const d = v.data, p = earWait.get(d.id); if (d.mb) { if (earSay) earSay('Getting the speech model, ' + d.mb[0] + ' of ' + d.mb[1] + ' MB'); return; } if (!p) return; earWait.delete(d.id); if (d.err) p[1](Error(d.err)); else p[0](d.text || ''); };
    w.onerror = () => { const q = [...earWait.values()]; earWait.clear(); w.terminate(); if (ear === w) ear = null; q.forEach(p => p[1](Error('load'))); };
  }
  return new Promise((a, b) => { const id = ++earN; earWait.set(id, [a, b]); ear.postMessage({id, pcm}, pcm ? [pcm.buffer] : []); });
}
async function pcmOf(e) { /* the saved recording as plain sound at the rate the model wants */
  const blob = await getBlob('a-' + e.id), ac = new (window.AudioContext || window.webkitAudioContext)(); let buf;
  try { buf = await ac.decodeAudioData(await blob.arrayBuffer()); } finally { ac.close(); }
  const off = new OfflineAudioContext(1, Math.ceil(buf.duration * 16000), 16000), src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start();
  return (await off.startRendering()).getChannelData(0).slice();
}
/* the app's own offline copy must be in charge before the first download, or the speech files are not kept */
const swReady = () => !navigator.serviceWorker || !location.protocol.startsWith('http') ? Promise.resolve() : Promise.race([navigator.serviceWorker.ready.then(() => navigator.serviceWorker.controller || new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, {once: true}))), new Promise(r => setTimeout(r, 4000))]);
async function transcribe(loud) { /* loud: a person pressed a button and wants to hear how it went */
  if (PREVIEW) { if (loud) toast('This works in the installed app, not in this preview'); return; }
  if (busy) { if (loud) toast('Already processing recordings'); return; }
  busy = true; let n = 0, bad = 0, last = null; const first = !cfg().asr, btn = loud && $('v-' + view).querySelector('[data-a=transcribe],[data-a=getasr]'); if (loud) tried.clear();
  earSay = loud ? m => { if (btn && btn.isConnected) { btn.disabled = true; btn.textContent = m; } else toast(m); } : null;
  try {
    if (first) { earSay && earSay('Getting the speech model'); await swReady(); }
    await hear(null); if (first) await put(Object.assign(cfg(), {asr: 1}));
    for (let e; (e = waiting().find(x => x.audio && !x.text && !tried.has(x.id) && !live.has(x.id)));) {
      tried.add(e.id); hearing = e.id; if (earSay) earSay('Listening to recording ' + (n + bad + 1)); else if (!$('dlg').open) draw();
      try {
        const text = (await hear(await pcmOf(e))).replace(/\[[^\]]*\]|\([^)]*\)/g, '').trim();
        if (!text) bad++; else if (!e.text && !e.deleted) { e.text = text; readWords(e, e.touched); e.auto = 1; await put(e); n++; last = e; joined = null; if (ed === e && $('e-text') && !$('e-text').value) edit(e); }
      } catch (x) { if (x.message === 'load') throw x; bad++; }
    }
    if (loud) toast(bad ? plural(bad, 'recording') + ' could not be read. Open it, play it back and dictate the words.' : n ? 'Done. Check the words against the recordings.' : 'The speech model is on this phone. Recordings now turn into words by themselves.');
    else if (n) toast(n === 1 ? 'Heard: ' + headline(last) : 'Processed ' + plural(n, 'recording'));
  } catch (x) { if (loud) toast(navigator.onLine ? 'The speech model did not load. You can play each recording and dictate it instead.' : first ? 'Get back online first. The recordings are safe.' : 'The speech model is missing from this phone. Get back online and try again. The recordings are safe.'); }
  busy = false; hearing = ''; earSay = null; joined = null; if (!$('dlg').open) draw();
}

/* ---------- weather and waves for each entry ---------- */
let syncing = false;
async function syncWeather(loud) {
  if (syncing || PREVIEW || !navigator.onLine) { if (loud) toast(PREVIEW ? 'Weather works in the installed app, not in this preview' : navigator.onLine ? 'Already working on it' : 'You are offline'); return; }
  syncing = true; let n = 0, bad = 0;
  const g = new Map();
  for (const e of entries()) if (!e.sample && (!e.cond || e.part || e.cond.tide === undefined) && e.lat != null && Date.now() - e.t > 6e5) { const k = new Date(e.t).toISOString().slice(0, 10) + '|' + e.lat.toFixed(1) + '|' + e.lon.toFixed(1); if (!g.has(k)) g.set(k, []); g.get(k).push(e); }
  for (const [k, es] of [...g].slice(0, 80)) {
    const [d, la, lo] = k.split('|'), old = Date.now() - new Date(d) > 80 * 864e5, q = `latitude=${la}&longitude=${lo}&start_date=${d}&end_date=${d}&timeformat=unixtime&timezone=GMT&hourly=`;
    const get = u => fetch(u).then(r => r.ok ? r.json() : Promise.reject(r.status)).catch(() => null), near = n => new Date(new Date(d).getTime() + n * 864e5).toISOString().slice(0, 10); /* the sea needs the days either side, to find the tide's turn */
    const [wx, sea] = await Promise.all([get((old ? 'https://archive-api.open-meteo.com/v1/archive?' : 'https://api.open-meteo.com/v1/forecast?') + q + 'temperature_2m,pressure_msl,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m'), get('https://marine-api.open-meteo.com/v1/marine?' + q.replace('start_date=' + d, 'start_date=' + near(-1)).replace('end_date=' + d, 'end_date=' + near(1)) + 'wave_height,wave_period,wave_direction,sea_surface_temperature,ocean_current_velocity,ocean_current_direction,sea_level_height_msl')]);
    if (!wx && !sea) { bad++; continue; }
    for (const e of es) { const c = L.cond(e.t, wx, sea), o = e.cond || {}; for (const k in o) if (c[k] == null && o[k] != null) c[k] = o[k]; e.cond = c; if (wx && sea) delete e.part; else e.part = 1; await put(e); n++; }
  }
  syncing = false; if (n) changed(); syncSat();
  if (loud || (n && !loud)) toast(n ? 'Added weather and tide to ' + plural(n, 'entry', 'entries') : bad ? 'The weather service did not answer' : 'Every entry already has weather');
}
window.addEventListener('online', () => { status(); syncWeather(); if (view === 'map') paint(); }); window.addEventListener('offline', status);

/* ---------- chart ---------- */
const cv = $('cv'), cx = cv.getContext('2d'), my = la => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) * 180 / Math.PI, iy = y => (2 * Math.atan(Math.exp(y * Math.PI / 180)) - Math.PI / 2) * 180 / Math.PI;
const geo = {}; for (const k in window.GEO) geo[k] = window.GEO[k].map(a => { const p = new Float32Array(a.length); let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; p[i] = x / 1000; p[i + 1] = my(y / 1000); } return p; });
const NAMES = [['Manasquan', 40.1, -74.05, 1], ['Montauk', 41.05, -71.9, 1], ['Barnegat', 39.76, -74.12, 1], ['Cape May', 38.94, -74.92, 1], ['Ocean City', 38.33, -75.1, 1], ['Virginia Beach', 36.85, -76, 1], ['Oregon Inlet', 35.77, -75.54, 1], ['Hudson Canyon', 39.55, -72.4], ['Wilmington Canyon', 38.42, -73.5], ['Baltimore Canyon', 38.13, -73.82], ['Norfolk Canyon', 37.06, -74.6]];
let cam = null, W = 0, H = 0, mode = 'heat', shown = [], picked = null, onlyTrip = null, measure = null; /* measure: the points tapped while measuring, or nothing when not measuring */
const f = {months: [], species: '', result: '', mode: '', year: '', dir: '', tide: '', q: '', t0: null, t1: null, d0: null, d1: null, wave: null, wind: null};
const X = lo => (lo - cam.x) * cam.s + W / 2, Y = la => (cam.y - my(la)) * cam.s + H / 2;
function select() {
  const j = join(), st = [], fish = [];
  for (const s of j.stops) if (s.entry.status === 'approved' && (!onlyTrip || s.trip.id === onlyTrip) && L.placeOk(s.entry, f, s.entry.mode)) st.push(s);
  for (const e of entries()) if (e.type === 'fish' && e.status === 'approved' && e.lat != null && (!onlyTrip || e.tripId === onlyTrip)) {
    const s = j.inStop.get(e.id), v = s ? Object.assign(Object.create(e), {stopDepth: s.entry.waterDepth, spotName: s.entry.spot}) : e;
    if (L.placeOk(v, f, s && s.entry.mode) && L.fishOk(v, f) && L.weight(e, f)) fish.push(v);
  }
  return {st, fish};
}
function fit() { const real = [...shown, ...unapproved()].filter(e => e.lat != null && !e.sample), p = real.length ? real : shown.length ? shown : entries().filter(e => e.lat != null); if (!W) return; if (!p.length) { cam = {x: -73.4, y: my(39.6), s: W / 5}; return; } const a = p.map(e => e.lon).sort((x, y) => x - y), b = p.map(e => my(e.lat)).sort((x, y) => x - y), q = (r, z) => r[Math.round((r.length - 1) * z)]; const x0 = q(a, .01), x1 = q(a, .99), y0 = q(b, .01), y1 = q(b, .99); cam = {x: (x0 + x1) / 2, y: (y0 + y1) / 2, s: Math.min(real.length && real.length < 5 ? 900 : 4000, W / (x1 - x0 + .5), H / (y1 - y0 + .5))}; }
/* While fingers are moving the map, the picture already drawn is slid and stretched by the phone's graphics chip, which is instant. A true redraw follows about eight times a second and the moment the movement stops. Everything else redraws straight away. */
let raf = 0, drawn = null, cost = 0, lastReal = 0, moving = 0, settle = 0;
const paint = () => { if (!raf) raf = requestAnimationFrame(frame); };
function frame() {
  raf = 0; const now = performance.now(), k = drawn && cam ? cam.s / drawn.s : 0;
  if (now < moving && drawn && drawn.w === cv.clientWidth && drawn.h === cv.clientHeight && k > .3 && k < 3.5 && now - lastReal < Math.max(120, cost * 3)) {
    cv.style.transform = `translate(${(drawn.x - cam.x) * cam.s}px,${(cam.y - drawn.y) * cam.s}px) scale(${k})`; clearTimeout(settle); settle = setTimeout(paint, 140); return;
  }
  clearTimeout(settle); render(); const t = performance.now() - now; cost = cost ? cost * .6 + t * .4 : t; lastReal = performance.now();
}
let pal = null; const ME = '#1668d6', MARK = '#fff', EDGE = '#0b2a40'; /* wrecks, reefs and the picked point are white with a dark navy edge, in light and dark mode alike */
const nmSay = d => (d < 10 ? d.toFixed(2) : d.toFixed(1)) + ' nm';
function goMe() { cam.x = fix.lon; cam.y = my(fix.lat); cam.s = Math.max(cam.s, 3000); paint(); }
function colors() { const m = {}; for (const k of ['shallow', 'shelf', 'deep', 'land', 'coast', 'line', 'ink', 'soft', 'mag', 'bg', 'lane', 'work', 'h1', 'h2', 'h3', 'h4']) m[k] = css(k); const g = document.createElement('canvas'); g.width = 256; g.height = 1; const c = g.getContext('2d', {willReadFrequently: true}), l = c.createLinearGradient(0, 0, 256, 0); ['h1', 'h2', 'h3', 'h4'].forEach((k, i) => l.addColorStop(i / 3, m[k])); c.fillStyle = l; c.fillRect(0, 0, 256, 1); m.ramp = c.getImageData(0, 0, 256, 1).data; const l2 = c.createLinearGradient(0, 0, 256, 0); ['t1', 't2', 't3', 't4', 't5'].forEach((k, i) => l2.addColorStop(i / 4, css(k))); c.fillStyle = l2; c.fillRect(0, 0, 256, 1); m.tramp = c.getImageData(0, 0, 256, 1).data; return m; }
const shapes = new Map(); let DP = 1;
/* Each outline (land, the two depth lines) is turned into a shape once, in chart units. Drawing it is then one call with the view's shift and scale, instead of walking thousands of points on every frame, which took about two thirds of each redraw. */
function geoDraw(rs, fill, stroke) {
  let p = shapes.get(rs); if (!p) { p = new Path2D(); for (const r of rs) { for (let i = 0; i < r.length; i += 2) i ? p.lineTo(r[i], r[i + 1]) : p.moveTo(r[i], r[i + 1]); p.closePath(); } shapes.set(rs, p); }
  cx.setTransform(DP * cam.s, 0, 0, -DP * cam.s, DP * (W / 2 - cam.x * cam.s), DP * (H / 2 + cam.y * cam.s));
  if (fill) { cx.fillStyle = fill; cx.fill(p, 'evenodd'); } if (stroke) { cx.strokeStyle = stroke; cx.lineWidth = 1 / cam.s; cx.stroke(p); }
  cx.setTransform(DP, 0, 0, DP, 0, 0); cx.lineWidth = 1;
}
function rings(rs) { cx.beginPath(); const kx = W / 2 - cam.x * cam.s, ky = H / 2 + cam.y * cam.s; for (const p of rs) { for (let i = 0; i < p.length; i += 2) { const x = p[i] * cam.s + kx, y = ky - p[i + 1] * cam.s; i ? cx.lineTo(x, y) : cx.moveTo(x, y); } cx.closePath(); } }
/* ---------- NOAA chart: the official electronic chart, drawn under everything once you zoom in ---------- */
/* Shows inlets, soundings in feet, wrecks and buoys. Needs service: without it, or zoomed out, the built-in coastline shows instead. */
const WMS = 'https://gis.charttools.noaa.gov/arcgis/rest/services/MCS/ENCOnline/MapServer/exts/MaritimeChartService/WMSServer?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:3857&FORMAT=image/png&display_params=' + encodeURIComponent('{"ECDISParameters":{"version":"10.9.1","DynamicParameters":{"Parameter":[{"name":"DisplayDepthUnits","value":2}]}}}');
const charts = [], chartTimer = {}, chartCtl = {}; /* the last few chart pictures, newest last: {x0, x1, y0, y1, s, im} in this chart's own units */
const CHART = {land: '1', depth: '1,2', full: '0,1,2,3,4,5,6,7'}; /* which parts of NOAA's chart each base map asks for. Land alone comes with see-through water. */
const baseMap = () => { if (PREVIEW) return 'plain'; const b = cfg().base || (cfg().nochart ? 'plain' : 'contour'); return b === 'full' ? 'contour' : b; }, /* the full NOAA chart was dropped as a base map: too slow. A phone that had it chosen gets depth contours. */ chartOn = () => baseMap() !== 'plain' && (navigator.onLine || have.size > 0 || liveIdx.length > 0) && cam.s > (baseMap() === 'photo' ? 40 : 250);
/* Satellite photo: what the water really looked like on one day, from NASA (GIBS). Zoomed in it is the sharp picture (Sentinel-2 and Landsat, about 100 ft to a dot), which only covers a strip of coast on the days a satellite passed; the wide daily picture (VIIRS, about a quarter mile) fills everywhere else. Black is no pass that day, white is cloud. */
const GIBS = 'https://gibs.earthdata.nasa.gov/wms/epsg3857/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&CRS=EPSG:3857&FORMAT=image/jpeg&STYLES=';
const ymd = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }; /* the day here, not in Greenwich: the satellites pass around midday */
let photoDay = ymd(Date.now() - 864e5), photoAuto = true, scanning = false; /* yesterday: today's passes are usually not in yet */
/* The sharp satellites only pass every few days and cloud hides many of those, so look through the last 18 days with a thumbnail of this view for each (clear where there was no pass, white where there was cloud) and go to the newest good one before the day shown. */
async function clearDay(loud) {
  if (scanning || !navigator.onLine) return; scanning = true; if (loud) toast('Looking for a clear, sharp day');
  const v = viewBox(1), mx = lo => lo * 20037508.342789244 / 180, myy = la => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) * 6378137, bb = [mx(v.lo0), myy(v.la0), mx(v.lo1), myy(v.la1)].map(x => x.toFixed(0)).join(), c = document.createElement('canvas'), g = c.getContext('2d', {willReadFrequently: true}); c.width = c.height = 48;
  const days = []; for (let i = 0; i < 18; i++) days.push(ymd(Date.now() - i * 864e5));
  const got = await Promise.all(days.map(async d => { try { const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 20000), b = await (await fetch(GIBS.replace('image/jpeg', 'image/png') + '&TRANSPARENT=TRUE&LAYERS=HLS_L30_Nadir_BRDF_Adjusted_Reflectance,HLS_S30_Nadir_BRDF_Adjusted_Reflectance&TIME=' + d + '&WIDTH=48&HEIGHT=48&BBOX=' + bb, {signal: ctl.signal})).blob(); clearTimeout(tm); return [d, await createImageBitmap(b)]; } catch (_) { return [d, null]; } }));
  const good = []; for (const [d, im] of got) { if (!im) continue; g.clearRect(0, 0, 48, 48); g.drawImage(im, 0, 0, 48, 48); const p = g.getImageData(0, 0, 48, 48).data; let ok = 0; for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 200 && Math.min(p[i], p[i + 1], p[i + 2]) < 190) ok++; if (ok / 2304 >= .6) good.push(d); }
  scanning = false; if (baseMap() !== 'photo') return;
  const d = loud ? good.find(x => x < photoDay) || good[0] : good[0];
  if (!d) { if (loud) toast(got.some(x => x[1]) ? 'No clear, sharp photo of this spot in the last 18 days' : 'Could not reach the satellite photos'); return; }
  if (d !== photoDay) { photoDay = d; dayUi(); paint(); } else if (loud) toast('This is the only clear, sharp day in the last 18');
}
const baseKind = () => baseMap() === 'photo' ? 'photo|' + photoDay : baseMap();
/* ---------- maps kept on this phone ----------
   Two things live in one browser store ('map-store', apart from the log and from the app's own files, and left alone by app updates):
   1. Saved areas. "Save area for offline" cuts the water on screen into square pictures on a fixed grid, at this zoom and several closer ones, and fetches them all: depths (which give both the contour view and the depth readout) and the chart being shown. Inside a saved area the map draws from these and asks the network for nothing.
   2. Every big picture the map loads by itself is kept too, under the address it came from, so the same water at the same zoom is on screen at once next time.
   A phone can clear this store if it runs short of room, so it is a help, not a promise. */
const TILE = 512, TPX = 1024, TG = 192, MERC = 20037508.342789244 / 180, have = new Set(), tiles = new Map(), tileBusy = new Set();
let mapCache = null, tStamp = 0, tileFloor = 0, liveIdx = [], saving = null, areaList = null;
try { liveIdx = JSON.parse(localStorage.getItem('livemap')) || []; } catch (_) {}
const tkey = (b, k, i, j) => `t/${b}/${k}/${i}/${j}`, turl = key => '/mapstore/' + key, nap = ms => new Promise(r => setTimeout(r, ms));
if (window.caches) caches.open('map-store').then(async c => { for (const r of await c.keys()) { const p = new URL(r.url); if (p.origin === location.origin && p.pathname.startsWith('/mapstore/')) have.add(decodeURIComponent(p.pathname.slice(10))); } mapCache = c; if (have.size || liveIdx.length) paint(); }).catch(() => {});
const tileStep = k => k <= 9 ? 100 : k === 10 ? 50 : k === 11 ? 20 : k <= 13 ? 10 : 5; /* the gap between depth lines is set by zoom, not by the water in one square, so lines meet where squares join */
function tileUrl(b, k, i, j) { const D = TILE / 2 ** k, e = b === 'contour' ? D / TG / 2 : 0, bb = [(i * D - e) * MERC, (j * D - e) * MERC, ((i + 1) * D + e) * MERC, ((j + 1) * D + e) * MERC].join(); /* depths are asked for half a dot wider all round, so the outermost depths sit exactly on the square's edge and lines run unbroken into the next square */
  return b === 'contour' ? DEM + `exportImage?bbox=${bb}&bboxSR=3857&imageSR=3857&size=${TG + 1},${TG + 1}&format=bip&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image` : WMS + `&LAYERS=${CHART[b]}&WIDTH=${TPX}&HEIGHT=${TPX}&BBOX=${bb}`; }
async function tileFetch(b, k, i, j, go = 0) { /* go: which try this is. NOAA's chart server answers in a fifth of a second, except that about one request in seven hangs for most of a minute (timed). So a chart request is dropped after 5 seconds and asked again under a slightly different address, which nearly always comes straight back. */
  const key = tkey(b, k, i, j), ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), b === 'contour' ? 25000 : [5000, 5000, 10000, 25000][go] || 25000);
  try {
    if (b === 'contour') { const n = (TG + 1) ** 2, u = tileUrl(b, k, i, j); let f = await demGet(go % 2 ? dem2(u) : u, n, ctl.signal); if (!demClean(f)) { f = await demGet(go % 2 ? u : dem2(u), n, ctl.signal); if (!demClean(f)) throw 0; } /* an answer with holes is not saved: the other copy is asked, and failing that the square counts as not arrived */
      const q = new Int16Array(n); for (let x = 0; x < n; x++) { const t = f[x] === f[x] ? Math.max(-32767, Math.min(32767, Math.round(f[x] * 10))) : -32768; q[x] = t === 0 ? (f[x] < 0 ? -1 : 1) : t; } /* kept as tenths of a meter: half the room. Nothing is kept as exactly 0, so a 0 in a saved square can only be a hole */
      await mapCache.put(turl(key), await depthPack(q)); have.add(key); return q; }
    const r = await fetch(tileUrl(b, k, i, j) + (go ? '&again=' + go : ''), {signal: ctl.signal}); if (!r.ok || !/image|octet/.test(r.headers.get('content-type') || '')) throw 0;
    await mapCache.put(turl(key), new Response(await r.blob())); have.add(key); return null; } finally { clearTimeout(tm); } }
async function tileLoad(b, k, i, j) { const key = tkey(b, k, i, j); if (tileBusy.has(key) || !mapCache) return; tileBusy.add(key);
  try { const r = await mapCache.match(turl(key)); if (!r) throw 0; const D = TILE / 2 ** k, t = {b, k, x0: i * D, x1: (i + 1) * D, y0: j * D, y1: (j + 1) * D, crop: 0, at: ++tStamp};
    if (b === 'contour') { const q = await depthRead(r), n = TG + 1, a = new Float32Array(n * n); if (q.length < n * n) throw 0; let zs = 0; for (let x = 0; x < n * n; x++) if (q[x] === 0) zs++; const holes = zs > n * n * .03; /* a square saved before the app learned to refuse NOAA's zero-filled answers: its zeros are holes, not shore */ for (let x = 0; x < n * n; x++) a[x] = q[x] === -32768 || holes && q[x] === 0 ? NaN : q[x] / 10; const e = D / TG / 2, pw = Math.round(TPX * n / TG); t.g = {x0: t.x0 - e, y1: t.y1 + e, dx: D / TG, dy: D / TG, w: n, h: n, a}; pal = pal || colors(); let deep = 0; for (let x = 0; x < a.length; x++) if (-a[x] > deep) deep = -a[x]; const base = tileStep(k), step = STEPS.find(v => v >= base && v % base === 0 && deep * 3.28084 / v <= 40) || 1000; /* a square over a canyon wall would be solid with lines at the usual gap, so it takes a wider one that the usual gap divides, and the heavy lines still meet the next square's */ t.im = contourPic(t.g, pw, pw, TPX / TILE, step, 2); t.crop = pw / n / 2; }
    else t.im = await createImageBitmap(await r.blob());
    tiles.set(key, t); if (tiles.size > 18) { const old = [...tiles].filter(p => p[1].at <= tileFloor).sort((p, q) => p[1].at - q[1].at).slice(0, tiles.size - 18); /* never one the screen is using right now, however many a big screen needs */ for (const [kk, o] of old) { tiles.delete(kk); if (o.im.close) o.im.close(); else o.im.width = 0; } } /* each is about 4 MB once opened, so only the ones in use stay open */
  } catch (_) { have.delete(key); } tileBusy.delete(key); paint(); if (wantDepth && !depthHad && picked && !hover) drawHits(); else readout(); }
function tileSet(b) { /* the saved squares that make up this view: the closest level that has any. Where that level has a gap (a sector skips deep water and dry land at its closest levels), the part of a wider saved square that covers the gap fills it. */
  if (!have.size) return null; const w = W / 2 / cam.s, h = H / 2 / cam.s, kc = Math.round(Math.log2(cam.s));
  for (let k = kc; k >= kc - 6; k--) { const D = TILE / 2 ** k, i0 = Math.floor((cam.x - w) / D), i1 = Math.floor((cam.x + w) / D), j0 = Math.floor((cam.y - h) / D), j1 = Math.floor((cam.y + h) / D), n = (i1 - i0 + 1) * (j1 - j0 + 1), list = []; let exact = 0; if (n > 30) continue;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { if (have.has(tkey(b, k, i, j))) { list.push([b, k, i, j]); exact++; continue; } for (let u = 1; u <= 6; u++) { const ia = Math.floor(i / 2 ** u), ja = Math.floor(j / 2 ** u); if (have.has(tkey(b, k - u, ia, ja))) { list.push([b, k - u, ia, ja, [i * D, (i + 1) * D, j * D, (j + 1) * D]]); break; } } }
    if (exact) return {list, full: exact === n, all: list.length === n, k}; }
  return null; }
const wetIn = (t, c) => { /* is there any water in this part of a saved depth square? Dry land has nothing finer worth fetching. */ const key = c.join(); let v = t.wet && t.wet.get(key); if (v === undefined) { v = false; const g = t.g, j0 = Math.max(0, Math.floor((c[0] - g.x0) / g.dx)), j1 = Math.min(g.w - 1, Math.ceil((c[1] - g.x0) / g.dx)), i0 = Math.max(0, Math.floor((g.y1 - c[3]) / g.dy)), i1 = Math.min(g.h - 1, Math.ceil((g.y1 - c[2]) / g.dy)); for (let i = i0; i <= i1 && !v; i++) for (let j = j0; j <= j1; j++) if (g.a[i * g.w + j] < 0) { v = true; break; } (t.wet || (t.wet = new Map())).set(key, v); } return v; };
function tileDepth(la, lo) { /* depth from a saved square, finest first, for when the live depths are out of reach */
  if (!have.size) return null; const y = my(la); for (let k = 16; k >= 6; k--) { const D = TILE / 2 ** k, i = Math.floor(lo / D), j = Math.floor(y / D), key = tkey('contour', k, i, j); if (!have.has(key)) continue; const t = tiles.get(key); if (!t) { tileLoad('contour', k, i, j); return null; } t.at = ++tStamp; return bil(t.g, la, lo); } return null; }
function drawChart(b = baseKind()) { /* b: which kind of chart picture. 'land' is also laid over a weather layer, to keep its color off the land */
  const w = W / 2 / cam.s, h = H / 2 / cam.s, off = !navigator.onLine, cover = c => c.x0 <= cam.x - w && c.x1 >= cam.x + w && c.y0 <= cam.y - h && c.y1 >= cam.y + h; let good = false;
  const on = charts.filter(c => c.b === b && !(c.x1 < cam.x - w || c.x0 > cam.x + w || c.y1 < cam.y - h || c.y0 > cam.y + h)).slice(-2); /* the newest picture, with one older one underneath so there is something to see while a sharper one loads. Stretching more big pictures than that on every frame is slow. */
  if (on[1] && cover(on[1])) on.shift(); /* when the newest picture fills the screen the older one is not drawn under it: it would only cost time, and show through see-through water */
  const live = on.length && cover(on[on.length - 1]) && sharp(on[on.length - 1]), ts = live ? null : /* a sharp picture already in hand wins; otherwise saved squares come before a stretched old picture */ tileSet(b) || (off && !b.startsWith('photo|') ? tileSet('contour') : null); /* with no service and no saved chart of this kind, saved contours are better than nothing */
  if (ts) { /* saved squares: drawn edge to edge on whole dots so no seam shows */
    tileFloor = tStamp; let soft = ts.all ? 0 : 1; /* soft: a gap filled from a wider square where closer detail could still be fetched */
    for (const [tb, k, i, j, cl] of ts.list) { const t = tiles.get(tkey(tb, k, i, j)); if (!t) { tileLoad(tb, k, i, j); if (cl) soft++; continue; } t.at = ++tStamp; if (cl && (!t.g || wetIn(t, cl))) soft++;
      const c = cl || [t.x0, t.x1, t.y0, t.y1], f = (t.im.width - 2 * t.crop) / (t.x1 - t.x0), x = Math.round(X(c[0])), x2 = Math.round(X(c[1])), y = Math.round(H / 2 + (cam.y - c[3]) * cam.s), y2 = Math.round(H / 2 + (cam.y - c[2]) * cam.s); cx.drawImage(t.im, t.crop + (c[0] - t.x0) * f, t.crop + (t.y1 - c[3]) * f, (c[1] - c[0]) * f, (c[3] - c[2]) * f, x, y, x2 - x, y2 - y); }
    clearTimeout(chartTimer[b]); if (off || (ts.full || !soft) && cam.s <= 2 ** ts.k * (TPX / TILE) / .8) return; /* saved and sharp: nothing to ask for */
    chartTimer[b] = setTimeout(chartGet, 450, b); return; /* saved but soft, or only part of the view: show it while a fresh picture is fetched */
  }
  for (const c of on) {
    cx.drawImage(c.im, X(c.x0), H / 2 + (cam.y - c.y1) * cam.s, (c.x1 - c.x0) * cam.s, (c.y1 - c.y0) * cam.s);
    if (cover(c) && (sharp(c) || off)) good = true; /* covers the screen and is sharp enough */
  }
  clearTimeout(chartTimer[b]); if (!good) chartTimer[b] = setTimeout(chartGet, 450, b); /* ask only once the chart has stopped moving */
}
/* pictures the map fetched by itself, kept under their own address. The newest 60, and a chart is fetched afresh after 45 days in case NOAA has corrected it. */
async function liveGet(u) { const e = liveIdx.find(x => x[0] === u); if (!e || !mapCache || navigator.onLine && Date.now() - e[1] > 45 * 864e5) return null; try { const r = await mapCache.match(u); return r ? await r.blob() : null; } catch (_) { return null; } }
function liveDrop(u) { if (mapCache) mapCache.delete(u).catch(() => {}); liveIdx = liveIdx.filter(x => x[0] !== u); try { localStorage.setItem('livemap', JSON.stringify(liveIdx)); } catch (_) {} }
async function livePut(u, blob) { if (!mapCache) return; try { await mapCache.put(u, new Response(blob)); liveIdx = liveIdx.filter(x => x[0] !== u); liveIdx.push([u, Date.now()]); while (liveIdx.length > 60) mapCache.delete(liveIdx.shift()[0]); localStorage.setItem('livemap', JSON.stringify(liveIdx)); } catch (_) {} }
/* One picture for the whole screen and a margin round it. Many small pictures at once make NOAA's server stall far more often. */
/* A picture is kept for as long as it will do: until the view leaves it, or you have zoomed in so far that it has under 0.8 of a dot for each point of screen, or out past a quarter of its zoom. Each picture reaches a full screen-width beyond the view on every side, so most drags and zooms load nothing at all. */
const sharp = c => cam.s <= c.r / .8 && cam.s >= c.s / 4;
const waitNote = m => { const el = $('busy'); if (el.textContent !== m) el.textContent = m; }; /* a line on the map that says what it is waiting for, so a slow chart does not look like a frozen app */
/* Depth contours, drawn here. NOAA's chart server either prints every sounding or none, and its own contour lines are sparse near shore. So this view asks NOAA's coastal elevation model for a block of depths (one small request, about half a second) and draws from it: land, water that darkens a step at each line, the lines, and a handful of numbers in feet. Water is left see-through so wind, waves and water temp can show underneath. Depths are survey figures, not corrected for today's tide, and not for navigation. */
const STEPS = [1, 2, 5, 10, 20, 30, 50, 100, 200, 500, 1000];
const rgbOf = col => { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 1, 1); return g.getImageData(0, 0, 1, 1).data; };
function contourPic(g, pw, ph, u = pw / (W * 2), step0 = 0, nb = 4) { /* u: dots of picture for each point of screen. step0: a fixed gap between lines. nb: numbers across */
  const {w, h, a} = g, n = w * h, d = new Float32Array(n), wet = []; for (let i = 0; i < n; i++) { d[i] = -a[i] * 3.28084; if (d[i] > 0) wet.push(d[i]); } /* feet of water; under zero is land */
  wet.sort((p, q) => p - q); const top = wet.length ? wet[Math.floor(wet.length * .97)] : 0, step = step0 || STEPS.find(x => top / x <= 9) || 1000;
  const c = document.createElement('canvas'); c.width = pw; c.height = ph; const k = c.getContext('2d');
  /* the fill, at half size: land, and water a shade darker for each line crossed */
  const fw = Math.ceil(pw / 2), fh = Math.ceil(ph / 2), f = document.createElement('canvas'); f.width = fw; f.height = fh; const fk = f.getContext('2d'), im = fk.createImageData(fw, fh), px = im.data, land = rgbOf(pal.land), deep = rgbOf(pal.deep);
  for (let y = 0, o = 0; y < fh; y++) { const gy = Math.min(h - 1.001, (y + .5) / fh * h - .5 < 0 ? 0 : (y + .5) / fh * h - .5), i = Math.floor(gy), t = gy - i;
    for (let x = 0; x < fw; x++, o += 4) { const gx = Math.min(w - 1.001, (x + .5) / fw * w - .5 < 0 ? 0 : (x + .5) / fw * w - .5), j = Math.floor(gx), u = gx - j, q = i * w + j, v = d[q] * (1 - t) * (1 - u) + d[q + 1] * (1 - t) * u + d[q + w] * t * (1 - u) + d[q + w + 1] * t * u;
      if (v !== v) continue; if (v <= 0) { px[o] = land[0]; px[o + 1] = land[1]; px[o + 2] = land[2]; px[o + 3] = 255; } else { px[o] = deep[0]; px[o + 1] = deep[1]; px[o + 2] = deep[2]; px[o + 3] = Math.min(150, Math.floor(v / step) * 16); } } }
  fk.putImageData(im, 0, 0); k.imageSmoothingEnabled = true; k.drawImage(f, 0, 0, pw, ph);
  /* the lines: each square of four depths is cut where a level crosses it */
  const sx = pw / w, sy = ph / h, segs = new Map(), cut = (L, q, i, j) => { const p = [d[q] - L, d[q + 1] - L, d[q + w + 1] - L, d[q + w] - L]; if (p.some(x => x !== x)) return; const e = []; /* corners clockwise from top left; e holds where the level crosses each edge */
    const X = [j, j + 1, j + 1, j], Y = [i, i, i + 1, i + 1]; for (let m = 0; m < 4; m++) { const m2 = (m + 1) % 4; if ((p[m] > 0) !== (p[m2] > 0)) { const t = p[m] / (p[m] - p[m2]); e.push((X[m] + (X[m2] - X[m]) * t + .5) * sx, (Y[m] + (Y[m2] - Y[m]) * t + .5) * sy); } }
    if (e.length >= 4) { let s = segs.get(L); if (!s) segs.set(L, s = []); s.push(e[0], e[1], e[2], e[3]); if (e.length === 8) s.push(e[4], e[5], e[6], e[7]); } };
  for (let i = 0; i < h - 1; i++) for (let j = 0; j < w - 1; j++) { const q = i * w + j, lo = Math.min(d[q], d[q + 1], d[q + w], d[q + w + 1]), hi = Math.max(d[q], d[q + 1], d[q + w], d[q + w + 1]); if (lo !== lo || hi !== hi || hi <= 0 && lo <= 0 && hi === lo) continue; if (lo <= 0 && hi > 0) cut(0, q, i, j); for (let L = Math.max(step, Math.ceil(lo / step) * step); L < hi; L += step) cut(L, q, i, j); }
  k.lineCap = 'round'; k.lineJoin = 'round';
  for (const [L, s] of segs) { k.beginPath(); for (let i = 0; i < s.length; i += 4) { k.moveTo(s[i], s[i + 1]); k.lineTo(s[i + 2], s[i + 3]); } const bold = L === 0 || L % (step * 5) === 0; k.strokeStyle = L === 0 ? pal.coast : pal.line; k.lineWidth = (bold ? 1.8 : 1.1) * u; k.globalAlpha = L === 0 || bold ? 1 : .85; k.stroke(); } k.globalAlpha = 1;
  /* a few numbers: the picture is split into blocks about half a screen across, and each block gets one, on the line nearest its middle */
  const fs = 12 * u, bx = pw / nb, by = bx; k.font = `600 ${fs}px sans-serif`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineWidth = fs / 3.5; k.strokeStyle = pal.bg; k.fillStyle = pal.ink;
  for (let y0 = 0; y0 < ph; y0 += by) for (let x0 = 0; x0 < pw; x0 += bx) { const mx = x0 + bx / 2, myy = y0 + by / 2; let best = 1e18, at = null; for (const [L, s] of segs) { if (!L) continue; for (let i = 0; i < s.length; i += 4) { const e = (s[i] - mx) ** 2 + (s[i + 1] - myy) ** 2; if (e < best) { best = e; at = [s[i], s[i + 1], L]; } } } if (at && best < (bx * .45) ** 2) { k.strokeText(at[2], at[0], at[1]); k.fillText(at[2], at[0], at[1]); } }
  return c;
}
async function chartGet(b) {
  if (view !== 'map' || !cam || !chartOn() || !mapCache && window.caches) return;
  { const o = chartCtl[b] && chartCtl[b].c, vw = W / 2 / cam.s, vh = H / 2 / cam.s; if (o && o.x0 <= cam.x - vw && o.x1 >= cam.x + vw && o.y0 <= cam.y - vh && o.y1 >= cam.y + vh && sharp(o)) return; } /* a picture that will do for this view is already on its way: let it finish. Starting over on every redraw is what left the chart stuck when NOAA was slow. */
  for (const k of Object.keys(chartCtl)) if (k !== b && chartCtl[k] && k !== baseKind() && !(k === 'land' && layer)) { chartCtl[k].abort(); chartCtl[k] = null; } /* a picture for a base map you have since switched away from is dropped, not waited for */
  if (Object.keys(chartCtl).some(k => k !== b && chartCtl[k])) { clearTimeout(chartTimer[b]); chartTimer[b] = setTimeout(chartGet, 400, b); return; } /* one request to NOAA at a time: two at once are far more likely to both hang */
  if (chartCtl[b]) chartCtl[b].abort();
  /* the picture's zoom and middle are rounded to fixed steps, so looking at the same water again asks NOAA for exactly the same picture, which it and the phone can hand back at once instead of drawing afresh */
  const pad = 2, sq = Math.pow(2, Math.round(Math.log2(cam.s) * 2) / 2), w = W / sq * pad / 2, h = H / sq * pad / 2, mx = Math.round(cam.x / (w / 4)) * (w / 4), my0 = Math.round(cam.y / (h / 4)) * (h / 4), pw = Math.min(1800, Math.round(W * pad * DP)), c = {x0: mx - w, x1: mx + w, y0: my0 - h, y1: my0 + h, s: sq, r: pw / (2 * w), b}, m = v => v * 20037508.342789244 / 180, gw = 256, gh = Math.min(512, Math.round(gw * H / W));
  const size = `&WIDTH=${pw}&HEIGHT=${Math.round(pw * H / W)}&BBOX=${m(c.x0)},${m(c.y0)},${m(c.x1)},${m(c.y1)}`, u = b === 'contour' ? DEM + `exportImage?bbox=${m(c.x0)},${m(c.y0)},${m(c.x1)},${m(c.y1)}&bboxSR=3857&imageSR=3857&size=${gw},${gh}&format=bip&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image` : b.startsWith('photo|') ? GIBS + '&LAYERS=VIIRS_NOAA20_CorrectedReflectance_TrueColor' + (sq > 300 ? ',HLS_L30_Nadir_BRDF_Adjusted_Reflectance,HLS_S30_Nadir_BRDF_Adjusted_Reflectance' : '') + '&TIME=' + b.slice(6) + size : WMS + '&LAYERS=' + CHART[b] + size, ctl = chartCtl[b] = new AbortController(); ctl.c = c;
  const slow = setTimeout(() => { if (chartCtl[b] === ctl) waitNote(b.startsWith('photo|') ? 'Waiting for the satellite photo' : b === 'contour' ? 'Waiting for NOAA depths' : 'Waiting for the NOAA chart'); }, 2500), done = m => { clearTimeout(slow); if (!Object.values(chartCtl).some(x => x && x !== ctl)) waitNote(m || ''); }; ctl.signal.addEventListener('abort', () => clearTimeout(slow));
  const photo = b.startsWith('photo|'), kept = photo ? null : await liveGet(u); if (chartCtl[b] !== ctl) return; /* already on this phone? */
  if (!kept && !navigator.onLine) { chartCtl[b] = null; done(); return; }
  /* NOAA usually answers in a second or two, but the very same request sometimes sits for over 40 seconds (timed: 1.4 s, then 43 s). Asking again while the first is still out nearly always comes straight back. So the first ask is left running, more go out after 3, 8 and 16 seconds, and whichever comes back first is used. */
  const one = new AbortController(), stop = () => one.abort(), t = setTimeout(stop, 50000); ctl.signal.addEventListener('abort', stop);
  const ask = (wait, tag) => new Promise((ok, no) => { const h = setTimeout(() => fetch(u + tag, {signal: one.signal}).then(r => r.ok && /image|octet/.test(r.headers.get('content-type') || '') ? r.blob() : Promise.reject(0)).then(ok, no), wait); one.signal.addEventListener('abort', () => { clearTimeout(h); no(0); }); });
  try { const blob = kept || await Promise.any([ask(0, ''), ask(3000, '&again=1'), ask(8000, '&again=2'), ask(16000, '&again=3')]); clearTimeout(t); if (!kept && !photo && b !== 'contour') livePut(u, blob); let im, holes = false; if (b === 'contour') { const buf = await blob.arrayBuffer(); if (buf.byteLength < gw * gh * 4) throw 0; let a = new Float32Array(buf, 0, gw * gh);
      if (demClean(a)) { if (!kept) livePut(u, blob); } else if (kept) { liveDrop(u); throw 0; } /* a bad answer kept by an older version of the app: thrown out and asked for afresh */ else { let a2 = null; try { a2 = await demGet(dem2(u), gw * gh, one.signal); } catch (_) {} if (a2 && demClean(a2)) { a = a2; livePut(u, new Blob([a2])); } else holes = true; } /* holes show the plain map through them, never land, and the picture is replaced shortly */
      c.g = {x0: c.x0, y1: c.y1, dx: (c.x1 - c.x0) / gw, dy: (c.y1 - c.y0) / gh, w: gw, h: gh, a}; im = contourPic(c.g, pw, Math.round(pw * H / W)); dGrid = c.g; if (holes) setTimeout(() => { const i = charts.indexOf(c); if (i >= 0) { charts.splice(i, 1); paint(); } }, 15000); } else im = await createImageBitmap(blob); stop(); if (chartCtl[b] !== ctl) return; c.im = im; charts.push(c); if (charts.length > 5) { const o = charts.shift(); if (o.im.close) o.im.close(); else o.im.width = 0; } chartCtl[b] = null; done(); paint(); return; } catch (_) {}
  clearTimeout(t); if (chartCtl[b] === ctl) { chartCtl[b] = null; done(b.startsWith('photo|') ? 'The satellite photo is not coming. Trying again' : 'NOAA is not sending the chart. Trying again'); setTimeout(paint, 4000); } /* nothing came: look again shortly instead of leaving the chart missing until the map is next touched */
}
let viewTried = false, viewT = 0;
let cells = [], refit = false, seen = '', placing = null;
let unapWas = '', unapList = []; const unapproved = () => { const key = rev + '|' + items.size; if (key !== unapWas) { unapWas = key; unapList = waiting().filter(e => e.type === 'fish'); } return unapList; }, nowhere = () => entries().filter(e => e.type === 'fish' && e.status === 'approved' && e.lat == null);
let keyWas = '', keyFor = '', heatCv = null; const setKey = h => { if (h !== keyWas) $('key').innerHTML = keyWas = h; }; /* the page is only touched when the words change, not on every frame */
function render() {
  if (view !== 'map') return;
  const r = {width: cv.clientWidth, height: cv.clientHeight}, dp = DP = Math.min(2, devicePixelRatio || 1); if (!r.width) return; /* the canvas's own size: unlike its on-screen box, this ignores the slide and stretch used while moving */
  if (cv.style.transform) cv.style.transform = '';
  const first = !W; W = r.width; H = r.height; if (cv.width !== Math.round(W * dp) || cv.height !== Math.round(H * dp)) { cv.width = Math.round(W * dp); cv.height = Math.round(H * dp); }
  if (!cam && !viewTried) { viewTried = true; if (!onlyTrip && !placing && !PREVIEW) try { const v = JSON.parse(lsGet('mapview')); if (v && [v.x, v.y, v.s].every(Number.isFinite) && v.s >= 30 && v.s <= 60000 && Math.abs(v.y) < 85) { cam = {x: v.x, y: v.y, s: v.s}; refit = false; } } catch (_) {} } /* the map opens where it was left, so the pictures kept on the phone for that water show at once */
  if (first || !cam || refit) { if (!(first && cam && !refit)) fit(); refit = false; } pal = pal || colors(); cx.setTransform(dp, 0, 0, dp, 0, 0); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'low'; const ch = chartOn();
  cx.fillStyle = pal.shallow; cx.fillRect(0, 0, W, H);
  geoDraw(geo.d200, pal.shelf, pal.line); geoDraw(geo.d1000, pal.deep, pal.line);
  const st = cfg(), under = !ch || baseMap() === 'land' || baseMap() === 'contour'; /* with land-only, the layer goes under NOAA's land at full strength; over a full chart it goes on top, see-through */
  const sea = layer !== 'wind'; /* waves, current and water temp belong to the water, so their arrows go under the land too. Wind blows over land, so its arrows go on top. */
  if (layer && under) drawLayer(0, sea ? 0 : 1);
  const x0 = cam.x - W / 2 / cam.s, x1 = cam.x + W / 2 / cam.s, y0 = iy(cam.y - H / 2 / cam.s), y1 = iy(cam.y + H / 2 / cam.s);
  const step = [5, 2, 1, .5, .25, 1 / 6, 1 / 12, 1 / 60, 1 / 120].find(s => s * cam.s < 170) || 1 / 120; cx.globalAlpha = st.nogrid ? 0 : .55; cx.beginPath();
  for (let v = Math.ceil(x0 / step) * step; v < x1; v += step) { cx.moveTo(X(v), 0); cx.lineTo(X(v), H); } for (let v = Math.ceil(y0 / step) * step; v < y1; v += step) { cx.moveTo(0, Y(v)); cx.lineTo(W, Y(v)); } cx.stroke(); cx.globalAlpha = 1;
  geoDraw(geo.land, pal.land, pal.coast);
  if (ch) { drawChart(); if (layer && !under) { drawLayer(1, sea ? 0 : 1); if (sea || !st.noshade) drawChart('land'); } } /* over a full chart the color is see-through, then NOAA's own land goes back on top of it, exact to the charted shoreline */
  if (layer && !sea) drawLayer(!under, 2);
  if (layer) { const k = [layer, lay && (lay.g ? lay.g.t + '|' + lay.src + '|' + lay.lo + '|' + lay.hi : lay.wait ? 'w' : 'f'), st.noshade, st.noarrows, navigator.onLine, onlyTrip, limitWait].join(); if (k !== keyFor) { keyFor = k; setKey(layKey()); } } else if (keyFor = '', st.nofish) setKey('Your fish are hidden. Layers turns them back on'); else if (mode === 'heat') heat(); else { keyWas = ''; rate(); } /* a layer replaces the fish shading, and the fish show as dots */
  if (onlyTrip) { const t = items.get(onlyTrip); if (t && t.track) { cx.beginPath(); t.track.forEach((p, i) => i ? cx.lineTo(X(p[2]), Y(p[1])) : cx.moveTo(X(p[2]), Y(p[1]))); cx.strokeStyle = pal.ink; cx.lineWidth = 1.5; cx.setLineDash([5, 4]); cx.stroke(); cx.setLineDash([]); } }
  if (lanesOn()) drawLanes(); drawAreas(); if (reefsOn()) drawReefs(); if (wrecksOn()) drawWrecks();
  if (!st.nofish) for (const e of unapproved()) { if (e.lat == null) continue; cx.beginPath(); cx.arc(X(e.lon), Y(e.lat), 8, 0, 7); cx.setLineDash([3, 3]); cx.strokeStyle = pal.ink; cx.lineWidth = 2; cx.stroke(); cx.setLineDash([]); }
  if (!st.nofish && (cam.s > 260 || onlyTrip || layer)) for (const e of shown) { const x = X(e.lon), y = Y(e.lat); if (x < -9 || y < -9 || x > W + 9 || y > H + 9) continue; cx.beginPath(); cx.arc(x, y, 5, 0, 7); cx.lineWidth = 2; cx.fillStyle = e.count > 0 ? pal.ink : pal.bg; cx.fill(); cx.strokeStyle = e.count > 0 ? pal.bg : pal.ink; cx.stroke(); }
  cx.font = '13px B612,Verdana,sans-serif'; cx.lineJoin = 'round'; const boxes = [[W - 64, 0, 64, 385], [0, 0, 250, 150], [0, H - 44, 250, 44]];
  const label = (n, la, lo, right, dot) => { const x = X(lo), y = Y(la), w = cx.measureText(n).width, bx = right ? x - w - 8 : x + 8; if (x < 0 || x > W || y < 0 || y > H || boxes.some(b => bx < b[0] + b[2] && bx + w > b[0] && y - 9 < b[1] + b[3] && y + 9 > b[1])) return; if (bx < 2 || bx + w > W - 2) return; boxes.push([bx, y - 9, w, 18]); cx.lineWidth = 3; cx.strokeStyle = pal.bg; cx.fillStyle = pal.ink; if (dot) { cx.beginPath(); cx.arc(x, y, 2.5, 0, 7); cx.fill(); } cx.strokeText(n, bx, y + 4); cx.fillText(n, bx, y + 4); };
  if (cam.s > 40) { const p = new Path2D(); for (const s of spots()) { const x = X(s.lon), y = Y(s.lat); if (x < -9 || y < -9 || x > W + 9 || y > H + 9) continue; p.moveTo(x, y - 5.5); p.lineTo(x + 5.5, y); p.lineTo(x, y + 5.5); p.lineTo(x - 5.5, y); p.closePath(); } cx.strokeStyle = EDGE; cx.lineWidth = 2.4; cx.stroke(p); cx.fillStyle = MARK; cx.fill(p); } /* your own spots: a white diamond, drawn whether or not its name fits, so every one can be seen and tapped */
  if (cam.s > 90 && !st.nonames) for (const s of spots()) label(s.name, s.lat, s.lon); if (reefsOn() && !st.nonames) reefNames(label); if (groundsOn()) drawGrounds(st.nonames ? null : label); if (lanesOn() && !st.nonames && cam.s > 250) for (const g of LANES.g) if (g[1] && (g[0] === 3 || g[0] === 5)) label(g[1], (g.box[0] + g.box[1]) / 2, (g.box[2] + g.box[3]) / 2); if (cam.s > 35 && !ch && !st.nonames) NAMES.forEach(n => label(...n));
  if (picked) { const x = X(picked.lon), y = Y(picked.lat), thing = picked.wreck || picked.reef || picked.mine || picked.ground; cx.beginPath(); if (thing) { cx.arc(x, y, 14, 0, 7); } else for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { cx.moveTo(x + a * 6, y + b * 6); cx.lineTo(x + a * 15, y + b * 15); } cx.lineCap = 'round'; cx.strokeStyle = EDGE; cx.lineWidth = thing ? 6 : 4.5; cx.stroke(); cx.strokeStyle = MARK; cx.lineWidth = thing ? 3 : 1.8; cx.stroke(); cx.lineCap = 'butt';
    if (thing) { if (picked.wreck || picked.ship) wreckMark(cx, x, y, 1.35); else { cx.beginPath(); if (picked.mine) { cx.moveTo(x, y - 6.5); cx.lineTo(x + 6.5, y); cx.lineTo(x, y + 6.5); cx.lineTo(x - 6.5, y); cx.closePath(); } else cx.arc(x, y, 4, 0, 7); } if (picked.wreck || picked.ship) { cx.lineCap = 'round'; cx.strokeStyle = EDGE; cx.lineWidth = 5.5; cx.stroke(); cx.strokeStyle = MARK; cx.lineWidth = 2.4; cx.stroke(); cx.lineCap = 'butt'; } else { cx.fillStyle = MARK; cx.fill(); cx.strokeStyle = EDGE; cx.lineWidth = 2; cx.stroke(); } } /* a tapped wreck, rock pile, reef piece or spot of yours: a white ring round it and the mark itself drawn heavier */
    else { cx.beginPath(); cx.arc(x, y, 2.6, 0, 7); cx.fillStyle = MARK; cx.fill(); cx.strokeStyle = EDGE; cx.lineWidth = 1.2; cx.stroke(); } } /* the picked point: a dot at the exact place, with cross hairs that leave it uncovered */
  if (measure && measure.length < 2) { const t = measure.length ? 'Tap where to measure to' : 'Tap a start point. Taps land on spots, wrecks and grounds'; cx.font = '700 14px B612,Verdana,sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 4; cx.strokeStyle = EDGE; cx.fillStyle = MARK; cx.strokeText(t, W / 2, H - 58); cx.fillText(t, W / 2, H - 58); cx.textAlign = 'start'; cx.font = '13px B612,Verdana,sans-serif'; } /* what to do next is written on the map itself: a message box over the map would catch the very tap it asks for */
  if (measure && measure.length) { /* the measured line: each leg with its length in nautical miles and its true bearing, and the total once there is more than one leg */
    cx.beginPath(); measure.forEach((p, i) => i ? cx.lineTo(X(p.lon), Y(p.lat)) : cx.moveTo(X(p.lon), Y(p.lat))); cx.lineJoin = 'round'; cx.strokeStyle = EDGE; cx.lineWidth = 5; cx.stroke(); cx.strokeStyle = MARK; cx.lineWidth = 2.2; cx.stroke();
    for (const p of measure) { cx.beginPath(); cx.arc(X(p.lon), Y(p.lat), 4.5, 0, 7); cx.fillStyle = MARK; cx.fill(); cx.strokeStyle = EDGE; cx.lineWidth = 2; cx.stroke(); }
    const say = (t, x, y) => { cx.font = '700 14px B612,Verdana,sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 4; cx.strokeStyle = EDGE; cx.fillStyle = MARK; cx.strokeText(t, x, y); cx.fillText(t, x, y); cx.textAlign = 'start'; cx.font = '13px B612,Verdana,sans-serif'; }; let sum = 0;
    for (let i = 1; i < measure.length; i++) { const a = measure[i - 1], b = measure[i], d = L.nm(a.lat, a.lon, b.lat, b.lon); sum += d; say(nmSay(d) + ', ' + String(Math.round((Math.atan2((b.lon - a.lon) * Math.cos((a.lat + b.lat) / 2 * Math.PI / 180), b.lat - a.lat) * 180 / Math.PI + 360) % 360)).padStart(3, '0') + '°', (X(a.lon) + X(b.lon)) / 2, (Y(a.lat) + Y(b.lat)) / 2 - 9); }
    if (measure.length > 2) { const e = measure[measure.length - 1]; say('Total ' + nmSay(sum), X(e.lon), Y(e.lat) + 24); } }
  if (fix && Date.now() - fix.t < 12e4) { const x = X(fix.lon), y = Y(fix.lat), r = fix.acc / (111320 * Math.cos(fix.lat * Math.PI / 180)) * cam.s; if (x > -20 && y > -20 && x < W + 20 && y < H + 20) { if (r > 9 && r < W) { cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.globalAlpha = .16; cx.fillStyle = ME; cx.fill(); cx.globalAlpha = 1; } cx.beginPath(); cx.arc(x, y, 6.5, 0, 7); cx.fillStyle = ME; cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 2.5; cx.stroke(); } } /* where the phone is, with a pale ring as wide as the GPS is unsure */
  drawn = {x: cam.x, y: cam.y, s: cam.s, w: W, h: H}; probe();
  clearTimeout(viewT); if (!onlyTrip && !placing && !PREVIEW) viewT = setTimeout(() => { try { localStorage.setItem('mapview', JSON.stringify({x: +cam.x.toFixed(5), y: +cam.y.toFixed(5), s: +cam.s.toFixed(2)})); } catch (_) {} }, 900);
  if (layer && !onlyTrip) fcWatch(); if (layer === 'temp' || layer === 'chl') { clearTimeout(fitT); fitT = setTimeout(tempFit, 220); }
}
function heat() {
  setKey(shown.length ? 'Fewer<i></i>More fish' : 'No fish match these filters'); if (!shown.length) return;
  const q = 4, w = Math.ceil(W / q), h = Math.ceil(H / q), d = new Float32Array(w * h), R = 5; let mx = 0; /* each catch colors about 20 points of screen around it */
  for (const e of shown) { const x = X(e.lon) / q, y = Y(e.lat) / q; if (x < -R || y < -R || x > w + R || y > h + R) continue; const k = L.weight(e, f); for (let j = Math.max(0, Math.floor(y - R)); j <= Math.min(h - 1, y + R); j++) for (let i = Math.max(0, Math.floor(x - R)); i <= Math.min(w - 1, x + R); i++) { const z = 1 - ((i - x) * (i - x) + (j - y) * (j - y)) / (R * R); if (z > 0) mx = Math.max(mx, d[j * w + i] += k * z * z); } }
  const im = new ImageData(w, h); for (let i = 0; i < d.length; i++) if (d[i] > 0) { const v = Math.sqrt(d[i] / mx), c = Math.min(255, v * 255 | 0) * 4; im.data[i * 4] = pal.ramp[c]; im.data[i * 4 + 1] = pal.ramp[c + 1]; im.data[i * 4 + 2] = pal.ramp[c + 2]; im.data[i * 4 + 3] = Math.min(150, v * 520); } /* see-through even at its strongest, so the chart underneath stays readable */
  const o = heatCv || (heatCv = document.createElement('canvas')); if (o.width !== w || o.height !== h) { o.width = w; o.height = h; } o.getContext('2d').putImageData(im, 0, 0); cx.drawImage(o, 0, 0, w * q, h * q); /* one small picture reused and stretched plainly: careful blending on every frame made zooming crawl on a phone */
}
/* fish per hour: time in each square comes from the track, slow trips included */
function rate() {
  const Z = cam.s > 700 ? .02 : cam.s > 200 ? .05 : .1, g = new Map(), at = (la, lo) => { const a = Math.floor(la / Z), b = Math.floor(lo / Z), k = a + '|' + b; if (!g.has(k)) g.set(k, {a, b, h: 0, n: 0}); return g.get(k); };
  for (const s of sel.st) { const tr = (s.trip.track || []).filter(p => p[0] >= s.start && p[0] <= s.end); if (tr.length > 1) { const a = s.hours / tr.length; tr.forEach(p => at(p[1], p[2]).h += a); } else if (s.entry.lat != null) at(s.entry.lat, s.entry.lon).h += s.hours; }
  for (const e of shown) at(e.lat, e.lon).n += L.weight(e, f);
  cells = [...g.values()].filter(c => c.h >= .5); const mx = Math.max(.01, ...cells.map(c => c.n / c.h));
  for (const c of cells) { const v = c.n / c.h / mx, x = X(c.b * Z), y = Y((c.a + 1) * Z), w = Z * cam.s, h = Y(c.a * Z) - y; if (c.n) { const i = Math.round(Math.sqrt(v) * 255) * 4; cx.fillStyle = `rgb(${pal.ramp[i]},${pal.ramp[i + 1]},${pal.ramp[i + 2]})`; cx.fillRect(x + .5, y + .5, Math.max(2, w - 1), Math.max(2, h - 1)); } else { cx.strokeStyle = pal.soft; cx.lineWidth = 1; cx.strokeRect(x + 1.5, y + 1.5, Math.max(1, w - 3), Math.max(1, h - 3)); } }
  $('key').innerHTML = cells.length ? '0<i></i>' + mx.toFixed(1) + ' fish an hour. Empty square: tried, none' : 'Not enough time logged here';
}
let sel = {st: [], fish: []};
const mid = a => { a = a.filter(v => v != null).sort((x, y) => x - y); if (a.length < 4) return null; const q = z => a[Math.round((a.length - 1) * z)]; return [q(.25), q(.75)]; };
/* ---------- typical conditions: what weather records say is usual for this water at this time of year ---------- */
/* Not from the log. Ten years of daily wind, the wave model's daily highest waves (it goes back to late 2021), and NOAA's monthly satellite water temp, at the middle of the catches on the map (or the middle of the map), to the nearest quarter degree. Fetched once for each place and kept on the phone. */
const climMem = new Map(); let climBusy = '', ownRows = [];
function climPoint() { const ps = shown.filter(e => e.lat != null), mid2 = a => a.sort((x, y) => x - y)[a.length >> 1], q = v => Math.round(v * 4) / 4; return ps.length ? {la: q(mid2(ps.map(e => e.lat))), lo: q(mid2(ps.map(e => e.lon)))} : cam ? {la: q(iy(cam.y)), lo: q(cam.x)} : null; }
function climGet(p) {
  const key = 'clim|' + p.la + '|' + p.lo, m = climMem.get(key); if (m && !(m.fail && Date.now() - m.fail > 6e4)) return m;
  try { const o = JSON.parse(localStorage.getItem(key)); if (o && o.v === 1) { climMem.set(key, o); return o; } } catch (_) {}
  if (!climBusy && navigator.onLine && !PREVIEW) { climBusy = key; (async () => {
    const y1 = new Date().getFullYear() - 1, y0 = y1 - 9, q = `latitude=${p.la}&longitude=${p.lo}&start_date=${y0}-01-01&end_date=${y1}-12-31&timezone=GMT&daily=`, long = u => { const c = new AbortController(), t = setTimeout(() => c.abort(), 60000); return fetch(u, {signal: c.signal}).then(r => r.ok ? r.json() : null, () => null).finally(() => clearTimeout(t)); };
    const [air, sea, sst] = await Promise.all([long('https://archive-api.open-meteo.com/v1/archive?' + q + 'wind_speed_10m_mean,wind_speed_10m_max,wind_direction_10m_dominant&wind_speed_unit=kn'), allow(1, 120).then(() => long('https://marine-api.open-meteo.com/v1/marine?' + q.replace('start_date=' + y0, 'start_date=' + (y1 - 3)) + 'wave_height_max')) /* four years of waves, not ten: the wave service counts every fortnight asked for against the day's allowance */, long('erddap/griddap/jplMURSST41mday.json?' + encodeURIComponent(`sst[(${y0}-01-16):1:(${y1}-12-16)][(${p.la})][(${p.lo})]`))]);
    const c = air || sea || sst ? Object.assign({v: 1, at: Date.now(), got: [air ? 1 : 0, sea ? 1 : 0, sst ? 1 : 0]}, L.clim(air, sea, sst)) : {fail: Date.now()};
    climMem.set(key, c); if (air && sea && sst) try { localStorage.setItem(key, JSON.stringify(c)); } catch (_) {} /* kept for good only when all three answered; otherwise it asks again next time */
    climBusy = ''; if (view === 'map') drawCond();
  })(); }
  return null;
}
function drawCond() {
  const p = climPoint(), ms = f.months.length ? f.months.slice().sort((a, b) => a - b) : [new Date().getMonth()], c = p && climGet(p), own = ownRows.length ? '<h3>From your log</h3><dl>' + ownRows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('') + '</dl>' : '';
  if (!p) { $('cond').innerHTML = own; return; }
  const where = L.ddm(p.la, 1).replace(/\.000'/, "'") + ', ' + L.ddm(p.lo, 0).replace(/\.000'/, "'"), head = `<h2>Typical conditions</h2>`;
  if (!c || c.fail) { $('cond').innerHTML = head + `<p>${c ? 'The weather records could not be reached. It will try again.' : PREVIEW ? 'This works in the installed app, not in this preview.' : navigator.onLine ? 'Getting the weather records. This takes up to half a minute the first time for each area.' : 'Needs a connection the first time for each area.'}</p>` + own; return; }
  const pick = k => ms.map(i => c.months[i][k]).filter(v => v != null), avg = k => { const v = pick(k); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : null; }, lo = pick('tLo'), hi = pick('tHi'), top = ms.length === 1 ? c.months[ms[0]] : null, yrs = k => c.span[k] ? c.span[k][0] + ' to ' + c.span[k][1] : '';
  const rows = [['Water temp', avg('temp') != null ? avg('temp') + '°F average, ' + Math.min(...lo) + ' to ' + Math.max(...hi) + ' between years' : null, 'NOAA satellite monthly averages, ' + yrs('sst')], ['Wind', avg('wind') != null ? avg('wind') + ' kt average, ' + avg('peak') + ' kt at the day\'s strongest' : null, 'weather records, ' + yrs('air')], ['Wind direction', top && top.dir ? 'From the ' + top.dir + ' most often, ' + top.dirPct + '% of days' : null, ''], ['Waves', avg('wave') != null ? avg('wave') + ' ft at the day\'s highest, on average' : null, 'wave model, ' + yrs('sea')]];
  $('cond').innerHTML = head + '<dl>' + rows.map(r => `<dt>${r[0]}</dt><dd>${r[1] ? esc(r[1]) + (r[2] ? `<br><small>${esc(r[2])}</small>` : '') : r[0] === 'Wind direction' ? 'Pick one month to see this' : 'No records for this spot'}</dd>`).join('') + '</dl>' + (c.got && c.got.includes(0) ? '<p>Part of the records did not load. It will try again next time.</p>' : '') + own;
}
/* Places to choose by name for where a catch happened: your own spots first, then public ones. Wrecks NOAA charts name, the ships on New Jersey's artificial reefs, named fishing grounds, and the other places New Jersey's survey of fishing grounds names. Each is listed as its name and what it is, so two places with one name can be told apart. */
let placeMap = new Map(), placeKey = '';
function placeNames() {
  const sp = spots(), key = rev + '|' + sp.length; if (key === placeKey) return placeMap; placeKey = key; const m = placeMap = new Map(), add = (la, lo, n, kind) => { let v = n + ' · ' + kind; for (let i = 2; m.has(v); i++) v = n + ' · ' + kind + ' (' + i + ')'; m.set(v, [la, lo, n]); };
  for (const s of sp.slice().sort((a, b) => a.name.localeCompare(b.name))) add(s.lat, s.lon, s.name, 'my spot');
  for (const w of WRECKS) if (w[3]) add(w[0], w[1], w[3], 'wreck, NOAA chart');
  for (const g of window.NAMED || []) add(g[0], g[1], g[2], g[3] ? 'wreck, NOAA chart' : 'NJ fishing grounds survey');
  for (const g of GROUNDS) add(g[0], g[1], g[2], g[3] < 0 ? 'NOAA chart' : 'fishing ground');
  for (const s of REEFS.sites) for (let i = 0; i < s.p.length; i += 7) if (s.p[i + 2] === 6 && REEFS.str[s.p[i + 4]]) add(+(s.la0 + s.p[i] / 1e5).toFixed(5), +(s.lo0 + s.p[i + 1] / 1e5).toFixed(5), REEFS.str[s.p[i + 4]], s.n + ' Reef');
  return m; }
const placeDl = () => `<datalist id="placeDl">${[...placeNames().keys()].map(v => `<option value="${esc(v)}"></option>`).join('')}</datalist>`;
function placeFind(v) { /* the listed place typed or chosen; or, typed part way, the only place whose name starts that way */
  v = String(v || '').trim(); if (!v) return null; const m = placeNames(); if (m.has(v)) return m.get(v); const q = v.toLowerCase(), hit = [...m].filter(([k, g]) => g[2].toLowerCase() === q), part = hit.length ? hit : [...m].filter(([k]) => k.toLowerCase().startsWith(q)); return part.length === 1 ? part[0][1] : part.length > 1 ? 2 : null; }
const placeNo = g => g === 2 ? 'More than one place has that name. Choose one from the list' : 'No place by that name. Choose one from the list as you type';
function placeList() { return `<label>Or choose a place by name<input id="placeSpot" list="placeDl" autocomplete="off" placeholder="Start typing a spot, wreck, reef or ground"></label>${placeDl()}`; }
function drawMap() {
  const es = entries().filter(e => e.type === 'fish' && e.status === 'approved'), sp = {}; es.forEach(e => { if (e.species) sp[e.species] = (sp[e.species] || 0) + (e.count || 0) + (e.lost || 0); });
  const names = Object.keys(sp).sort((a, b) => sp[b] - sp[a]), yrs = [...new Set(es.map(e => new Date(e.t).getFullYear()))].sort();
  $('f-species').innerHTML = opt([['', 'All species'], ...names.map(n => [n, n])], f.species); $('f-year').innerHTML = opt([['', 'All years'], ...yrs.map(y => [String(y), String(y)])], f.year);
  $('f-mode').innerHTML = opt([['', 'All kinds'], ...Object.entries(L.MODES)], f.mode); $('f-dir').innerHTML = opt([['', 'Any direction'], ...['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].map(d => [d, d])], f.dir); $('f-tide').innerHTML = opt([['', 'Any tide'], ...Object.entries(L.TIDES)], f.tide); $('f-result').value = f.result;
  $('monthRow').innerHTML = MON.map((m, i) => `<button type="button" data-mo="${i}" aria-label="${m}" aria-pressed="${f.months.includes(i)}">${m[0]}</button>`).join('');
  $('fcBar').hidden = !slideOn(); $('chart').classList.toggle('fc', slideOn()); dayUi(); drawMenu();
  sel = select(); shown = sel.fish;
  const n = shown.reduce((a, e) => a + L.weight(e, f), 0), landed = shown.reduce((a, e) => a + (e.count || 0), 0), tr = new Set(shown.map(e => e.tripId)).size, hrs = sel.st.reduce((a, s) => a + s.hours, 0), one = onlyTrip && items.get(onlyTrip);
  $('mapTitle').textContent = n ? `${n} ${f.species ? f.species.toLowerCase() : 'fish'}${f.result ? ' ' + f.result : ''} ${one ? 'on ' + tname(one) : 'on ' + plural(tr, 'trip')}` : es.length ? 'No fish match' : 'No approved fish yet';
  const k = ['mode', 'year', 'dir', 'tide', 'q', 't0', 't1', 'd0', 'd1', 'wave', 'wind'].filter(x => f[x] !== '' && f[x] != null).length; $('fCount').textContent = k ? ` (${k} on)` : ''; $('clearF').hidden = !(k || f.months.length || f.species || f.result || onlyTrip);
  const R = (a, u) => a ? a[0] === a[1] ? a[0] + u : a[0] + ' to ' + a[1] + u : null;
  ownRows = [['Depth fished', R(mid(shown.map(e => e.waterDepth ?? e.stopDepth)), ' ft')], ['Time fished', hrs && !f.species && !f.q && !f.result ? hrs.toFixed(0) + ' hours, ' + (n / hrs).toFixed(1) + ' fish an hour' : hrs ? hrs.toFixed(0) + ' hours in these conditions' : null]].filter(r => r[1]);
  drawCond();
  const un = unapproved().length, no = nowhere(), key = entries().filter(e => e.type === 'fish' && !e.sample && e.lat != null).map(e => e.id).sort().join(); if (key !== seen) { if (key && (seen || viewTried || !lsGet('mapview') || onlyTrip)) refit = true; seen = key; }
  $('mapNote').innerHTML = placing ? `<div class="card"><b>Tap where this happened</b><p>${esc(headline(placing))}, ${clock(placing.t)}. Zoom in first if you need to. A tap close to a spot or wreck lands on it.</p>${placeList()}<button type="button" data-a="unplace">Cancel</button></div>` : (un ? `<div class="note"><span>${plural(un, 'fish entry', 'fish entries')} not approved yet, shown as dashed circles</span><button type="button" data-a="toreview">Review</button></div>` : '') + (no.length ? `<div class="note"><span>${plural(no.length, 'fish entry', 'fish entries')} with no location, so not on the map</span><button type="button" data-a="place1">Place</button></div>` : '');
  drawSpots(); drawHits(); paint();
}
/* ---------- My Spots: wind, waves, water temp and tide at each saved spot ---------- */
/* One small request covers every spot. The last answer is kept on the phone (it is a forecast, not part of the log) so it can still be read with no service, marked with when it was fetched. */
let spotData = null, spotBusy = false, spotHold = 0; try { spotData = JSON.parse(localStorage.getItem('spotfc')); } catch (_) {}
const spotKey = s => s.lat.toFixed(3) + ',' + s.lon.toFixed(3);
async function spotFc(loud) {
  const sp = spots().slice(0, 40); if (!sp.length || spotBusy) return; if (PREVIEW || !navigator.onLine) { if (loud) toast(PREVIEW ? 'This works in the installed app, not in this preview' : 'The forecast needs a connection'); return; }
  spotBusy = true; drawSpots();
  try {
    const q = `latitude=${sp.map(s => s.lat.toFixed(3))}&longitude=${sp.map(s => s.lon.toFixed(3))}&timeformat=unixtime&timezone=GMT&forecast_days=8&hourly=`;
    await allow(1, sp.length); await allow(0, sp.length);
    const [sea, air] = (await Promise.all([jget('https://marine-api.open-meteo.com/v1/marine?' + q + 'wave_height,wave_direction,sea_surface_temperature,sea_level_height_msl'), jget('https://api.open-meteo.com/v1/forecast?' + q + 'wind_speed_10m,wind_direction_10m,wind_gusts_10m&wind_speed_unit=kn')])).map(r => [].concat(r));
    const now = Date.now(), rows = {}, n1 = v => v == null ? null : Math.round(v * 10) / 10;
    sp.forEach((s, p) => { const m = sea[p].hourly, w = air[p].hourly, r = {T: [], wind: [], gust: [], dir: [], wave: [], wdir: [], sst: [], turns: L.turns(sea[p], now, 12)};
      for (let i = Math.max(0, m.time.findLastIndex(t => t * 1000 <= now)); i < m.time.length; i += 3) { const j = w.time.indexOf(m.time[i]), g = (o, k, x) => o && x >= 0 && o[k] ? o[k][x] : null;
        r.T.push(m.time[i] * 1000); r.wind.push(n1(g(w, 'wind_speed_10m', j))); r.gust.push(n1(g(w, 'wind_gusts_10m', j))); r.dir.push(g(w, 'wind_direction_10m', j)); r.wave.push(m.wave_height[i] == null ? null : n1(m.wave_height[i] * 3.28084)); r.wdir.push(m.wave_direction[i]); r.sst.push(m.sea_surface_temperature[i] == null ? null : n1(m.sea_surface_temperature[i] * 1.8 + 32)); }
      rows[spotKey(s)] = r; });
    spotData = {at: now, rows}; try { localStorage.setItem('spotfc', JSON.stringify(spotData)); } catch (_) {}
  } catch (x) { spotHold = Date.now() + 6e5; if (loud) toast(x === 429 ? 'The weather service is busy. Try again in a few minutes.' : 'The forecast did not load. Try again in a minute.'); }
  spotBusy = false; drawSpots();
}
function buildSpots() {
  const sp = spots().slice(0, 40), d = spotData, now = Date.now(), wk = t => wkHour(t), v = (x, u) => x == null ? 'none' : x + u;
  const cards = sp.map(s => { const r = d && d.rows[spotKey(s)], i = r ? r.T.findIndex(t => t > now - 54e5) : -1, head = `<div class="row wrap"><b>${esc(s.name)}</b><small>${L.ddm(s.lat, 1)}, ${L.ddm(s.lon, 0)}</small></div>`, btns = `<div class="row wrap"><button type="button" data-a="spotgo" data-la="${s.lat}" data-lo="${s.lon}">Show on map</button>${s.id ? `<button type="button" data-a="spotdel" data-s="${esc(s.id)}">Remove</button>` : ''}</div>`;
    if (i < 0) return `<div class="sp">${head}<p>${r ? 'That forecast has run out. Update it when you have a connection.' : spotBusy ? 'Getting the forecast' : 'No forecast yet'}</p>${btns}</div>`;
    const tide = r.turns.filter(x => x.at > now).slice(0, 4).map(x => x.k + ' about ' + clock(x.at) + (new Date(x.at).toDateString() === new Date(now).toDateString() ? '' : ' ' + new Date(x.at).toLocaleDateString([], {weekday: 'short'}))).join(', '), ix = []; for (let k = i; k < r.T.length; k += 2) ix.push(k);
    const line = [['Wind', r.wind[i] == null ? null : r.wind[i] + ' kt from ' + L.compass(r.dir[i]) + (r.gust[i] != null ? ', gusts ' + r.gust[i] : '')], ['Waves', r.wave[i] == null ? null : r.wave[i] + ' ft from ' + L.compass(r.wdir[i])], ['Water', r.sst[i] == null ? null : r.sst[i] + '°F'], ['Tide', tide || null]];
    return `<div class="sp">${head}<dl>${line.map(x => `<dt>${x[0]}</dt><dd>${x[1] || 'none from the model here'}</dd>`).join('')}</dl><div class="scroll"><table class="fct"><tr><th></th>${ix.map(k => '<th scope="col">' + wk(r.T[k]) + '</th>').join('')}</tr><tr><th scope="row">Wind kt</th>${ix.map(k => '<td>' + (r.wind[k] == null ? 'none' : Math.round(r.wind[k]) + ' ' + L.compass(r.dir[k])) + '</td>').join('')}</tr><tr><th scope="row">Waves ft</th>${ix.map(k => '<td>' + v(r.wave[k], '') + '</td>').join('')}</tr><tr><th scope="row">Water °F</th>${ix.map(k => '<td>' + v(r.sst[k], '') + '</td>').join('')}</tr></table></div>${btns}</div>`; }).join('');
  const when = d ? 'Forecast fetched ' + clock(d.at) + ' ' + day(d.at) + (now - d.at > 108e5 ? ', so it may be out of date' : '') + '.' : navigator.onLine ? '' : 'Needs a connection the first time.';
  $('spotsFc').innerHTML = `<h2>My Spots forecast</h2><p>Wind, waves, water temp and tide at each saved spot, from weather and ocean models. Wind and waves are where they come from. Tide times are the model's and can be half an hour off. ${when}</p><div class="row wrap">${sp.length ? `<button type="button" class="go" data-a="spotfc"${spotBusy ? ' disabled' : ''}>${spotBusy ? 'Getting the forecast' : d ? 'Update forecast' : 'Get forecast'}</button>` : ''}<button type="button" data-a="spotnew">Add a spot by coordinates</button></div>${sp.length ? cards : '<p>No spots saved yet. Tap the map and choose Save this point as a spot, or add one by its coordinates.</p>'}`;
}
let spotsDrawn = '';
function drawSpots() { /* the cards are a lot of page to rebuild, so only when a spot, the forecast or the clock (every 10 minutes) has changed */
  const sp = spots().slice(0, 40), d = spotData, now = Date.now(), key = [rev, items.size, d && d.at, spotBusy, navigator.onLine, Math.floor(now / 6e5)].join(); if (key !== spotsDrawn) { spotsDrawn = key; buildSpots(); }
  if (sp.length && !spotBusy && navigator.onLine && !PREVIEW && Date.now() > spotHold && (!d || now - d.at > 36e5 || sp.some(s => !d.rows[spotKey(s)]))) { spotHold = Date.now() + 6e5; spotFc(); } /* kept fresh by itself, at most once an hour */
}
function spotDlg(la, lo, name) { show(`<h2 id="dlgT">Save a spot</h2><label>Name<input id="sp-n" autocomplete="off" value="${esc(name || '')}"></label><label>Latitude<input id="sp-la" autocomplete="off" value="${la == null ? '' : esc(L.ddm(la, 1))}" placeholder="40° 06.150' N"></label><label>Longitude<input id="sp-lo" autocomplete="off" value="${lo == null ? '' : esc(L.ddm(lo, 0))}" placeholder="74° 01.860' W"></label><p>Degrees and minutes as on your plotter, or decimal degrees. With no letter, north and west are assumed.</p><div class="acts"><button type="button" class="go" data-a="spotput">Save spot</button><button type="button" data-a="close">Cancel</button></div>`); }
/* ---------- wrecks NOAA has charted, the same for everyone who uses the app ---------- */
const WRECKS = window.WRECKS || [], wrecksOn = () => !cfg().nowrecks && cam.s > 500;
/* ---------- New Jersey artificial reefs: each reef site's outline and every deployment in it, published by the state (reefs.js) ---------- */
const REEFS = window.REEFS || {types: [], str: [], sites: []}, reefsOn = () => !cfg().noreefs && cam.s > 60;
for (const s of REEFS.sites) { let a = 90, b = -90, c = 180, d = -180; const see = (la, lo) => { a = Math.min(a, la); b = Math.max(b, la); c = Math.min(c, lo); d = Math.max(d, lo); }; for (let i = 0; i < s.ring.length; i += 2) see(s.ring[i], s.ring[i + 1]); for (let i = 0; i < s.p.length; i += 7) see(s.la0 + s.p[i] / 1e5, s.lo0 + s.p[i + 1] / 1e5); s.box = [a, b, c, d]; }
const wreckMark = (p, x, y, z) => { p.moveTo(x - 7 * z, y); p.lineTo(x + 7 * z, y); for (const k of [-4, 0, 4]) { p.moveTo(x + k * z, y - (k ? 3 : 4.5) * z); p.lineTo(x + k * z, y + (k ? 3 : 4.5) * z); } }; /* the chart symbol for a wreck: a hull line with three cross strokes. p: the canvas or a path */
const reefAt = (s, i) => { const t = REEFS.types[s.p[i + 2]], n = REEFS.str[s.p[i + 4]], m = REEFS.str[s.p[i + 5]], y = s.p[i + 3], ft = s.p[i + 6]; return {lat: +(s.la0 + s.p[i] / 1e5).toFixed(5), lon: +(s.lo0 + s.p[i + 1] / 1e5).toFixed(5), ship: s.p[i + 2] === 6, reef: s.n, name: n || t, what: [m && m.toLowerCase() !== (n || t).toLowerCase() ? m : n ? t : '', ft && !/\d'/.test(m) ? ft + ' ft long' : '', y ? 'placed ' + y : ''].filter(Boolean).join(', ')}; };
const inRing = (r, la, lo) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i] > la) !== (r[j] > la) && lo < (r[j + 1] - r[i + 1]) * (la - r[i]) / (r[j] - r[i]) + r[i + 1]) c = !c; return c; }; /* r: latitude, longitude, latitude, longitude ... */
const reefSite = (la, lo) => REEFS.sites.find(s => la >= s.box[0] && la <= s.box[1] && lo >= s.box[2] && lo <= s.box[3] && inRing(s.ring, la, lo));
function drawReefs() { /* the site as a dashed outline; zoomed in, each deployment: a dot for rock, the wreck mark for a ship, a square for anything else */
  const x0 = cam.x - W / 2 / cam.s, x1 = cam.x + W / 2 / cam.s, la0 = iy(cam.y - H / 2 / cam.s), la1 = iy(cam.y + H / 2 / cam.s), pts = cam.s > 4000, r = cam.s > 15000 ? 3 : 2, dots = new Path2D(), marks = new Path2D();
  cx.setLineDash([5, 4]); cx.beginPath();
  for (const s of REEFS.sites) { if (s.box[3] < x0 || s.box[2] > x1 || s.box[1] < la0 || s.box[0] > la1) continue;
    for (let i = 0; i < s.ring.length; i += 2) i ? cx.lineTo(X(s.ring[i + 1]), Y(s.ring[i])) : cx.moveTo(X(s.ring[i + 1]), Y(s.ring[i])); cx.closePath(); if (!pts) continue;
    for (let i = 0; i < s.p.length; i += 7) { const lo = s.lo0 + s.p[i + 1] / 1e5; if (lo < x0 || lo > x1) continue; const x = X(lo), y = Y(s.la0 + s.p[i] / 1e5), t = s.p[i + 2]; if (y < -8 || y > H + 8) continue;
      if (t === 0) { dots.moveTo(x + r, y); dots.arc(x, y, r, 0, 7); } else if (t === 6) wreckMark(marks, x, y, 1); else dots.rect(x - r, y - r, r * 2, r * 2); } }
  cx.strokeStyle = EDGE; cx.lineWidth = 3.4; cx.stroke(); cx.strokeStyle = MARK; cx.lineWidth = 1.6; cx.stroke(); cx.setLineDash([]); if (!pts) return;
  cx.strokeStyle = EDGE; cx.lineWidth = 2.4; cx.stroke(dots); cx.fillStyle = MARK; cx.fill(dots);
  cx.lineCap = 'round'; cx.lineWidth = 4.5; cx.stroke(marks); cx.strokeStyle = MARK; cx.lineWidth = 1.7; cx.stroke(marks); cx.lineCap = 'butt';
}
function reefNames(label) { /* the site's name while it is small on screen; zoomed right in, the names of ships and memorial reefs */
  const x0 = cam.x - W / 2 / cam.s, x1 = cam.x + W / 2 / cam.s, la0 = iy(cam.y - H / 2 / cam.s), la1 = iy(cam.y + H / 2 / cam.s);
  for (const s of REEFS.sites) { if (s.box[3] < x0 || s.box[2] > x1 || s.box[1] < la0 || s.box[0] > la1) continue;
    if (cam.s > 150 && cam.s <= 9000) label(s.n + ' Reef', (s.box[0] + s.box[1]) / 2, (s.box[2] + s.box[3]) / 2);
    if (cam.s > 9000) { let n = 0; for (let i = 0; i < s.p.length && n < 40; i += 7) { if (!s.p[i + 4]) continue; const la = s.la0 + s.p[i] / 1e5, lo = s.lo0 + s.p[i + 1] / 1e5; if (lo < x0 || lo > x1 || la < la0 || la > la1) continue; n++; label(REEFS.str[s.p[i + 4]], la, lo); } } }
}
/* ---------- saved areas ---------- */
const areas = () => { if (!areaList) { try { areaList = JSON.parse(localStorage.getItem('areas')) || []; } catch (_) { areaList = []; } } return areaList; }, areasPut = a => { areaList = a; localStorage.setItem('areas', JSON.stringify(a)); };
function drawAreas() { /* a dashed box round each saved area, while it is neither tiny nor bigger than the screen */
  for (const a of areas()) { if (a.sector) continue; const x = X(a.box.x0), y = H / 2 + (cam.y - a.box.y1) * cam.s, w = (a.box.x1 - a.box.x0) * cam.s, h = (a.box.y1 - a.box.y0) * cam.s; if (w < 30 || x < -4 && y < -4 && x + w > W + 4 && y + h > H + 4) continue; cx.save(); cx.setLineDash([6, 5]); cx.lineWidth = 1.5; cx.strokeStyle = pal.mag; cx.strokeRect(x, y, w, h); cx.restore(); } }
const areaTiles = a => { const out = []; for (const b of a.kinds) for (let k = a.k0; k <= a.k1; k++) { const D = TILE / 2 ** k; for (let i = Math.floor(a.box.x0 / D); i <= Math.floor(a.box.x1 / D); i++) for (let j = Math.floor(a.box.y0 / D); j <= Math.floor(a.box.y1 / D); j++) out.push([b, k, i, j]); } return out; };
const areaKeys = a => a.keys || areaTiles(a).map(t => tkey(...t));
/* Sectors: a stretch of coast saved in one go, so nobody has to download the whole Atlantic. Each runs from the back bays out past the canyons or the offshore banks, so every charted wreck in it is covered. Detail is graded by depth: all the water to a middling zoom (step 11), water under 600 ft a step closer, and water under 130 ft (bays, inlets, the beach and the inshore lumps) to a close zoom. Only depths are saved (contours and the depth readout): they are small and never hang. deep: for a step, the deepest water worth keeping at it, in tenths of a meter. p is the outline as latitude, longitude pairs. */
const SECTORS = [
  {id: 'njss', name: 'New Jersey and Long Island south shore', say: 'Cape May to Montauk, from the back bays out past the canyons.', mb: 35, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [38.3, -75.1, 38.3, -71.0, 41.15, -71.0, 41.15, -71.8, 41.0, -72.0, 40.88, -72.6, 40.82, -73.4, 40.74, -73.75, 40.8, -73.9, 40.8, -75.1]},
  {id: 'liscc', name: 'Long Island Sound to Cape Cod', say: 'The Sound, Block Island, Narragansett and Buzzards Bays, the Vineyard, Nantucket and Cape Cod Bay, out past the canyons.', mb: 40, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [40.78, -73.95, 41.5, -73.95, 41.95, -71.6, 41.95, -71.0, 42.1, -70.75, 42.1, -69.3, 39.6, -69.0, 39.6, -71.0, 41.05, -71.0, 41.05, -71.85, 41.0, -72.0, 40.88, -72.6, 40.82, -73.4, 40.74, -73.75]},
  {id: 'gom', name: 'Gulf of Maine', say: 'Boston to Eastport: Stellwagen, Jeffreys Ledge, Cashes Ledge and the Maine coast.', mb: 50, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [42.1, -71.3, 42.1, -68.4, 43.4, -66.9, 44.95, -66.9, 45.2, -67.2, 45.0, -67.6, 44.75, -68.9, 44.1, -70.0, 43.2, -71.0, 42.5, -71.3]}
];
async function sectorSave(sec) {
  if (saving) return; if (!mapCache) return toast('This browser cannot keep maps'); if (!navigator.onLine) return toast('Saving a sector needs service');
  const me = saving = {stop: false}; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  let a = 90, b = -90, c = 180, d = -180; for (let i = 0; i < sec.p.length; i += 2) { a = Math.min(a, sec.p[i]); b = Math.max(b, sec.p[i]); c = Math.min(c, sec.p[i + 1]); d = Math.max(d, sec.p[i + 1]); }
  const box = {x0: c, x1: d, y0: my(a), y1: my(b)}, keys = [], rec = {id: sec.id, name: sec.name, sector: sec.id, kinds: ['contour'], keys, box, when: Date.now()}, note = () => areasPut(areas().filter(x => x.sector !== sec.id).concat(rec));
  const inside = (k, i, j) => { const D = TILE / 2 ** k; if ((i + 1) * D < box.x0 || i * D > box.x1 || (j + 1) * D < box.y0 || j * D > box.y1) return false; for (let u = 0; u <= 1; u += .25) for (let v = 0; v <= 1; v += .25) if (inRing(sec.p, iy((j + v) * D), (i + u) * D)) return true; for (let q = 0; q < sec.p.length; q += 2) { const y = my(sec.p[q]), x = sec.p[q + 1]; if (x >= i * D && x <= (i + 1) * D && y >= j * D && y <= (j + 1) * D) return true; } return false; }; /* a square counts if any of 25 points across it is inside the outline, or a corner of the outline is inside the square */
  const wanted = (q, k, di, dj) => { /* does this quarter of a square hold water worth a closer look? Any water, until the closer steps, which are kept only for water shallower than the sector's limit for that step */ const n = TG + 1, h = TG / 2, r0 = dj ? 0 : h, c0 = di ? h : 0, lim = sec.deep[k + 1] ? -sec.deep[k + 1] : -32767; for (let r = r0; r <= r0 + h; r++) for (let x = c0; x <= c0 + h; x++) { const v = q[r * n + x]; if (v < 0 && v >= lim) return true; } return false; };
  const data = async (k, i, j) => { const key = tkey('contour', k, i, j); if (have.has(key)) { try { const r = await mapCache.match(turl(key)); if (r) { const q = await depthRead(r); let zs = 0; for (let x = 0; x < q.length; x++) if (q[x] === 0) zs++; if (zs <= q.length * .03) return q; } } catch (_) {} } /* a saved square with holes in it is fetched afresh */ for (let t = 0; t < 4 && !me.stop && !full; t++) { try { return await tileFetch('contour', k, i, j, t); } catch (e) { if (e && e.name === 'QuotaExceededError') full = true; else await nap(300); } } return null; };
  let ok = 0, bad = 0, full = false, level = []; const say = m => { const el = $('ar-p'); if (el) el.textContent = m; };
  { const D = TILE / 2 ** sec.k0; for (let i = Math.floor(box.x0 / D); i <= Math.floor(box.x1 / D); i++) for (let j = Math.floor(box.y0 / D); j <= Math.floor(box.y1 / D); j++) if (inside(sec.k0, i, j)) level.push([i, j]); }
  note(); areaDlg();
  for (let k = sec.k0; k <= sec.k1 && level.length && !me.stop && !full; k++) { const next = [], todo = level.slice(), n = todo.length; let done = 0;
    const run = async () => { while (todo.length && !me.stop && !full) { const [i, j] = todo.shift(), q = await data(k, i, j); done++; if (!q) { bad++; continue; } ok++; keys.push(tkey('contour', k, i, j)); if (k < sec.k1) for (const [di, dj] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (wanted(q, k, di, dj) && inside(k + 1, i * 2 + di, j * 2 + dj)) next.push([i * 2 + di, j * 2 + dj]); say(`Saving: step ${k - sec.k0 + 1} of ${sec.k1 - sec.k0 + 1}, ${done} of ${n}. ${ok} pictures so far`); } };
    await Promise.all([run(), run(), run(), run()]); note(); level = next; }
  saving = null; rec.when = Date.now(); note(); const m = full ? 'The phone is out of room. Remove another saved map, then download this again' : me.stop ? 'Stopped part way. Download it again to fetch the rest' : bad ? `Saved, but ${bad} pictures did not arrive. Download it again to fetch them` : `Saved: ${sec.name}, ${ok} pictures`;
  if ($('ar-p')) areaDlg(m); toast(m); paint();
}
function areaPlan() { /* the water on screen, from two steps wider than this zoom to as close as about 360 pictures of each kind allow */
  const w = W / 2 / cam.s, h = H / 2 / cam.s, box = {x0: cam.x - w, x1: cam.x + w, y0: cam.y - h, y1: cam.y + h}, kv = Math.round(Math.log2(cam.s)), b = baseMap(), kinds = ['contour'].concat(['land', 'depth', 'full'].includes(b) ? [b] : []);
  const cnt = k => { const D = TILE / 2 ** k; return (Math.floor(box.x1 / D) - Math.floor(box.x0 / D) + 1) * (Math.floor(box.y1 / D) - Math.floor(box.y0 / D) + 1); }; let k1 = kv - 2, n = 0;
  for (let k = kv - 2; k <= 16; k++) { const c = cnt(k); if (n + c > 360 && k > kv) break; n += c; k1 = k; }
  return {box, k0: kv - 2, k1, kinds, n: n * kinds.length, closer: 2 ** (k1 - kv) * 2.5 * 2 ** kv / cam.s, mb: Math.max(1, Math.round(n * (.075 + (kinds.length > 1 ? .2 : 0))))}; }
function areaDlg(note) { const p = cam && cam.s > 250 ? areaPlan() : null, list = areas(), kn = k => k.map(x => x === 'contour' ? 'depths and contours' : (BASES[x] || 'Full chart').toLowerCase()).join(', ');
  show(`<h2 id="dlgT">Maps saved on this phone</h2>${list.length ? list.map(a => `<div class="sp"><b>${esc(a.name)}</b><small>${esc(day(a.when))}. ${esc(kn(a.kinds))}</small><div class="row wrap"><button type="button" data-a="areago" data-s="${esc(a.id)}">Show on map</button><button type="button" data-a="areadel" data-s="${esc(a.id)}">Remove</button></div></div>`).join('') : '<p>Nothing saved yet.</p>'}
<h3>Download a sector</h3><p>A whole stretch of coast in one go: depths, contours and the depth readout, with no service. Do it on wifi and keep the app open until it is done.</p>${SECTORS.map(s => `<div class="sp"><b>${esc(s.name)}</b><small>${esc(s.say)}${s.mb ? ' About ' + s.mb + ' MB.' : ''}</small><div class="row wrap"><button type="button" data-a="sectorput" data-s="${s.id}"${saving ? ' disabled' : ''}>${list.some(a => a.sector === s.id) ? 'Download again' : 'Download'}</button></div></div>`).join('')}
<h3>Save the area on screen</h3>${p ? `<p>Keeps the ${esc(kn(p.kinds))} for all the water on the map right now, so it shows at once and works with no service. You can zoom in about ${Math.max(1, Math.round(p.closer))} times closer than this view before it goes soft, so frame a smaller area for finer detail. ${p.n} pictures, about ${p.mb} MB. Do it on wifi and keep the app open until it is done.</p><label>Name<input id="ar-n" autocomplete="off" maxlength="60" value="${esc('Area saved ' + day(Date.now()))}"></label>` : '<p>Zoom the map in to the water you fish, then come back here.</p>'}
<p id="ar-p" role="status">${esc(note || '')}</p><div class="acts">${p ? `<button type="button" class="go" data-a="areaput">Save this area</button>` : ''}${saving ? '<button type="button" data-a="areastop">Stop</button>' : ''}<button type="button" data-a="close">Done</button></div><p>Wind, waves, water temp and the satellite photo are not saved. Depths are survey figures and not for navigation. The phone can clear saved maps if it runs short of room.</p>`); }
async function areaSave(name) {
  if (saving) return; if (!mapCache) return toast('This browser cannot keep maps'); if (!navigator.onLine) return toast('Saving an area needs service');
  const p = areaPlan(), rec = {id: Date.now().toString(36), name, box: p.box, k0: p.k0, k1: p.k1, kinds: p.kinds, when: Date.now()}, me = saving = {stop: false}; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); /* ask the phone not to clear it */
  areasPut(areas().filter(a => a.name !== name).concat(rec)); /* recorded first, so a save that is cut short can be finished or removed */
  const jobs = areaTiles(rec).filter(t => !have.has(tkey(...t))), total = jobs.length, qd = jobs.filter(t => t[0] === 'contour'), qc = jobs.filter(t => t[0] !== 'contour'); let ok = 0, bad = 0, full = false;
  const say = m => { const el = $('ar-p'); if (el) el.textContent = m; }, tick = () => say(`Saving: ${ok + bad} of ${total}`); areaDlg(); tick();
  const run = async q => { while (q.length && !me.stop && !full) { const t = q.shift(); let got = false; for (let a = 0; a < 4 && !got && !me.stop && !full; a++) { try { await tileFetch(...t, a); got = true; } catch (e) { if (e && e.name === 'QuotaExceededError') full = true; else await nap(300); } } got ? ok++ : bad++; tick(); } };
  await Promise.all([run(qd), run(qd), run(qd), run(qd), run(qc), run(qc), run(qc)]); /* four at a time for depths, three for the chart */
  saving = null; const left = total - ok, m = full ? 'The phone is out of room. Remove another saved area, then save this one again' : me.stop ? `Stopped with ${left} pictures to go. Save this area again to fetch the rest` : left ? `Saved, but ${left} pictures did not arrive. Save this area again to fetch them` : `Saved: ${name}`;
  if ($('ar-p')) areaDlg(m); toast(m); paint();
}
/* Shipping lanes and work areas, from NOAA's electronic charts (lanes.js). Shipping: traffic lanes, the separation zones between them, precautionary areas, fairways, two-way routes and anchorages, in blue dashes. Work areas: dumping grounds, military firing areas and cable areas, in brown dots. Drawn here, so they cost no service and no waiting. */
const LANES = window.LANES || {kinds: [], g: []}, lanesOn = () => !cfg().nolanes && cam.s > 25;
for (const g of LANES.g) { let a = 90, b = -90, c = 180, d = -180; for (let i = 0; i < g[2].length; i += 2) { a = Math.min(a, g[2][i]); b = Math.max(b, g[2][i]); c = Math.min(c, g[2][i + 1]); d = Math.max(d, g[2][i + 1]); } g.box = [a, b, c, d]; }
const laneAt = (la, lo) => { let best = null; for (const g of LANES.g) if (la >= g.box[0] && la <= g.box[1] && lo >= g.box[2] && lo <= g.box[3] && inRing(g[2], la, lo) && (!best || g[0] < best[0])) best = g; return best; };
function drawLanes() {
  const x0 = cam.x - W / 2 / cam.s, x1 = cam.x + W / 2 / cam.s, la0 = iy(cam.y - H / 2 / cam.s), la1 = iy(cam.y + H / 2 / cam.s), ship = new Path2D(), sep = new Path2D(), work = new Path2D();
  for (const g of LANES.g) { const b = g.box; if (b[3] < x0 || b[2] > x1 || b[1] < la0 || b[0] > la1) continue; const p = g[0] === 1 ? sep : g[0] > 5 ? work : ship, r = g[2]; for (let i = 0; i < r.length; i += 2) i ? p.lineTo(X(r[i + 1]), Y(r[i])) : p.moveTo(X(r[i + 1]), Y(r[i])); p.closePath(); }
  cx.fillStyle = pal.lane; cx.globalAlpha = layer ? .1 : .2; cx.fill(sep); cx.globalAlpha = 1; /* the zone between two lanes is shaded, so the lanes either side read as a pair */
  cx.lineWidth = 1.5; cx.strokeStyle = pal.lane; cx.setLineDash([9, 5]); cx.stroke(ship); cx.strokeStyle = pal.work; cx.setLineDash([2, 4]); cx.lineCap = 'round'; cx.lineWidth = 1.8; cx.stroke(work); cx.lineCap = 'butt'; cx.setLineDash([]);
}
/* Named fishing grounds (grounds.js): a small dot and a name, nothing like the wreck mark. The grounds New Jersey's survey listed for tuna, sharks, billfish or bonito, and the banks, ledges and canyons NOAA charts name, show first; the rest of New Jersey's lumps and sloughs once zoomed in. */
const GROUNDS = window.GROUNDS || [], groundsOn = () => !cfg().nogrounds && cam.s > 120, groundSeen = g => g[3] < 0 || g[3] & 15 || cam.s > 500, FISHES = [[1, 'tuna'], [2, 'sharks'], [4, 'billfish'], [8, 'bonito and albacore'], [16, 'bluefish']];
function drawGrounds(label) {
  const x0 = cam.x - W / 2 / cam.s, x1 = cam.x + W / 2 / cam.s, p = new Path2D(), on = [];
  for (const g of GROUNDS) { if (g[1] < x0 || g[1] > x1 || !groundSeen(g)) continue; const x = X(g[1]), y = Y(g[0]); if (y < -8 || y > H + 8) continue; p.moveTo(x + 2.6, y); p.arc(x, y, 2.6, 0, 7); on.push(g); }
  cx.strokeStyle = EDGE; cx.lineWidth = 2.2; cx.stroke(p); cx.fillStyle = MARK; cx.fill(p); if (label) for (const g of on.sort((a, b) => (b[3] < 0 || b[3] & 15 ? 1 : 0) - (a[3] < 0 || a[3] & 15 ? 1 : 0))) label(g[2], g[0], g[1]);
}
function drawWrecks() { /* the chart symbol for a wreck: a hull line with three cross strokes */
  const x0 = cam.x - W / 2 / cam.s, x1 = cam.x + W / 2 / cam.s; cx.beginPath();
  for (const w of WRECKS) { if (w[1] < x0 || w[1] > x1) continue; const x = X(w[1]), y = Y(w[0]); if (y < -8 || y > H + 8) continue; wreckMark(cx, x, y, 1); }
  cx.lineCap = 'round'; cx.strokeStyle = EDGE; cx.lineWidth = 4.5; cx.stroke(); cx.strokeStyle = MARK; cx.lineWidth = 1.7; cx.stroke(); cx.lineCap = 'butt';
}
/* A tap within a fingertip of one of your spots or a charted wreck lands exactly on it */
function snap(la, lo) {
  const r = 14 / cam.s, y = my(la); let b = null, bd = r * r;
  const near = (pla, plo, o) => { const dx = plo - lo; if (dx > r || dx < -r) return; const dy = my(pla) - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; b = o(); } };
  if (wrecksOn()) for (const w of WRECKS) near(w[0], w[1], () => ({lat: w[0], lon: w[1], wreck: 1, depth: w[2] || null, name: w[3] || ''}));
  if (reefsOn() && cam.s > 4000) for (const s of REEFS.sites) { if (lo < s.box[2] - r || lo > s.box[3] + r || la < s.box[0] - .01 || la > s.box[1] + .01) continue; for (let i = 0; i < s.p.length; i += 7) near(s.la0 + s.p[i] / 1e5, s.lo0 + s.p[i + 1] / 1e5, () => reefAt(s, i)); }
  if (groundsOn()) for (const g of GROUNDS) if (groundSeen(g)) near(g[0], g[1], () => ({lat: g[0], lon: g[1], name: g[2], ground: 1, fish: g[3]}));
  if (cam.s > 40) for (const s of spots()) near(s.lat, s.lon, () => ({lat: s.lat, lon: s.lon, name: s.name, mine: 1}));
  return b || {lat: la, lon: lo};
}
function placeAt(la, lo, name) { const g = placing; if (!g) return; placing = null; Object.assign(g, {lon: lo, lat: la, acc: 0}); delete g.cond; delete g.late; pending.delete(g.id); put(g); changed(); toast(name ? 'Location saved at ' + name : 'Location saved'); syncWeather(); if (g.status !== 'approved') location.hash = 'review'; }
$('mapNote').addEventListener('change', e => { if (e.target.id !== 'placeSpot' || !e.target.value.trim()) return; const g = placeFind(e.target.value); if (g && g !== 2) placeAt(g[0], g[1], g[2]); else toast(placeNo(g)); });
/* ---------- readout: depth and water temp where the cursor is, or at the tapped point ---------- */
/* Depth is NOAA's coastal elevation model (NCEI), which near shore is surveyed to a few yards. A coarse grid for the whole view answers at once as the cursor moves ("about"), and when the cursor rests the exact spot is asked for. Water temp is the newest satellite picture. Neither is for navigation. */
const DEM = 'https://gis.ngdc.noaa.gov/arcgis/rest/services/DEM_mosaics/DEM_all/ImageServer/', dem2 = u => u.replace('/DEM_all/', '/DEM_global_mosaic/');
/* NOAA's depth service now and then answers with only its fine coastal blocks filled in and a flat 0 everywhere else. Zero reads as dry land, so half the ocean was drawn as land. A real survey never gives exactly 0.000 over more than a sliver, so: every exact 0 (and any impossible height) is treated as "no answer here" and is never drawn as land, and an answer with more than 3% of them is thrown back and asked for again from NOAA's second copy of the same surveys. Such an answer is never kept on the phone. Says whether the answer was sound. */
const demClean = f => { let z = 0; for (let i = 0; i < f.length; i++) { const v = f[i]; if (v === 0 || v > 9000 || v < -12000) { f[i] = NaN; z++; } } return z <= f.length * .03; };
const demGet = async (u, n, signal) => { const r = await fetch(u, {signal}); if (!r.ok || !/image|octet/.test(r.headers.get('content-type') || '')) throw 0; const buf = await r.arrayBuffer(); if (buf.byteLength < n * 4) throw 0; return new Float32Array(buf, 0, n); };
/* Saved depth squares are packed: each depth as its step from the one before, then gzip. About a fifth the room. Squares saved before this were kept plain and still open. */
const zOk = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function', zrun = (buf, S) => new Response(new Blob([buf]).stream().pipeThrough(new S('gzip'))).arrayBuffer();
async function depthPack(q) { if (!zOk) return new Response(q.buffer); const d = new Int16Array(q.length); d[0] = q[0]; for (let i = 1; i < q.length; i++) d[i] = q[i] - q[i - 1]; return new Response(await zrun(d.buffer, CompressionStream), {headers: {'content-type': 'application/x-depth-gz'}}); }
async function depthRead(r) { const buf = await r.arrayBuffer(); if (r.headers.get('content-type') !== 'application/x-depth-gz') return new Int16Array(buf); const d = new Int16Array(await zrun(buf, DecompressionStream)); for (let i = 1; i < d.length; i++) d[i] += d[i - 1]; return d; }
let wantDepth = false, depthHad = false, hover = null, pinExtra = '', dGrid = null, dBusy = false, dTimer = 0, exact = null, exTimer = 0, sstG = null, sstKey = '', pinRaf = 0;
const bil = (g, la, lo) => { if (!g) return null; const fi = (g.y1 - my(la)) / g.dy - .5, fj = (lo - g.x0) / g.dx - .5; if (fi < 0 || fj < 0 || fi > g.h - 1 || fj > g.w - 1) return null; const i = Math.min(g.h - 2, Math.floor(fi)), j = Math.min(g.w - 2, Math.floor(fj)), a = fi - i, b = fj - j, v = [g.a[i * g.w + j], g.a[i * g.w + j + 1], g.a[(i + 1) * g.w + j], g.a[(i + 1) * g.w + j + 1]]; return v.some(x => x !== x) ? null : v[0] * (1 - a) * (1 - b) + v[1] * (1 - a) * b + v[2] * a * (1 - b) + v[3] * a * b; };
function readout() {
  const p = hover || picked; if (!p) { $('pin').textContent = ''; return; }
  const ex = exact && exact.la === p.lat && exact.lo === p.lon ? exact.v : null, fine = ex != null ? ex : tileDepth(p.lat, p.lon), z = fine != null ? fine : bil(dGrid, p.lat, p.lon), t = /* a saved square is finer than the block fetched for a wide view, so it is asked first */ sstG ? L.gridAt(sstG, p.lat, p.lon) : null;
  const depth = z == null ? '' : z >= 0 ? 'Land' : 'Depth ' + (ex == null ? 'about ' : '') + Math.round(-z * 3.28084) + ' ft', temp = t == null ? '' : 'Water ' + t.toFixed(1) + '°F';
  $('pin').textContent = [[depth, temp].filter(Boolean).join('  ·  '), L.ddm(p.lat, 1) + ', ' + L.ddm(p.lon, 0), hover ? '' : pinExtra].filter(Boolean).join('\n');
}
function probe() { /* after the map settles: depths for this view, and the satellite water temp around it */
  clearTimeout(dTimer); if (PREVIEW || !navigator.onLine || view !== 'map') return;
  dTimer = setTimeout(async () => {
    if (photoAuto && baseMap() === 'photo' && cam.s > 300) { photoAuto = false; clearDay(false); }
    const vw = W / 2 / cam.s, vh = H / 2 / cam.s, g = dGrid;
    if (!dBusy && !(g && cam.x - vw >= g.x0 && cam.x + vw <= g.x0 + g.dx * g.w && cam.y + vh <= g.y1 && cam.y - vh >= g.y1 - g.dy * g.h && vw * 2 > g.dx * g.w / 5)) { /* the depths in hand will do until the view leaves them or is under a fifth of their width */
      dBusy = true; const x0 = cam.x - vw * 1.6, x1 = cam.x + vw * 1.6, y0 = cam.y - vh * 1.6, y1 = cam.y + vh * 1.6, n = 128, m = v => v * 20037508.342789244 / 180;
      try { const c = new AbortController(), tm = setTimeout(() => c.abort(), 20000), r = await fetch(DEM + `exportImage?bbox=${m(x0)},${m(y0)},${m(x1)},${m(y1)}&bboxSR=3857&imageSR=3857&size=${n},${n}&format=bip&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image`, {signal: c.signal}), buf = await r.arrayBuffer(); clearTimeout(tm);
        if (r.ok && buf.byteLength >= n * n * 4) { const a = new Float32Array(buf, 0, n * n); demClean(a); dGrid = {x0, y1, dx: (x1 - x0) / n, dy: (y1 - y0) / n, w: n, h: n, a}; readout(); } } catch (_) {}
      dBusy = false;
    }
    const b = snapBox(), k = [b.la0, b.la1, b.lo0, b.lo1].join(); if (k !== sstKey && b.la1 - b.la0 < 12) { sstKey = k; keep('psst|' + k, () => erd('jplMURSST41', ['analysed_sst'], 'last', b, Math.max(1, Math.ceil((b.la1 - b.la0) / 1.2))).then(q => (q.a = q.a.map(x => x * 1.8 + 32), q))).then(q => { if (sstKey === k) { sstG = q; readout(); } }, () => { if (sstKey === k) sstKey = ''; }); }
  }, 600);
}
function pinExact(p) { /* the exact depth at one spot, once the cursor has rested there or a point is tapped */
  clearTimeout(exTimer); if (PREVIEW || !navigator.onLine || !p || exact && exact.la === p.lat && exact.lo === p.lon) return;
  exTimer = setTimeout(() => jget(DEM + 'identify?' + new URLSearchParams({geometry: JSON.stringify({x: p.lon, y: p.lat, spatialReference: {wkid: 4326}}), geometryType: 'esriGeometryPoint', returnGeometry: 'false', returnCatalogItems: 'false', f: 'json'})).then(r => { const z = parseFloat(r.value); if (z === z && z !== 0) { exact = {la: p.lat, lo: p.lon, v: z}; if (wantDepth && picked === p) drawHits(); else readout(); } }, () => {}), 220);
}
function drawHits() {
  if (!picked) { $('hits').innerHTML = ''; pinExtra = ''; readout(); return; }
  const val = (v, word) => v == null ? '' : layer === 'chl' ? chlSay(v) + ' mg/m³' : layer === 'temp' ? v.toFixed(1) + '°F' : layer === 'cur' ? Math.hypot(v[0], v[1]).toFixed(1) + ' kt ' + (word ? 'toward ' : '') + L.compass(Math.atan2(v[0], v[1]) * 180 / Math.PI) : (layer === 'wind' ? Math.round(Math.hypot(v[0], v[1])) + ' kt ' : Math.hypot(v[0], v[1]).toFixed(1) + ' ft ') + (word ? 'from ' : '') + L.compass(Math.atan2(-v[0], -v[1]) * 180 / Math.PI);
  const lv = layer && lay && lay.g ? L.gridAt(lay.g, picked.lat, picked.lon) : null, lt = lv == null ? '' : LAYERS[layer] + ' there: ' + val(lv, 1);
  /* the forecast for that one point, every 6 hours, read from the hours already loaded */
  const wk = !onlyTrip && layer && fc && fc.lays.length > 2 ? fc.lays.filter((x, i) => i % 2 === 0 && x.hour).map(x => [x.g.t, val(L.gridAt(x.g, picked.lat, picked.lon))]) : [], week = wk.some(x => x[1]) ? `<h2>${LAYERS[layer]} at that point, next 7 days</h2><p>From the ${MODEL[layer].src.toLowerCase()}${layer === 'temp' ? '' : '. Directions are where the ' + (layer === 'cur' ? 'water is going' : layer + (layer === 'wave' ? 's come' : ' comes') + ' from')}.</p><div class="scroll"><table class="fct"><tr>${wk.map(x => '<th scope="col">' + wkHour(x[0]) + '</th>').join('')}</tr><tr>${wk.map(x => '<td>' + (x[1] || 'none') + '</td>').join('')}</tr></table></div>` : '';
  const r = 14 / cam.s * 60 * Math.cos(picked.lat * Math.PI / 180), h = shown.filter(e => L.nm(picked.lat, picked.lon, e.lat, e.lon) <= r).sort((a, b) => b.t - a.t);
  const site = picked.reef ? REEFS.sites.find(s => s.n === picked.reef) : reefsOn() ? reefSite(picked.lat, picked.lon) : null, reefLink = site ? `<p><a href="${esc(site.u)}" target="_blank" rel="noopener">NJ Fish and Wildlife chart of ${esc(site.n)} Reef, with the coordinates of everything on it (PDF, needs service)</a></p>` : '';
  /* a wreck NOAA charted without a depth, and every reef piece, gets the depth of water at its coordinates from NOAA's depth survey. That is the bottom there, not the top of the wreck, and the words say so. */
  const ex = exact && exact.la === picked.lat && exact.lo === picked.lon ? exact.v : null, zd = ex != null ? ex : (z => z != null ? z : bil(dGrid, picked.lat, picked.lon))(tileDepth(picked.lat, picked.lon)), wd = zd != null && zd < 0 ? (ex == null ? 'about ' : '') + Math.round(-zd * 3.28084) + ' ft of water there' : ''; wantDepth = Boolean((picked.wreck || picked.reef || picked.mine) && ex == null); depthHad = zd != null;
  const zone = lanesOn() ? laneAt(picked.lat, picked.lon) : null, zt = zone ? 'Inside: ' + LANES.kinds[zone[0]] + (zone[1] ? ', ' + zone[1] : '') + '. From NOAA charts' : '';
  const what = picked.wreck ? 'Wreck charted by NOAA' + (picked.name ? ': ' + picked.name : '') + (picked.depth ? ', top of wreck ' + picked.depth + ' ft' : '') + (wd ? ', bottom ' + wd.replace(' of water there', '') : picked.depth ? '' : navigator.onLine ? ', depth coming' : ', no depth on this phone for there') : picked.reef ? picked.name + (picked.what ? ', ' + picked.what : '') + (wd ? ', ' + wd : '') + '. ' + picked.reef + ' Reef, a New Jersey artificial reef' : picked.ground ? 'Fishing ground: ' + picked.name + (picked.fish > 0 ? '. Listed for ' + FISHES.filter(f => picked.fish & f[0]).map(f => f[1]).join(', ') : '') + (picked.fish < 0 ? '. Named on NOAA charts; the dot is the middle of the charted area' : ". From New Jersey's survey of ocean fishing grounds; the dot is the survey's position for a wider area") : picked.mine ? 'Your spot: ' + picked.name + (wd ? ', bottom ' + wd.replace(' of water there', '') : '') : site ? 'Inside ' + site.n + ' Reef, a New Jersey artificial reef site' : '';
  pinExtra = [what, zt, lt, h.length && $('chart').classList.contains('full') ? plural(h.length, 'catch', 'catches') + ' here. Leave full screen for the list' : ''].filter(Boolean).join('\n'); readout(); pinExact(picked); /* shown only over the full-screen map, where the list below cannot be seen */
  $('hits').innerHTML = `<h2>${h.length ? plural(h.length, 'catch', 'catches') + ' within ' + (r < 1 ? r.toFixed(1) : Math.round(r)) + ' miles of that point' : 'No catches right there'}</h2><p>${what ? esc(what) + '<br>' : ''}${zt ? esc(zt) + '<br>' : ''}${L.ddm(picked.lat, 1)}, ${L.ddm(picked.lon, 0)}${lt ? '<br>' + lt : ''}</p>${reefLink}${picked.mine ? '' : '<p><button type="button" data-a="spotsave">Save this ' + (picked.wreck ? 'wreck' : picked.reef ? 'reef piece' : picked.ground ? 'ground' : 'point') + ' as a spot</button></p>'}` + week + h.slice(0, 40).map(e => { const c = e.cond || {}, w = L.temp(e); return row(e).replace(/<time>.*?<\/time>/, `<time>${day(e.t)}</time>`).replace(/<\/span><\/button>$/, `<q>${esc([w != null ? 'water ' + w + '°F' : '', c.wind != null ? 'wind ' + c.wind + ' kt ' + L.compass(c.windDir) : '', c.wave != null ? 'seas ' + c.wave + ' ft' : '', L.tideText(c.tide)].filter(Boolean).join(', '))}</q></span></button>`); }).join('') + (h.length > 40 ? `<p>Zoom in to see the other ${h.length - 40}.</p>` : '');
}
/* ---------- ocean layers: water temp, current, wind and waves. Under one trip they show that day; otherwise the forecast (further down) ---------- */
/* NOAA's servers do not let a web page read them, so those requests go to /erddap on this site and Netlify passes them on (the _redirects file). */
const LAYERS = {temp: 'Water temp', chl: 'Chlorophyll', cur: 'Current', wind: 'Wind', wave: 'Waves'}, layCache = new Map();
let layer = '', lay = null;
const jget = (u, ms = 25000) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); return fetch(u, {signal: c.signal}).then(r => r.ok ? r.json() : Promise.reject(r.status)).finally(() => clearTimeout(t)); }; /* a request that hangs is dropped after 25 seconds, so a layer can never sit on Getting forever */
const erd = (id, vars, time, a, st) => jget('erddap/griddap/' + id + '.json?' + encodeURIComponent(vars.map(v => `${v}[(${time})][(${a.la0}):${st}:(${a.la1})][(${a.lo0}):${st}:(${a.lo1})]`).join(','))).then(j => L.grid(j.table) || Promise.reject(0));
/* the picture nearest the trip's time, or nothing if the nearest one is further off than tol */
const near = (id, vars, a, st, tol) => erd(id, vars, new Date(a.t).toISOString(), a, st).catch(() => erd(id, vars, 'last', a, st)).then(g => Math.abs(g.t - a.t) <= tol ? g : Promise.reject(0));
/* Chlorophyll: how green the water is, from NOAA's VIIRS satellite (NOAA-20) at about a quarter mile to a dot, one pass a day. Cloud hides much of any one day, so the last four days are fetched together and each dot takes its newest clear reading. It lives on a different NOAA server from the water temp, reached through /cwerd on this site (the _redirects file). Kept as the logarithm of mg per cubic meter, because clear ocean and a green bay differ a hundredfold. */
const CHL = 'cwerd/griddap/noaacwN20VIIRSchlNSWUSDaily.json?';
async function chlGet(a, t) { /* t: the day of a past trip, or nothing for the newest */
  const st = Math.max(1, Math.ceil((a.la1 - a.la0) / .00375 / 130)), when = i => t ? `(${new Date(t - i * 864e5).toISOString().slice(0, 10)}T18:00:00Z)` : i ? 'last-' + i : 'last';
  const got = await Promise.all([0, 1, 2, 3].map(i => jget(CHL + encodeURIComponent(`chlor_a[${when(i)}][(0.0)][(${a.la1}):${st}:(${a.la0})][(${a.lo0}):${st}:(${a.lo1})]`), 60000).then(j => { j.table.rows.forEach(r => r.splice(1, 1)); return L.grid(j.table); }).catch(() => null)));
  const gs = got.filter(Boolean).sort((p, q) => q.t - p.t); if (!gs.length) throw 0;
  const g = gs[0]; g.t0 = gs[gs.length - 1].t; for (const o of gs.slice(1)) if (o.n === g.n && o.m === g.m) for (let i = 0; i < g.a.length; i++) if (g.a[i] !== g.a[i]) g.a[i] = o.a[i];
  for (let i = 0; i < g.a.length; i++) g.a[i] = Math.log10(Math.max(.01, g.a[i])); if (!filled(g)) throw 0; return g;
}
const chlSay = v => { const x = 10 ** v; return x < 1 ? x.toFixed(2) : x < 10 ? x.toFixed(1) : String(Math.round(x)); }, slideOn = () => Boolean(layer) && !onlyTrip && layer !== 'chl'; /* chlorophyll is one picture, not a forecast, so it has no time slider */
const times = (g, k) => { g.a = g.a.map(v => v * k); g.b = g.b.map(v => v * k); return g; }, filled = g => g.a.reduce((n, v) => n + (v === v), 0);
function area(t) { /* the water around a trip, and the middle of its day */
  const es = entries().filter(e => e.tripId === t.id), p = [...(t.track || []).map(x => [x[1], x[2]]), ...es.filter(e => e.lat != null).map(e => [e.lat, e.lon])]; if (!p.length) return null;
  const box = v => { const a = Math.min(...v), b = Math.max(...v), h = Math.min(3, Math.max(1, (b - a) / 2 + .5)); return [+((a + b) / 2 - h).toFixed(2), +((a + b) / 2 + h).toFixed(2)]; }, [la0, la1] = box(p.map(x => x[0])), [lo0, lo1] = box(p.map(x => x[1])), ts = es.map(e => e.t).sort((x, y) => x - y);
  return {la0, la1, lo0, lo1, t: ts.length ? ts[ts.length >> 1] : (t.start + (t.end || t.start)) / 2};
}
const MODEL = { /* what to ask the weather service for. k turns speed and direction into arrows: minus where the direction given is where it comes from */
  temp: {sea: 1, q: 'sea_surface_temperature', src: 'Ocean model'},
  cur: {sea: 1, q: 'ocean_current_velocity,ocean_current_direction', k: 1 / 1.852, src: 'Ocean model'},
  wind: {sea: 0, q: 'wind_speed_10m,wind_direction_10m&wind_speed_unit=kn', k: -1, src: 'Weather model'},
  wave: {sea: 1, q: 'wave_height,wave_direction', k: -3.28084, src: 'Wave model'}
};
/* One request for an n by n grid over the box. when: one past hour like 2026-12-19T15:00, or nothing for now and the next 7 days. Gives the hours and a way to build the grid for any of them. */
const FCQ = {1: 'wave_height,wave_direction,ocean_current_velocity,ocean_current_direction,sea_surface_temperature', 0: 'wind_speed_10m,wind_direction_10m&wind_speed_unit=kn'}, kept = new Map();
/* Answers are kept for an hour by what was asked. Water temp, current and waves come in one answer, so changing layer over the same water needs no service, and the weather service's limit on grid points is not used up. */
function keep(key, get) { const c = kept.get(key); if (c && Date.now() - c.at < 36e5) return c.p; const p = get(); kept.set(key, {at: Date.now(), p}); p.catch(() => kept.delete(key)); if (kept.size > 16) kept.delete(kept.keys().next().value); return p; }
/* The weather service counts every grid point asked for and refuses everything for a while once a minute's allowance (600 points) is passed. That refusal is what left layers stuck after zooming a long way: each stop on the way asked for a fresh grid. So the app keeps its own count for each of the service's two halves (sea and air) and, when the next ask would go over, waits for room instead of being refused. alive() says whether the answer is still wanted after the wait. */
const spent = {0: [], 1: []}; let limitWait = 0;
async function allow(sea, n, alive) {
  for (;;) { const q = spent[sea], now = Date.now(); while (q.length && now - q[0][0] > 61e3) q.shift(); if (q.reduce((a, x) => a + x[1], 0) + n <= 540 || !q.length) break; const until = limitWait = q[0][0] + 61500; paint(); while (Date.now() < until && (!alive || alive())) await new Promise(r => setTimeout(r, 500)); if (limitWait === until) { limitWait = 0; paint(); } if (alive && !alive()) return Promise.reject('moved on'); } /* checked twice a second, so moving to water that is already here is not held up by a wait for water you have left */
  spent[sea].push([Date.now(), n]);
}
/* Forecast answers are also kept on the phone (the newest 12), because the free weather service allows each network only so many grid points a day and refuses everything once they are spent. Looking at water you have looked at in the last 3 hours asks nothing, and with no service or a refusal the last answer for that water is shown as long as it still reaches past now. */
let fcIdx = []; try { fcIdx = JSON.parse(localStorage.getItem('fcidx')) || []; } catch (_) {}
const fcUrl = k => '/fcstore/' + encodeURIComponent(k), capped = {0: 0, 1: 0}; /* capped: until when each half of the service has said its hourly or daily allowance is spent */
async function fcTake(k, age) { const e = fcIdx.find(x => x[0] === k); if (!e || !mapCache || Date.now() - e[1] > age) return null; try { const r = await mapCache.match(fcUrl(k)); return r ? await r.json() : null; } catch (_) { return null; } }
async function fcPut(k, j) { if (!mapCache) return; try { await mapCache.put(fcUrl(k), new Response(JSON.stringify(j))); fcIdx = fcIdx.filter(x => x[0] !== k); fcIdx.push([k, Date.now()]); while (fcIdx.length > 12) mapCache.delete(fcUrl(fcIdx.shift()[0])); localStorage.setItem('fcidx', JSON.stringify(fcIdx)); } catch (_) {} }
const mget = (u, sea) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 25000); return fetch(u, {signal: c.signal}).then(async r => { if (r.ok) return r.json(); if (r.status === 429) { let why = ''; try { why = (await r.json()).reason || ''; } catch (_) {} if (/daily/i.test(why)) capped[sea] = Date.now() + 36e5; else if (/hourly/i.test(why)) capped[sea] = Date.now() + 6e5; else refused(sea); } return Promise.reject(r.status); }).finally(() => clearTimeout(t)); };
/* How many grid points a side to ask for. The wave and ocean models have a point about every 5 miles (0.08 of a degree) and the wind model about every 2, so asking for more than that over a small patch of water spent the allowance on nothing. Never coarser than the models, so no detail is lost. */
const fcN = (a, kind) => { const d = Math.max(a.la1 - a.la0, a.lo1 - a.lo0); return MODEL[kind].sea ? Math.max(5, Math.min(11, Math.ceil(d / .08) + 1)) : Math.max(6, Math.min(12, Math.ceil(d / .04) + 1)); };
const refused = sea => { spent[sea].push([Date.now(), 540]); }; /* it said no anyway (the count starts fresh when the app is reopened): stay quiet for a full minute */
async function meteo(a, kind, n, when, alive) {
  const M = MODEL[kind], la = [], lo = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { la.push((a.la0 + (a.la1 - a.la0) * i / (n - 1)).toFixed(3)); lo.push((a.lo0 + (a.lo1 - a.lo0) * j / (n - 1)).toFixed(3)); }
  const url = (M.sea ? 'https://marine-api.open-meteo.com/v1/marine?' : when && Date.now() - a.t > 80 * 864e5 ? 'https://archive-api.open-meteo.com/v1/archive?' : 'https://api.open-meteo.com/v1/forecast?') + `latitude=${la}&longitude=${lo}&timeformat=unixtime&timezone=GMT&${when ? 'start_hour=' + when + '&end_hour=' + when : 'forecast_days=8'}&hourly=`;
  const fk = M.sea + '|' + n + '|' + [a.la0, a.la1, a.lo0, a.lo1], live = j => Array.isArray(j) && j[0] && j[0].hourly && j[0].hourly.time[j[0].hourly.time.length - 1] * 1000 > Date.now() + 36e5 ? j : null;
  const r = when ? await jget(url + M.q) : await keep(fk, () => fcTake(fk, navigator.onLine ? 3 * 36e5 : 7 * 864e5).then(live).then(j => j || (capped[M.sea] > Date.now() ? Promise.reject('capped') : allow(M.sea, n * n, alive).then(() => mget(url + FCQ[M.sea], M.sea)).then(j => (fcPut(fk, j), j)))).catch(x => fcTake(fk, 7 * 864e5).then(live).then(j => j || Promise.reject(x))));
  const [ka, kb] = M.q.split('&')[0].split(','), T = r[0].hourly.time.map(x => x * 1000);
  const frame = i => { const g = {la0: a.la0, lo0: a.lo0, dla: (a.la1 - a.la0) / (n - 1), dlo: (a.lo1 - a.lo0) / (n - 1), n, m: n, t: T[i], a: new Float32Array(n * n).fill(NaN), b: kb ? new Float32Array(n * n).fill(NaN) : null};
    r.forEach((x, p) => { const s = x.hourly[ka][i]; if (s == null) return; if (!kb) { g.a[p] = s * 1.8 + 32; return; } const d = x.hourly[kb][i]; if (d == null) return; const q = d * Math.PI / 180; g.a[p] = M.k * s * Math.sin(q); g.b[p] = M.k * s * Math.cos(q); }); return g; };
  return {T, frame};
}
const range = gs => { let lo = Infinity, hi = -Infinity; for (const g of gs) for (let i = 0; i < g.a.length; i++) { const v = g.b ? Math.hypot(g.a[i], g.b[i]) : g.a[i]; if (v === v) { if (v < lo) lo = v; if (v > hi) hi = v; } } return [lo, hi]; };
const one = async (a, kind) => { const g = (await meteo(a, kind, 11, new Date(a.t).toISOString().slice(0, 13) + ':00')).frame(0); return filled(g) ? {g, src: MODEL[kind].src, hour: 1} : Promise.reject(0); };
const LOAD = { /* for a past trip. Each gives {g: grid, src, hour: timed to the hour, not the day}. Arrows are east and north parts, in knots or feet. */
  async temp(a) { const g = await near('jplMURSST41', ['analysed_sst'], a, Math.max(1, Math.ceil((a.la1 - a.la0) / 2.2)), 3 * 864e5); g.a = g.a.map(v => v * 1.8 + 32); return {g, src: 'Satellite'}; },
  async cur(a) { /* shore radar measures the real water, but only close to the coast and for recent months. It is used when it covers a good part of the trip's water; otherwise the ocean model, then satellite. */
    try { const g = await near('ucsdHfrE2', ['water_u', 'water_v'], a, Math.max(1, Math.ceil((a.la1 - a.la0) / 2)), 72e5); if (filled(g) > g.n * g.m * .35) return {g: times(g, 1.94384), src: 'Shore radar', hour: 1}; } catch (_) {}
    try { return await one(a, 'cur'); } catch (_) {}
    return {g: times(await near('nesdisSSH1day', ['ugos', 'vgos'], a, 1, 3 * 864e5), 1.94384), src: 'Satellite'};
  },
  async chl(a) { const g = await chlGet(a, a.t); if (Math.abs(g.t - a.t) > 6 * 864e5) throw 0; return {g, src: 'Satellite'}; },
  wind: a => one(a, 'wind'), wave: a => one(a, 'wave')
};
/* What changes with the layer: the time slider, the menu, the tapped point's readout and the picture. The filters, totals and calendar under the map do not, so they are left alone. */
function layUi() { $('fcBar').hidden = !slideOn(); $('chart').classList.toggle('fc', slideOn()); dayUi(); drawMenu(); drawHits(); paint(); }
function dayUi() { const on = baseMap() === 'photo'; $('dayBar').hidden = !on; $('chart').classList.toggle('photo', on); if (on) { $('dayL').textContent = new Date(photoDay + 'T12:00:00Z').toLocaleDateString([], {weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC'}); $('dayN').disabled = photoDay >= ymd(Date.now()); if (photoAuto && cam && cam.s > 300 && W) { photoAuto = false; clearDay(false); } } }
async function setLayer(k) {
  layer = layer === k ? '' : k; lay = null; fc = null; fstep = 0; const t = items.get(onlyTrip), key = onlyTrip + '|' + layer;
  if (layer && t) {
    if (!layCache.has(key)) {
      lay = {wait: 1}; layUi(); let r = null; const a = area(t);
      try { if (a && !PREVIEW) { r = await LOAD[layer](a); r.at = a.t; [r.lo, r.hi] = range([r.g]); layCache.set(key, r); } } catch (_) { r = null; }
      if (onlyTrip + '|' + layer !== key) return; lay = r || {fail: 1};
    } else lay = layCache.get(key);
  } else if (layer) { lay = {wait: 1}; layUi(); return loadFc(); }
  layUi();
}

/* ---------- forecast: the same layers from now to 7 days out, over whatever water is on screen ---------- */
/* Shown when no single trip is picked. One request covers every hour, so sliding through time needs no more service. */
let fc = null, fstep = 0, fcTimer = 0, fcBox = null;
function snapBox() { /* the patch of water a forecast is fetched for: at least 1.6 times the view, with its size and corner on fixed steps */
  const v = viewBox(1), size = d => Math.pow(2, Math.ceil(Math.log2(Math.max(d, .02) * 1.6))), w = size(v.lo1 - v.lo0), h = size(v.la1 - v.la0), lo0 = Math.floor(v.lo0 / (w / 4)) * (w / 4), la0 = Math.floor(v.la0 / (h / 4)) * (h / 4), r = x => +x.toFixed(4);
  return {la0: r(Math.max(-75, la0)), la1: r(Math.min(75, la0 + h)), lo0: r(lo0), lo1: r(lo0 + w)};
}
const viewBox = pad => { const w = W / cam.s * pad / 2, h = H / cam.s * pad / 2, r = v => +v.toFixed(2); return {la0: r(Math.max(-75, iy(cam.y - h))), la1: r(Math.min(75, iy(cam.y + h))), lo0: r(cam.x - w), lo1: r(cam.x + w)}; };
async function loadFc() {
  if (!layer || onlyTrip || !cam || !W) return;
  const v = viewBox(1), b = fcBox, a = b && v.la0 >= b.la0 && v.la1 <= b.la1 && v.lo0 >= b.lo0 && v.lo1 <= b.lo1 && (v.lo1 - v.lo0 > (b.lo1 - b.lo0) / 4 || (b.lo1 - b.lo0) / 11 < .04) ? b : (fcBox = snapBox()), key = layer + '|' + [a.la0, a.la1, a.lo0, a.lo1]; if (fc && fc.key === key && !fc.fail) return; /* the same patch of water is reused while the view stays inside it, so the kept answer serves the next layer */
  const old = fc, mine = fc = {key, a, lays: []}; if (!(lay && lay.g)) lay = {wait: 1}; paint();
  if (layer === 'chl') { try { const g = await keep('chl|' + [a.la0, a.la1, a.lo0, a.lo1], () => chlGet(a)); if (fc !== mine) return; const [lo, hi] = range([g]); mine.lays = [{g, src: 'Satellite', lo, hi}]; } catch (_) { if (fc !== mine) return; mine.fail = 1; mine.hold = Date.now() + 3e4; setTimeout(paint, 30500); } return showFc(); }
  try {
    /* water temp also gets the newest real satellite picture, as the "Now" step */
    const satP = layer === 'temp' && a.la1 - a.la0 < 25 ? keep('sat|' + [a.la0, a.la1, a.lo0, a.lo1], () => erd('jplMURSST41', ['analysed_sst'], 'last', a, Math.max(1, Math.ceil((a.la1 - a.la0) / 1.8))).then(g => (g.a = g.a.map(v => v * 1.8 + 32), g))).catch(() => null) : null; /* the satellite picture comes at about 180 points a side, and at its full 1 km detail once zoomed in */
    const asSat = sat => { const [l, h] = range([sat]); return {g: sat, src: 'Latest satellite picture', lo: l, hi: h}; };
    if (satP) satP.then(sat => { if (fc !== mine || !sat || mine.lays.length) return; mine.sat = asSat(sat); mine.lays = [mine.sat]; showFc(); }); /* whichever of the satellite and the model answers first is shown at once, not held back for the other */
    const [f, sat] = await Promise.all([meteo(a, layer, fcN(a, layer), null, () => fc === mine).catch(() => null), satP]);
    if (fc !== mine) return; mine.lays = [];
    const gs = []; if (f) for (let i = Math.max(0, f.T.findLastIndex(t => t <= Date.now())); i < f.T.length; i += 3) gs.push(f.frame(i));
    if (gs.some(filled)) { const [lo, hi] = range(gs); mine.lays = gs.map(g => ({g, src: MODEL[layer].src + ' forecast', hour: 1, lo, hi})); } /* one scale for every hour, so colors and arrow lengths compare as you slide */
    if (sat) mine.sat = asSat(sat);
    if (!mine.lays.length) { if (!mine.sat) throw 0; mine.lays = [mine.sat]; toast('The forecast did not load. This is the latest satellite picture only.'); }
  } catch (_) {
    if (fc !== mine) return;
    /* the weather service allows only so many grid points a minute: keep the last good picture and wait before asking again */
    const cap = MODEL[layer] && capped[MODEL[layer].sea] > Date.now(); /* its allowance for the day or the hour is spent: asking again every few seconds would only be refused */
    if (old && old.lays.length && old.key.startsWith(layer + '|') && !cap) { fc = old; fc.hold = Date.now() + 6e4; toast('The weather service is busy. Showing the last picture for now.'); } else { mine.fail = 1; mine.hold = Date.now() + (cap ? 3e5 : 2e4); }
    setTimeout(paint, (fc.hold - Date.now()) + 500); /* come back by itself when the wait is over, with nobody touching the map */
  }
  showFc();
}
function showFc() {
  if (!fc || !layer || onlyTrip) return; const n = fc.lays.length; fstep = Math.min(fstep, Math.max(0, n - 1));
  lay = fc.fail || !n ? {fail: 1} : fstep === 0 && fc.sat ? fc.sat : fc.lays[fstep];
  const s = $('fcT'); s.max = Math.max(1, n - 1); s.value = fstep; $('fcL').textContent = !lay.g ? '' : fstep === 0 ? 'Now' : wkHour(lay.g.t);
  drawHits(); paint();
}
/* after a pan or zoom: fetch again only if the screen left the water already fetched, or zoomed in far enough to want finer detail */
function fcWatch() { const v = viewBox(1), a = fc && fc.a; if (fc && fc.hold > Date.now()) return; if (fc && fc.fail) { clearTimeout(fcTimer); fcTimer = setTimeout(loadFc, 700); return; } if (a && v.la0 >= a.la0 && v.la1 <= a.la1 && v.lo0 >= a.lo0 && v.lo1 <= a.lo1 && (v.lo1 - v.lo0 > (a.lo1 - a.lo0) / 4 || fc.lays[0] && fc.lays[0].g.dlo < .04)) return; /* zooming in asks again only while that can add detail: the models have nothing finer than a couple of miles, and every ask counts against the weather service's limit */ clearTimeout(fcTimer); fcTimer = setTimeout(loadFc, 1000); }
const md = t => new Date(t).toLocaleDateString([], {month: 'short', day: 'numeric', timeZone: 'UTC'});
const utcDay = t => new Date(t).toLocaleDateString([], {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'});
function layKey() {
  const n = LAYERS[layer].toLowerCase(); if (limitWait > Date.now()) return (lay && lay.g ? 'Showing the last picture. ' : '') + 'The weather service limits how often the app can ask. The next ' + n + ' picture comes within a minute'; if (!lay || lay.wait) return 'Getting the ' + n;
  if (lay.fail && !PREVIEW && navigator.onLine && MODEL[layer] && capped[MODEL[layer].sea] > Date.now()) return 'No new ' + n.replace(/s$/, '') + ' picture for now: the free weather service has reached its limit for this network. It allows more ' + (capped[MODEL[layer].sea] - Date.now() > 9e5 ? 'tomorrow' : 'within the hour') + '. Water you looked at earlier still shows';
  if (lay.fail) return PREVIEW ? 'Layers work in the installed app, not in this preview' : navigator.onLine ? 'No ' + n + ' picture could be loaded' + (onlyTrip ? ' for that day' : ' yet. Trying again by itself') : 'Layers need service';
  const g = lay.g, when = lay.src + ', ' + (lay.hour ? clock(g.t) + ' ' + day(g.t) : utcDay(g.t)) + (lay.at && Math.abs(g.t - lay.at) > 129600000 ? ', the nearest day with data' : '');
  const c = cfg(), off = 'are turned off. Layers turns them back on', top = TOP[layer] + (layer === 'wave' ? ' ft' : ' kt') + ' or more', to = layer === 'wind' ? 'wind is blowing to' : 'waves are heading';
  if (layer === 'chl') return `${chlSay(lay.lo)}<i class="t"></i>${chlSay(lay.hi)} mg/m³. Low is clear water, high is green. Satellite, ${md(g.t0 || g.t)} to ${md(g.t)}. Gaps are cloud`;
  if (layer === 'temp') return `${lay.lo.toFixed(1)}°F<i class="t"></i>${lay.hi.toFixed(1)}°F. ${when}`;
  if (layer === 'cur') return c.noarrows ? 'Arrows ' + off : `Arrows show where the water is going, up to ${lay.hi.toFixed(1)} kt. ${when}`;
  if (c.noshade && c.noarrows) return 'Color and arrows ' + off;
  return (c.noshade ? 'Longer arrows mean more. ' : `0<i class="t"></i>${top}. `) + (c.noarrows ? '' : `Arrows show where the ${to}. `) + when;
}
const TOP = {wind: 35, wave: 12}; /* wind and waves keep one scale everywhere, so a color always means the same thing: pale blue calm, green and yellow middling, red rough, purple at this much or more */
let fitT = 0;
function tempFit() { /* water temp spreads the whole color scale over just the water on screen (one scale for the satellite picture, one shared by every forecast hour), so small breaks show up when you zoom in */
  if (layer !== 'temp' && layer !== 'chl' || !lay || !lay.g || !cam) return; const ls = fc && !onlyTrip ? [...fc.lays, fc.sat].filter(x => x && x.g && x.src === lay.src) : [lay], v = viewBox(1); let lo = Infinity, hi = -Infinity;
  for (const x of ls) { const g = x.g, i0 = Math.max(0, Math.ceil((v.la0 - g.la0) / g.dla)), i1 = Math.min(g.n - 1, Math.floor((v.la1 - g.la0) / g.dla)), j0 = Math.max(0, Math.ceil((v.lo0 - g.lo0) / g.dlo)), j1 = Math.min(g.m - 1, Math.floor((v.lo1 - g.lo0) / g.dlo)); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const t = g.a[i * g.m + j]; if (t === t) { if (t < lo) lo = t; if (t > hi) hi = t; } } }
  if (!(hi >= lo)) return; const least = layer === 'chl' ? .15 : 1; if (hi - lo < least) { const m = (hi + lo) / 2; lo = m - least / 2; hi = m + least / 2; } if (Math.abs(lo - lay.lo) < .05 && Math.abs(hi - lay.hi) < .05) return;
  for (const x of ls) { x.lo = lo; x.hi = hi; x.pal = null; } paint();
}
function drawLayer(overChart, part) { /* part 1: only the color. part 2: only the arrows. Land is drawn between the two, so color never spills ashore but wind arrows still show over land. */
  const d = lay && lay.g; if (!d) return;
  if (part !== 2 && layer !== 'cur' && !(d.b && cfg().noshade)) { /* color for how much: water temp across its own range, wind and waves from calm up to the strongest */
    const y1 = my(d.la0 + (d.n - .5) * d.dla), y0 = my(d.la0 - d.dla / 2), lo = d.b ? 0 : lay.lo, k = (TOP[layer] || lay.hi) - lo || 1;
    if (lay.pal !== pal) { /* painted once, with rows spaced the way the chart stretches latitude */
      const im = new ImageData(d.m, d.n);
      for (let r = 0; r < d.n; r++) { const i = Math.min(d.n - 1, Math.max(0, Math.round((iy(y1 - (r + .5) * (y1 - y0) / d.n) - d.la0) / d.dla))); for (let j = 0; j < d.m; j++) { const q = i * d.m + j, v = d.b ? Math.hypot(d.a[q], d.b[q]) : d.a[q]; if (v !== v) continue; const c = Math.round(Math.min(1, Math.max(0, (v - lo) / k)) * 255) * 4, o = (r * d.m + j) * 4; im.data[o] = pal.tramp[c]; im.data[o + 1] = pal.tramp[c + 1]; im.data[o + 2] = pal.tramp[c + 2]; im.data[o + 3] = 255; } }
      const sm = document.createElement('canvas'); sm.width = d.m; sm.height = d.n; sm.getContext('2d').putImageData(im, 0, 0); const up = Math.max(1, Math.min(8, Math.floor(512 / Math.max(d.m, d.n)))), big = lay.img = document.createElement('canvas'), bc = (big.width = d.m * up, big.height = d.n * up, big.getContext('2d')); bc.imageSmoothingEnabled = true; bc.imageSmoothingQuality = 'high'; bc.drawImage(sm, 0, 0, big.width, big.height); lay.pal = pal; /* blended smooth once here, so each redraw only has to stretch a ready picture: careful blending on every frame is what makes a phone lag */
    }
    cx.globalAlpha = overChart ? .62 : .93; cx.drawImage(lay.img, X(d.lo0 - d.dlo / 2), H / 2 + (cam.y - y1) * cam.s, d.m * d.dlo * cam.s, (y1 - y0) * cam.s); cx.globalAlpha = 1;
    if (!overChart) { geoDraw(geo.d200, null, pal.line); geoDraw(geo.d1000, null, pal.line); }
  }
  if (part === 1 || !d.b || cfg().noarrows) return;
  /* one arrow per grid square, thinned so they never crowd; length follows speed */
  /* arrows sit on a lattice sized to the screen: about the same number however far in or out you are, each read from between the nearest forecast points */
  const sp = Math.pow(2, Math.ceil(Math.log2(Math.max(44, Math.min(W, H) / 7) / cam.s))), top = TOP[layer] || lay.hi || 1, z = Math.max(1, Math.min(1.5, Math.min(W, H) / 390)); cx.lineCap = cx.lineJoin = 'round'; cx.beginPath();
  for (let wy = Math.floor((cam.y - H / 2 / cam.s) / sp) * sp; wy < cam.y + H / 2 / cam.s + sp; wy += sp) for (let wx = Math.floor((cam.x - W / 2 / cam.s) / sp) * sp; wx < cam.x + W / 2 / cam.s + sp; wx += sp) {
    const fi = (iy(wy) - d.la0) / d.dla, fj = (wx - d.lo0) / d.dlo; if (fi < -.5 || fj < -.5 || fi > d.n - .5 || fj > d.m - .5) continue;
    const i0 = Math.max(0, Math.min(d.n - 2, Math.floor(fi))), j0 = Math.max(0, Math.min(d.m - 2, Math.floor(fj))), ti = Math.max(0, Math.min(1, fi - i0)), tj = Math.max(0, Math.min(1, fj - j0)); let u = 0, v = 0, ws = 0;
    for (let q = 0; q < 4; q++) { const p = (i0 + (q >> 1)) * d.m + j0 + (q & 1), w = ((q >> 1) ? ti : 1 - ti) * ((q & 1) ? tj : 1 - tj); if (d.a[p] === d.a[p] && w) { u += d.a[p] * w; v += d.b[p] * w; ws += w; } }
    if (ws < .5) continue; u /= ws; v /= ws; const s = Math.hypot(u, v), x = X(wx), y = H / 2 - (wy - cam.y) * cam.s; if (!s) continue;
    const len = (9 + 25 * Math.min(1, s / top)) * z, ux = u / s, uy = -v / s, tx = x + ux * len / 2, ty = y + uy * len / 2;
    cx.moveTo(x - ux * len / 2, y - uy * len / 2); cx.lineTo(tx, ty); cx.moveTo(tx - (ux * .8 - uy * .6) * 6, ty - (uy * .8 + ux * .6) * 6); cx.lineTo(tx, ty); cx.lineTo(tx - (ux * .8 + uy * .6) * 6, ty - (uy * .8 - ux * .6) * 6);
  }
  cx.strokeStyle = pal.bg; cx.lineWidth = 4.5 * z; cx.stroke(); cx.strokeStyle = pal.ink; cx.lineWidth = 1.8 * z; cx.stroke(); /* a pale edge keeps arrows readable over a busy chart */
  cx.lineCap = 'butt'; cx.strokeStyle = pal.line; cx.lineWidth = 1;
}
/* satellite water temp at each entry's own spot and day, so many trips can be filtered by it */
let satting = false;
async function syncSat(loud) {
  if (satting || PREVIEW || !navigator.onLine) return null; satting = true; let n = 0, none = 0, err = null; const got = new Map();
  /* every entry with a position gets one, whether or not the weather service had anything for that day. The exact spot is tried first as part of a small square (about 3 miles across), and if the satellite has no reading right there (too close to land), the nearest water in the square is used. */
  const todo = entries().filter(e => !e.sample && e.lat != null && Date.now() - e.t > 6e5 && (!e.cond || e.cond.sat === undefined || (e.cond.sat === null && !e.cond.satNear)));
  for (const e of todo.slice(0, 400)) {
    const d = new Date(e.t).toISOString().slice(0, 10), la = +e.lat.toFixed(2), lo = +e.lon.toFixed(2), k = d + '|' + la + '|' + lo;
    if (!got.has(k)) got.set(k, await jget('erddap/griddap/jplMURSST41.json?' + encodeURIComponent(`analysed_sst[(${d}T09:00:00Z)][(${(la - .02).toFixed(2)}):(${(la + .02).toFixed(2)})][(${(lo - .02).toFixed(2)}):(${(lo + .02).toFixed(2)})]`)).then(j => { let best = null, bd = 9; for (const r of j.table.rows) { if (r[3] == null) continue; const q = (r[1] - e.lat) ** 2 + ((r[2] - e.lon) * Math.cos(e.lat * Math.PI / 180)) ** 2; if (q < bd) { bd = q; best = r[3]; } } return best == null ? null : +(best * 1.8 + 32).toFixed(1); }, x => { err = x; return undefined; }));
    const v = got.get(k); if (v === undefined) { if (Date.now() - e.t > 3 * 864e5) break; err = null; continue; } /* a new day is not out yet; an old day failing means the service is down, so stop */
    e.cond = e.cond || {}; e.cond.sat = v; e.cond.satNear = 1; await put(e); if (v == null) none++; else n++;
  }
  satting = false; if (n || none) changed();
  if (loud) toast(err != null ? 'The satellite service could not be reached' + (typeof err === 'number' ? ' (error ' + err + ')' : '') + '. ' + (n ? plural(n, 'entry', 'entries') + ' filled before it stopped.' : 'Nothing was filled.') : n ? 'Satellite water temp added to ' + plural(n, 'entry', 'entries') + (todo.length > 400 ? '. More to go: press again.' : '') : none ? 'The satellite has no reading at those positions' : 'Every entry with a position already has satellite water temp');
  return {n, none, err};
}

{ /* drag, pinch, wheel */
  const pt = new Map(); let moved = 0, gap = 0;
  const hit = a => snap(iy(cam.y - (a[1] - H / 2) / cam.s), cam.x + (a[0] - W / 2) / cam.s);
  const zoom = (k, x, y) => { const wx = cam.x + (x - W / 2) / cam.s, wy = cam.y - (y - H / 2) / cam.s; cam.s = Math.min(60000, Math.max(30, cam.s * Math.min(1.5, Math.max(.67, k)))); /* no further out than the whole Northeast coast, and no more than half again per step, so one hard flick of a wheel cannot throw the map across ten levels */ cam.x = wx - (x - W / 2) / cam.s; cam.y = wy + (y - H / 2) / cam.s; paint(); };
  /* buttons, keys and a double tap zoom in a short glide, using the same instant slide-and-stretch as a pinch, with one true redraw at the end */
  let gl = 0, tap = null; const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const glide = (k, x, y) => { const n = calm.matches ? 2 : 9, st = Math.pow(k, 1 / n); let i = 0; cancelAnimationFrame(gl); const go = () => { if (!calm.matches) moving = performance.now() + 250; zoom(st, x, y); if (++i < n && !calm.matches) gl = requestAnimationFrame(go); else if (i < n) go(); else { moving = 0; paint(); } }; go(); };
  const box = $('chart'), pos = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left - box.clientLeft, e.clientY - r.top - box.clientTop]; }; /* measured from the frame round the map, which stays put while the picture slides */
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (_) {} pt.set(e.pointerId, pos(e)); if (pt.size === 1) moved = 0; gap = 0; });
  cv.addEventListener('pointermove', e => { const a = pt.get(e.pointerId); if (!a) return; const b = pos(e); if (pt.size === 1) { const dx = b[0] - a[0], dy = b[1] - a[1]; moved += Math.abs(dx) + Math.abs(dy); cam.x -= dx / cam.s; cam.y += dy / cam.s; moving = performance.now() + 250; paint(); } pt.set(e.pointerId, b); if (pt.size === 2) { const [p, q] = [...pt.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (gap) { moving = performance.now() + 250; zoom(d / gap, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } gap = d; moved = 99; } });
  const up = e => { const a = pt.get(e.pointerId); pt.delete(e.pointerId); gap = 0; if (!pt.size && moving) { moving = 0; paint(); } if (a && e.type === 'pointerup' && moved < 8 && !pt.size && placing) { const p = hit(a); placeAt(p.lat, p.lon, p.name); } else if (a && e.type === 'pointerup' && moved < 8 && !pt.size && measure) { measure.push(hit(a)); paint(); } else if (a && e.type === 'pointerup' && moved < 8 && !pt.size) { const now = performance.now(); if (tap && now - tap[2] < 320 && Math.hypot(a[0] - tap[0], a[1] - tap[1]) < 32) { tap = null; glide(2, a[0], a[1]); return; } /* a second tap on the same place zooms in there */ tap = [a[0], a[1], now]; picked = hit(a); drawHits(); paint(); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  /* with a mouse, the readout follows the cursor */
  cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || pt.size) return; const a = pos(e); hover = {lat: iy(cam.y - (a[1] - H / 2) / cam.s), lon: cam.x + (a[0] - W / 2) / cam.s}; if (!pinRaf) pinRaf = requestAnimationFrame(() => { pinRaf = 0; readout(); }); pinExact(hover); });
  cv.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; hover = null; clearTimeout(exTimer); readout(); pinExact(picked); });
  cv.addEventListener('wheel', e => { e.preventDefault(); moving = performance.now() + 250; zoom(Math.exp(-e.deltaY * .0016), ...pos(e)); }, {passive: false});
  cv.addEventListener('keydown', e => { const m = {ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60]}[e.key]; if (m) { cam.x += m[0] / cam.s; cam.y -= m[1] / cam.s; paint(); e.preventDefault(); } else if (e.key === '+' || e.key === '=') glide(1.6, W / 2, H / 2); else if (e.key === '-') glide(.625, W / 2, H / 2); else if (e.key === 'Enter') { picked = {lon: cam.x, lat: iy(cam.y)}; drawHits(); paint(); } });
  $('zoom').addEventListener('click', e => { const z = e.target.dataset.z; if (z === undefined) return; if (+z) glide(+z, W / 2, H / 2); else { fit(); paint(); } });
  const ro = new ResizeObserver(paint); ro.observe($('chart'));
  const re = () => { pal = null; for (let i = charts.length; i--;) if (charts[i].b === 'contour') charts.splice(i, 1); paint(); }; matchMedia('(prefers-color-scheme:dark)').addEventListener('change', re); new MutationObserver(re).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
}
/* Layers menu: one button on the map opens a short list with an icon for each thing the map can show and each base map */
const MI = {heat: ICON.fish, rate: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z', temp: 'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0Z', chl: 'M5 19C5 10 10 5 19 5c0 9-5 14-14 14Zm0 0 9-9', cur: 'M3 8c4-3 8 3 13 0m0 0-3-3m3 3-3 3M3 16c4-3 8 3 13 0m0 0-3-3m3 3-3 3', wind: 'M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7', wave: 'M2 9c2.5-3 5-3 7.5 0s5 3 7.5 0 3-2 5-2M2 15c2.5-3 5-3 7.5 0s5 3 7.5 0 3-2 5-2',
  plain: 'M4 14c0-5 3-9 8-9s8 3 8 8-4 7-8 7-8-2-8-6Z', land: 'M3 20 9 8l4 7 3-4 5 9Z', depth: 'M4 6h16M4 12h10M4 18h6', full: 'M12 3v4m-4 0h8l2 9H6Zm-6 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0', more: 'M4 7h10m4 0h2M4 17h2m4 0h10M14 5v4M6 15v4', save: 'M12 4v11m-4-4 4 4 4-4M5 19h14', photo: 'M4 8h3l2-3h6l2 3h3v11H4Zm8 9a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z', contour: 'M3 7c4-3 6 3 9 0s6-3 9 0M3 12c4-3 6 3 9 0s6-3 9 0M3 17c4-3 6 3 9 0s6-3 9 0', rule: 'M3 17 17 3l4 4L7 21Zm4-4 2 2m1-5 2 2m1-5 2 2', me: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-6v3m0 14v3M2 12h3m14 0h3', stack: 'M12 3 3 8l9 5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5', big: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', small: 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5'};
const mi = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${MI[k]}"/></svg>`, SHOWS = {heat: 'Fish', rate: 'Fish per hour', ...LAYERS}, BASES = {plain: 'Plain outline', contour: 'Depth contours', land: 'Chart, land only', depth: 'Chart with depths', photo: 'Satellite photo'};
function drawMenu() {
  const on = layer || mode, b = baseMap(), B = (attr, k, n, hit) => `<button type="button" ${attr}="${k}" role="menuitemradio" aria-checked="${hit}">${mi(k)}<span>${n}</span></button>`;
  $('layBtn').innerHTML = mi('stack') + `<span>${SHOWS[on]}</span>`; $('layBtn').setAttribute('aria-label', 'Layers. Showing ' + SHOWS[on]);
  $('layMenu').innerHTML = '<h3>Show</h3><div role="group" aria-label="Show">' + Object.entries(SHOWS).map(([k, n]) => B('data-s', k, n, on === k)).join('') + '</div><h3>Base map</h3><div role="group" aria-label="Base map">' + Object.entries(BASES).map(([k, n]) => B('data-b', k, n, b === k)).join('') + `</div><div class="foot"><button type="button" data-a="layers">${mi('more')}<span>More options</span></button><button type="button" data-a="areas">${mi('save')}<span>Save area offline</span></button></div>`;
  $('fullBtn').innerHTML = mi($('chart').classList.contains('full') ? 'small' : 'big'); if (!$('meBtn').firstChild) { $('meBtn').innerHTML = mi('me'); $('msBtn').innerHTML = mi('rule'); }
}
const menu = open => { $('layMenu').hidden = !open; $('layBtn').setAttribute('aria-expanded', open); };
$('layBtn').addEventListener('click', () => menu($('layMenu').hidden));
$('layMenu').addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; menu(false); const s = t.dataset.s, b = t.dataset.b;
  if (s === 'heat' || s === 'rate') { mode = s; if (layer) setLayer(layer); else layUi(); } else if (s) { if (layer !== s) setLayer(s); }
  else if (b) { const c = cfg(); c.base = b; put(c); layUi(); } });
document.addEventListener('pointerdown', e => { if (!$('layMenu').hidden && !e.target.closest('#layMenu,#layBtn')) menu(false); });
/* Full screen: the map fills the whole phone screen. Done with the page's own layout because iPhones do not let a web page use the real full-screen mode. */
function setFull(on) { if ($('chart').classList.contains('full') === on) return; $('chart').classList.toggle('full', on); document.documentElement.classList.toggle('mapfull', on); $('fullBtn').setAttribute('aria-pressed', on); $('fullBtn').setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen map'); drawMenu(); paint(); }
document.addEventListener('keydown', e => { if (e.key === 'Escape') { menu(false); if (!$('dlg').open) setFull(false); } });
$('fcT').addEventListener('input', e => { fstep = +e.target.value; showFc(); });
$('monthRow').addEventListener('click', e => { const i = e.target.dataset.mo; if (i === undefined) return; f.months = f.months.includes(+i) ? f.months.filter(x => x !== +i) : [...f.months, +i]; drawMap(); });
let sideT = 0;
$('side').addEventListener('input', e => { const k = e.target.id.slice(2); if (e.target.id.startsWith('f-') && k in f) { f[k] = e.target.type === 'number' ? num(e.target.value) : e.target.value; clearTimeout(sideT); if (e.target.tagName === 'SELECT') drawMap(); else sideT = setTimeout(drawMap, 220); } }); /* a typed filter waits for a pause instead of redoing the whole map on every key */
function clearF() { Object.assign(f, {months: [], species: '', result: '', mode: '', year: '', dir: '', tide: '', q: '', t0: null, t1: null, d0: null, d1: null, wave: null, wind: null}); document.querySelectorAll('#side input').forEach(i => i.value = ''); onlyTrip = null; picked = null; layer = ''; lay = null; fc = null; fstep = 0; }
$('clearF').addEventListener('click', () => { clearF(); drawMap(); });
$('cal').addEventListener('click', e => { const b = e.target.closest('[data-cs]'); if (!b) return; f.species = b.dataset.cs === 'Unknown' ? '' : b.dataset.cs; f.months = [+b.dataset.cm]; picked = null; drawMap(); fit(); paint(); scrollTo({top: 0}); });

/* ---------- photos, tracks, files ---------- */
function choose(accept, multi) { return new Promise(r => { const i = document.createElement('input'); i.type = 'file'; if (accept) i.accept = accept; i.multiple = !!multi; i.hidden = true; document.body.append(i); i.onchange = () => { r([...i.files]); i.remove(); }; i.oncancel = () => { r([]); i.remove(); }; i.click(); }); }
async function addPhotos(tid) {
  const fs = await choose('image/*', true), t = items.get(tid); if (!fs.length) return; let bad = 0, n = 0;
  for (const fl of fs) try {
    const shot = L.exifTime(await fl.slice(0, 262144).arrayBuffer()), im = await createImageBitmap(fl, {imageOrientation: 'from-image'}).catch(() => createImageBitmap(fl)), k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .82)), p = {id: uid(), kind: 'photo', tripId: tid, t: shot}; if (t.sample) p.sample = 1;
    if (shot) { const near = entries().filter(e => e.tripId === tid && e.type === 'fish').map(e => [Math.abs(e.t - shot), e]).sort((a, z) => a[0] - z[0])[0]; if (near && near[0] < 45 * 6e4) { p.entryId = near[1].id; p.guess = 1; } }
    await putBlob('p-' + p.id, b); await put(p); n++;
  } catch (_) { bad++; }
  changed(); toast(plural(n, 'photo') + ' added' + (bad ? ', ' + bad + ' could not be read' : '') + (n ? '. Tap one to check which fish it is.' : '')); if (view !== 'trips') location.hash = 'trips';
}
function photoDlg(id) {
  const p = items.get(id), fs = entries().filter(e => e.tripId === p.tripId && e.type === 'fish').sort((a, b) => a.t - b.t);
  show(`<h2 id="dlgT">${p.t ? 'Taken at ' + clock(p.t) : 'Photo with no time on it'}</h2><img src="${urls.get(id)}" alt="Selected photo" style="max-width:100%;max-height:50vh;display:block;margin:10px auto"><label>Which fish is this?<select id="phE">${opt([['', 'Just a trip photo'], ...fs.map(e => [e.id, clock(e.t) + ', ' + headline(e)])], p.entryId)}</select></label><div class="acts"><button type="button" class="go" data-a="phsave" data-p="${esc(id)}">Save</button><button type="button" class="quiet" data-a="phdel" data-p="${esc(id)}">Delete photo</button></div>`);
}
async function importGpx(tid) {
  const fl = (await choose('.gpx,application/gpx+xml', false))[0]; if (!fl) return;
  const d = new DOMParser().parseFromString(await fl.text(), 'application/xml'), g = n => [...d.getElementsByTagNameNS('*', n)], sub = (e, n) => { const x = e.getElementsByTagNameNS('*', n)[0]; return x ? x.textContent.trim() : ''; };
  if (d.getElementsByTagName('parsererror').length) return toast('That file is not a GPX track');
  const pts = g('trkpt').map(p => [new Date(sub(p, 'time')).getTime(), +p.getAttribute('lat'), +p.getAttribute('lon')]).filter(p => p[0] && isFinite(p[1]) && isFinite(p[2])).sort((a, b) => a[0] - b[0]);
  const w = g('wpt').map(p => ({id: uid(), kind: 'spot', name: sub(p, 'name') || 'Waypoint', lat: +p.getAttribute('lat'), lon: +p.getAttribute('lon'), u: Date.now()})).filter(s => isFinite(s.lat) && isFinite(s.lon));
  const t = tid && items.get(tid); let k = 0;
  if (t && pts.length) { const a = pts.filter(p => p[0] > t.start - 72e5 && p[0] < (t.end || Date.now()) + 72e5); k = a.length; if (k) { t.track = a; for (const e of entries()) if (e.tripId === tid && e.lat == null) { const p = L.at(a, e.t); if (p) { e.lat = p[0]; e.lon = p[1]; e.acc = 0; await put(e); } } await put(t); } }
  if (w.length) await putMany(w);
  changed(); toast([k ? 'Track added, ' + k + ' points' : t && pts.length ? 'That track is from another day' : t && !w.length ? 'No timed track in that file' : '', w.length ? plural(w.length, 'spot') + ' added' : ''].filter(Boolean).join('. ') || 'Nothing to import');
}
async function give(name, blob) {
  if (PREVIEW) return toast('Saving files works in the installed app, not in this preview');
  const fl = new File([blob], name, {type: blob.type}); try { if (navigator.canShare && navigator.canShare({files: [fl]}) && /iPhone|iPad|Android/.test(navigator.userAgent)) { await navigator.share({files: [fl]}); return true; } } catch (x) { if (x.name === 'AbortError') return false; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); return true;
}
const b64 = b => new Promise(r => { const x = new FileReader(); x.onload = () => r(x.result); x.readAsDataURL(b); }), today = () => local(Date.now()).slice(0, 10);
let ready = null;
async function backup() {
  if (ready) { const ok = await give(ready.n, ready.b); if (ok) { await put(Object.assign(cfg(), {backed: Date.now()})); toast('Backup saved'); } ready = null; return draw(); }
  const parts = ['{"app":"offshorelog","v":1,"items":' + JSON.stringify([...items.values()].filter(o => !o.sample && o.kind !== 'cfg')) + ',"blobs":{']; let n = 0;
  for (const o of items.values()) if (!o.sample && !o.deleted && (o.audio || o.kind === 'photo')) { const id = (o.kind === 'photo' ? 'p-' : 'a-') + o.id, b = await getBlob(id); if (b) parts.push((n++ ? ',' : '') + JSON.stringify(id) + ':' + JSON.stringify(await b64(b))); }
  parts.push('}}'); ready = {n: 'offshore-log-' + today() + '.json', b: new Blob(parts, {type: 'application/json'})}; draw(); toast('Backup is ready. Press Save backup file.');
}
async function restore() {
  const fl = (await choose('.json,application/json'))[0]; if (!fl) return;
  try {
    const j = JSON.parse(await fl.text()); if (j.app !== 'offshorelog' || !Array.isArray(j.items)) throw 0;
    dropSample(true); const a = j.items.filter(o => o && typeof o.id === 'string' && ['trip', 'entry', 'spot', 'photo'].includes(o.kind) && !((items.get(o.id) || {}).u >= o.u)); await putMany(a);
    for (const k in j.blobs || {}) { const [h, d] = j.blobs[k].split(','), s = atob(d), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); await putBlob(k, new Blob([u], {type: (h.match(/data:([^;]+)/) || [])[1] || ''})); }
    changed(); toast(plural(a.length, 'record') + ' added');
  } catch (_) { toast('That file is not an Offshore Log backup'); }
}
function csv() {
  const j = join(), H = ['Trip', 'Date', 'Time', 'Kind', 'Fishing', 'Spot', 'Latitude', 'Longitude', 'Species', 'Landed', 'Kept', 'Lost', 'Smallest in', 'Biggest in', 'Weight lb', 'Bait', 'Rod position', 'Gear', 'Caught at ft', 'Water depth ft', 'Boat water temp F', 'Satellite water temp F', 'Model water temp F', 'Water color', 'Structure', 'Air F', 'Wind kt', 'Wind from', 'Waves ft', 'Wave period s', 'Pressure mb', 'Current kt', 'Tide', 'Hours from tide', 'Moon', 'Said', 'Notes', 'Approved'];
  return L.csv([H, ...entries().filter(e => !e.sample || PREVIEW).sort((a, b) => a.t - b.t).map(e => { const t = items.get(e.tripId) || {}, s = (j.inStop.get(e.id) || {}).entry || (e.type === 'start' ? e : {}), c = e.cond || {}, d = local(e.t).split('T'); return [tname(t), d[0], d[1], L.TYPES[e.type], L.MODES[s.mode], s.spot, e.lat, e.lon, e.species, e.count, e.kept, e.lost, e.sizeMin, e.sizeMax, e.weight, e.bait, e.position, e.gear, e.depthCaught, e.waterDepth ?? s.waterDepth, e.waterTemp, c.sat, c.sst, e.clarity, e.structure, c.air, c.wind, c.windDir != null ? L.compass(c.windDir) : '', c.wave, c.period, c.press, c.cur, c.tide ? c.tide.k : '', c.tide ? c.tide.h : '', L.moon(e.t), e.text, e.notes, e.status === 'approved' ? 'yes' : 'no']; })]);
}
function drawMore() {
  const c = cfg(), real = entries().filter(e => !e.sample).length;
  $('v-more').innerHTML = `<h1>More</h1>
  <section><h2>Backup</h2><p>Your log lives only on this phone. Clearing browser data or losing the phone erases it, so save a copy after each trip. The file holds your spots, photos and recordings.</p><p>${c.backed ? 'Last backup: ' + day(c.backed) : real ? 'Never backed up' : 'Nothing to back up yet'}</p><div class="row wrap"><button type="button" class="go" data-a="backup">${ready ? 'Save backup file' : 'Make a backup'}</button><button type="button" data-a="restore">Load a backup</button><button type="button" data-a="csv">Export spreadsheet</button></div></section>
  <section><h2>Speech</h2><p>Recordings turn into words on this phone a few seconds after you stop talking, with or without service. The speech model is a one-time download of about 100 MB, so get it on wifi before a trip.</p><p>${c.asr ? 'The speech model is on this phone.' : 'The speech model is not on this phone yet.'}</p>${c.asr ? '' : '<button type="button" class="go" data-a="getasr">Get the speech model</button>'}<label class="row"><input type="checkbox" id="c-later" ${c.later ? '' : 'checked'}> Process each recording right away. Turn this off to do them all back on land with the Process button in Review</label></section>
  <section><h2>Weather, waves and tide</h2><p>Air, wind, waves, current, water temp and tide from Open-Meteo, matched to each entry's hour and place. Tide is the hours before or after the nearest high or low water at that position. These are model estimates for an area. Water temp also comes from NOAA satellite pictures, which are used ahead of the model. What you say about the water always wins.</p><p>On the Map, pick Water temp, Current, Wind or Waves to see now and the next 7 days, then slide through time. To see the day of a past trip instead, open it in Trips and press Show on map. Layers need service. Forecasts come from weather and ocean models and show conditions, not where fish will bite.</p><p>Past entries get satellite water temp by themselves when you have service, as long as they have a position. If you never said a water temp, this is the one used.</p><div class="row wrap"><button type="button" data-a="weather">Fill in missing weather</button><button type="button" data-a="sat">Fill water temp from satellite</button></div></section>
  <section><h2>Spots</h2><p>${plural(spots().length, 'spot')} saved. Naming a wreck on the boat adds it, or bring in waypoints from your plotter as a GPX file.</p><button type="button" data-a="gpxs">Import waypoints</button></section>
  <section><h2>Setup</h2><div class="fields"><label>Boat<input id="c-boat" value="${esc(c.boat)}"></label><label>Home port<input id="c-port" value="${esc(c.port)}"></label><label class="full">Your name, for sharing trips later<input id="c-author" value="${esc(c.author)}"></label></div><label class="row"><input type="checkbox" id="c-dim" ${c.dim ? '' : 'checked'}> Keep the screen on during a trip, so the track has no gaps</label></section>
  <section><h2>About the chart</h2><p>Zoomed in and with service, the Map shows depth contours drawn from NOAA depth surveys, or NOAA's official electronic chart with its inlets and depths in feet. The Layers button on the Map chooses which, and what is drawn on top: wrecks, reefs, shipping lanes and work areas, all from NOAA charts and state records. Save area for offline, in the same menu, keeps the depths, contours and chart for the water on screen on this phone, so they show with no service.</p><p>Otherwise it shows a built-in outline. Its coastline and depth lines (200 and 1,000 meters) are from Natural Earth. For looking back at trips only, never for navigation.</p><p>Artificial reef sites and deployments, and New Jersey's named fishing grounds (Ocean Prime Fishing Areas), are from New Jersey Department of Environmental Protection GIS data. This app was developed using that data, but it has not been verified by NJDEP and is not state-authorized or endorsed. Chlorophyll and water temp are NOAA satellite data.</p></section>`;
}
$('v-more').addEventListener('change', e => { const k = e.target.id.slice(2); if (!e.target.id.startsWith('c-')) return; const c = cfg(); c[k] = e.target.type === 'checkbox' ? !e.target.checked : e.target.value.trim(); if (k === 'author') author = c.author; put(c); wake(); if (k === 'later') autoWords(); });
function dropSample(quiet) { const ids = [...items.values()].filter(o => o.sample).map(o => o.id); ids.forEach(i => items.delete(i)); store('items', s => ids.forEach(i => s.delete(i))).catch(failed); const c = cfg(); c.noSample = 1; put(c); joined = null; clearF(); cam = null; W = 0; if (!quiet) { location.hash = 'log'; changed(); } }
function tripDlg(t, fresh) {
  show(`<h2 id="dlgT">${fresh ? 'Add a past trip' : 'Edit trip'}</h2><div class="fields"><label class="full">Name<input id="t-name" value="${esc(t.name)}"></label><label>Started<input id="t-start" type="datetime-local" value="${local(t.start)}"></label><label>Ended<input id="t-end" type="datetime-local" value="${t.end ? local(t.end) : ''}"></label><label>Boat<input id="t-boat" value="${esc(t.boat)}"></label><label>Crew<input id="t-crew" value="${esc(t.crew)}"></label><label class="full">Notes<textarea id="t-notes" rows="3">${esc(t.notes)}</textarea></label></div><div class="acts"><button type="button" class="go" data-a="tsave" data-t="${esc(t.id)}">Save</button><button type="button" class="quiet" data-a="close">Close</button>${fresh ? '' : `<button type="button" class="quiet" data-a="tdel" data-t="${esc(t.id)}">Delete trip</button>`}</div>`);
}
let draftTrip = null;

/* ---------- one place for every button ---------- */
const act = {
  start() { if (!PREVIEW && all('trip').some(t => t.sample)) dropSample(true); newTrip(); changed(); },
  end() { const t = active(); if (rec) stopTalk(); t.end = Date.now(); put(t); wake(); fillFromTrack(); changed(); toast('Trip ended. Review it on land, then make a backup.', null, () => { delete t.end; put(t); gps(); wake(); changed(); }); syncWeather(); },
  locon() { gpsErr = ''; gps(true); drawLog(); }, gpsinfo() { const [c, m] = gpsState(); if (PREVIEW) return toast('Location works in the installed app, not in this preview'); show(`<h2 id="dlgT">${m}</h2>` + (gpsErr === 'blocked' ? blockedHtml() : `<p style="margin-top:10px">${fix ? L.ddm(fix.lat, 1) + ', ' + L.ddm(fix.lon, 0) + '<br>Updated ' + clock(fix.t) : 'No position yet. Indoors it can take a minute, so try near a window or outside.'}</p>${window.isSecureContext ? '' : '<p>This address is not https, so the phone will not share location.</p>'}`) + '<div class="acts"><button type="button" class="go" data-a="locon">Check again</button><button type="button" data-a="close">Close</button></div>'); },
  here() { const e = ed; if (!fix || Date.now() - fix.t > 6e4) { gps(true); return toast('Still finding your position. Try again in a moment.'); } Object.assign(e, {lat: fix.lat, lon: fix.lon, acc: fix.acc}); delete e.late; delete e.cond; pending.delete(e.id); put(e); changed(); edit(e); },
  pick() { placing = ed; $('dlg').close(); clearF(); if (view === 'map') drawMap(); else location.hash = 'map'; }, place1() { placing = nowhere()[0]; drawMap(); scrollTo(0, 0); }, unplace() { placing = null; drawMap(); }, toreview() { location.hash = 'review'; },
  async ok1(b) { const e = items.get(b.dataset.id); await approve(e); changed(); toast(e.type === 'fish' && e.lat == null ? 'Approved, but it needs a location to show on the map' : 'Approved', null, () => { e.status = 'draft'; put(e); changed(); }); syncWeather(); },
  async transcribe() { await transcribe(true); syncWeather(); }, /* Process: words first, then weather and tide for those entries */ getasr() { transcribe(true); }, async clear() { const w = waiting().filter(e => !L.flags(e, ctx(e)).length); for (const e of w) await approve(e); changed(); toast(plural(w.length, 'entry', 'entries') + ' approved', null, () => { w.forEach(e => { e.status = 'draft'; put(e); }); changed(); }); },
  reread() { ed.text = $('e-text').value.trim(); readWords(ed); delete ed.touched; put(ed); changed(); edit(ed); },
  usespot(b) { ed.spot = b.dataset.n; ed.touched = 1; put(ed); changed(); edit(ed); },
  async save() { const e = ed, was = e.status; if (document.activeElement) document.activeElement.blur(); await approve(e); joined = null; const nx = was !== 'approved' && view === 'review' && waiting().find(x => x.t > e.t && L.flags(x, ctx(x)).length); if (nx) { if (nx.status === 'raw' && nx.text) readWords(nx); draw(); edit(nx); } else $('dlg').close(); syncWeather(); },
  close() { $('dlg').close(); },
  spotsave() { if (picked) spotDlg(picked.lat, picked.lon, picked.name); }, spotnew() { spotDlg(); }, spotfc() { spotHold = 0; spotFc(true); },
  spotput() { const both = L.pair($('sp-la').value) || L.pair($('sp-lo').value), n = $('sp-n').value.trim(), la = both ? both[0] : L.coord($('sp-la').value, 1), lo = both ? both[1] : L.coord($('sp-lo').value, 0);
    if (!n) return toast('Give the spot a name'); if (la == null || lo == null) return toast((la == null ? 'Latitude' : 'Longitude') + ' could not be read. Try it like ' + (la == null ? "40 06.150 N" : "74 01.860 W"));
    if (spots().some(s => s.name.toLowerCase() === n.toLowerCase())) return toast('You already have a spot with that name');
    put({id: uid(), kind: 'spot', name: n, lat: la, lon: lo}); $('dlg').close(); spotHold = 0; changed(); toast('Saved ' + n + ' at ' + L.ddm(la, 1) + ', ' + L.ddm(lo, 0)); },
  spotdel(b) { const s = items.get(b.dataset.s); if (!s) return; s.deleted = 1; put(s); changed(); toast('Spot removed', null, () => { delete s.deleted; put(s); changed(); }); },
  spotgo(b) { const la = +b.dataset.la, lo = +b.dataset.lo; cam.x = lo; cam.y = my(la); cam.s = Math.max(cam.s, 1500); picked = {lat: la, lon: lo}; drawHits(); paint(); scrollTo({top: 0}); },
  areas() { areaDlg(); },
  areaput() { areaSave(($('ar-n').value || '').trim().slice(0, 60) || 'Saved area'); },
  areastop() { if (saving) saving.stop = true; },
  sectorput(b) { const s = SECTORS.find(x => x.id === b.dataset.s); if (s) sectorSave(s); },
  areago(b) { const a = areas().find(x => x.id === b.dataset.s); if (!a) return; $('dlg').close(); cam.x = (a.box.x0 + a.box.x1) / 2; cam.y = (a.box.y0 + a.box.y1) / 2; cam.s = Math.min(60000, Math.max(30, Math.min(W / (a.box.x1 - a.box.x0), H / (a.box.y1 - a.box.y0)))); paint(); },
  async areadel(b) { const a = areas().find(x => x.id === b.dataset.s); if (!a || saving || !confirm('Remove the saved maps for ' + a.name + '?')) return; const rest = areas().filter(x => x !== a), keep = new Set(rest.flatMap(areaKeys)); areasPut(rest);
    for (const key of areaKeys(a)) { if (keep.has(key) || !have.has(key)) continue; have.delete(key); const o = tiles.get(key); if (o) { tiles.delete(key); if (o.im.close) o.im.close(); } if (mapCache) mapCache.delete(turl(key)); } areaDlg('Removed'); paint(); },
  day(b) { const d = new Date(new Date(photoDay + 'T12:00:00Z').getTime() + (+b.dataset.d) * 864e5).toISOString().slice(0, 10); if (d > ymd(Date.now())) return; photoAuto = false; photoDay = d; dayUi(); paint(); },
  clearday() { photoAuto = false; clearDay(true); },
  mapme() { if (PREVIEW) return toast('Location works in the installed app, not in this preview'); if (gpsErr === 'blocked') return toast('Location is blocked. Press the GPS button at the top to see how to fix it'); if (fix && Date.now() - fix.t < 6e4) return goMe(); meWait = true; gps(true); toast('Finding your position'); },
  measure() { measure = measure ? null : []; $('msBtn').setAttribute('aria-pressed', Boolean(measure)); if (measure) { picked = null; drawHits(); $('toast').hidden = true; } paint(); },
  full() { setFull(!$('chart').classList.contains('full')); },
  layers() { /* what the Map draws: one base, and switches for everything laid over it. Kept in settings. */
    const c = cfg(), b = baseMap(), R = (v, n, hint) => `<label class="row"><input type="radio" name="ml-base" data-ml="base" value="${v}"${b === v ? ' checked' : ''}> <span>${n}<br><small>${hint}</small></span></label>`, C = (k, n) => `<label class="row"><input type="checkbox" data-ml="${k}"${c[k] ? '' : ' checked'}> ${n}</label>`;
    show(`<h2 id="dlgT">Map layers</h2><h3>Base map</h3>${R('plain', 'Plain outline', 'Built in, works with no service')}${R('contour', 'Depth contours', 'Depth lines with a few numbers in feet, drawn from NOAA depth surveys. The lightest and quickest to load. Tap or point anywhere for the depth there')}${R('land', 'NOAA chart, land only', 'Sharp coast and inlets with clear water. Best under wind, waves and water temp')}${R('depth', 'NOAA chart, land and depths', 'Adds soundings in feet and depth contours')}${R('photo', 'Satellite photo', 'A real photo from space for the day you pick, to judge water color. Sharp to about 100 ft on days a satellite passed. Black is no pass, white is cloud')}<p>Everything but the plain outline needs service and appears once you zoom in.</p><h3>On top</h3>${C('nofish', 'My fish')}${C('nonames', 'Spot names')}${C('nowrecks', 'Wrecks charted by NOAA')}${C('noreefs', 'New Jersey artificial reefs')}${C('nogrounds', 'Named fishing grounds')}${C('nolanes', 'Shipping lanes and work areas')}${C('nogrid', 'Latitude and longitude lines')}${C('noshade', 'Color for wind and wave strength')}${C('noarrows', 'Arrows for wind, waves and current')}<p>Fish, water temp, current, wind and waves are in the Layers menu on the map. Wrecks show once you zoom in. They come from NOAA charts for New Jersey and the New York Bight, and most have no name. Artificial reefs are the 17 New Jersey reef sites and every rock pile, ship, subway car and tank the state has recorded on them. Zoom in on a site to see each piece, and tap one for what it is and the state's own chart. Shipping lanes are blue dashes: traffic lanes, the zones between them, fairways and anchorages. Work areas are brown dots: dumping grounds, military firing areas and cable areas. Both are from NOAA charts, Cape May to Maine. Tap inside one for what it is. Named fishing grounds are small dots with a name: New Jersey's lumps, ridges, holes and canyons from the state's survey of ocean fishing grounds, and the banks, ledges and canyons NOAA charts name up to Maine.</p><div class="acts"><button type="button" class="go" data-a="close">Done</button></div>`);
  },
  del() { const e = ed; e.deleted = 1; put(e); $('dlg').close(); changed(); toast('Entry deleted', null, () => { delete e.deleted; put(e); changed(); }); },
  undo() { const u = undo; $('toast').hidden = true; if (u) u(); },
  backup, restore, csv() { give('offshore-log-' + today() + '.csv', new Blob(['\ufeff' + csv()], {type: 'text/csv'})); }, weather() { syncWeather(true); }, sat() { syncSat(true).then(r => { if (r === null) toast(navigator.onLine ? 'Already working on it' : 'You are offline'); }); }, gpxs() { importGpx(); },
  photos(b) { addPhotos(b.dataset.t); }, gpx(b) { importGpx(b.dataset.t); },
  onmap(b) { clearF(); onlyTrip = b.dataset.t; cam = null; W = 0; location.hash = 'map'; },
  addto(b) { const t = items.get(b.dataset.t), e = {id: uid(), kind: 'entry', tripId: t.id, t: t.start + 36e5, type: 'fish', status: 'draft', touched: 1}; put(e); changed(); edit(e); },
  tripedit(b) { tripDlg(items.get(b.dataset.t)); }, past() { const d = new Date(); d.setDate(d.getDate() - 1); d.setHours(6, 0, 0, 0); draftTrip = {id: uid(), kind: 'trip', start: d.getTime(), end: d.getTime() + 288e5, track: [], boat: cfg().boat}; tripDlg(draftTrip, true); },
  tsave(b) { const t = items.get(b.dataset.t) || draftTrip, s = new Date($('t-start').value).getTime(), e = new Date($('t-end').value).getTime(); if (!s || (e && e < s)) return toast('Check the start and end times'); if (!PREVIEW && !t.sample) { if (all('trip').some(x => x.sample)) dropSample(true); } Object.assign(t, {name: $('t-name').value.trim(), start: s, boat: $('t-boat').value.trim(), crew: $('t-crew').value.trim(), notes: $('t-notes').value.trim()}); if (e) t.end = e; put(t); $('dlg').close(); changed(); },
  tdel(b) { const t = items.get(b.dataset.t), es = entries().filter(e => e.tripId === t.id); [t, ...es].forEach(o => { o.deleted = 1; put(o); }); $('dlg').close(); changed(); toast('Trip deleted', null, () => { [t, ...es].forEach(o => { delete o.deleted; put(o); }); changed(); }); },
  phsave(b) { const p = items.get(b.dataset.p); p.entryId = $('phE').value || undefined; delete p.guess; put(p); $('dlg').close(); }, phdel(b) { const p = items.get(b.dataset.p); p.deleted = 1; put(p); $('dlg').close(); changed(); toast('Photo deleted', null, () => { delete p.deleted; put(p); changed(); }); }
};
document.addEventListener('click', v => {
  const b = v.target.closest('[data-a],[data-e],[data-p],[data-q]'); if (!b) return;
  if (b.dataset.q) { const e = items.get(b.dataset.q), k = b.dataset.k, x = b.dataset.v; if (k === 'edit') return edit(e); if (k === 'place') { ed = e; return act.pick(); } if (k === 'res') { if (x === 'lost') { e.lost = 1; e.count = 0; delete e.kept; } else { e.count = 1; e.kept = x === 'kept' ? 1 : 0; } delete e.open; } else e[k] = k === 'kept' ? +x : x; put(e); return changed(); }
  if (b.dataset.a) act[b.dataset.a](b); else if (b.dataset.e) { const e = items.get(b.dataset.e); if (e) edit(e); } else photoDlg(b.dataset.p);
});
$('talk').addEventListener('click', talk);
$('typeForm').addEventListener('submit', v => { v.preventDefault(); const x = $('typed').value.trim(); if (!x) return; const e = stamp({text: x}); $('typed').value = ''; toast('Saved: ' + headline(e)); });
$('clearSample').addEventListener('click', () => dropSample());
window.addEventListener('hashchange', route);

/* ---------- go ---------- */
(async () => {
  try { db = await openDb(); for (const o of await req(db.transaction('items').objectStore('items').getAll())) items.set(o.id, o); } catch (_) { db = null; if (!PREVIEW) saveBad = true; }
  author = cfg().author || '';
  if (!cfg().noSample && !all('trip').length) await putMany(L.sample());
  entries().forEach(e => { if (e.lat == null && Date.now() - e.t < LATE) pending.add(e.id); });
  if (wantGps()) gps(true); wake();
  route(); syncWeather(); autoWords(); setInterval(gpsCheck, 15000);
  if ('serviceWorker' in navigator && !PREVIEW && location.protocol.startsWith('http')) { const had = navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !rec && !$('dlg').open) location.reload(); }); navigator.serviceWorker.register('sw.js').catch(() => {}); }
})();
}
