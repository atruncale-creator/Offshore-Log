{
'use strict';
const L = window.L, $ = id => document.getElementById(id), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const PREVIEW = window.self !== window.top || !!window.claude;
/* ---------- Rising tide (offshore-31): the one waiting mark inside the app ----------
   The owner's artwork: the G fills with water and empties. Its shape is put in the page once (below) and every mark points at it, so any number can show at a time. tide() gives the mark for a place that is drawn once; tide(key) is for a place that is drawn again while it waits (a progress count, a forecast panel): the key remembers when that wait began, so a redraw neither hides the mark again nor starts its motion over. c: 'm' the 64 px block for an empty panel, 'g' the size of a Weather dial, 'on' shown at once (the caller has already waited). It shows after 0.3 s of waiting, so a quick answer never flashes it, is hidden from screen readers (the words beside it are the status), and takes the colour of the words it sits with. waitBtn(b) puts it on a pressed button until the returned function is called. Styles: the end of app.css. */
document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><clipPath id="gh-tide-clip"><path id="gh-tide-g" clip-rule="evenodd" fill-rule="evenodd" d="M500.9 861.7C392.6 857.7 291.4 803 228.7 714.5C183.8 651.1 161 573.9 164.5 497.1C168.9 399.5 212.8 309.3 286.6 246.1C356.6 186.3 447 156.4 538.8 162.9C609.6 167.9 677 194.2 732.9 238.8C758.1 258.9 769.9 289 764.7 320.1C759.4 352.6 735 379.5 703 388.1C690.7 391.4 676.9 391.8 664.5 389.4C628 382.1 600.1 351.6 596.5 315C595.9 309.1 595.7 307.5 595.1 304.6C590.7 282.5 573.4 264.2 551.5 258.4C538 254.8 509 254 485.6 256.6C391.5 267.2 310.5 328.9 275.5 416.9C248.6 484.5 251.6 560.3 283.8 625.6C300.3 659.2 324.1 688.8 353.4 712.4C424.4 769.4 520.8 784.6 605.9 752C654.5 733.4 696.1 700.7 725.7 657.9C740.9 635.8 752.4 611.9 760.2 585.9C760.9 583.5 761.6 581.4 761.6 581.2C761.8 580.8 756.4 580.8 650.1 580.8C538.5 580.8 538.5 580.8 538.5 581.4C538.5 585.3 541.3 600 544 610.2C546.6 619.9 552 636.8 555.4 646C556 647.7 556.5 649.1 556.4 649.1C556.4 649.2 552.5 645.4 547.7 640.8C483.7 578.5 425.5 538.1 368.4 516.2C365.3 515 362.8 514 362.9 513.9C363.3 513.7 378 510.1 385.2 508.5C437.4 496.6 487.9 490.2 544.8 488.2C557.7 487.7 775.8 487.7 783.2 488.2C798.8 489.2 808.9 491.1 818.8 495C838.5 502.8 852.4 518.5 857.5 538.5C861.9 555.8 860 575.4 850.9 607.5C831 677.5 789.6 739.9 733 785.1C667.1 837.8 585.1 864.9 500.9 861.7ZM687.9 346.9C703.8 344 716.2 333 720.7 317.8C727.4 295.5 714.1 271.9 691.6 266C668.2 259.9 645 274.5 640.2 298.4C639.4 302.4 639.4 309.6 640.2 313.7C643.1 328.2 653.3 340.2 666.8 345C670.1 346.1 672.3 346.6 677.4 347.4C678.9 347.6 685.9 347.3 687.9 346.9Z"/></clipPath><path id="gh-tide-v" d="M-400 0q100-46 200 0t200 0q100-46 200 0t200 0q100-46 200 0t200 0q100-46 200 0t200 0q100-46 200 0t200 0V1200H-400z"/></defs></svg>');
const tideSeen = new Map(), tide = (k, c) => { let st = ''; if (k) { const t = performance.now(), w = tideSeen.get(k), t0 = w && t - w[1] < 8000 ? w[0] : t; tideSeen.set(k, [t0, t]); st = ` style="--d:${Math.max(0, Math.round(300 - (t - t0)))}ms;--t:-${(t / 1000 % 4.8).toFixed(2)}s"`; } return `<span class="tw${c ? ' ' + c : ''}" aria-hidden="true"${st}><svg class="gh-tide" viewBox="112 112 800 800" focusable="false"><use href="#gh-tide-g" fill="currentColor" opacity=".16"/><g clip-path="url(#gh-tide-clip)"><g class="gh-tide-l" fill="currentColor"><use class="gh-tide-k" href="#gh-tide-v" opacity=".45"/><g transform="translate(0 34)"><use class="gh-tide-w" href="#gh-tide-v"/></g></g></g></svg></span>`; },
  waitBtn = b => { if (!b || !b.isConnected) return () => {}; const t = setTimeout(() => { if (b.isConnected && !b.querySelector('.tw')) b.insertAdjacentHTML('afterbegin', tide('', 'on')); }, 300); b.setAttribute('aria-busy', 'true'); return () => { clearTimeout(t); b.removeAttribute('aria-busy'); const w = b.querySelector('.tw'); if (w) w.remove(); }; };
/* the typeface for words drawn on the map: the same one the page uses, read from --font in app.css so a new font is changed in one place */
const cssFont = (k, d) => (getComputedStyle(document.documentElement).getPropertyValue(k) || '').trim() || d, FONT = cssFont('--font', 'Saira,Arial,sans-serif'), FONT_DISPLAY = cssFont('--font-display', '"Saira Condensed","Arial Narrow",Arial,sans-serif'), FONT_DATA = cssFont('--font-data', '"Chakra Petch",Arial,sans-serif'); /* FONT: sentences and buttons. FONT_DISPLAY: headlines and the name. FONT_DATA: numbers, labels and the names on the map */
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], MONF = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
/* Formatters are made once. Making one on every call (what toLocaleTimeString does) was a large share of each map redraw. */
const fmt = o => { let f = null; return t => { const d = new Date(t); return isNaN(d) ? 'Invalid Date' : (f || (f = new Intl.DateTimeFormat([], o))).format(d); }; }; /* each formatter is made the first time it is used, not all ten while the app is starting */
const clock = fmt({hour: 'numeric', minute: '2-digit'}), day = fmt({month: 'short', day: 'numeric', year: 'numeric'}), wkHour = fmt({weekday: 'short', hour: 'numeric'});
const num = v => { const n = parseFloat(v); return isNaN(n) ? null : n; };
/* a record that comes from a backup file or from the account: every field the app keeps as a number is made a number again (text that is not a number loses the characters that could make markup, anything else is dropped), so nothing planted in a number field can reach a screen as markup */
const NUMK = new Set('t u lat lon acc count kept lost rods sizeMax sizeMin waterDepth whole weight depthCaught waterTemp late slide secs touched start end depth'.split(' '));
const numf = v => v == null || typeof v === 'number' || typeof v === 'boolean' ? v : typeof v === 'string' ? (v.trim() !== '' && isFinite(+v) ? +v : v.replace(/[<>"'&`]/g, '')) : undefined;
function recTidy(o) { for (const k in o) if (NUMK.has(k)) o[k] = numf(o[k]); (function w(c) { if (c && typeof c === 'object') for (const k in c) { if (c[k] && typeof c[k] === 'object' && !Array.isArray(c[k])) w(c[k]); else if (!/^(k|id|n)$/.test(k)) c[k] = numf(c[k]); } })(o.cond); return o; }
const plural = (n, s, p) => n + ' ' + (n === 1 ? s : p || s + 's');
const lsGet = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const cssMany = list => { const box = document.createElement('div'), es = list.map(([n, map]) => { const e = document.createElement('i'); if (map) e.className = 'mapc'; e.style.color = 'var(--' + n + ')'; box.append(e); return e; }); document.body.append(box); const out = es.map(e => getComputedStyle(e).color); box.remove(); return out; }; /* many colours read in one go: each separate read made the browser work out the whole page's styles again, 23 times over for one palette on a slow processor */
const css = (n, map) => { const e = document.createElement('i'); if (map) e.className = 'mapc'; /* the map's colours follow the device's light or dark setting; the interface's do not (see app.css) */ e.style.color = 'var(--' + n + ')'; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };

/* ---------- storage: everything stays on this device ---------- */
let db = null, items = new Map(), mem = new Map(), author = '', tour = null; /* tour: the tour is running. items then holds only its examples, and the real log waits in tour.real (see the tour) */
const req = r => new Promise((a, b) => { r.onsuccess = () => a(r.result); r.onerror = () => b(r.error); });
const openDb = () => new Promise((a, b) => { const r = indexedDB.open('offshorelog', 1); r.onupgradeneeded = () => { r.result.createObjectStore('items', {keyPath: 'id'}); r.result.createObjectStore('blobs'); }; r.onsuccess = () => a(r.result); r.onerror = () => b(r.error); r.onblocked = () => b(Error('blocked')); });
let saveBad = false;
const store = (n, fn) => db ? new Promise((a, b) => { const t = db.transaction(n, 'readwrite'); fn(t.objectStore(n)); t.oncomplete = a; t.onerror = t.onabort = () => b(t.error); }) : Promise.resolve();
const failed = e => { saveBad = true; status(); toast('This device could not save that: ' + (e && e.name === 'QuotaExceededError' ? 'storage is full' : 'storage error') + '. Make a backup now.'); };
let rev = 0;
/* Account: with a signed-in account, changed records wait in a list and are copied up when there is service. The log on this device stays the working copy. */
const SB = location.hostname === 'localhost' && lsGet('sbtest') || 'https://xurpouqepgnvquppptpz.supabase.co', SBK = 'sb_publishable_zAClsOfx3F75XOTYS3Wp7w_X2B3VN3G', SYNCK = ['trip', 'entry', 'spot'];
let acct = null, dirty = new Set(), upping = false, syncTim = 0, syncErr = '';
try { acct = JSON.parse(lsGet('acct')); dirty = new Set(JSON.parse(lsGet('syncq')) || []); } catch (_) {}
const acctSave = () => { try { acct ? localStorage.setItem('acct', JSON.stringify(acct)) : localStorage.removeItem('acct'); } catch (_) {} };
const dirtySave = () => { try { localStorage.setItem('syncq', JSON.stringify([...dirty])); } catch (_) {} };
const synced = o => !o.sample && o.id !== 'cfg' && SYNCK.includes(o.kind);
function mark(o) { if (!acct || !synced(o)) return; if (!dirty.has(o.id)) { dirty.add(o.id); dirtySave(); } syncSoon(); }
function syncSoon(ms) { if (!acct || acct.out || syncTim) return; syncTim = setTimeout(() => { syncTim = 0; sync(); }, ms || (active() ? 12e4 : 4000)); } /* during a trip the track changes every few seconds, so it goes up every two minutes, not on each fix */
function put(o) {
  if (tour ? !(tour.real.get(o.id) === o && !o._tour) : o._tour) { if (!tour) return Promise.resolve(); o._tour = 1; rev++; o.u = Date.now(); items.set(o.id, o); return Promise.resolve(); } /* the tour's examples, its copy of the settings and anything made while it runs: kept in memory only, never in the log's store and never copied up. One that turns up after the tour has ended is dropped */
  rev++; o.u = Date.now(); if (!o.sample && !o.author) o.author = author; mark(o); (tour ? tour.real : items).set(o.id, o); return store('items', s => s.put(o)).catch(failed); } /* a real record saved while the tour runs (words arriving for a recording, say) goes to the real log as always */
const putMany = a => { rev++; const m = tour ? tour.real : items; a.forEach(o => { m.set(o.id, o); mark(o); }); return store('items', s => a.forEach(o => s.put(o))).catch(failed); };
const putBlob = (id, b) => { mem.set(id, b); return store('blobs', s => s.put(b, id)).then(() => { if (db) mem.delete(id); }).catch(failed); };
const getBlob = id => mem.has(id) ? Promise.resolve(mem.get(id)) : db ? req(db.transaction('blobs').objectStore('blobs').get(id)) : Promise.resolve(null);
/* every record of one kind. The list is worked out once per change to the log, not on every ask: with years of entries the app asks dozens of times a screen. Each caller gets its own copy to sort or cut. */
let allWas = '', allBy = new Map();
const all = k => { const key = rev + '|' + items.size; if (key !== allWas) { allWas = key; allBy = new Map(); } let a = allBy.get(k); if (!a) allBy.set(k, a = [...items.values()].filter(o => o.kind === k && !o.deleted)); return a.slice(); };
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
  let target = null, late = false;
  if (e.type === 'update') { const fs = (j.by.get(e.tripId) || []).filter(x => x.type === 'fish' && x.t <= e.t).sort((a, b) => b.t - a.t); target = items.get(e.target) || fs.find(x => x.count == null && x.lost == null) || null; if (!target && fs[0] && e.t - fs[0].t < 9e5 && F.fish.some(k => e[k] != null) && F.fish.every(k => e[k] == null || fs[0][k] == null)) { target = fs[0]; late = true; } } /* an update belongs to the last bite still without an outcome; failing that (offshore-31) to the fish logged just before it, within a quarter of an hour, when it only adds what that fish does not have yet (the bait said after the catch). Review shows which fish it will be added to, and nothing is added until it is approved. late marks that second kind: it is a guess about a fish that was already complete, so "Approve complete entries" leaves it for its own press */
  return {inStop: j.inStop.has(e.id), near, target, late};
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
/* Which way the boat is going: the course over ground from the GPS while it is moving. Nothing is made up when it is not: stopped or drifting, the phone's compass is used if the person turned it on, and is drawn differently because it shows where the phone points, not the boat. */
let way = null, comp = null, compOn = false, compDrew = null; const wayLog = [], WAYKT = 1;
const turn = (a, b) => ((b - a + 540) % 360) - 180;
const cog = (a, b, c, d) => { const r = Math.PI / 180, y = Math.sin((d - b) * r) * Math.cos(c * r), x = Math.cos(a * r) * Math.sin(c * r) - Math.sin(a * r) * Math.cos(c * r) * Math.cos((d - b) * r); return (Math.atan2(y, x) / r + 360) % 360; };
function wayFix(c, n) {
  wayLog.push(n); while (wayLog.length > 14 || n.t - wayLog[0].t > 9e4) wayLog.shift();
  let deg = null, kt = c.speed != null && isFinite(c.speed) && c.speed >= 0 ? c.speed * 1.94384 : null;
  if (kt != null && kt >= WAYKT && c.heading != null && isFinite(c.heading)) deg = c.heading; /* the phone's own course, given only while moving */
  else if (kt == null || kt >= WAYKT) for (let i = wayLog.length - 2; i >= 0; i--) { /* else from two fixes far enough apart to mean something: 4 seconds or more, and further than the GPS could be wrong by */
    const o = wayLog[i], dt = (n.t - o.t) / 1000, d = L.nm(o.lat, o.lon, n.lat, n.lon) * 1852; if (dt < 4) continue;
    if (d >= Math.max(15, 1.5 * Math.max(n.acc, o.acc))) { const v = d / dt * 1.94384; if (kt == null) kt = v; if (v >= WAYKT) deg = cog(o.lat, o.lon, n.lat, n.lon); break; }
    if (dt > 20 && kt == null) { kt = d / dt * 1.94384; break; }
  }
  if (deg != null && way && way.deg != null && n.t - way.t < 15e3) { const dv = turn(way.deg, deg); if (Math.abs(dv) < 60) deg = (way.deg + dv * .6 + 360) % 360; } /* eased so the boat does not twitch; a real turn still shows at once */
  way = {deg, kt, t: n.t};
}
const wayNow = () => fix && way && way.deg != null && fix.t - way.t < 2e4 && Date.now() - way.t < 3e4 ? way : null;
const compNow = () => comp && Date.now() - comp.t < 5e3 ? comp : null;
let compAsked = false;
function compStart(force) { /* only ever from a press: an iPhone asks the person before it shares the compass */
  const D = window.DeviceOrientationEvent; if (compOn || PREVIEW || !D || (compAsked && !force)) return; compAsked = true;
  const go = () => { if (compOn) return; compOn = true; const h = e => {
    let d = typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0 ? e.webkitCompassHeading : e.absolute && typeof e.alpha === 'number' ? 360 - e.alpha : null; if (d == null) return;
    d = (d + ((screen.orientation && screen.orientation.angle) || window.orientation || 0) + 720) % 360; comp = {deg: d, t: Date.now()};
    if (view === 'map' && cam && !wayNow() && (!compDrew || Math.abs(turn(compDrew.deg, d)) > 4) && (!compDrew || comp.t - compDrew.t > 200)) { compDrew = comp; paint(); } };
    window.addEventListener('deviceorientationabsolute', h); window.addEventListener('deviceorientation', h); };
  if (typeof D.requestPermission === 'function') D.requestPermission().then(r => { if (r === 'granted') go(); else if (force) toast('The compass was not allowed, so the boat shows its direction only while moving'); }).catch(() => {}); else go();
}
const waySay = () => { const w = wayNow(), c = compNow(); return w ? 'Course ' + Math.round(w.deg) % 360 + '° true, ' + (w.kt == null ? '' : w.kt.toFixed(1) + ' kt') : (way && way.kt != null && fix && Date.now() - way.t < 3e4 ? 'Not moving enough to tell a course (' + way.kt.toFixed(1) + ' kt)' : 'No course yet') + (c ? '. Device compass ' + Math.round(c.deg) % 360 + '° magnetic: the way the device points, not the boat' : ''); };
/* The path of a running trip is written to the phone at most once a minute, not on every new point: each write stores the whole trip again, and by the afternoon that is a lot of writing every 20 seconds. Points wait in memory for up to a minute and are written at once when the app is hidden or closed, so a crash can cost no more than the last minute of path. Entries, recordings and their positions are still written the moment they are made. */
let trkDue = null, trkAt = 0, trkTim = 0;
function trkSave(now) { if (!trkDue) return; const left = 6e4 - (Date.now() - trkAt); if (!now && left > 0) { if (!trkTim) trkTim = setTimeout(() => { trkTim = 0; trkSave(); }, left + 50); return; } const t = trkDue; trkDue = null; trkAt = Date.now(); if (items.get(t.id) === t) put(t); }
document.addEventListener('visibilitychange', () => { if (document.hidden) trkSave(true); }); window.addEventListener('pagehide', () => trkSave(true));
function onFix(p) {
  const n = {lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, t: Date.now()};
  if (fix && n.t - fix.t < 2e4 && n.acc > fix.acc * 3 && n.acc > 60) return; /* do not swap a good fix for a rough one */
  fix = n; gpsErr = ''; wayFix(p.coords, n); if (!cfg().loc) put(Object.assign(cfg(), {loc: 1}));
  let hit = false;
  for (const id of pending) { const e = items.get(id), gap = e ? n.t - e.t : Infinity; if (!e || gap > LATE) { pending.delete(id); continue; } if (e.lat == null || (gap < 6e4 && n.acc < e.acc)) { Object.assign(e, {lat: n.lat, lon: n.lon, acc: n.acc}); if (gap > 6e4) e.late = Math.round(gap / 6e4); put(e); hit = true; } if (n.acc < 50 || gap > 6e4) pending.delete(id); }
  const t = active();
  if (t && n.acc < 150) { const k = t.track || (t.track = []), l = k[k.length - 1]; if (!l || (n.t - l[0] > 2e4 && L.nm(l[1], l[2], n.lat, n.lon) > .015) || n.t - l[0] > 12e4) { k.push([n.t, +n.lat.toFixed(6), +n.lon.toFixed(6)]); trkDue = t; trkSave(); } }
  status(); if (hit) { joined = null; if (!$('dlg').open) draw(); }
  if (defView && cam && W && !placing && !onlyTrip && cam.x === -73.4 && cam.s === W / 5) { defView = false; cam = {x: n.lon, y: my(n.lat), s: W / 1.5}; }
  if (view === 'map' && cam) { if (meWait) { meWait = false; $('meBtn').classList.remove('wait'); goMe(); } else paint(); }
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
function gpsCheck() { trkSave(); if (wantGps() && gpsErr !== 'blocked' && (watch === null || Date.now() - Math.max(gpsAt, fix ? fix.t : 0) > 45e3)) gps(true); else if (!wantGps() && watch !== null && !active()) { navigator.geolocation.clearWatch(watch); watch = null; } status(); }
function fillFromTrack() { let n = 0; for (const e of entries()) if (e.lat == null) { const t = items.get(e.tripId), p = t && L.at(t.track, e.t); if (p) { e.lat = p[0]; e.lon = p[1]; e.acc = 0; put(e); n++; } } if (n) joined = null; }
async function wake() { try { if (active() && !cfg().dim && navigator.wakeLock && document.visibilityState === 'visible') { if (!lock || lock.released) lock = await navigator.wakeLock.request('screen'); } else if (lock) { lock.release(); lock = null; } } catch (_) {} }
document.addEventListener('visibilitychange', () => { wake(); if (wantGps() && gpsErr !== 'blocked') gps(true); status(); });
function gpsState() {
  if (PREVIEW) return ['off', 'Preview, no GPS'];
  if (gpsErr === 'blocked') return ['bad', 'Location blocked']; if (gpsErr === 'none') return ['bad', 'No GPS here'];
  if (fix && Date.now() - fix.t < 9e4) { const ft = Math.max(1, Math.round(fix.acc * 3.281)); const w = wayNow(); return [ft < 200 ? 'ok' : 'mid', (ft < 5280 ? 'GPS ±' + ft + ' ft' : 'GPS rough') + (w ? ' · ' + Math.round(w.deg) % 360 + '°' + (w.kt == null ? '' : ' ' + w.kt.toFixed(1) + ' kt') : '')]; }
  return wantGps() ? ['mid', 'Finding GPS'] : ['off', 'Location off'];
}
let statusWas = '';
function status() { const [c, m] = gpsState(), h = (saveBad ? '<span class="pill bad">Not saving</span>' : '') + (navigator.onLine ? '' : '<span class="pill off">Offline</span>') + `<button type="button" class="pill ${c}" data-a="gpsinfo">${m}</button>`; if (h !== statusWas) { $('status').innerHTML = statusWas = h; document.documentElement.classList.toggle('st2', saveBad || !navigator.onLine); } } /* rewritten only when it changes: it is asked for on every GPS fix, and a button replaced mid-press loses the press */

/* ---------- logging ---------- */
let keptAsk = false; const keepAsk = () => { if (keptAsk || PREVIEW || tour) return; keptAsk = true; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); }; /* the device is asked once a visit not to clear the log: when a trip starts and (offshore-31) when any entry is saved */
function newTrip() { const t = {id: uid(), kind: 'trip', start: Date.now(), track: [], name: '', boat: cfg().boat || '', port: cfg().port || ''}; put(t); gps(true); wake(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); return t; }
function stamp(o) {
  if (!PREVIEW && all('trip').some(t => t.sample)) dropSample(true);
  const t = active() || newTrip(), now = Date.now(), ok = fix && now - fix.t < 3e4; if (!PREVIEW && !ok) gps(true);
  const e = Object.assign({id: uid(), kind: 'entry', tripId: t.id, t: now, type: 'note', status: 'raw'}, ok ? {lat: fix.lat, lon: fix.lon, acc: fix.acc} : {}, o);
  if (!ok || fix.acc > 50) pending.add(e.id);
  if (e.text) readWords(e);
  put(e); changed(); keepAsk(); return e;
}
let rec = null;
async function talk() {
  if (rec) return stopTalk();
  const e = stamp({audio: false}), r = rec = {e, chunks: [], start: Date.now()};
  live.add(e.id); if (auto() && !ear) hear(null).catch(() => {}); /* wake the speech model while you talk */
  if (navigator.vibrate) navigator.vibrate(60);
  $('talk').classList.add('on'); sayShow(true); $('talkMain').textContent = 'Getting the mic'; $('talkSub').textContent = 'Position and time are saved';
  try {
    if (!navigator.mediaDevices || !window.MediaRecorder) throw Error('nomic');
    r.stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: true, autoGainControl: true}});
    if (rec !== r) { live.delete(e.id); r.stream.getTracks().forEach(x => x.stop()); changed(); toast('Time and place saved, but no sound was recorded'); return; } /* pressed again before the mic was ready */
    const type = ['audio/webm;codecs=opus', 'audio/mp4'].find(x => MediaRecorder.isTypeSupported(x));
    r.mr = new MediaRecorder(r.stream, type ? {mimeType: type} : {});
    const save = () => { if (r.chunks.length) { if (!e.audio) { e.audio = true; put(e); } return putBlob('a-' + e.id, new Blob(r.chunks, {type: r.mr.mimeType || type || 'audio/mp4'})); } };
    r.mr.ondataavailable = v => { if (v.data.size) { r.chunks.push(v.data); save(); } };
    r.mr.onstop = async () => { r.stream.getTracks().forEach(x => x.stop()); await save(); live.delete(e.id); e.secs = Math.round((Date.now() - r.start) / 1000); await put(e); if (e.audio && !cfg().mic) put(Object.assign(cfg(), {mic: 1})); changed(); if (!e.audio) toast('Time and place saved, but no sound was recorded'); autoWords(); };
    r.start = Date.now(); r.mr.start(4000);
    $('talkMain').textContent = 'Listening'; const tick = () => { if (rec !== r) return; const s = Math.floor((Date.now() - r.start) / 1000); $('talkSub').textContent = 'Press to finish. ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (s > 300) stopTalk(); else setTimeout(tick, 500); }; tick();
  } catch (x) {
    rec = null; live.delete(e.id); resetTalk();
    toast(PREVIEW ? 'The mic does not work in this preview. Type the entry instead.' : x.name === 'NotAllowedError' ? 'The mic is blocked, but the time and place were saved' : 'No mic available, but the time and place were saved', e);
    if (PREVIEW) { items.delete(e.id); store('items', s => s.delete(e.id)); const t = items.get(e.tripId); if (!entries().some(y => y.tripId === t.id)) { items.delete(t.id); store('items', s => s.delete(t.id)); } changed(); $('typed').focus(); }
  }
}
function stopTalk() { const r = rec; rec = null; resetTalk(); if (navigator.vibrate) navigator.vibrate([40, 60, 40]); if (r.mr && r.mr.state !== 'inactive') r.mr.stop(); }
function resetTalk() { $('talk').classList.remove('on'); sayShow(false); $('talkMain').textContent = 'Talk'; $('talkSub').textContent = 'Time and position save the moment you press'; }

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
  return `<button type="button" class="item" data-e="${esc(e.id)}"><span class="lead">${(e.type === 'fish' && !(e.audio && !e.text && !e.touched) && fishPic(e.species)) || icon(e.audio && !e.text && !e.touched ? 'audio' : e.type)}<time>${clock(e.t)}</time></span><span><b>${hearing === e.id && !(rec && rec.e === e) && e.audio && !e.text && !e.touched ? tide('hr') : ''}${esc(rec && rec.e === e ? 'Recording now' : e.audio && !e.text && !e.touched ? hearing === e.id ? 'Processing' : 'Recording' + (e.secs ? ', ' + plural(e.secs, 'second') : e.secs === 0 ? ', under 1 second' : '') : headline(e))}</b>${sub ? '<span>' + esc(sub) + '</span>' : ''}${e.text ? '<q>“' + esc(e.text) + '”</q>' : e.notes ? '<q>' + esc(e.notes) + '</q>' : ''}${noLoc ? `<span class="fl"><span>${pending.has(e.id) ? 'Finding location' : 'No location'}</span></span>` : ''}${flags ? flagHtml(flags) : ''}</span></button>`;
}

/* ---------- screens ---------- */
let view = '';
function route() { const was = view, h0 = location.hash.slice(1), h = h0.startsWith('more/') ? 'more' : h0; msec = h === 'more' ? h0.slice(5) : ''; /* a part of Settings has its own address, #more/<part>, so Back and links work */ if (was && was !== (['log', 'review', 'map', 'trips', 'more'].includes(h) ? h : 'map') && !$('toast').hidden && Date.now() - toastAt > 300) toastOff(); /* a message belongs to the page it came up on, unless the same press raised it and changed the page */ view = ['log', 'review', 'map', 'trips', 'more'].includes(h) ? h : 'map'; /* the map is home. Review and settings are still pages with their own address, opened from Log and from the gear, so links, sign-in and the Back button keep working */
  const tab = view === 'review' ? 'log' : view, de = document.documentElement; de.classList.toggle('maphome', view === 'map'); de.dataset.view = view; if (view !== 'map') panelShut();
  document.querySelectorAll('.view').forEach(v => v.hidden = v.id !== 'v-' + view); document.querySelectorAll('nav a').forEach(a => a.dataset.v === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); view === 'more' ? $('gear').setAttribute('aria-current', 'page') : $('gear').removeAttribute('aria-current'); draw(); scrollTo(0, 0); }
let revTok = 0;
const waiting = () => entries().filter(e => e.status !== 'approved').sort((a, b) => a.t - b.t);
let msec = ''; /* the part of Settings that is open; empty for its list */
function draw() {
  if (view !== 'map') setFull(false);
  const smp = !tour && all('trip').some(t => t.sample); $('sampleBar').hidden = !smp; document.documentElement.classList.toggle('samp', smp);
  const n = waiting().length; $('badge').hidden = !n; $('badge').textContent = n; status();
  $('revGo').innerHTML = n ? `<a class="revgo" href="#review"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg><span>Check my entries</span><b>${n}</b></a>` : ''; /* Review is a button inside Log, shown when something is waiting */
  ({log: drawLog, review: drawReview, map: drawMap, trips: drawTrips, more: drawMore})[view]();
}
const ICON = {fish: 'M3 12c4-6 11-6 15 0-4 6-11 6-15 0Zm15 0 4-4v8ZM8 11h.01', start: 'M12 21V7m0 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm-8 6c0 5 4 8 8 8s8-3 8-8M8 11h8', leave: 'M4 12h15m-6-6 6 6-6 6', update: 'M4 12l5 5L20 6', sighting: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Zm10 2a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z', report: 'M5 9v6h4l5 4V5L9 9Zm12 0a4 4 0 0 1 0 6', water: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11Z', issue: 'M12 4 2 20h20ZM12 10v4m0 3h.01', note: 'M6 3h9l4 4v14H6ZM9 12h7M9 16h5', audio: 'M12 15a4 4 0 0 0 4-4V7a4 4 0 0 0-8 0v4a4 4 0 0 0 4 4Zm7-4a7 7 0 0 1-14 0M12 18v3'};
const icon = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k] || ICON.note}"/></svg>`;
/* A running trip says so: time out, how much of the path is recorded and how good the GPS is. Ending takes two presses, so a wet thumb cannot end it. */
let endArm = 0;
const outFor = t => { const m = Math.max(0, Math.floor((Date.now() - t.start) / 6e4)); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
const trkText = t => (t.track && t.track.length ? 'Path recorded: ' + plural(t.track.length, 'point') : 'Path: waiting for the first GPS fix') + ' · ' + gpsState()[1];
setInterval(() => { const t = active(); if (t && view === 'log' && $('tripClock')) { $('tripClock').textContent = outFor(t); $('trkLine').textContent = trkText(t); const d = $('tripHead').querySelector('.dot'); if (d) d.className = 'dot ' + gpsState()[0]; } }, 10000);
/* The what-to-say list shows for as long as the mic is open and takes the place of the trip card, so the button to finish stays in view. */
const sayShow = on => { on = on && !cfg().nosay; $('say').hidden = !on; $('saym').hidden = !on; $('chart').classList.toggle('rec', on); $('v-log').classList.toggle('rec', on); if (on) window.scrollTo(0, 0); };
function drawLog() {
  const t = active(), es = t ? entries().filter(e => e.tripId === t.id).sort((a, b) => b.t - a.t) : [], sum = k => es.reduce((a, e) => a + (e.type === 'fish' || e.type === 'update' ? e[k] || 0 : 0), 0), g = gpsErr === 'blocked';
  const sure = Date.now() - endArm < 4000;
  $('tripHead').innerHTML = t ? `<div class="hd"><div><h1>${esc(tname(t))}</h1><p class="trk"><i class="dot ${gpsState()[0]}"></i>Tracking since ${clock(t.start)}</p></div><button type="button" data-a="end"${sure ? ' class="sure"' : ''}>${sure ? 'Press again to end' : 'End trip'}</button></div><dl class="stats"><div><dt>Time out</dt><dd id="tripClock">${outFor(t)}</dd></div><div><dt>Fish</dt><dd>${sum('count')}</dd></div><div><dt>Entries</dt><dd>${es.length}</dd></div></dl><p id="trkLine">${trkText(t)}</p>` : `<h1>Ready to go</h1><button type="button" class="go big" data-a="start">Start a trip</button><p>Records the boat's path and stamps every entry with your position. Works with no service. Start at the dock.</p>`;
  $('setup').innerHTML = PREVIEW ? '' : (t ? '' : finHtml() + bkHtml()) + (g ? blockedHtml() : askHtml()); /* no separate step for location any more: the phone asks when Start or Talk is pressed, and one line says so beforehand */
  $('feedTitle').textContent = es.length ? 'This trip' : ''; $('feed').innerHTML = es.map(e => row(e, null, e.lat == null)).join('');
}
const blockedHtml = () => `<div class="card warn"><h2>${IOS ? 'Your iPhone is blocking location' : 'Location is blocked'}</h2><p>Entries still save, but without a position. To fix it:</p>${fixLoc()}<button type="button" class="go" data-a="locon">Try again</button></div>`;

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
  const c = w.map(e => [e, L.flags(e, ctx(e))]), clear = c.filter(x => !x[1].length && !ctx(x[0]).late), audio = w.filter(e => e.audio && !e.text);
  $('revTitle').textContent = w.length ? plural(w.length, 'entry', 'entries') + ' to review' : 'All caught up';
  $('revSub').textContent = w.length ? 'Answer the gaps, then approve. Approved fish go on the heat map.' : 'New entries show up here after you log them.';
  $('revTools').innerHTML = (audio.length ? busy ? `<button type="button" disabled>${tide('pr')}Processing ${plural(audio.length, 'recording')}</button>` : `<button type="button" class="go" data-a="transcribe">Process ${plural(audio.length, 'recording')}</button>` : '') + (clear.length ? `<button type="button" class="${audio.length ? '' : 'go'}" data-a="clear">Approve ${plural(clear.length, 'complete entry', 'complete entries')}</button>` : '') + (audio.length ? '<p class="procNote">Process turns recordings into words and adds weather and tide. It needs a connection, so do it back on land.</p>' : '');
  let last = ''; const revCard = ([e, f]) => { const t = items.get(e.tripId), h = e.tripId !== last ? `<h2>${esc(tname(t))}, ${day(e.t)}</h2>` : ''; last = e.tripId; const q = quick(e, f), rest = f.filter(x => !(QUICK.has(x[1]) || (x[1] === 'Bait or lure?' && q.includes('data-k="bait"')))); return h + `<article class="rev${f.length ? '' : ' done'}">${row(e, rest)}${e.type === 'update' && ctx(e).target ? `<p class="fine">Approving adds this to: <b>${esc(headline(ctx(e).target))}, ${clock(ctx(e).target.t)}</b></p>` : ''}${q}<div class="revact"><button type="button" data-e="${esc(e.id)}">Edit</button><button type="button" class="${f.length ? '' : 'go'}" data-a="ok1" data-id="${esc(e.id)}">Approve</button></div></article>`; };
  { const el = $('revList'), tok = revTok = revTok + 1, lazy = c.length > 30 && scrollY < 50; el.innerHTML = (lazy ? c.slice(0, 30) : c).map(revCard).join(''); if (lazy) setTimeout(() => { if (revTok === tok) el.insertAdjacentHTML('beforeend', c.slice(30).map(revCard).join('')); }, 0); } /* a long list opened from its top shows its first 30 cards at once and the rest a moment later (900 cards took a noticeable beat on a slow processor); further down the page it is drawn whole, so nothing jumps */
}
async function approve(e) {
  if (e.type === 'update') { const g = ctx(e).target; if (g) { for (const k of F.fish) if (g[k] == null && e[k] != null) g[k] = e[k]; g.notes = [g.notes, e.text].filter(Boolean).join('. '); e.target = g.id; await put(g); } }
  if (e.type === 'start' && e.mode !== 'troll') { const n = L.matchSpot(e, spots()); if (n && n.close) e.spot = n.name; }
  e.status = 'approved'; await put(e);
}
let tripsN = 30; /* the newest 30 trips are listed, with a button for 30 more: a long log opened slowly when every trip was built at once */
function drawTrips() {
  const j = join(), y = {}, ts = trips();
  $('trips').innerHTML = `<div class="row wrap"><h1 style="flex:1">Captain's log</h1><button type="button" data-a="past">Add a past trip</button></div>` + ts.slice(0, tripsN).map(t => {
    const es = (j.by.get(t.id) || []).sort((a, b) => a.t - b.t), fish = es.filter(e => e.type === 'fish'), tally = {}; fish.forEach(e => { const k = e.species || 'unknown'; tally[k] = (tally[k] || 0) + (e.count || 0); });
    const lost = fish.reduce((a, e) => a + (e.lost || 0), 0), c = es.find(e => e.cond), ph = photosOf(t.id), wn = es.filter(e => e.status !== 'approved').length; /* wn: entries still to review. A trip whose fish are all waiting there says so, not "No fish landed" */
    return `<article class="trip"><h2>${esc(tname(t))}</h2><p>${day(t.start)}, ${t.end ? ((t.end - t.start) / 36e5).toFixed(1) + ' hours' : 'under way'}${c ? `. Wind ${c.cond.wind ?? '?'} kt ${c.cond.windDir != null ? L.compass(c.cond.windDir) : ''}, seas ${c.cond.wave ?? '?'} ft, ${L.moon(t.start).toLowerCase()} moon` : ''}</p><div class="fps">${Object.keys(tally).filter(k => tally[k]).map(k => fishPic(k)).join('')}</div><b class="big">${esc(Object.entries(tally).filter(x => x[1]).map(([k, n]) => n + ' ' + k.toLowerCase()).join(', ') || (wn ? plural(wn, 'entry', 'entries') + ' to review' : 'No fish landed'))}${lost ? ', ' + lost + ' lost' : ''}</b>
    <div class="photos" data-ph="${esc(ph.map(p => p.id).join())}"></div><details data-t="${esc(t.id)}"><summary>Open the log, ${plural(es.length, 'entry', 'entries')}</summary></details></article>`;
  }).join('') + (ts.length > tripsN ? `<p><button type="button" data-a="moretrips">Show ${Math.min(30, ts.length - tripsN)} older trips (${ts.length - tripsN} more)</button></p>` : '') + (ts.length ? '' : '<p>No trips yet.</p>');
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
function show(html) { backArm(); dlgDirty = false; $('dlgF').innerHTML = html; if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; }
function edit(e) {
  ed = e; queueMicrotask(esppDraw); const c = ctx(e), f = e.status === 'approved' ? [] : L.flags(e, c), t = items.get(e.tripId);
  const I = (k, n, ty, full) => `<label${full ? ' class="full"' : ''}>${n}<input id="e-${k}" data-k="${k}" ${ty ? 'type="number" step="any" inputmode="decimal"' : 'list="dl-' + k + '" autocomplete="off"'} value="${esc(e[k])}"></label>${ty ? '' : `<datalist id="dl-${k}">${(k === 'species' ? L.SPECIES.map(x => x[0]) : k === 'spot' ? spots().map(s => s.name) : used(k)).map(x => `<option value="${esc(x)}">`).join('')}</datalist>`}`;
  const S = (k, n, o) => `<label>${n}<select id="e-${k}" data-k="${k}">${opt([['', 'Not set'], ...o], e[k])}</select></label>`;
  /* Entries filled since sources were recorded (cond.src) say where each figure came from, one to a line; older ones read as they always did. */
  const C = e.cond, SR = C && C.src, sw = g => SR && SR[g] ? ', ' + L.srcText(SR[g]) : '', stn = s => s && s.k === 'co' ? ' at ' + (s.n && s.n === s.n.toUpperCase() ? s.n.toLowerCase().replace(/(^|[\s(])[a-z]/g, m => m.toUpperCase()) : s.n || 'station ' + s.id) + ', ' + (s.nm < 1 ? 'under 1 nm' : Math.round(s.nm) + ' nm') + ' away (NOAA tide station)' : s && s.k === 'om' ? ', ocean model' : '';
  const W = C ? [C.wind != null ? 'Wind ' + C.wind + ' kt ' + (C.windDir != null ? L.compass(C.windDir) : '') + (SR && C.gust != null ? ', gusts ' + C.gust : '') + sw('wind') : '', C.wave != null ? 'seas ' + C.wave + ' ft' + (C.period ? ' at ' + C.period + ' s' : '') + sw('wave') : '', C.sat != null ? 'satellite water ' + C.sat + '°F' : '', C.sst != null ? (SR && SR.sst && SR.sst.k === 'st' ? 'water ' : 'model water ') + C.sst + '°F' + (SR && SR.sst && SR.sst.k === 'st' ? sw('sst') : '') : '', C.air != null ? 'air ' + C.air + '°F' + sw('air') : '', C.press ? C.press + ' mb' + sw('press') : '', C.cur != null ? 'current ' + C.cur + ' kt' + (C.curDir != null ? ' toward ' + L.compass(C.curDir) : '') + sw('cur') : '', C.tide ? L.tideText(C.tide) + stn(SR && SR.tide) : ''].filter(Boolean).map(x => SR ? x[0].toUpperCase() + x.slice(1) : x).join(SR ? '\n' : ', ') : '';
  show(`<h2 id="dlgT">${esc(L.TYPES[e.type] || 'Entry')}, ${clock(e.t)}</h2>${f.length ? flagHtml(f) : ''}<div id="aud"></div>
  <label style="margin-top:12px">What you said<textarea id="e-text" data-k="text" rows="3">${esc(e.text)}</textarea></label><button type="button" class="quiet" data-a="reread" style="margin-top:6px">Fill the fields from these words</button>
  ${c.near && e.spot && c.near.name.toLowerCase() !== e.spot.toLowerCase() ? `<button type="button" data-a="usespot" data-n="${esc(c.near.name)}">Use ${esc(c.near.name)}</button>` : ''}
  ${e.type === 'update' && c.target ? `<p style="margin-top:12px">Approving adds this to: <b>${esc(headline(c.target))}, ${clock(c.target.t)}</b></p>` : ''}
  <div class="fields">${S('type', 'Kind of entry', Object.entries(L.TYPES))}
  ${e.type === 'start' ? S('mode', 'Fishing', Object.entries(L.MODES)) + I('spot', 'Spot') + S('hold', 'Boat was', [['anchored', 'Anchored'], ['drifting', 'Drifting'], ['spot lock', 'On spot lock']]) + (e.mode === 'troll' ? I('heading', 'Heading') + I('rods', 'Rods', 1) + I('spread', 'What is on each rod', 0, 1) : '') : ''}
  ${e.type === 'fish' || e.type === 'update' ? I('species', 'Species') + '<div class="full espp" id="e-spp"></div>' + I('count', 'Landed', 1) + I('kept', 'Kept', 1) + I('lost', 'Lost', 1) + I('sizeMin', 'Smallest, in', 1) + I('sizeMax', 'Biggest, in', 1) + I('weight', 'Weight, lb', 1) + I('depthCaught', 'Caught at, ft down', 1) + I('bait', 'Bait or lure', 0, 1) + I('position', 'Rod position') + I('gear', 'Rod, reel, leader') : ''}
  </div><details class="grp"${e.type === 'water' || e.type === 'start' ? ' open' : ''}><summary>Water and bottom</summary><div class="fields">${I('waterDepth', 'Water depth, ft', 1) + I('waterTemp', 'Boat water temp, °F', 1) + I('clarity', 'Water color') + I('structure', 'Structure')}</div></details><div class="fields" hidden>
</div><details class="grp"${e.lat == null ? ' open' : ''}><summary>Place and time</summary><div class="fields">
  <label class="full">Time<input id="e-t" type="datetime-local" value="${local(e.t)}"></label>
  <label>Latitude<input id="e-lat" value="${e.lat == null ? '' : esc(L.ddm(e.lat, 1))}" placeholder="39 35.200 N"></label><label>Longitude<input id="e-lon" value="${e.lon == null ? '' : esc(L.ddm(e.lon, 0))}" placeholder="72 24.500 W"></label>
  ${t && L.at(t.track, e.t) ? `<label class="full">Move back along the track: <span id="slideV">${e.slide || 0} seconds</span><input id="slide" type="range" min="0" max="180" step="5" value="${e.slide || 0}"></label>` : ''}<label class="full">Or choose a place by name<input id="e-place" list="placeDl" autocomplete="off" placeholder="Start typing a spot, wreck, reef or ground"></label>${placeDl()}<div class="row wrap full"><button type="button" data-a="pick">Pick on the map</button>${PREVIEW ? '' : '<button type="button" data-a="here">Use where I am now</button>'}</div></div></details><div class="fields"><label class="full">Notes<textarea id="e-notes" data-k="notes" rows="2">${esc(e.notes)}</textarea></label>
</div>
  <p>${W ? SR ? 'Conditions then:<br>' + esc(W).replace(/\n/g, '<br>') : 'From satellite and weather models: ' + esc(W) : 'Weather and tide fill in when you are back online.'}</p><div class="photos" id="ePh"></div>
  <div class="acts"><button type="button" class="go" data-a="save">${e.status === 'approved' ? 'Save' : 'Approve'}</button><button type="button" class="quiet" data-a="close">Close</button><button type="button" class="wipe" data-a="del">Delete</button></div>`);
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
    const la = L.coord($('e-lat').value, 1), lo = L.coord($('e-lon').value, 0); if (la != null && lo != null) setLoc(e, la, lo); else if (el.value.trim() && L.coord(el.value, el.id === 'e-lat') == null) toast((el.id === 'e-lat' ? 'Latitude' : 'Longitude') + ' could not be read. Try it like ' + (el.id === 'e-lat' ? '41 40.500 N' : '69 55.200 W') + ', or as decimal degrees'); else if (el.value.trim()) toast('Now the ' + (el.id === 'e-lat' ? 'longitude' : 'latitude')); } /* said out loud: a number that silently did nothing looked like a broken box */
  else if (el.id === 'e-place') { const g = placeFind(el.value); if (!g || g === 2) { if (el.value.trim()) toast(placeNo(g)); } else { setLoc(e, g[0], g[1]); $('e-lat').value = L.ddm(g[0], 1); $('e-lon').value = L.ddm(g[1], 0); } }
  else if (el.id === 'slide') { const t = items.get(e.tripId), p = L.at(t.track, e.t - el.value * 1000); if (p) { if (e.lat0 == null) { e.lat0 = e.lat; e.lon0 = e.lon; } const s = +el.value; e.slide = s; e.lat = s ? p[0] : e.lat0 ?? p[0]; e.lon = s ? p[1] : e.lon0 ?? p[1]; $('e-lat').value = L.ddm(e.lat, 1); $('e-lon').value = L.ddm(e.lon, 0); } }
  else return;
  put(e); changed(); if (el.id === 'e-type' || el.id === 'e-mode') edit(e);
});
$('dlg').addEventListener('pointerdown', v => { dlgDown = v.target; });
$('dlg').addEventListener('click', v => { if (v.target === $('dlg') && dlgDown === $('dlg') && (ed || !dlgDirty)) $('dlg').close(); }); /* a tap on the dimmed page behind closes it, unless something typed here has not been saved yet. The entry editor saves as you go, so it always can. */
$('dlgF').addEventListener('input', v => { if (!v.target.dataset.ml) dlgDirty = true; if (v.target.id === 'slide') $('slideV').textContent = v.target.value + ' seconds'; });
$('dlgF').addEventListener('keydown', v => { if (v.key === 'Enter' && v.target.tagName === 'INPUT') { v.preventDefault(); v.target.blur(); } });
/* The species box in the entry editor (offshore-31): under it, pictures of the fish that match what is typed (by name or by the words the reader knows them by), or the ones this log has used when the box is empty. A press fills the box; typing works as it always did, and what is saved is the same field. */
function esppDraw() { const el = $('e-spp'), inp = $('e-species'); if (!el || !inp) return; const v = inp.value.trim().toLowerCase(), all = L.SPECIES.map(x => x[0]), lo = n => n.toLowerCase(), hit = all.find(n => lo(n) === v);
  const list = hit ? [hit] : v ? [...new Set([...all.filter(n => lo(n).startsWith(v)), ...L.SPECIES.filter(x => x[1] instanceof RegExp && v.length > 2 && x[1].test(v)).map(x => x[0]), ...all.filter(n => lo(n).includes(v))])].slice(0, 6) : used('species').filter(n => all.includes(n)).slice(0, 6);
  el.innerHTML = list.map(n => hit ? `<span class="espb on">${fishPic(n)}<span>${esc(n)}</span></span>` : `<button type="button" class="espb" data-esp="${esc(n)}">${fishPic(n)}<span>${esc(n)}</span></button>`).join(''); }
$('dlgF').addEventListener('input', v => { if (v.target.id === 'e-species') esppDraw(); });
$('dlgF').addEventListener('click', v => { const b = v.target.closest('[data-esp]'), inp = $('e-species'); if (!b || !inp) return; inp.value = b.dataset.esp; inp.dispatchEvent(new Event('change', {bubbles: true})); esppDraw(); });
$('dlgF').addEventListener('change', v => { const el = v.target, k = el.dataset.ml; if (!k) return; const c = cfg(); if (k === 'base') c.base = el.value; else c[k] = el.checked ? 0 : 1; put(c); if (k === 'base') layUi(); else paint(); }); /* Map layers panel: each switch saves and redraws at once */
$('dlg').addEventListener('close', () => { ed = null; $('dlgF').innerHTML = ''; draw(); });

let undo = null, tt = 0, toastAt = 0, toastUp = 0; /* toastUp: how far a page was scrolled to lift a control out from under the message bar, undone when the bar goes */
/* Messages are for what the page cannot show by itself: a failure, something missing, a long job, or Undo. A press whose result is already on screen gets no message. There is one bar, docked on the tab bar (or at the top of an open dialog), and the page makes room for it so it never covers a button. */
const toastOff = () => { $('toast').hidden = true; document.documentElement.classList.remove('msg', 'msgo'); if (toastUp) { if (Math.abs(scrollY - toastUp.y) < 2) scrollBy(0, -toastUp.d); toastUp = 0; } };
function toast(m, e, un) { const t = $('toast'), d = $('dlg'), R = document.documentElement, host = d.open ? d : document.body; if (t.parentNode !== host) host.insertBefore(t, host === d ? d.firstChild : null);
  t.hidden = false; t.innerHTML = `<span>${esc(m)}</span>` + (un ? '<button type="button" data-a="undo">Undo</button>' : ''); undo = un || null; clearTimeout(tt); tt = setTimeout(toastOff, un ? 8000 : 5000);
  R.classList.toggle('msg', host !== d); toastPlace(); R.style.setProperty('--msgh', t.offsetHeight + 'px'); toastAt = Date.now();
  if (host !== d && view !== 'map' && !toastUp) { /* Log, Trips and Settings scroll under the bar: if it lands on a button or a box, the page moves up far enough to clear it, and back when the bar goes */
    const r = t.getBoundingClientRect(), els = []; for (const e of document.querySelectorAll('main button, main a[href], main input, main select, main textarea')) { if (!e.offsetParent) continue; const b = e.getBoundingClientRect(); if (b.bottom > r.top && b.top < r.bottom + innerHeight / 2) els.push(b); }
    const cov = d => els.reduce((a, b) => a + Math.max(0, Math.min(b.bottom - d, r.bottom) - Math.max(b.top - d, r.top)), 0); let best = 0, bc = cov(0); /* the smallest move that leaves the least of any control under the bar: moving by the bar's height alone can slide the next control under it */
    if (bc > .5) { const lim = Math.min(innerHeight / 2, document.documentElement.scrollHeight - innerHeight - scrollY); for (let d = 4; d <= lim; d += 4) { const c = cov(d); if (c < bc - .5) { best = d; bc = c; if (c < .5) break; } } }
    if (best) { const y0 = scrollY; scrollBy(0, best); if (scrollY !== y0) toastUp = {y: scrollY, d: scrollY - y0}; } } }
/* Where the bar sits: on the tab bar, or at the very bottom while the setup steps cover the tab bar. Looked at again whenever one of those opens or shuts, so the bar never ends up over the tabs. */
function toastPlace() { const t = $('toast'); document.documentElement.classList.toggle('msgo', !t.hidden && t.parentNode === document.body && !$('onb').hidden); }
{ const mo = new MutationObserver(toastPlace); mo.observe($('onb'), {attributes: true, attributeFilter: ['hidden']}); }
$('dlg').addEventListener('close', () => { if ($('toast').parentNode === $('dlg')) toastOff(); }); /* a message about a dialog goes when the dialog does */

/* ---------- recordings to words, on this device, a few seconds after each one ends ---------- */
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
  busy = true; let n = 0, bad = 0, last = null; const first = !cfg().asr, btn = loud && (ob ? $('onb') : $('v-' + view)).querySelector('[data-a=transcribe],[data-a=getasr]'); if (loud) tried.clear();
  earSay = loud ? m => { if (btn && btn.isConnected) { btn.disabled = true; btn.innerHTML = tide('ear') + esc(m); } else toast(m); } : null;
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
    if (loud) toast(bad ? plural(bad, 'recording') + ' could not be read. Open it, play it back and dictate the words.' : n ? 'Done. Check the words against the recordings.' : 'The speech model is on this device. Recordings now turn into words by themselves.');
  } catch (x) { if (loud) toast(navigator.onLine ? 'The speech model did not load. Try again on wifi. Until then you can play each recording and dictate it.' : first ? 'Get back online first. The recordings are safe.' : 'The speech model is missing from this device. Get back online and try again. The recordings are safe.'); }
  busy = false; hearing = ''; earSay = null; joined = null; if (!$('dlg').open) draw();
}

/* ---------- weather and waves for each entry ---------- */
let syncing = false, wxT = 0, wxBack = 0, wxDone = 0;
/* Weather, waves, tide and satellite water temp fill in by themselves: when the app opens, when service returns, when a trip ends, when an entry is approved or placed, and when sync brings entries in. It never runs while a recording is being made, never asks for more than 80 days of weather in one go, and when the weather service says its allowance is spent it waits (15 minutes, then longer, up to an hour) and carries on. A run that fills nothing does not book another, so a position the service has nothing for is not asked about over and over. */
const wxSoon = ms => { clearTimeout(wxT); wxT = setTimeout(() => syncWeather(), ms); };
const wxWaiting = () => entries().filter(e => !e.sample && e.lat != null && (!e.cond || e.cond.tide === undefined)).length;
const wxNote = () => { const w = wxWaiting(); return w && !navigator.onLine ? plural(w, 'entry', 'entries') + ' waiting for service to get weather' : wxDone ? 'Weather filled for ' + plural(wxDone, 'entry', 'entries') : ''; };
/* Which reading belongs to which source note (cond.src), and the two station lists (stations.js: NOAA tide stations and NOAA weather buoys and shore stations, about 45 KB, read the first time weather is filled in, the Weather panel or a spot's tide is opened, or forecasts are compared. It is in the offline copy (FILES in sw.js), so those still know the nearest station and what is sheltered water with no service). */
const WXG = {wind: 'wind', gust: 'wind', windDir: 'wind', wave: 'wave', period: 'wave', waveDir: 'wave', air: 'air', press: 'press', sst: 'sst', cur: 'cur', curDir: 'cur', tide: 'tide'};
let stnP = null;
const wxFlat = c => JSON.stringify(c || {}, (k, v) => v == null || k === 'tried' ? undefined : typeof v === 'object' ? Object.keys(v).sort().reduce((a, q) => (a[q] = v[q], a), {}) : v); /* an entry's readings with empty ones and the time of the last try left out, to tell whether a run added anything */
const stations = () => stnP || (stnP = window.STN ? Promise.resolve(window.STN) : new Promise(res => { const s = document.createElement('script'); s.src = 'stations.js'; s.onload = () => res(window.STN || null); s.onerror = () => { stnP = null; res(null); }; document.head.append(s); }));
/* One question to a NOAA or university server, asked once a run however many entries need it. "Nothing for that" (the server's own words for no reading in that hour, or a day the record does not reach) is an answer and gives null; any other 404 (the record is missing from the server for now, as after it restarts) counts as no answer. No answer at all, a server fault or "too many requests" is passed up, so the entry is tried again another time. */
const nget = (memo, u) => { const h = '!' + u.slice(0, 30); /* a server that has failed to answer twice in this run is not asked again until the next run */
  if (!memo.has(u)) { if (memo.get(h) >= 2) return Promise.reject(0); const c = new AbortController(), t = setTimeout(() => c.abort(), 20000); memo.set(u, fetch(u, {signal: c.signal}).then(r => r.ok ? r.json().catch(() => null) : r.status === 404 || r.status === 400 ? r.text().then(b => /no matching results|nRows = 0|axis (minimum|maximum)/i.test(b) ? null : Promise.reject(r.status)) : Promise.reject(r.status), () => Promise.reject(0)).catch(x => { if (x !== 429) memo.set(h, (memo.get(h) || 0) + 1); return Promise.reject(x); }).finally(() => clearTimeout(t))); } return memo.get(u); };
/* Tide for every entry from NOAA's own predictions at the nearest tide station within 30 miles (the two nearest are tried); further out than that the ocean model's tide stays, or nothing. With full set (the entry is older than the weather service keeps, either half of the service did not answer, or the entry is in sheltered water and so has no wave figure yet): measured readings from up to three buoys or shore stations within 20 miles, each reading from the nearest one that has it; then, for what is still missing and in open water only, NOAA's blended sea winds and NOAA's wave model. Inside a bay, sound or river the stations must be within 10 miles (L.BAYNM), the wave and water readings must come from one within 5 (L.BAYSEANM), and no open-water model is used. Positions sent to the grids are rounded to two decimals. At most 7 requests an entry, shared between entries at the same place and hour. Current is not filled for old entries: no free record of it is good enough at one spot. */
async function noaaFill(e, c, src, S, memo, full) {
  const la = e.lat, lo = e.lon, t = e.t, r1 = v => Math.round(v * 10) / 10, day = n => new Date(t + n * 864e5).toISOString().slice(0, 10).replace(/-/g, ''), iso = x => new Date(x).toISOString().slice(0, 19) + 'Z', h0 = Math.round(t / 36e5) * 36e5;
  let fail; const ask = u => nget(memo, u).catch(x => { if (fail === undefined || x === 429) fail = x; return null; }); /* one source not answering does not stop the others; the entry is marked to be tried again */
  for (const x of L.nearSt(S.tide, la, lo, L.TIDENM, 2).slice(0, 2)) {
    const td = L.tideHL(t, L.hilo(await ask( `https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?begin_date=${day(-1)}&end_date=${day(1)}&station=${x.s[0]}&product=predictions&datum=MLLW&time_zone=gmt&interval=hilo&units=english&format=json`)));
    if (td) { c.tide = td; src.tide = {k: 'co', id: x.s[0], n: x.s[1], nm: r1(x.nm)}; break; }
  }
  if (!full) { if (fail !== undefined) throw fail; return; }
  const shel = L.sheltered(la, lo, S.tide), want = new Set(['wind', 'wave', 'air', 'press', 'sst'].filter(g => c[g] == null));
  for (const x of L.nearSt(S.met, la, lo, shel ? L.BAYNM : L.METNM, 1).slice(0, 3)) {
    if (!want.size) break;
    const o = L.metAt(await ask(`erddap/tabledap/cwwcNDBCMet.json?station,time,WD,WSPD,GST,WVHT,DPD,MWD,BAR,ATMP,WTMP&station=%22${x.s[0]}%22&time%3E=${iso(h0 - 54e5)}&time%3C=${iso(h0 + 54e5)}`), t);
    for (const g of [...want]) if (o[g] && !(shel && (g === 'wave' || g === 'sst') && x.nm > L.BAYSEANM)) { Object.assign(c, o[g]); src[g] = {k: 'st', id: x.s[0], nm: r1(x.nm), b: x.s[3]}; want.delete(g); }
  }
  const p = `[(${la.toFixed(2)})][(${((lo % 360 + 360) % 360).toFixed(2)})]`, ok = (o, tol, at) => o && Math.abs(Date.parse(o.time) - at) <= tol;
  if (want.has('wind') && !shel) { const at = Math.round(t / 216e5) * 216e5, ts = `[(${iso(at)})][(10.0)]`, o = L.cell(await ask( 'cwerd/griddap/noaacwBlendedWinds6hr.json?' + encodeURIComponent(`u_wind${ts}${p},v_wind${ts}${p}`))), w = ok(o, 36e5, at) && L.uvWind(o.u_wind, o.v_wind); if (w) { Object.assign(c, w); src.wind = {k: 'bsw'}; } }
  if (want.has('wave') && !shel) { const ts = `[(${iso(h0)})][(0.0)]`, o = L.cell(await ask( 'https://pae-paha.pacioos.hawaii.edu/erddap/griddap/ww3_global.json?' + encodeURIComponent(['Thgt', 'Tper', 'Tdir'].map(v => v + ts + p).join(',')))); if (ok(o, 36e5, h0) && o.Thgt != null) { c.wave = r1(o.Thgt * 3.28084); c.period = o.Tper == null ? null : Math.round(o.Tper); c.waveDir = o.Tdir == null ? null : Math.round(o.Tdir); src.wave = {k: 'ww3'}; } }
  if (fail !== undefined) throw fail;
}
async function syncWeather(loud, back) { /* back: service has just returned, so entries that were waiting an hour after a failed try are asked for now */
  if (rec && !syncing && !PREVIEW) return wxSoon(60000);
  if (syncing || PREVIEW || !navigator.onLine) { if (loud) toast(PREVIEW ? 'Weather works in the installed app, not in this preview' : navigator.onLine ? 'Already working on it' : 'You are offline'); return; }
  syncing = true; let n = 0, bad = 0, lim = false, omDown = false, noaaDown = false;
  const g = new Map(), memo = new Map(); await wxAsk;
  for (const e of entries()) if (!e.sample && (!e.cond || e.part || e.cond.tide === undefined) && e.lat != null && Date.now() - e.t > 6e5 && !(e.part && e.cond && e.cond.tried && !loud && !back && Date.now() - e.cond.tried < 36e5)) { const k = new Date(e.t).toISOString().slice(0, 10) + '|' + e.lat.toFixed(1) + '|' + e.lon.toFixed(1); if (!g.has(k)) g.set(k, []); g.get(k).push(e); }
  const S = g.size ? await stations() : null; /* the station list is only read when an entry needs weather, not on every start */
  for (const [k, es] of [...g].slice(0, 80)) {
    if (rec) break; /* a recording has started: the rest wait until it is done */
    const [d, la, lo] = k.split('|'), old = Date.now() - new Date(d) > L.WXEDGE * 864e5, q = `latitude=${la}&longitude=${lo}&start_date=${d}&end_date=${d}&timeformat=unixtime&timezone=GMT&hourly=`;
    const get = u => fetch(u).then(r => r.ok ? r.json() : Promise.reject(r.status)).catch(x => { if (x === 429) lim = true; return null; }), near = n => new Date(new Date(d).getTime() + n * 864e5).toISOString().slice(0, 10); /* the sea needs the days either side, to find the tide's turn */
    /* Up to 85 days back the weather service's ordinary forecast pages still hold the day (they keep 92), through this site's paid plan when it has one. Its archive of older weather is not used at all: older days come from NOAA below. */
    const [wx, sea] = old ? [null, null] : await Promise.all([get(OM(0) + q + 'temperature_2m,pressure_msl,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m'), get(OM(1) + q.replace('start_date=' + d, 'start_date=' + near(-1)).replace('end_date=' + d, 'end_date=' + near(1)) + 'wave_height,wave_period,wave_direction,sea_surface_temperature,ocean_current_velocity,ocean_current_direction,sea_level_height_msl')]);
    if (!old && !(wx && sea)) omDown = true;
    if (!old && !wx && !sea && lim) { bad++; break; } /* the weather service said its allowance is spent: asking for the other days now would only be refused too, so the rest wait and are asked for again later */
    let stop = false;
    for (const e of es) {
      const c = L.cond(e.t, wx, sea), o = e.cond || {}, src = {}, om = {k: 'om'}, shel = S && L.sheltered(e.lat, e.lon, S.tide); let down = !old && !(wx && sea);
      if (!S || shel) c.wave = c.period = c.waveDir = null; /* the ocean model's waves are open-water figures: inside a bay, sound or river they are not kept (only a station within the bay distance may give waves there), nor while the station list that tells bay from ocean has not loaded (the entry is then asked for again) */
      if (c.wind != null) src.wind = om; if (c.wave != null) src.wave = om; if (c.air != null) src.air = om; if (c.press != null) src.press = om; if (c.sst != null) src.sst = om; if (c.cur != null) src.cur = om; if (c.tide) src.tide = om;
      try { if (S) await noaaFill(e, c, src, S, memo, old || !wx || !sea || shel); } catch (x) { down = true; noaaDown = true; if (x === 429) { lim = true; stop = true; } } /* a NOAA or university server did not answer: what was found is kept and the rest is asked for again another time */
      const took = {}; for (const k in c) if (WXG[k] && c[k] != null && o[k] == null) took[WXG[k]] = 1;
      for (const k in o) if (k !== 'src' && k !== 'tried' && (o[k] != null || !(k in c))) c[k] = o[k]; /* what the entry already holds is never replaced: a new answer only fills what was empty. A field this run knows nothing about (the satellite's "no reading here") is carried over as it is, so it is not asked for again */
      for (const g of new Set(Object.values(WXG))) { if (o.src && o.src[g]) src[g] = o.src[g]; else if (!took[g]) delete src[g]; }
      if (Object.keys(src).length) c.src = src; if (down || !S) { c.tried = Date.now(); e.part = 1; } else delete e.part;
      /* The entry is waiting (part) while any source asked did not answer, or the station list did not load; it clears only when every one answered, even with nothing. A run that added no reading saves quietly: no new change time and no upload. */
      const same = wxFlat(c) === wxFlat(e.cond); e.cond = c;
      if (same) { items.set(e.id, e); await store('items', s => s.put(e)).catch(failed); if (e.part) bad++; } else { await put(e); if (wx || sea || Object.keys(src).length) n++; else bad++; }
      if (stop) break;
    }
    if (stop) break;
  }
  syncing = false; wxDone += n; if (n) changed(); else if (view === 'more') moreDraw(); syncSat();
  const young = entries().some(e => !e.sample && e.lat != null && !e.cond && Date.now() - e.t <= 6e5); /* an entry is left alone for its first ten minutes, while it may still be edited */
  if (lim) { wxBack = Math.min(wxBack ? wxBack * 2 : 9e5, 36e5); wxSoon(wxBack); } else { wxBack = 0; if (rec) wxSoon(60000); else if (n && g.size > 80) wxSoon(20000); else if (young) wxSoon(63e4); }
  if (loud) toast(n ? 'Added weather and tide to ' + plural(n, 'entry', 'entries') : bad ? (noaaDown && omDown ? 'The weather service and a NOAA server did not answer' : noaaDown ? 'A NOAA server did not answer' : omDown || S ? 'The weather service did not answer' : 'The list of NOAA stations did not load') + '. It will try again by itself.' : 'Every entry already has weather');
}
window.addEventListener('online', () => { status(); syncWeather(0, 1); waitNote(''); if (view === 'map') paint(); }); window.addEventListener('offline', status);

/* ---------- chart ---------- */
const cv = $('cv'), cx = cv.getContext('2d'), my = la => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) * 180 / Math.PI, iy = y => (2 * Math.atan(Math.exp(y * Math.PI / 180)) - Math.PI / 2) * 180 / Math.PI;
const geo = {}; for (const k in window.GEO) geo[k] = window.GEO[k].map(a => { const p = new Float32Array(a.length); let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; p[i] = x / 1000; p[i + 1] = my(y / 1000); } return p; });
const NAMES = [['Manasquan', 40.1, -74.05, 1], ['Montauk', 41.05, -71.9, 1], ['Barnegat', 39.76, -74.12, 1], ['Cape May', 38.94, -74.92, 1], ['Ocean City', 38.33, -75.1, 1], ['Virginia Beach', 36.85, -76, 1], ['Oregon Inlet', 35.77, -75.54, 1], ['Hudson Canyon', 39.55, -72.4], ['Wilmington Canyon', 38.42, -73.5], ['Baltimore Canyon', 38.13, -73.82], ['Norfolk Canyon', 37.06, -74.6]];
let cam = null, W = 0, H = 0, mode = 'heat', shown = [], noFish = '', picked = null, onlyTrip = null, measure = null; /* measure: the points tapped while measuring, or nothing when not measuring */
const f = {months: [], species: '', spp: [], result: '', mode: '', year: '', dir: '', tide: '', q: '', t0: null, t1: null, d0: null, d1: null, wave: null, wind: null};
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
function fit() { const real = [...shown, ...unapproved()].filter(e => e.lat != null && !e.sample), p = real.length ? real : shown.length ? shown : entries().filter(e => e.lat != null); if (!W) return; if (!p.length) { if (fix) cam = {x: fix.lon, y: my(fix.lat), s: W / 1.5}; else { const r = regById(regs()[0]); if (r) cam = {x: r.view[1], y: my(r.view[0]), s: W / r.view[2]}; else { cam = {x: -73.4, y: my(39.6), s: W / 5}; defView = true; } } return; } /* an empty log opens on the water the phone is in when it knows; otherwise on the default, moving once to the phone's place if a position arrives before the map is touched */ const a = p.map(e => e.lon).sort((x, y) => x - y), b = p.map(e => my(e.lat)).sort((x, y) => x - y), q = (r, z) => r[Math.round((r.length - 1) * z)]; const x0 = q(a, .01), x1 = q(a, .99), y0 = q(b, .01), y1 = q(b, .99); cam = {x: (x0 + x1) / 2, y: (y0 + y1) / 2, s: Math.min(real.length && real.length < 5 ? 900 : 4000, W / (x1 - x0 + .5), H / (y1 - y0 + .5))}; }
/* While fingers are moving the map, the picture already drawn is slid and stretched by the phone's graphics chip, which is instant. A true redraw follows up to twenty times a second (eight on a slower device) and the moment the movement stops. Everything else redraws straight away. */
const REDRAW_MS = 50; /* the wait between true redraws while the map is being moved, on a device that redraws in under 10 ms: the shorter it is, the narrower the strip left bare at the edge the map is dragged away from. 120 is what it was, and what slower devices still get */
const FAST_MS = 6; /* where the running average of a true redraw is under this (2 to 5 ms was measured in every region with the processor slowed four times), the map is redrawn on every frame while it moves and the sliding picture is not used at all */
let raf = 0, drawn = null, cost = 0, lastReal = 0, moving = 0, settle = 0;
const paint = () => { if (!raf) raf = requestAnimationFrame(frame); };
function frame() {
  raf = 0; const now = performance.now(), k = drawn && cam ? cam.s / drawn.s : 0;
  if (now < moving && drawn && drawn.w === cv.clientWidth && drawn.h === cv.clientHeight && k > .3 && k < 3.5 && now - lastReal < (cost > 10 ? Math.max(120, cost * 3) : cost < FAST_MS ? 0 : REDRAW_MS)) { /* a redraw that costs under FAST_MS is done on every frame, so nothing is left bare at the edge between redraws */
    cv.style.transform = `translate(${(drawn.x - cam.x) * cam.s}px,${(cam.y - drawn.y) * cam.s}px) scale(${k})`; clearTimeout(settle); settle = setTimeout(paint, 140); return;
  }
  clearTimeout(settle); render(); const t = performance.now() - now; cost = cost ? cost * .6 + t * .4 : t; lastReal = performance.now();
}
let pal = null; const ME = '#1668d6', MARK = '#fff', EDGE = '#0b2a40'; /* wrecks, reefs and the picked point are white with a dark navy edge, in light and dark mode alike */
const nmSay = d => (d < 10 ? d.toFixed(2) : d.toFixed(1)) + ' nm';
/* After a tap the sheet (on a wide window, the card) of what is there opens above the bottom buttons. If it would sit on top of the tapped point, the map slides up just far enough to show the point above the card. Only for the tap itself and after the moment a second tap would zoom, so the map never moves by itself later. */
function pinClear(p) { setTimeout(() => { const touch = !isDesk(), h = $(touch ? 'hitsBox' : 'hits'), c = $('cv'); if (picked !== p || !cam || !$('hits').innerHTML || moving || $('chart').classList.contains('full')) return; const q0 = h.getBoundingClientRect(), k0 = $('key').getBoundingClientRect(), b = c.getBoundingClientRect(), y = Y(p.lat) + b.top, x = X(p.lon) + b.left, r = {top: touch && k0.height && x > k0.left - 8 && x < k0.right + 8 ? Math.min(q0.top, k0.top) : q0.top, bottom: q0.bottom, left: q0.left, right: q0.right, height: q0.height}; /* on a touch screen what opens is the low sheet, with the small color key just above it */ if (!r.height || y < r.top - 30 || y > r.bottom + 8 || x < r.left - 8 || x > r.right + 8) return; const q = $('pin').getBoundingClientRect(), want = Math.max((q.height ? q.bottom : b.top) + 30, r.top - 60); if (want >= y) return; cam.y -= (y - want) / cam.s; paint(); }, 340); }
function goMe() { cam.x = fix.lon; cam.y = my(fix.lat); cam.s = Math.max(cam.s, 3000); camOut(fix.lat, fix.lon); paint(); }
function colors(map) { const m = {}, K = ['shallow', 'shelf', 'deep', 'land', 'coast', 'line', 'ink', 'soft', 'mag', 'bg', 'lane', 'work', 'h1', 'h2', 'h3', 'h4'], MK = map ? [['ink', 'mink'], ['bg', 'mbg'], ['soft', 'msoft'], ['line', 'mline'], ['mag', 'mmag']] : [], got = cssMany([...K.map(k => [k, map]), ...MK.map(x => [x[1], 1]), ['ga-map-catch'], ['ga-map-catch-ring']]); K.forEach((k, i) => m[k] = got[i]); MK.forEach((x, i) => m[x[0]] = got[K.length + i]); /* colors(1) is the map's palette: its words, edges and lines are the map's own, light or dark with the device. colors() is the interface's, the same in both */ m.catch = got[got.length - 2]; m.ring = got[got.length - 1]; { const wt = rgbOf(m.shallow), ov = k => { const t = rgbOf(m[k]); return 'rgb(' + [0, 1, 2].map(i => Math.round(wt[i] + (t[i] - wt[i]) * t[3] / 255)).join() + ')'; }; m.deepT = rgbOf(m.deep); m.shelf = ov('shelf'); m.deep = ov('deep'); } /* shelf and deep are see-through tints in the brand (deeper water is lighter in both modes): here each is laid over the water once, so the built-in bands are plain colours. deepT keeps the tint and its strength for the surveyed depths */ m.dark = (m.bg.match(/[\d.]+/g) || [255, 255, 255]).slice(0, 3).reduce((a, v) => a + +v, 0) < 380; /* true when the background these colours are drawn on is dark: the map in dark mode. Never for the interface */ const g = document.createElement('canvas'); g.width = 256; g.height = 1; const c = g.getContext('2d', {willReadFrequently: true}), l = c.createLinearGradient(0, 0, 256, 0); ['h1', 'h2', 'h3', 'h4'].forEach((k, i) => l.addColorStop(i / 3, m[k])); c.fillStyle = l; c.fillRect(0, 0, 256, 1); m.ramp = c.getImageData(0, 0, 256, 1).data; const l2 = c.createLinearGradient(0, 0, 256, 0); [['t1', 0], ['t2', .25], ['t3', .5], ['t4', .75], ['t4b', .875], ['t4c', .9375], ['t5', 1]].forEach(([k, at]) => l2.addColorStop(at, css(k))); /* t4b is a dark red and t4c a dark plum between red and indigo: blended straight, red and indigo pass through pink, and dark red and indigo through magenta */ c.fillStyle = l2; c.fillRect(0, 0, 256, 1); m.tramp = c.getImageData(0, 0, 256, 1).data; g.width = 1024; const l3 = c.createLinearGradient(0, 0, 1024, 0); SST.forEach(s => l3.addColorStop((s[0] - 32) / 58, s[1])); c.fillStyle = l3; c.fillRect(0, 0, 1024, 1); m.sst = c.getImageData(0, 0, 1024, 1).data; /* one unbroken run of color: whole degrees are marked by thin white lines drawn over it (see layIso), not by steps in the color */ return m; }
const shapes = new Map(); let DP = 1;
/* Each outline (land, the two depth lines) is turned into a shape once, in chart units. Drawing it is then one call with the view's shift and scale, instead of walking thousands of points on every frame, which took about two thirds of each redraw. */
function geoDraw(rs, fill, stroke, c = cx) {
  let p = shapes.get(rs); if (!p) { p = new Path2D(); for (const r of rs) { for (let i = 0; i < r.length; i += 2) i ? p.lineTo(r[i], r[i + 1]) : p.moveTo(r[i], r[i + 1]); p.closePath(); } shapes.set(rs, p); }
  c.setTransform(DP * cam.s, 0, 0, -DP * cam.s, DP * (W / 2 - cam.x * cam.s), DP * (H / 2 + cam.y * cam.s));
  if (fill && stroke && rs === geo.land) { c.strokeStyle = stroke; c.lineWidth = 2.6 / cam.s; c.lineJoin = 'round'; c.stroke(p); c.fillStyle = fill; c.fill(p, 'evenodd'); } /* the built-in land is one piece per state: the line goes on first and the land over it, which leaves the line along the shore and hides it along state borders */
  else { if (fill) { c.fillStyle = fill; c.fill(p, 'evenodd'); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1 / cam.s; c.stroke(p); } }
  c.setTransform(DP, 0, 0, DP, 0, 0); c.lineWidth = 1;
}
/* ---------- detailed shoreline ---------- */
/* coast.json holds the land of the coastal counties from Delaware to Maine: inlets, bays, rivers, harbors and islands, from US Census Bureau TIGER/Line files (public domain). It is cut into squares at three levels of detail, fetched the first time the map is zoomed in over that coast, so it shows with no service from then on. Elsewhere, zoomed far out, and until it has been fetched, the coarse built-in outline is drawn.
   Each stretch of coast is its own file (the second is Florida's Gulf coast and the Keys, built the same way) and a phone only ever fetches the ones it looks at. They are megabytes each, so they are not part of the app's own files: they are kept in 'map-store', which app updates leave alone, under the file's name and data number (v). An update never fetches a coastline again unless its v was raised, which is done only when the file's data changes; the old copy is then dropped.
   box: the file's reach (west, east, south, north, in chart units), written here so the app knows which file covers the view before it has the file. */
let coast = null, coastN = 0; const coastTiles = new Map(), coastFail = new Set(), coasts = [], COAST_S = 150 /* the widest zoom the files hold detail for: further out nothing is fetched */, COASTS = [];
/* ---------- Regions: the coast is split into stretches, and a phone only holds the marks and shoreline of the ones its owner fishes ---------- */
/* Each region is two files on the server, regions/<id>.json (wrecks, reefs, rocks, lanes, grounds, passes, buoys) and regions/<id>-coast.json (shoreline). box: south, west, north, east. view: where the map opens (latitude, longitude, degrees across). v and cv: raise when that region's marks or shoreline file changes, and only that file is fetched again. kb: size of the download, 0 until measured. cfg().regions lists the ones on this device. Western Gulf (Alabama to Texas) is not built: add it here when it is. */
const REGIONS = [
  {id: 'newengland', name: 'New England', say: 'Maine to Connecticut, Cape Cod and the islands', box: [38.5, -73.7, 45.3, -66.4], view: [42.3, -70.3, 5.5], v: 2, cv: 2, kb: 560, fkb: 2090},
  {id: 'nynj', name: 'New York and New Jersey', say: 'Long Island, New York Bight and New Jersey to Cape May', box: [38.4, -75.7, 42.8, -71.85], view: [40.0, -73.5, 4], v: 3, cv: 2, kb: 455, fkb: 1850},
  {id: 'midatl', name: 'Mid-Atlantic', say: 'Delaware, Maryland and Virginia, with the Chesapeake', box: [36.55, -77.6, 39.75, -71.9], view: [37.9, -75.6, 4.5], v: 2, cv: 2, kb: 620, fkb: 2490},
  {id: 'carolinas', name: 'The Carolinas', say: 'North and South Carolina', box: [32.03, -81.3, 36.55, -74.5], view: [34.3, -77.3, 6], v: 1, cv: 2, kb: 315, fkb: 1620},
  {id: 'gafl', name: 'Georgia and Florida Atlantic', say: 'Savannah to Miami', box: [24.9, -81.9, 32.03, -78.4], view: [28.5, -80.4, 6.5], v: 2, cv: 2, kb: 955, fkb: 2430},
  {id: 'flgulf', name: 'Florida Gulf and Keys', say: 'Pensacola to Key West', box: [24.2, -88.6, 31.0, -80.2], view: [27.6, -83.3, 7], v: 3, cv: 2, kb: 1380, fkb: 3040}
]; /* kb: what choosing the region downloads (marks and the two wider shoreline levels), compressed. fkb: its close shoreline blocks, which come later (see COAST_FULL) */
/* Small map pictures beside regions, sectors and saved maps, drawn by regionpics.js. Nothing shows if that file did not load. */
const rpic = (id, big) => window.regPic ? window.regPic(id, big) : '', spic = (id, p, big) => window.secPic ? window.secPic(id, p, big) : '', apic = a => { const s = a.sector && SECTORS.find(x => x.id === a.sector); if (s) return spic(s.reg, s.p); const b = a.box; if (!b) return ''; const la0 = iy(b.y0), la1 = iy(b.y1); return spic(L.regionOf((la0 + la1) / 2, (b.x0 + b.x1) / 2), [la0, b.x0, la0, b.x1, la1, b.x1, la1, b.x0]); };
const regs = () => cfg().regions || [], hasReg = id => regs().includes(id), regById = id => REGIONS.find(r => r.id === id), regOf = (la, lo) => { const r = regById(L.regionOf(la, lo)); return r && la >= r.box[0] && la <= r.box[2] && lo >= r.box[1] && lo <= r.box[3] ? r : null; };
for (const r of REGIONS) COASTS.push({id: r.id, file: 'regions/' + r.id + '-coast.json', v: r.cv, box: [r.box[1], r.box[3], my(r.box[0]), my(r.box[2])]});
/* The closest level of a region's land is in one-degree blocks, each its own small file beside the region's (regions/<id>-coast/<block>.json). A block is read when the map is zoomed in over it, and kept in 'map-store' like the rest. Saving an area or sector keeps the blocks it touches, so their shoreline is there with no service; a region's blocks can also all be kept from Settings. Without a block the next wider level is drawn. */
const COAST_FULL = false /* true: adding a region fetches every close block of its shoreline at once (megabytes), as it did before. false: a region brings its two wider levels; close blocks come with a saved area or sector, as the map is moved with service, or all at once from Settings */, fullIds = () => { try { return JSON.parse(lsGet('coastall')) || []; } catch (_) { return []; } }, wantFull = id => COAST_FULL || fullIds().includes(id); let fineBusy = ''; const fullPut = a => { try { localStorage.setItem('coastall', JSON.stringify(a)); } catch (_) {} }, regKb = r => r.kb + (COAST_FULL ? r.fkb || 0 : 0), mb = kb => (kb / 1000).toFixed(1) + ' MB';
const blockAt = (j, k) => '/coaststore/' + j.file.replace(/\.json$/, '/') + k + '@' + j.ver, blockFile = (j, k) => j.file.replace(/\.json$/, '/') + k + '.json?v=' + j.ver;
async function coastBlocks(j, box) { /* keep blocks on the phone without reading them: all of them, or those a saved box touches */
  const lv = j.lv[0]; if (!lv.c) return 0; if (!window.caches || !navigator.onLine) return 1; let c, bad = 0; try { c = await caches.open('map-store'); } catch (_) { return 1; } const w = lv.t * lv.ch; /* answers how many blocks could not be kept */
  for (const k of lv.c) { if (box) { const [bx, by] = k.split('_').map(Number), x0 = j.o[0] + bx * w, la = j.o[1] + by * w; if (x0 > box.x1 || x0 + w < box.x0 || my(la) > box.y1 || my(la + w) < box.y0) continue; }
    try { if (await c.match(blockAt(j, k))) continue; const r = await fetch(blockFile(j, k)); if (r.ok) await c.put(blockAt(j, k), r); else bad++; } catch (_) { bad++; } }
  return bad;
}
function coastBlock(j, k) { /* a block's squares, or null while it is on its way */
  const b = j.fine.get(k); if (b) { if (b === 1) return null; b.at = ++coastN; return b; } j.fine.set(k, 1);
  (async () => { let d = null, c = null; try { c = window.caches ? await caches.open('map-store') : null; const r = c && await c.match(blockAt(j, k)); if (r) d = await r.json(); } catch (_) { d = null; }
    if (!d && navigator.onLine) { const r = await fetch(blockFile(j, k)); if (!r.ok) throw 0; const copy = r.clone(); d = await r.json(); if (c) c.put(blockAt(j, k), copy).catch(() => {}); }
    if (!d) throw 0; d.at = ++coastN; j.fine.set(k, d); const got = [...j.fine].filter(x => x[1] !== 1); if (got.length > 9) j.fine.delete(got.sort((a, b) => a[1].at - b[1].at)[0][0]); paint(); })().catch(() => { coastFail.add(j.file + '|' + k); setTimeout(() => { j.fine.delete(k); coastFail.delete(j.file + '|' + k); }, 2e4); }); /* no service or no such file: the wider chart is drawn meanwhile, and it is asked for again later */
  return null;
}
function coastForget(e) { /* a region taken off the phone: its shoreline file and blocks go from 'map-store' too */ if (window.caches) caches.open('map-store').then(c => c.keys().then(ks => { const a = '/coaststore/' + e.file + '@', b = '/coaststore/' + e.file.replace(/\.json$/, '/'); for (const k of ks) { const u = new URL(k.url).pathname; if (u.startsWith(a) || u.startsWith(b)) c.delete(k); } })).catch(() => {}); }
function coastGet(e, now, box) { /* now: ask even if the last try just failed (a region added, or a sector download whose box is given) */
  if (e.got) { if (now && (box || wantFull(e.id))) coastBlocks(e.got, box); return Promise.resolve(); } if (PREVIEW) return Promise.resolve(); if (e.busy) return e.busy; if (e.ask > Date.now() && !now) return Promise.resolve(); e.ask = Date.now() + 6e4; const file = e.file, at = v => '/coaststore/' + file + '@' + v;
  return e.busy = (async () => { let j = null, c = null; try { c = window.caches ? await caches.open('map-store') : null; const r = c && await c.match(at(e.v)); if (r) j = await r.json(); if (j && j.v !== 2) j = null; /* a copy in the older layout is not used */ } catch (_) { j = null; }
    if (!j) { if (!navigator.onLine) return; /* never fetched and no service: the coarse outline stays, with nothing to report */ const r = await fetch(file + '?v=' + e.v); if (!r.ok) throw 0; const copy = r.clone(); j = await r.json();
      if (c) try { await c.put(at(e.v), copy); for (let v = 1; v < e.v; v++) c.delete(at(v)).catch(() => {}); if (e.v > 1) c.keys().then(ks => { const b = '/coaststore/' + file.replace(/\.json$/, '/'); for (const k of ks) { const u = new URL(k.url).pathname; if (u.startsWith(b) && !u.endsWith('@' + e.v)) c.delete(k); } }).catch(() => {}); /* blocks of an older build of this shoreline go too */ } catch (_) {} /* no room to keep it: it is still drawn this time, and asked for again next time */ }
    if (j.v !== 2) throw 0; j.file = file; j.box = e.box; j.ver = e.v; j.fine = new Map(); if (j.lv[0].c) j.lv[0].cs = new Set(j.lv[0].c); e.got = j; if (now && (box || wantFull(e.id))) coastBlocks(j, box); coasts.push(j); if (!coast) coast = j; paint(); })().catch(() => {}).finally(() => { e.busy = null; });
}
const coastKeep = box => Promise.all(COASTS.filter(e => hasReg(e.id) && !(box.x1 < e.box[0] - .5 || box.x0 > e.box[1] + .5 || box.y1 < e.box[2] - .5 || box.y0 > e.box[3] + .5)).map(e => coastGet(e, 1, box))); /* a saved area or sector also keeps the shoreline of the coast it touches, so its inlets show with no service */
function coastTile(lv, li, tx, ty) { /* one square's land as ready shapes, measured from the square's own corner so nothing is lost to rounding at the tightest zoom */
  const key = coast.file + '|' + li + '|' + tx + '_' + ty; let t = coastTiles.get(key); if (t) { t.at = ++coastN; return t; } const blk = lv.d ? lv : coast.fine.get(Math.floor(tx / lv.ch) + '_' + Math.floor(ty / lv.ch)), d = blk && blk !== 1 && blk.d[tx + '_' + ty]; if (!d) return null;
  const ox = coast.o[0] + tx * lv.t, oy = coast.o[1] + ty * lv.t, y0 = my(oy), gs = [];
  const ring = (r, path, shut) => { const m = r.length / 2, px = new Float64Array(m), py = new Float64Array(m), rx = new Int32Array(m), ry = new Int32Array(m); let x = 0, y = 0; for (let i = 0; i < m; i++) { x += r[2 * i]; y += r[2 * i + 1]; rx[i] = x; ry[i] = y; px[i] = x / 1e5; py[i] = my(oy + y / 1e5) - y0; i ? path.lineTo(px[i], py[i]) : path.moveTo(px[i], py[i]); } if (shut) path.closePath(); return [px, py, rx, ry]; }, T = Math.round(lv.t * 1e5);
  for (const g of d) { const o = {b: g[0], full: g[1] === 1, c: new Path2D(), f: new Path2D(), s: new Path2D(), n: new Path2D(), w: null, l: null};
    if (!o.full) for (const r of g[1]) ring(r, o.c, 1);
    g[2].forEach((r, q) => { const [px, py, rx, ry] = ring(r, o.f, 1), m = px.length, kind = new Uint8Array(m).fill(1), k = g[3][q]; for (let j = 0; j < k.length; j += 2) kind.fill(k[j + 1], k[j]); /* each edge is shore (1) or not (2): where a square or a chart ends. Only shore gets a coastline drawn. */
      for (const [path, want] of [[o.s, 1], [o.n, 2]]) { let on = false; for (let i = 0; i < m; i++) { const j = (i + 1) % m; if (kind[i] !== want || (want === 2 && ((rx[i] === rx[j] && (rx[i] < 0 || rx[i] > T)) || (ry[i] === ry[j] && (ry[i] < 0 || ry[i] > T))))) { on = false; continue; } /* an edge along the cut side of a square gets no line at all. A square's land is cut a little past its side, so two squares overlap and no hairline is left to seal; and where one piece of land leaves a square and comes back, the cut joins the two parts with an edge that runs across the water between them, which showed as a thin land-colored line over a creek or a bay */ if (!on) path.moveTo(px[i], py[i]); path.lineTo(px[j], py[j]); on = true; } } });
    if (g[4] && g[4].length) { o.w = new Path2D(); for (const r of g[4]) ring(r, o.w, 1); } if (g[5] && g[5].length) { o.l = new Path2D(); for (const r of g[5]) ring(r, o.l, 0); } gs.push(o); }
  t = {g: gs, ox, y0, w: lv.t, h: my(oy + lv.t) - y0, at: ++coastN}; coastTiles.set(key, t); if (coastTiles.size > 120) for (const [k2] of [...coastTiles].sort((a, b) => a[1].at - b[1].at).slice(0, 40)) coastTiles.delete(k2); return t;
}
/* The land is NOAA's own charted land (the same shoreline as its chart), kept at four chart scales. A square can hold more than one: the chart drawn for this zoom where there is one, and a wider chart for the rest of the square. They are painted widest first on a sheet of their own; each closer chart first wipes its whole reach clean, so the wider chart never shows through its water. The built-in outline is underneath, for land no chart reaches. The finished sheet goes on the map in one piece, over the water colors, so they end exactly at the shore. */
let landCv = null, landKey = '', vecLand = false, landTs = [], landLi = -1;
function landPlan() { /* which detailed squares this view needs. vecLand: charted land will be drawn, so the depth picture leaves its own rougher land out */
  landTs = []; vecLand = false; landLi = -1; if (!cam) return;
  if (cam.s >= COAST_S) for (const e of COASTS) if (!e.got && hasReg(e.id) && cam.x >= e.box[0] - .5 && cam.x <= e.box[1] + .5 && cam.y >= e.box[2] - .5 && cam.y <= e.box[3] + .5) coastGet(e); /* only the coast under the middle of the map, and only once zoomed in far enough to draw it */
  if (coasts.length > 1) { let best = -1e9; for (const c of coasts) { const d = Math.min(cam.x - c.box[0], c.box[1] - cam.x, cam.y - c.box[2], c.box[3] - cam.y); if (d > best) { best = d; coast = c; } } } /* neighbouring regions overlap: the one the middle of the map is deepest inside is drawn */
  let li = coast ? coast.lv.findIndex(l => cam.s >= l.s) : -1; if (li < 0) return;
  if (!coast.lv[li].d) { const l0 = coast.lv[li], w = l0.t * l0.ch, a = W / 2 / cam.s, b = H / 2 / cam.s; let ok = true; for (let i = Math.floor((cam.x - a - coast.o[0]) / w); i <= Math.floor((cam.x + a - coast.o[0]) / w); i++) for (let j = Math.floor((iy(cam.y - b) - coast.o[1]) / w); j <= Math.floor((iy(cam.y + b) - coast.o[1]) / w); j++) if (l0.cs.has(i + '_' + j) && !coastBlock(coast, i + '_' + j)) ok = false; if (!ok) li++; } /* a close block still on its way: the next wider chart is drawn until it lands */
  const lv = coast.lv[li], hw = W / 2 / cam.s, hh = H / 2 / cam.s, i1 = Math.floor((cam.x + hw - coast.o[0]) / lv.t), j1 = Math.floor((iy(cam.y + hh) - coast.o[1]) / lv.t);
  for (let i = Math.floor((cam.x - hw - coast.o[0]) / lv.t); i <= i1; i++) for (let j = Math.floor((iy(cam.y - hh) - coast.o[1]) / lv.t); j <= j1; j++) { const t = coastTile(lv, li, i, j); if (t) landTs.push(t); }
  vecLand = landTs.length > 0; landLi = li;
}
function drawLand() {
  if (!vecLand) return geoDraw(geo.land, pal.land, pal.coast);
  const key = [cam.x, cam.y, cam.s, W, H, DP, pal.land, coast.file, landLi, landTs.length].join();
  if (key !== landKey || !landCv) { landKey = key; if (!landCv) landCv = document.createElement('canvas'); if (landCv.width !== cv.width || landCv.height !== cv.height) { landCv.width = cv.width; landCv.height = cv.height; }
    const lx = landCv.getContext('2d'), at = t => lx.setTransform(DP * cam.s, 0, 0, -DP * cam.s, DP * (W / 2 + (t.ox - cam.x) * cam.s), DP * (H / 2 + (cam.y - t.y0) * cam.s)), e = 1 / cam.s;
    lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = 'source-over'; lx.clearRect(0, 0, landCv.width, landCv.height); geoDraw(geo.land, pal.land, pal.coast, lx); lx.lineJoin = lx.lineCap = 'round';
    for (let b = 2; b <= 5; b++) { const gs = []; for (const t of landTs) for (const g of t.g) if (g.b === b) gs.push([t, g]); if (!gs.length) continue;
      lx.globalCompositeOperation = 'destination-out'; lx.fillStyle = '#000'; for (const [t, g] of gs) { at(t); const m = Math.min(e, t.w * .0016), hh = Math.abs(t.h); if (g.full) lx.fillRect(-m, -m, t.w + 2 * m, hh + 2 * m); else { lx.save(); lx.beginPath(); lx.rect(-m, -m, t.w + 2 * m, hh + 2 * m); lx.clip(); lx.fill(g.c); lx.restore(); } } /* the wipe stops half as far past a square's side as the square's own land reaches, so the land always closes what its wipe opened in the square next door, with no line needed along the side to seal it */
      lx.globalCompositeOperation = 'source-over'; lx.strokeStyle = pal.coast; lx.lineWidth = 2.6 / cam.s; for (const [t, g] of gs) { at(t); lx.stroke(g.s); } /* the shore line goes on before the land and twice as wide: the land then covers its inner half. NOAA charts the land of each state as its own piece, and with the line drawn last every state border showed as a coastline; drawn first, a line with land on both sides is covered whole */
      lx.fillStyle = pal.land; for (const [t, g] of gs) { at(t); lx.fill(g.f); }
      lx.strokeStyle = pal.land; lx.lineWidth = 2 / cam.s; lx.lineCap = 'butt'; for (const [t, g] of gs) { at(t); lx.stroke(g.n); } lx.lineCap = 'round'; /* square ends: a round end reached past the shore and left a pale nick in the coastline. Seals the hairline where two squares or two charts meet on land */
      lx.globalCompositeOperation = 'destination-out'; for (const [t, g] of gs) if (g.w) { at(t); lx.fill(g.w); } lx.globalCompositeOperation = 'source-over'; /* lakes, rivers and canals charted on top of the land are cut out of it, so they show as water like the rest */
      lx.strokeStyle = pal.coast; lx.lineWidth = 1.3 / cam.s; for (const [t, g] of gs) if (g.w) { at(t); lx.stroke(g.w); }
      lx.lineWidth = 1.4 / cam.s; for (const [t, g] of gs) if (g.l) { at(t); lx.stroke(g.l); } /* jetties, breakwaters and piers charted as lines */ }
    lx.setTransform(1, 0, 0, 1, 0, 0); }
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(landCv, 0, 0); cx.setTransform(DP, 0, 0, DP, 0, 0); cx.lineWidth = 1;
}
/* ---------- NOAA chart: the official electronic chart, drawn under everything once you zoom in ---------- */
/* NOAA's chart server is no longer asked for anything (offshore-29). Its last use was its land, laid over a colour layer on the satellite photo; the built-in land does that now. */
const charts = [], chartTimer = {}, chartCtl = {}, chartDue = new Set(), chartLag = () => $('ghOpen') ? 20 : 450; /* the wait before a picture is asked for is there so a map being moved does not ask at every step; behind the opening screen nothing is moving, so it is asked for at once */ let savedSharp = false; /* savedSharp: the depth view on this frame is saved squares that need nothing more. */ /* chartDue: the base maps a picture is about to be asked for (the wait in chartTimer is running), for the opening screen (see openBusy) */ /* the last few chart pictures, newest last: {x0, x1, y0, y1, s, im} in this chart's own units */
const baseMap = () => { if (PREVIEW) return 'plain'; const b = cfg().base || (cfg().nochart ? 'plain' : 'contour'); return b === 'full' || b === 'land' || b === 'depth' ? 'contour' : b; }, /* the NOAA chart base maps were dropped (the full chart first, as too slow; then land only and chart with depths). A phone that had one chosen gets depth contours; what it saved is left as it is. */ chartOn = () => baseMap() !== 'plain' && (navigator.onLine || have.size > 0 || liveIdx.length > 0) && cam.s > (baseMap() === 'photo' ? 40 : 0); /* depth contours show at every zoom (see the depth rule); the satellite photo once zoomed in a little */
/* Depths over the satellite photo (offshore-29): the same depth lines and numbers as the Depth contours map, by the same depth rule and from the same depths, drawn over the photo in bone with a dark edge so they read on dark water and pale sand alike. No shading, no hatch and no survey land: only the lines. On unless switched off in the Layers menu (saved as nophd), and only while the photo is the base map. */
const photoD = () => baseMap() === 'photo' && !cfg().nophd;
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
/* ---------- maps kept on this device ----------
   Two things live in one browser store ('map-store', apart from the log and from the app's own files, and left alone by app updates):
   1. Saved areas. "Save area for offline" cuts the water on screen into square pictures on a fixed grid, at this zoom and several closer ones, and fetches them all: depths, which give both the contour view and the depth readout. Inside a saved area the map draws from these and asks the network for nothing.
   2. Every big picture the map loads by itself is kept too, under the address it came from, so the same water at the same zoom is on screen at once next time.
   A phone can clear this store if it runs short of room, so it is a help, not a promise. */
const TILE = 512, TPX = 1024, TG = 192, MERC = 20037508.342789244 / 180, have = new Set(), tiles = new Map(), tileBusy = new Set();
let mapCache = null, mapTried = !window.caches, tStamp = 0, tileFloor = 0, liveIdx = [], saving = null, areaList = null, paper = false; /* paper: NOAA's pale chart fills the view on this frame (see tint) */
try { liveIdx = JSON.parse(localStorage.getItem('livemap')) || []; } catch (_) {}
const tkey = (b, k, i, j) => `t/${b}/${k}/${i}/${j}`, turl = key => '/mapstore/' + key, nap = ms => new Promise(r => setTimeout(r, ms));
if (window.caches) caches.open('map-store').then(async c => { const dead = []; for (const r of await c.keys()) { const p = new URL(r.url); if (p.hostname === 'gis.charttools.noaa.gov') dead.push(r); else if (p.origin === location.origin && p.pathname.startsWith('/mapstore/')) { const key = decodeURIComponent(p.pathname.slice(10)); if (OLDSQ.test(key)) dead.push(r); else have.add(key); } } mapCache = c; if (have.size || liveIdx.length) paint(); oldMaps(c, dead); }).catch(() => {}).finally(() => { mapTried = true; });
/* Chart pictures no part of the app reads any more (offshore-29): the squares an offline area saved for the NOAA chart base maps (t/land, t/depth, t/full) and the chart land pictures kept from NOAA's chart server. They are removed from this map store, which holds map pictures only, never the log, and the saved areas stop listing them. An area that held nothing but chart squares has nothing left and is taken off the list. Depth squares are untouched. */
const OLDSQ = /^t\/(land|depth|full)\//;
function oldMaps(c, dead) { for (const r of dead) c.delete(r).catch(() => {}); if (liveIdx.some(x => /gis\.charttools\.noaa\.gov/.test(x[0]))) { liveIdx = liveIdx.filter(x => !/gis\.charttools\.noaa\.gov/.test(x[0])); try { localStorage.setItem('livemap', JSON.stringify(liveIdx)); } catch (_) {} }
  try { const as = areas(); if (as.some(a => a.kinds && a.kinds.some(k => k !== 'contour'))) areasPut(as.map(a => a.kinds && a.kinds.some(k => k !== 'contour') ? Object.assign({}, a, {kinds: a.kinds.filter(k => k === 'contour')}, a.keys ? {keys: a.keys.filter(k => !OLDSQ.test(k))} : {}) : a).filter(a => !a.kinds || a.kinds.length)); } catch (_) {} }
/* THE DEPTH RULE. Which depth lines and numbers are drawn is set by the zoom alone, for the whole screen at once. Never by the water that happens to be in one square or one picture: that is what made one patch full of lines and the next one empty.
   zoom, in points of screen for one degree    lines every           deeper, every            deeper still, every
   under 90 (a whole coast)                    200 ft, to 2,000 ft   1,000 ft, to 10,000 ft   10,000 ft
   90 to 362                                   50 ft, to 500 ft      250 ft, to 2,500 ft      2,500 ft
   362 to 1,448                                20 ft, to 200 ft      100 ft, to 1,000 ft      1,000 ft
   1,448 to 5,793                              10 ft, to 100 ft      50 ft, to 500 ft         500 ft
   5,793 and closer                            5 ft, to 50 ft        25 ft, to 250 ft         250 ft
   The gap widens with depth (five times wider past the tenth line, fifty times past the fiftieth line's depth) so a canyon wall is not a solid block and a flat is not empty.
   Shade: water darkens with its depth on one fixed scale (to 3,000 ft), the same at every zoom.
   Numbers: the screen is cut into blocks 128 to 256 points across, fixed to the chart, not to the picture. Each block of water gets exactly one number: on the depth line nearest its middle, or, where no line crosses the block, the depth at its middle (lighter and slanted).
   Source: NOAA's depth surveys (the DEM mosaic, which holds the finest survey there is at each point), asked for as one picture of the view. Saved squares stand in when there is no service or they are sharper, drawn by this same rule whatever step they were saved at. Water no source has a depth for gets a faint hatch and no lines or numbers. */
const depthB = s => s < 90 ? 200 : s < 362 ? 50 : s < 1448 ? 20 : s < 5793 ? 10 : 5;
const lvAt = (B, d) => d <= 10 * B ? Math.max(B, Math.ceil(d / B) * B) : d <= 50 * B ? Math.ceil(d / (5 * B)) * 5 * B : Math.ceil(d / (50 * B)) * 50 * B, /* the first line at or deeper than d feet */ lvNext = (B, L) => L < 10 * B ? L + B : L < 50 * B ? L + 5 * B : L + 50 * B, lvBold = (B, L) => L % ((L <= 10 * B ? 5 : L <= 50 * B ? 25 : 100) * B) === 0;
const depthKv = () => Math.round(Math.log2(cam.s)), tileRule = k => depthB(cam.s) + '|' + Math.min(4, Math.max(-2, depthKv() - k)) + (photoD() ? '|p' : ''); /* a saved square is redrawn when the rule for the view changes, or when it is shown much larger or smaller than it was saved for (so its lines stay thin) */
function tileUrl(b, k, i, j) { const D = TILE / 2 ** k, e = b === 'contour' ? D / TG / 2 : 0, bb = [(i * D - e) * MERC, (j * D - e) * MERC, ((i + 1) * D + e) * MERC, ((j + 1) * D + e) * MERC].join(); /* depths are asked for half a dot wider all round, so the outermost depths sit exactly on the square's edge and lines run unbroken into the next square */
  return b === 'contour' ? DEM + `exportImage?bbox=${bb}&bboxSR=3857&imageSR=3857&size=${TG + 1},${TG + 1}&format=bip&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image` : ''; } /* only depth squares are saved now: the chart squares went with the chart base maps (offshore-28) */
async function tileFetch(b, k, i, j, go = 0) { /* go: which try this is. NOAA's chart server answers in a fifth of a second, except that about one request in seven hangs for most of a minute (timed). So a chart request is dropped after 5 seconds and asked again under a slightly different address, which nearly always comes straight back. */
  const key = tkey(b, k, i, j), ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 25000);
  try {
    if (b === 'contour') { const n = (TG + 1) ** 2, u = tileUrl(b, k, i, j); let f = await demGet(go % 2 ? dem2(u) : u, n, ctl.signal); if (!demClean(f)) { f = await demGet(go % 2 ? u : dem2(u), n, ctl.signal); if (!demClean(f)) throw 0; } /* an answer with holes is not saved: the other copy is asked, and failing that the square counts as not arrived */
      const q = new Int16Array(n); for (let x = 0; x < n; x++) { const t = f[x] === f[x] ? Math.max(-32767, Math.min(32767, Math.round(f[x] * 10))) : -32768; q[x] = t === 0 ? (f[x] < 0 ? -1 : 1) : t; } /* kept as tenths of a meter: half the room. Nothing is kept as exactly 0, so a 0 in a saved square can only be a hole */
      await mapCache.put(turl(key), await depthPack(q)); have.add(key); return q; }
    throw 0; /* no other kind of square is fetched any more */ } finally { clearTimeout(tm); } }
async function tileLoad(b, k, i, j) { const key = tkey(b, k, i, j); if (tileBusy.has(key) || !mapCache) return; tileBusy.add(key);
  try { const r = await mapCache.match(turl(key)); if (!r) throw 0; const D = TILE / 2 ** k, t = {b, k, x0: i * D, x1: (i + 1) * D, y0: j * D, y1: (j + 1) * D, crop: 0, at: ++tStamp};
    if (b === 'contour') { const q = await depthRead(r), n = TG + 1, a = new Float32Array(n * n); if (q.length < n * n) throw 0; let zs = 0; for (let x = 0; x < n * n; x++) if (q[x] === 0) zs++; const holes = zs > n * n * .03; /* a square saved before the app learned to refuse NOAA's zero-filled answers: its zeros are holes, not shore */ for (let x = 0; x < n * n; x++) a[x] = q[x] === -32768 || holes && q[x] === 0 ? NaN : q[x] / 10; const e = D / TG / 2, pw = Math.round(TPX * n / TG); t.g = {x0: t.x0 - e, y1: t.y1 + e, dx: D / TG, dy: D / TG, w: n, h: n, a}; pal = pal || colors(1); t.pw = pw; t.crop = pw / n / 2; tileDraw(t); }
    else t.im = await createImageBitmap(await r.blob());
    tiles.set(key, t); if (tiles.size > TILEMAX) { const old = [...tiles].filter(p => p[1].at <= tileFloor).sort((p, q) => p[1].at - q[1].at).slice(0, tiles.size - TILEMAX); /* never one the screen is using right now, however many a big screen needs */ for (const [kk, o] of old) { tiles.delete(kk); if (o.im.close) o.im.close(); else o.im.width = 0; } } /* each is about 4 MB once opened, so only the ones in use stay open */
  } catch (_) { have.delete(key); } tileBusy.delete(key); paint(); if (wantDepth && !depthHad && picked && !hover) drawHits(); else readout(); }
function tileSoon(t) { /* the same, built between frames while the square's old picture stays on screen */ const rule = tileRule(t.k); if (t.job && t.job.rule === rule) return; if (t.job) t.job.dead = true; t.job = picSoon(t.g, t.pw, t.pw, TPX / TILE / 2 ** Math.min(4, Math.max(-2, depthKv() - t.k)), depthB(cam.s), im => { const old = t.im; t.im = im; t.rule = rule; t.job = null; if (old && old !== im) { if (old.land) old.land.width = 0; old.width = 0; } paint(); }); t.job.rule = rule; }
function tileDraw(t) { /* a saved depth square, drawn by the rule for the view on screen now */ const old = t.im; t.rule = tileRule(t.k); t.im = contourPic(t.g, t.pw, t.pw, TPX / TILE / 2 ** Math.min(4, Math.max(-2, depthKv() - t.k)), depthB(cam.s)); if (old) { if (old.land) old.land.width = 0; old.width = 0; } }
const TILEMAX = navigator.deviceMemory && navigator.deviceMemory <= 2 ? 12 : 18; /* open chart pictures kept in memory: fewer on a phone that says it has 2 GB or less, where 18 of them (about 70 MB) can get the app closed */
function tileSet(b) { /* the saved squares that make up this view: the closest level that has any. Where that level has a gap (a sector skips deep water and dry land at its closest levels), the part of a wider saved square that covers the gap fills it. */
  if (!have.size) return null; const w = W / 2 / cam.s, h = H / 2 / cam.s, kc = Math.round(Math.log2(cam.s));
  for (let k = Math.max(kc, Math.min(7, kc + 2)); k >= kc - 6; k--) { /* zoomed far out, the widest saved squares (step 7) are shown smaller rather than nothing */ const D = TILE / 2 ** k, i0 = Math.floor((cam.x - w) / D), i1 = Math.floor((cam.x + w) / D), j0 = Math.floor((cam.y - h) / D), j1 = Math.floor((cam.y + h) / D), n = (i1 - i0 + 1) * (j1 - j0 + 1), list = []; let exact = 0; if (n > 30) continue;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { if (have.has(tkey(b, k, i, j))) { list.push([b, k, i, j]); exact++; continue; } for (let u = 1; u <= 6; u++) { const ia = Math.floor(i / 2 ** u), ja = Math.floor(j / 2 ** u); if (have.has(tkey(b, k - u, ia, ja))) { list.push([b, k - u, ia, ja, [i * D, (i + 1) * D, j * D, (j + 1) * D]]); break; } } }
    if (exact) return {list, full: exact === n, all: list.length === n, k}; }
  return null; }
const wetIn = (t, c) => { /* is there any water in this part of a saved depth square? Dry land has nothing finer worth fetching. */ const key = c.join(); let v = t.wet && t.wet.get(key); if (v === undefined) { v = false; const g = t.g, j0 = Math.max(0, Math.floor((c[0] - g.x0) / g.dx)), j1 = Math.min(g.w - 1, Math.ceil((c[1] - g.x0) / g.dx)), i0 = Math.max(0, Math.floor((g.y1 - c[3]) / g.dy)), i1 = Math.min(g.h - 1, Math.ceil((g.y1 - c[2]) / g.dy)); for (let i = i0; i <= i1 && !v; i++) for (let j = j0; j <= j1; j++) if (g.a[i * g.w + j] < 0) { v = true; break; } (t.wet || (t.wet = new Map())).set(key, v); } return v; };
function tileDepth(la, lo) { /* depth from a saved square, finest first, for when the live depths are out of reach */
  if (!have.size) return null; const y = my(la); for (let k = 16; k >= 6; k--) { const D = TILE / 2 ** k, i = Math.floor(lo / D), j = Math.floor(y / D), key = tkey('contour', k, i, j); if (!have.has(key)) continue; const t = tiles.get(key); if (!t) { tileLoad('contour', k, i, j); return null; } t.at = ++tStamp; return bil(t.g, la, lo); } return null; }
function drawChart(b = baseKind()) { /* b: which kind of picture: depth contours, or the satellite photo for a day */
  const mulC = !!layer && b === 'contour' && baseMap() === 'contour' && !!pal && !pal.dark; /* light mode, a colour layer under the depth picture: the picture shades deep water with see-through white, which washed strong colour under it pale (red and purple read as pink in the Gulf Stream). Multiplied in, the white changes nothing and the lines still darken, so the colour keeps its full strength */
  const w = W / 2 / cam.s, h = H / 2 / cam.s, off = !navigator.onLine, cover =c => c.x0 <= cam.x - w && c.x1 >= cam.x + w && c.y0 <= cam.y - h && c.y1 >= cam.y + h; let good = false; paper = false; depthSrc = []; if (b === 'contour') savedSharp = false;
  const on = charts.filter(c => c.b === b && !(c.x1 < cam.x - w || c.x0 > cam.x + w || c.y1 < cam.y - h || c.y0 > cam.y + h)).slice(-2); /* the newest picture, with one older one underneath so there is something to see while a sharper one loads. Stretching more big pictures than that on every frame is slow. */
  if (on[1] && cover(on[1])) on.shift(); /* when the newest picture fills the screen the older one is not drawn under it: it would only cost time, and show through see-through water */
  const live = on.length && cover(on[on.length - 1]) && sharp(on[on.length - 1]), ts = live ? null : /* a sharp picture already in hand wins; otherwise saved squares come before a stretched old picture */ tileSet(b) || (off && !b.startsWith('photo|') ? tileSet('contour') : null); /* with no service and no saved chart of this kind, saved contours are better than nothing */
  if (ts) { /* saved squares: drawn edge to edge on whole dots so no seam shows */
    paper = !!ts.all && ts.list.every(e => e[0] !== 'contour' && tiles.has(tkey(e[0], e[1], e[2], e[3])));
    tileFloor = tStamp; let soft = ts.all ? 0 : 1, redo = 3, later = false; /* redo: a square drawn under another zoom's rule is redrawn, three a frame so the map never stalls */ /* soft: a gap filled from a wider square where closer detail could still be fetched */
    for (const [tb, k, i, j, cl] of ts.list) { const t = tiles.get(tkey(tb, k, i, j)); if (!t) { tileLoad(tb, k, i, j); if (cl) soft++; continue; } t.at = ++tStamp; if (cl && (!t.g || wetIn(t, cl))) soft++; if (t.g) { if (t.rule !== tileRule(t.k)) tileSoon(t); else if (t.job) { t.job.dead = true; t.job = null; } } /* a square drawn under another zoom's rule keeps showing while its new picture is built between frames */
      const c = cl || [t.x0, t.x1, t.y0, t.y1], f = (t.im.width - 2 * t.crop) / (t.x1 - t.x0), x = Math.round(X(c[0])), x2 = Math.round(X(c[1])), y = Math.round(H / 2 + (cam.y - c[3]) * cam.s), y2 = Math.round(H / 2 + (cam.y - c[2]) * cam.s); if (mulC) cx.globalCompositeOperation = 'multiply'; cx.drawImage(t.im, t.crop + (c[0] - t.x0) * f, t.crop + (t.y1 - c[3]) * f, (c[1] - c[0]) * f, (c[3] - c[2]) * f, x, y, x2 - x, y2 - y); cx.globalCompositeOperation = 'source-over'; if (t.g) depthSrc.push([t.g, c[0], c[1], c[2], c[3]]); if (!vecLand && t.im.land && cam.s >= 250) { const q = t.im.land.width / t.im.width; cx.drawImage(t.im.land, (t.crop + (c[0] - t.x0) * f) * q, (t.crop + (t.y1 - c[3]) * f) * q, (c[1] - c[0]) * f * q, (c[3] - c[2]) * f * q, x, y, x2 - x, y2 - y); } }
    if (later) setTimeout(paint, 40); clearTimeout(chartTimer[b]); chartDue.delete(b); if (off || (ts.full || !soft) && cam.s <= 2 ** ts.k * (TPX / TILE) / .8) { if (b === 'contour') savedSharp = true; return; } /* saved and sharp: nothing to ask for */
    chartDue.add(b); chartTimer[b] = setTimeout(chartGet, chartLag(), b); return; /* saved but soft, or only part of the view: show it while a fresh picture is fetched */
  }
  if (b === 'contour' && !on.some(cover) && dGrid && !dGrid.holes && !charts.some(c => c.g === dGrid)) { const g = dGrid, c = {x0: g.x0, x1: g.x0 + g.dx * g.w, y0: g.y1 - g.dy * g.h, y1: g.y1, s: cam.s, r: 0, b, g}; if (cover(c)) { pal = pal || colors(1); c.B = depthB(cam.s); c.im = contourPic(g, 780, Math.round(780 * g.h / g.w * g.dy / g.dx), 780 / ((c.x1 - c.x0) * cam.s), c.B); charts.push(c); on.push(c); if (on.length > 2) on.shift(); while (charts.length > 6) { const o = charts.find(x => !on.includes(x)); if (!o) break; charts.splice(charts.indexOf(o), 1); if (o.im.close) o.im.close(); else { if (o.im.land) o.im.land.width = 0; o.im.width = 0; } } } } /* nothing sharp covers the view yet: the small block of depths fetched for the depth readout is drawn meanwhile, by the same rule, so the water is not left empty while NOAA's picture is on its way. r: 0 marks it as never sharp enough, so the real picture is still fetched */
  const B = depthB(cam.s);
  for (const c of on) {
    if (c.job && c.job.B !== B) { c.job.dead = true; c.job = null; } /* the zoom moved on before that picture was finished */
    if (c.g && (c.B !== B || (c.im.st || 0) !== (photoD() ? 1 : 0)) && !c.job) { const o = c.im; c.job = picSoon(c.g, o.width, o.height, 0, B, im => { const old = c.im; c.im = im; c.B = B; c.job = null; if (old && old !== im) { if (old.land) old.land.width = 0; old.width = 0; } paint(); }); c.job.B = B; } /* a picture drawn under another zoom's rule is redrawn from its depths: nothing is fetched */
    const two = c.g && on.length === 2 && c === on[0]; if (two) { const n = on[1]; cx.save(); cx.beginPath(); cx.rect(0, 0, W, H); cx.rect(X(n.x0), H / 2 + (cam.y - n.y1) * cam.s, (n.x1 - n.x0) * cam.s, (n.y1 - n.y0) * cam.s); cx.clip('evenodd'); } /* the older picture only shows outside the newer one: see-through water drawn twice came out darker in the overlap */
    if (mulC) cx.globalCompositeOperation = 'multiply'; cx.drawImage(c.im, X(c.x0), H / 2 + (cam.y - c.y1) * cam.s, (c.x1 - c.x0) * cam.s, (c.y1 - c.y0) * cam.s); cx.globalCompositeOperation = 'source-over'; if (!vecLand && c.im.land && cam.s >= 250) cx.drawImage(c.im.land, X(c.x0), H / 2 + (cam.y - c.y1) * cam.s, (c.x1 - c.x0) * cam.s, (c.y1 - c.y0) * cam.s); if (two) cx.restore(); if (c.g) depthSrc.push([c.g, c.x0, c.x1, c.y0, c.y1]);
    if (cover(c)) paper = true;
    if (cover(c) && (sharp(c) || off)) good = true; /* covers the screen and is sharp enough */
  }
  clearTimeout(chartTimer[b]); chartDue.delete(b); if (!good) { chartDue.add(b); chartTimer[b] = setTimeout(chartGet, chartLag(), b); } /* ask only once the chart has stopped moving */
}
/* pictures the map fetched by itself, kept under their own address. The newest 60, and a chart is fetched afresh after 45 days in case NOAA has corrected it. */
async function liveGet(u) { const e = liveIdx.find(x => x[0] === u); if (!e || !mapCache || navigator.onLine && Date.now() - e[1] > 45 * 864e5) return null; try { const r = await mapCache.match(u); return r ? await r.blob() : null; } catch (_) { return null; } }
function liveDrop(u) { if (mapCache) mapCache.delete(u).catch(() => {}); liveIdx = liveIdx.filter(x => x[0] !== u); try { localStorage.setItem('livemap', JSON.stringify(liveIdx)); } catch (_) {} }
async function livePut(u, blob) { if (!mapCache) return; try { await mapCache.put(u, new Response(blob)); liveIdx = liveIdx.filter(x => x[0] !== u); liveIdx.push([u, Date.now()]); while (liveIdx.length > 60) mapCache.delete(liveIdx.shift()[0]); localStorage.setItem('livemap', JSON.stringify(liveIdx)); } catch (_) {} }
/* One picture for the whole screen and a margin round it. Many small pictures at once make NOAA's server stall far more often. */
/* A picture is kept for as long as it will do: until the view leaves it, or you have zoomed in so far that it has under 0.8 of a dot for each point of screen, or out past a quarter of its zoom. Each picture reaches a full screen-width beyond the view on every side, so most drags and zooms load nothing at all. */
const sharp = c => (cam.s <= c.r / .8 || cam.s <= (c.top || 0)) && cam.s >= c.s / 4; /* top: a picture already at the size limit is as sharp as one asked for again would be, for every zoom that rounds to its step. Without it a wide screen (a computer, a tablet on its side) asked for the same picture twice a second for ever, and the map's place was never saved. */
const waitNote = (m, plain) => { const el = $('busy'); if (el.textContent !== m) el.innerHTML = m ? (plain ? '' : tide()) + '<span>' + esc(m) + '</span>' : ''; }; /* plain: a statement, not a wait, so no loader beside it */ /* a line on the map that says what it is waiting for, so a slow chart does not look like a frozen app */
/* Depth contours, drawn here. NOAA's chart server either prints every sounding or none, and its own contour lines are sparse near shore. So this view asks NOAA's coastal elevation model for a block of depths (one small request, about half a second) and draws from it: land, water that darkens a step at each line, the lines, and a handful of numbers in feet. Water is left see-through so wind, waves and water temp can show underneath. Depths are survey figures, not corrected for today's tide, and not for navigation. */
const STEPS = [1, 2, 5, 10, 20, 30, 50, 100, 200, 500, 1000], PHINK = '#f1ebda', PHEDGE = 'rgba(6,22,32,.74)'; /* depth lines and numbers over the satellite photo: bone, with a dark edge */
const rgbOf = col => { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 1, 1); return g.getImageData(0, 0, 1, 1).data; };
/* The picture can be built in one go (contourPic) or a few rows at a time between frames (picSoon), so a zoom that crosses to a new gap between lines does not freeze the map while every picture on screen is rebuilt: the picture drawn by the old rule stays up for the fraction of a second the new one takes. Both run the same steps (contourGen), so the finished picture is the same dot for dot. */
function contourPic(g, pw, ph, u, B) { const it = contourGen(g, pw, ph, u, B); let r; do r = it.next(); while (!r.done); return r.value; }
const picQ = []; let picT = 0; const PIC_MS = 6; /* the most time one turn spends building before the screen gets its turn */
function picRun() { picT = 0; const t0 = performance.now(); while (picQ.length) { const j = picQ[0]; if (j.dead) { picQ.shift(); continue; } let r; do r = j.it.next(); while (!r.done && performance.now() - t0 < PIC_MS); if (!r.done) break; picQ.shift(); if (!j.dead) j.done(r.value); } if (picQ.length) picT = setTimeout(picRun, 0); }
function picSoon(g, pw, ph, u, B, done) { const j = {it: contourGen(g, pw, ph, u, B), done, dead: false}; picQ.push(j); if (!picT) picT = setTimeout(picRun, 0); return j; } /* dead: set by whoever asked when the picture is no longer wanted (the zoom moved on) */
const picWait = (g, pw, ph, u, B) => new Promise(ok => picSoon(g, pw, ph, u, B, ok));
function* contourGen(g, pw, ph, u, B) { /* u: dots of picture for each point of screen. B: the gap between lines the depth rule gives this zoom. The numbers are not part of the picture: depthNums puts them on the screen. */
  u = u || pw / (W * 2); B = B || depthB(cam.s); const over = photoD(); /* over: for laying on the satellite photo. Lines only, bone with a dark edge */
  const {w, h, a} = g, n = w * h, d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = -a[i] * 3.28084; /* feet of water; under zero is land */
  const ink = rgbOf(pal.ink), c = document.createElement('canvas'); c.width = pw; c.height = ph; c.st = over ? 1 : 0; const k = c.getContext('2d');
  /* the fill, at half size: land, and water a shade darker for each line crossed */
  const fw = Math.ceil(pw / 2), fh = Math.ceil(ph / 2), f = document.createElement('canvas'); f.width = fw; f.height = fh; const fk = f.getContext('2d'), im = fk.createImageData(fw, fh), px = im.data, lim = fk.createImageData(fw, fh), lp = lim.data, land = rgbOf(pal.land), deep = pal.deepT; /* the land this depth survey implies goes on a sheet of its own (c.land): it is only shown where the map has no charted land to draw, because it is rougher and changes shape with the zoom */
  if (!over) for (let y = 0, o = 0; y < fh; y++) { if (!(y & 15)) yield; const gy = Math.min(h - 1.001, (y + .5) / fh * h - .5 < 0 ? 0 : (y + .5) / fh * h - .5), i = Math.floor(gy), t = gy - i;
    for (let x = 0; x < fw; x++, o += 4) { const gx = Math.min(w - 1.001, (x + .5) / fw * w - .5 < 0 ? 0 : (x + .5) / fw * w - .5), j = Math.floor(gx), u = gx - j, q = i * w + j, v = d[q] * (1 - t) * (1 - u) + d[q + 1] * (1 - t) * u + d[q + w] * t * (1 - u) + d[q + w + 1] * t * u;
      if (v !== v) { if (!((x + y) % 6)) { px[o] = ink[0]; px[o + 1] = ink[1]; px[o + 2] = ink[2]; px[o + 3] = 46; } continue; } /* no depth from any source: a faint hatch, the same everywhere */ if (v <= 0) { lp[o] = land[0]; lp[o + 1] = land[1]; lp[o + 2] = land[2]; lp[o + 3] = 255; } else { px[o] = deep[0]; px[o + 1] = deep[1]; px[o + 2] = deep[2]; px[o + 3] = v >= 3000 ? deep[3] : Math.round(deep[3] * Math.log1p(v / 15) / 5.3033); } /* the shade follows the depth itself on one fixed scale, so the same water is the same shade at every zoom and in every picture */ } }
  fk.putImageData(im, 0, 0); k.imageSmoothingEnabled = true; k.drawImage(f, 0, 0, pw, ph); const lf = document.createElement('canvas'); lf.width = fw; lf.height = fh; const lk = lf.getContext('2d'); lk.putImageData(lim, 0, 0); lk.setTransform(fw / pw, 0, 0, fh / ph, 0, 0); lk.lineCap = lk.lineJoin = 'round'; c.land = lf;
  /* the lines: each square of four depths is cut where a level crosses it */
  const sx = pw / w, sy = ph / h, segs = new Map(), cut = (L, q, i, j) => { const p = [d[q] - L, d[q + 1] - L, d[q + w + 1] - L, d[q + w] - L]; if (p.some(x => x !== x)) return; const e = []; /* corners clockwise from top left; e holds where the level crosses each edge */
    const X = [j, j + 1, j + 1, j], Y = [i, i, i + 1, i + 1]; for (let m = 0; m < 4; m++) { const m2 = (m + 1) % 4; if ((p[m] > 0) !== (p[m2] > 0)) { const t = p[m] / (p[m] - p[m2]); e.push((X[m] + (X[m2] - X[m]) * t + .5) * sx, (Y[m] + (Y[m2] - Y[m]) * t + .5) * sy); } }
    if (e.length >= 4) { let s = segs.get(L); if (!s) segs.set(L, s = []); s.push(e[0], e[1], e[2], e[3]); if (e.length === 8) s.push(e[4], e[5], e[6], e[7]); } };
  yield; for (let i = 0; i < h - 1; i++) { if (!(i & 7)) yield; for (let j = 0; j < w - 1; j++) { const q = i * w + j, lo = Math.min(d[q], d[q + 1], d[q + w], d[q + w + 1]), hi = Math.max(d[q], d[q + 1], d[q + w], d[q + w + 1]); if (lo !== lo || hi !== hi || hi <= 0 && lo <= 0 && hi === lo) continue; if (lo <= 0 && hi > 0) cut(0, q, i, j); for (let L = lvAt(B, Math.max(lo, 1e-6)); L < hi; L = lvNext(B, L)) cut(L, q, i, j); } }
  k.lineCap = 'round'; k.lineJoin = 'round';
  for (const [L, s] of segs) { yield; if (over && L === 0) continue; const k = L === 0 ? lk : c.getContext('2d'); k.beginPath(); for (let i = 0; i < s.length; i += 4) { k.moveTo(s[i], s[i + 1]); k.lineTo(s[i + 2], s[i + 3]); } const bold = L === 0 || lvBold(B, L), lw = Math.max(.75, (bold ? 1.8 : 1.1) * u); if (over) { k.strokeStyle = PHEDGE; k.lineWidth = lw + Math.max(1.4, 1.7 * u); k.globalAlpha = 1; k.stroke(); } k.strokeStyle = over ? PHINK : L === 0 ? pal.coast : pal.line; k.lineWidth = lw; k.globalAlpha = L === 0 || bold ? 1 : over ? .92 : .85; k.stroke(); } k.globalAlpha = 1;
  return c;
}
/* The depth numbers. They are put on the screen, not into the pictures, so they are the same size and spacing whatever picture or saved square lies underneath, never cut off where two squares meet, and stay put while the map moves. The blocks are fixed to the chart. depthSrc: the depths drawn on this frame, each with the part of the chart it covers. */
let depthSrc = [];
function depthCov() { /* the parts of the chart that surveyed depths will be drawn over on this frame: [x0, x1, y0, y1] each. The same choice drawChart makes. */
  const w = W / 2 / cam.s, h = H / 2 / cam.s, on = charts.filter(c => c.b === 'contour' && !(c.x1 < cam.x - w || c.x0 > cam.x + w || c.y1 < cam.y - h || c.y0 > cam.y + h)).slice(-2), n = on[on.length - 1];
  if (n && n.x0 <= cam.x - w && n.x1 >= cam.x + w && n.y0 <= cam.y - h && n.y1 >= cam.y + h && sharp(n)) return [[n.x0, n.x1, n.y0, n.y1]];
  const ts = tileSet('contour'); if (!ts) return on.map(c => [c.x0, c.x1, c.y0, c.y1]);
  const out = []; for (const [tb, k, i, j, cl] of ts.list) { const t = tiles.get(tkey(tb, k, i, j)); if (t) out.push(cl || [t.x0, t.x1, t.y0, t.y1]); } return out; }
const gridXY = (g, x, y) => { const fj = (x - g.x0) / g.dx - .5, fi = (g.y1 - y) / g.dy - .5; if (fi < 0 || fj < 0 || fi > g.h - 1 || fj > g.w - 1) return NaN; const i = Math.min(g.h - 2, Math.floor(fi)), j = Math.min(g.w - 2, Math.floor(fj)), p = fi - i, r = fj - j, a = g.a; return a[i * g.w + j] * (1 - p) * (1 - r) + a[i * g.w + j + 1] * (1 - p) * r + a[(i + 1) * g.w + j] * p * (1 - r) + a[(i + 1) * g.w + j + 1] * p * r; };
function depthFill(g) { /* holes in a set of depths are filled from other depths already in hand (older pictures, the readout's block), finest first. Real survey depths from a coarser look at the same water, never made up: a hole nothing covers stays a hole. */
  const src = charts.filter(c => c.g && c.g !== g && !c.g.holes).map(c => c.g).concat(dGrid && dGrid !== g && !dGrid.holes ? [dGrid] : []).sort((p, q) => p.dx - q.dx); if (!src.length) return;
  for (let i = 0, q = 0; i < g.h; i++) for (let j = 0; j < g.w; j++, q++) if (g.a[q] !== g.a[q]) { const x = g.x0 + (j + .5) * g.dx, y = g.y1 - (i + .5) * g.dy; for (const s of src) { const v = gridXY(s, x, y); if (v === v) { g.a[q] = v; break; } } } }
function depthNum(g, B, mx, myy, blk) { /* the number for one block, from one set of depths: [x, y, words, 1 if it is a depth at a point and not a line] or null */
  const j0 = Math.max(0, Math.floor((mx - blk / 2 - g.x0) / g.dx - .5)), j1 = Math.min(g.w - 1, Math.ceil((mx + blk / 2 - g.x0) / g.dx - .5)), i0 = Math.max(0, Math.floor((g.y1 - myy - blk / 2) / g.dy - .5)), i1 = Math.min(g.h - 1, Math.ceil((g.y1 - myy + blk / 2) / g.dy - .5)), st = Math.max(1, Math.floor((j1 - j0) / 40)), a = g.a, ft = -3.28084;
  let best = (blk * .42) ** 2, at = null;
  for (let i = i0; i <= i1; i += st) for (let j = j0; j <= j1; j += st) { const q = i * g.w + j, v = a[q] * ft; if (v !== v) continue;
    for (let s = 0; s < 2; s++) { if (s ? i + st > g.h - 1 : j + st > g.w - 1) continue; const v2 = a[s ? q + st * g.w : q + st] * ft; if (v2 !== v2) continue; const lo = Math.min(v, v2), hi = Math.max(v, v2); if (hi <= 0) continue; const Lv = lvAt(B, Math.max(lo, 1e-6)); if (Lv >= hi) continue;
      const t = (Lv - v) / (v2 - v) * st, x = g.x0 + (j + (s ? 0 : t) + .5) * g.dx, y = g.y1 - (i + (s ? t : 0) + .5) * g.dy, e = (x - mx) ** 2 + (y - myy) ** 2; if (e < best) { best = e; at = [x, y, String(Lv), 0]; } } }
  if (at) return at;
  const fj = (mx - g.x0) / g.dx - .5, fi = (g.y1 - myy) / g.dy - .5; if (fi < 0 || fj < 0 || fi > g.h - 1 || fj > g.w - 1) return null;
  const i = Math.min(g.h - 2, Math.floor(fi)), j = Math.min(g.w - 2, Math.floor(fj)), p = fi - i, r = fj - j, v = (a[i * g.w + j] * (1 - p) * (1 - r) + a[i * g.w + j + 1] * (1 - p) * r + a[(i + 1) * g.w + j] * p * (1 - r) + a[(i + 1) * g.w + j + 1] * p * r) * ft;
  return v >= 1 ? [mx, myy, String(Math.round(v)), 1] : null; /* no line crosses this block: the depth at its middle. Land, and water with no depth on record, get nothing */
}
function depthNums(over) { /* over: on the satellite photo, in bone with a dark edge */
  if (!depthSrc.length || !pal) return; const B = depthB(cam.s), blk = TILE / 2 ** (Math.floor(Math.log2(cam.s)) + 2), vw = W / 2 / cam.s, vh = H / 2 / cam.s;
  cx.save(); cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.lineWidth = over ? 4 : 3.4; cx.strokeStyle = over ? PHEDGE : pal.bg; cx.fillStyle = over ? PHINK : pal.ink;
  for (let bi = Math.floor((cam.x - vw) / blk); bi * blk < cam.x + vw; bi++) for (let bj = Math.floor((cam.y - vh) / blk); bj * blk < cam.y + vh; bj++) {
    const mx = (bi + .5) * blk, myy = (bj + .5) * blk; let g = null; for (const s of depthSrc) if (mx >= s[1] && mx <= s[2] && myy >= s[3] && myy <= s[4] && (!g || s[0].dx < g.dx)) g = s[0]; if (!g) continue; /* the finest depths that cover the middle of the block */
    const key = B + '|' + blk + '|' + bi + '|' + bj, m = g.nums || (g.nums = new Map()); let n = m.get(key); if (n === undefined) { if (m.size > 500) m.clear(); m.set(key, n = depthNum(g, B, mx, myy, blk)); } if (!n) continue;
    const x = X(n[0]), y = H / 2 + (cam.y - n[1]) * cam.s; cx.font = (n[3] ? 'italic 500 15px ' : '600 15px ') + FONT_DATA; cx.globalAlpha = n[3] ? .82 : 1; cx.strokeText(n[2], x, y); cx.fillText(n[2], x, y); }
  cx.restore();
}
async function chartGet(b) {
  chartDue.delete(b); if (view !== 'map' || !cam || !chartOn() || !mapCache && window.caches) return;
  { const o = chartCtl[b] && chartCtl[b].c, vw = W / 2 / cam.s, vh = H / 2 / cam.s; if (o && o.x0 <= cam.x - vw && o.x1 >= cam.x + vw && o.y0 <= cam.y - vh && o.y1 >= cam.y + vh && sharp(o)) return; } /* a picture that will do for this view is already on its way: let it finish. Starting over on every redraw is what left the chart stuck when NOAA was slow. */
  for (const k of Object.keys(chartCtl)) if (k !== b && chartCtl[k] && k !== baseKind() && !(k === 'contour' && photoD())) { chartCtl[k].abort(); chartCtl[k] = null; } /* a picture for a base map you have since switched away from is dropped, not waited for */
  if (Object.keys(chartCtl).some(k => k !== b && chartCtl[k])) { clearTimeout(chartTimer[b]); chartDue.add(b); chartTimer[b] = setTimeout(chartGet, 400, b); return; } /* one request to NOAA at a time: two at once are far more likely to both hang */
  if (chartCtl[b]) chartCtl[b].abort();
  /* the picture's zoom and middle are rounded to fixed steps, so looking at the same water again asks NOAA for exactly the same picture, which it and the phone can hand back at once instead of drawing afresh */
  const pad = 2, sq = Math.pow(2, Math.round(Math.log2(cam.s) * 2) / 2), w = W / sq * pad / 2, h = H / sq * pad / 2, mx = Math.round(cam.x / (w / 4)) * (w / 4), my0 = Math.round(cam.y / (h / 4)) * (h / 4), pw = Math.min(1800, Math.round(W * pad * DP)), c = {x0: mx - w, x1: mx + w, y0: my0 - h, y1: my0 + h, s: sq, r: pw / (2 * w), top: pw >= 1800 ? sq * 1.1893 : 0, b}, m = v => v * 20037508.342789244 / 180, gw = 256, gh = Math.min(512, Math.round(gw * H / W));
  const size = `&WIDTH=${pw}&HEIGHT=${Math.round(pw * H / W)}&BBOX=${m(c.x0)},${m(c.y0)},${m(c.x1)},${m(c.y1)}`, u = b === 'contour' ? DEM + `exportImage?bbox=${m(c.x0)},${m(c.y0)},${m(c.x1)},${m(c.y1)}&bboxSR=3857&imageSR=3857&size=${gw},${gh}&format=bip&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image` : GIBS + '&LAYERS=VIIRS_NOAA20_CorrectedReflectance_TrueColor' + (sq > 300 ? ',HLS_L30_Nadir_BRDF_Adjusted_Reflectance,HLS_S30_Nadir_BRDF_Adjusted_Reflectance' : '') + '&TIME=' + b.slice(6) + size, ctl = chartCtl[b] = new AbortController(); ctl.c = c;
  const slow = setTimeout(() => { if (chartCtl[b] === ctl) waitNote(b.startsWith('photo|') ? 'Waiting for the satellite photo' : 'Waiting for NOAA depths'); }, b.startsWith('photo|') ? 300 : 2500), /* the photo takes two to three seconds from NASA every time, so its line shows after 0.3 s like the other waits; depths usually come inside a second and keep the longer fuse */ done = m => { clearTimeout(slow); if (!Object.values(chartCtl).some(x => x && x !== ctl)) waitNote(m || '', !!m); }; ctl.signal.addEventListener('abort', () => clearTimeout(slow));
  const photo = b.startsWith('photo|'), kept = photo ? null : await liveGet(u); if (chartCtl[b] !== ctl) return; /* already on this device? */
  if (!kept && !navigator.onLine) { chartCtl[b] = null; done(photo ? 'The photo needs service' : ''); return; } /* said plainly: a photo that never comes looked like a fault */
  /* NOAA usually answers in a second or two, but the very same request sometimes sits for over 40 seconds (timed: 1.4 s, then 43 s). Asking again while the first is still out nearly always comes straight back. So the first ask is left running, more go out after 3, 8 and 16 seconds, and whichever comes back first is used. */
  const one = new AbortController(), stop = () => one.abort(), t = setTimeout(stop, 50000); ctl.signal.addEventListener('abort', stop);
  const ask = (wait, tag) => new Promise((ok, no) => { const h = setTimeout(() => (b === 'contour' ? demAsk(u + tag, one.signal) : fetch(u + tag, {signal: one.signal})).then(r => r.ok && /image|octet/.test(r.headers.get('content-type') || '') ? r.blob() : Promise.reject(0)).then(ok, no), wait); one.signal.addEventListener('abort', () => { clearTimeout(h); no(0); }); });
  try { const blob = kept || await Promise.any([ask(0, ''), ask(3000, '&again=1'), ask(8000, '&again=2'), ask(16000, '&again=3')]); clearTimeout(t); let im, holes = false; if (b === 'contour') { const buf = await blob.arrayBuffer(); let a, keep = blob; try { a = await demArr(buf, gw * gh); } catch (e) { if (kept) liveDrop(u); if (kept || !isLerc(buf)) throw 0; lercNo(); const r2 = await fetch(u, {signal: one.signal}); if (!demOk(r2)) throw 0; keep = await r2.blob(); a = await demArr(await keep.arrayBuffer(), gw * gh); } /* a compact answer that does not read: the plain form is asked for in its place */
      if (demClean(a)) { if (!kept) livePut(u, keep); } else if (kept) { liveDrop(u); throw 0; } /* a bad answer kept by an older version of the app: thrown out and asked for afresh */ else { let a2 = null; try { a2 = await demGet(dem2(u), gw * gh, one.signal); } catch (_) {} if (a2 && demClean(a2)) { a = a2; livePut(u, new Blob([a2])); } else holes = true; } /* holes show the plain map through them, never land, and the picture is replaced shortly */
      c.g = {x0: c.x0, y1: c.y1, dx: (c.x1 - c.x0) / gw, dy: (c.y1 - c.y0) / gh, w: gw, h: gh, a}; c.g.holes = holes; depthFill(c.g); c.B = depthB(cam.s); im = await picWait(c.g, pw, Math.round(pw * H / W), 0, c.B); /* built between frames, so a picture arriving while the map is being moved does not stall it */ dGrid = c.g; readout(); if (holes) setTimeout(() => { if (charts.includes(c)) { c.r = c.top = 0; paint(); } }, 15000); /* an answer with holes stays on screen, its holes filled from whatever other depths are in hand, and is marked as not sharp so a sound one is fetched to take its place */ } else im = await createImageBitmap(blob); stop(); if (chartCtl[b] !== ctl) return; c.im = im; charts.push(c); if (charts.length > 5) { const o = charts.shift(); if (o.im.close) o.im.close(); else o.im.width = 0; } chartCtl[b] = null; done(); paint(); return; } catch (_) {}
  clearTimeout(t); if (chartCtl[b] === ctl) { chartCtl[b] = null; done(b.startsWith('photo|') ? 'The satellite photo is not coming. Trying again' : 'NOAA is not sending the chart. Trying again'); setTimeout(paint, 4000); } /* nothing came: look again shortly instead of leaving the chart missing until the map is next touched */
}
let viewTried = false, viewT = 0, defView = false;
let refit = false, seen = '', placing = null;
let unapWas = '', unapList = []; const unapproved = () => { const key = rev + '|' + items.size; if (key !== unapWas) { unapWas = key; unapList = waiting().filter(e => e.type === 'fish'); } return unapList; }, nowhere = () => entries().filter(e => e.type === 'fish' && e.status === 'approved' && e.lat == null);
let keyWas = '', keyFor = '', heatCv = null; const setKey = h => { if (h !== keyWas) { $('key').innerHTML = keyWas = h; keySync(); } }; /* the page is only touched when the words change, not on every frame */
function render() {
  if (view !== 'map') return;
  const r = {width: cv.clientWidth, height: cv.clientHeight}, dp = DP = Math.min(2, devicePixelRatio || 1); if (!r.width) return; /* the canvas's own size: unlike its on-screen box, this ignores the slide and stretch used while moving */
  if (cv.style.transform) cv.style.transform = '';
  const first = !W; W = r.width; H = r.height; if (cv.width !== Math.round(W * dp) || cv.height !== Math.round(H * dp)) { cv.width = Math.round(W * dp); cv.height = Math.round(H * dp); }
  if (!cam && !viewTried) { viewTried = true; if (!onlyTrip && !placing && !PREVIEW) try { const v = JSON.parse(lsGet('mapview')); if (v && [v.x, v.y, v.s].every(Number.isFinite) && v.s >= 30 && v.s <= 60000 && Math.abs(v.y) < 85) { cam = {x: v.x, y: v.y, s: v.s}; refit = false; } } catch (_) {} } /* the map opens where it was left, so the pictures kept on the phone for that water show at once */
  if (first || !cam || refit) { if (!(first && cam && !refit)) fit(); refit = false; } pal = pal || colors(1); cx.setTransform(dp, 0, 0, dp, 0, 0); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'low'; const ch = chartOn();
  camLimit();
  cx.fillStyle = pal.shallow; cx.fillRect(0, 0, W, H);
  geoDraw(geo.d200, pal.shelf, pal.line); geoDraw(geo.d1000, pal.deep, pal.line);
  if (ch && baseMap() === 'contour') { cx.fillStyle = pal.shallow; for (const r of depthCov()) cx.fillRect(X(r[0]) - .5, H / 2 + (cam.y - r[3]) * cam.s - .5, (r[1] - r[0]) * cam.s + 1, (r[3] - r[2]) * cam.s + 1); } /* the built-in map's own two rough depth bands are only for water with no surveyed depths in hand: under the real depths they showed through as a second, different set of edges */
  const st = cfg(), under = !ch || baseMap() === 'contour'; /* on the built-in map and under depth contours the layer goes under the land at full strength; over the satellite photo it goes on top, see-through */
  const sea = layer !== 'wind'; /* waves, current and water temp belong to the water, so their arrows go under the land too. Wind blows over land, so its arrows go on top. */
  if (layer && under) drawLayer(0, sea ? 0 : 1);
  const x0 = cam.x - W / 2 / cam.s, x1 = cam.x + W / 2 / cam.s, y0 = iy(cam.y - H / 2 / cam.s), y1 = iy(cam.y + H / 2 / cam.s);
  const step = [5, 2, 1, .5, .25, 1 / 6, 1 / 12, 1 / 60, 1 / 120].find(s => s * cam.s < 170) || 1 / 120; cx.globalAlpha = st.nogrid ? 0 : .55; cx.beginPath();
  for (let v = Math.ceil(x0 / step) * step; v < x1; v += step) { cx.moveTo(X(v), 0); cx.lineTo(X(v), H); } for (let v = Math.ceil(y0 / step) * step; v < y1; v += step) { cx.moveTo(0, Y(v)); cx.lineTo(W, Y(v)); } cx.stroke(); cx.globalAlpha = 1;
  landPlan(); const cb = ch && (baseMap() === 'contour' || !navigator.onLine && baseMap() !== 'photo'); if (!cb || !vecLand) drawLand(); /* with depth contours the charted land goes on after them, so the contours' own rougher idea of the shore never shows */
  if (ch) { drawChart(); depthNums(); if (cb && vecLand) drawLand(); if (layer && !under) { drawLayer(1, sea ? 0 : 1); if (sea || !st.noshade) drawLand(); } if (photoD()) { drawChart('contour'); paper = false; depthNums(1); } } /* depths over the photo go on last, above a colour layer and the land, so they are never washed out */ /* over the satellite photo the color is see-through, then the built-in land goes on top of it, so the colour stays off the land (NOAA's chart land did this until offshore-29) */
  if (layer && !sea) drawLayer(!under, 2);
  if (layer) { const k = [layer, BRK && brk, lay && (lay.g ? lay.g.t + '|' + lay.src + '|' + lay.lo + '|' + lay.hi + '|' + (lay.iso || 0) : lay.wait ? 'w' : 'f'), st.noshade, st.noarrows, navigator.onLine, onlyTrip, limitWait].join(); if (k !== keyFor) { keyFor = k; setKey(layKey()); } } else if (keyFor = '', st.nofish) setKey(''); else heat(); /* No fish: no shading and no fish key */ /* a layer replaces the fish shading, and the fish show as dots */
  if (onlyTrip) { const t = items.get(onlyTrip); if (t && t.track) { cx.beginPath(); t.track.forEach((p, i) => i ? cx.lineTo(X(p[2]), Y(p[1])) : cx.moveTo(X(p[2]), Y(p[1]))); cx.strokeStyle = pal.ink; cx.lineWidth = 1.5; cx.setLineDash([5, 4]); cx.stroke(); cx.setLineDash([]); } }
  if (lanesOn()) drawLanes(); drawAreas(); if (rocksOn()) drawRocks(); if (reefsOn()) drawReefs(); if (wrecksOn()) drawWrecks();
  if (!st.nofish) for (const e of unapproved()) { if (e.lat == null) continue; cx.beginPath(); cx.arc(X(e.lon), Y(e.lat), 8, 0, 7); cx.setLineDash([3, 3]); cx.strokeStyle = pal.ink; cx.lineWidth = 2; cx.stroke(); cx.setLineDash([]); }
  if (!st.nofish && (cam.s > 260 || onlyTrip || layer)) for (const e of shown) { const x = X(e.lon), y = Y(e.lat); if (x < -9 || y < -9 || x > W + 9 || y > H + 9) continue; cx.beginPath(); cx.arc(x, y, 5, 0, 7); cx.lineWidth = 1.5; cx.fillStyle = e.count > 0 ? pal.catch : pal.ring; cx.fill(); cx.strokeStyle = e.count > 0 ? pal.ring : pal.catch; cx.stroke(); }
  cx.font = '600 15px ' + FONT_DATA; cx.lineJoin = 'round'; const boxes = [[W - 64, 0, 64, 385], [0, 0, 250, 150], [0, H - 44, 250, 44]];
  const label = (n, la, lo, right, dot) => { const x = X(lo), y = Y(la), w = cx.measureText(n).width, bx = right ? x - w - 8 : x + 8; if (x < 0 || x > W || y < 0 || y > H || boxes.some(b => bx < b[0] + b[2] && bx + w > b[0] && y - 9 < b[1] + b[3] && y + 9 > b[1])) return; if (bx < 2 || bx + w > W - 2) return; boxes.push([bx, y - 9, w, 18]); { const ph = baseMap() === 'photo'; cx.lineWidth = ph ? 3.6 : 3; cx.strokeStyle = ph ? PHEDGE : pal.bg; cx.fillStyle = ph ? PHINK : pal.ink; } /* over the satellite photo, a dark busy background in both modes, names are bone with a dark edge like the depths */ if (dot) { cx.beginPath(); cx.arc(x, y, 2.5, 0, 7); cx.fill(); } cx.strokeText(n, bx, y + 4); cx.fillText(n, bx, y + 4); };
  if (cam.s > 40) { const p = new Path2D(); for (const s of spots()) { const x = X(s.lon), y = Y(s.lat); if (x < -9 || y < -9 || x > W + 9 || y > H + 9) continue; p.moveTo(x, y - 5.5); p.lineTo(x + 5.5, y); p.lineTo(x, y + 5.5); p.lineTo(x - 5.5, y); p.closePath(); } cx.strokeStyle = EDGE; cx.lineWidth = 2.4; cx.stroke(p); cx.fillStyle = MARK; cx.fill(p); } /* your own spots: a white diamond, drawn whether or not its name fits, so every one can be seen and tapped */
  if (cam.s > 90 && !st.nonames) for (const s of spots()) label(s.name, s.lat, s.lon); if (reefsOn() && !st.nonames) reefNames(label); if (groundsOn()) drawGrounds(st.nonames ? null : label); if (lanesOn() && !st.nonames && cam.s > 250) for (const g of LANES.g) if (g[1] && (g[0] === 3 || g[0] === 5)) label(g[1], (g.box[0] + g.box[1]) / 2, (g.box[2] + g.box[3]) / 2); if (cam.s > 600 && !st.nonames) for (const g of window.PASSES || []) label(g[2], g[0], g[1]); if (cam.s > 35 && !ch && !st.nonames) NAMES.forEach(n => label(...n));
  for (const [wxm, tag] of panel === 'wxP' && view === 'map' ? [[wxPlace(), wxCmp2 ? '1' : ''], [wxPlace2(), '2']] : []) if (wxm && wxm.k !== 'map' && wxm.k !== 'me') { const x = X(wxm.lon), y = Y(wxm.lat); for (const [c, w] of [[EDGE, 6], [MARK, 3]]) { cx.strokeStyle = c; cx.lineWidth = w; cx.lineCap = 'round'; cx.beginPath(); cx.arc(x, y, 13, 0, 7); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { cx.moveTo(x + a * 13, y + b * 13); cx.lineTo(x + a * 21, y + b * 21); } cx.stroke(); } cx.fillStyle = MARK; cx.beginPath(); cx.arc(x, y, 3, 0, 7); cx.fill(); cx.lineCap = 'butt'; if (tag) { cx.font = '700 15px ' + FONT_DATA; cx.lineWidth = 4; cx.strokeStyle = EDGE; cx.fillStyle = MARK; cx.strokeText(tag, x + 17, y - 15); cx.fillText(tag, x + 17, y - 15); cx.font = '600 15px ' + FONT_DATA; } } /* the point the open forecast is for; while two places are compared, both, numbered */
  if (picked) { const x = X(picked.lon), y = Y(picked.lat), thing = picked.wreck || picked.reef || picked.mine || picked.ground || picked.rock; cx.beginPath(); if (thing) { cx.arc(x, y, 14, 0, 7); } else for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { cx.moveTo(x + a * 6, y + b * 6); cx.lineTo(x + a * 15, y + b * 15); } cx.lineCap = 'round'; cx.strokeStyle = EDGE; cx.lineWidth = thing ? 6 : 4.5; cx.stroke(); cx.strokeStyle = MARK; cx.lineWidth = thing ? 3 : 1.8; cx.stroke(); cx.lineCap = 'butt';
    if (thing) { const hull = picked.wreck || picked.ship; if (hull) wreckMark(cx, x, y, 1.35); else { cx.beginPath(); if (picked.mine) { cx.moveTo(x, y - 6.5); cx.lineTo(x + 6.5, y); cx.lineTo(x, y + 6.5); cx.lineTo(x - 6.5, y); cx.closePath(); } else if (picked.rock) (picked.kd === 0 ? rockMark : picked.kd === 2 ? foulMark : picked.kd === 3 ? pieceMark : obMark)(cx, x, y, 1.3); else if (picked.reef && picked.kd != null) (picked.kd === 0 ? rockMark : pieceMark)(cx, x, y, 1.2); else cx.arc(x, y, 4, 0, 7); } if (hull) { cx.lineCap = 'round'; cx.strokeStyle = EDGE; cx.lineWidth = 5.5; cx.stroke(); cx.strokeStyle = MARK; cx.lineWidth = 2.4; cx.stroke(); cx.lineCap = 'butt'; } else { cx.fillStyle = MARK; cx.fill(); cx.strokeStyle = EDGE; cx.lineWidth = 2; cx.stroke(); } } /* a tapped wreck, rock pile, reef piece or spot of yours: a white ring round it and the mark itself drawn heavier */
    else { cx.beginPath(); cx.arc(x, y, 2.6, 0, 7); cx.fillStyle = MARK; cx.fill(); cx.strokeStyle = EDGE; cx.lineWidth = 1.2; cx.stroke(); } } /* the picked point: a dot at the exact place, with cross hairs that leave it uncovered */
  if (measure && measure.length < 2) { const t = measure.length ? 'Tap where to measure to' : 'Tap a start point. Taps land on spots, wrecks and grounds'; cx.font = '700 15px ' + FONT; cx.textAlign = 'center'; cx.lineWidth = 4; cx.strokeStyle = EDGE; cx.fillStyle = MARK; cx.strokeText(t, W / 2, H - 58); cx.fillText(t, W / 2, H - 58); cx.textAlign = 'start'; cx.font = '600 15px ' + FONT_DATA; } /* what to do next is written on the map itself: a message box over the map would catch the very tap it asks for */
  if (measure && measure.length) { /* the measured line: each leg with its length in nautical miles and its true bearing, and the total once there is more than one leg */
    cx.beginPath(); measure.forEach((p, i) => i ? cx.lineTo(X(p.lon), Y(p.lat)) : cx.moveTo(X(p.lon), Y(p.lat))); cx.lineJoin = 'round'; cx.strokeStyle = EDGE; cx.lineWidth = 5; cx.stroke(); cx.strokeStyle = MARK; cx.lineWidth = 2.2; cx.stroke();
    for (const p of measure) { cx.beginPath(); cx.arc(X(p.lon), Y(p.lat), 4.5, 0, 7); cx.fillStyle = MARK; cx.fill(); cx.strokeStyle = EDGE; cx.lineWidth = 2; cx.stroke(); }
    const say = (t, x, y) => { cx.font = '700 15px ' + FONT_DATA; cx.textAlign = 'center'; cx.lineWidth = 4; cx.strokeStyle = EDGE; cx.fillStyle = MARK; cx.strokeText(t, x, y); cx.fillText(t, x, y); cx.textAlign = 'start'; cx.font = '600 15px ' + FONT_DATA; }; let sum = 0;
    for (let i = 1; i < measure.length; i++) { const a = measure[i - 1], b = measure[i], d = L.nm(a.lat, a.lon, b.lat, b.lon); sum += d; say(nmSay(d) + ', ' + String(Math.round((Math.atan2((b.lon - a.lon) * Math.cos((a.lat + b.lat) / 2 * Math.PI / 180), b.lat - a.lat) * 180 / Math.PI + 360) % 360)).padStart(3, '0') + '°', (X(a.lon) + X(b.lon)) / 2, (Y(a.lat) + Y(b.lat)) / 2 - 9); }
    if (measure.length > 2) { const e = measure[measure.length - 1]; say('Total ' + nmSay(sum), X(e.lon), Y(e.lat) + 24); } }
  if (fix && Date.now() - fix.t < 12e4) { const x = X(fix.lon), y = Y(fix.lat), r = fix.acc / (111320 * Math.cos(fix.lat * Math.PI / 180)) * cam.s; if (x > -20 && y > -20 && x < W + 20 && y < H + 20) { if (r > 9 && r < W) { cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.globalAlpha = .16; cx.fillStyle = ME; cx.fill(); cx.globalAlpha = 1; } const w = wayNow(), c = w ? null : compNow();
      if (!w && !c) { cx.beginPath(); cx.arc(x, y, 6.5, 0, 7); cx.fillStyle = ME; cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 2.5; cx.stroke(); } /* direction not known: a plain dot, never a boat pointing a made-up way */
      else { /* a boat seen from above, bow to the course. A solid line ahead is the GPS course; a dashed one is the phone's compass. */
        cx.save(); cx.translate(x, y); cx.rotate((w || c).deg * Math.PI / 180); cx.lineCap = 'round'; cx.lineJoin = 'round';
        if (c) cx.setLineDash([5, 5]); cx.beginPath(); cx.moveTo(0, -18); cx.lineTo(0, -42); cx.strokeStyle = EDGE; cx.lineWidth = 6.5; cx.stroke(); cx.strokeStyle = MARK; cx.lineWidth = 3; cx.stroke(); cx.setLineDash([]);
        cx.beginPath(); cx.moveTo(0, -15); cx.bezierCurveTo(7, -7, 7.5, 3, 6, 12); cx.lineTo(-6, 12); cx.bezierCurveTo(-7.5, 3, -7, -7, 0, -15); cx.closePath(); cx.fillStyle = MARK; cx.fill(); cx.strokeStyle = EDGE; cx.lineWidth = 2; cx.stroke();
        cx.beginPath(); cx.arc(0, 1, 3, 0, 7); cx.fillStyle = ME; cx.fill(); cx.restore(); } } } /* where the phone is, with a pale ring as wide as the GPS is unsure */
  drawn = {x: cam.x, y: cam.y, s: cam.s, w: W, h: H}; probe();
  clearTimeout(viewT); if (!onlyTrip && !placing && !PREVIEW) viewT = setTimeout(() => { regChipUi(); try { localStorage.setItem('mapview', JSON.stringify({x: +cam.x.toFixed(5), y: +cam.y.toFixed(5), s: +cam.s.toFixed(2)})); } catch (_) {} }, 900);
  if (layer && !onlyTrip) fcWatch();
}
function heat() {
  setKey(shown.length ? 'Fewer<i></i>More fish' : noFish || 'No fish match these filters'); /* an empty log has no filter to blame */ if (!shown.length) return;
  const q = 4, w = Math.ceil(W / q), h = Math.ceil(H / q), d = new Float32Array(w * h), R = 5; let mx = 0; /* each catch colors about 20 points of screen around it */
  for (const e of shown) { const x = X(e.lon) / q, y = Y(e.lat) / q; if (x < -R || y < -R || x > w + R || y > h + R) continue; const k = L.weight(e, f); for (let j = Math.max(0, Math.floor(y - R)); j <= Math.min(h - 1, y + R); j++) for (let i = Math.max(0, Math.floor(x - R)); i <= Math.min(w - 1, x + R); i++) { const z = 1 - ((i - x) * (i - x) + (j - y) * (j - y)) / (R * R); if (z > 0) mx = Math.max(mx, d[j * w + i] += k * z * z); } }
  const im = new ImageData(w, h); for (let i = 0; i < d.length; i++) if (d[i] > 0) { const v = Math.sqrt(d[i] / mx), c = Math.min(255, v * 255 | 0) * 4; im.data[i * 4] = pal.ramp[c]; im.data[i * 4 + 1] = pal.ramp[c + 1]; im.data[i * 4 + 2] = pal.ramp[c + 2]; im.data[i * 4 + 3] = Math.min(150, v * 520); } /* see-through even at its strongest, so the chart underneath stays readable */
  const o = heatCv || (heatCv = document.createElement('canvas')); if (o.width !== w || o.height !== h) { o.width = w; o.height = h; } o.getContext('2d').putImageData(im, 0, 0); cx.drawImage(o, 0, 0, w * q, h * q); /* one small picture reused and stretched plainly: careful blending on every frame made zooming crawl on a phone */
}
let sel = {st: [], fish: []};
const mid = a => { a = a.filter(v => v != null).sort((x, y) => x - y); if (a.length < 4) return null; const q = z => a[Math.round((a.length - 1) * z)]; return [q(.25), q(.75)]; };
/* ---------- typical conditions: what weather records say is usual for this water at this time of year ---------- */
/* Not from the log. NOAA's monthly satellite water temp over ten years, and for wind and waves the measured record of a buoy within 50 miles (none near: none shown), at the middle of the catches on the map (or the middle of the map), to the nearest quarter degree. Fetched once for each place and kept on the phone. */
const climMem = new Map(); let climBusy = '', ownRows = [];
function climPoint() { const ps = shown.filter(e => e.lat != null), mid2 = a => a.sort((x, y) => x - y)[a.length >> 1], q = v => Math.round(v * 4) / 4; return ps.length ? {la: q(mid2(ps.map(e => e.lat))), lo: q(mid2(ps.map(e => e.lon)))} : cam ? {la: q(iy(cam.y)), lo: q(cam.x)} : null; }
function climGet(p) {
  const key = 'clim|' + p.la + '|' + p.lo, m = climMem.get(key); if (m && !(m.fail && Date.now() - m.fail > 6e4)) return m;
  try { const o = JSON.parse(localStorage.getItem(key)); if (o && o.v === 1) { climMem.set(key, o); return o; } } catch (_) {}
  if (!climBusy && navigator.onLine && !PREVIEW && !$('statP').hidden) { climBusy = key; (async () => { /* asked for only while Stats is open, where it is shown: at start-up this slow ten-year question (5 to 22 s on a weak signal) shared the line with the first map */
    const y1 = new Date().getFullYear() - 1, y0 = y1 - 9, q = `latitude=${p.la}&longitude=${p.lo}&start_date=${y0}-01-01&end_date=${y1}-12-31&timezone=GMT&daily=`, long = u => { const c = new AbortController(), t = setTimeout(() => c.abort(), 60000); return fetch(u, {signal: c.signal}).then(r => r.ok ? r.json() : null, () => null).finally(() => clearTimeout(t)); };
    const air = null, sea = null, sst = await long('erddap/griddap/jplMURSST41mday.json?' + encodeURIComponent(`sst[(${y0}-01-16):1:(${y1}-12-16)][(${p.la})][(${p.lo})]`)); /* years of model wind and waves used to come from the weather service's archive, which its paid plan does not include and its free one does not allow in a paid app. NOAA's own wind and wave records answer a ten-year question too slowly (over two minutes), so usual wind and waves now come only from a buoy's measured record (see drawCond). */
    const c = sst ? Object.assign({v: 1, at: Date.now(), got: [1, 1, 1]}, L.clim(air, sea, sst)) : {fail: Date.now()};
    climMem.set(key, c); if (sst) try { localStorage.setItem(key, JSON.stringify(c)); } catch (_) {} /* kept for good only when all three answered; otherwise it asks again next time */
    climBusy = ''; if (view === 'map') drawCond();
  })(); }
  return null;
}
function drawCond() {
  const p = climPoint(), ms = f.months.length ? f.months.slice().sort((a, b) => a - b) : [new Date().getMonth()], c = p && climGet(p), own = ownRows.length ? '<h3>From your log</h3><dl>' + ownRows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('') + '</dl>' : '';
  if (!p) { $('cond').innerHTML = own; return; }
  const where = L.ddm(p.la, 1).replace(/\.000'/, "'") + ', ' + L.ddm(p.lo, 0).replace(/\.000'/, "'"), head = `<h2>Typical conditions</h2>`;
  const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], by = (window.BUOYS || []).filter(b => b[5]).map(b => [L.nm(p.la, p.lo, b[1], b[2]), b]).filter(x => x[0] <= 50).sort((a, b) => a[0] - b[0])[0]; /* a buoy with years of its own readings within 50 miles (the line under each figure says how far): usual wind and waves come from nowhere else now */
  if ((!c || c.fail) && !by) { $('cond').innerHTML = head + `<p>${c ? 'The weather records could not be reached. It will try again.' : PREVIEW ? 'This works in the installed app, not in this preview.' : navigator.onLine ? tide('st') + 'Getting the weather records. This takes up to half a minute the first time for each area.' : 'Needs a connection the first time for each area.'}</p>` + own; return; }
  const cm = c && !c.fail ? c : {months: Array.from({length: 12}, () => ({})), span: {}}, bm = by ? by[1][5] : null, BK = {wind: 0, peak: 1, wave: 4, temp: 5, tLo: 6, tHi: 7}, fromB = k => Boolean(bm && ms.every(i => bm[i][BK[k]] != null)), mon = i => { const o = Object.assign({}, cm.months[i]); if (bm) { for (const k in BK) if (fromB(k === 'peak' ? 'wind' : k === 'tLo' || k === 'tHi' ? 'temp' : k) && bm[i][BK[k]] != null) o[k] = bm[i][BK[k]]; if (fromB('wind') && bm[i][2] >= 0) { o.dir = DIRS[bm[i][2]]; o.dirPct = bm[i][3]; } } return o; }, bsrc = by ? 'measured at buoy ' + by[1][0] + ', ' + Math.round(by[0]) + ' miles away, ' + by[1][4][0] + ' to ' + by[1][4][1] : '';
  const pick = k => ms.map(i => mon(i)[k]).filter(v => v != null), avg = k => { const v = pick(k); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : null; }, lo = pick('tLo'), hi = pick('tHi'), top = ms.length === 1 ? mon(ms[0]) : null, yrs = k => cm.span[k] ? cm.span[k][0] + ' to ' + cm.span[k][1] : '';
  const rows = [['Water temp', avg('temp') != null ? avg('temp') + '°F average, ' + Math.min(...lo) + ' to ' + Math.max(...hi) + ' between years' : null, fromB('temp') ? bsrc : 'NOAA satellite monthly averages, ' + yrs('sst')], ['Wind', avg('wind') != null ? avg('wind') + ' kt average, ' + avg('peak') + ' kt at the day\'s strongest' : null, fromB('wind') ? bsrc : 'weather records, ' + yrs('air')], ['Wind direction', top && top.dir ? 'From the ' + top.dir + ' most often, ' + top.dirPct + '% of days' : null, ''], ['Waves', avg('wave') != null ? avg('wave') + ' ft at the day\'s highest, on average' : null, fromB('wave') ? bsrc : 'wave model, ' + yrs('sea')]];
  $('cond').innerHTML = head + '<dl>' + rows.map(r => `<dt>${r[0]}</dt><dd>${r[1] ? esc(r[1]) + (r[2] ? `<br><small>${esc(r[2])}</small>` : '') : r[0] === 'Wind direction' ? 'Pick one month to see this' : 'No records for this spot'}</dd>`).join('') + '</dl>' + (c && c.got && c.got.includes(0) && !(fromB('wind') && fromB('wave') && fromB('temp')) ? '<p>Part of the records did not load. It will try again next time.</p>' : '') + own;
}
/* Places to choose by name for where a catch happened: your own spots first, then public ones. Wrecks NOAA charts name, the ships on New Jersey's artificial reefs, named fishing grounds, and the other places New Jersey's survey of fishing grounds names. Each is listed as its name and what it is, so two places with one name can be told apart. */
let placeMap = new Map(), placeKey = '';
function placeNames() {
  const sp = spots(), key = rev + '|' + sp.length + '|' + marksN; if (key === placeKey) return placeMap; placeKey = key; const m = placeMap = new Map(), add = (la, lo, n, kind) => { let v = n + ' · ' + kind; for (let i = 2; m.has(v); i++) v = n + ' · ' + kind + ' (' + i + ')'; m.set(v, [la, lo, n]); };
  for (const s of sp.slice().sort((a, b) => a.name.localeCompare(b.name))) add(s.lat, s.lon, s.name, 'my spot');
  for (const w of WRECKS) if (w[3]) add(w[0], w[1], w[3], 'wreck, NOAA chart');
  for (const g of window.NAMED || []) add(g[0], g[1], g[2], g[3] ? 'wreck, NOAA chart' : g[0] < 36.55 ? 'USGS place names' : 'NJ fishing grounds survey'); /* south of the Virginia line the extra names are shoals and inlets from USGS place names, not New Jersey's survey */
  for (const n of ROCKS.n) add(n[0], n[1], n[2], n[3] === 0 ? 'rock, NOAA chart' : 'NOAA chart');
  for (const g of GROUNDS) add(g[0], g[1], g[2], g[3] < 0 ? 'NOAA chart' : 'fishing ground');
  for (const s of REEFS.sites) for (let i = 0; i < s.p.length; i += 7) if (REEFK[s.p[i + 2]] === 2 && REEFS.str[s.p[i + 4]]) add(+(s.la0 + s.p[i] / 1e5).toFixed(5), +(s.lo0 + s.p[i + 1] / 1e5).toFixed(5), REEFS.str[s.p[i + 4]], s.src ? 'reef ship, state reef records' : s.n + ' Reef'); /* ships by kind, not by a place in the type list: each region numbers its own types */
  for (const s of REEFS.sites) if (s.src && s.l) add(+((s.box[0] + s.box[1]) / 2).toFixed(5), +((s.box[2] + s.box[3]) / 2).toFixed(5), s.l, 'artificial reef, state reef records');
  for (const g of window.PASSES || []) add(g[0], g[1], g[2], 'inlet or pass'); /* some come from NOAA charts and some from USGS place names, so no source is named here */
  return m; }
const placeDl = () => `<datalist id="placeDl">${[...placeNames().keys()].map(v => `<option value="${esc(v)}"></option>`).join('')}</datalist>`;
function placeFind(v) { /* the listed place typed or chosen; or, typed part way, the only place whose name starts that way */
  v = String(v || '').trim(); if (!v) return null; const m = placeNames(); if (m.has(v)) return m.get(v); const q = v.toLowerCase(), hit = [...m].filter(([k, g]) => g[2].toLowerCase() === q), part = hit.length ? hit : [...m].filter(([k]) => k.toLowerCase().startsWith(q)); return part.length === 1 ? part[0][1] : part.length > 1 ? 2 : null; }
const placeNo = g => g === 2 ? 'More than one place has that name. Choose one from the list' : 'No place by that name. Choose one from the list as you type';
function placeList() { return `<label>Or choose a place by name<input id="placeSpot" list="placeDl" autocomplete="off" placeholder="Start typing a spot, wreck, reef or ground"></label>${placeDl()}`; }
function drawMap() {
  const es = entries().filter(e => e.type === 'fish' && e.status === 'approved'), sp = {}; es.forEach(e => { if (e.species) sp[e.species] = (sp[e.species] || 0) + (e.count || 0) + (e.lost || 0); });
  const names = Object.keys(sp).sort((a, b) => sp[b] - sp[a]), yrs = [...new Set(es.map(e => new Date(e.t).getFullYear()))].sort();
  $('f-species').innerHTML = opt([['', 'All species'], ...names.map(n => [n, n])], f.species); spNames = names.map(n => [n, sp[n]]); $('spBtn').innerHTML = (f.spp.length === 1 ? fishPic(f.spp[0]) : '') + '<span>' + esc(spSay() || 'All species') + '</span>'; spDraw(); $('f-year').innerHTML = opt([['', 'All years'], ...yrs.map(y => [String(y), String(y)])], f.year);
  $('f-mode').innerHTML = opt([['', 'All kinds'], ...Object.entries(L.MODES)], f.mode); $('f-dir').innerHTML = opt([['', 'Any direction'], ...['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].map(d => [d, d])], f.dir); $('f-tide').innerHTML = opt([['', 'Any tide'], ...Object.entries(L.TIDES)], f.tide); $('f-result').value = f.result;
  $('monthRow').innerHTML = MON.map((m, i) => `<button type="button" data-mo="${i}" aria-label="${MONF[i]}" aria-pressed="${f.months.includes(i)}">${m}</button>`).join('');
  $('fcBar').hidden = !slideOn(); $('chart').classList.toggle('fc', slideOn()); dayUi(); drawMenu();
  sel = select(); shown = sel.fish; noFish = es.length ? '' : entries().some(e => e.type === 'fish') ? 'No approved fish yet' : 'No fish logged yet';
  const n = shown.reduce((a, e) => a + L.weight(e, f), 0), landed = shown.reduce((a, e) => a + (e.count || 0), 0), tr = new Set(shown.map(e => e.tripId)).size, hrs = sel.st.reduce((a, s) => a + s.hours, 0), one = onlyTrip && items.get(onlyTrip);
  $('mapTitle').textContent = n ? `${n} ${f.spp.length === 1 ? f.spp[0].toLowerCase() : 'fish'}${f.spp.length > 1 ? ' of ' + f.spp.length + ' species' : ''}${f.result ? ' ' + f.result : ''} ${one ? 'on ' + tname(one) : 'on ' + plural(tr, 'trip')}` : es.length ? 'No fish match' : 'No approved fish yet';
  const k = ['mode', 'year', 'dir', 'tide', 'q', 't0', 't1', 'd0', 'd1', 'wave', 'wind'].filter(x => f[x] !== '' && f[x] != null).length; $('fCount').textContent = k ? ` (${k} on)` : ''; $('clearF').hidden = !(k || f.months.length || f.spp.length || f.result || onlyTrip);
  const R = (a, u) => a ? a[0] === a[1] ? a[0] + u : a[0] + ' to ' + a[1] + u : null;
  ownRows = [['Depth fished', R(mid(shown.map(e => e.waterDepth ?? e.stopDepth)), ' ft')], ['Time fished', hrs && !f.spp.length && !f.q && !f.result ? hrs.toFixed(0) + ' hours, ' + (n / hrs).toFixed(1) + ' fish an hour' : hrs ? hrs.toFixed(0) + ' hours in these conditions' : null]].filter(r => r[1]);
  drawCond();
  const un = unapproved().length, no = nowhere(), key = entries().filter(e => e.type === 'fish' && !e.sample && e.lat != null).map(e => e.id).sort().join(); if (key !== seen) { if (key && (seen || viewTried || !lsGet('mapview') || onlyTrip)) refit = true; seen = key; }
  $('mapNote').innerHTML = placing ? `<div class="card"><b>Tap where this happened</b><p>${esc(headline(placing))}, ${clock(placing.t)}. Zoom in first if you need to. A tap close to a spot or wreck lands on it.</p>${placeList()}<button type="button" data-a="unplace">Cancel</button></div>` : (un ? `<div class="note"><span>${plural(un, 'fish entry', 'fish entries')} not approved yet, shown as dashed circles</span><button type="button" data-a="toreview">Review</button></div>` : '') + (no.length ? `<div class="note"><span>${plural(no.length, 'fish entry', 'fish entries')} with no location, so not on the map</span><button type="button" data-a="place1">Place</button></div>` : '');
  drawSpots(); drawHits(); mapUi(); paint();
}
/* ---------- Compare: what several weather centres each forecast for one point, beside what the nearest buoys are measuring ---------- */
/* No one model is right every day. NOAA's tend to run high on wind and seas, others low, so the rows are shown side by side with their range, never blended into one figure. Wind: one request to the weather service for seven models. Waves: one small request per wave model, so a model the service does not offer here is simply left out. Plus the National Weather Service's own forecast for the point, which a forecaster has adjusted, straight from weather.gov. */
const WMODELS = [['gfs_seamless', 'NOAA GFS, HRRR'], ['ncep_nbm_conus', 'NOAA blend'], ['ecmwf_ifs025', 'European'], ['icon_seamless', 'German'], ['gem_seamless', 'Canadian'], ['ukmo_seamless', 'UK Met Office'], ['meteofrance_seamless', 'French']];
const SMODELS = [[['ncep_gfswave016', 'ncep_gfswave025'], 'NOAA wave model'], [['ecmwf_wam025', 'ecmwf_wam'], 'European'], [['meteofrance_wave', 'meteofrance_mfwam'], 'French'], [['dwd_gwam', 'gwam'], 'German']]; /* each with a second name to try: the service has renamed these before */
const span = s => { const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?)?/.exec(s || ''); return m ? (+m[1] || 0) * 24 + (+m[2] || 0) || 1 : 1; }; /* hours in a weather.gov time span such as PT3H or P1DT6H */
async function nwsGet(la, lo, T) { /* the Weather Service's gridded forecast for the point, laid onto the hours T */
  const p = await jget(`https://api.weather.gov/points/${la.toFixed(3)},${lo.toFixed(3)}`, 15000), g = (await jget(p.properties.forecastGridData, 20000)).properties;
  const lay = (o, k) => { if (!o || !o.values || !o.values.length) return null; const m = new Map(); for (const x of o.values) { const [t, d] = x.validTime.split('/'), t0 = new Date(t).getTime(); for (let h = 0; h < span(d); h++) m.set(t0 + h * 36e5, x.value); } const v = T.map(t => { const x = m.get(t); return x == null ? null : Math.round(x * k * 10) / 10; }); return v.some(x => x != null) ? v : null; };
  return {wind: lay(g.windSpeed, 1 / 1.852), gust: lay(g.windGust, 1 / 1.852), dir: lay(g.windDirection, 1), wave: lay(g.waveHeight, 3.28084)};
}
function cmpGet(la, lo) {
  const key = 'cmp|' + la.toFixed(3) + '|' + lo.toFixed(3), q = `latitude=${la.toFixed(3)}&longitude=${lo.toFixed(3)}&timeformat=unixtime&timezone=GMT&forecast_days=5&hourly=`, r1 = v => v == null ? null : Math.round(v * 10) / 10;
  return keep(key, () => fcTake(key, navigator.onLine ? 2 * 36e5 : 5 * 864e5).then(j => j && j.T[j.T.length - 1] > Date.now() + 36e5 ? j : (async () => {
    const out = {at: Date.now(), T: [], wind: [], wave: [], miss: []};
    const air = await mget(OM(0) + q + 'wind_speed_10m,wind_gusts_10m,wind_direction_10m&wind_speed_unit=kn&models=' + WMODELS.map(m => m[0]), 0).catch(() => null);
    if (air && air.hourly) { out.T = air.hourly.time.map(t => t * 1000); for (const [id, n] of WMODELS) { const v = air.hourly['wind_speed_10m_' + id]; if (v && v.some(x => x != null)) out.wind.push({n, v: v.map(r1), g: (air.hourly['wind_gusts_10m_' + id] || []).map(r1), d: air.hourly['wind_direction_10m_' + id] || []}); } } else out.miss.push('wind models');
    const seas = capped[1] > Date.now() && !wxPaid ? [] : await Promise.all(SMODELS.map(async ([ids, n]) => { for (const id of ids) { try { const j = await mget(OM(1) + q + 'wave_height,wave_direction&models=' + id, 1), h = j.hourly, v = h.wave_height || h['wave_height_' + id]; if (v && v.some(x => x != null)) return {n, t: h.time.map(t => t * 1000), v, d: h.wave_direction || h['wave_direction_' + id] || []}; } catch (x) { if (x === 429) return null; } } return null; }));
    if (!out.T.length) { const s = seas.find(Boolean); if (s) out.T = s.t; }
    for (const s of seas) if (s) { const at = new Map(s.t.map((t, i) => [t, i])); out.wave.push({n: s.n, v: out.T.map(t => { const i = at.get(t); return i == null || s.v[i] == null ? null : r1(s.v[i] * 3.28084); }), d: out.T.map(t => { const i = at.get(t); return i == null ? null : s.d[i]; })}); }
    if (!out.wave.length) out.miss.push(capped[1] > Date.now() && !wxPaid ? 'wave models (the free weather service has reached its limit for this network for now)' : 'wave models');
    if (out.T.length) { try { const w = await nwsGet(la, lo, out.T); if (w.wind) out.wind.unshift({n: 'Weather Service', v: w.wind, g: w.gust || [], d: w.dir || []}); if (w.wave) out.wave.unshift({n: 'Weather Service', v: w.wave, d: []}); } catch (_) { out.miss.push('the Weather Service forecast'); } }
    if (!out.wind.length && !out.wave.length) throw 0; fcPut(key, out); return out; })()));
}
/* What the buoys are reading right now: one small file from NOAA holds the latest reading of every station, passed on by this site (/ndbc in the _redirects file). */
function buoyNow() { return keep('buoynow', () => { const c = new AbortController(), t = setTimeout(() => c.abort(), 20000); return fetch('ndbc/data/latest_obs/latest_obs.txt', {signal: c.signal}).then(r => r.ok ? r.text() : Promise.reject(r.status)).then(s => { const out = [], num = x => x === 'MM' || x == null ? null : +x; for (const l of s.split('\n')) { if (!l || l[0] === '#') continue; const c = l.trim().split(/\s+/); if (c.length < 19) continue; const la = +c[1], lo = +c[2]; if (!(la > 23 && la < 46.5 && lo > -98.5 && lo < -65)) continue; /* the whole Atlantic and Gulf coast; the list is cut to those near the point where it is used */ out.push({id: c[0], la, lo, t: Date.UTC(+c[3], +c[4] - 1, +c[5], +c[6], +c[7]), wd: num(c[8]), ws: num(c[9]), gs: num(c[10]), wv: num(c[11]), dp: num(c[12]), wt: num(c[18])}); } return out.length ? out : Promise.reject(0); }).finally(() => clearTimeout(t)); }); }
const buoyName = id => { const b = (window.BUOYS || []).find(x => x[0] === id); if (!b) return ''; const p = b[3].split(' - '); return (/^\d+$/.test(p[0]) && p[1] ? p[1] : p[0]).replace(/\s*\(\d+\)\s*$/, '').replace(/\s*,\s*[A-Z]{2}$/, '').trim(); };
/* the forecast models compared for one place, as a piece of page: shown inside the Weather panel (Forecast models). Since offshore-29 "Compare forecasts" means two places side by side (wxCmp2) */
function cmpHtml(la, lo) {
  return Promise.all([cmpGet(la, lo).catch(() => null), navigator.onLine ? buoyNow().catch(() => null) : null, stations().catch(() => null)]).then(([c, bs, S]) => { const now = Date.now(), shel = !!(S && L.sheltered(la, lo, S.tide)); /* shel: inside a bay, sound, river or inlet by the same rule the weather fill uses */
    let body = '';
    if (c) { const i0 = Math.max(0, c.T.findLastIndex(t => t <= now)), ix = []; for (let i = i0; i < c.T.length && ix.length < 16; i += 6) ix.push(i);
      const table = (rows, cell, unit, skip) => { if (!rows.length) return ''; const band = i => { const v = rows.filter(r => !(skip && skip(r))).map(r => r.v[i]).filter(x => x != null); return v.length < 2 ? '' : Math.round(Math.min(...v)) + ' to ' + Math.round(Math.max(...v)); };
        return `<div class="scroll"><table class="fct"><tr><th></th>${ix.map((i, k) => '<th scope="col">' + (k ? wkHour(c.T[i]) : 'Now') + '</th>').join('')}</tr>${rows.map(r => `<tr><th scope="row">${esc(r.n)}</th>${ix.map(i => '<td>' + cell(r, i) + '</td>').join('')}</tr>`).join('')}${rows.length > 1 ? `<tr><th scope="row"><b>Lowest to highest${unit}</b></th>${ix.map(i => '<td><b>' + band(i) + '</b></td>').join('')}</tr>` : ''}</table></div>`; };
      body += `<h3>Wind, knots</h3>${c.wind.length ? table(c.wind, (r, i) => r.v[i] == null ? '' : Math.round(r.v[i]) + (r.d[i] != null ? ' ' + L.compass(r.d[i]) : '') + (r.g[i] != null && r.g[i] - r.v[i] >= 5 ? '<br><small>g ' + Math.round(r.g[i]) + '</small>' : ''), ', kt') + `<p>${plural(c.wind.length, 'forecast', 'forecasts')}. The letters are where the wind comes from, and g is gusts.</p>` : '<p>No wind forecast loaded.</p>'}`;
      /* In sheltered water a source whose every wave figure is 0.0 is not forecasting calm: its grid has no waves at that point (the Weather Service's does this inside inlets). Its numbers stay in its row as given, marked, and are left out of "Lowest to highest" so they do not pull the low end to 0. Offshore, and for a source with any figure above 0, nothing is left out. */
      const flat = r => shel && ix.some(i => r.v[i] != null) && ix.every(i => r.v[i] == null || r.v[i] === 0), nFlat = c.wave.filter(flat).length;
      body += `<h3>Waves, feet</h3>${c.wave.length ? table(c.wave, (r, i) => r.v[i] == null ? '' : r.v[i].toFixed(1) + (flat(r) ? '*' : '') + (r.d[i] != null ? ' ' + L.compass(r.d[i]) : ''), ', ft', flat) + `<p>${plural(c.wave.length, 'forecast', 'forecasts')}. Wave models are coarse close to the beach and inside bays.${nFlat ? ' * This point is in sheltered water and ' + (nFlat > 1 ? 'these sources give' : 'this source gives') + ' no waves here at all, so ' + (nFlat > 1 ? 'they are' : 'it is') + ' left out of Lowest to highest.' : ''}</p>` : '<p>No wave forecast loaded.</p>'}`;
      if (c.miss.length) body += `<p>Did not load: ${esc(c.miss.join('; '))}.</p>`;
      body += `<p>Fetched ${clock(c.at)} ${day(c.at)}. Where the rows agree the forecast is sturdier. Where they differ, plan for the rough end.</p>`;
    } else body += '<p>None of the forecasts loaded. Try again in a minute.</p>';
    if (bs) { const near = bs.map(b => Object.assign({d: L.nm(la, lo, b.la, b.lo)}, b)).filter(b => b.d <= 60 && now - b.t < 3 * 36e5 && (b.ws != null || b.wv != null)).sort((p, q) => p.d - q.d).slice(0, 4), kt = v => Math.round(v * 1.94384);
      body += '<h3>Measured now at the nearest buoys</h3>' + (near.length ? near.map(b => `<div class="sp"><b>${esc(b.id)}${buoyName(b.id) ? ', ' + esc(buoyName(b.id)) : ''}</b><br><small>${nmSay(b.d)} to the ${L.compass(Math.atan2((b.lo - lo) * Math.cos(la * Math.PI / 180), b.la - la) * 180 / Math.PI)}, ${Math.max(0, Math.round((now - b.t) / 6e4))} minutes ago</small><p>${[b.ws != null ? 'Wind ' + kt(b.ws) + ' kt' + (b.wd != null ? ' from ' + L.compass(b.wd) : '') + (b.gs != null ? ', gusts ' + kt(b.gs) : '') : '', b.wv != null ? 'Waves ' + (b.wv * 3.28084).toFixed(1) + ' ft' + (b.dp != null ? ' every ' + b.dp + ' s' : '') : '', b.wt != null ? 'Water ' + (b.wt * 1.8 + 32).toFixed(1) + '°F' : ''].filter(Boolean).join('. ')}</p></div>`).join('') + '<p>Real readings, not a forecast. Hold the Now column up against them to see which forecast is running high or low today.</p>' : '<p>No buoy within 60 miles has reported in the last 3 hours.</p>'); }
    else if (navigator.onLine) body += '<h3>Measured now at the nearest buoys</h3><p>The buoy readings did not load.</p>';
    return body; });
}
/* ---------- My Spots: wind, waves, water temp and tide at each saved spot ---------- */
/* One small request covers every spot. The last answer is kept on the phone (it is a forecast, not part of the log) so it can still be read with no service, marked with when it was fetched. */
let spotData = null, spotBusy = false, spotHold = 0; try { spotData = JSON.parse(localStorage.getItem('spotfc')); } catch (_) {}
const spotKey = s => s.lat.toFixed(3) + ',' + s.lon.toFixed(3);
async function spotFc(loud) {
  if (tour) return; /* the example spot is not asked about: its forecast would be kept in 'spotfc' after the tour */ const sp = spots().slice(0, 40); if (!sp.length || spotBusy) return; if (PREVIEW || !navigator.onLine) { if (loud) toast(PREVIEW ? 'This works in the installed app, not in this preview' : 'The forecast needs a connection'); return; }
  spotBusy = true; drawSpots();
  try {
    const q = `latitude=${sp.map(s => s.lat.toFixed(3))}&longitude=${sp.map(s => s.lon.toFixed(3))}&timeformat=unixtime&timezone=GMT&forecast_days=8&hourly=`;
    await allow(1, sp.length); await allow(0, sp.length);
    const [sea, air] = (await Promise.all([jget(OM(1) + q + 'wave_height,wave_direction,sea_surface_temperature'), jget(OM(0) + q + 'wind_speed_10m,wind_direction_10m,wind_gusts_10m&wind_speed_unit=kn')])).map(r => [].concat(r));
    const now = Date.now(), rows = {}, n1 = v => v == null ? null : Math.round(v * 10) / 10;
    sp.forEach((s, p) => { const m = sea[p].hourly, w = air[p].hourly, r = {T: [], wind: [], gust: [], dir: [], wave: [], wdir: [], sst: [], turns: []};
      for (let i = Math.max(0, m.time.findLastIndex(t => t * 1000 <= now)); i < m.time.length; i += 3) { const j = w.time.indexOf(m.time[i]), g = (o, k, x) => o && x >= 0 && o[k] ? o[k][x] : null;
        r.T.push(m.time[i] * 1000); r.wind.push(n1(g(w, 'wind_speed_10m', j))); r.gust.push(n1(g(w, 'wind_gusts_10m', j))); r.dir.push(g(w, 'wind_direction_10m', j)); r.wave.push(m.wave_height[i] == null ? null : n1(m.wave_height[i] * 3.28084)); r.wdir.push(m.wave_direction[i]); r.sst.push(m.sea_surface_temperature[i] == null ? null : n1(m.sea_surface_temperature[i] * 1.8 + 32)); }
      rows[spotKey(s)] = r; });
    /* Tide times from NOAA's own predictions at the nearest tide station within 30 miles, as in the Weather panel: one request a station, shared by the spots near it. Further out, or if NOAA does not answer, no tide is shown and the card says why (tideNo, as in the Weather panel): the ocean model's tide is no longer asked for (offshore-31). */
    try { const S = await stations(), dd = n => new Date(now + n * 864e5).toISOString().slice(0, 10).replace(/-/g, ''), asked = new Map();
      await Promise.all(sp.map(async s => { const x = S && L.nearSt(S.tide, s.lat, s.lon, L.TIDENM, 2)[0], r0 = rows[spotKey(s)]; if (!x) { if (r0) r0.tideNo = S ? 1 : 2; return; } const id = x.s[0];
        if (!asked.has(id)) asked.set(id, jget(`https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?begin_date=${dd(0)}&end_date=${dd(4)}&station=${id}&product=predictions&datum=MLLW&time_zone=gmt&interval=hilo&units=english&format=json`, 12000).then(j => L.hilo(j).filter(q => q.at > now).slice(0, 12), () => []));
        const tn = await asked.get(id), r = rows[spotKey(s)]; if (tn.length && r) { r.turns = tn; r.tideAt = {n: x.s[1], nm: Math.round(x.nm * 10) / 10}; } else if (r) r.tideNo = 2; })); } catch (_) {}
    spotData = {at: now, rows}; try { localStorage.setItem('spotfc', JSON.stringify(spotData)); } catch (_) {}
  } catch (x) { spotHold = Date.now() + 6e5; if (loud) toast(x === 429 ? 'The weather service is busy. It is asked again in a few minutes.' : 'The forecast did not load. It is asked again in a few minutes.'); }
  spotBusy = false; drawSpots();
}
function buildSpots() {
  const sp = spots().slice(0, 40), d = spotData, now = Date.now(), wk = t => wkHour(t), v = (x, u) => x == null ? 'none' : x + u;
  const cards = sp.map(s => { const r = d && d.rows[spotKey(s)], i = r ? r.T.findIndex(t => t > now - 54e5) : -1, head = `<div class="row wrap"><b>${esc(s.name)}</b><small>${L.ddm(s.lat, 1)}, ${L.ddm(s.lon, 0)}</small></div>`, btns = `<div class="row wrap"><button type="button" data-a="cmp" data-la="${s.lat}" data-lo="${s.lon}" data-n="${esc(s.name)}">Compare forecasts</button><button type="button" data-a="spotgo" data-la="${s.lat}" data-lo="${s.lon}">Show on map</button>${s.id ? `<button type="button" class="wipe" data-a="spotdel" data-s="${esc(s.id)}">Remove</button>` : ''}</div>`;
    if (i < 0) return `<div class="sp">${head}<p>${r ? 'That forecast has run out. It updates by itself when you have a connection.' : spotBusy ? 'Getting the forecast' : 'No forecast yet'}</p>${btns}</div>`;
    const tide = r.turns.filter(x => x.at > now).slice(0, 4).map(x => x.k + ' about ' + clock(x.at) + (new Date(x.at).toDateString() === new Date(now).toDateString() ? '' : ' ' + new Date(x.at).toLocaleDateString([], {weekday: 'short'}))).join(', '), ix = []; for (let k = i; k < r.T.length; k += 2) ix.push(k);
    const line = [['Wind', r.wind[i] == null ? null : r.wind[i] + ' kt from ' + L.compass(r.dir[i]) + (r.gust[i] != null ? ', gusts ' + r.gust[i] : '')], ['Waves', r.wave[i] == null ? null : r.wave[i] + ' ft from ' + L.compass(r.wdir[i])], ['Water', r.sst[i] == null ? null : r.sst[i] + '°F'], ['Tide', tide && r.tideAt ? tide + ' (NOAA tide station ' + esc(r.tideAt.n) + ', ' + (r.tideAt.nm < 1 ? 'under 1 nm' : Math.round(r.tideAt.nm) + ' nm') + ' away)' : null, r.tideNo === 1 ? 'No tide station within 30 miles' : 'NOAA tide times did not load']]; /* NOAA's times or none: a forecast kept by an older version may still hold the ocean model's turns, which are not shown */
    return `<div class="sp">${head}<dl>${line.map(x => `<dt>${x[0]}</dt><dd>${x[1] || x[2] || 'none from the model here'}</dd>`).join('')}</dl><div class="scroll"><table class="fct"><tr><th></th>${ix.map(k => '<th scope="col">' + wk(r.T[k]) + '</th>').join('')}</tr><tr><th scope="row">Wind kt</th>${ix.map(k => '<td>' + (r.wind[k] == null ? 'none' : Math.round(r.wind[k]) + ' ' + L.compass(r.dir[k])) + '</td>').join('')}</tr><tr><th scope="row">Waves ft</th>${ix.map(k => '<td>' + v(r.wave[k], '') + '</td>').join('')}</tr><tr><th scope="row">Water °F</th>${ix.map(k => '<td>' + v(r.sst[k], '') + '</td>').join('')}</tr></table></div>${btns}</div>`; }).join('');
  const when = d ? 'Forecast fetched ' + clock(d.at) + ' ' + day(d.at) + (now - d.at > 108e5 ? ', so it may be out of date' : '') + '.' : navigator.onLine ? '' : 'Needs a connection the first time.';
  $('spotsFc').innerHTML = !sp.length ? '<p>Tap the map and choose Add spot.</p><div class="row wrap"><button type="button" data-a="spotnew">Add a spot by coordinates</button></div>' : `<h2>My Spots forecast</h2><p class="fine">Model estimates. Wind and waves are where they come from. Tide is NOAA's prediction at the nearest station within 30 miles. ${when}</p><div class="row wrap">${sp.length && spotBusy ? '<span role="status">' + tide('sp') + 'Getting the forecast</span>' : ''}<button type="button" data-a="spotnew">Add a spot by coordinates</button></div>${sp.length ? cards : '<p class="fine">No spots yet. Tap the map and choose Add spot.</p>'}`;
}
/* ---------- Weather: the forecast for one place, in a panel of its own ---------- */
/* The place is where the boat is (when location is on), the middle of the map, or a saved spot. One request goes to the same weather and ocean models My Spots uses, with the position rounded to two decimals (about half a mile). The last six answers are kept on the device (localStorage 'wxfc': forecasts, not part of the log), so the panel still reads with no service, marked with when each was fetched. Nothing is shown that the models did not give. */
let wxSel = '', wxBusy = '', wxErr = '', wxKeep = [], wxCmpFor = '', wxPt = null, wxTideBusy = new Set(), wxCmp2 = false, wxSel2 = '', wxPt2 = null, wxR2 = null; /* wxTideBusy: the forecasts whose NOAA tide times are still on their way. wxCmp2: two places are being compared; wxSel2 the second place ('' until one is chosen), wxPt2 a point tapped for it, wxR2 its forecast */ try { wxKeep = JSON.parse(localStorage.getItem('wxfc')) || []; } catch (_) {}
function wxPlaces() { const o = []; if (fix && Date.now() - fix.t < 6e5) o.push({k: 'me', n: 'Where I am', lat: fix.lat, lon: fix.lon}); if (wxPt) o.push(wxPt); if (wxPt2) o.push(wxPt2); if (W) o.push({k: 'map', n: 'Middle of the map', lat: iy(cam.y), lon: cam.x}); for (const x of spots().slice(0, 40)) o.push({k: 's' + spotKey(x), n: x.name, lat: x.lat, lon: x.lon}); return o; }
const wxKey = p => p.lat.toFixed(2) + ',' + p.lon.toFixed(2), wxPlace = () => { const ps = wxPlaces(); return ps.find(x => x.k === wxSel) || ps.find(x => x.k !== 'pt2') || ps[0]; }, wxPlace2 = () => { if (!wxCmp2 || !wxSel2) return null; const a = wxPlace(); return wxPlaces().find(x => x.k === wxSel2 && (!a || x.k !== a.k)) || null; };
/* NOAA's highs and lows with their heights (feet above the station's low-water mark), which L.hilo leaves out */
const wxHilo = j => ((j && j.predictions) || []).map(p => ({k: p.type === 'H' ? 'high' : p.type === 'L' ? 'low' : '', at: Date.parse(String(p.t).replace(' ', 'T') + ':00Z'), v: p.v == null || p.v === '' || +p.v !== +p.v ? null : Math.round(+p.v * 10) / 10})).filter(p => p.k && p.at === p.at).sort((a, b) => a.at - b.at);
/* What is kept for a place (r, in localStorage 'wxfc'; fields are only ever added): T the hours, then one value an hour for air, wind, gust, dir, wave, per, wdir, sst, and since the timeline (v: 2) cur and cdir (current, knots, and where it flows to), pres (inches of mercury), rain (inches in the hour), night (1 after dark), shel (sheltered water: the wave model does not see it, so no waves are kept), turns (NOAA's highs and lows, with v their height), tideAt (NOAA's station) and tideNo (1: no tide station within range, 2: NOAA did not answer). The tide is NOAA's or it is not shown: the ocean model's sea level (sl, kept by versions before offshore-29, along with its own turns) is no longer asked for or drawn. Three requests, as before: ocean model, weather model, NOAA's tide predictions. */
/* Asking again by itself (offshore-31). A forecast that did not load is asked for again after 5 seconds, 15, 45, two minutes, then every five (two and five minutes when the service said it was busy), while the Weather panel is open on that place, the page is showing and there is service; when service or the page comes back, wxFresh asks at once. There is no button to press.
   NOAA's tide times: if NOAA does not answer they are asked for again after 20 seconds, a minute and three minutes, and after that only when the panel is next opened or shown and five minutes have gone by: never an hour's wait after one miss, and never a stream of requests. */
let wxTries = 0, wxTryT = 0; const wxTideTry = new Map();
function wxAgain(p, busy) { clearTimeout(wxTryT); const ms = busy ? [12e4, 3e5][Math.min(1, wxTries)] : [5e3, 15e3, 45e3, 12e4, 3e5][Math.min(4, wxTries)], k = wxKey(p); wxTries++; wxTryT = setTimeout(() => { if (panel !== 'wxP' || document.hidden || !navigator.onLine || wxBusy) return; const q = [wxPlace(), wxPlace2()].find(x => x && wxKey(x) === k); if (q) wxGet(q); }, ms); }
async function wxTideGet(p, k, r, S) {
  const now = Date.now(), day0 = new Date(now).setHours(0, 0, 0, 0), a = wxTideTry.get(k) || [0, 0]; a[0]++; a[1] = now; wxTideTry.set(k, a); wxTideBusy.add(r); delete r.tideNo;
  try { if (!S) S = await stations(); } catch (_) {}
    try { const x = S && L.nearSt(S.tide, p.lat, p.lon, L.TIDENM, 2)[0], dd = n => new Date(now + n * 864e5).toISOString().slice(0, 10).replace(/-/g, '');
      if (x) { const tn = wxHilo(await jget(`https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?begin_date=${dd(-2)}&end_date=${dd(8)}&station=${x.s[0]}&product=predictions&datum=MLLW&time_zone=gmt&interval=hilo&units=english&format=json`, 12000)).filter(q => q.at > day0 - 14 * 36e5); if (tn.some(q => q.at > now)) { r.turns = tn; r.tideAt = {n: x.s[1], nm: Math.round(x.nm * 10) / 10}; } else r.tideNo = 2; } else r.tideNo = S ? 1 : 2; } catch (_) { r.tideNo = 2; }
    wxTideBusy.delete(r); if (wxKeep.some(q => q.r === r)) { try { localStorage.setItem('wxfc', JSON.stringify(wxKeep)); } catch (_) {} drawWx(); }
  if (r.tideNo === 2 && a[0] < 4) setTimeout(() => { if (navigator.onLine && !document.hidden && r.tideNo === 2 && !wxTideBusy.has(r) && wxKeep.some(q => q.r === r)) wxTideGet(p, k, r); }, [2e4, 6e4, 18e4][a[0] - 1]); else if (r.tideNo !== 2) wxTideTry.delete(k);
}
async function wxGet(p) {
  if (!p || wxBusy || PREVIEW || !navigator.onLine) return; const k = wxKey(p); wxBusy = k; wxErr = ''; drawWx();
  try {
    const q = `latitude=${p.lat.toFixed(2)}&longitude=${p.lon.toFixed(2)}&timeformat=unixtime&timezone=GMT&forecast_days=8&past_days=1&hourly=`; await allow(1, 1); await allow(0, 1); /* past_days: the hours of today already gone, so the timeline has something to the left of now */
    const [sea, air] = await Promise.all([jget(OM(1) + q + 'wave_height,wave_direction,wave_period,sea_surface_temperature,ocean_current_velocity,ocean_current_direction').catch(() => null), jget(OM(0) + q + 'temperature_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,precipitation,is_day&wind_speed_unit=kn&temperature_unit=fahrenheit&precipitation_unit=inch')]);
    const now = Date.now(), n1 = v => Math.round(v * 10) / 10, n2 = v => Math.round(v * 100) / 100, w = air.hourly, m = sea && sea.hourly; let S = null; try { S = await stations(); } catch (_) {}
    const shel = !!(S && L.sheltered(p.lat, p.lon, S.tide)), r = {v: 2, T: [], air: [], wind: [], gust: [], dir: [], wave: [], per: [], wdir: [], sst: [], cur: [], cdir: [], pres: [], rain: [], night: [], shel, turns: []};
    const mi0 = new Map(); if (m) m.time.forEach((t, j) => mi0.set(t, j));
    const day0 = new Date(now).setHours(0, 0, 0, 0); /* from the start of today, by this device's clock */
    for (let i = Math.max(0, w.time.findIndex(t => t * 1000 >= day0)); i < w.time.length; i++) { const j = mi0.has(w.time[i]) ? mi0.get(w.time[i]) : -1, g = (c, f) => m && j >= 0 && m[c] && m[c][j] != null ? f(m[c][j]) : null, a = (c, f) => w[c] && w[c][i] != null ? f(w[c][i]) : null;
      r.T.push(w.time[i] * 1000); r.air.push(a('temperature_2m', v => Math.round(v))); r.wind.push(a('wind_speed_10m', n1)); r.gust.push(a('wind_gusts_10m', n1)); r.dir.push(a('wind_direction_10m', v => Math.round(v))); r.pres.push(a('pressure_msl', v => n2(v * .02953))); r.rain.push(a('precipitation', n2)); r.night.push(a('is_day', v => v ? 0 : 1));
      r.wave.push(shel ? null : g('wave_height', v => n1(v * 3.28084))); r.per.push(shel ? null : g('wave_period', v => Math.round(v))); r.wdir.push(shel ? null : g('wave_direction', v => Math.round(v))); r.sst.push(g('sea_surface_temperature', v => n1(v * 1.8 + 32))); r.cur.push(g('ocean_current_velocity', v => n1(v / 1.852))); r.cdir.push(g('ocean_current_direction', v => Math.round(v))); }
    /* Tide from NOAA's own predictions at the nearest tide station within 30 miles, one request for the whole span, from yesterday so the curve has a turn before now. Further out, or if NOAA does not answer, no tide is shown and the gauge says why. The forecast is kept and shown first: NOAA's answer can take ten seconds, and wind and waves do not wait for it. */
    const keep = () => { wxKeep = wxKeep.filter(x => x.k !== k); wxKeep.push({k, at: now, r}); while (wxKeep.length > 6) wxKeep.shift(); try { localStorage.setItem('wxfc', JSON.stringify(wxKeep)); } catch (_) {} }; wxTideBusy.add(r); keep(); wxTries = 0; wxBusy = ''; drawWx(); if (wxCmp2) wxFresh(); /* comparing: the other place is asked for next, without waiting for this one's tide times */
    await wxTideGet(p, k, r, S);
  } catch (x) { wxErr = x === 429 ? 'The weather service is busy. Trying again in a few minutes.' : 'The forecast did not load. Trying again.'; wxAgain(p, x === 429); }
  if (wxBusy === k) { wxBusy = ''; drawWx(); }
  if (wxCmp2 && !wxErr && !wxBusy) wxFresh();
}
/* ----- The Weather panel: one selected time, boxes that give its numbers, and a timeline to pick it on -----
   wxSelT is the selected time, or null for "now". The timeline is one picture as wide as the forecast, drawn once and slid sideways by the browser's own scrolling under a marker that stays in the middle, so picking a time redraws nothing but the words in the boxes. Every row shares the one time scale; each row has its own height scale and nothing shares an axis.
   Nothing is shown that the forecast did not give: a box with no value says "No data". The one drawn estimate is the tide between NOAA's highs and lows, a smooth curve from one to the next (the usual way to read a height between them), and the box says "about". */
let wxSelT = null, wxHold = null, wxR = null, wxDays = [], wxLayout = null, wxRO = null;
const WXPH = 12, WXPAD = 40, wxFmtT = fmt({weekday: 'short', day: 'numeric', hour: 'numeric'}), wxFmtL = fmt({weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric'}), wxFmtN = fmt({weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'}), wxFmtW = fmt({weekday: 'short'}), wxFmtD = t => wxFmtW(t) + ' ' + new Date(t).getDate(), wxFmtH = fmt({hour: 'numeric'}), wxDayKey = t => { const d = new Date(t); return d.getFullYear() * 1e4 + d.getMonth() * 100 + d.getDate(); };
const wxArrow = deg => `<svg class="wa" viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${Math.round(deg)}deg)"><path d="M12 21V4M6 10l6-6 6 6"/></svg>`;
const wxNear = (r, t) => { let b = -1, d = 2 * 36e5 + 1; for (let i = 0; i < r.T.length; i++) { const x = Math.abs(r.T[i] - t); if (x < d) { d = x; b = i; } } return b; }; /* the forecast hour nearest a time, or -1 when none is within two hours */
const wxStn = n => n === n.toUpperCase() ? n.toLowerCase().replace(/(^|[\s(])[a-z]/g, m => m.toUpperCase()) : n;
/* the tide at a time: h feet (null when not known), up (rising), next (the turn after it). Only from NOAA's highs and lows: the height between two of them follows a smooth curve. With none (no station in range, NOAA not answering, or a forecast kept by an older version with only the ocean model's level) nothing is given. */
function wxTide(r, t) {
  const u = r.tideAt ? r.turns || [] : [], next = u.find(x => x.at > t) || null; let a = null; for (const x of u) { if (x.at <= t) a = x; else break; }
  const h = a && next && a.v != null && next.v != null ? a.v + (next.v - a.v) * (1 - Math.cos(Math.PI * (t - a.at) / (next.at - a.at))) / 2 : null; return {h, up: next ? next.k === 'high' : a ? a.k === 'low' : null, next};
}
const wxGu = (r, i) => r.gust && i >= 0 && r.gust[i] != null && r.wind && r.wind[i] != null && r.gust[i] >= r.wind[i] ? r.gust[i] : null; /* the gust for an hour, or none when the model's gust is lower than its own mean wind (it happens in about a quarter of hours, and a gust under the wind reads as a mistake). What was received is kept as it came */
const wxTideWhy = r => r.tideAt ? '' : wxTideBusy.has(r) ? 'Times loading' : r.tideNo === 1 ? 'No station near' : 'No tide times'; /* why the tide gauge is empty, in the room it has */
const wxClk = t => clock(t).replace(/\s?([AP])\.?M\.?$/i, (m, a) => a.toLowerCase()); /* 6:12p: the short time the gauges and the tide row have room for */
/* The dials. wxRing: a compass ring, north at the top, with an arrow that points the way the wind, the waves or the water is moving (none when there is no direction). wxCol: a graduated column filled to f (0 to 1; empty when null), with an arrow beside it when up is true (rising) or false (falling). */
const wxRing = deg => `<svg class="wgd" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19.500"/>${[45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M22 2.500v${a % 90 ? 3 : 5}" transform="rotate(${a} 22 22)"/>`).join('')}<path class="wn" d="M22 2v7"/>${deg == null ? '' : `<path class="wp" d="M22 32V12.500M16 18.500l6-7 6 7" transform="rotate(${Math.round(deg)} 22 22)"/>`}</svg>`;
const wxCol = (f, up) => `<svg class="wgd" viewBox="0 0 44 44" aria-hidden="true">${f == null ? '' : `<path class="wf" d="M15 ${(41 - 38 * Math.min(1, Math.max(.03, f))).toFixed(1)}h12V41H15z"/>`}<path d="M15 3h12v38H15z"/>${[0, 1, 2, 3, 4].map(i => `<path d="M${i % 2 ? 11 : 8} ${3 + i * 9.500}h${i % 2 ? 4 : 7}"/>`).join('')}${up == null ? '' : `<path class="wp" d="${up ? 'M36 31V14m-5 6 5-6.500 5 6.500' : 'M36 13v17m-5-6 5 6.500 5-6.500'}"/>`}</svg>`;
/* The six gauges for the selected time: a dial, what it is, its figure, and beside them the direction and the second number (gusts, the wave period, the next tide, the pressure). Nothing is shown that the forecast did not give: a gauge with no reading has an empty dial and says so. */
function wxBoxes(r, t) {
  const i = wxNear(r, t), A = (a, x = i) => a && x >= 0 && a[x] != null ? a[x] : null, one = v => (Math.round(v * 10) / 10).toFixed(1), g = (dial, l, side, v, u, right, sr) => `<div class="wg" role="group" aria-label="${esc(sr || l)}">${dial}<span class="w1"><span class="wl">${l}</span><span class="wd">${side || ''}</span></span><span class="w2"><b class="wv">${v}${u ? `<small>${u}</small>` : ''}</b><span class="wr">${right || ''}</span></span></div>`, no = (dial, l, why) => g(dial, l, '', `<i>${why || 'No data'}</i>`, '', '');
  const wind = A(r.wind), gust = wxGu(r, i), wave = A(r.wave), cur = A(r.cur), sst = A(r.sst), air = A(r.air), pres = A(r.pres), rain = A(r.rain), td = wxTide(r, t), p0 = pres != null && r.pres ? (() => { const k = wxNear(r, t - 3 * 36e5); return k >= 0 && k !== i ? r.pres[k] : null; })() : null, trend = p0 == null ? '' : pres - p0 >= .03 ? 'rising' : p0 - pres >= .03 ? 'falling' : 'steady';
  const tv = r.tideAt ? (r.turns || []).filter(x => x.v != null).map(x => x.v) : [], tlo = Math.min(...tv), thi = Math.max(...tv), tf = td.h == null || !(thi > tlo) ? null : (td.h - tlo) / (thi - tlo), turn = td.next ? (td.next.k === 'high' ? 'High ' : 'Low ') + wxClk(td.next.at) : '';
  return [
    wind == null ? no(wxRing(null), 'Wind') : g(wxRing(A(r.dir) != null ? A(r.dir) + 180 : null), 'Wind', A(r.dir) != null ? 'from ' + L.compass(A(r.dir)) : '', Math.round(wind), 'kt', gust != null ? 'gust ' + Math.round(gust) : '', 'Wind' + (gust != null ? ', with gusts, in knots' : '')),
    wave == null ? no(wxRing(null), 'Waves', r.shel ? 'Sheltered water' : '') : g(wxRing(A(r.wdir) != null ? A(r.wdir) + 180 : null), 'Waves', A(r.wdir) != null ? 'from ' + L.compass(A(r.wdir)) : '', one(wave), 'ft', A(r.per) != null ? A(r.per) + ' s' : '', 'Waves' + (A(r.per) != null ? ', with the seconds between them' : '')),
    td.h == null && !td.next ? no(wxTideBusy.has(r) ? tide('wt', 'g') : wxCol(null), 'Tide', wxTideWhy(r)) : td.h == null ? g(wxCol(null, td.next.k === 'high'), 'Tide', turn, `<i>${td.next.k === 'high' ? 'Rising' : 'Falling'}</i>`, '', '') : g(wxCol(tf, td.up), 'Tide', turn, '<small class="ab">about</small>' + one(td.h), 'ft', '', 'Tide' + (td.up == null ? '' : td.up ? ', rising' : ', falling') + ', estimated between NOAA\u2019s highs and lows'),
    cur == null ? no(wxRing(null), 'Current') : g(wxRing(A(r.cdir) != null && cur >= .05 ? A(r.cdir) : null), 'Current', A(r.cdir) != null && cur >= .05 ? 'to ' + L.compass(A(r.cdir)) : '', one(cur), 'kt', '', 'Current' + (A(r.cdir) != null && cur >= .05 ? ', and where it flows to' : '')),
    sst == null ? no(wxCol(null), 'Water') : g(wxCol((sst - 30) / 60), 'Water', '', Math.round(sst), '°F', ''),
    air == null && pres == null ? no(wxCol(null), 'Air') : g(wxCol(air == null ? null : air / 100), 'Air', pres != null ? pres.toFixed(2) + ' in' + (trend ? wxArrow(trend === 'rising' ? 0 : trend === 'falling' ? 180 : 90) : '') : '', air == null ? '<i>No data</i>' : air, air == null ? '' : '°F', rain == null ? '' : rain > 0 ? 'rain ' + rain.toFixed(2) : 'no rain', 'Air' + (pres != null ? ', pressure in inches of mercury' + (trend ? ', ' + trend : '') : '') + (rain > 0 ? ', rain in inches' : ''))
  ].join('');
}
/* Two places compared (offshore-29): the same six readings for each, side by side at one selected time. Only the readings: no timeline and no table. cells: one place's six, in the short form (figure, unit, an arrow that points the way the wind, waves or water is moving, and the second number); nothing is worked out between the two and nothing says which is better. */
const WXC2 = ['Wind', 'Waves', 'Tide', 'Current', 'Water', 'Air'];
function wxCmpCells(r, t, why) {
  if (!r) return [`<i>${why === 'Loading' ? tide('wc') : ''}${why}</i>`, '', '', '', '', ''];
  const i = wxNear(r, t), A = a => a && i >= 0 && a[i] != null ? a[i] : null, one = v => (Math.round(v * 10) / 10).toFixed(1), c = (dial, v, u, deg, side) => `${dial}<b class="wv">${v}${u ? `<small>${u}</small>` : ''}</b>${deg == null ? '' : wxArrow(deg)}${side ? `<i>${side}</i>` : ''}`, no = (dial, w) => `${dial}<i>${w || 'No data'}</i>`;
  const wind = A(r.wind), gust = wxGu(r, i), dir = A(r.dir), wave = A(r.wave), wd = A(r.wdir), per = A(r.per), cur = A(r.cur), cd = A(r.cdir), sst = A(r.sst), air = A(r.air), td = wxTide(r, t), tv = r.tideAt ? (r.turns || []).filter(x => x.v != null).map(x => x.v) : [], tlo = Math.min(...tv), thi = Math.max(...tv), tf = td.h == null || !(thi > tlo) ? null : (td.h - tlo) / (thi - tlo), flow = cd != null && cur >= .05;
  return [
    wind == null ? no(wxRing(null)) : c(wxRing(dir != null ? dir + 180 : null), Math.round(wind), 'kt', dir != null ? dir + 180 : null, gust != null ? 'gust ' + Math.round(gust) : ''),
    wave == null ? no(wxRing(null), r.shel ? 'Sheltered water' : '') : c(wxRing(wd != null ? wd + 180 : null), one(wave), 'ft', wd != null ? wd + 180 : null, per != null ? per + ' s' : ''),
    td.h == null && !td.next ? no(wxTideBusy.has(r) ? tide('wt', 'g') : wxCol(null), wxTideWhy(r)) : td.h == null ? no(wxCol(null, td.next.k === 'high'), td.next.k === 'high' ? 'Rising' : 'Falling') : c(wxCol(tf, td.up), '<small class="ab">about</small>' + one(td.h), 'ft', td.up == null ? null : td.up ? 0 : 180, td.up == null ? '' : `<span class="wct">${td.up ? 'rising' : 'falling'}</span>`),
    cur == null ? no(wxRing(null)) : c(wxRing(flow ? cd : null), one(cur), 'kt', flow ? cd : null, ''),
    sst == null ? no(wxCol(null)) : c(wxCol((sst - 30) / 60), Math.round(sst), '°F', null, ''),
    air == null ? no(wxCol(null)) : c(wxCol(air / 100), air, '°F', null, '')];
}
function wxCmpRows(t) { const a = wxCmpCells(wxR && wxR.T.length > 2 ? wxR : null, t, wxBusy ? 'Loading' : 'No forecast'), p2 = wxPlace2(), b = wxCmpCells(wxR2, t, !p2 ? 'Tap the map' : wxBusy ? 'Loading' : 'No forecast'); return WXC2.map((l, n) => `<span class="wcl">${l}</span><span class="wcc">${a[n]}</span><span class="wcc">${b[n]}</span>`).join(''); }
/* which rows the forecast can fill, and where each sits in the picture. The rows are as short as their words allow, so the whole timeline fits under the gauges on a phone with the sheet pulled up */
function wxRows(r) {
  const has = a => a && a.some(v => v != null), rows = [], add = (k, n, h) => rows.push({k, n, h});
  if (has(r.wind)) add('wind', r.gust && r.gust.some((v, i) => wxGu(r, i) != null) ? 'Wind / gust kt' : 'Wind kt', 54); if (has(r.wave)) add('wave', has(r.per) ? 'Waves ft, s' : 'Waves ft', 50); if (r.tideAt && (r.turns || []).filter(x => x.v != null).length > 1) add('tide', 'Tide ft', 64); if (has(r.cur)) add('cur', 'Current kt', 44); if (has(r.air)) add('air', 'Air °F', 28); if (r.rain && r.rain.some(v => v > 0)) add('rain', 'Rain in', 28);
  let y = 22; for (const x of rows) { x.y = y; y += x.h + 2; } return {rows, H: y};
}
function wxDraw() {
  const r = wxR, cv = $('wxCv'), lay = wxLayout; if (!r || !cv || !lay) return; const T = r.T, T0 = T[0], T1 = T[T.length - 1], Wd = Math.max(WXPH, Math.round((T1 - T0) / 36e5 * WXPH)) + 2 * WXPAD, H = lay.H, dpr = Math.min(window.devicePixelRatio || 1, 3, Math.sqrt(8e6 / (Wd * H)));
  cv.width = Math.round(Wd * dpr); cv.height = Math.round(H * dpr); cv.style.width = Wd + 'px'; cv.style.height = H + 'px';
  const c = cv.getContext('2d'), P = colors(), ink = P.ink, soft = P.soft, rule = css('rule'), X = t => WXPAD + (t - T0) / 36e5 * WXPH, col = f => { const k = Math.max(0, Math.min(255, Math.round(f * 255))) * 4; return `rgb(${P.tramp[k]},${P.tramp[k + 1]},${P.tramp[k + 2]})`; }, now = Date.now();
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, Wd, H); c.lineJoin = 'miter'; c.lineCap = 'butt'; c.textBaseline = 'alphabetic';
  const say = (s, x, y) => { c.save(); c.strokeStyle = P.bg; c.lineWidth = 3; c.lineJoin = 'round'; c.strokeText(s, x, y); c.restore(); c.fillText(s, x, y); }; /* every word and number has a thin edge of the background round it, so the time marker, which runs behind the picture, never strikes through one */
  /* night, lightly */
  if (r.night) { c.fillStyle = P.dark ? 'rgba(0,0,0,.26)' : 'rgba(27,74,53,.07)'; for (let i = 0; i < T.length; i++) if (r.night[i]) { const a = i ? (T[i - 1] + T[i]) / 2 : T[i], b = i < T.length - 1 ? (T[i] + T[i + 1]) / 2 : T[i]; c.fillRect(X(a), 0, X(b) - X(a) + .5, H); } }
  /* the hours along the top; marks holds the 6-hourly places where rows write their numbers, arrows the hours between them */
  const marks = []; c.font = '500 15px ' + FONT_DATA; c.textAlign = 'center';
  for (let t = Math.ceil(T0 / 36e5) * 36e5; t <= T1; t += 36e5) { const d = new Date(t), h = d.getHours(), x = X(t);
    if (h === 0) { c.strokeStyle = rule; c.lineWidth = 1; c.beginPath(); c.moveTo(Math.round(x) + .5, 0); c.lineTo(Math.round(x) + .5, H); c.stroke(); c.fillStyle = ink; c.font = '700 15px ' + FONT_DATA; c.textAlign = 'left'; say(wxFmtD(t), x + 5, 15); c.font = '500 15px ' + FONT_DATA; c.textAlign = 'center'; }
    else if (h % 6 === 0) { c.fillStyle = soft; say(wxFmtH(t), x, 15); }
    if (h % 3 === 0) { c.strokeStyle = rule; c.lineWidth = 1; c.beginPath(); c.moveTo(Math.round(x) + .5, 18); c.lineTo(Math.round(x) + .5, h % 6 ? 20 : 22); c.stroke(); if (h % 6 === 0) marks.push(t); } }
  if (now >= T0 && now <= T1) { c.strokeStyle = soft; c.lineWidth = 1; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(Math.round(X(now)) + .5, 20); c.lineTo(Math.round(X(now)) + .5, H); c.stroke(); c.setLineDash([]); }
  const at = (a, t) => { const i = wxNear(r, t); return i >= 0 && a && a[i] != null && Math.abs(T[i] - t) < 18e5 ? a[i] : null; }, runs = a => { const o = []; let cur = null; for (let i = 0; i < T.length; i++) { if (a[i] == null) { cur = null; continue; } if (!cur) o.push(cur = []); cur.push(i); } return o; };
  const arrow = (x, y, deg, s) => { c.save(); c.translate(x, y); c.rotate(deg * Math.PI / 180); c.strokeStyle = ink; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, s); c.lineTo(0, -s); c.moveTo(-s * .6, -s * .35); c.lineTo(0, -s); c.lineTo(s * .6, -s * .35); c.stroke(); c.restore(); };
  const strip = (a, y, f) => { for (let i = 0; i < T.length; i++) if (a[i] != null) { const x0 = X(i ? (T[i - 1] + T[i]) / 2 : T[i]), x1 = X(i < T.length - 1 ? (T[i] + T[i + 1]) / 2 : T[i]); c.fillStyle = col(f(a[i])); c.fillRect(x0, y, x1 - x0 + .5, 4); } };
  const line = (a, Y, w) => { c.strokeStyle = ink; c.lineWidth = w; for (const g of runs(a)) { c.beginPath(); g.forEach((i, n) => n ? c.lineTo(X(T[i]), Y(a[i])) : c.moveTo(X(T[i]), Y(a[i]))); if (g.length === 1) c.lineTo(X(T[g[0]]) + 1, Y(a[g[0]])); c.stroke(); } };
  const label = (s, x, y, bold) => { c.font = (bold ? '600' : '500') + ' 15px ' + FONT_DATA; c.textAlign = 'center'; c.fillStyle = ink; say(s, x, y); };
  const num = (t, s, y, deg) => { c.font = '600 15px ' + FONT_DATA; const w = c.measureText(s).width, x = X(t) - (w + (deg == null ? 0 : 13)) / 2; if (deg != null) arrow(x + 5, y - 5, deg, 5); c.textAlign = 'left'; c.fillStyle = ink; say(s, x + (deg == null ? 0 : 13), y); }; /* a row's number every six hours, on one line at the top of the row, with its arrow beside it */
  const fillTo = P.dark ? 'rgba(197,224,232,.24)' : 'rgba(27,74,53,.18)', band = P.dark ? 'rgba(241,235,218,.16)' : 'rgba(27,74,53,.12)'; /* working green, thinned */
  for (const row of lay.rows) { const y0 = row.y, h = row.h;
    c.strokeStyle = rule; c.lineWidth = 1; c.beginPath(); c.moveTo(0, y0 + h + 3.5); c.lineTo(Wd, y0 + h + 3.5); c.stroke();
    const yN = y0 + 15, pt = y0 + 21;
    if (row.k === 'wind') { const top = Math.max(20, Math.ceil(Math.max(...r.wind.map(v => v || 0), ...(r.gust || []).map(v => v || 0)) / 10) * 10), pb = y0 + h - 6, Y = v => pb - Math.min(1, v / top) * (pb - pt);
      if (r.gust) for (const g of runs(r.wind)) { const gg = g.filter(i => r.gust[i] != null); if (gg.length < 2) continue; c.fillStyle = band; c.beginPath(); gg.forEach((i, n) => n ? c.lineTo(X(T[i]), Y(Math.max(r.gust[i], r.wind[i]))) : c.moveTo(X(T[i]), Y(Math.max(r.gust[i], r.wind[i])))); for (let n = gg.length - 1; n >= 0; n--) c.lineTo(X(T[gg[n]]), Y(r.wind[gg[n]])); c.closePath(); c.fill(); }
      line(r.wind, Y, 2); for (const t of marks) { const v = at(r.wind, t), gi = wxNear(r, t), gv = gi >= 0 && Math.abs(T[gi] - t) < 18e5 ? wxGu(r, gi) : null, d = at(r.dir, t); if (v != null) num(t, Math.round(v) + (gv != null ? '/' + Math.round(gv) : ''), yN, d != null ? d + 180 : null); } strip(r.wind, y0 + h - 4, v => v / TOP.wind); }
    else if (row.k === 'wave') { const top = Math.max(4, Math.ceil(Math.max(...r.wave.map(v => v || 0)) / 2) * 2), pb = y0 + h - 6, Y = v => pb - Math.min(1, v / top) * (pb - pt);
      for (const g of runs(r.wave)) { c.fillStyle = fillTo; c.beginPath(); c.moveTo(X(T[g[0]]), pb); g.forEach(i => c.lineTo(X(T[i]), Y(r.wave[i]))); c.lineTo(X(T[g[g.length - 1]]), pb); c.closePath(); c.fill(); } line(r.wave, Y, 1.5);
      for (const t of marks) { const v = at(r.wave, t), p = at(r.per, t), d = at(r.wdir, t); if (v != null) num(t, v.toFixed(1) + (p != null ? ' ' + p + 's' : ''), yN, d != null ? d + 180 : null); } strip(r.wave, y0 + h - 4, v => v / TOP.wave); }
    else if (row.k === 'tide') { const u = r.turns.filter(x => x.v != null), vals = u.map(x => x.v), lo = Math.min(...vals), hi = Math.max(...vals), tt = y0 + 21, tb = y0 + h - 19, Y = v => tb - (hi > lo ? (v - lo) / (hi - lo) : .5) * (tb - tt), pts = [];
      for (let x = 0; x <= Wd - 2 * WXPAD; x += 2) { const v = wxTide(r, T0 + x / WXPH * 36e5).h; pts.push(v == null ? null : [x + WXPAD, Y(v)]); }
      let seg = []; const flush = () => { if (seg.length > 1) { c.fillStyle = fillTo; c.beginPath(); c.moveTo(seg[0][0], y0 + h); seg.forEach(q => c.lineTo(q[0], q[1])); c.lineTo(seg[seg.length - 1][0], y0 + h); c.closePath(); c.fill(); c.strokeStyle = ink; c.lineWidth = 1.5; c.beginPath(); seg.forEach((q, n) => n ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); } seg = []; }; for (const q of pts) { if (q) seg.push(q); else flush(); } flush();
      for (const x of (r.turns || [])) { if (x.at < T0 || x.at > T1) continue; const v = x.v != null ? x.v : wxTide(r, x.at).h; if (v == null) continue; const px = X(x.at), py = Y(v), up = x.k === 'high'; c.fillStyle = ink; c.fillRect(px - 2, py - 2, 4, 4); c.font = '500 15px ' + FONT_DATA; c.textAlign = 'center'; c.fillStyle = ink; say(wxClk(x.at) + (x.v != null ? ' ' + x.v.toFixed(1) : ''), px, up ? py - 6 : py + 16); } } /* each high and low: its time and, when it is NOAA's, its height, on one line above a high and below a low */
    else if (row.k === 'cur') { const top = Math.max(1, Math.ceil(Math.max(...r.cur.map(v => v || 0)))), pb = y0 + h - 6, Y = v => pb - Math.min(1, v / top) * (pb - pt); line(r.cur, Y, 2);
      for (const t of marks) { const v = at(r.cur, t), d = at(r.cdir, t); if (v != null) num(t, v.toFixed(1), yN, d != null && v >= .05 ? d : null); } strip(r.cur, y0 + h - 4, v => Math.sqrt(v / TOP.cur)); }
    else if (row.k === 'air') { const vals = r.air.filter(v => v != null), lo = Math.min(...vals), hi = Math.max(...vals), Y = v => y0 + h - 3 - (hi > lo ? (v - lo) / (hi - lo) : .5) * (h - 24); line(r.air, Y, 1.5); for (const t of marks) { const v = at(r.air, t); if (v != null) label(v + '°', X(t), yN, 1); } }
    else if (row.k === 'rain') { const top = Math.max(.1, ...r.rain.map(v => v || 0)); c.fillStyle = soft; for (let i = 0; i < T.length; i++) if (r.rain[i] > 0) { const bh = Math.max(2, r.rain[i] / top * (h - 20)); c.fillRect(X(T[i]) - (WXPH - 2) / 2, y0 + h - bh, WXPH - 2, bh); } const k = r.rain.indexOf(Math.max(...r.rain.map(v => v || 0))); if (k >= 0) label(r.rain[k].toFixed(2), X(T[k]), yN, 1); } }
}
/* everything that follows the selected time: its words at the top, the boxes, the pressed day, and the table when it is open */
function wxShow() {
  const r = wxR, el = $('wxBody'); if (!r || !el.querySelector('#wxWhen')) return; const follow = wxSelT == null, T0 = r.T[0], T1 = r.T[r.T.length - 1], t = Math.min(T1, Math.max(T0, follow ? Date.now() : wxSelT)), dk = wxDayKey(t), txt = follow ? 'Now · ' + wxFmtN(t) : wxFmtL(t);
  $('wxWhen').textContent = follow ? clock(t) : wxFmtT(t); $('wxWhen').setAttribute('aria-label', txt); $('wxBoxes').innerHTML = wxCmp2 ? wxCmpRows(t) : wxBoxes(r, t); const nb = $('wxNow'); if (nb) nb.disabled = follow;
  { const i = wxNear(r, t), A = a => a && i >= 0 && a[i] != null ? a[i] : null, w = A(r.wind), g = wxGu(r, i), d = A(r.dir), wv = A(r.wave); if (wxCmp2) { if (panel === 'wxP') wxHead('Two places compared'); } else if (panel === 'wxP' && (w != null || wv != null)) wxHead([w != null ? Math.round(w) + ' kt' + (d != null ? ' ' + L.compass(d) : '') + (g != null ? ', gust ' + Math.round(g) : '') : '', wv != null ? wv.toFixed(1) + ' ft' : ''].filter(Boolean).join(' \u00b7 ')); } /* the strip gives the wind and waves at the selected time; the place is in the chooser under it, once */
  const sl = $('wxSl'); if (sl) { sl.setAttribute('aria-valuetext', txt); sl.setAttribute('aria-valuenow', String(Math.round((t - T0) / 36e5))); sl.querySelector('.wxth').style.left = ((t - T0) / (T1 - T0) * 100).toFixed(2) + '%'; for (const d of sl.querySelectorAll('[data-d]')) d.classList.toggle('on', +d.dataset.d === dk); } /* the one day that is marked is the day of the selected time, wherever it was chosen */
  const tb = $('wxTab'); if (tb && tb.open && tb.dataset.d !== String(dk)) wxTable(t);
}
function wxGo(t, keep) { wxSelT = t; const r = wxR, sc = $('wxSc'); if (r && sc && !keep) { const x = (Math.min(r.T[r.T.length - 1], Math.max(r.T[0], t == null ? Date.now() : t)) - r.T[0]) / 36e5 * WXPH; sc.dataset.to = String(Math.round(x)); sc.scrollLeft = x; } wxShow(); }
function wxTable(t) {
  const r = wxR, tb = $('wxTab'); if (!r || !tb) return; const dk = wxDayKey(t), ix = r.T.map((x, i) => i).filter(i => wxDayKey(r.T[i]) === dk), c = v => v == null ? '' : v, cols = [['Wind kt', i => r.wind[i] == null ? '' : Math.round(r.wind[i]) + (r.dir[i] != null ? ' ' + L.compass(r.dir[i]) : '')], ['Gusts', i => wxGu(r, i) != null ? Math.round(r.gust[i]) : ''], ['Waves ft', i => c(r.wave[i])], ['Period s', i => r.per ? c(r.per[i]) : ''], ['Tide ft', i => { const h = wxTide(r, r.T[i]).h; return h == null ? '' : h.toFixed(1); }], ['Current kt', i => r.cur && r.cur[i] != null ? r.cur[i] + (r.cdir[i] != null ? ' ' + L.compass(r.cdir[i]) : '') : ''], ['Water °F', i => c(r.sst[i])], ['Air °F', i => r.air ? c(r.air[i]) : ''], ['inHg', i => r.pres && r.pres[i] != null ? r.pres[i].toFixed(2) : ''], ['Rain in', i => r.rain && r.rain[i] != null ? r.rain[i].toFixed(2) : '']].filter(x => ix.some(i => x[1](i) !== ''));
  tb.dataset.d = String(dk); tb.querySelector('div').innerHTML = `<table class="fct"><caption>${esc(fmt({weekday: 'long', month: 'short', day: 'numeric'})(t))}</caption><tr><th scope="col">Time</th>${cols.map(x => `<th scope="col">${x[0]}</th>`).join('')}</tr>${ix.map(i => `<tr><th scope="row">${wxFmtH(r.T[i])}</th>${cols.map(x => `<td>${x[1](i)}</td>`).join('')}</tr>`).join('')}</table>`;
}
function drawWx() {
  const el = $('wxBody'); if (!el || panel !== 'wxP') return; const ps = wxPlaces(), p = wxPlace(), now = Date.now(); if (!p) { el.innerHTML = '<p>Open the map first.</p>'; return; }
  wxHead(p.n); const k = wxKey(p), kept = wxKeep.find(x => x.k === k), sr = p.k[0] === 's' && spotData && spotData.rows[p.k.slice(1)], d = kept || (sr ? {at: spotData.at, r: sr} : null), live = d && d.r && d.r.T && d.r.T.length > 1 && d.r.T[d.r.T.length - 1] > now ? d.r : null, r = live || {T: [now, now + 36e5]};
  const say = wxBusy === k ? 'Getting the forecast' : wxErr ? wxErr : live ? 'Fetched ' + clock(d.at) + ' ' + day(d.at) + (now - d.at > 108e5 ? ', so it may be out of date' : '') + (navigator.onLine ? '' : '. No service: this is the kept forecast') : d ? 'The kept forecast for this place has run out. It needs service to update.' : navigator.onLine ? 'No forecast yet' : 'No forecast is kept for this place. It needs service the first time.';
  wxR = r; wxLayout = live ? wxRows(r) : {rows: [], H: 0}; if (live && wxHold != null) { wxSelT = wxHold; wxHold = null; } if (wxSelT != null && (wxSelT < r.T[0] || wxSelT > r.T[r.T.length - 1])) wxSelT = null;
  const days = []; if (live) for (const t of r.T) { const dk = wxDayKey(t); if (!days.length || days[days.length - 1][0] !== dk) days.push([dk, t]); } wxDays = days;
  const T0 = r.T[0], T1 = r.T[r.T.length - 1], span = T1 - T0, again = !live && !wxBusy && navigator.onLine && (wxErr || !d);
  const sld = live ? `<div class="wxsl" id="wxSl" role="slider" tabindex="0" aria-label="Forecast time, by day and hour" aria-valuemin="0" aria-valuemax="${Math.round(span / 36e5)}">${days.map((x, n) => { const a = Math.max(T0, x[1]), b = n < days.length - 1 ? days[n + 1][1] : T1; return `<span data-d="${x[0]}"${b - a < 10 * 36e5 ? ' class="nar"' : ''} style="left:${((a - T0) / span * 100).toFixed(2)}%;width:${((b - a) / span * 100).toFixed(2)}%"><b>${esc(wxFmtW(x[1]))}</b>${new Date(x[1]).getDate()}</span>`; }).join('')}<i class="wxth"></i></div>` : '';
  const p2 = wxPlace2(), k2 = p2 && wxKey(p2), kept2 = p2 && wxKeep.find(x => x.k === k2), sr2 = p2 && p2.k[0] === 's' && spotData && spotData.rows[p2.k.slice(1)], d2 = kept2 || (sr2 ? {at: spotData.at, r: sr2} : null); wxR2 = d2 && d2.r && d2.r.T && d2.r.T.length > 1 && d2.r.T[d2.r.T.length - 1] > now ? d2.r : null; document.documentElement.classList.toggle('wx2', wxCmp2);
  if (wxCmp2) { const opt = (list, cur, first) => first + list.map(x => `<option value="${esc(x.k)}"${cur && x.k === cur.k ? ' selected' : ''}>${esc(x.n)}</option>`).join(''); /* two places: each column is headed by its own chooser; the time, the slider and the readings are shared */
    el.innerHTML = `<div class="wxh wxh2"><b id="wxWhen" aria-live="polite"></b>${live ? '<button type="button" id="wxNow" data-wx="now">Now</button>' : ''}<button type="button" id="wxEnd" data-a="wxc2end">End comparison</button></div>
${sld}
<div class="wc2 wc2h"><span></span><select id="wxPlace" aria-label="First place">${opt(ps.filter(x => x.k !== 'pt2' && (!p2 || x.k !== p2.k)), p, '')}</select><select id="wxPlace2" aria-label="Second place">${opt(ps.filter(x => x.k !== p.k), p2, p2 ? '' : '<option value="" selected>Tap the map</option>')}</select></div>
<div class="wc2" id="wxBoxes" role="group" aria-label="The two forecasts at the selected time"></div>
<p class="wxs${!again && /^Fetched/.test(say) && !/out of date|No service/.test(say) ? ' wxq' : ''}"><span role="status">${wxBusy === k ? tide('wx') : ''}${esc(say)}</span></p>
<p class="fine wxf">Model forecasts, not where fish will bite. A tap on the map changes the second place.</p>`; }
  else el.innerHTML = `<div class="wxh"><select id="wxPlace" aria-label="Forecast for">${ps.filter(x => x.k !== 'pt2').map(x => `<option value="${esc(x.k)}"${x.k === p.k ? ' selected' : ''}>${esc(x.n)}</option>`).join('')}</select><b id="wxWhen" aria-live="polite"></b>${live ? '<button type="button" id="wxNow" data-wx="now">Now</button>' : ''}</div>
${sld}
<div class="wxb" id="wxBoxes"></div>
${live ? `<div class="wxtl"><div class="wxsc" id="wxSc"><div class="wxin"><canvas id="wxCv"></canvas></div></div><i class="wxm"></i>${wxLayout.rows.map(x => `<span class="wxn" style="top:${x.y}px">${x.n}</span>`).join('')}</div>` : ''}
<p class="wxs"><span role="status">${wxBusy === k ? tide('wx', live ? '' : 'm') : ''}${esc(say)}</span></p>
${live ? '<details class="wxtb" id="wxTab"><summary>Table</summary><div class="scroll"></div></details>' : ''}
<button type="button" class="wxrow" data-a="wxc2"><span>Compare forecasts</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><button type="button" class="wxrow" data-a="wxcmp"><span>Forecast models</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><div id="wxCmp"></div>
<p class="fine wxf">Model forecasts, not where fish will bite. ${live && r.tideAt ? 'Tide: NOAA\'s highs and lows at ' + esc(wxStn(r.tideAt.n)) + ', ' + (r.tideAt.nm < 1 ? 'under 1 nm' : Math.round(r.tideAt.nm) + ' nm') + ' away; the curve between them is an estimate.' : ''}</p>`;
  if (!live) { $('wxWhen').textContent = fmt({weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric'})(now); $('wxBoxes').innerHTML = wxCmp2 ? wxCmpRows(now) : wxBoxes({T: []}, now); if (wxCmp2 && panel === 'wxP') wxHead('Two places compared'); }
  else { wxDraw(); const sc = $('wxSc'), sl = $('wxSl'), hr = t => Math.min(T1, Math.max(T0, t)); let raf = 0, down = null, sd = null;
    /* the timeline: slid sideways it changes the time; pressed, the time pressed comes under the marker. It takes no focus and moves nothing else: the sheet stays where it is */
    if (sc) sc.addEventListener('scroll', () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const x = sc.scrollLeft; const to = sc.dataset.to; delete sc.dataset.to; if (to != null && Math.abs(x - +to) < 1.5) return; /* the panel's own move, not a scrub */ const R = wxR; if (!R) return; wxGo(Math.min(R.T[R.T.length - 1], R.T[0] + Math.round(x / WXPH) * 36e5), 1); }); }, {passive: true});
    if (sc) sc.addEventListener('pointerdown', e => { down = [e.clientX, sc.scrollLeft, e.clientY]; }); if (sc) sc.addEventListener('click', e => { if (!down || Math.abs(e.clientX - down[0]) > 6 || Math.abs(e.clientY - down[2]) > 6 || Math.abs(sc.scrollLeft - down[1]) > 6) return; const b = sc.getBoundingClientRect(); wxGo(hr(T0 + Math.round((sc.scrollLeft + e.clientX - b.left - b.width / 2) / WXPH) * 36e5)); });
    /* the slider: the whole forecast across its width, a day to each cell. Drag along it, press a place on it, or use the arrow keys (an hour), Page Up and Page Down (a day), Home (now) and End. A finger that moves up or down is scrolling the sheet, not the slider */
    const at = e => { const b = sl.getBoundingClientRect(); wxGo(hr(T0 + Math.round(Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)) * span / 36e5) * 36e5)); };
    sl.addEventListener('pointerdown', e => { if (e.button > 0) return; sd = {x: e.clientX, on: e.pointerType === 'mouse'}; try { sl.setPointerCapture(e.pointerId); } catch (_) {} if (sd.on) at(e); });
    sl.addEventListener('pointermove', e => { if (!sd) return; if (!sd.on) { if (Math.abs(e.clientX - sd.x) < 5) return; sd.on = true; } at(e); });
    sl.addEventListener('pointerup', e => { if (!sd) return; sd = null; at(e); }); sl.addEventListener('pointercancel', () => { sd = null; });
    sl.addEventListener('keydown', e => { const cur = wxSelT == null ? Math.round(Date.now() / 36e5) * 36e5 : wxSelT, st = {ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -24, PageUp: 24}[e.key]; if (e.key === 'Home') { e.preventDefault(); wxGo(null); } else if (e.key === 'End') { e.preventDefault(); wxGo(T1); } else if (st) { e.preventDefault(); wxGo(hr(cur + st * 36e5)); } });
    wxGo(wxSelT); }
  if (!wxRO && window.ResizeObserver) { wxRO = new ResizeObserver(() => { const b = $('wxBody'), h = b.closest('.shb').clientHeight; /* the part of the panel that shows, not the whole of what it holds */ const sc = $('wxSc'); if (sc && wxR && sc.dataset.w !== String(sc.clientWidth)) { sc.dataset.w = String(sc.clientWidth); wxGo(wxSelT); } }); wxRO.observe(el.closest('.shb')); }
}
/* The forecast keeps itself up to date: there is no button for it. Whenever the Weather panel is opened, its place is changed, the app comes back to the front or service comes back, the kept forecast is shown at once and, if it is more than an hour old (the models are not run more often than that), a new one is fetched and takes its place, at the selected time. Only the place that is showing is asked for, and nothing is asked for while the panel is shut. */
function wxFresh() { if (panel !== 'wxP' || !navigator.onLine || document.hidden) return; for (const p of [wxPlace(), wxPlace2()]) { if (!p) continue; const kept = wxKeep.find(x => x.k === wxKey(p)); if (!kept || Date.now() - kept.at > 36e5) { wxGet(p); return; } if (kept.r && kept.r.tideNo === 2 && !wxTideBusy.has(kept.r)) { const a = wxTideTry.get(kept.k); if (!a || Date.now() - a[1] > 3e5) { wxTideTry.delete(kept.k); wxTideGet(p, kept.k, kept.r); } } /* NOAA did not answer for the tide last time: asked again now, quietly */ } } /* one place at a time; while two are compared the second follows the first */
const wxCmpOn = () => { wxCmp2 = true; wxPt2 = null; wxSel2 = fix && Date.now() - fix.t < 6e5 && wxSel !== 'me' && (wxPlace() || {}).k !== 'me' ? 'me' : ''; wxErr = ''; }, wxCmpOff = () => { wxCmp2 = false; wxSel2 = ''; wxPt2 = wxR2 = null; document.documentElement.classList.remove('wx2'); }; /* the second place starts as where the boat is, when that is known and is not the first place; otherwise it waits for a tap on the map or a choice from the list */
function wxOpen() { wxSelT = wxHold = null; drawWx(); wxFresh(); if (W) paint(); }
/* with Weather open, a tap on the map is the place the forecast is for: the sheet stays as it is, the selected time is kept, and a ring on the map marks the point. One forecast is asked for per new point */
function wxHead(fact) { const p = wxPlace(), n = p && p.k === 'pt' && p.open ? 'Weather at ' + wxDm(p.lat, 1) + ' ' + wxDm(p.lon, 0) : 'Weather', h = $('wxP').querySelector('.shh h2'); sheetSay('wxP', n, fact); if (h && h.textContent !== n) h.textContent = n; } /* the chooser has no room for coordinates, so a tapped point's are written out in the heading */
const wxDm = (v, lat) => { const a = Math.abs(v); let d = Math.floor(a), m = Math.round((a - d) * 600) / 10; if (m >= 60) { d++; m = 0; } return d + '\u00b0' + m.toFixed(1) + '\u2032' + (lat ? (v < 0 ? 'S' : 'N') : (v < 0 ? 'W' : 'E')); }; /* short coordinates for the place chooser, to a tenth of a minute, far finer than the forecast models */
function wxAt(q) { const own = q.mine && spots().find(x => x.lat === q.lat && x.lon === q.lon); if (wxCmp2) { const a = wxPlace(), k = own ? 's' + spotKey(own) : 'pt2'; if (a && k === a.k) return; if (own) wxPt2 = null; else wxPt2 = {k: 'pt2', n: String(q.name || 'Second point'), lat: q.lat, lon: q.lon, open: !q.name}; wxSel2 = k; } /* while two places are compared a tap on the map is the second place */ else if (own) { wxPt = null; wxSel = 's' + spotKey(own); } else { wxPt = {k: 'pt', n: String(q.name || 'Tapped point'), lat: q.lat, lon: q.lon, open: !q.name}; wxSel = 'pt'; } wxErr = ''; wxHold = wxSelT; drawWx(); wxFresh(); if (W) paint(); } /* a tap on one of the angler's own spots chooses that spot in the list; anything else is the tapped point */
document.addEventListener('visibilitychange', () => { if (!document.hidden && panel === 'wxP') { drawWx(); wxFresh(); } }); window.addEventListener('online', () => { if (panel === 'wxP') { drawWx(); wxFresh(); } }); window.addEventListener('offline', () => { if (panel === 'wxP') drawWx(); });
$('wxBody').addEventListener('change', e => { if (e.target.id === 'wxPlace') { wxSel = e.target.value; wxErr = ''; wxOpen(); } else if (e.target.id === 'wxPlace2') { wxSel2 = e.target.value; if (wxSel2 !== 'pt2') wxPt2 = null; wxErr = ''; wxHold = wxSelT; drawWx(); wxFresh(); if (W) paint(); } });
$('wxBody').addEventListener('click', e => { const b = e.target.closest('[data-wx]'); if (b && wxR) wxGo(null); }); /* Now: back to the present hour, which the panel then follows */
$('wxBody').addEventListener('toggle', e => { if (e.target.id === 'wxTab' && e.target.open && wxR) wxTable(wxSelT == null ? Date.now() : wxSelT); }, true);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (panel === 'wxP' && wxR) setTimeout(wxDraw, 50); });
let spotsDrawn = '';
function drawSpots() { /* the cards are a lot of page to rebuild, so only when a spot, the forecast or the clock (every 10 minutes) has changed */
  const sp = spots().slice(0, 40), d = spotData, now = Date.now(), key = [rev, items.size, d && d.at, spotBusy, navigator.onLine, Math.floor(now / 6e5)].join(); if (key !== spotsDrawn) { spotsDrawn = key; buildSpots(); }
  if (sp.length && !spotBusy && navigator.onLine && !PREVIEW && Date.now() > spotHold && (!d || now - d.at > 36e5 || sp.some(s => !d.rows[spotKey(s)]))) { spotHold = Date.now() + 6e5; spotFc(); } /* kept fresh by itself, at most once an hour */
}
function spotDlg(la, lo, name) { show(`<h2 id="dlgT">Save a spot</h2><label>Name<input id="sp-n" autocomplete="off" value="${esc(name || '')}"></label><label>Latitude<input id="sp-la" autocomplete="off" value="${la == null ? '' : esc(L.ddm(la, 1))}" placeholder="40° 06.150' N"></label><label>Longitude<input id="sp-lo" autocomplete="off" value="${lo == null ? '' : esc(L.ddm(lo, 0))}" placeholder="74° 01.860' W"></label><p>Degrees and minutes as on your plotter, or decimal degrees. With no letter, north and west are assumed.</p><div class="acts"><button type="button" class="go" data-a="spotput">Save spot</button><button type="button" data-a="close">Cancel</button></div>`); }
/* ---------- wrecks NOAA has charted, the same for everyone who uses the app ---------- */
/* Confidence threshold: only wrecks NOAA found by survey (1), measured a depth on (2) or charts as showing above water (3) are listed. Those with no depth and no survey on record (4) or only reported (5) are most likely not there, so they are left off the map and out of the place picker. */
let WRECKS = []; const WRECK_OK = 3, wrecksOn = () => !cfg().nowrecks && cam.s > 500;
/* How NOAA knows of a wreck rides in the fifth value: source year times 10, plus 1 found by survey, 2 depth measured, 3 shows above water, 4 no depth and no survey on record, 5 marked reported. 4 and 5 may not be there. */
const wreckQ = w => (w[4] || 0) % 10, wreckYr = w => Math.floor((w[4] || 0) / 10);
const wreckSay = (q, y) => q === 1 ? 'Found by a NOAA survey' + (y ? ' (' + y + ')' : '') : q === 2 ? 'NOAA has a measured depth for it' : q === 3 ? 'Charted as showing above water' : q === 5 ? 'Not confirmed: NOAA marks it as reported' + (y ? ' (source dated ' + y + ')' : '') + ', never surveyed. It may not be there' : q === 4 ? 'Not confirmed: charted with no depth and no survey on record' + (y ? ' (source dated ' + y + ')' : '') + '. It may not be there' : '';
/* ---------- New Jersey artificial reefs: each reef site's outline and every deployment in it, published by the state (reefs.js) ---------- */
let REEFS = {types: [], str: [], sites: []}, REEFK = []; const reefsOn = () => !cfg().noreefs && cam.s > 60;
const wreckMark = (p, x, y, z) => { p.moveTo(x - 7 * z, y); p.lineTo(x + 7 * z, y); for (const k of [-4, 0, 4]) { p.moveTo(x + k * z, y - (k ? 3 : 4.5) * z); p.lineTo(x + k * z, y + (k ? 3 : 4.5) * z); } }; /* the chart symbol for a wreck: a hull line with three cross strokes. p: the canvas or a path */
/* What is on the bottom gets its own mark, all white with a navy edge: the hull line for a wreck or a ship sunk as a reef, a boulder for rock and rock piles, a square for other reef material (concrete, modules, cars, tires, steel), a triangle for an obstruction NOAA does not describe, three stones for foul ground. p: the canvas or a path. */
const rockMark = (p, x, y, z) => { p.moveTo(x - 5.5 * z, y + 3.5 * z); p.lineTo(x - 4.5 * z, y - 1 * z); p.lineTo(x - 1.5 * z, y - 4 * z); p.lineTo(x + 2.5 * z, y - 3.5 * z); p.lineTo(x + 5.5 * z, y + .5 * z); p.lineTo(x + 4.5 * z, y + 3.5 * z); p.closePath(); };
const pieceMark = (p, x, y, z) => { p.rect(x - 3.6 * z, y - 3.6 * z, 7.2 * z, 7.2 * z); };
const obMark = (p, x, y, z) => { p.moveTo(x, y - 5 * z); p.lineTo(x + 5 * z, y + 4 * z); p.lineTo(x - 5 * z, y + 4 * z); p.closePath(); };
const foulMark = (p, x, y, z) => { for (const [a, b] of [[-3, 2.6], [3, 2.6], [0, -2.6]]) { p.moveTo(x + (a + 2.3) * z, y + b * z); p.arc(x + a * z, y + b * z, 2.3 * z, 0, 7); } }; /* three stones: rubble or foul bottom */
const MAPKEY = (() => { const svg = (d, line) => `<svg viewBox="-9 -9 18 18" aria-hidden="true">${line ? `<path class="s" d="${d}"/><path class="s2" d="${d}"/>` : `<path class="f" d="${d}"/>`}</svg>`; /* the same shapes as the marks above, for the key in Map layers */
  return `<div class="mkey"><span>${svg('M-7 0H7M-4-3V3M0-4.5V4.5M4-3V3', 1)}Wreck, or a ship sunk as a reef</span><span>${svg('M-5.5 3.5L-4.5-1L-1.5-4L2.5-3.5L5.5 .5L4.5 3.5Z')}Rock or rock pile</span><span>${svg('M-3.6-3.6H3.6V3.6H-3.6Z')}Other reef material: concrete, modules, cars, tires, steel</span><span>${svg('M0-5L5 4L-5 4Z')}Obstruction NOAA does not describe</span><span>${svg('M-5.3 2.6a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0-4.6 0ZM.7 2.6a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0-4.6 0ZM-2.3-2.6a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0-4.6 0Z')}Foul ground: rubble or debris</span></div>`; })();
const REEFW = {'Dredge rock': 'Rock pile', Rock: 'Rock pile', Ship: 'Wreck sunk as a reef', Concrete: 'Concrete reef pieces', 'Reef ball': 'Reef balls', 'Subway car': 'Subway cars', 'Military vehicle': 'Military vehicle', Tires: 'Tire units', Steel: 'Steel reef pieces', 'Steel cable': 'Steel cable', 'Reef module': 'Reef modules', 'Other material': 'Reef material'}; /* REEFK: 0 rock, 1 other material, 2 ship */
/* ---------- rocks and bottom obstructions charted by NOAA (rocks.js): only those found by survey, with a measured depth, or showing above water ---------- */
let ROCKS = {c: [], n: []}; const rocksOn = () => !cfg().norocks && cam.s > 2500, ROCKW = ['Rock charted by NOAA', 'Obstruction charted by NOAA', 'Foul ground charted by NOAA', 'Fish haven charted by NOAA'];
function rockEach(lo0, lo1, la0, la1, fn) { for (const c of ROCKS.c) { const la = c[0] / 10, lo = c[1] / 10; if (lo + .1 < lo0 || lo > lo1 || la + .1 < la0 || la > la1) continue; const a = c[2]; for (let i = 0; i < a.length; i += 3) fn(la + a[i] / 1e5, lo + a[i + 1] / 1e5, a[i + 2]); } }
const rockName = (la, lo) => { for (const n of ROCKS.n) if (Math.abs(n[0] - la) < 2e-5 && Math.abs(n[1] - lo) < 2e-5) return n[2]; return ''; };
function drawRocks() {
  const x0 = cam.x - W / 2 / cam.s, x1 = cam.x + W / 2 / cam.s, la0 = iy(cam.y + H / 2 / cam.s), la1 = iy(cam.y - H / 2 / cam.s), z = cam.s > 15000 ? .95 : cam.s > 6000 ? .75 : .55, fill = new Path2D();
  rockEach(x0, x1, Math.min(la0, la1), Math.max(la0, la1), (la, lo, v) => { if (lo < x0 || lo > x1) return; const x = X(lo), y = Y(la); if (y < -8 || y > H + 8) return; const k = v & 3; (k === 0 ? rockMark : k === 2 ? foulMark : k === 3 ? pieceMark : obMark)(fill, x, y, z); });
  cx.lineJoin = 'round'; cx.strokeStyle = EDGE; cx.lineWidth = 2.6; cx.stroke(fill); cx.fillStyle = MARK; cx.fill(fill); cx.lineJoin = 'miter';
}
const reefAt = (s, i) => { const t = REEFS.types[s.p[i + 2]], n = REEFS.str[s.p[i + 4]], m = REEFS.str[s.p[i + 5]], y = s.p[i + 3], ft = s.p[i + 6]; return {lat: +(s.la0 + s.p[i] / 1e5).toFixed(5), lon: +(s.lo0 + s.p[i + 1] / 1e5).toFixed(5), ship: REEFK[s.p[i + 2]] === 2, kd: REEFK[s.p[i + 2]], kind: REEFW[t] || 'Reef material', reef: s.n, src: s.src, name: n || t, what: [m && m.toLowerCase() !== (n || t).toLowerCase() ? m : n ? t : '', ft && !/\d'/.test(m) ? ft + ' ft long' : '', y ? 'placed ' + y : '', s.d && s.d[i / 7 * 3] ? (/FWC/.test(s.src || '') ? 'FWC lists it in ' : 'the state list gives ') + s.d[i / 7 * 3] + ' ft' + (s.d[i / 7 * 3 + 1] ? ', standing ' + s.d[i / 7 * 3 + 1] + ' ft off the bottom' : '') : ''].filter(Boolean).join(', ')}; }; /* s.src and s.d: reefs from a state list of single deployments (Florida), which gives depth and relief but no outline or chart */
const inRing = (r, la, lo) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i] > la) !== (r[j] > la) && lo < (r[j + 1] - r[i + 1]) * (la - r[i]) / (r[j] - r[i]) + r[i + 1]) c = !c; return c; }; /* r: latitude, longitude, latitude, longitude ... */
const reefSite = (la, lo) => REEFS.sites.find(s => la >= s.box[0] && la <= s.box[1] && lo >= s.box[2] && lo <= s.box[3] && inRing(s.ring, la, lo));
function drawReefs() { /* the site as a dashed outline; zoomed in, each deployment: a boulder for rock, the wreck mark for a ship, a square for anything else */
  const x0 = cam.x - W / 2 / cam.s, x1 = cam.x + W / 2 / cam.s, la0 = iy(cam.y - H / 2 / cam.s), la1 = iy(cam.y + H / 2 / cam.s), pts = cam.s > 4000, r = cam.s > 15000 ? .8 : .55, dots = new Path2D(), marks = new Path2D();
  cx.setLineDash([5, 4]); cx.beginPath();
  for (const s of REEFS.sites) { if (s.box[3] < x0 || s.box[2] > x1 || s.box[1] < la0 || s.box[0] > la1) continue;
    for (let i = 0; i < s.ring.length; i += 2) i ? cx.lineTo(X(s.ring[i + 1]), Y(s.ring[i])) : cx.moveTo(X(s.ring[i + 1]), Y(s.ring[i])); cx.closePath(); if (!pts) { if (!s.ring.length && cam.s > 250) { const x = X((s.box[2] + s.box[3]) / 2), y = Y((s.box[0] + s.box[1]) / 2); dots.rect(x - 2, y - 2, 4, 4); } continue; } /* a reef with no charted outline shows as one small square until its pieces can be told apart */
    for (let i = 0; i < s.p.length; i += 7) { const lo = s.lo0 + s.p[i + 1] / 1e5; if (lo < x0 || lo > x1) continue; const x = X(lo), y = Y(s.la0 + s.p[i] / 1e5), t = s.p[i + 2]; if (y < -8 || y > H + 8) continue;
      const k = REEFK[t]; if (k === 0) rockMark(dots, x, y, r); else if (k === 2) wreckMark(marks, x, y, 1); else pieceMark(dots, x, y, r); } }
  cx.strokeStyle = EDGE; cx.lineWidth = 3.4; cx.stroke(); cx.strokeStyle = MARK; cx.lineWidth = 1.6; cx.stroke(); cx.setLineDash([]);
  cx.lineJoin = 'round'; cx.strokeStyle = EDGE; cx.lineWidth = 2.4; cx.stroke(dots); cx.fillStyle = MARK; cx.fill(dots); cx.lineJoin = 'miter';
  cx.lineCap = 'round'; cx.lineWidth = 4.5; cx.stroke(marks); cx.strokeStyle = MARK; cx.lineWidth = 1.7; cx.stroke(marks); cx.lineCap = 'butt';
}
function reefNames(label) { /* the site's name while it is small on screen; zoomed right in, the names of ships and memorial reefs */
  const x0 = cam.x - W / 2 / cam.s, x1 = cam.x + W / 2 / cam.s, la0 = iy(cam.y - H / 2 / cam.s), la1 = iy(cam.y + H / 2 / cam.s);
  for (const s of REEFS.sites) { if (s.box[3] < x0 || s.box[2] > x1 || s.box[1] < la0 || s.box[0] > la1) continue;
    if (cam.s > (s.src ? 900 : 150) && cam.s <= 9000 && s.l !== '') label(s.l || s.n + ' Reef', (s.box[0] + s.box[1]) / 2, (s.box[2] + s.box[3]) / 2);
    if (cam.s > 9000) { let n = 0; for (let i = 0; i < s.p.length && n < 40; i += 7) { if (!s.p[i + 4]) continue; const la = s.la0 + s.p[i] / 1e5, lo = s.lo0 + s.p[i + 1] / 1e5; if (lo < x0 || lo > x1 || la < la0 || la > la1) continue; n++; label(REEFS.str[s.p[i + 4]], la, lo); } } }
}
/* ---------- saved areas ---------- */
const areas = () => { if (!areaList) { try { areaList = JSON.parse(localStorage.getItem('areas')) || []; } catch (_) { areaList = []; } } return areaList; }, areasPut = a => { areaList = a; localStorage.setItem('areas', JSON.stringify(a)); };
function drawAreas() { /* a dashed box round each saved area, while it is neither tiny nor bigger than the screen */
  for (const a of areas()) { if (a.sector) continue; const x = X(a.box.x0), y = H / 2 + (cam.y - a.box.y1) * cam.s, w = (a.box.x1 - a.box.x0) * cam.s, h = (a.box.y1 - a.box.y0) * cam.s; if (w < 30 || x < -4 && y < -4 && x + w > W + 4 && y + h > H + 4) continue; cx.save(); cx.setLineDash([6, 5]); cx.lineWidth = 1.5; cx.strokeStyle = pal.mag; cx.strokeRect(x, y, w, h); cx.restore(); } }
const areaTiles = a => { const out = []; for (const b of a.kinds) for (let k = a.k0; k <= a.k1; k++) { const D = TILE / 2 ** k; for (let i = Math.floor(a.box.x0 / D); i <= Math.floor(a.box.x1 / D); i++) for (let j = Math.floor(a.box.y0 / D); j <= Math.floor(a.box.y1 / D); j++) out.push([b, k, i, j]); } return out; };
const areaKeys = a => a.keys || areaTiles(a).map(t => tkey(...t));
/* Sectors: a stretch of coast saved in one go, so nobody has to download the whole Atlantic. Each runs from the back bays out past the canyons or the offshore banks, so every charted wreck in it is covered. Detail is graded by depth: all the water to a middling zoom (step 11), water under 600 ft a step closer, and water under 130 ft (bays, inlets, the beach and the inshore lumps) to a close zoom. Only depths are saved (contours and the depth readout): they are small and never hang. deep: for a step, the deepest water worth keeping at it, in tenths of a meter. p is the outline as latitude, longitude pairs. */
/* reg: the region a sector is listed under. A new region's sectors (each data file's meta lists suggested ones) are added here in the same shape. */
const SECTORS = [
  {id: 'njss', reg: 'nynj', name: 'New Jersey and Long Island south shore', say: 'Cape May to Montauk, from the back bays out past the canyons.', mb: 35, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [38.3, -75.1, 38.3, -71.0, 41.15, -71.0, 41.15, -71.8, 41.0, -72.0, 40.88, -72.6, 40.82, -73.4, 40.74, -73.75, 40.8, -73.9, 40.8, -75.1]},
  {id: 'liscc', reg: 'newengland', name: 'Long Island Sound to Cape Cod', say: 'The Sound, Block Island, Narragansett and Buzzards Bays, the Vineyard, Nantucket and Cape Cod Bay, out past the canyons.', mb: 40, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [40.78, -73.95, 41.5, -73.95, 41.95, -71.6, 41.95, -71.0, 42.1, -70.75, 42.1, -69.3, 39.6, -69.0, 39.6, -71.0, 41.05, -71.0, 41.05, -71.85, 41.0, -72.0, 40.88, -72.6, 40.82, -73.4, 40.74, -73.75]},
  {id: 'gom', reg: 'newengland', name: 'Gulf of Maine', say: 'Boston to Eastport: Stellwagen, Jeffreys Ledge, Cashes Ledge and the Maine coast.', mb: 50, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [42.1, -71.3, 42.1, -68.4, 43.4, -66.9, 44.95, -66.9, 45.2, -67.2, 45.0, -67.6, 44.75, -68.9, 44.1, -70.0, 43.2, -71.0, 42.5, -71.3]},
  {id: 'flpan', reg: 'flgulf', name: 'Florida Panhandle and Big Bend', say: 'Pensacola to Crystal River: Destin, Panama City, Apalachicola, Steinhatchee and Cedar Key, out to the shelf edge.', mb: 25, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [30.8, -87.75, 29.45, -87.75, 29.0, -86.6, 28.85, -85.6, 28.85, -82.55, 29.3, -82.7, 29.75, -83.2, 30.25, -83.9, 30.25, -84.6, 29.95, -85.0, 30.0, -85.35, 30.55, -85.9, 30.8, -86.6]},
  {id: 'fltb', reg: 'flgulf', name: 'Tampa Bay to Naples', say: 'Crystal River to Marco Island: Tampa Bay, Sarasota, Boca Grande and Charlotte Harbor, out past the Middle Grounds.', mb: 22, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [28.9, -85.3, 28.9, -82.55, 28.3, -82.6, 28.05, -82.35, 27.15, -82.35, 27.05, -81.95, 26.5, -81.75, 25.95, -81.65, 25.95, -84.4, 27.0, -84.9]},
  {id: 'flkeys', reg: 'flgulf', name: 'Ten Thousand Islands, Florida Bay and the Keys', say: 'Marco Island to Key West and the Dry Tortugas, with Florida Bay and the reef line.', mb: 13, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [26.0, -83.3, 26.0, -81.55, 25.7, -81.1, 25.3, -80.75, 25.35, -80.2, 24.85, -80.2, 24.3, -81.0, 24.3, -83.3]},
  {id: 'debay', reg: 'midatl', name: 'Delaware Bay and coast', say: 'The Delaware side of the bay, Lewes, Indian River Inlet and the state reef sites out to Del-Jersey-Land.', mb: 9, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [38.4, -75.65, 38.4, -74.4, 39.5, -74.4, 39.5, -75.65]},
  {id: 'ocmd', reg: 'midatl', name: 'Ocean City to Chincoteague', say: 'Ocean City, Assateague and Chincoteague, the shoals and reef sites, out to Baltimore and Wilmington Canyons.', mb: 10, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [37.6, -75.75, 37.6, -73.3, 38.55, -73.3, 38.55, -75.75]},
  {id: 'upbay', reg: 'midatl', name: 'Upper Chesapeake Bay', say: 'Susquehanna Flats and Baltimore to the Bay Bridge, Kent Island, Eastern Bay and the Choptank.', mb: 11, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [38.5, -76.75, 38.5, -75.75, 39.65, -75.75, 39.65, -76.75]},
  {id: 'midbay', reg: 'midatl', name: 'Middle Bay and the Potomac', say: 'Chesapeake Beach and the Patuxent to Point Lookout and Tangier Sound, and the Potomac up to Washington.', mb: 12, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [37.85, -77.35, 37.85, -75.75, 38.6, -75.75, 38.6, -77.35]},
  {id: 'lowbay', reg: 'midatl', name: 'Lower Bay and Virginia Beach', say: 'The Rappahannock, York and James, Hampton Roads, the Bridge-Tunnel, the Eastern Shore inlets and Virginia Beach, out to Norfolk Canyon.', mb: 24, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [36.55, -77.45, 36.55, -74.4, 37.9, -74.4, 37.9, -77.45]},
  {id: 'ncobx', reg: 'carolinas', name: 'Outer Banks and the sounds', say: 'Virginia line to Cape Lookout: Oregon, Hatteras and Ocracoke Inlets, Albemarle and Pamlico Sounds, out past the shelf edge.', mb: 20, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [34.55, -77.1, 34.55, -74.5, 36.55, -74.5, 36.55, -77.1]},
  {id: 'nccf', reg: 'carolinas', name: 'Cape Lookout to Cape Fear', say: 'Morehead City, Swansboro, Topsail, Wrightsville Beach, Southport and Frying Pan Shoals, out to the shelf edge.', mb: 14, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [33.2, -78.6, 33.2, -76, 34.9, -76, 34.9, -78.6]},
  {id: 'scgs', reg: 'carolinas', name: 'Grand Strand to Charleston', say: 'Little River, Murrells Inlet, Georgetown, Bulls Bay and Charleston, out to the ledges.', mb: 12, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [32.4, -80.2, 32.4, -78.3, 33.95, -78.3, 33.95, -80.2]},
  {id: 'sclow', reg: 'carolinas', name: 'Charleston to Hilton Head', say: 'Stono and Edisto, St. Helena Sound, Beaufort, Port Royal Sound and Hilton Head, out to the offshore reefs.', mb: 10, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [32.03, -81, 32.03, -79.3, 32.95, -79.3, 32.95, -81]},
  {id: 'gacoast', reg: 'gafl', name: 'Georgia coast', say: 'Savannah to St. Marys: the sounds and rivers, and the state reefs out to the snapper banks.', mb: 11, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [30.7, -81.75, 30.7, -80.2, 32.03, -80.2, 32.03, -81.75]},
  {id: 'flne', reg: 'gafl', name: 'Northeast Florida', say: 'Fernandina and Jacksonville to St. Augustine and Ponce Inlet.', mb: 12, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [29, -81.75, 29, -80.2, 30.75, -80.2, 30.75, -81.75]},
  {id: 'flspace', reg: 'gafl', name: 'Space Coast and Treasure Coast', say: 'Ponce Inlet to St. Lucie Inlet: Cape Canaveral, Sebastian, Fort Pierce and the Indian River Lagoon.', mb: 7, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [27.1, -80.95, 27.1, -79.7, 29.1, -79.7, 29.1, -80.95]},
  {id: 'flgold', reg: 'gafl', name: 'Palm Beach to Miami', say: 'Jupiter and Palm Beach to Fort Lauderdale, Miami and Biscayne Bay, out to the Gulf Stream.', mb: 5, k0: 7, k1: 13, deep: {12: 1830, 13: 400}, p: [25.35, -80.5, 25.35, -79.7, 27.15, -79.7, 27.15, -80.5]}
];
async function sectorSave(sec, quiet) { /* quiet: started from the setup steps, which show the progress themselves */
  if (saving) return; if (!mapCache) return toast('This browser cannot keep maps'); if (!navigator.onLine) return toast('Saving a sector needs service');
  const me = saving = {stop: false, id: sec.id, pct: 0}; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  let a = 90, b = -90, c = 180, d = -180; for (let i = 0; i < sec.p.length; i += 2) { a = Math.min(a, sec.p[i]); b = Math.max(b, sec.p[i]); c = Math.min(c, sec.p[i + 1]); d = Math.max(d, sec.p[i + 1]); }
  const box = {x0: c, x1: d, y0: my(a), y1: my(b)}, keys = [], rec = {id: sec.id, name: sec.name, sector: sec.id, kinds: ['contour'], keys, box, when: Date.now(), part: 1}, note = () => areasPut(areas().filter(x => x.sector !== sec.id).concat(rec)); coastKeep(box); /* part: not finished yet. It stays on a download that was stopped, ran out of room or was cut off, so the setup list does not count it as done */
  const inside = (k, i, j) => { const D = TILE / 2 ** k; if ((i + 1) * D < box.x0 || i * D > box.x1 || (j + 1) * D < box.y0 || j * D > box.y1) return false; for (let u = 0; u <= 1; u += .25) for (let v = 0; v <= 1; v += .25) if (inRing(sec.p, iy((j + v) * D), (i + u) * D)) return true; for (let q = 0; q < sec.p.length; q += 2) { const y = my(sec.p[q]), x = sec.p[q + 1]; if (x >= i * D && x <= (i + 1) * D && y >= j * D && y <= (j + 1) * D) return true; } return false; }; /* a square counts if any of 25 points across it is inside the outline, or a corner of the outline is inside the square */
  const wanted = (q, k, di, dj) => { /* does this quarter of a square hold water worth a closer look? Any water, until the closer steps, which are kept only for water shallower than the sector's limit for that step */ const n = TG + 1, h = TG / 2, r0 = dj ? 0 : h, c0 = di ? h : 0, lim = sec.deep[k + 1] ? -sec.deep[k + 1] : -32767; for (let r = r0; r <= r0 + h; r++) for (let x = c0; x <= c0 + h; x++) { const v = q[r * n + x]; if (v < 0 && v >= lim) return true; } return false; };
  const data = async (k, i, j) => { const key = tkey('contour', k, i, j); if (have.has(key)) { try { const r = await mapCache.match(turl(key)); if (r) { const q = await depthRead(r); let zs = 0; for (let x = 0; x < q.length; x++) if (q[x] === 0) zs++; if (zs <= q.length * .03) return q; } } catch (_) {} } /* a saved square with holes in it is fetched afresh */ for (let t = 0; t < 4 && !me.stop && !full; t++) { try { return await tileFetch('contour', k, i, j, t); } catch (e) { if (e && e.name === 'QuotaExceededError') full = true; else await nap(300); } } return null; };
  let ok = 0, bad = 0, full = false, level = []; const say = m => { const el = $('ar-p') || $('onbP') || $('offP'); if (el) el.textContent = m; };
  { const D = TILE / 2 ** sec.k0; for (let i = Math.floor(box.x0 / D); i <= Math.floor(box.x1 / D); i++) for (let j = Math.floor(box.y0 / D); j <= Math.floor(box.y1 / D); j++) if (inside(sec.k0, i, j)) level.push([i, j]); }
  note(); if (!quiet) areaDlg(); else offUi();
  for (let k = sec.k0; k <= sec.k1 && level.length && !me.stop && !full; k++) { const next = [], todo = level.slice(), n = todo.length; let done = 0;
    const run = async () => { while (todo.length && !me.stop && !full) { const [i, j] = todo.shift(), q = await data(k, i, j); done++; if (!q) { bad++; continue; } ok++; keys.push(tkey('contour', k, i, j)); if (k < sec.k1) for (const [di, dj] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (wanted(q, k, di, dj) && inside(k + 1, i * 2 + di, j * 2 + dj)) next.push([i * 2 + di, j * 2 + dj]); say(`Saving: step ${k - sec.k0 + 1} of ${sec.k1 - sec.k0 + 1}, ${done} of ${n}. ${ok} pictures so far`); me.pct = (k - sec.k0 + done / n) / (sec.k1 - sec.k0 + 1); offTick(); } };
    await Promise.all([run(), run(), run(), run()]); note(); level = next; }
  saving = null; rec.when = Date.now(); if (!full && !me.stop) delete rec.part; note(); const m = full ? 'This device is out of room. Remove another saved map, then download this again' : me.stop ? 'Stopped part way. Download it again to fetch the rest' : bad ? `Saved, but ${bad} pictures did not arrive. Download it again to fetch them` : `Saved: ${sec.name}, ${ok} pictures`;
  if ($('ar-p')) areaDlg(m); else offUi(m); if (!quiet || !m.startsWith('Saved:')) toast(m); paint(); return m; /* started from a grid of pictures, a good save shows on its picture and needs no message */
}
function areaPlan() { /* the water on screen, from two steps wider than this zoom to as close as about 360 pictures of each kind allow */
  const w = W / 2 / cam.s, h = H / 2 / cam.s, box = {x0: cam.x - w, x1: cam.x + w, y0: cam.y - h, y1: cam.y + h}, kv = Math.round(Math.log2(cam.s)), kinds = ['contour']; /* depths only: the chart pictures that used to be saved with them went with the chart base maps (offshore-28) */
  const cnt = k => { const D = TILE / 2 ** k; return (Math.floor(box.x1 / D) - Math.floor(box.x0 / D) + 1) * (Math.floor(box.y1 / D) - Math.floor(box.y0 / D) + 1); }; let k1 = kv - 2, n = 0;
  for (let k = kv - 2; k <= 16; k++) { const c = cnt(k); if (n + c > 360 && k > kv) break; n += c; k1 = k; }
  return {box, k0: kv - 2, k1, kinds, n: n * kinds.length, closer: 2 ** (k1 - kv) * 2.5 * 2 ** kv / cam.s, mb: Math.max(1, Math.round(n * .075))}; }
/* Pictures you press to choose, and one shared button below that acts on what is chosen: the same for regions and for offline maps, in Settings, in the setup steps and in the Offline maps box. A choice is all of one kind (things to add, or things to remove), so the shared button never means two things at once. */
const regSel = new Set(), secSel = new Set(), regBusy = new Set(); let secQ = [];
const gridPic = (a, id, pic, name, cap, o) => `<button type="button" class="gp${o.have ? ' have' : ''}${o.busy ? ' busy' : ''}" data-a="${a}" data-s="${esc(id)}" aria-pressed="${!!o.sel}"${o.dis ? ' disabled' : ''}><span class="gpp">${pic}${o.busy ? `<i class="gpb${o.pct == null ? ' any' : ''}"${o.pct == null ? '' : ` style="--p:${o.pct.toFixed(3)}"`}></i>` : ''}<i class="gpk"></i></span><b>${esc(name)}</b><small>${o.busy ? tide('gp' + id) : ''}${cap}</small></button>`;
const regCap = r => regBusy.has(r.id) ? 'Downloading' : hasReg(r.id) && !REG.has(r.id) ? 'Waiting for service' : r.none ? 'Not ready yet' : r.kb ? mb(regKb(r)) : '';
/* what is on the device and what is not, each under its own small heading; an empty part is left out. A picture moves from one to the other when its download or removal is finished */
const gridParts = (label, here, rest, pic, plain) => { const part = (name, l) => l.length ? (plain && !here.length ? '' : `<h4 class="gph">${name}</h4>`) + `<div class="gps" role="group" aria-label="${label}: ${name.toLowerCase()}">${l.map(pic).join('')}</div>` : ''; return part('On this device', here) + part('Available', rest); };
const regHere = r => hasReg(r.id) && REG.has(r.id) && !regBusy.has(r.id), regGrid = setup => gridParts('Regions', REGIONS.filter(regHere), REGIONS.filter(r => !regHere(r)), r => gridPic('regsel', r.id, rpic(r.id, 1), r.name, regCap(r), {have: regHere(r), busy: regBusy.has(r.id), sel: regSel.has(r.id), dis: (r.none && !hasReg(r.id)) || regBusy.size > 0}), setup);
const regPick = () => { const sel = REGIONS.filter(r => regSel.has(r.id)), add = sel.filter(r => !hasReg(r.id)); return {sel, add, del: add.length ? [] : sel, kb: add.reduce((a, r) => a + regKb(r), 0)}; };
const regBar = () => { const p = regPick(), one = p.sel.length === 1 && p.sel[0]; return `<div class="gbar">${p.add.length ? `<button type="button" class="go" data-a="regact">Add${p.kb ? ' · ' + mb(p.kb) : ''}</button>` : p.del.length ? '<button type="button" class="del" data-a="regact">Remove</button>' : `<button type="button" class="go" disabled>${regBusy.size ? tide('rb') + 'Downloading' : 'Add or remove'}</button>`}${one ? `<button type="button" data-a="reggo" data-s="${one.id}">Show on map</button>` : ''}</div>`; };
/* offline maps: areas saved from the screen, then the ready-made stretches of coast for the regions on this device. setup: the setup steps list only the ready-made ones */
const offItems = setup => [...(setup ? [] : areas().filter(a => !a.sector).map(a => ({id: 'a:' + a.id, a, name: a.name, pic: apic(a)}))), ...SECTORS.filter(s => hasReg(s.reg)).map(s => ({id: s.id, s, a: areas().find(x => x.sector === s.id), name: s.name, pic: spic(s.reg, s.p, 1)}))];
const offDone = o => !!(o.a && !o.a.part), offNow = o => !!(saving && saving.id === o.id);
const offCap = o => offNow(o) ? 'Saving' : secQ.includes(o.id) ? 'Waiting' : o.a && o.a.part ? 'Part saved' : o.a && !(o.s && o.s.mb) ? 'Saved ' + esc(day(o.a.when)) : o.s && o.s.mb ? o.s.mb + ' MB' : '';
const offGrid = setup => { const it = offItems(setup), here = o => offDone(o) && !offNow(o); return it.length ? gridParts('Offline maps', it.filter(here), it.filter(o => !here(o)), o => gridPic('secsel', o.id, o.pic, o.name, offCap(o), {have: offDone(o), busy: offNow(o), pct: offNow(o) ? saving.pct || 0 : null, sel: secSel.has(o.id), dis: !!saving || secQ.length > 0}), setup) : `<p class="fine">${regs().length ? 'No ready-made areas for this coast yet.' : 'Add a region first.'}</p>`; };
const offPick = setup => { const sel = offItems(setup).filter(o => secSel.has(o.id)), save = sel.filter(o => !offDone(o)); return {sel, save, del: save.length ? [] : sel, mb: save.reduce((a, o) => a + (o.s && o.s.mb || 0), 0)}; };
const offBar = () => { const p = offPick(), one = p.sel.length === 1 && p.sel[0]; if (!offItems().length && !saving) return ''; return `<div class="gbar">${saving ? '<button type="button" data-a="areastop">Stop</button>' : p.save.length ? `<button type="button" class="go" data-a="secact" data-k="save">Save${p.mb ? ' · ' + p.mb + ' MB' : ''}</button>${p.save.every(o => o.a) ? '<button type="button" data-a="secact" data-k="del">Remove</button>' : ''}` : p.del.length ? `<button type="button" class="del" data-a="secact" data-k="del">Remove</button>${p.del.every(o => o.s) ? '<button type="button" data-a="secact" data-k="save">Download again</button>' : ''}` : '<button type="button" class="go" disabled>Save or remove</button>'}${one && !saving ? `<button type="button" data-a="offgo" data-k="${one.s ? 'sectorgo' : 'areago'}" data-s="${esc(one.s ? one.id : one.a.id)}">Show on map</button>` : ''}</div>`; };
const offPre = setup => { if (secSel.size || saving || secQ.length) return; let c = offItems(setup).filter(o => o.s && !o.a); if (c.length > 1 && !setup && cam) { const la = iy(cam.y), lo = cam.x; c = c.filter(o => { let a = 90, b = -90, d = 180, e = -180; for (let i = 0; i < o.s.p.length; i += 2) { a = Math.min(a, o.s.p[i]); b = Math.max(b, o.s.p[i]); d = Math.min(d, o.s.p[i + 1]); e = Math.max(e, o.s.p[i + 1]); } return la >= a && la <= b && lo >= d && lo <= e; }); } if (c.length === 1) secSel.add(c[0].id); }; /* the one ready-made area for this coast that is not saved yet (or, with several, the one the middle of the map is in) is already chosen when the pictures open, so saving it is one press */
const regPre = () => { if (regSel.size || regBusy.size || !cam || !regs().length) return; const r = regOf(iy(cam.y), cam.x); if (r && !hasReg(r.id) && !r.none) regSel.add(r.id); }; /* likewise the region the map was last over, when this device does not hold it */
const gridHtml = {reg: () => regGrid() + regBar(), off: () => offGrid() + offBar(), regob: () => regGrid(true), offob: () => offGrid(true)};
/* after a press on a picture: the grids on screen are drawn again in place, so nothing scrolls, and the pressed picture keeps the keyboard's place */
function gridUi(b) { const q = b && b.dataset.a ? `.gp[data-a="${b.dataset.a}"][data-s="${b.dataset.s}"]` : ''; if (ob) obDraw(); for (const e of document.querySelectorAll('[data-g]')) if (gridHtml[e.dataset.g] && !(ob && e.closest('#onb'))) e.innerHTML = gridHtml[e.dataset.g](); const again = q && document.querySelector(q); if (again) again.focus({preventScroll: true}); }
const offTick = () => { if (saving) for (const e of document.querySelectorAll('.gp.busy .gpb')) e.style.setProperty('--p', (saving.pct || 0).toFixed(3)); };
function offUi(m) { gridUi(); const el = $('ar-p') || $('offP'); if (el && m != null) el.textContent = m; }
function areaDrop(a) { const rest = areas().filter(x => x !== a), keep = new Set(rest.flatMap(areaKeys)); areasPut(rest); for (const key of areaKeys(a)) { if (keep.has(key) || !have.has(key)) continue; have.delete(key); const o = tiles.get(key); if (o) { tiles.delete(key); if (o.im.close) o.im.close(); } if (mapCache) mapCache.delete(turl(key)); } }
function areaDlg(note) { if (!note) offPre(); const p = cam && cam.s > 250 ? areaPlan() : null, kn = k => k.map(x => x === 'contour' ? 'depths and contours' : (BASES[x] || OLDBASE[x] || 'Full chart').toLowerCase()).join(', ');
  show(`<h2 id="dlgT">Offline maps</h2><div data-g="off">${gridHtml.off()}</div><p id="ar-p" class="fine" role="status">${esc(note || '')}</p>
<h3>Save the area on screen</h3>${p ? `<label>Name<input id="ar-n" autocomplete="off" maxlength="60" value="${esc('Area saved ' + day(Date.now()))}"></label><p class="fine">Keeps the ${esc(kn(p.kinds))}, about ${p.mb} MB. Sharp to about ${Math.max(1, Math.round(p.closer))} times closer than this view.</p>` : '<p class="fine">Zoom the map in to the water you fish first.</p>'}
<div class="acts">${p ? `<button type="button" class="go" data-a="areaput"${saving ? ' disabled' : ''}>Save this area</button>` : ''}<button type="button" data-a="close">Done</button></div><p class="fine">Wifi is best. Keep the app open while it saves. Depths are survey figures, not for navigation.</p>`); }
async function areaSave(name) {
  if (saving) return; if (!mapCache) return toast('This browser cannot keep maps'); if (!navigator.onLine) return toast('Saving an area needs service');
  const p = areaPlan(), rec = {id: Date.now().toString(36), name, box: p.box, k0: p.k0, k1: p.k1, kinds: p.kinds, when: Date.now()}, me = saving = {stop: false}; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); /* ask the phone not to clear it */
  areasPut(areas().filter(a => a.name !== name).concat(rec)); coastKeep(rec.box); /* recorded first, so a save that is cut short can be finished or removed */
  const jobs = areaTiles(rec).filter(t => !have.has(tkey(...t))), total = jobs.length, qd = jobs.filter(t => t[0] === 'contour'); let ok = 0, bad = 0, full = false;
  const say = m => { const el = $('ar-p'); if (el) el.textContent = m; }, tick = () => say(`Saving: ${ok + bad} of ${total}`); areaDlg(); tick();
  const run = async q => { while (q.length && !me.stop && !full) { const t = q.shift(); let got = false; for (let a = 0; a < 4 && !got && !me.stop && !full; a++) { try { await tileFetch(...t, a); got = true; } catch (e) { if (e && e.name === 'QuotaExceededError') full = true; else await nap(300); } } got ? ok++ : bad++; tick(); } };
  await Promise.all([run(qd), run(qd), run(qd), run(qd)]); /* four at a time */
  saving = null; const left = total - ok, m = full ? 'This device is out of room. Remove another saved area, then save this one again' : me.stop ? `Stopped with ${left} pictures to go. Save this area again to fetch the rest` : left ? `Saved, but ${left} pictures did not arrive. Save this area again to fetch them` : `Saved: ${name}`;
  if ($('ar-p')) areaDlg(m); toast(m); paint();
}
/* Shipping lanes and work areas, from NOAA's electronic charts (lanes.js). Shipping: traffic lanes, the separation zones between them, precautionary areas, fairways, two-way routes and anchorages, in blue dashes. Work areas: dumping grounds, military firing areas and cable areas, in brown dots. Drawn here, so they cost no service and no waiting. */
let LANES = {kinds: [], g: []}; const lanesOn = () => !cfg().nolanes && cam.s > 25;
const laneAt = (la, lo) => { let best = null; for (const g of LANES.g) if (la >= g.box[0] && la <= g.box[1] && lo >= g.box[2] && lo <= g.box[3] && inRing(g[2], la, lo) && (!best || g[0] < best[0])) best = g; return best; };
function drawLanes() {
  const x0 = cam.x - W / 2 / cam.s, x1 = cam.x + W / 2 / cam.s, la0 = iy(cam.y - H / 2 / cam.s), la1 = iy(cam.y + H / 2 / cam.s), ship = new Path2D(), sep = new Path2D(), work = new Path2D();
  for (const g of LANES.g) { const b = g.box; if (b[3] < x0 || b[2] > x1 || b[1] < la0 || b[0] > la1) continue; const p = g[0] === 1 ? sep : g[0] > 5 ? work : ship, r = g[2]; for (let i = 0; i < r.length; i += 2) i ? p.lineTo(X(r[i + 1]), Y(r[i])) : p.moveTo(X(r[i + 1]), Y(r[i])); p.closePath(); }
  cx.fillStyle = pal.lane; cx.globalAlpha = layer ? .1 : .2; cx.fill(sep); cx.globalAlpha = 1; /* the zone between two lanes is shaded, so the lanes either side read as a pair */
  cx.lineWidth = 1.5; cx.strokeStyle = pal.lane; cx.setLineDash([9, 5]); cx.stroke(ship); cx.strokeStyle = pal.work; cx.setLineDash([2, 4]); cx.lineCap = 'round'; cx.lineWidth = 1.8; cx.stroke(work); cx.lineCap = 'butt'; cx.setLineDash([]);
}
/* Named fishing grounds (grounds.js): a small dot and a name, nothing like the wreck mark. The grounds New Jersey's survey listed for tuna, sharks, billfish or bonito, and the banks, ledges and canyons NOAA charts name, show first; the rest of New Jersey's lumps and sloughs once zoomed in. */
/* The marks (wrecks, reefs, rocks, lanes, grounds, passes, buoys) come one file a region, and only for the regions on this device. A region's file is fetched once, after the first screen is up, and kept in the phone's map store, so it is there with no service; a region whose version (v) is raised is fetched again and the others are left alone. regMerge joins the regions held into the lists the map draws from. A file that could not be fetched is asked for again when service returns. A region that is not on the server yet is marked none and is never guessed at. */
const REG = new Map(), regAt = (r, v) => '/regionstore/' + r.id + '@' + (v || r.v);
let marksN = 0, marksOk = false, marksBusy = null, marksSeen = false; /* marksSeen: the first load of the marks at start has finished, whether or not every file came */
function marksIn() {
  WRECKS = (window.WRECKS || []).filter(w => { const q = (w[4] || 0) % 10; return q >= 1 && q <= WRECK_OK; });
  REEFS = window.REEFS || {types: [], str: [], sites: []};
  for (const s of REEFS.sites) { if (s.box) continue; let a = 90, b = -90, c = 180, d = -180; const see = (la, lo) => { a = Math.min(a, la); b = Math.max(b, la); c = Math.min(c, lo); d = Math.max(d, lo); }; for (let i = 0; i < s.ring.length; i += 2) see(s.ring[i], s.ring[i + 1]); for (let i = 0; i < s.p.length; i += 7) see(s.la0 + s.p[i] / 1e5, s.lo0 + s.p[i + 1] / 1e5); s.box = [a, b, c, d]; }
  REEFK = REEFS.types.map(t => /ship/i.test(t) ? 2 : /rock/i.test(t) ? 0 : 1);
  ROCKS = window.ROCKS || {c: [], n: []}; LANES = window.LANES || {kinds: [], g: []};
  for (const g of LANES.g) { if (g.box) continue; let a = 90, b = -90, c = 180, d = -180; for (let i = 0; i < g[2].length; i += 2) { a = Math.min(a, g[2][i]); b = Math.max(b, g[2][i]); c = Math.min(c, g[2][i + 1]); d = Math.max(d, g[2][i + 1]); } g.box = [a, b, c, d]; }
  GROUNDS = window.GROUNDS || []; marksN++;
}
async function regGet(r) {
  if (REG.has(r.id)) return true; let j = null, c = null;
  try { c = window.caches ? await caches.open('map-store') : null; const m = c && await c.match(regAt(r)); if (m) j = await m.json(); } catch (_) { j = null; }
  if (!j) { if (!navigator.onLine) return false; let res; try { res = await fetch('regions/' + r.id + '.json?v=' + r.v); } catch (_) { return false; }
    if (res.status === 404) { r.none = true; return false; } if (!res.ok) return false; const copy = res.clone(); try { j = await res.json(); } catch (_) { j = null; }
    if (!j || j.id !== r.id || !Array.isArray(j.wrecks)) { r.none = true; return false; } /* not a region file: treated as not there */
    r.none = false; if (c) try { await c.put(regAt(r), copy); for (let v = 1; v < r.v; v++) c.delete(regAt(r, v)).catch(() => {}); } catch (_) {} /* no room to keep it: it is still used this time, and asked for again next time */ }
  REG.set(r.id, j); return true;
}
function regMerge() {
  const A = {wrecks: [], grounds: [], named: [], places: [], buoys: []}, RK = {c: [], n: []}, RF = {types: [], str: [''], sites: []}, LN = {kinds: [], g: []};
  for (const r of REGIONS) { const j = hasReg(r.id) && REG.get(r.id); if (!j) continue;
    for (const k in A) if (Array.isArray(j[k])) for (const x of j[k]) A[k].push(x);
    if (j.rocks && Array.isArray(j.rocks.c)) { for (const x of j.rocks.c) RK.c.push(x); for (const x of j.rocks.n || []) RK.n.push(x); }
    if (j.reefs && Array.isArray(j.reefs.sites)) { const t = (j.reefs.types || []).map(x => { const i = RF.types.indexOf(x); return i < 0 ? RF.types.push(x) - 1 : i; }), str = j.reefs.str || [''], s0 = RF.str.length - 1; for (let i = 1; i < str.length; i++) RF.str.push(str[i]); /* each region numbers its own types and names: they are re-numbered into one list, on copies, so joining twice changes nothing */
      for (const s of j.reefs.sites) { const p = s.p.slice(); for (let i = 0; i < p.length; i += 7) { p[i + 2] = t[p[i + 2]]; if (p[i + 4]) p[i + 4] += s0; if (p[i + 5]) p[i + 5] += s0; } RF.sites.push(Object.assign({}, s, {p, ring: s.ring || [], box: null})); } }
    if (j.lanes && Array.isArray(j.lanes.g)) { const k = (j.lanes.kinds || []).map(x => { const i = LN.kinds.indexOf(x); return i < 0 ? LN.kinds.push(x) - 1 : i; }); for (const g of j.lanes.g) LN.g.push([k[g[0]], g[1], g[2]]); } }
  window.WRECKS = A.wrecks; window.GROUNDS = A.grounds; window.NAMED = A.named; window.PASSES = A.places; window.BUOYS = A.buoys; window.ROCKS = RK; window.REEFS = RF; window.LANES = LN; marksIn();
}
const marksLoad = () => marksBusy || (marksBusy = (async () => { const got = await Promise.all(REGIONS.filter(r => hasReg(r.id)).map(r => regGet(r).catch(() => false))); regMerge(); marksOk = got.every(Boolean); marksBusy = null; if (view === 'map') { paint(); mapUi(); } return marksOk; })());
window.addEventListener('online', () => { if (!marksOk) marksLoad().then(ok => { if (ok) for (const e of COASTS) if (hasReg(e.id)) coastGet(e, 1); }); }); /* a coast chosen with no service: its marks, then its shoreline, are put on the phone when service is back */
/* Someone coming from the version that held every coast in one download: the regions their spots, entries, trips, saved maps and last map view sit in are put on the phone for them, so no mark they had goes missing. Nothing in the log is changed. With nothing to go on (a new log) the Welcome card asks. */
let regMoved = false; const regLate = () => { if (!cfg().regions) regInit().then(() => { if (cfg().regions) marksLoad().then(regSay); }); }; /* a log that arrives later, from a backup file or the account, on a phone that has not chosen: its regions are worked out the same way */
function regChipUi() { const el = $('regChip'); if (!el) return; const ask = !regs().length && !firstOff && !all('trip').length && !placing, r = view === 'map' && !ask && !all('trip').some(t => t.sample) /* the made-up season is off New Jersey whatever coast was chosen: looking at it must not turn into an offer to download New Jersey */ ? regNear() : null; el.hidden = !r; if (r) { $('regChipT').textContent = 'Get ' + r.name; $('regChipT').dataset.s = $('regChipX').dataset.s = r.id; } } /* panning onto a coast this device does not hold offers it in one press; nothing is downloaded unasked */
function regSay(ok) { if (regMoved) for (const e of COASTS) if (hasReg(e.id)) coastGet(e, 1); if (!ok && regs().length && !navigator.onLine) toast('Wrecks, reefs and other marks will download when you have service'); }
async function regInit() {
  if (window.caches) caches.open('map-store').then(c => { c.delete('/coaststore/coast.json@1'); c.delete('/coaststore/gulf-coast.json@1'); }).catch(() => {}); /* the old all-in-one shorelines */
  const c = cfg(); if (c.regions) return; const got = new Set(), see = (la, lo) => { if (!Number.isFinite(la) || !Number.isFinite(lo)) return; const r = regOf(la, lo); if (r) got.add(r.id); };
  for (const o of items.values()) { if (o.sample || o.deleted) continue; if (o.kind === 'entry' || o.kind === 'spot') { if (o.lat != null) see(+o.lat, +o.lon); } else if (o.kind === 'trip' && o.track && o.track.length) { const k = o.track; see(k[0][1], k[0][2]); see(k[k.length - 1][1], k[k.length - 1][2]); } }
  for (const a of areas()) if (a.box) see(iy((a.box.y0 + a.box.y1) / 2), (a.box.x0 + a.box.x1) / 2);
  if (!lsGet('regnew')) try { const v = JSON.parse(lsGet('mapview')); if (v) see(iy(v.y), v.x); } catch (_) {}
  if (!got.size) { try { localStorage.setItem('regnew', '1'); } catch (_) {} return; } /* a new log: the last map view of a phone that has not chosen yet is only the default, so it is not read as a choice later */
  c.regions = REGIONS.filter(r => got.has(r.id)).map(r => r.id); regMoved = true; await put(c);
}
async function regAdd(id, go) {
  const r = regById(id); if (!r) return; if (!REG.has(id)) { if (!navigator.onLine) return toast('Getting a region needs service'); toast('Getting ' + r.name); if (!await regGet(r)) return toast(r.none ? r.name + ' is not ready yet. Nothing was added.' : 'Could not get ' + r.name + '. Try again with better service.'); }
  const c = cfg(); c.regions = REGIONS.filter(x => x.id === id || (c.regions || []).includes(x.id)).map(x => x.id); await put(c); regMerge(); const e = COASTS.find(x => x.id === id); if (e) coastGet(e, 1);
  if (go && W) { cam = {x: r.view[1], y: my(r.view[0]), s: W / r.view[2]}; defView = false; } toastOff(); if (view === 'map') { paint(); mapUi(); } else if (view === 'more') drawMore();
}
async function regDel(id) {
  const r = regById(id), c = cfg(); if (!r) return; c.regions = regs().filter(x => x !== id); await put(c); REG.delete(id); regMerge();
  const e = COASTS.find(x => x.id === id); if (e) { const i = coasts.indexOf(e.got); if (i >= 0) coasts.splice(i, 1); e.got = null; e.ask = 0; coast = coasts[0] || null; coastTiles.clear(); landKey = ''; coastForget(e); } fullPut(fullIds().filter(x => x !== id));
  if (window.caches) caches.open('map-store').then(k => { k.delete(regAt(r)); if (e) k.delete('/coaststore/' + e.file + '@' + e.v); }).catch(() => {});
  if (view === 'more') drawMore(); else paint();
}
async function regPut(id, go) { /* add a region from the pictures. With no service, or when the download fails (a device often says it has service when it has not), the choice is kept and the download waits */
  const r = regById(id); if (!r) return; if (navigator.onLine) { await regAdd(id, go ? 1 : 0); if (hasReg(id) || r.none) return; }
  const c = cfg(); c.regions = REGIONS.filter(x => x.id === id || regs().includes(x.id)).map(x => x.id); await put(c); if (go && W) { cam = {x: r.view[1], y: my(r.view[0]), s: W / r.view[2]}; defView = false; } marksLoad();
}
const regNear = () => { if (!cam || cam.s < 40 || cfg().regions == null) return null; const r = regOf(iy(cam.y), cam.x); return r && !hasReg(r.id) && !r.none && !regNo.has(r.id) ? r : null; }, regNo = new Set(); /* the region under the middle of the map, when it is one this device does not hold */
let GROUNDS = []; const groundsOn = () => !cfg().nogrounds && cam.s > 120, groundSeen = g => g[3] < 0 || g[3] & 15 || cam.s > 500, FISHES = [[1, 'tuna'], [2, 'sharks'], [4, 'billfish'], [8, 'bonito and albacore'], [16, 'bluefish']];
function drawGrounds(label) {
  const x0 = cam.x - W / 2 / cam.s, x1 = cam.x + W / 2 / cam.s, p = new Path2D(), on = [];
  for (const g of GROUNDS) { if (g[1] < x0 || g[1] > x1 || !groundSeen(g)) continue; const x = X(g[1]), y = Y(g[0]); if (y < -8 || y > H + 8) continue; p.moveTo(x + 2.6, y); p.arc(x, y, 2.6, 0, 7); on.push(g); }
  cx.strokeStyle = EDGE; cx.lineWidth = 2.2; cx.stroke(p); cx.fillStyle = MARK; cx.fill(p); if (label) for (const g of on.sort((a, b) => (b[3] < 0 || b[3] & 15 ? 1 : 0) - (a[3] < 0 || a[3] & 15 ? 1 : 0))) label(g[2], g[0], g[1]);
}
function drawWrecks() { /* the chart symbol for a wreck: a hull line with three cross strokes */
  const x0 = cam.x - W / 2 / cam.s, x1 = cam.x + W / 2 / cam.s; cx.beginPath();
  for (const w of WRECKS) { if (w[1] < x0 || w[1] > x1) continue; const x = X(w[1]), y = Y(w[0]); if (y < -8 || y > H + 8) continue; wreckMark(cx, x, y, 1); }
  cx.lineCap = 'round'; cx.strokeStyle = EDGE; cx.lineWidth = 4.5; cx.stroke(); cx.strokeStyle = MARK; cx.lineWidth = 1.7; cx.stroke();
  cx.lineCap = 'butt';
}
/* A tap within a fingertip of one of your spots or a charted wreck lands exactly on it */
function snap(la, lo) {
  const r = 14 / cam.s, y = my(la); let b = null, bd = r * r;
  const near = (pla, plo, o) => { const dx = plo - lo; if (dx > r || dx < -r) return; const dy = my(pla) - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; b = o(); } };
  if (wrecksOn()) for (const w of WRECKS) near(w[0], w[1], () => ({lat: w[0], lon: w[1], wreck: 1, depth: w[2] || null, name: w[3] || '', q: wreckQ(w), yr: wreckYr(w)}));
  if (reefsOn() && cam.s > 4000) for (const s of REEFS.sites) { if (lo < s.box[2] - r || lo > s.box[3] + r || la < s.box[0] - .01 || la > s.box[1] + .01) continue; for (let i = 0; i < s.p.length; i += 7) near(s.la0 + s.p[i] / 1e5, s.lo0 + s.p[i + 1] / 1e5, () => reefAt(s, i)); }
  if (rocksOn()) rockEach(lo - r, lo + r, la - r, la + r, (pla, plo, v) => near(pla, plo, () => ({lat: +pla.toFixed(5), lon: +plo.toFixed(5), rock: 1, kd: v & 3, q: (v >> 2 & 3) + 1, depth: v >> 4 || null, name: rockName(pla, plo)})));
  if (groundsOn()) for (const g of GROUNDS) if (groundSeen(g)) near(g[0], g[1], () => ({lat: g[0], lon: g[1], name: g[2], ground: 1, fish: g[3]}));
  if (cam.s > 40) for (const s of spots()) near(s.lat, s.lon, () => ({lat: s.lat, lon: s.lon, name: s.name, mine: 1}));
  return b || {lat: la, lon: lo};
}
function placeAt(la, lo, name) { const g = placing; if (!g) return; placing = null; Object.assign(g, {lon: lo, lat: la, acc: 0}); delete g.cond; delete g.late; pending.delete(g.id); put(g); changed(); syncWeather(); if (g.status !== 'approved') location.hash = 'review'; }
$('mapNote').addEventListener('change', e => { if (e.target.id !== 'placeSpot' || !e.target.value.trim()) return; const g = placeFind(e.target.value); if (g && g !== 2) placeAt(g[0], g[1], g[2]); else toast(placeNo(g)); });
/* ---------- readout: depth and water temp where the cursor is, or at the tapped point ---------- */
/* Depth is NOAA's coastal elevation model (NCEI), which near shore is surveyed to a few yards. A coarse grid for the whole view answers at once as the cursor moves ("about"), and when the cursor rests the exact spot is asked for. Water temp is the newest satellite picture. Neither is for navigation. */
const DEM = 'https://gis.ngdc.noaa.gov/arcgis/rest/services/DEM_mosaics/DEM_all/ImageServer/', dem2 = u => u.replace('/DEM_all/', '/DEM_global_mosaic/');
/* NOAA's depth service now and then answers with only its fine coastal blocks filled in and a flat 0 everywhere else. Zero reads as dry land, so half the ocean was drawn as land. A real survey never gives exactly 0.000 over more than a sliver, so: every exact 0 (and any impossible height) is treated as "no answer here" and is never drawn as land, and an answer with more than 3% of them is thrown back and asked for again from NOAA's second copy of the same surveys. Such an answer is never kept on the phone. Says whether the answer was sound. */
const demClean = f => { let z = 0; for (let i = 0; i < f.length; i++) { const v = f[i]; if (v === 0 || v > 9000 || v < -12000) { f[i] = NaN; z++; } } return z <= f.length * .03; };
/* Depths are asked for in NOAA's compact form (LERC), which is smaller because each depth may be off by up to LERC_TOL. The addresses built elsewhere still say format=bip (the plain form): that address is also the name an answer is kept under, so answers kept before this change are still found. lercUrl turns it into the compact request. The plain form is the fallback whenever the compact one is refused, does not read, or its reader (lerc.js, fetched the first time depths are wanted) cannot load. */
const LERC_TOL = 0.01; /* metres: the most a depth may be off by, a third of an inch. The app shows whole feet. If downloads must shrink further, 0.05 is the next step (measured on one block: 117 KB against 154 KB at 0.01 and 541 KB plain); it is this one number */
let lercOff = false, lercBad = 0, lercP = null;
const lercLib = () => lercP || (lercP = window.lercRead ? Promise.resolve(window.lercRead) : new Promise(res => { const s = document.createElement('script'); s.src = 'lerc.js'; s.onload = () => res(window.lercRead || null); s.onerror = () => { lercP = null; res(null); }; document.head.append(s); }));
const lercUrl = u => u.replace('format=bip', 'format=lerc&lercVersion=1&compressionTolerance=' + LERC_TOL), lercNo = () => { if (++lercBad >= 2) lercOff = true; }, /* refused or unreadable twice: the plain form for the rest of this visit */
  isLerc = buf => buf.byteLength > 10 && String.fromCharCode(...new Uint8Array(buf, 0, 9)) === 'CntZImage', demOk = r => r.ok && /image|octet/.test(r.headers.get('content-type') || '');
const demAsk = async (u, signal) => { if (!lercOff && await lercLib()) { const r = await fetch(lercUrl(u), {signal}); if (demOk(r)) return r; lercNo(); } const r = await fetch(u, {signal}); if (!demOk(r)) throw 0; return r; };
const demArr = async (buf, n) => { /* n depths out of an answer in either form */ if (!isLerc(buf)) { if (buf.byteLength < n * 4) throw 0; return new Float32Array(buf, 0, n); } const rd = await lercLib(), g = rd && rd(buf); if (!g || g.a.length !== n || g.tol > LERC_TOL * 1.001) throw 0; return g.a; };
const demGet = async (u, n, signal) => { const buf = await (await demAsk(u, signal)).arrayBuffer(); try { return await demArr(buf, n); } catch (e) { if (!isLerc(buf)) throw e; lercNo(); const r = await fetch(u, {signal}); if (!demOk(r)) throw 0; return demArr(await r.arrayBuffer(), n); } };
/* Saved depth squares are packed: each depth as its step from the one before, then gzip. About a fifth the room. Squares saved before this were kept plain and still open. */
const zOk = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function', zrun = (buf, S) => new Response(new Blob([buf]).stream().pipeThrough(new S('gzip'))).arrayBuffer();
async function depthPack(q) { if (!zOk) return new Response(q.buffer); const d = new Int16Array(q.length); d[0] = q[0]; for (let i = 1; i < q.length; i++) d[i] = q[i] - q[i - 1]; return new Response(await zrun(d.buffer, CompressionStream), {headers: {'content-type': 'application/x-depth-gz'}}); }
async function depthRead(r) { const buf = await r.arrayBuffer(); if (r.headers.get('content-type') !== 'application/x-depth-gz') return new Int16Array(buf); const d = new Int16Array(await zrun(buf, DecompressionStream)); for (let i = 1; i < d.length; i++) d[i] += d[i - 1]; return d; }
let wantDepth = false, depthHad = false, hover = null, dGrid = null, dBusy = false, dTimer = 0, dDue = false, exact = null, exTimer = 0, sstG = null, sstKey = '', pinRaf = 0;
const bil = (g, la, lo) => { if (!g) return null; const fi = (g.y1 - my(la)) / g.dy - .5, fj = (lo - g.x0) / g.dx - .5; if (fi < 0 || fj < 0 || fi > g.h - 1 || fj > g.w - 1) return null; const i = Math.min(g.h - 2, Math.floor(fi)), j = Math.min(g.w - 2, Math.floor(fj)), a = fi - i, b = fj - j, v = [g.a[i * g.w + j], g.a[i * g.w + j + 1], g.a[(i + 1) * g.w + j], g.a[(i + 1) * g.w + j + 1]]; return v.some(x => x !== x) ? null : v[0] * (1 - a) * (1 - b) + v[1] * (1 - a) * b + v[2] * a * (1 - b) + v[3] * a * b; };
function readout() {
  const p = hover || picked; if (!p) { $('pin').textContent = ''; return; }
  clearTimeout(sstT); sstT = setTimeout(pinSst, 250); /* once the point and the map have been still a quarter of a second */
  const ex = exact && exact.la === p.lat && exact.lo === p.lon ? exact.v : null, fine = ex != null ? ex : tileDepth(p.lat, p.lon), z = fine != null ? fine : bil(dGrid, p.lat, p.lon), t = /* a saved square is finer than the block fetched for a wide view, so it is asked first */ sstG && !onlyTrip ? L.gridAt(sstG, p.lat, p.lon) : null; /* sstG is today's water. While a past trip is shown the layers are that day's, so today's number is left off: it read 68.6 beside that day's 86.6 */
  const none = z == null && (navigator.onLine ? charts.some(c => c.g && !c.g.holes && p.lon >= c.x0 && p.lon <= c.x1 && my(p.lat) >= c.y0 && my(p.lat) <= c.y1) : have.size > 0); /* depths for this water are in hand and have nothing at this point, or there is no service and no saved square covers it */
  const depth = z == null ? (none ? (navigator.onLine ? 'No depth on record here' : 'No depth saved for this water') : '') : z >= 0 ? 'Land' : 'Depth ' + (ex == null ? 'about ' : '') + Math.round(-z * 3.28084) + ' ft', temp = t == null || (z != null && z >= 0) ? '' : 'Water ' + t.toFixed(1) + '°F'; /* a tap on land says Land and nothing about water: the temperature picture's square reaches a little way ashore */
  if (!hover && wantDepth && !depthHad && z != null) return drawHits(); /* the first depth for the tapped point has just arrived: the sheet says it */
  $('pin').textContent = [[depth, temp].filter(Boolean).join('  ·  '), hover ? L.ddm(p.lat, 1) + ', ' + L.ddm(p.lon, 0) : ''].filter(Boolean).join('\n'); /* the line at the top is for a mouse. On a touch screen it is hidden while the sheet is up, which says the same (app.css) */
  const w = $('hitsW'); if (w && !hover) { const s = layer === 'temp' ? '' : temp; if (w.textContent !== s) { w.textContent = s; if (shOpen === 'hitsBox') sheetShow('hitsBox', hs); } }
}
function probe() { /* after the map settles: depths for this view, and the satellite water temp around it */
  clearTimeout(dTimer); dDue = false; if (PREVIEW || !navigator.onLine || view !== 'map') return;
  dDue = true; dTimer = setTimeout(async () => { dDue = false;
    if (!cam || !W || view !== 'map') return; /* the map was left, or is being laid out afresh, while this waited */
    if (photoAuto && baseMap() === 'photo' && cam.s > 300) { photoAuto = false; clearDay(false); }
    const vw = W / 2 / cam.s, vh = H / 2 / cam.s, g = dGrid;
    const coming = baseMap() === 'contour' && charts.some(c => c.b === 'contour' && c.g && !c.g.holes && !(c.x1 < cam.x - vw || c.x0 > cam.x + vw || c.y1 < cam.y - vh || c.y0 > cam.y + vh)); /* the depth view already has surveyed depths on screen for part of this water and is fetching the full picture for the rest (drawChart), which then serves the read-out too. Asking for the small block as well fetched the same water twice on every move (66 KB). It is still asked for when nothing is in hand, and under the other base maps, where it is the only source */
    if (!dBusy && !coming && !(g && cam.x - vw >= g.x0 && cam.x + vw <= g.x0 + g.dx * g.w && cam.y + vh <= g.y1 && cam.y - vh >= g.y1 - g.dy * g.h && vw * 2 > g.dx * g.w / 5)) { /* the depths in hand will do until the view leaves them or is under a fifth of their width */
      dBusy = true; const x0 = cam.x - vw * 1.6, x1 = cam.x + vw * 1.6, y0 = cam.y - vh * 1.6, y1 = cam.y + vh * 1.6, n = 128, m = v => v * 20037508.342789244 / 180;
      try { const c = new AbortController(), tm = setTimeout(() => c.abort(), 20000), a = await demGet(DEM + `exportImage?bbox=${m(x0)},${m(y0)},${m(x1)},${m(y1)}&bboxSR=3857&imageSR=3857&size=${n},${n}&format=bip&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image`, n * n, c.signal).finally(() => clearTimeout(tm));
        { const sound = demClean(a); dGrid = {x0, y1, dx: (x1 - x0) / n, dy: (y1 - y0) / n, w: n, h: n, a, holes: !sound}; readout(); if (baseMap() === 'contour') paint(); } } catch (_) {}
      dBusy = false;
    }
    pinSst();
  }, 600);
}
/* The satellite water temp for the read-out, for the water in view. Asked for only while a point is tapped or under the cursor: it used to be fetched for every view, one request a map move with nothing to show it on. */
let sstCam = '', sstT = 0;
function pinSst() { if (!(hover || picked) || PREVIEW || !navigator.onLine || view !== 'map' || !cam || !W) return; const c = cam.x + ',' + cam.y + ',' + cam.s + ',' + W + ',' + H; if (c === sstCam) return; sstCam = c;
  const b = snapBox(), k = [b.la0, b.la1, b.lo0, b.lo1].join(); if (k !== sstKey && b.la1 - b.la0 < 12) { sstKey = k; keep('psst|' + k, () => erd('jplMURSST41', ['analysed_sst'], 'last', b, Math.max(1, Math.ceil((b.la1 - b.la0) / 1.2))).then(q => (q.a = q.a.map(x => x * 1.8 + 32), q))).then(q => { if (sstKey === k) { sstG = q; readout(); } }, () => { if (sstKey === k) { sstKey = ''; sstCam = ''; } }); } }
function pinExact(p) { /* the exact depth at one spot, once the cursor has rested there or a point is tapped */
  clearTimeout(exTimer); if (PREVIEW || !navigator.onLine || !p || exact && exact.la === p.lat && exact.lo === p.lon) return;
  exTimer = setTimeout(() => jget(DEM + 'identify?' + new URLSearchParams({geometry: JSON.stringify({x: p.lon, y: p.lat, spatialReference: {wkid: 4326}}), geometryType: 'esriGeometryPoint', returnGeometry: 'false', returnCatalogItems: 'false', f: 'json'})).then(r => { const z = parseFloat(r.value); if (z === z && z !== 0) { exact = {la: p.lat, lo: p.lon, v: z}; if (wantDepth && picked === p) drawHits(); else readout(); } }, () => {}), 220);
}
let hitsAt = 0; /* when a tap on the map last opened the card. The same tap's own click lands where the finger was, which is now on the card, so presses on the card inside the next moment are that tap and are not acted on */
/* ---------- the bottom sheet: one piece for a tapped point, Filters, Stats, Spots and Weather ----------
   On a touch screen each of these is a sheet above the bottom buttons: closed (0), a low strip with a name and one fact (1), pulled up to at most half the screen (2) and, for the panels, up to just under the buttons at the top (3). The strip is the handle: drag it, flick it, or press it. Down past the strip, a tap on open water, Escape or Back closes it. One sheet is open at a time. On a wide window worked with a mouse (html.desk) the panels open at the side, a tapped point has a card, and none of this applies.
   To make a sheet: <div id="x" class="bs" hidden><div class="shb"><div class="shi">...what it holds...</div></div></div> inside #low, then sheetMake('x', {max: 2 or 3, shut: closes it}). sheetMake adds the handle. sheetShow('x', n) opens it or changes its height, sheetHide('x') says it is closed, sheetSay('x', name, fact) writes the strip. What it holds may change at any time: the height follows. */
const SHEETS = {}; let shOpen = '', hs = 0, hsFor = null, keyOpen = true, keyPk = false; /* shOpen, hs: the sheet that is open and its height. hsFor: the point the tapped-point sheet was opened for. keyOpen: the color key is showing its words, for this visit. keyPk: the same while a sheet is open, when the key starts small */
const sheetOn = () => !!picked && view === 'map' && !isDesk() && !['full', 'rec'].some(c => $('chart').classList.contains(c)), /* the sheet of a tapped point is showing */ sheetUp = () => !!shOpen && !isDesk();
function sheetSay(id, name, fact) { const g = SHEETS[id].grab, [b, k] = g.children; if (b.textContent !== name) b.textContent = name; if (k.textContent !== fact) k.textContent = fact; }
/* how tall the part under the handle is at each height: what it holds, up to half the screen with the handle, or up to the buttons at the top */
function sheetH(id, n) { if (n < 2) return 0; const s = SHEETS[id], c = $('chart').clientHeight, side = matchMedia('(max-height:480px) and (min-width:700px)').matches, room = c - 62 - (parseFloat(getComputedStyle($('low')).paddingBottom) || 10) - (side ? 0 : $('dock').offsetHeight + 8), inner = s.body.firstElementChild; return Math.max(0, Math.min(inner ? inner.offsetHeight : 0, Math.floor(n === 3 ? room : Math.min(innerHeight / 2, room)) - s.grab.offsetHeight - (s.box.offsetHeight - s.box.clientHeight))); } /* less the sheet's own edge, so the whole of it stays within the half */
function sheetShow(id, n) {
  const s = SHEETS[id], c = $('chart'); if (view !== 'map') return; if (isDesk()) { s.body.inert = false; s.body.style.height = ''; return; }
  { const E = panelShut.end; if (E) { if (E.id === id) return; E(); } } /* a panel that is sliding away keeps its course whatever its contents do meanwhile; another sheet coming up ends the slide at once, so two never stand together */
  if (shOpen !== id) { keyPk = false; s.body.scrollTop = 0; } shOpen = id; hs = n; const up = n > 1; c.classList.add('sht'); c.classList.toggle('hup', up); s.grab.setAttribute('aria-expanded', up); s.body.inert = !up; const h = sheetH(id, n); s.body.style.height = h + 'px';
  { const z = $('zoom').getBoundingClientRect(), b = s.box.getBoundingClientRect(); c.classList.toggle('hzoom', up && b.bottom - s.grab.offsetHeight - h < (z.height ? z.bottom : sheetShow.zb || 0) + 4 && b.right > innerWidth - 112); if (z.height) sheetShow.zb = z.bottom; } /* over the map buttons, the sheet would leave slices of them showing: they step aside until it is down again */
  keySync(); backArm();
}
function sheetHide(id) { if (id && shOpen !== id) return; shOpen = ''; hs = 0; $('chart').classList.remove('sht', 'hup', 'hzoom'); keySync(); }
function sheetMake(id, o) {
  const box = $(id), body = box.querySelector('.shb'), g = document.createElement('button'), s = SHEETS[id] = Object.assign({box, body, grab: g}, o); let d = null, slid = 0;
  g.type = 'button'; g.className = 'grab'; g.dataset.a = 'sheet'; g.dataset.s = id; g.setAttribute('aria-expanded', false); body.id = body.id || id + 'B'; g.setAttribute('aria-controls', body.id); g.innerHTML = '<b></b><span></span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>'; box.prepend(g);
  g.addEventListener('pointerdown', e => { if (shOpen !== id || e.button > 0) return; d = {y: e.clientY, h0: body.offsetHeight, on: false, at: 0, st: [[1, 0], [2, sheetH(id, 2)], [3, s.max > 2 ? sheetH(id, 3) : 0]].filter((x, i, a) => !i || x[1] > a[i - 1][1] + 20), p: [[performance.now(), e.clientY]]}; try { g.setPointerCapture(e.pointerId); } catch (_) {} });
  g.addEventListener('pointermove', e => { if (!d) return; const dy = d.y - e.clientY; if (!d.on && Math.abs(dy) < 6) return; d.on = true; d.p.push([performance.now(), e.clientY]); if (d.p.length > 8) d.p.shift(); box.classList.add('drag'); d.at = d.h0 + dy; body.style.height = Math.max(0, Math.min(d.st[d.st.length - 1][1], d.at)) + 'px'; box.style.transform = d.at < 0 ? `translateY(${Math.min(90, -d.at)}px)` : ''; });
  const end = e => { if (!d) return; const o = d; d = null; if (!o.on) return; slid = performance.now(); box.classList.remove('drag'); box.style.transform = '';
    if (e.type !== 'pointerup') return sheetShow(id, hs); const now = performance.now(), a = o.p.find(p => now - p[0] < 110) || o.p[o.p.length - 1], v = (e.clientY - a[1]) / Math.max(16, now - a[0]), last = o.st[o.st.length - 1]; /* dots a millisecond over the last tenth of a second, down is more than 0 */
    if (v < -.3) return sheetShow(id, (o.st.find(x => x[1] > o.at) || last)[0]); if (v > .3 && o.at > 4) return sheetShow(id, o.st.filter(x => x[1] < o.at).pop()[0]); if (v > .3 || o.at < -26) return s.shut();
    sheetShow(id, o.st.reduce((b, x) => Math.abs(x[1] - o.at) < Math.abs(b[1] - o.at) ? x : b)[0]); };
  g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
  g.addEventListener('click', e => { if (slid && performance.now() - slid < 400) { slid = 0; e.stopPropagation(); e.preventDefault(); } }); /* the end of a drag is not also a press */
  if (body.firstElementChild) new ResizeObserver(() => { if (shOpen === id && !d) sheetShow(id, hs); }).observe(body.firstElementChild);
}
new ResizeObserver(() => { if (shOpen) sheetShow(shOpen, hs); }).observe($('chart'));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && picked && view === 'map' && !ovTop() && !panel && $('onb').hidden && !$('chart').classList.contains('full')) act.unpick(); }, true); /* looked at before the other Escape keys, so one press closes one thing */
window.addEventListener('hashchange', () => setTimeout(() => { if (sheetOn()) backArm(); })); /* back on the map with the sheet still up: Back closes it first */
function drawHits() {
  $('chart').classList.toggle('pick', Boolean(picked)); /* one thing at a time: the tapped point takes the place of the welcome card, the notes and the chips */
  if (!picked) { const had = $('hitsBox').contains(document.activeElement), was = hsFor; $('hits').innerHTML = ''; hsFor = null; wantDepth = false; sheetHide('hitsBox'); if (had) cv.focus({preventScroll: true}); if (was) ovTidy(); readout(); return; }
  const val = (v, word) => v == null ? '' : layer === 'chl' ? chlSay(v) + ' mg/m³' : layer === 'temp' ? v.toFixed(1) + '°F' : layer === 'cur' ? Math.hypot(v[0], v[1]).toFixed(1) + ' kt ' + (word ? 'toward ' : '') + L.compass(Math.atan2(v[0], v[1]) * 180 / Math.PI) : (layer === 'wind' ? Math.round(Math.hypot(v[0], v[1])) + ' kt ' : Math.hypot(v[0], v[1]).toFixed(1) + ' ft ') + (word ? 'from ' : '') + L.compass(Math.atan2(-v[0], -v[1]) * 180 / Math.PI);
  const lv = layer && lay && lay.g ? L.gridAt(lay.g, picked.lat, picked.lon) : null, bs = BRK && brk && layer === 'temp' && lay && lay.g ? brkSay(lay.g, picked.lat, picked.lon) : '', est = layer === 'chl' && lv != null && lay.g.e && lay.g.e[Math.round((picked.lat - lay.g.la0) / lay.g.dla) * lay.g.m + Math.round((picked.lon - lay.g.lo0) / lay.g.dlo)], dry = (() => { const a = tileDepth(picked.lat, picked.lon), z = a != null ? a : bil(dGrid, picked.lat, picked.lon); return z != null && z >= 0; })(), lt = lv == null ? (layer && lay && lay.g && !dry ? LAYERS[layer] + (layer === 'chl' || lay.g.gaps ? (picked.lat < lay.g.la0 || picked.lat > lay.g.la0 + (lay.g.n - 1) * lay.g.dla || picked.lon < lay.g.lo0 || picked.lon > lay.g.lo0 + (lay.g.m - 1) * lay.g.dlo ? ': this point is outside the picture that was loaded' : ': no reading at this point (usually cloud)') : ': no reading at this point. Any color here is carried over from the nearest reading') : '') : dry && est && est !== 2 ? '' /* a coarse estimate that reaches ashore says nothing about the land */ : LAYERS[layer] + ' there: ' + val(lv, 1) + (layer === 'chl' || lay.g.gaps ? chlNote(lay.g, picked.lat, picked.lon) : '') + (bs ? '. ' + bs : '');
  /* the forecast for that one point, every 6 hours, read from the hours already loaded */
  const wk = !onlyTrip && layer && fc && fc.lays.length > 2 ? fc.lays.filter((x, i) => i % 2 === 0 && x.hour).map(x => [x.g.t, val(L.gridAt(x.g, picked.lat, picked.lon))]) : [], week = wk.some(x => x[1]) ? `<h2>${LAYERS[layer]} at that point, next 7 days</h2><p>From the ${MODEL[layer].src.toLowerCase()}${layer === 'temp' ? '' : '. Directions are where the ' + (layer === 'cur' ? 'water is going' : layer + (layer === 'wave' ? 's come' : ' comes') + ' from')}.</p><div class="scroll"><table class="fct"><tr>${wk.map(x => '<th scope="col">' + wkHour(x[0]) + '</th>').join('')}</tr><tr>${wk.map(x => '<td>' + (x[1] || 'none') + '</td>').join('')}</tr></table></div>` : '';
  const r = 14 / cam.s * 60 * Math.cos(picked.lat * Math.PI / 180), h = cfg().nofish ? [] : shown.filter(e => L.nm(picked.lat, picked.lon, e.lat, e.lon) <= r).sort((a, b) => b.t - a.t); /* No fish: the catches near a tapped point are not listed either */
  const site = picked.reef ? REEFS.sites.find(s => s.n === picked.reef) : reefsOn() ? reefSite(picked.lat, picked.lon) : null; /* a site's record may carry its publisher's address (site.u). It is not shown: nothing here leads out of the app, and the source is named in words */
  /* a wreck NOAA charted without a depth, and every reef piece, gets the depth of water at its coordinates from NOAA's depth survey. That is the bottom there, not the top of the wreck, and the words say so. */
  const ex = exact && exact.la === picked.lat && exact.lo === picked.lon ? exact.v : null, zd = ex != null ? ex : (z => z != null ? z : bil(dGrid, picked.lat, picked.lon))(tileDepth(picked.lat, picked.lon)), wd = zd != null && zd < 0 ? (ex == null ? 'about ' : '') + Math.round(-zd * 3.28084) + ' ft' : ''; wantDepth = ex == null; depthHad = zd != null;
  const zone = lanesOn() ? laneAt(picked.lat, picked.lon) : null, zt = zone ? 'Inside: ' + LANES.kinds[zone[0]] + (zone[1] ? ', ' + zone[1] : '') + '. From NOAA charts' : '', mark = picked.wreck || picked.rock || picked.reef || picked.ground || picked.mine;
  /* name: what the point is, in a few words. fact: the one thing most wanted, its depth, then the layer's reading there and any catches. say: the rest */
  const pos = L.ddm(picked.lat, 1) + ', ' + L.ddm(picked.lon, 0), siteN = site ? (site.l || site.n) + (site.src ? '' : ' Reef') : '', cap = s => s.charAt(0).toUpperCase() + s.slice(1), same = (a, b) => String(a).toLowerCase().replace(/s$/, '') === String(b).toLowerCase().replace(/s$/, '');
  const name = mark ? String(picked.name || (picked.wreck ? 'Wreck' : ROCKW[picked.kd].replace(' charted by NOAA', ''))) : siteN || (zone ? LANES.kinds[zone[0]] : '') || pos;
  const none = !navigator.onLine ? 'No depth saved for this water' : charts.some(c => c.g && !c.g.holes && picked.lon >= c.x0 && picked.lon <= c.x1 && my(picked.lat) >= c.y0 && my(picked.lat) <= c.y1) ? 'No depth on record here' : 'Depth coming';
  const top = picked.wreck || picked.rock ? picked.depth : null, deep = [top ? (picked.wreck ? 'top of wreck ' : 'top ') + top + ' ft' : '', wd ? (mark ? 'bottom ' : 'depth ') + wd : zd != null ? mark ? '' : 'land' : top ? '' : none].filter(Boolean).join(', ') || 'no water depth here';
  const fact = [cap(deep), lv == null || dry && est && est !== 2 ? '' : val(lv, 1) + (est && est !== 2 ? ' (estimate)' : ''), h.length ? plural(h.length, 'catch', 'catches') : ''].filter(Boolean).join(' \u00b7 ');
  const say = picked.wreck ? 'Wreck charted by NOAA' + (wreckSay(picked.q, picked.yr) ? '. ' + wreckSay(picked.q, picked.yr) : '') : picked.rock ? ROCKW[picked.kd] + '. ' + (picked.q === 1 ? 'Found by a NOAA survey' : picked.q === 2 ? 'NOAA has a measured depth for it' : 'Charted as showing above water at some tide') + (picked.kd === 1 ? '. NOAA does not say what it is' : picked.kd > 1 ? '. The mark is its charted position, or the middle where NOAA draws an area' : '')
    : picked.reef ? [cap([picked.kind && !same(picked.kind, picked.name) ? picked.kind : '', picked.what].filter(Boolean).join(', ')), picked.src || picked.reef + ' Reef, a New Jersey artificial reef. From New Jersey DEP artificial reef records', wd ? 'Bottom depth from NOAA\u2019s depth survey' : ''].filter(Boolean).join('. ')
    : picked.ground ? 'Fishing ground' + (picked.fish > 0 ? '. Listed for ' + FISHES.filter(f => picked.fish & f[0]).map(f => f[1]).join(', ') : '') + (picked.fish < 0 ? '. Named on NOAA charts; the dot is the middle of the charted area' : ". From New Jersey's survey of ocean fishing grounds; the dot is the survey's position for a wider area") : picked.mine ? 'Your spot' : site ? site.src ? 'Inside this reef site. ' + site.src : 'Inside a New Jersey artificial reef site. From New Jersey DEP artificial reef records' : '';
  name === pos ? sheetSay('hitsBox', L.ddm(picked.lat, 1), L.ddm(picked.lon, 0) + ' \u00b7 ' + fact) : sheetSay('hitsBox', name, fact); /* open water: the strip has the two presses beside it, so the position takes both lines, latitude over longitude, and is never cut short */ $('hitsBox').classList.toggle('mine', !!picked.mine); /* the strip's two presses: Add spot (not for a spot that is already yours) and Weather, for this exact point */
  $('hits').innerHTML = `<div class="shi hin"><p class="dk"><b>${esc(name)}</b><br>${esc(fact)}</p><p>${[say && esc(say), zt && esc(zt), lt, name === pos ? '' : pos].filter(Boolean).join('<br>')}</p><p id="hitsW"></p><div class="row wrap">${picked.mine ? '' : '<button type="button" data-a="spotsave">Add spot</button>'}<button type="button" data-a="ptwx">Weather</button></div>`
    + (h.length ? '<h2>' + plural(h.length, 'catch', 'catches') + ' within ' + (r < 1 ? r.toFixed(1) : Math.round(r)) + ' miles of that point</h2>' : '') + h.slice(0, 40).map(e => { const c = e.cond || {}, w = L.temp(e); return row(e).replace(/<time>.*?<\/time>/, `<time>${day(e.t)}</time>`).replace(/<\/span><\/button>$/, `<q>${esc([w != null ? 'water ' + w + '°F' : '', c.wind != null ? 'wind ' + c.wind + ' kt ' + L.compass(c.windDir) : '', c.wave != null ? 'seas ' + c.wave + ' ft' : '', L.tideText(c.tide)].filter(Boolean).join(', '))}</q></span></button>`); }).join('') + (h.length > 40 ? `<p>Zoom in to see the other ${h.length - 40}.</p>` : '') + week + '</div>';
  if (isDesk()) sheetShow('hitsBox', 1); else if (!sheetOn()) sheetHide('hitsBox'); else { const fresh = picked !== hsFor || shOpen !== 'hitsBox'; if (fresh) keyPk = false; sheetShow('hitsBox', fresh ? 1 : hs); hsFor = picked; } readout(); pinExact(picked);
}
/* ---------- ocean layers: water temp, current, wind and waves. Under one trip they show that day; otherwise the forecast (further down) ---------- */
/* NOAA's servers do not let a web page read them, so those requests go to /erddap on this site and Netlify passes them on (the _redirects file). */
const LAYSHORT = {'Water temp': 'Temp', 'Chlorophyll': 'Chloro', 'Temp breaks': 'Breaks'}, LAYERS = {temp: 'Water temp', chl: 'Chlorophyll', cur: 'Current', wind: 'Wind', wave: 'Waves'}, layCache = new Map();
let layer = '', lay = null;
const jget = (u, ms = 25000) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); return fetch(u, {signal: c.signal}).then(r => r.ok ? r.json() : Promise.reject(r.status)).finally(() => clearTimeout(t)); }; /* a request that hangs is dropped after 25 seconds, so a layer can never sit on Getting forever */
const bget = (u, ms = 25000) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); return fetch(u, {signal: c.signal}).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).finally(() => clearTimeout(t)); };
const erd = (id, vars, time, a, st, ms) => jget('erddap/griddap/' + id + '.json?' + encodeURIComponent(vars.map(v => `${v}[(${time})][(${a.la0}):${st}:(${a.la1})][(${a.lo0}):${st}:(${a.lo1})]`).join(',')), ms).then(j => L.grid(j.table) || Promise.reject(0));
/* the picture nearest the trip's time, or nothing if the nearest one is further off than tol */
const near = (id, vars, a, st, tol) => erd(id, vars, new Date(a.t).toISOString(), a, st).catch(() => erd(id, vars, 'last', a, st)).then(g => Math.abs(g.t - a.t) <= tol ? g : Promise.reject(0));
/* Chlorophyll: how green the water is, from NOAA's VIIRS satellites (NOAA-20 and NOAA-21) at about half a mile to a dot, one pass each a day. It lives on a different NOAA server from the water temp, reached through /cwerd on this site (the _redirects file). Kept as the logarithm of mg per cubic meter, because clear ocean and a green bay differ a hundredfold.
   Cloud hides much of any one day, so there are four pictures to choose from (d7 is the 3-day rule carried back to seven days with a pass, never more than nine days; its older days are only fetched while water is still unseen):
   live  - the passes of the newest day only. Sharpest and newest; cloud shows as gaps and nothing is filled.
   d3    - the three newest days with a pass (never reaching back more than five days). Each dot takes its newest clear reading, not an average, because an average smears a color edge that has moved.
   clear - the 3-day picture with every remaining hole filled from NOAA's own coarser products: the weekly picture (2.5 miles to a dot), then the gap-free analysis (DINEOF, 1.3 miles, computed weeks behind). Filled dots are marked, and the key says how old they are. */
const CW = 'cwerd/griddap/', CHLD = ['noaacwN20VIIRSchlNSWUSDaily', 'noaacwN21VIIRSchlaNSWUSDaily'], CHLW = 'noaacwN20VIIRSchlaWeekly', CHLF = 'noaacwNPPN20S3ASCIDINEOF2kmDaily', CHLMODES = {live: 'Live', d3: '3-day', d7: '7-day', clear: 'Clear'};
const chlMode = () => CHLMODES[cfg().chl] ? cfg().chl : 'd3';
const chlTimes = id => keep('chlT|' + id, () => jget(CW + id + '.json?time', 30000).then(j => j.table.rows.map(r => Date.parse(r[0])).filter(t => t === t)));
const chlSlice = (id, when, a, res) => keep(['chlS', id, when, a.la0, a.la1, a.lo0, a.lo1].join('|'), () => { const st = Math.max(1, Math.ceil((a.la1 - a.la0) / res / 130)); const q = encodeURIComponent(`chlor_a[${when}][(0.0)][(${a.la1}):${st}:(${a.la0})][(${a.lo0}):${st}:(${a.lo1})]`), rows = () => jget(CW + id + '.json?' + q, 30000).then(j => { j.table.rows.forEach(r => r.splice(1, 1)); return L.grid(j.table) || Promise.reject(0); }); const ask = ms => bget(CW + id + '.dods?' + q, ms).then(b => L.dods(b) || rows()); const t0 = Date.now(); return ask(27000).catch(x => x === 0 || x > 399 && x < 500 || Date.now() - t0 > 8000 ? Promise.reject(x) : ask(20000)); }); /* one quiet second try, only when the first was turned away quickly. When NOAA took the whole time and still gave nothing, a second ask gave nothing either and held the picture up another 20 seconds (measured, 5 of 5), so that pass is left out and the key says the picture is short. NOAA's server takes 1 to 16 seconds a pass depending on the hour, and cutting a slow ask short to ask again only made it slower (measured), so the first ask gets the full time. An answer that says there is nothing (a 4xx, or an empty picture) is not asked for twice */ /* asked for as bare numbers, a sixteenth the size of the same picture as rows of text; if that answer cannot be read, the rows are asked for instead */ /* each day's picture is kept by itself, so Live, 3-day and Clear share what is already here */
const DAY = 864e5, dayOf = t => Math.floor(t / DAY);
/* step: called with the picture so far each time a pass arrives (marked more: still loading), so the map shows readings as they come and does not wait for the slowest answer. The finished picture is the same as if nothing had been shown early. */
async function chlGet(a, t, mode, step, slow, src) { /* src: where the pictures come from when it is not NOAA asked box by box: the bundles of this site's own store, already on the device (see chlSrc). The picture is put together by the very same rules either way */ /* slow: nobody is waiting for this picture, so its passes are asked for one at a time and do not crowd out the asks for water that is on the screen */ /* t: the day of a past trip, or nothing for the newest */
  mode = mode || chlMode(); let miss = 0; const lost = () => { miss++; return null; }, iso = x => '(' + new Date(x).toISOString().slice(0, 19) + 'Z)', no = why => Promise.reject({why});
  const lists = src ? CHLD.map(id => src.T[id] || null) : await Promise.all(CHLD.map(id => chlTimes(id).catch(() => null))); if (!lists.some(Boolean)) throw 0;
  const all = lists.flatMap((l, k) => (l || []).map(x => [x, CHLD[k]])).sort((p, q) => q[0] - p[0]), top = t ? dayOf(t) : all.length ? dayOf(all[0][0]) : 0;
  const wide = mode === 'd7' || mode === 'clear', inWin = all.filter(p => dayOf(p[0]) <= top && dayOf(p[0]) > top - (wide ? 9 : 5)), days = [...new Set(inWin.map(p => dayOf(p[0])))].slice(0, mode === 'live' ? 1 : wide ? 7 : 3);
  if (mode === 'live' && t && days[0] !== top) return no('No satellite pass on that day, so there is no Live chlorophyll picture for it. Try 3-day, 7-day or Clear');
  /* the gap-free analysis doubles as a map of where water is, so the key can say how much of it cloud hid */
  /* for a past day a fill picture may be older than the day (the key gives its date), never from after it; a day newer than the last fill picture gets that last one, as today does */
  const near = (id, res) => (src ? (id === CHLF ? src.fill() : src.week()) : t ? chlSlice(id, iso(t), a, res).catch(() => chlSlice(id, 'last', a, res)) : chlSlice(id, 'last', a, res)).catch(lost), fillAsk = () => near(CHLF, 1 / 48), fillP = mode === 'clear' || !step ? fillAsk() : null, weekP = /* on the live map the gap-free picture is asked for after the passes (see fillLate) unless Clear needs it to fill with: NOAA's server works through one device's asks a couple at a time, and the readings matter more than the count of what cloud hid */ mode === 'clear' ? near(CHLW, .0375).then(g => g && (!t || g.t < t + 4 * DAY && g.t > t - 14 * DAY) ? g : null) : null;
  let g = null, wat = null, mask = null, N = 0, seen = 0, water = 0, shown = 0; const got = [], at = (o, i) => L.gridAt(o, g.la0 + Math.floor(i / g.m) * g.dla, g.lo0 + (i % g.m) * g.dlo); /* got: every pass that has arrived, with the place of its day in days */
  /* d: which day's picture each dot came from (a place in days, counted from 1), so a tap can give the date of that one reading. e: 0 a reading of the newest three days, 2 an older reading the Clear picture took from days four to seven, 3 and 4 filled in from the weekly picture and the gap-free estimate (1: filled in, in a picture kept before these were told apart) */
  const start = src => { N = src.n * src.m; g = {la0: src.la0, lo0: src.lo0, dla: src.dla, dlo: src.dlo, n: src.n, m: src.m, b: null, a: new Float32Array(N).fill(NaN), e: mode === 'clear' ? new Uint8Array(N) : null, d: new Uint8Array(N), days: [], t: src.t, t0: src.t, kind: mode, fills: []}; wat = new Uint8Array(N); if (mask) for (let i = 0; i < N; i++) if (at(mask, i) != null) wat[i] = 1; };
  const add = (list, late) => { for (const o of list) { if (!g) start(o); if (o.n !== g.n || o.m !== g.m) continue; g.days.push(o.t); const k = g.days.length; let used = 0; for (let i = 0; i < N; i++) if (g.a[i] !== g.a[i] && o.a[i] === o.a[i]) { g.a[i] = o.a[i]; g.d[i] = k; if (late && g.e) g.e[i] = 2; used++; } if (used) g.t0 = Math.min(g.t0, o.t); } seen = water = 0; for (let i = 0; i < N; i++) { const ok = g.a[i] === g.a[i]; if (ok) seen++; if (ok || wat[i]) water++; } };
  /* build: the picture from the passes in hand, made afresh each time so the order they arrived in does not matter: the newest three days first, newest pass first, then for 7-day and Clear two older days at a time, stopping as soon as the satellite has seen all of this water. Gives back how much the newest three days saw. */
  const newest = (k0, k1) => got.filter(x => x[0] >= k0 && x[0] < k1).map(x => x[1]).sort((p, q) => q.t - p.t), full = () => g && (mask ? water - seen <= water * .01 : seen === N);
  const build = () => { g = null; N = seen = water = 0; add(newest(0, 3)); const s3 = seen; if (wide) for (let k = 3; k < days.length && !full(); k += 2) add(newest(k, k + 2), 1); return s3; };
  const tick = now => { if (!step || !now && Date.now() - shown < 700) return; build(); if (!g || !seen) return; shown = Date.now(); step(Object.assign({}, g, {a: g.a.map(v => Math.log10(Math.max(.01, v))), more: 1, hid: null, seen: null, seen3: null}), !!now); }; /* the second word to step: every pass of the newest three days is in */
  const one = p => (src ? src.pass(p) : chlSlice(p[1], iso(p[0]), a, .0075)).then(o => { got.push([days.indexOf(dayOf(p[0])), o]); tick(); }, lost), pull = async ds => { const l = inWin.filter(p => ds.includes(dayOf(p[0]))); if (slow) for (const p of l) await one(p); else await Promise.all(l.map(one)); };
  const p3 = pull(days.slice(0, 3)), fillLate = !fillP && !slow ? fillAsk() : null; /* the gap-free picture is asked for in the same moment as the passes, after them in line. Asked for only once the passes were in, or once the first was, it held the finished picture up 4 to 11 seconds on a slow hour (measured), and 7-day cannot reach back for older days until it has arrived */
  await p3; tick(1); /* every reading of the newest three days is on the map before the gap-free picture (used only to say how much cloud hid, and to fill Clear) has to arrive */
  const [m, week] = await Promise.all([fillP || fillLate || (got.length || wide ? fillAsk() : null) /* no pass arrived and none older will be asked for: there is no picture, so it is not held up a further 27 seconds for the gap-free one (measured when NOAA was failing) */, weekP]), fill = (mask = m) && (!t || mask.t < t + 4 * DAY) ? mask : null;
  let seen3 = build();
  /* 7-day and Clear reach further back only while water is still unseen: on a clear week nothing more is fetched than 3-day needs. The older days are asked for together, not two and then two, which halves the wait; they are still used two days at a time, so the picture is the same */
  if (wide && days.length > 3 && !full()) { await pull(days.slice(3)); seen3 = build(); }
  if (!g && mode !== 'clear') return t ? no(all.length && t < all[all.length - 1][0] ? 'No chlorophyll picture is on record for that day' : 'No satellite pass within ' + (wide ? 'nine' : 'five') + ' days of that day, so there is no ' + CHLMODES[mode] + ' chlorophyll picture for it. Try Clear') : Promise.reject(0);
  if (!g) { const src = fill || week; if (!src) return t ? no('No chlorophyll picture is on record for that day') : Promise.reject(0); start(src); add([]); }
  g.part = miss > 0 || !!(src && src.short()); /* part: a picture NOAA has did not arrive, so this one is short of what it should hold */
  g.hid = mask && water ? 1 - seen / water : null; g.seen = water ? seen / water : null; g.seen3 = water ? seen3 / water : null; /* how much of the water in this picture the satellite did not see, and how much it saw in the newest three days alone */
  if (mode === 'clear') { for (const [o, name, code] of [[week, 'weekly picture', 3], [fill, 'gap-free estimate', 4]]) { if (!o) continue; let used = 0; for (let i = 0; i < N; i++) if (g.a[i] !== g.a[i]) { const v = at(o, i); if (v != null) { g.a[i] = v; g.e[i] = code; used++; } } if (used) g.fills.push([name, o.t, code]); } if (!g.days.length) g.seen = g.seen3 = 0; g.left = water ? Math.max(0, 1 - filled(g) / water) : 0; }
  for (let i = 0; i < g.a.length; i++) g.a[i] = Math.log10(Math.max(.01, g.a[i]));
  if (mode === 'clear' && !filled(g)) return t ? no('No chlorophyll picture is on record for that day') : Promise.reject(0);
  return g;
}
/* The last picture of each kind is also kept on the phone, so it still shows with no service, marked with its date. */
const chlPack = g => ({la0: g.la0, lo0: g.lo0, dla: g.dla, dlo: g.dlo, n: g.n, m: g.m, t: g.t, t0: g.t0, kind: g.kind, hid: g.hid, seen: g.seen, seen3: g.seen3, left: g.left, fills: g.fills, days: g.days, d: g.d ? Array.from(g.d) : null, a: Array.from(g.a, v => v === v ? +v.toFixed(3) : null), e: g.e ? Array.from(g.e) : null});
const chlOpen = j => j && j.a ? Object.assign({}, j, {b: null, a: Float32Array.from(j.a, v => v == null ? NaN : v), e: j.e ? Uint8Array.from(j.e) : null, d: j.d ? Uint8Array.from(j.d) : null, old: 1}) : null;
const chlK = a => 'chl|' + chlMode() + '|' + [a.la0, a.la1, a.lo0, a.lo1], chlSt = a => Math.max(1, Math.ceil((a.la1 - a.la0) / .0075 / 130)); /* chlSt: every how many of NOAA's dots a picture of that water takes (as chlSlice asks) */
/* The wide picture's water: the region the view is in, out to whole degrees, so every device in a region asks for the very same addresses and a copy kept at this site (one in each of the host's data centers, for a week a pass) serves them all. all: the whole view is inside it. */
/* chlWarm: has this device had that wide picture in the last week (a note of when, in this browser's own storage; nothing of the log)? With a second word, notes that it has now. */
const chlWarm = (k, set) => { let o = {}; try { o = JSON.parse(lsGet('chlw')) || {}; } catch (_) {} if (set) { o[k] = Date.now(); for (const x in o) if (Date.now() - o[x] > 7 * DAY) delete o[x]; try { localStorage.setItem('chlw', JSON.stringify(o)); } catch (_) {} } return Date.now() - (o[k] || 0) < 7 * DAY; };
const chlWide = v => { const B = REGIONS.map(r => ({la0: Math.floor(r.box[0]), la1: Math.ceil(r.box[2]), lo0: Math.floor(r.box[1]), lo1: Math.ceil(r.box[3])})), x = (v.lo0 + v.lo1) / 2, y = (v.la0 + v.la1) / 2, b = B.find(b => v.la0 >= b.la0 && v.la1 <= b.la1 && v.lo0 >= b.lo0 && v.lo1 <= b.lo1), c = b || B.find(b => y >= b.la0 && y <= b.la1 && x >= b.lo0 && x <= b.lo1); return c ? Object.assign(c, {all: !!b}) : null; };
async function chlNow(a, step, slow) { const m = chlMode(), k = chlK(a); try { const g = await keep(k, () => chlGet(a, 0, m, step, slow)); if (g.part) setTimeout(() => kept.delete(k), 6e4); else fcPut(k, chlPack(g)); return g; } /* a short picture is not kept: the next look asks again */ catch (x) { const g = chlOpen(await fcTake(k, 14 * DAY)); if (g) return g; throw x; } }
/* ---------- chlorophyll from this site's own store ----------
   NOAA's server takes 4 to 13 seconds for one day of one patch of water and turns away about a third of all asks, so the live map no longer waits on it.
   This site keeps NOAA's daily pictures itself, cut into fixed pieces at four widths (functions/_chl.js fetches them as NOAA publishes them). For each piece there are two
   bundles: "new" (the newest three days of both satellites and NOAA's gap-free picture) and "old" (the four days before, and the weekly picture). The app fetches the "new"
   bundle of each piece under the view (one to four requests), and Live and 3-day are put together on the device from those; 7-day and Clear add the "old" bundles,
   which are fetched in the background once the first picture is drawn. So changing between the four needs no service and takes a few hundredths of a second.
   The bundles are also kept on the device (the newest 40, about 10 MB at most), so the pictures open with no service, saying they are kept if no newer one could be had.
   Every date shown is NOAA's own, read from the picture itself. Where the store has no bundle for the water in view (outside the regions, or a store still filling), and for the
   closest zooms (full detail, a reading every 0.45 nautical miles, which is not stored), NOAA is asked as before (the chlorophyll part of loadFc). */
const CHG = {la0: 59.99625, lo0: -142.38375, d: .0075, n: 8000, m: 12000}, chlZip = typeof DecompressionStream === 'function', CHL_FRESH = 6e5; /* CHG: NOAA's daily grid, as in functions/_chl.js. CHL_FRESH: a bundle older than ten minutes is checked against the store again, behind the picture */
/* Which pieces cover the view. The width is the finest at which the longer side of the view fits in one piece (128 readings), so a view takes at most four pieces. zoom: closer than the finest stored width. Nothing: the view is not one the store can serve. */
const chlPlan = v => { if (!chlZip) return null; const G = CHG, sp = Math.max(v.la1 - v.la0, v.lo1 - v.lo0) / G.d; let raw = 0; while (raw < 4 && (128 << raw) < sp) raw++;
  const l = Math.max(1, raw), Z = 128 << l, st = 1 << l, r0 = (G.la0 - v.la1) / G.d, r1 = (G.la0 - v.la0) / G.d, c0 = (v.lo0 - G.lo0) / G.d, c1 = (v.lo1 - G.lo0) / G.d; if (!(r0 >= 0 && c0 >= 0 && r1 > r0 && c1 > c0)) return null;
  const iA = Math.floor(r0 / Z), iB = Math.floor(r1 / Z), jA = Math.floor(c0 / Z), jB = Math.floor(c1 / Z); if ((iB - iA + 1) * (jB - jA + 1) > 9 || (iB + 1) * Z > G.n || (jB + 1) * Z > G.m) return null;
  const tiles = []; for (let i = iA; i <= iB; i++) for (let j = jA; j <= jB; j++) { const laN = G.la0 - i * Z * G.d, loW = G.lo0 + j * Z * G.d; tiles.push({i, j, name: l + '/' + i + '/' + j, la0: G.la0 - ((i + 1) * Z - st) * G.d, lo0: loW, in: REGIONS.some(r => r.box[0] < laN && r.box[2] > laN - Z * G.d && r.box[1] < loW + Z * G.d && r.box[3] > loW)}); } /* in: the piece touches a region, where the store's list of pieces is complete, so "no such piece" means no water */
  return {l, zoom: !raw, tiles, k: [l, iA, iB, jA, jB] + (raw ? '' : ',z'), n: 128 * (iB - iA + 1), m: 128 * (jB - jA + 1), la0: G.la0 - ((iB + 1) * Z - st) * G.d, lo0: G.lo0 + jA * Z * G.d, dd: st * G.d, iB, jA}; };
const chlBlank = (pl, t) => ({la0: pl.la0, lo0: pl.lo0, dla: pl.dd, dlo: pl.dd, n: pl.n, m: pl.m, t, a: new Float32Array(pl.n * pl.m).fill(NaN), b: null});
/* One bundle opened: every answer in it as a grid, by product and time. An answer that cannot be read is left out (the picture then says it is short). */
const gunzip = u => new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
async function chlOpenB(buf) { const u = new Uint8Array(buf); if (u.length < 8 || u[0] !== 71 || u[1] !== 72 || u[2] !== 66 || u[3] !== 49) return null;
  const n = new DataView(u.buffer, u.byteOffset).getUint32(4), h = JSON.parse(new TextDecoder().decode(u.subarray(8, 8 + n))), g = new Map(); let p = 8 + n; const jobs = [];
  for (const x of h.m) { const part = u.slice(p, p + x.len); p += x.len; jobs.push((part[0] === 31 && part[1] === 139 ? gunzip(part) : Promise.resolve(part.buffer)).then( /* compressed or not is told from the bytes themselves (a gzip stream starts 1f 8b), not from the heading */b => { const o = L.dods(b); if (o && Math.abs(o.t - x.t) < 5000) g.set(x.id + '|' + x.t, o); }, () => {})); } /* the answer's own time has to be the one the heading names */
  if (p !== u.length) return null; await Promise.all(jobs); return {made: h.at, old: h.old, g}; } /* old: a "new" bundle's word on whether its piece has an "old" bundle in the store (1 or 0; nothing from bundles written before the store said) */
/* The bundles kept on this device: in the same store as the map pictures, with a list of what is there (name, when fetched, size). */
let chlIdx = []; try { chlIdx = JSON.parse(lsGet('chlidx')) || []; } catch (_) {}
const chlUrl = n => '/chlstore/' + n, chlIdxSave = () => { try { localStorage.setItem('chlidx', JSON.stringify(chlIdx)); } catch (_) {} };
async function chlTake(n) { const e = chlIdx.find(x => x[0] === n); if (!e || !mapCache) return null; try { const r = await mapCache.match(chlUrl(n)); return r ? {at: e[1], buf: await r.arrayBuffer()} : null; } catch (_) { return null; } }
async function chlPut(n, buf) { if (!mapCache) return; try { await mapCache.put(chlUrl(n), new Response(buf)); chlIdx = chlIdx.filter(x => x[0] !== n); chlIdx.push([n, Date.now(), buf.byteLength]); let sum = chlIdx.reduce((s, x) => s + x[2], 0); while (chlIdx.length > 40 || sum > 10e6) { const x = chlIdx.shift(); sum -= x[2]; mapCache.delete(chlUrl(x[0])); } chlIdxSave(); } catch (_) {} }
const chlTouch = n => { const e = chlIdx.find(x => x[0] === n); if (e) { e[1] = Date.now(); chlIdx = chlIdx.filter(x => x !== e); chlIdx.push(e); chlIdxSave(); } };
/* One bundle from the store: {st: 200, g, made} with the grids, {st: 204} for a piece the store does not hold on purpose, {st: 404} for one it does not hold yet. Fails when the store did not answer. */
async function chlAsk(name, low) { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
  try { const r = await fetch('cwerd/kept/' + name, Object.assign({signal: c.signal}, low ? {priority: 'low'} : {})); if (r.status === 204 || r.status === 404) return {v: {st: r.status, at: Date.now()}}; if (r.status !== 200) throw r.status;
    const buf = await r.arrayBuffer(), o = await chlOpenB(buf); if (!o || !o.g.size) throw 0; return {v: {st: 200, g: o.g, made: o.made, old: o.old, at: Date.now()}, buf}; } finally { clearTimeout(t); } }
/* chlBun: a bundle by name, from memory, else from this device (shown at once, and checked against the store behind the picture when it is over ten minutes old), else from the store.
   dev: it came from this device and has not been checked since. busy: that check is under way. When a check brings a newer bundle, or ends either way for one marked dev, the picture is put together again (chlNews). */
const chlB = new Map(); let chlNT = 0, chlMiss = 0; /* chlMiss: how many full-detail close-ups in a row NOAA has not given */
const chlNews = () => { clearTimeout(chlNT); chlNT = setTimeout(() => { if (layer === 'chl' && !onlyTrip && fc && fc.b) { fc.key = ''; loadFc(); } }, 60); };
async function chlRenew(name, e) { const v = e.v; if (!v || v.busy || !navigator.onLine || Date.now() - (e.tried || 0) < 6e4) return; v.busy = 1; e.tried = Date.now(); let news = !!v.dev;
  try { const r = await chlAsk(name, 1); if (r.v.st === 200) { if (r.v.made !== v.made) { news = true; chlPut(name, r.buf); } else chlTouch(name); e.v = r.v; e.p = Promise.resolve(r.v); } else v.busy = 0; } /* the store has let go of it: what is here stays, named as kept */
  catch (_) { v.busy = 0; } if (news) chlNews(); }
function chlBun(name, low) { let e = chlB.get(name);
  if (e) { const v = e.v; if (v && v.st === 404 && Date.now() - v.at > (name.endsWith('/old') ? 9e5 : 12e4)) chlB.delete(name); /* not in the store two minutes ago: ask again. An "old" bundle that was not there is left a quarter of an hour: the picture is whole without it and says it is short of older days */ else { chlB.delete(name); chlB.set(name, e); if (v && v.st === 200 && Date.now() - v.at > CHL_FRESH) chlRenew(name, e); return e.p; } }
  e = {v: null, tried: 0}; e.p = (async () => { const d = await chlTake(name), o = d && await chlOpenB(d.buf).catch(() => null);
    if (o && o.g.size) { e.v = {st: 200, g: o.g, made: o.made, old: o.old, at: d.at, dev: Date.now() - d.at > CHL_FRESH ? 1 : 0}; if (e.v.dev) chlRenew(name, e); return e.v; }
    const r = await chlAsk(name, low); if (r.buf) chlPut(name, r.buf); return e.v = r.v; })();
  e.p.catch(() => { if (chlB.get(name) === e) chlB.delete(name); }); chlB.set(name, e); while (chlB.size > 40) chlB.delete(chlB.keys().next().value); return e.p; }
/* What chlGet needs, from opened bundles (B: the "new" bundle of each piece of the plan, O: the "old" ones, or nothing): the times there are, each pass with its pieces side by side,
   and the gap-free and weekly pictures read onto the same dots (the nearest of their own dots, as chlGet takes them anyway). short: a piece that has a bundle lacks an answer another has, or lacks its older days. */
const chlSrc = (pl, B, O) => { const T = {}; let short = !!O && O.some((b, x) => !b.g && B[x].g);
  for (const s of [B, O || []]) for (const b of s) if (b.g) for (const k of b.g.keys()) { const q = k.indexOf('|'), id = k.slice(0, q); (T[id] = T[id] || new Set()).add(+k.slice(q + 1)); }
  for (const id in T) T[id] = [...T[id]].sort((a, b) => b - a);
  const fit = (c, p) => p && p.n === 128 && p.m === 128 && Math.abs(p.la0 - c.la0) < 1e-3 && Math.abs(p.lo0 - c.lo0) < 1e-3 && Math.abs(p.dla - pl.dd) < 1e-5 ? p : null, off = c => [(pl.iB - c.i) * 128, (c.j - pl.jA) * 128];
  const pass = p => { const key = p[1] + '|' + p[0], o = chlBlank(pl, 0); pl.tiles.forEach((c, x) => { const g = fit(c, B[x].g && B[x].g.get(key) || O && O[x].g && O[x].g.get(key)); if (!g) { if (B[x].g) short = true; return; } o.t = o.t || g.t; const [r0, c0] = off(c); for (let r = 0; r < 128; r++) o.a.set(g.a.subarray(r * 128, r * 128 + 128), (r0 + r) * pl.m + c0); }); return o.t ? Promise.resolve(o) : Promise.reject(0); };
  const coarse = (S, id) => { const o = chlBlank(pl, 0); if (S) pl.tiles.forEach((c, x) => { const t = S[x].g && (T[id] || []).find(t => S[x].g.has(id + '|' + t)), p = t && S[x].g.get(id + '|' + t); if (!p) { if (B[x].g) short = true; return; } o.t = o.t ? Math.min(o.t, p.t) : p.t; /* pieces fetched on different days: the older date is the one given */
      const [r0, c0] = off(c); for (let r = 0; r < 128; r++) for (let q = 0; q < 128; q++) { const v = L.gridAt(p, c.la0 + r * pl.dd, c.lo0 + q * pl.dd); if (v != null) o.a[(r0 + r) * pl.m + c0 + q] = v; } }); return o.t ? Promise.resolve(o) : Promise.reject(0); };
  return {T, pass, fill: () => coarse(B, CHLF), week: () => coarse(O, CHLW), short: () => short}; };
/* The live map's chlorophyll picture, from the store. Several pictures can go up and a better one replaces a lesser one (the number is its rank): 5 the finished picture;
   3 at the closest zooms, the store's finest picture while NOAA's full detail for the view is fetched; 2 for 7-day and Clear, the newest days while the older ones are fetched;
   1 the picture that was on the map, kept there (and named as not yet this view's) while the first of the others is on its way. */
async function chlLoad(v, a) {
  const m = chlMode(), pl = chlPlan(v), wide = m === 'd7' || m === 'clear', away = () => { if (lay && lay.g && lay.g.kind !== m) lay = {wait: 1}; return loadFc(1); }; /* away: NOAA is asked as before. A picture of another kind does not stay up while that takes its time */
  if (!pl) return away();
  const key = 'chl' + m + '|' + pl.k + (pl.zoom ? '|' + [a.la0, a.la1, a.lo0, a.lo1] : ''); if (fc && fc.key === key && !fc.fail) return;
  const mine = fc = {key, a: pl.zoom ? a : null, lays: [], b: 1, pk: pl.k}, p0 = lay && lay.g; let rank = 0;
  const put = (g, r) => { if (fc !== mine || r < rank) return; rank = r; const [lo, hi] = range([g]); mine.lays = [{g, src: ['Satellite', g.kind, pl.k, g.t, (g.days || []).length, filled(g), g.more ? 'loading' : '', g.next ? 'next' : '', g.closer || 0, g.old || 0, g.part ? 'short' : ''].join(' '), lo, hi}]; showFc(); };
  /* what is on the map stays for the eighth of a second this usually takes, so a change of picture does not flash empty; after that the map says it is getting the picture (or, for the same kind of picture over other water, that this view's is still loading) */
  if (!p0) { lay = {wait: 1}; paint(); } else setTimeout(() => { if (fc !== mine || rank) return; if (p0.kind === m && !p0.more) put(Object.assign({}, p0, {next: 1}), 1); else { lay = {wait: 1}; paint(); } }, 120);
  let B = null; try { B = await Promise.all(pl.tiles.map(c => chlBun(c.name + '/new'))); } catch (_) {}
  if (fc !== mine) return;
  if (!B || !B.some(b => b.g) || B.some((b, x) => b.st === 404 || b.st === 204 && !pl.tiles[x].in)) return away();
  let O = null, g = null;
  try {
    if (wide) { const oldP = Promise.all(pl.tiles.map((c, x) => B[x].old === 0 ? {st: 404} : chlBun(c.name + '/old').catch(() => ({st: 0})))); /* a piece whose "new" bundle says there is no "old" one yet is not asked for it */ O = await Promise.race([oldP, new Promise(r => setTimeout(r, 250))]);
      if (!O) { const part = await chlGet(null, 0, m, null, false, chlSrc(pl, B, null)).catch(() => null); if (fc !== mine) return; if (part) put(Object.assign(part, {more: 1, hid: null, seen: null, seen3: null}), 2); O = await oldP; if (fc !== mine) return; } }
    g = await chlGet(null, 0, m, null, false, chlSrc(pl, B, O));
  } catch (_) { g = null; }
  if (fc !== mine) return;
  if (!g) { mine.fail = 1; mine.hold = Date.now() + 2e4; setTimeout(paint, 20500); return showFc(); }
  const used = B.concat(O || []).filter(b => b.g); g.old = used.some(b => b.dev) ? used.some(b => b.dev && b.busy) ? 2 : 1 : 0;
  if (!pl.zoom) put(g, 5);
  else { /* closer than the store's finest: its picture goes up at once (or the full-detail one already on the map stays, if it covers the view), and NOAA is asked for full detail behind it */
    const base = p0 && p0.kind === m && !p0.more && !p0.wide && !p0.closer && !p0.next && Math.abs(p0.dla) < pl.dd - 1e-9 && p0.la0 <= v.la0 && p0.la0 + (p0.n - 1) * p0.dla >= v.la1 && p0.lo0 <= v.lo0 && p0.lo0 + (p0.m - 1) * p0.dlo >= v.lo1 ? p0 : g;
    put(Object.assign({}, base, {closer: 1}), 3);
    try { const c = await chlNow(a); if (fc !== mine) return; if (c.old && c.t < g.t || c.part && !g.part) throw 0; /* a kept close-up older than the store's picture does not replace it, nor one that is short of passes the store's picture has */ chlMiss = 0; rank = 0; put(c, 5); }
    catch (_) { if (fc !== mine) return; rank = 0; put(Object.assign({}, base, {closer: 2}), 5); const ms = [3e4, 12e4, 3e5][Math.min(2, chlMiss++)]; /* NOAA is not answering: asked again after half a minute, then two minutes, then every five, since there is a picture up already */
      mine.hold = Date.now() + ms; const again = () => { if (fc !== mine) return; if (!navigator.onLine) return setTimeout(again, 30500); mine.key = ''; mine.hold = 0; loadFc(); }; setTimeout(again, ms + 500); } }
  if (!wide && navigator.onLine) setTimeout(() => { if (fc === mine) pl.tiles.forEach((c, x) => { if (B[x].old !== 0) chlBun(c.name + '/old', 1).catch(() => {}); }); }, 400); /* what 7-day and Clear will want, fetched quietly now the picture is up */
}
window.addEventListener('online', () => { for (const e of chlB.values()) e.tried = 0; chlNews(); });
/* Water temp from satellites comes two ways. Blended (the picture used all along, and still the first choice): the MUR analysis, which fills every point every day by blending satellites, buoys and the days before, so it has no gaps but is smoothed, and under cloud it is an estimate. Latest and 3-day: NOAA's daily collated satellite readings (ACSPO L3S, about 1.4 miles to a dot) with nothing filled in, so cloud shows as gaps; 3-day gives each dot its newest clear reading from the three newest days. These two apply to the "Now" picture on the map; a past trip's day and the temp filled into entries still use the blended one. */
const SSTD = 'noaacwLEOACSPOSSTL3SnrtCDaily', SSTMODES = {blend: 'Blended', pass: 'Latest', d3: '3-day'}, sstMode = () => SSTMODES[cfg().sst] ? cfg().sst : 'blend';
const sstSlice = (when, a) => keep(['sstS', when, a.la0, a.la1, a.lo0, a.lo1].join('|'), () => { const st = Math.max(1, Math.ceil((a.la1 - a.la0) / .02 / 180)), q = encodeURIComponent(`sea_surface_temperature[${when}][(${a.la1}):${st}:(${a.la0})][(${a.lo0}):${st}:(${a.lo1})]`), tidy = g => { if (!g) return Promise.reject(0); for (let i = 0; i < g.a.length; i++) g.a[i] = g.a[i] > -5 && g.a[i] < 45 ? g.a[i] * 1.8 + 32 : NaN; return g; }; return bget(CW + SSTD + '.dods?' + q, 20000).then(b => L.dods(b) || jget(CW + SSTD + '.json?' + q, 30000).then(j => L.grid(j.table))).then(tidy); }); /* the compact answer marks "no reading" with -327.68 where the rows of text say null: anything outside -5 to 45 C is no reading */
async function sstGet(a, mode) {
  const iso = x => '(' + new Date(x).toISOString().slice(0, 19) + 'Z)', all = [...await chlTimes(SSTD)].sort((p, q) => q - p), top = all.length ? dayOf(all[0]) : 0, use = all.filter(x => dayOf(x) > top - 5).slice(0, mode === 'pass' ? 1 : 3);
  let miss = 0; const got = (await Promise.all(use.map(x => sstSlice(iso(x), a).catch(() => { miss++; return null; })))).filter(Boolean).sort((p, q) => q.t - p.t); if (!got.length) throw 0;
  const s = got[0], N = s.n * s.m, g = {la0: s.la0, lo0: s.lo0, dla: s.dla, dlo: s.dlo, n: s.n, m: s.m, b: null, a: new Float32Array(N).fill(NaN), d: new Uint8Array(N), days: [], t: s.t, t0: s.t, kind: mode, gaps: 1, part: miss > 0}; /* gaps: drawn like chlorophyll, with the no-reading pattern and nothing carried in from the water next door */
  for (const o of got) { if (o.n !== g.n || o.m !== g.m) continue; g.days.push(o.t); const k = g.days.length; let used = 0; for (let i = 0; i < N; i++) if (g.a[i] !== g.a[i] && o.a[i] === o.a[i]) { g.a[i] = o.a[i]; g.d[i] = k; used++; } if (used) g.t0 = Math.min(g.t0, o.t); }
  return g;
}
const chlSay = v => { const x = 10 ** v; return x < 1 ? x.toFixed(2) : x < 10 ? x.toFixed(1) : String(Math.round(x)); }, slideOn = () => Boolean(layer) && !onlyTrip && layer !== 'chl' && !(lay && lay.fail); /* no slider while the layer has no picture at all: the line under the map says why */ /* chlorophyll is one picture, not a forecast, so it has no time slider: its place is taken by the Live, 3-day and Clear choice */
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
function keep(key, get) { const c = kept.get(key); if (c && Date.now() - c.at < 36e5) return c.p; const p = get(); kept.set(key, {at: Date.now(), p}); p.catch(() => kept.delete(key)); if (kept.size > 96) kept.delete(kept.keys().next().value); return p; } /* 96: one 7-day chlorophyll picture alone is up to fourteen passes, and it is asked for twice over, wide and close up */
/* The weather service counts every grid point asked for and refuses everything for a while once a minute's allowance (600 points) is passed. That refusal is what left layers stuck after zooming a long way: each stop on the way asked for a fresh grid. So the app keeps its own count for each of the service's two halves (sea and air) and, when the next ask would go over, waits for room instead of being refused. alive() says whether the answer is still wanted after the wait. */
const spent = {0: [], 1: []}; let limitWait = 0;
async function allow(sea, n, alive) { if (wxPaid) return;
  for (;;) { const q = spent[sea], now = Date.now(); while (q.length && now - q[0][0] > 61e3) q.shift(); if (q.reduce((a, x) => a + x[1], 0) + n <= 540 || !q.length) break; const until = limitWait = q[0][0] + 61500; paint(); while (Date.now() < until && (!alive || alive())) await new Promise(r => setTimeout(r, 500)); if (limitWait === until) { limitWait = 0; paint(); } if (alive && !alive()) return Promise.reject('moved on'); } /* checked twice a second, so moving to water that is already here is not held up by a wait for water you have left */
  spent[sea].push([Date.now(), n]);
}
/* Forecast answers are also kept on the phone (the newest 18), because the free weather service allows each network only so many grid points a day and refuses everything once they are spent. Looking at water you have looked at in the last 3 hours asks nothing, and with no service or a refusal the last answer for that water is shown as long as it still reaches past now. */
let fcIdx = []; try { fcIdx = JSON.parse(localStorage.getItem('fcidx')) || []; } catch (_) {}
const fcUrl = k => '/fcstore/' + encodeURIComponent(k), capped = {0: 0, 1: 0}; /* capped: until when each half of the service has said its hourly or daily allowance is spent */
async function fcTake(k, age) { const e = fcIdx.find(x => x[0] === k); if (!e || !mapCache || Date.now() - e[1] > age) return null; try { const r = await mapCache.match(fcUrl(k)); return r ? await r.json() : null; } catch (_) { return null; } }
async function fcPut(k, j) { if (!mapCache) return; try { await mapCache.put(fcUrl(k), new Response(JSON.stringify(j))); fcIdx = fcIdx.filter(x => x[0] !== k); fcIdx.push([k, Date.now()]); while (fcIdx.length > 18) mapCache.delete(fcUrl(fcIdx.shift()[0])); /* 18, up from 12: chlorophyll now keeps a wide picture beside each close-up */ localStorage.setItem('fcidx', JSON.stringify(fcIdx)); } catch (_) {} }
const mget = (u, sea) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 25000); return fetch(u, {signal: c.signal}).then(async r => { if (r.ok) return r.json(); if (r.status === 429) { let why = ''; try { why = (await r.json()).reason || ''; } catch (_) {} if (/daily/i.test(why)) capped[sea] = Date.now() + 36e5; else if (/hourly/i.test(why)) capped[sea] = Date.now() + 6e5; else refused(sea); } return Promise.reject(r.status); }).finally(() => clearTimeout(t)); };
/* How many grid points a side to ask for. The wave and ocean models have a point about every 5 miles (0.08 of a degree) and the wind model about every 2, so asking for more than that over a small patch of water spent the allowance on nothing. Never coarser than the models, so no detail is lost. */
const fcN = (a, kind) => { const d = Math.max(a.la1 - a.la0, a.lo1 - a.lo0); return MODEL[kind].sea ? Math.max(5, Math.min(11, Math.ceil(d / .08) + 1)) : Math.max(6, Math.min(12, Math.ceil(d / .04) + 1)); };
/* Where forecast requests go. If the site has the paid weather plan set up (netlify/functions/wx.mjs answers /wx/ok with yes), they go through this site: no daily limit, and everyone looking at the same water shares one kept answer. Otherwise straight to the free service. */
let wxPaid = false, wxAsk = Promise.resolve(); if (!PREVIEW && navigator.onLine) wxAsk = fetch('wx/ok').then(r => r.ok ? r.json() : null).then(j => { wxPaid = Boolean(j && j.ok === true); }).catch(() => {}); /* wxAsk: the automatic fill waits for this answer, so it does not start on the free service by mistake */
const OM = sea => wxPaid ? (sea ? 'wx/marine?' : 'wx/forecast?') : sea ? 'https://marine-api.open-meteo.com/v1/marine?' : 'https://api.open-meteo.com/v1/forecast?';
const refused = sea => { spent[sea].push([Date.now(), 540]); }; /* it said no anyway (the count starts fresh when the app is reopened): stay quiet for a full minute */
async function meteo(a, kind, n, when, alive) {
  const M = MODEL[kind], la = [], lo = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { la.push((a.la0 + (a.la1 - a.la0) * i / (n - 1)).toFixed(3)); lo.push((a.lo0 + (a.lo1 - a.lo0) * j / (n - 1)).toFixed(3)); }
  const url = OM(M.sea) + `latitude=${la}&longitude=${lo}&timeformat=unixtime&timezone=GMT&${when ? 'start_hour=' + when + '&end_hour=' + when : 'forecast_days=8'}&hourly=`;
  const fk = M.sea + '|' + n + '|' + [a.la0, a.la1, a.lo0, a.lo1], live = j => Array.isArray(j) && j[0] && j[0].hourly && j[0].hourly.time[j[0].hourly.time.length - 1] * 1000 > Date.now() + 36e5 ? j : null;
  const r = when ? await jget(url + M.q) : await keep(fk, () => fcTake(fk, navigator.onLine ? 3 * 36e5 : 7 * 864e5).then(live).then(j => j || (capped[M.sea] > Date.now() && !wxPaid ? Promise.reject('capped') : allow(M.sea, n * n, alive).then(() => mget(url + FCQ[M.sea], M.sea)).then(j => (fcPut(fk, j), j)))).catch(x => fcTake(fk, 7 * 864e5).then(live).then(j => j || Promise.reject(x))));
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
    try { if (Date.now() - a.t <= L.WXEDGE * 864e5) return await one(a, 'cur'); } catch (_) {} /* the ocean model only for days the weather service's ordinary pages still hold */
    return {g: times(await near('nesdisSSH1day', ['ugos', 'vgos'], a, 1, 3 * 864e5), 1.94384), src: 'Satellite'};
  },
  async chl(a) { const g = await chlGet(a, a.t); return {g, src: 'Satellite ' + g.kind}; },
  wind: a => Date.now() - a.t > L.WXEDGE * 864e5 ? oldGrid(a, 'wind') : one(a, 'wind'), wave: a => Date.now() - a.t > L.WXEDGE * 864e5 ? oldGrid(a, 'wave') : one(a, 'wave')
};
/* Wind or waves over a trip's water for a day older than the weather service's ordinary pages hold: NOAA's blended sea winds (squares of a quarter degree, every 6 hours, 1987 to about a month ago) or NOAA's wave model (squares of half a degree, hourly, from 2017). Coarse pictures of open water: the area asked for is widened so it holds at least a few squares, and squares over land or sheltered water stay empty. */
async function oldGrid(a, kind) {
  const w = kind === 'wind', pad = w ? .5 : 1, mla = (a.la0 + a.la1) / 2, mlo = (a.lo0 + a.lo1) / 2, la0 = Math.min(a.la0, mla - pad).toFixed(2), la1 = Math.max(a.la1, mla + pad).toFixed(2), lo0 = (Math.min(a.lo0, mlo - pad) + 360).toFixed(2), lo1 = (Math.max(a.lo1, mlo + pad) + 360).toFixed(2), step = w ? 216e5 : 36e5, at = Math.round(a.t / step) * step;
  const sl = `[(${new Date(at).toISOString().slice(0, 19)}Z)][(${w ? '10.0' : '0.0'})][(${la0}):(${la1})][(${lo0}):(${lo1})]`, j = await jget((w ? 'cwerd/griddap/noaacwBlendedWinds6hr.json?' : 'https://pae-paha.pacioos.hawaii.edu/erddap/griddap/ww3_global.json?') + encodeURIComponent((w ? ['u_wind', 'v_wind'] : ['Thgt', 'Tdir']).map(v => v + sl).join(',')));
  const g = L.grid({rows: j.table.rows.map(r => [r[0], r[2], r[3] - 360, r[4], r[5]])}); if (!g || Math.abs(g.t - at) > 36e5 || !filled(g)) return Promise.reject(0);
  if (w) times(g, 1.943844); else for (let i = 0; i < g.a.length; i++) { const h = g.a[i] * 3.28084, q = g.b[i] * Math.PI / 180; g.a[i] = -h * Math.sin(q); g.b[i] = -h * Math.cos(q); }
  return {g, src: w ? 'NOAA blended sea winds' : 'NOAA wave model', hour: 1};
}
/* What changes with the layer: the time slider, the menu, the tapped point's readout and the picture. The filters, totals and calendar under the map do not, so they are left alone. */
function layUi() { $('fcBar').hidden = !slideOn(); $('chart').classList.toggle('fc', slideOn()); dayUi(); /* which chlorophyll or water temp picture is chosen from the layer's own button in the Layers menu (see PICKS), not from a row of its own */ drawMenu(); drawHits(); paint(); }
function dayUi() { const on = baseMap() === 'photo'; $('dayBar').hidden = !on; $('chart').classList.toggle('photo', on); if (on) { $('dayL').textContent = new Date(photoDay + 'T12:00:00Z').toLocaleDateString([], {weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC'}); $('dayN').disabled = photoDay >= ymd(Date.now()); if (photoAuto && cam && cam.s > 300 && W) { photoAuto = false; clearDay(false); } } }
async function setLayer(k) {
  layer = layer === k ? '' : k; lay = null; fc = null; fstep = 0; const t = items.get(onlyTrip), key = onlyTrip + '|' + layer + (layer === 'chl' ? chlMode() : '');
  if (layer && t) {
    if (!layCache.has(key)) {
      lay = {wait: 1}; layUi(); let r = null, why = ''; const a = area(t);
      try { if (a && !PREVIEW) { r = await LOAD[layer](a); r.at = a.t; [r.lo, r.hi] = range([r.g]); layCache.set(key, r); } } catch (x) { r = null; why = x && x.why || ''; }
      if (onlyTrip + '|' + layer + (layer === 'chl' ? chlMode() : '') !== key) return; lay = r || {fail: 1, why};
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
async function loadFc(noaa) { /* noaa: chlorophyll asked of NOAA itself, when this site's store cannot serve the view (see chlLoad) */
  if (!layer || onlyTrip || !cam || !W) return;
  const v = viewBox(1), b = fcBox, a = b && v.la0 >= b.la0 && v.la1 <= b.la1 && v.lo0 >= b.lo0 && v.lo1 <= b.lo1 && (v.lo1 - v.lo0 > (b.lo1 - b.lo0) / 4 || (layer === 'chl' ? chlSt(b) < 2 : (b.lo1 - b.lo0) / 11 < .04)) ? b : (fcBox = snapBox()), key = layer + (layer === 'chl' ? chlMode() : layer === 'temp' ? sstMode() : '') + '|' + [a.la0, a.la1, a.lo0, a.lo1]; if (fc && fc.key === key && !fc.fail) return; /* the same patch of water is reused while the view stays inside it, so the kept answer serves the next layer */
  if (layer === 'chl' && noaa !== 1) return chlLoad(v, a); /* chlorophyll comes from this site's own store first */
  const old = fc, mine = fc = {key, a, lays: []}; if (!(lay && lay.g)) lay = {wait: 1}; paint();
  if (layer === 'chl') { /* NOAA's server takes 1 to 16 seconds for each pass, so the map is not left empty while it works. Several pictures can go up, and a better one replaces a lesser one, never the other way round (the number is its rank):
       5 the finished close-up for this water; 4 the close-up kept on this device, there at once and named as kept; 3 the wide picture: the same passes for the whole stretch of coast, with a reading every 3 to 4 nautical miles.
       It is one set of addresses for everybody in the region and each pass is kept for a week, so it usually comes straight back, and it covers any pan or zoom inside the region; 2 the close-up's readings as they arrive; 1 the wide picture's readings as they arrive.
       Zoomed out far enough that the close-up would be no finer than the wide picture, the wide picture is the only one asked for. */
    const wide = chlWide(v), solo = wide && wide.all && chlSt(wide) <= chlSt(a), box = solo ? wide : a; let rank = 0;
    const put = (g, r, far) => { if (fc !== mine || r < rank) return; rank = r; const [lo, hi] = far ? [1, 0] : range([g]); mine.lays = [{g, src: 'Satellite ' + g.kind + (far ? ' wide ' + far : '') + (g.closer ? ' closer ' + g.closer : '') + (g.old ? ' kept ' + g.old : g.more ? ' loading ' + filled(g) : ''), lo, hi}]; showFc(); }, asWide = g => g._w || (g._w = Object.assign({}, g, {wide: 1})); /* the same object each time for one wide picture, so its drawing is made once */
    /* after zooming in, the picture already on the map stays (rank 3.5) while the closer one loads, when it covers the screen and is at least as fine as the wide picture */
    const p0 = lay && lay.g, wsp = wide ? chlSt(wide) * .0075 + 1e-9 : 9, prev = p0 && !p0.wide && !p0.more && p0.kind === chlMode() && Math.abs(p0.dla) <= wsp && p0.la0 <= v.la0 && p0.la0 + (p0.n - 1) * p0.dla >= v.la1 && p0.lo0 <= v.lo0 && p0.lo0 + (p0.m - 1) * p0.dlo >= v.lo1 ? p0 : null;
    if (prev) put(Object.assign({}, prev, {closer: 1}), 3.5);
    if (!kept.has(chlK(box))) fcTake(chlK(box), 14 * DAY).then(j => { const g = chlOpen(j); if (g && !mine.fail) { g.old = 2; put(g, 4); } });
    /* Which goes first. NOAA works through one device's asks a couple at a time, so asking for both at once only slowed both (measured). Where this device has had the wide picture for this coast in the last week, its passes are almost all kept (here for a day, at this site for a week): it is asked for first, and the close-up as soon as the wide picture shows, or after a second and a half. Otherwise the close-up goes first, as it always did, and the wide picture is fetched behind it, ready for the next pan or zoom. */
    const wk = wide ? chlMode() + '|' + [wide.la0, wide.lo0] : '', first = wide && !solo && (kept.has(chlK(wide)) || chlWarm(wk)), askWide = slow => chlNow(wide, g => { put(Object.assign(g, {wide: 1}), 1, 1); go(); }, slow).then(g => { if (!g.part && !g.old) chlWarm(wk, 1); put(asWide(g), 3, 1); return g; }, () => null);
    let go, wideP = null; const ready = new Promise(r => go = r);
    if (first) { wideP = askWide(); wideP.then(go); setTimeout(go, 1500); await ready; if (fc !== mine) return; }
    try { const g = await chlNow(box, g => put(g, 2)); rank = 0; put(g, 5); if (solo && !g.part && !g.old) chlWarm(wk, 1); if (wide && !solo && !wideP && !g.old && fc === mine) askWide(1); }
    catch (_) { const w = !prev && wide && !solo ? await (wideP || askWide()) : null; if (fc !== mine) return; /* no close-up: the wide picture stays, saying so, and the close-up is asked for again in half a minute */
      if (prev || w) { rank = 0; prev ? put(Object.assign({}, prev, {closer: 2}), 5) : put(Object.assign({}, w, {wide: 2}), 5, 2); mine.hold = Date.now() + 3e4; const again = () => { if (fc !== mine) return; if (!navigator.onLine) return setTimeout(again, 30500); mine.key = ''; mine.hold = 0; loadFc(); }; setTimeout(again, 30500); }
      else { mine.fail = 1; mine.hold = Date.now() + 3e4; setTimeout(paint, 30500); showFc(); } }
    return; }
  try {
    /* water temp also gets the newest real satellite picture, as the "Now" step */
    /* NOAA's satellite server is often slow or down. It gets 12 seconds and one more try; a picture that arrives is also kept on the phone, and when none arrives the kept one for this water (up to 3 days old) is shown, named as kept and with its own date. */
    const sm = sstMode(), satK = 'sat|' + (sm === 'blend' ? '' : sm + '|') + [a.la0, a.la1, a.lo0, a.lo1], satSt = Math.max(1, Math.ceil((a.la1 - a.la0) / 1.8)), satAsk = () => sm === 'blend' ? erd('jplMURSST41', ['analysed_sst'], 'last', a, satSt, 12000).then(g => { g.a = g.a.map(v => v * 1.8 + 32); return g; }) : sstGet(a, sm);
    const satTry = () => { if (Date.now() - satBad < 6e5) return Promise.reject(0); const t0 = Date.now(); return satAsk().catch(x => Date.now() - t0 < 3000 ? satAsk() : Promise.reject(x)).catch(x => { if (navigator.onLine) satBad = Date.now(); throw x; }); }; /* NOAA's satellite server sometimes does not answer at all, and each ask then hangs for 12 seconds. After one such failure it is left alone for ten minutes (offshore-31) and the forecast, which is already showing, stands in. A quick failure is tried once more straight away, as before */
    const satP = layer === 'temp' && a.la1 - a.la0 < 25 ? keep(satK, () => satTry().then(g => { fcPut(satK, {la0: g.la0, lo0: g.lo0, dla: g.dla, dlo: g.dlo, n: g.n, m: g.m, t: g.t, t0: g.t0, kind: g.kind, gaps: g.gaps, days: g.days, d: g.d ? Array.from(g.d) : null, a: Array.from(g.a, v => v === v ? +v.toFixed(2) : null)}); return g; })).catch(() => fcTake(satK, 3 * DAY).then(j => j && j.a ? Object.assign({}, j, {b: null, a: Float32Array.from(j.a, v => v == null ? NaN : v), d: j.d ? Uint8Array.from(j.d) : null, old: 1}) : null)).catch(() => null) : null; /* the satellite picture comes at about 180 points a side, and at its full 1 km detail once zoomed in */
    const asSat = sat => { const [l, h] = range([sat]); return {g: sat, src: (sat.old ? 'Kept satellite picture (no newer one could be loaded)' : sat.kind === 'pass' ? 'Satellite readings of the newest day, nothing filled in' : sat.kind === 'd3' ? 'The newest clear satellite reading at each spot, nothing filled in' : 'Latest satellite picture'), lo: l, hi: h}; };
    if (!satP) mine.satDone = 1; else satP.then(sat => { if (fc !== mine) return; mine.satDone = 1; if (!sat) { mine.satFail = 1; if (mine.lays.length) showFc(); return; } mine.sat = asSat(sat); if (!mine.lays.length) mine.lays = [mine.sat]; showFc(); }); /* whichever of the satellite and the model answers first is shown at once, not held back for the other: the forecast no longer waits for the satellite, which takes the "Now" step when it comes */
    const f = await meteo(a, layer, fcN(a, layer), null, () => fc === mine).catch(() => null);
    if (fc !== mine) return;
    const gs = []; if (f) for (let i = Math.max(0, f.T.findLastIndex(t => t <= Date.now())); i < f.T.length; i += 3) gs.push(f.frame(i));
    if (gs.some(filled)) { const [lo, hi] = range(gs); mine.lays = gs.map(g => ({g, src: MODEL[layer].src + ' forecast', hour: 1, lo, hi})); } /* one scale for every hour, so colors and arrow lengths compare as you slide */
    else { const sat = await satP; if (fc !== mine) return; if (!sat) throw 0; mine.sat = asSat(sat); mine.lays = [mine.sat]; toast('The forecast did not load. This is the ' + (sat.old ? 'kept' : 'latest') + ' satellite picture only.'); }
  } catch (_) {
    if (fc !== mine) return;
    /* the weather service allows only so many grid points a minute: keep the last good picture and wait before asking again */
    const cap = MODEL[layer] && capped[MODEL[layer].sea] > Date.now(); /* its allowance for the day or the hour is spent: asking again every few seconds would only be refused */
    if (old && old.lays.length && old.key.startsWith(layer + '|') && !cap) { fc = old; fc.hold = Date.now() + 6e4; toast(layer === 'temp' ? 'Neither the weather service nor NOAA\u2019s satellite server answered. Showing the last picture for now.' : 'The weather service is busy. Showing the last picture for now.'); } else { mine.fail = 1; mine.hold = Date.now() + (cap ? 3e5 : 2e4); }
    setTimeout(paint, (fc.hold - Date.now()) + 500); /* come back by itself when the wait is over, with nobody touching the map */
  }
  showFc();
}
let satBad = 0, fcLbl = false;
const satDown = () => layer === 'temp' && !onlyTrip && !!fc && !fc.sat && !!fc.satDone && fc.lays.length > 0; /* water temp is on, but what is drawn is the ocean model's forecast: the satellite picture did not come (or is not asked for this far out). The Layers button then says Forecast, not the name of a satellite picture */
function showFc() {
  if (!fc || !layer || onlyTrip) return; const n = fc.lays.length; fstep = Math.min(fstep, Math.max(0, n - 1));
  lay = fc.fail || !n ? {fail: 1} : fstep === 0 && fc.sat ? fc.sat : fc.lays[fstep];
  const s = $('fcT'); s.max = Math.max(1, n - 1); s.value = fstep; $('fcL').textContent = !lay.g ? '' : fstep === 0 ? 'Now' : wkHour(lay.g.t);
  $('fcBar').hidden = !slideOn(); $('chart').classList.toggle('fc', slideOn());
  drawHits(); paint(); if (satDown() !== fcLbl) { fcLbl = satDown(); drawMenu(); }
}
/* after a pan or zoom: fetch again only if the screen left the water already fetched, or zoomed in far enough to want finer detail */
function fcWatch() { const v = viewBox(1), a = fc && fc.a; if (layer === 'chl' && fc && fc.b && !fc.fail) { const pl = chlPlan(v); if ((pl && pl.k) !== fc.pk) { clearTimeout(fcTimer); fcTimer = setTimeout(loadFc, 200); return; } if (!a) return; } /* chlorophyll from this site's store: other pieces are wanted only when the view leaves the ones in hand or changes width, and they are usually on the device already, so there is little to wait for. At the closest zooms the rule below decides when NOAA's full detail is asked for again */ if (fc && fc.hold > Date.now()) return; if (fc && fc.fail) { clearTimeout(fcTimer); fcTimer = setTimeout(loadFc, 700); return; } if (a && v.la0 >= a.la0 && v.la1 <= a.la1 && v.lo0 >= a.lo0 && v.lo1 <= a.lo1 && (v.lo1 - v.lo0 > (a.lo1 - a.lo0) / 4 || (layer === 'chl' ? chlSt(a) < 2 : fc.lays[0] && fc.lays[0].g.dlo < .04))) return; /* chlorophyll has a dot every half mile, far finer than the forecast models: zooming in asks for the close-up until the picture in hand already has every dot */ /* zooming in asks again only while that can add detail: the models have nothing finer than a couple of miles, and every ask counts against the weather service's limit */ clearTimeout(fcTimer); fcTimer = setTimeout(loadFc, 1000); }
const md = t => new Date(t).toLocaleDateString([], {month: 'short', day: 'numeric', timeZone: 'UTC'});
const utcDay = t => new Date(t).toLocaleDateString([], {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'});
/* which chlorophyll picture is showing, how old it is, and how much of the water cloud hid or NOAA's coarser products filled in */
/* what a tapped chlorophyll dot is: the date of its own reading, or which of NOAA's coarser pictures filled it in */
const chlNote = (g, la, lo) => { const i = Math.round((la - g.la0) / g.dla) * g.m + Math.round((lo - g.lo0) / g.dlo), e = g.e ? g.e[i] : 0, f = e > 2 && (g.fills || []).find(x => x[2] === e), dt = g.d && g.days && g.d[i] ? g.days[g.d[i] - 1] : 0;
  return e > 2 || e === 1 ? ' (filled in from ' + (f ? 'NOAA\u2019s ' + f[0] + ' of ' + md(f[1]) + ': an older, coarser estimate, not a reading' : 'an older, coarser picture, not a reading from these days') + ')' : dt ? ', read by satellite ' + md(dt) + (e === 2 ? ' (an older reading, from the 7-day picture)' : '') : ''; };
function chlKey(g) {
  const span = md(g.t0) === md(g.t) ? md(g.t) : md(g.t0) + ' to ' + md(g.t), pct = v => Math.round(v * 100), hid = g.hid == null ? null : pct(g.hid), kept = (g.part ? ' Some satellite pictures did not load, so this is short of what NOAA has.' : '') + (g.old === 2 ? ' Kept picture, showing while the newest one loads.' : g.old ? ' Kept picture: no newer one could be loaded.' : '') + (g.closer === 2 ? ' A closer picture for this water did not load. Trying again by itself.' : g.closer ? ' A closer picture for this water is still loading.' : '') + (g.next ? ' The picture for this view is still loading.' : '');
  /* the gaps are drawn as a grey pattern and named for what is known: NOAA's data says there is no reading, not why (cloud mostly, also sun glare and the edge of a pass) */
  const sw = faint => '<i class="nrk' + (faint ? ' f' : '') + '" style="background-image:url(' + cloudUrl(faint) + ')"></i>', gap = hid == null || hid >= 1 ? ' ' + sw(0) + 'No reading (usually cloud).' : '';
  if (g.wide) { const nm = Math.abs(g.dla) * 60; return 'Loading: ' + (g.more ? 'the wide picture so far' : 'the wide picture for this stretch of coast') + ', a reading about every ' + (nm < 9.5 ? nm.toFixed(1) : Math.round(nm)) + ' nautical miles, ' + span + '. ' + (g.wide === 2 ? 'The close-up for this water did not load. Trying again by itself.' : 'The close-up for this water is still loading.') + gap + kept; }
  if (g.more) return 'Loading: the readings that have arrived so far, ' + span + '. The rest of this picture is still loading.' + gap;
  if (g.kind === 'live') return 'Live: the satellite pass of ' + md(g.t) + ', nothing filled in.' + (hid >= 99 ? ' Cloud hid all of this water: try 3-day, 7-day or Clear.' : hid >= 25 ? ' Cloud hid ' + hid + '% of this water: try 3-day, 7-day or Clear.' : '') + gap + kept;
  if (g.kind === 'd3' || g.kind === 'd7') return (g.kind === 'd7' ? '7-day: the newest clear reading at each spot, ' + span + '. Tap a spot for the date of its reading.' : '3-day: the newest clear reading at each spot, ' + span + '.') + (hid >= 99 ? ' Cloud hid all of this water on those days: try ' : hid >= 25 ? ' Cloud still hides ' + hid + '% of this water: try ' : '').replace(/try $/, g.kind === 'd7' ? 'try Clear.' : 'try 7-day or Clear.') + gap + kept;
  const f = (g.fills || []).map(x => x[0] + ' (' + md(x[1]) + ')'), seen = g.seen == null ? null : pct(g.seen), s3 = g.seen3 == null ? null : pct(g.seen3);
  return 'Clear: ' + (g.left >= .02 ? 'gaps filled where NOAA has an older picture, ' + pct(g.left) + '% still empty. ' + sw(0) + 'No reading (usually cloud). ' : 'no gaps. ') + (seen ? seen + '% is satellite readings, ' + span + (s3 != null && s3 < seen ? ' (' + s3 + '% from the newest three days)' : '') + '. ' : '') + (f.length ? sw(1) + (seen ? 'The rest is' : 'All of it is') + ' filled in from NOAA\u2019s ' + f.join(' and ') + ': older, coarser estimates, not readings.' : 'Nothing needed filling in.') + kept;
}
/* The color key: the scale, and under it one short line that says which picture this is, its date, and what must be said about it. Its one small button hides that line and leaves the bar with its end values (and a word, tag, when the picture is kept, loading, estimated or for a later hour). It is hidden or shown for this visit only. While a point is tapped on a touch screen it starts small, and goes while the sheet is pulled up. The time slider belongs to the key and hides with it. Which picture to show is chosen in the Layers menu only; the long explanation is in Layers, More options (layKey(1)). */
const keyUi = (bar, say, tag, name) => `<button type="button" class="kt${bar ? '' : ' w'}" data-a="keyt" aria-label="Color key, ${name}${tag ? ', ' + tag : ''}">${bar}${tag ? `<b>${tag}</b>` : ''}${CARET}</button><span class="kwhen">${say}</span>`;
function keySync() { const k = $('key'), b = k.querySelector('.kt'), shut = !!b && !(sheetUp() ? keyPk : keyOpen); k.classList.toggle('shut', shut); k.classList.toggle('note', !b && !layer && !k.querySelector('i')); $('chart').classList.toggle('kshut', shut); if (b) b.setAttribute('aria-expanded', !shut); }
/* the few words of the chlorophyll key: the days, whether it is still loading, kept or short, and the two patterns when they are on the map. chlKey says the same in full */
function chlShort(g) {
  const span = md(g.t0) === md(g.t) ? md(g.t) : md(g.t0) + ' to ' + md(g.t), hid = g.hid == null ? null : Math.round(g.hid * 100), sw = faint => '<i class="nrk' + (faint ? ' f' : '') + '" style="background-image:url(' + cloudUrl(faint) + ')"></i>';
  const st = g.wide ? 'Wide picture, close-up ' + (g.wide === 2 ? 'did not load' : 'loading') : g.more || g.next ? 'Still loading' : g.closer === 2 ? 'Closer picture did not load' : g.closer ? 'Closer picture loading' : '';
  const gap = (g.kind === 'clear' && !g.wide && !g.more ? g.left >= .02 : hid == null || hid >= 1) ? sw(0) + 'No reading (usually cloud)' : '', fill = g.kind === 'clear' && (g.fills || []).length ? sw(1) + 'Filled in from older estimates' : '';
  return [span, st, g.old === 2 ? 'Kept picture, newest loading' : g.old ? 'Kept picture' : '', g.part ? 'Some passes missing' : '', gap, fill].filter(Boolean).join('. ');
}
function layKey(full) { /* full: the long explanation of the picture instead of the key, or nothing where there is none */
  const n = LAYERS[layer].toLowerCase(), N = LAYERS[layer], msg = (t, w) => full ? '' : keyUi('', t, N + ': ' + w, N); if (limitWait > Date.now()) return msg((lay && lay.g ? 'Showing the last picture. ' : '') + 'The weather service limits how often the app can ask. The next ' + n + ' picture comes within a minute', 'waiting'); if (!lay || lay.wait) return full ? '' : tide() + 'Getting the ' + n;
  if (lay.fail && !PREVIEW && navigator.onLine && MODEL[layer] && capped[MODEL[layer].sea] > Date.now()) return msg('No new ' + n.replace(/s$/, '') + ' picture for now: the free weather service has reached its limit for this network. It allows more ' + (capped[MODEL[layer].sea] - Date.now() > 9e5 ? 'tomorrow' : 'within the hour') + '. Water you looked at earlier still shows', 'no picture');
  if (lay.fail && lay.why) return msg(esc(lay.why), 'no picture');
  if (lay.fail) return msg(PREVIEW ? 'Layers work in the installed app, not in this preview' : navigator.onLine ? 'No ' + n + ' picture could be loaded' + (layer === 'chl' ? ' from NOAA\u2019s satellite server' : layer === 'temp' ? ' from NOAA\u2019s satellite server or the weather service' : '') + (onlyTrip ? ' for that day' : ' yet. Trying again by itself') : 'Layers need service', 'no picture');
  const g = lay.g, when = lay.src + ', ' + (lay.hour ? clock(g.t) + ' ' + day(g.t) : utcDay(g.t)) + (lay.at && Math.abs(g.t - lay.at) > 129600000 ? ', the nearest day with data' : '') + (layer === 'temp' && lay.hour && satDown() && fc.satFail ? '. NOAA\u2019s satellite picture is not answering' : '');
  const c = cfg(), off = 'are turned off. Layers turns them back on', top = TOP[layer] + (layer === 'wave' ? ' ft' : ' kt') + ' or more', to = layer === 'wind' ? 'wind is blowing to' : 'waves are heading';
  const tag = g.wide || g.more || g.next ? 'Loading' : g.old || /^Kept/.test(lay.src) ? 'Kept' : (g.fills || []).length ? 'Part estimated' : lay.hour && fstep ? wkHour(g.t) : '';
  if (layer === 'chl') return full ? 'Low is clear water, high is green.' + (lay.hi >= lay.lo ? ' This water: ' + chlSay(lay.lo) + ' to ' + chlSay(lay.hi) + '.' : '') + ' ' + chlKey(g) : keyUi(ticks(TICKS.chl) + 'mg/m³', '<b>' + CHLMODES[chlMode()] + '</b>. ' + chlShort(g), tag, N);
  if (layer === 'temp' && BRK && brk) return full ? '' : keyUi(ticks(BRKTICKS) + '°F/nm', `Change in °F per nautical mile. Where the water temp changes fastest. ${lay.hour ? 'The ocean model' : 'This satellite picture is smoothed and'} has a point every ${(s => s < 9.5 ? s.toFixed(1) : Math.round(s))(Math.abs(g.dla) * 60)} nautical miles${lay.hour ? ', so only broad changes show' : ', so finer breaks do not show and one can sit a little off'}. ${when}`, tag, 'Temp breaks');
  if (layer === 'temp') { const nr = '<i class="nrk" style="background-image:url(' + cloudUrl(0) + ')"></i>', many = g.gaps && g.days && g.days.length > 1 && md(g.t0) !== md(g.t);
    const sh = {'Kept satellite picture (no newer one could be loaded)': 'Kept picture', 'Satellite readings of the newest day, nothing filled in': 'Newest day, not filled', 'The newest clear satellite reading at each spot, nothing filled in': 'Newest clear readings, not filled'}[lay.src]; /* the short line names the picture in a few words; the whole sentence is in Layers, More options */
    const more = (lay.hi >= lay.lo ? `This water: ${lay.lo.toFixed(1)} to ${lay.hi.toFixed(1)}°F. ` : '') + (lay.iso ? `White lines: every ${lay.iso === 1 ? 'degree' : lay.iso + ' degrees'}. ` : '') + (g.gaps ? (many ? 'Readings from ' + md(g.t0) + ' to ' + md(g.t) + ': tap a spot for its date. ' : '') + nr + 'No reading (usually cloud): try Blended for a picture with no gaps.' + (g.part ? ' Some satellite pictures did not load.' : '') : '');
    return full ? (sh ? when + '. ' : '') + more : keyUi(ticks([32, 40, 50, 60, 70, 80, 90].map(t => [(t - 32) / 58 * 100, t]), SSTBAR) + '°F', (!lay.hour && !onlyTrip ? '<b>' + SSTMODES[sstMode()] + '</b>. ' : '') + (sh ? when.replace(lay.src, sh) : when) + (g.gaps ? '. ' + nr + 'No reading (usually cloud)' + (g.part ? '. Some passes missing' : '') : ''), tag, N); }
  if (full) return '';
  if (c.noshade && c.noarrows) return msg('Color and arrows ' + off, 'turned off');
  if (layer === 'cur') return keyUi(c.noshade ? '' : ticks(TICKS.cur) + 'kt', (c.noshade ? 'Longer arrows mean faster water, full length at 4 kt. ' : '') + (c.noarrows ? '' : 'Arrows show where the water is going. ') + when, tag || (c.noshade ? N : ''), N);
  return keyUi(c.noshade ? '' : ticks(TICKS[layer]) + (layer === 'wave' ? 'ft' : 'kt'), (c.noshade ? 'Longer arrows mean more, full length at ' + top + '. ' : '') + (c.noarrows ? '' : `Arrows show where the ${to}. `) + when, tag || (c.noshade ? N : ''), N);
}
const TOP = {wind: 35, wave: 12, cur: 4}; /* wind, waves and current keep one scale everywhere, so a color and an arrow length always mean the same thing: pale blue calm, green and yellow middling, red rough, purple at this much or more */
/* Most current is well under a knot and a tidal race is several, so current is spread by its square root: a quarter knot is still easy to see and four knots is the top. */
const frac = (v, k) => { const f = Math.min(1, Math.max(0, v / TOP[k])); return k === 'cur' ? Math.sqrt(f) : f; };
/* Every layer's key is a bar with fixed numbers under it. Each mark is [how far along in percent, label]. */
const ticks = (list, bar) => `<span class="sk"><i ${bar ? 'style="background:' + bar + '"' : 'class="t"'}></i>${list.map(t => `<em style="left:${t[0]}%">${t[1]}</em>`).join('')}</span>`;
const TICKS = {wind: [0, 5, 10, 15, 20, 25, 30].map(v => [v / .35, v]).concat([[100, '35+']]), wave: [0, 2, 4, 6, 8, 10].map(v => [v / .12, v]).concat([[100, '12+']]), cur: [0, .5, 1, 2, 3].map(v => [Math.sqrt(v / 4) * 100, v]).concat([[100, '4+']]), chl: [.03, .1, .3, 1, 3, 10, 30].map(v => [Math.min(100, Math.max(0, (Math.log10(v) + 1.5) / .03)), v])};
/* Water temp and chlorophyll also keep one scale everywhere: a temperature is the same color at any zoom, in any place, on any day. Nothing is rescaled when the map moves. */
const SST = [[32, '#eaf6fd'], [40, '#a9d8f5'], [47, '#5aa9e6'], [53, '#2bb7b0'], [58, '#36b24a'], [63, '#a5d631'], [68, '#ffe227'], [73, '#ffab1c'], [78, '#ef4a1d'], [82, '#c4161c'], [84, '#8f1420'], [86, '#4a1552'], [90, '#45106e']], FIXED = {temp: [32, 90], chl: [-1.5, 1.5]}; /* chlorophyll is kept as a power of ten: 0.03 to 30 mg/m³ */
const sstPct = t => ((t - 32) / 58 * 100).toFixed(1) + '%', SSTBAR = 'linear-gradient(90deg,' + SST.map(s => s[1] + ' ' + sstPct(s[0])).join() + ')';
/* Temperature breaks: a trial view, not released. Nothing of it shows and none of it runs unless this device has the switch on: open the app once with ?breaks=1 on the end of its address (?breaks=0 turns it off), or press the "About the chart" heading in More five times quickly.
   It is the water temp picture read another way: how many degrees the water changes per nautical mile, on one fixed scale, so a sharp change stands out where the fixed temperature colors run together. It shows where the water changes, nothing more. */
let BRK = lsGet('breaks') === '1', brk = false, brkTaps = [];
const brkSet = on => { BRK = on; try { on ? localStorage.setItem('breaks', '1') : localStorage.removeItem('breaks'); } catch (_) {} if (!on && brk) { brk = false; keyFor = ''; } };
{ const q = /[?&]breaks=([01])\b/.exec(location.search); if (q) brkSet(q[1] === '1'); }
$('v-more').addEventListener('click', e => { const h = e.target.closest('h2'); if (!h || h.textContent !== 'About') return; const now = Date.now(); brkTaps = brkTaps.filter(t => now - t < 3000); brkTaps.push(now); if (brkTaps.length < 5) return; brkTaps = []; brkSet(!BRK); toast(BRK ? 'Trial view on: Temp breaks is in the Layers menu on the Map' : 'Trial view off'); drawMenu(); paint(); });
const BRK0 = .2, BRK1 = 1.5, brkFrac = g => Math.sqrt(Math.min(1, Math.max(0, (g - BRK0) / (BRK1 - BRK0)))); /* degrees F per nautical mile: nothing is drawn under 0.2, the top color is 1.5 or more. Chosen from NOAA's satellite pictures in December 2026: nine tenths of inshore water off New Jersey and Tampa changes by less than 0.2 a mile, and the edge of the Gulf Stream off Hatteras reaches about 1.3. */
const BRKTICKS = [[0, BRK0]].concat([.5, 1].map(v => [brkFrac(v) * 100, v]), [[100, '1.5+']]);
/* The change per nautical mile at every point of a temperature picture, worked out once and kept with it. East-west spacing is the real distance at that latitude. A point next to land or a gap has no value, so the shoreline is never drawn as a break. */
function brkGrid(d) {
  if (d.brk) return d.brk; const n = d.n, m = d.m, a = d.a, g = new Float32Array(n * m).fill(NaN), u = new Float32Array(n * m), v = new Float32Array(n * m), dy = d.dla * 60;
  for (let i = 1; i < n - 1; i++) { const dx = d.dlo * 60 * Math.cos((d.la0 + i * d.dla) * Math.PI / 180); for (let j = 1; j < m - 1; j++) { const q = i * m + j; let ok = true; for (let e = -1; e < 2 && ok; e++) for (let f = -1; f < 2; f++) if (a[q + e * m + f] !== a[q + e * m + f]) { ok = false; break; } if (!ok) continue;
    const gx = (a[q - m + 1] + 2 * a[q + 1] + a[q + m + 1] - a[q - m - 1] - 2 * a[q - 1] - a[q + m - 1]) / (8 * dx), gy = (a[q + m - 1] + 2 * a[q + m] + a[q + m + 1] - a[q - m - 1] - 2 * a[q - m] - a[q - m + 1]) / (8 * dy); g[q] = Math.hypot(gx, gy); u[q] = gx; v[q] = gy; } }
  return d.brk = {g, u, v};
}
/* At one point: the change per mile, which way the warmer water lies, and the temperature a short way to each side across the break. */
function brkAt(d, la, lo) {
  const i = Math.round((la - d.la0) / d.dla), j = Math.round((lo - d.lo0) / d.dlo); if (i < 0 || j < 0 || i >= d.n || j >= d.m) return null; const b = brkGrid(d), q = i * d.m + j, g = b.g[q]; if (g !== g) return null;
  const step = Math.max(1, 1.5 * Math.abs(d.dla) * 60), ux = b.u[q] / (g || 1), uy = b.v[q] / (g || 1), c = Math.cos(la * Math.PI / 180), at = k => L.gridAt(d, la + k * uy * step / 60, lo + k * ux * step / 60 / c);
  return {g, step, warm: L.compass(Math.atan2(ux, uy) * 180 / Math.PI), cold: L.compass(Math.atan2(-ux, -uy) * 180 / Math.PI), tw: at(1), tc: at(-1)};
}
function brkSay(d, la, lo) { const b = brkAt(d, la, lo); if (!b) return ''; if (b.g < BRK0) return 'No break there: it changes less than ' + BRK0 + '°F per nautical mile'; const mi = b.step < 1.05 ? '1 nautical mile' : b.step.toFixed(1) + ' nautical miles'; return 'Changing ' + (b.g < .995 ? b.g.toFixed(2) : b.g.toFixed(1)) + '°F per nautical mile' + (b.tw != null && b.tc != null ? `: ${b.tw.toFixed(1)}°F ${mi} to the ${b.warm}, ${b.tc.toFixed(1)}°F ${mi} to the ${b.cold}` : ', warmer to the ' + b.warm); }
/* How a layer's color is laid on the map. Over NOAA's chart, which is pale paper in light and dark mode alike, a see-through wash turned the strong reds and purples pink and lilac. There the color is multiplied into the chart at full strength instead: it keeps its own hue, and the chart's lines and numbers still show through because multiplying only ever darkens. Multiplying into a dark ground would turn the color black, so it stays a see-through wash over the satellite photo, and in dark mode until the chart fills the view. */
function tint(overChart, wash) { if (overChart && baseMap() !== 'photo' && (!pal.dark || paper)) { cx.globalCompositeOperation = 'multiply'; cx.globalAlpha = 1; } else cx.globalAlpha = !overChart ? .93 : baseMap() === 'photo' ? .9 : wash; } /* over the satellite photo the wash is nearly solid: a see-through dark red over white cloud reads as rose */
function drawBrk(d, overChart) {
  const y1 = my(d.la0 + (d.n - .5) * d.dla), y0 = my(d.la0 - d.dla / 2);
  if (lay.bpal !== pal) { /* painted once per picture, the same way the color is: blended between points, then colored */
    const ramp = pal.tramp, N = ramp.length / 4 - 1, m = d.m, G = brkGrid(d).g, vals = new Float32Array(m * d.n);
    for (let r = 0; r < d.n; r++) { const i = Math.min(d.n - 1, Math.max(0, Math.round((iy(y1 - (r + .5) * (y1 - y0) / d.n) - d.la0) / d.dla))); for (let j = 0; j < m; j++) vals[r * m + j] = G[i * m + j]; }
    const up = Math.max(1, Math.min(24, Math.floor(512 / Math.max(m, d.n)))), bw = m * up, bh = d.n * up, big = lay.bimg = document.createElement('canvas'), im = new ImageData(bw, bh), px = im.data; big.width = bw; big.height = bh;
    for (let y = 0; y < bh; y++) { const fy = Math.min(d.n - 1, Math.max(0, (y + .5) / up - .5)), r0 = Math.min(Math.max(0, d.n - 2), Math.floor(fy)), ty = fy - r0, r1 = Math.min(d.n - 1, r0 + 1);
      for (let x = 0; x < bw; x++) { const fx = Math.min(m - 1, Math.max(0, (x + .5) / up - .5)), j0 = Math.min(Math.max(0, m - 2), Math.floor(fx)), tx = fx - j0, j1 = Math.min(m - 1, j0 + 1), q = [vals[r0 * m + j0], (1 - tx) * (1 - ty), vals[r0 * m + j1], tx * (1 - ty), vals[r1 * m + j0], (1 - tx) * ty, vals[r1 * m + j1], tx * ty]; let s = 0, w = 0;
        for (let e = 0; e < 8; e += 2) if (q[e] === q[e]) { s += q[e] * q[e + 1]; w += q[e + 1]; } if (w < .5) continue;
        const f = brkFrac(s / w); if (!f) continue; const c = Math.round(f * N) * 4, o = (y * bw + x) * 4; px[o] = ramp[c]; px[o + 1] = ramp[c + 1]; px[o + 2] = ramp[c + 2]; px[o + 3] = Math.round(Math.min(1, .35 + f * 2.2) * Math.min(1, w) * 255); } }
    big.getContext('2d').putImageData(im, 0, 0); lay.bpal = pal;
  }
  tint(overChart, .7); cx.drawImage(lay.bimg, X(d.lo0 - d.dlo / 2), H / 2 + (cam.y - y1) * cam.s, d.m * d.dlo * cam.s, (y1 - y0) * cam.s); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  if (!overChart) { geoDraw(geo.d200, null, pal.line); geoDraw(geo.d1000, null, pal.line); }
}
/* A layer's numbers made ready for drawing. Forecast and satellite grids have no value in the squares that touch land, which left a pale strip between the color and the shore. For the picture only, each empty square takes the average of the water next to it, working outward up to `ext` squares (about 8 nautical miles for water temp, waves and current; one square for chlorophyll, whose gaps are cloud and must stay gaps). The land is drawn over the top, so the color ends exactly at the shoreline. The readings themselves (d.a) are not touched: a tap on a square with no reading still says so. */
function layPrep(d, ext) {
  if (d.fl && d.fl.ext === ext) return d.fl; const n = d.n, m = d.m, N = n * m, v = new Float32Array(N), dist = new Uint16Array(N).fill(65535), al = new Float32Array(N); let front = [], any = false;
  for (let i = 0; i < N; i++) { const x = d.b ? Math.hypot(d.a[i], d.b[i]) : d.a[i]; v[i] = x; if (x === x) { dist[i] = 0; any = true; } }
  if (!any) return d.fl = {ext, none: 1};
  const near = (q, f) => { const i = Math.floor(q / m), j = q - i * m; for (let e = -1; e < 2; e++) for (let g = -1; g < 2; g++) { const a = i + e, b = j + g; if ((e || g) && a >= 0 && b >= 0 && a < n && b < m) f(a * m + b); } };
  const seen = new Uint8Array(N); for (let q = 0; q < N; q++) if (dist[q] === 65535) { let hit = false; near(q, o => { if (dist[o] === 0) hit = true; }); if (hit) { front.push(q); seen[q] = 1; } }
  for (let r = 1; front.length; r++) { const val = new Float32Array(front.length); front.forEach((q, x) => { let s = 0, w = 0; near(q, o => { if (dist[o] < r) { s += v[o]; w++; } }); val[x] = s / w; }); const next = []; front.forEach((q, x) => { v[q] = val[x]; dist[q] = r; }); for (const q of front) near(q, o => { if (dist[o] === 65535 && !seen[o]) { seen[o] = 1; next.push(o); } }); front = next; }
  for (let q = 0; q < N; q++) al[q] = Math.min(1, Math.max(0, ext + 1 - dist[q]));
  return d.fl = {ext, v, al};
}
/* The color picture for the water on screen. It is painted for the view and a margin round it, at one dot for every two points of screen, from the readings blended along smooth curves (not straight lines between grid points, which showed the grid as creases). A drag inside the margin reuses it; zooming in past it, or leaving it, paints a new one. For water temp the whole-degree lines are worked out from the same blended numbers. */
let pics = [];
function layPic(d, lo, k, ramp) {
  const km = Math.abs(d.dla) * 111, f = layPrep(d, layer === 'chl' || d.gaps ? 1 : Math.min(40, Math.max(2, Math.ceil(15 / km)))); if (f.none) { if (layer !== 'chl' && !d.gaps) return null; f.v = f.al = new Float32Array(d.n * d.m); } /* a chlorophyll picture with no reading at all is still drawn: all of it is the no-reading pattern */
  const hw = W / 2 / cam.s, hh = H / 2 / cam.s, dx0 = d.lo0 - d.dlo / 2, dx1 = d.lo0 + (d.m - .5) * d.dlo, dy0 = my(Math.max(-84, d.la0 - d.dla / 2)), dy1 = my(Math.min(84, d.la0 + (d.n - .5) * d.dla)), iso = layer === 'temp' && !d.b;
  let p = pics.find(p => p.d === d && p.pal === pal && p.x0 <= Math.max(dx0, cam.x - hw) + 1e-9 && p.x1 >= Math.min(dx1, cam.x + hw) - 1e-9 && p.y0 <= Math.max(dy0, cam.y - hh) + 1e-9 && p.y1 >= Math.min(dy1, cam.y + hh) - 1e-9 && p.s >= cam.s * .3 && p.s <= cam.s * 1.3);
  if (p) { p.at = Date.now(); return p; }
  const x0 = Math.max(dx0, cam.x - hw * 2), x1 = Math.min(dx1, cam.x + hw * 2), y0 = Math.max(dy0, cam.y - hh * 2), y1 = Math.min(dy1, cam.y + hh * 2); if (x1 <= x0 || y1 <= y0) return null;
  const s = cam.s * .5, pw = Math.max(2, Math.min(1400, Math.round((x1 - x0) * s))), ph = Math.max(2, Math.min(1400, Math.round((y1 - y0) * s))), n = d.n, m = d.m, v = f.v, al = f.al, N = ramp.length / 4 - 1;
  const c = document.createElement('canvas'); c.width = pw; c.height = ph; const im = new ImageData(pw, ph), px = im.data, fld = iso ? new Float32Array(pw * ph) : null, rv = new Float32Array(m), ra = new Float32Array(m);
  /* chlorophyll only: where the water has no reading (nrI), the line round it (edI), and where Clear filled it in from a coarser picture (esI). See chlCloud. */
  const chl = layer === 'chl' || !!d.gaps, nrI = chl ? new ImageData(pw, ph) : null, edI = chl ? new ImageData(pw, ph) : null, ev = chl && d.e ? Float32Array.from(d.e, x => x > 2 || x === 1 ? 1 : 0) : null, esI = ev ? new ImageData(pw, ph) : null, re = ev ? new Float32Array(m) : null, ink = pal.dark && !paper ? [226, 233, 240] : [78, 92, 106];
  const J = new Int32Array(pw * 4), WX = new Float32Array(pw * 4), TX = new Float32Array(pw), cl = (i, t) => i < 0 ? 0 : i > t ? t : i, cub = (t, o, W4) => { const t2 = t * t, t3 = t2 * t; W4[o] = (-t3 + 2 * t2 - t) / 2; W4[o + 1] = (3 * t3 - 5 * t2 + 2) / 2; W4[o + 2] = (-3 * t3 + 4 * t2 + t) / 2; W4[o + 3] = (t3 - t2) / 2; };
  for (let x = 0; x < pw; x++) { const fj = (x0 + (x + .5) * (x1 - x0) / pw - d.lo0) / d.dlo, j0 = Math.floor(fj); cub(TX[x] = fj - j0, x * 4, WX); for (let e = 0; e < 4; e++) J[x * 4 + e] = cl(j0 - 1 + e, m - 1); }
  const WY = new Float32Array(4), top = TOP[layer], cur = layer === 'cur';
  for (let y = 0, o = 0; y < ph; y++) { const fi = (iy(y1 - (y + .5) * (y1 - y0) / ph) - d.la0) / d.dla, i0 = Math.floor(fi), t = fi - i0; cub(t, 0, WY); const r0 = cl(i0 - 1, n - 1) * m, r1 = cl(i0, n - 1) * m, r2 = cl(i0 + 1, n - 1) * m, r3 = cl(i0 + 2, n - 1) * m;
    for (let j = 0; j < m; j++) { rv[j] = WY[0] * v[r0 + j] + WY[1] * v[r1 + j] + WY[2] * v[r2 + j] + WY[3] * v[r3 + j]; ra[j] = (1 - t) * al[r1 + j] + t * al[r2 + j]; if (re) re[j] = (1 - t) * ev[r1 + j] + t * ev[r2 + j]; }
    for (let x = 0, q = 0; x < pw; x++, q += 4, o += 4) { const val = WX[q] * rv[J[q]] + WX[q + 1] * rv[J[q + 1]] + WX[q + 2] * rv[J[q + 2]] + WX[q + 3] * rv[J[q + 3]], a = ra[J[q + 1]] + (ra[J[q + 2]] - ra[J[q + 1]]) * TX[x];
      if (fld) fld[y * pw + x] = val;
      if (nrI) { nrI.data[o + 3] = a >= .6 ? 0 : a <= .4 ? 255 : Math.round((.6 - a) * 1275); const eg = 1 - Math.abs(a - .5) / .12; if (eg > 0) { const E = edI.data; E[o] = ink[0]; E[o + 1] = ink[1]; E[o + 2] = ink[2]; E[o + 3] = Math.round(eg * 140); }
        if (re && a > .4) { const b = re[J[q + 1]] + (re[J[q + 2]] - re[J[q + 1]]) * TX[x]; if (b > .4) esI.data[o + 3] = b >= .6 ? 255 : Math.round((b - .4) * 1275); } }
      if (a < .02) continue; let fr = d.b ? (top ? val / top : (val - lo) / k) : (val - lo) / k; fr = fr < 0 ? 0 : fr > 1 ? 1 : fr; if (cur && d.b) fr = Math.sqrt(fr);
      const ci = Math.round(fr * N) * 4; px[o] = ramp[ci]; px[o + 1] = ramp[ci + 1]; px[o + 2] = ramp[ci + 2]; px[o + 3] = Math.round(Math.min(1, a) * 255); } }
  c.getContext('2d').putImageData(im, 0, 0); p = {d, pal, cv: c, x0, x1, y0, y1, s: pw / (x1 - x0), pw, ph, at: Date.now(), iso: null};
  if (fld) p.iso = isoLines(fld, px, pw, ph);
  if (nrI) { const cnv = im => { const k = document.createElement('canvas'); k.width = pw; k.height = ph; k.getContext('2d').putImageData(im, 0, 0); return k; }; p.nr = cnv(nrI); p.ed = cnv(edI); p.es = esI ? cnv(esI) : null; p.paper = paper; }
  pics.push(p); if (pics.length > 3) pics = pics.sort((a, b) => b.at - a.at).slice(0, 3); return p;
}
/* Whole-degree lines for water temp: every 1, 2, 5 or 10 degrees, whichever gives about ten lines or fewer over this water. Each small square of the blended numbers is cut where a level crosses it. */
function isoLines(fld, px, pw, ph) {
  const st = 2; let lo = 1e9, hi = -1e9; for (let i = 0; i < pw * ph; i++) if (px[i * 4 + 3] > 127) { const t = fld[i]; if (t < lo) lo = t; if (t > hi) hi = t; } if (hi <= lo) return null;
  const step = [1, 2, 5].find(x => (hi - lo) / x <= 10) || 10, thin = new Path2D(), bold = new Path2D(), per = new Map(), EX = [0, st, st, 0], EY = [0, 0, st, st];
  for (let y = 0; y + st < ph; y += st) for (let x = 0; x + st < pw; x += st) { const q = y * pw + x, a = [fld[q], fld[q + st], fld[q + st * pw + st], fld[q + st * pw]]; if (px[q * 4 + 3] < 128 || px[(q + st) * 4 + 3] < 128 || px[(q + st * pw + st) * 4 + 3] < 128 || px[(q + st * pw) * 4 + 3] < 128) continue;
    const mn = Math.min(a[0], a[1], a[2], a[3]), mx = Math.max(a[0], a[1], a[2], a[3]);
    for (let L = Math.ceil(mn / step) * step; L < mx; L += step) { const e = []; for (let g = 0; g < 4; g++) { const h = (g + 1) % 4; if ((a[g] > L) !== (a[h] > L)) { const t = (L - a[g]) / (a[h] - a[g]); e.push(x + .5 + EX[g] + (EX[h] - EX[g]) * t, y + .5 + EY[g] + (EY[h] - EY[g]) * t); } }
      if (e.length < 4) continue; const path = L % (step === 1 ? 5 : 10) === 0 ? bold : thin; path.moveTo(e[0], e[1]); path.lineTo(e[2], e[3]); if (e.length === 8) { path.moveTo(e[4], e[5]); path.lineTo(e[6], e[7]); }
      let s = per.get(L); if (!s) per.set(L, s = []); s.push((e[0] + e[2]) / 2, (e[1] + e[3]) / 2); } }
  /* one number for each line, on the piece of it nearest the middle of the picture, and never two numbers close together */
  const tags = []; for (const [L, s] of [...per].sort((a, b) => a[0] - b[0])) { let best = -1, bd = 1e18; for (let i = 0; i < s.length; i += 2) { const dd = (s[i] - pw / 2) ** 2 + (s[i + 1] - ph / 2) ** 2; if (dd < bd && !tags.some(t => (t[0] - s[i]) ** 2 + (t[1] - s[i + 1]) ** 2 < 45 * 45)) { bd = dd; best = i; } } if (best >= 0 && s.length >= 12) tags.push([s[best], s[best + 1], L]); }
  return {step, thin, bold, tags};
}
function layIso(p) {
  const k = cam.s / p.s, ox = X(p.x0), oy = H / 2 + (cam.y - p.y1) * cam.s; cx.save(); cx.translate(ox, oy); cx.scale(k, k); cx.lineCap = cx.lineJoin = 'round';
  for (const [path, w] of [[p.iso.thin, 1], [p.iso.bold, 1.7]]) { cx.strokeStyle = 'rgba(0,30,60,.22)'; cx.lineWidth = (w + 1.2) / k; cx.stroke(path); cx.strokeStyle = 'rgba(255,255,255,.9)'; cx.lineWidth = w / k; cx.stroke(path); } /* white, on a faint dark edge so it still shows over the pale and yellow parts of the scale */
  cx.restore(); cx.font = '600 15px ' + FONT_DATA; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round';
  for (const [x, y, L] of p.iso.tags) { const sx = ox + x * k, sy = oy + y * k; if (sx < 20 || sy < 20 || sx > W - 20 || sy > H - 20) continue; cx.strokeStyle = 'rgba(0,30,60,.7)'; cx.lineWidth = 3; cx.strokeText(L + '°', sx, sy); cx.fillStyle = '#fff'; cx.fillText(L + '°', sx, sy); }
  cx.textAlign = 'start'; cx.textBaseline = 'alphabetic'; cx.lineWidth = 1;
}
/* Water with no chlorophyll reading is not left as a hole: it is covered with a flat grey-white pattern of small cloud tops, so a gap reads as "the satellite could not see here" and not as a fault. Over water that Clear filled in from a coarser picture, the same cloud tops are drawn alone and faint, so readings and estimates can be told apart at a glance. The pattern is a tile drawn at the screen's own sharpness and cut to shape by the picture's masks; it keeps its place on the water while the map is dragged. The land goes on after it, so it never runs ashore. It is a drawing only: a tap there says there is no reading. */
const cloudT = {}; let cloudCv = null;
function cloudTile(dark, faint) {
  const k = (dark ? 'd' : 'l') + (faint ? 'f' : '') + DP; if (cloudT[k]) return cloudT[k]; const S = 30, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = Math.round(S * DP); x.scale(c.width / S, c.width / S);
  if (!faint) { x.fillStyle = dark ? 'rgba(136,148,162,.62)' : 'rgba(232,236,240,.9)'; x.fillRect(0, 0, S, S); }
  x.strokeStyle = faint ? (dark ? 'rgba(240,244,248,.5)' : 'rgba(255,255,255,.8)') : dark ? 'rgba(236,241,246,.7)' : 'rgba(112,126,140,.7)'; x.lineWidth = faint ? 1.5 : 1.3; x.lineCap = x.lineJoin = 'round';
  const puff = (px, py) => { x.beginPath(); x.arc(px, py, 3.5, Math.PI, 0); x.arc(px + 6.5, py - 1.5, 4.5, Math.PI * 1.15, -Math.PI * .1); x.arc(px + 12.5, py, 3.5, Math.PI, 0); x.stroke(); };
  puff(5, 10); puff(20, 25); puff(-10, 25);
  return cloudT[k] = c;
}
const cloudUrl = faint => { const k = 'u' + (pal && pal.dark ? 'd' : 'l') + (faint ? 'f' : ''); return cloudT[k] || (cloudT[k] = cloudTile(pal && pal.dark, faint).toDataURL()); };
function chlCloud(p) {
  const w = Math.round(W * DP), h = Math.round(H * DP), c = cloudCv = cloudCv || document.createElement('canvas'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const x = c.getContext('2d'), dx = X(p.x0), dy = H / 2 + (cam.y - p.y1) * cam.s, dw = (p.x1 - p.x0) * cam.s, dh = (p.y1 - p.y0) * cam.s, T = Math.round(30 * DP), ox = ((X(0) * DP) % T + T) % T, oy = (((H / 2 + cam.y * cam.s) * DP) % T + T) % T;
  for (const [mask, faint] of [[p.nr, 0], [p.es, 1]]) { if (!mask) continue;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h); x.fillStyle = x.createPattern(cloudTile(pal.dark && !p.paper, faint), 'repeat'); x.translate(ox - T, oy - T); x.fillRect(0, 0, w + 2 * T, h + 2 * T);
    x.setTransform(DP, 0, 0, DP, 0, 0); x.globalCompositeOperation = 'destination-in'; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(mask, dx, dy, dw, dh);
    cx.drawImage(c, 0, 0, W, H); }
  cx.imageSmoothingQuality = 'high'; cx.drawImage(p.ed, dx, dy, dw, dh); cx.imageSmoothingQuality = 'low';
}
function drawLayer(overChart, part) { /* part 1: only the color. part 2: only the arrows. Land is drawn between the two, so color never spills ashore but wind arrows still show over land. */
  const d = lay && lay.g; if (!d) return;
  if (BRK && brk && layer === 'temp' && !d.b) { if (part !== 2) drawBrk(d, overChart); return; }
  if (part !== 2 && !(d.b && cfg().noshade)) { /* color for how much, on that layer's one fixed scale */
    const y1 = my(d.la0 + (d.n - .5) * d.dla), y0 = my(d.la0 - d.dla / 2), fx = FIXED[layer], lo = d.b ? 0 : fx ? fx[0] : lay.lo, k = (TOP[layer] || (fx ? fx[1] : lay.hi)) - lo || 1, ramp = layer === 'temp' ? pal.sst : pal.tramp;
    const p = layPic(d, lo, k, ramp); if (!p) return;
    tint(overChart, .62); cx.imageSmoothingQuality = 'high'; cx.drawImage(p.cv, X(p.x0), H / 2 + (cam.y - p.y1) * cam.s, (p.x1 - p.x0) * cam.s, (p.y1 - p.y0) * cam.s); cx.imageSmoothingQuality = 'low'; cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    if (p.nr) chlCloud(p); if (p.iso) layIso(p); lay.iso = p.iso ? p.iso.step : 0;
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
    const len = (9 + 25 * (TOP[layer] ? frac(s, layer) : Math.min(1, s / top))) * z, ux = u / s, uy = -v / s, tx = x + ux * len / 2, ty = y + uy * len / 2;
    cx.moveTo(x - ux * len / 2, y - uy * len / 2); cx.lineTo(tx, ty); cx.moveTo(tx - (ux * .8 - uy * .6) * 6, ty - (uy * .8 + ux * .6) * 6); cx.lineTo(tx, ty); cx.lineTo(tx - (ux * .8 + uy * .6) * 6, ty - (uy * .8 - ux * .6) * 6);
  }
  cx.strokeStyle = pal.bg; cx.lineWidth = 4.5 * z; cx.stroke(); cx.strokeStyle = pal.ink; cx.lineWidth = 1.8 * z; cx.stroke(); /* a pale edge keeps arrows readable over a busy chart */
  cx.lineCap = 'butt'; cx.strokeStyle = pal.line; cx.lineWidth = 1;
}
/* satellite water temp at each entry's own spot and day, so many trips can be filtered by it */
let satting = false;
async function syncSat(loud) {
  if (satting || PREVIEW || !navigator.onLine || rec) return null; satting = true; let n = 0, none = 0, err = null; const got = new Map();
  /* every entry with a position gets one, whether or not the weather service had anything for that day. The exact spot is tried first as part of a small square (about 3 miles across), and if the satellite has no reading right there (too close to land), the nearest water in the square is used. */
  const todo = entries().filter(e => !e.sample && e.lat != null && Date.now() - e.t > 6e5 && (!e.cond || e.cond.sat === undefined || (e.cond.sat === null && !e.cond.satNear)));
  for (const e of todo.slice(0, 400)) {
    const d = new Date(e.t).toISOString().slice(0, 10), la = +e.lat.toFixed(2), lo = +e.lon.toFixed(2), k = d + '|' + la + '|' + lo;
    if (!got.has(k)) got.set(k, await jget('erddap/griddap/jplMURSST41.json?' + encodeURIComponent(`analysed_sst[(${d}T09:00:00Z)][(${(la - .02).toFixed(2)}):(${(la + .02).toFixed(2)})][(${(lo - .02).toFixed(2)}):(${(lo + .02).toFixed(2)})]`)).then(j => { let best = null, bd = 9; for (const r of j.table.rows) { if (r[3] == null) continue; const q = (r[1] - e.lat) ** 2 + ((r[2] - e.lon) * Math.cos(e.lat * Math.PI / 180)) ** 2; if (q < bd) { bd = q; best = r[3]; } } return best == null ? null : +(best * 1.8 + 32).toFixed(1); }, x => { err = x; return undefined; }));
    const v = got.get(k); if (v === undefined) { if (Date.now() - e.t > 3 * 864e5) break; err = null; continue; } /* a new day is not out yet; an old day failing means the service is down, so stop */
    e.cond = e.cond || {}; e.cond.sat = v; e.cond.satNear = 1; await put(e); if (v == null) none++; else n++;
  }
  satting = false; if (n || none) changed();
  if (loud) toast(err != null ? 'NOAA\u2019s satellite server could not be reached' + (typeof err === 'number' ? ' (error ' + err + ')' : '') + '. ' + (n ? plural(n, 'entry', 'entries') + ' filled before it stopped.' : 'Nothing was filled.') : n ? 'Satellite water temp added to ' + plural(n, 'entry', 'entries') + (todo.length > 400 ? '. More to go: press again.' : '') : none ? 'The satellite has no reading at those positions' : 'Every entry with a position already has satellite water temp');
  return {n, none, err};
}

/* ---------- The edge of the map ----------
   The map only goes where the app has something to show: the regions in REGIONS, which is all of them and not just the ones on this device. Three rules, all in camLimit(), which every way of moving the map passes through (a drag and a zoom call it themselves; everything else is caught when the map is next drawn):
   1. No further out than the view that holds every region, and never further out than the 30 dots to a degree it has always stopped at (camMin).
   2. The screen stays inside the one rectangle round every region. It may run past it by half a degree, or by half a screen when that is less, so a mark on the very edge can still be put in the middle once zoomed in. This is what stops a slide north into Canada or west of Pensacola.
   3. The middle of the screen stays over a region: within EDGE_M of one of the regions' boxes, give or take a quarter of a screen. That rectangle has two empty corners, open ocean off Florida and the Midwest, and this is what keeps the map out of them.
   At an edge the map stops and stays put: there is no bounce and nothing to fight. Zooming out near an edge slides the map inward as the view widens.
   The owner's own records are never out of reach. A spot, an entry, a trip's path or a saved map that lies outside every region gets a box of its own (one degree across, stretched back to the nearest region), so jumping to it works and the map can be moved about there and slid back to the coast. The boat on a trip that is under way counts too.
   A new region needs nothing here: its box in REGIONS widens the edge. launch-prep has a check (reach.js) that every mark in a region's file can be reached. */
const EDGE_M = .4, EDGE_OVER = .5; /* degrees. EDGE_M: how far past a region's box the middle of the map may go; every wreck, rock, reef, ground, lane and sector corner in the six regions' files lies within it. EDGE_OVER: how far the screen may run past the rectangle round everything */
function mapEdge() { /* {B: boxes the middle may be in, as [west, east, south, north] with north and south in the map's own stretched latitude, R: the rectangle round them all, trip: a trip is under way} */
  const key = rev + '|' + items.size + '|' + areas().length; if (mapEdge.k === key) return mapEdge.v;
  const B = REGIONS.map(r => [r.box[1] - EDGE_M, r.box[3] + EDGE_M, my(r.box[0] - EDGE_M), my(r.box[2] + EDGE_M)]), inB = (x, y) => B.some(b => x >= b[0] && x <= b[1] && y >= b[2] && y <= b[3]);
  const NR = B.length, lane = (x0, x1, y0, y1) => { const x = (x0 + x1) / 2, y = (y0 + y1) / 2; let qx = x, qy = y, best = Infinity; for (let k = 0; k < NR; k++) { const b = B[k], px = Math.min(b[1], Math.max(b[0], x)), py = Math.min(b[3], Math.max(b[2], y)), d = (px - x) ** 2 + (py - y) ** 2; if (d < best) { best = d; qx = px; qy = py; } } return [Math.min(x0, qx), Math.max(x1, qx), Math.min(y0, qy), Math.max(y1, qy)]; }; /* a box out on its own is stretched back to the nearest region, so the map can be slid from one to the other without zooming out first */
  const own = new Map(), add = (la, lo) => { if (!Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 84) return; const y = my(la); if (inB(lo, y)) return; const i = Math.round(lo * 2), j = Math.round(y * 2), k = i + ',' + j; if (!own.has(k)) own.set(k, lane(i / 2 - .5, i / 2 + .5, j / 2 - .5, j / 2 + .5)); };
  for (const e of all('entry')) add(e.lat, e.lon); for (const s of all('spot')) add(s.lat, s.lon);
  for (const t of all('trip')) if (Array.isArray(t.track)) for (let i = 0, n = t.track.length; i < n; i += 10) { const p = t.track[i === 0 ? 0 : Math.min(i, n - 1)]; if (p) add(p[1], p[2]); }
  for (const a of areas()) if (a.box && [a.box.x0, a.box.x1, a.box.y0, a.box.y1].every(Number.isFinite)) B.push(lane(a.box.x0, a.box.x1, a.box.y0, a.box.y1)); /* a saved map is its own box: it is already in these units */
  for (const b of own.values()) B.push(b);
  const R = [Math.min(...B.map(b => b[0])), Math.max(...B.map(b => b[1])), Math.min(...B.map(b => b[2])), Math.max(...B.map(b => b[3]))];
  mapEdge.k = key; return mapEdge.v = {B, R, trip: !!active()};
}
function camMin() { const R = mapEdge().R; return W && H ? Math.max(30, Math.min(W / (R[1] - R[0] + 2 * EDGE_OVER), H / (R[3] - R[2] + 2 * EDGE_OVER))) : 30; } /* on a wide window the whole coast fits before 30 dots to a degree is reached, and the map stops there */
function camLimit() {
  if (!cam || !W || !H || PREVIEW) return; const e = mapEdge(), R = e.R, lo = camMin(); if (cam.s < lo) cam.s = lo; else if (cam.s > 60000) cam.s = 60000;
  const hw = W / 2 / cam.s, hh = H / 2 / cam.s, ex = Math.min(hw, EDGE_OVER), ey = Math.min(hh, EDGE_OVER), mid = (a, b, v) => a > b ? (a + b) / 2 : v < a ? a : v > b ? b : v;
  let x0 = R[0] - ex + hw, x1 = R[1] + ex - hw, y0 = R[2] - ey + hh, y1 = R[3] + ey - hh; if (x0 > x1) x0 = x1 = (R[0] + R[1]) / 2; if (y0 > y1) y0 = y1 = (R[2] + R[3]) / 2; /* a screen wider than everything is held in the middle */
  let bx = mid(x0, x1, cam.x), by = mid(y0, y1, cam.y), best = Infinity; const gx = hw / 2, gy = hh / 2, f = e.trip && fix && Date.now() - fix.t < 3e5 ? [fix.lon - .5, fix.lon + .5, my(fix.lat) - .5, my(fix.lat) + .5] : null;
  for (let i = f ? -1 : 0; i < e.B.length; i++) { const b = i < 0 ? f : e.B[i], a0 = Math.max(b[0] - gx, x0), a1 = Math.min(b[1] + gx, x1), c0 = Math.max(b[2] - gy, y0), c1 = Math.min(b[3] + gy, y1); if (a0 > a1 || c0 > c1) continue;
    const px = mid(a0, a1, cam.x), py = mid(c0, c1, cam.y), d = (px - cam.x) ** 2 + (py - cam.y) ** 2; if (d < best) { best = d; bx = px; by = py; if (!d) break; } }
  if (bx !== cam.x) cam.x = bx; if (by !== cam.y) cam.y = by;
}
/* "Go to where I am" from outside the regions: the map goes to the nearest edge, and one line says why. Once a visit, and never on a trip, where the boat is always in reach. */
function camOut(la, lo) { if (camOut.said || mapEdge().trip) return; const y = my(la); if (mapEdge().B.some(b => lo >= b[0] && lo <= b[1] && y >= b[2] && y <= b[3])) return; camOut.said = true; toast('You are outside the water this app covers, the Atlantic and Gulf coasts from Maine to Florida. The map is at the nearest edge.'); }
{ /* drag, pinch, wheel */
  const pt = new Map(); let moved = 0, gap = 0;
  const hit = a => snap(iy(cam.y - (a[1] - H / 2) / cam.s), cam.x + (a[0] - W / 2) / cam.s);
  const zoom = (k, x, y) => { const wx = cam.x + (x - W / 2) / cam.s, wy = cam.y - (y - H / 2) / cam.s; cam.s = Math.min(60000, Math.max(camMin(), cam.s * Math.min(1.5, Math.max(.67, k)))); /* no further out than the whole Northeast coast, and no more than half again per step, so one hard flick of a wheel cannot throw the map across ten levels */ cam.x = wx - (x - W / 2) / cam.s; cam.y = wy + (y - H / 2) / cam.s; camLimit(); paint(); };
  /* buttons, keys and a double tap zoom in a short glide, using the same instant slide-and-stretch as a pinch, with one true redraw at the end */
  let gl = 0, tap = null; const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const glide = (k, x, y) => { const n = calm.matches ? 2 : 9, st = Math.pow(k, 1 / n); let i = 0; cancelAnimationFrame(gl); const go = () => { if (!calm.matches) moving = performance.now() + 250; zoom(st, x, y); if (++i < n && !calm.matches) gl = requestAnimationFrame(go); else if (i < n) go(); else { moving = 0; paint(); } }; go(); };
  const box = $('chart'), pos = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left - box.clientLeft, e.clientY - r.top - box.clientTop]; }; /* measured from the frame round the map, which stays put while the picture slides */
  cv.addEventListener('pointerdown', e => { defView = false; try { cv.setPointerCapture(e.pointerId); } catch (_) {} pt.set(e.pointerId, pos(e)); if (pt.size === 1) moved = 0; gap = 0; });
  cv.addEventListener('pointermove', e => { const a = pt.get(e.pointerId); if (!a) return; const b = pos(e); if (pt.size === 1) { const dx = b[0] - a[0], dy = b[1] - a[1]; moved += Math.abs(dx) + Math.abs(dy); cam.x -= dx / cam.s; cam.y += dy / cam.s; camLimit(); moving = performance.now() + 250; paint(); } pt.set(e.pointerId, b); if (pt.size === 2) { const [p, q] = [...pt.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (gap) { moving = performance.now() + 250; zoom(d / gap, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } gap = d; moved = 99; } });
  const up = e => { const a = pt.get(e.pointerId); pt.delete(e.pointerId); gap = 0; if (!pt.size && moving) { moving = 0; paint(); } if (a && e.type === 'pointerup' && moved < 8 && !pt.size && placing) { const p = hit(a); placeAt(p.lat, p.lon, p.name); } else if (a && e.type === 'pointerup' && moved < 8 && !pt.size && measure) { measure.push(hit(a)); paint(); } else if (a && e.type === 'pointerup' && moved < 8 && !pt.size) { const now = performance.now(); if (tap && now - tap[2] < 320 && Math.hypot(a[0] - tap[0], a[1] - tap[1]) < 32) { tap = null; glide(2, a[0], a[1]); return; } /* a second tap on the same place zooms in there */ tap = [a[0], a[1], now]; const q = hit(a), pn = !!panel && !isDesk(); if (panel === 'wxP') { wxAt(q); return; } /* Weather open: the tap chooses the forecast's place and nothing closes */ if (pn && !(q.wreck || q.reef || q.rock || q.ground || q.mine) && (cfg().nofish || !shown.some(e => Math.hypot(X(e.lon) - a[0], Y(e.lat) - a[1]) <= 14))) return panelShut(); if (pn) panelShut(); /* with a panel up, a tap on open water puts it away and a tap on a mark or catch shows that one. With a tapped point's sheet up, any tap moves the sheet to the new point */ picked = q; hitsAt = now; drawHits(); paint(); pinClear(picked); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  /* with a mouse, the readout follows the cursor */
  cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || pt.size) return; const a = pos(e); hover = {lat: iy(cam.y - (a[1] - H / 2) / cam.s), lon: cam.x + (a[0] - W / 2) / cam.s}; if (!pinRaf) pinRaf = requestAnimationFrame(() => { pinRaf = 0; readout(); }); pinExact(hover); });
  cv.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; hover = null; clearTimeout(exTimer); readout(); pinExact(picked); });
  cv.addEventListener('wheel', e => { defView = false; e.preventDefault(); moving = performance.now() + 250; zoom(Math.exp(-e.deltaY * .0016), ...pos(e)); }, {passive: false});
  cv.addEventListener('keydown', e => { const m = {ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60]}[e.key]; if (m) { cam.x += m[0] / cam.s; cam.y -= m[1] / cam.s; paint(); e.preventDefault(); } else if (e.key === '+' || e.key === '=') glide(1.6, W / 2, H / 2); else if (e.key === '-') glide(.625, W / 2, H / 2); else if (e.key === 'Enter') { picked = {lon: cam.x, lat: iy(cam.y)}; drawHits(); paint(); } });
  $('zoom').addEventListener('click', e => { const z = e.target.dataset.z; if (z === undefined) return; if (+z) glide(+z, W / 2, H / 2); else { fit(); paint(); } });
  const ro = new ResizeObserver(paint); ro.observe($('chart'));
  const re = () => { pal = null; for (let i = charts.length; i--;) if (charts[i].b === 'contour') charts.splice(i, 1); paint(); }; matchMedia('(prefers-color-scheme:dark)').addEventListener('change', re); new MutationObserver(re).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
}
/* Layers menu: one button on the map opens a short list with an icon for each thing the map can show and each base map */
const MI = {heat: ICON.fish, none: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM5.600 5.600l12.800 12.800', temp: 'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0Z', brk: 'M12 3c-3 3 3 6 0 9s3 6 0 9M4 8h4M4 16h4M16 8h4M16 16h4', chl: 'M5 19C5 10 10 5 19 5c0 9-5 14-14 14Zm0 0 9-9', cur: 'M3 8c4-3 8 3 13 0m0 0-3-3m3 3-3 3M3 16c4-3 8 3 13 0m0 0-3-3m3 3-3 3', wind: 'M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7', wave: 'M2 9c2.5-3 5-3 7.5 0s5 3 7.5 0 3-2 5-2M2 15c2.5-3 5-3 7.5 0s5 3 7.5 0 3-2 5-2',
  plain: 'M4 14c0-5 3-9 8-9s8 3 8 8-4 7-8 7-8-2-8-6Z', more: 'M4 7h10m4 0h2M4 17h2m4 0h10M14 5v4M6 15v4', save: 'M12 4v11m-4-4 4 4 4-4M5 19h14', photo: 'M4 8h3l2-3h6l2 3h3v11H4Zm8 9a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z', contour: 'M3 7c4-3 6 3 9 0s6-3 9 0M3 12c4-3 6 3 9 0s6-3 9 0M3 17c4-3 6 3 9 0s6-3 9 0', rule: 'M3 17 17 3l4 4L7 21Zm4-4 2 2m1-5 2 2m1-5 2 2', me: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-6v3m0 14v3M2 12h3m14 0h3', stack: 'M12 3 3 8l9 5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5', big: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', small: 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5'};
const mi = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${MI[k]}"/></svg>`, SHOWS = {heat: 'Fish', ...LAYERS}, /* a second press on the choice that is showing turns it off (offshore-30), and with nothing chosen only the base map shows: none of the angler's catches, no shading, no dots and no fish key. That state is the saved setting nofish; a colour layer picked after it keeps the fish off */ BASES = {plain: 'Plain outline', contour: 'Depth contours', photo: 'Satellite photo'}, OLDBASE = {land: 'Chart, land only', depth: 'Chart with depths'}; /* Fish per hour, and the two NOAA chart base maps, are no longer offered (offshore-28). OLDBASE only names what an offline area saved before then holds */
/* Chlorophyll and water temp each come as more than one picture (Live, 3-day, 7-day, Clear; Blended, Latest, 3-day). The choice lives on the layer's own button in the menu: the small arrow beside it, a long hold on it (half a second), or a right-click opens the choices in place, with the one in use marked; a plain press still just shows the layer. The button and the key name the picture in use; this menu is the only place it is changed. No message confirms a choice: the mark and the names are the feedback. */
const PICKS = {chl: [CHLMODES, chlMode, 'chl'], temp: [SSTMODES, sstMode, 'sst']}, CARET = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
let sub = '', held = 0, holdT = 0;
function pick(k, m) { const p = PICKS[k], c = cfg(); if (!p || !p[0][m] || p[1]() === m && layer === k) return; if (p[1]() !== m) { c[p[2]] = m; put(c); } if (k === 'chl' && layer === 'chl' && !onlyTrip && lay && lay.g) { layUi(); loadFc(); return; } /* chlorophyll already on the live map: the other picture is put together from what is on the device, so the map is not emptied first (chlLoad empties it if that takes more than an eighth of a second) */ layer = ''; setLayer(k); } /* remembered, and the picture is fetched again; passes already loaded are reused */
function drawMenu() {
  const on = BRK && brk && layer === 'temp' ? 'brk' : layer || (cfg().nofish ? 'none' : mode), shows = BRK ? Object.entries(SHOWS).flatMap(e => e[0] === 'temp' ? [e, ['brk', 'Temp breaks']] : [e]) : Object.entries(SHOWS), b = baseMap(), B = (attr, k, n, hit) => { const pk = attr === 'data-s' && PICKS[k], cur = pk && pk[0][pk[1]()], btn = `<button type="button" ${attr}="${k}" role="menuitemradio" aria-checked="${hit}">${mi(k)}<span>${n}${pk ? ` <small>· ${cur}</small>` : ''}</span></button>`;
    return pk ? `<span class="lw">${btn}<button type="button" class="car" data-c="${k}" aria-haspopup="true" aria-expanded="${sub === k}" aria-label="${n} picture: ${cur}. Change">${CARET}</button></span>` + (sub === k ? `<span class="sub" role="group" aria-label="${n} picture">` + Object.entries(pk[0]).map(([m, t]) => `<button type="button" data-pm="${k}:${m}" role="menuitemradio" aria-checked="${m === pk[1]()}">${t}</button>`).join('') + '</span>' : '') : btn; };
  fcLbl = satDown(); const onName = on === 'brk' ? 'Temp breaks' : on === 'none' ? 'Layers' : SHOWS[on] + (on === 'temp' && fcLbl ? ' · Forecast' : PICKS[on] ? ' · ' + PICKS[on][0][PICKS[on][1]()] : ''); { const nm = onName.replace(/ · .+$/, ''), sh = LAYSHORT[nm]; $('layBtn').innerHTML = mi('stack') + `<span>${sh ? `<i class="ln">${nm}</i><i class="ln s">${sh}</i>` : nm}${onName.replace(/^.*? · (.+)$|^.*$/, (m, x) => x ? '<small>' + x + '</small>' : '')}</span>`; } /* where the button is narrow (a 320 px screen, or Filters open beside the map) a long name is shown in its short form; the spoken label always has the whole name */ $('layBtn').setAttribute('aria-label', on === 'none' ? 'Layers. Showing the base map only' : 'Layers. Showing ' + onName);
  $('layMenu').innerHTML = '<h3>Show</h3><div role="group" aria-label="Show">' + shows.map(([k, n]) => B('data-s', k, n, on === k)).join('') + '</div><h3>Base map</h3><div role="group" aria-label="Base map">' + Object.entries(BASES).map(([k, n]) => B('data-b', k, n, b === k)).join('') + (b === 'photo' ? `<button type="button" data-pd="1" role="menuitemcheckbox" aria-checked="${!cfg().nophd}">${mi('contour')}<span>Depths on the photo</span></button>` : '') + `</div><h3 class="footh">Marks and offline</h3><div class="foot"><button type="button" data-a="layers">${mi('more')}<span>More options</span></button><button type="button" data-a="areas">${mi('save')}<span>Offline maps</span></button></div>`;
  $('fullBtn').innerHTML = mi($('chart').classList.contains('full') ? 'small' : 'big'); if (!$('meBtn').firstChild) { $('meBtn').innerHTML = mi('me'); $('msBtn').innerHTML = mi('rule'); }
}
const menu = open => { $('layMenu').hidden = !open; $('layBtn').setAttribute('aria-expanded', open); $('chart').classList.toggle('lmenu', open); if (!open && sub) { sub = ''; drawMenu(); } };
$('layMenu').addEventListener('pointerdown', e => { const t = e.target.closest('button[data-s]'), k = t && PICKS[t.dataset.s] ? t.dataset.s : ''; clearTimeout(holdT); if (k) holdT = setTimeout(() => { held = 1; sub = k; drawMenu(); }, 500); });
for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('layMenu').addEventListener(n, () => { clearTimeout(holdT); if (held) setTimeout(() => held = 0, 120); }); /* the press that ends a long hold must not also count as a plain press */
$('layMenu').addEventListener('contextmenu', e => { const t = e.target.closest('button[data-s]'); if (t && PICKS[t.dataset.s]) { e.preventDefault(); clearTimeout(holdT); sub = t.dataset.s; drawMenu(); } else if (e.target.closest('.lw,.sub')) e.preventDefault(); });
$('layBtn').addEventListener('click', () => { const open = $('layMenu').hidden; if (open && PICKS[layer] && !(BRK && brk && layer === 'temp') && sub !== layer) { sub = layer; drawMenu(); } menu(open); }); /* the layer that is showing opens with its pictures already listed, since this menu is the only place to change them */
$('layMenu').addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; if (held) { held = 0; return; }
  if (t.dataset.c) { const k = t.dataset.c; sub = sub === k ? '' : k; drawMenu(); const c = $('layMenu').querySelector('.car[data-c=' + k + ']'); if (c) c.focus(); return; }
  if (t.dataset.pm) { const [k, m] = t.dataset.pm.split(':'); menu(false); return pick(k, m); }
  if (t.dataset.pd) { const c = cfg(); c.nophd = c.nophd ? 0 : 1; put(c); menu(false); layUi(); return; } /* depths over the satellite photo, on or off */
  menu(false); const s = t.dataset.s, b = t.dataset.b;
  if (s === 'heat') { const c = cfg(), off = !layer && !c.nofish; if (!!c.nofish !== off) { c.nofish = off ? 1 : 0; put(c); } mode = 'heat'; if (layer) setLayer(layer); else layUi(); } /* Fish, pressed while it shows, turns it off; pressed otherwise it takes the place of whatever was showing */ else if (s) { const want = s === 'brk' && BRK, k = s === 'brk' ? 'temp' : s; if (layer !== k) { brk = want; setLayer(k); } else if (k === 'temp' && brk !== want) { brk = want; layUi(); } else { const c = cfg(); if (!c.nofish) { c.nofish = 1; put(c); } setLayer(k); } } /* a second press on the layer that is showing turns it off and leaves the base map alone */ /* temp breaks is the water temp picture drawn another way, so switching between the two asks for nothing new */
  else if (b) { const c = cfg(); c.base = b; put(c); waitNote(''); layUi(); } });
document.addEventListener('pointerdown', e => { if (!$('layMenu').hidden && !e.target.closest('#layMenu,#layBtn')) menu(false); });
/* Clear map: the first button in the column on the right hides everything laid over the map that is information (the key, the readout, the card for a tapped point, notes, chips, and the status at the top unless it is a warning) and leaves every button, so the water is easy to see. The hiding is all in app.css (#chart.full). A tap still marks the point, and its card is there when the mode is left. A recording keeps its Stop button, and messages that need an answer still come up. It lasts for this visit only: the app always opens with everything showing. Where the browser allows it (Android; an iPhone does not, and the installed app has no browser bars anyway) the page also goes to true full screen. The same button, Escape or Back leaves it. It took over the button, the function and the class name ("full") of the full-screen mode the map-first layout made redundant. */
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null; let fsOn = false, fullWant = false, fullHash = location.hash; /* fullWant: the mode was chosen and not yet left, so it comes back with the map after a look at Log, Trips or Settings (route() takes it off on the way out). fullHash: the address when the last press of Back or a tab was dealt with */
function ovTop() { return $('dlg').open || !$('layMenu').hidden || !!(panel && !noBack(panel)) || !!(ob && !ob.full); } /* something is open over the map that Back closes first */
function setFull(on) { const c = $('chart'), R = document.documentElement, b = $('fullBtn'); if (on || view === 'map') fullWant = on; if (c.classList.contains('full') === on) return; c.classList.toggle('full', on); R.classList.toggle('mapclear', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Show the map\u2019s information again' : 'Clear the map'); if (on && !R.classList.contains('desk') && panel) panelShut(); /* on a touch screen the mode leaves only the map's own buttons: an open panel goes too */
  if (on) { backArm(); if (!R.classList.contains('desk') && R.requestFullscreen && !navigator.standalone && !matchMedia('(display-mode:standalone)').matches) try { const p = R.requestFullscreen({navigationUI: 'hide'}); if (p && p.catch) p.catch(() => {}); } catch (_) {} }
  else { ovTidy(); if (fsEl() && document.exitFullscreen) try { fsOn = false; const p = document.exitFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (_) {} }
  drawMenu(); if (!on) drawHits(); paint(); }
$('fullBtn').setAttribute('aria-label', 'Clear the map'); $('zoom').prepend($('fullBtn')); /* first in the column, where the card for a tapped point never covers it, even on the smallest phone */
document.addEventListener('fullscreenchange', () => { if (fsEl()) fsOn = true; else if (fsOn) { fsOn = false; setFull(false); } }); /* full screen left with the device's own gesture: the mode goes with it */
window.addEventListener('hashchange', () => { fullHash = location.hash; if (fullWant) setTimeout(() => { if (fullWant && view === 'map') setFull(true); }); }); /* back on the map with the mode still chosen. True full screen does not come back by itself: a browser only grants it on a press */
window.addEventListener('popstate', () => { if (!$('chart').classList.contains('full') || location.hash !== fullHash) return; const top = ovTop(); setTimeout(() => { if (!$('chart').classList.contains('full') || armed()) return; if (top) backArm(); else setFull(false); }); }, true); /* Back: whatever is open on top closes first (the listener further down), and the marker goes back in for this mode; with nothing on top, Back leaves the mode. A press that changes the address is a move to another page, not a Back out of the mode */
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const top = ovTop() || !!panel || !$('onb').hidden; menu(false); if (!top && view === 'map') setFull(false); } }); /* on Log, Trips or Settings, Escape belongs to that screen (Settings goes back one level) and the mode is kept for the return to the map */
$('fcT').addEventListener('input', e => { fstep = +e.target.value; showFc(); });
$('monthRow').addEventListener('click', e => { const i = e.target.dataset.mo; if (i === undefined) return; f.months = f.months.includes(+i) ? f.months.filter(x => x !== +i) : [...f.months, +i]; drawMap(); });
let sideT = 0;
$('side').addEventListener('input', e => { const k = e.target.id.slice(2); if (e.target.id.startsWith('f-') && k in f) { f[k] = e.target.type === 'number' ? num(e.target.value) : e.target.value; clearTimeout(sideT); if (e.target.tagName === 'SELECT') drawMap(); else sideT = setTimeout(drawMap, 220); } }); /* a typed filter waits for a pause instead of redoing the whole map on every key */
function clearF() { Object.assign(f, {months: [], species: '', spp: [], result: '', mode: '', year: '', dir: '', tide: '', q: '', t0: null, t1: null, d0: null, d1: null, wave: null, wind: null}); document.querySelectorAll('#side input').forEach(i => i.value = ''); onlyTrip = null; picked = null; layer = ''; lay = null; fc = null; fstep = 0; }
$('clearF').addEventListener('click', () => { clearF(); drawMap(); });
$('cal').addEventListener('click', e => { const b = e.target.closest('[data-cs]'); if (!b) return; spSet(b.dataset.cs === 'Unknown' ? [] : [b.dataset.cs]); f.months = [+b.dataset.cm]; picked = null; drawMap(); fit(); paint(); scrollTo({top: 0}); });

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
  changed(); if (bad) toast(plural(bad, 'photo') + ' could not be read' + (n ? '. The other ' + n + ' were added.' : '')); if (view !== 'trips') location.hash = 'trips';
}
function photoDlg(id) {
  const p = items.get(id), fs = entries().filter(e => e.tripId === p.tripId && e.type === 'fish').sort((a, b) => a.t - b.t);
  show(`<h2 id="dlgT">${p.t ? 'Taken at ' + clock(p.t) : 'Photo with no time on it'}</h2><img src="${urls.get(id)}" alt="Selected photo" style="max-width:100%;max-height:50vh;display:block;margin:10px auto"><label>Which fish is this?<select id="phE">${opt([['', 'Just a trip photo'], ...fs.map(e => [e.id, clock(e.t) + ', ' + headline(e)])], p.entryId)}</select></label><div class="acts"><button type="button" class="go" data-a="phsave" data-p="${esc(id)}">Save</button><button type="button" class="wipe" data-a="phdel" data-p="${esc(id)}">Delete photo</button></div>`);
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
async function backup(b) {
  const wo = waitBtn(ready ? null : b); if (ready) { const ok = await give(ready.n, ready.b); if (ok) { await put(Object.assign(cfg(), {backed: Date.now()})); toast('Backup saved'); } ready = null; return draw(); }
  const parts = ['{"app":"offshorelog","v":1,"items":' + JSON.stringify([...items.values()].filter(o => !o.sample && o.kind !== 'cfg')) + ',"blobs":{']; let n = 0;
  for (const o of items.values()) if (!o.sample && !o.deleted && (o.audio || o.kind === 'photo')) { const id = (o.kind === 'photo' ? 'p-' : 'a-') + o.id, b = await getBlob(id); if (b) parts.push((n++ ? ',' : '') + JSON.stringify(id) + ':' + JSON.stringify(await b64(b))); }
  parts.push('}}'); ready = {n: 'greenhorn-log-' + today() + '.json', b: new Blob(parts, {type: 'application/json'})}; wo(); draw(); toast('Backup is ready. Press Save backup file.');
}
async function restore(b) {
  const fl = (await choose('.json,application/json'))[0]; if (!fl) return; const wo = waitBtn(b);
  try {
    const j = JSON.parse(await fl.text()); if (j.app !== 'offshorelog' || !Array.isArray(j.items)) throw 0;
    dropSample(true); const a = j.items.filter(o => o && typeof o.id === 'string' && o.id !== 'cfg' && ['trip', 'entry', 'spot', 'photo'].includes(o.kind) && !((items.get(o.id) || {}).u >= o.u)).map(recTidy).filter(o => o.kind !== 'spot' || (typeof o.lat === 'number' && typeof o.lon === 'number')); await putMany(a); /* never the settings record (id cfg): a file made elsewhere must not change this device's settings */
    for (const k in j.blobs || {}) { if (await getBlob(k)) continue; /* a photo or recording this device already holds under that name is left as it is: a file from elsewhere adds, it never replaces */ const [h, d] = j.blobs[k].split(','), s = atob(d), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); const ty = (h.match(/data:(.*?)(;base64)?$/) || [])[1] || ''; await putBlob(k, new Blob([u], {type: /^(image\/(jpeg|png|webp|gif|avif|heic|heif)|(audio|video)\/[\w.+-]+(;[\w.=,+\- "]*)?)$/i.test(ty) ? ty : 'application/octet-stream'})); } /* only picture and sound types are kept as such: a file from elsewhere cannot plant a web page among the photos */
    changed(); toast(plural(a.length, 'record') + ' added'); regLate();
  } catch (_) { toast('That file is not a Greenhorn backup'); } wo();
}
function csv() {
  const j = join(), H = ['Trip', 'Date', 'Time', 'Kind', 'Fishing', 'Spot', 'Latitude', 'Longitude', 'Species', 'Landed', 'Kept', 'Lost', 'Smallest in', 'Biggest in', 'Weight lb', 'Bait', 'Rod position', 'Gear', 'Caught at ft', 'Water depth ft', 'Boat water temp F', 'Satellite water temp F', 'Model water temp F', 'Water color', 'Structure', 'Air F', 'Wind kt', 'Wind from', 'Waves ft', 'Wave period s', 'Pressure mb', 'Current kt', 'Tide', 'Hours from tide', 'Moon', 'Said', 'Notes', 'Approved'];
  return L.csv([H, ...entries().filter(e => !e.sample || PREVIEW).sort((a, b) => a.t - b.t).map(e => { const t = items.get(e.tripId) || {}, s = (j.inStop.get(e.id) || {}).entry || (e.type === 'start' ? e : {}), c = e.cond || {}, d = local(e.t).split('T'); return [tname(t), d[0], d[1], L.TYPES[e.type], L.MODES[s.mode], s.spot, e.lat, e.lon, e.species, e.count, e.kept, e.lost, e.sizeMin, e.sizeMax, e.weight, e.bait, e.position, e.gear, e.depthCaught, e.waterDepth ?? s.waterDepth, e.waterTemp, c.sat, c.sst, e.clarity, e.structure, c.air, c.wind, c.windDir != null ? L.compass(c.windDir) : '', c.wave, c.period, c.press, c.cur, c.tide ? c.tide.k : '', c.tide ? c.tide.h : '', L.moon(e.t), e.text, e.notes, e.status === 'approved' ? 'yes' : 'no']; })]);
}
/* Settings is a short list of parts. Each row opens its own screen (#more/<part>) and says its state in a few words. A wide window worked with a mouse shows the list and the open part side by side.
   Words are kept to labels: a control whose label says what it does has no description, and where one is needed it is one line of small print (.fine). */
const CHEV = '<svg class="ic chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>', BACKB = '<div class="subbar"><button type="button" data-a="back"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Back</button></div>';
const MSEC = {reg: 'Regions and offline maps', acct: 'Account', priv: 'Privacy', backup: 'Backup', speech: 'Speech', perms: 'Permissions', inst: 'Home screen', about: 'About'}, isDesk = () => document.documentElement.classList.contains('desk');
/* Who sees the log (offshore-32): one wording, shown in the tour and in Settings. Each line says only what the app does: the account copies trips, entries and spots (SYNCK) to the signed-in person's own rows, which the account's row rules let no other account read; photos and recordings are never sent anywhere; a backup is a file the person makes and keeps. Nothing here speaks for weather and map requests, which carry the position of the water being looked at. */
const PRIV = {h: 'Your spots stay yours.', l: ['No other angler sees your spots, trips or catches. We don\u2019t share them or publish them.', 'Signed in, they\u2019re copied to your account so your other devices have them. No other account can read them.', 'Photos and recordings stay on this device, unless you make a backup file yourself.']},
  privHtml = id => `<div class="priv"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.5v2.5"/></svg><h3${id ? ` id="${id}"` : ''}>${esc(PRIV.h)}</h3><ul>${PRIV.l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
const swRow = (id, on, label, fine, a) => `<label class="sw"><span>${label}${fine ? `<small>${fine}</small>` : ''}</span><input type="checkbox" role="switch"${id ? ` id="${id}"` : ''}${a ? ` data-a="${a}"` : ''}${on ? ' checked' : ''}></label>`;
const WXABOUT = `<p>Air, wind, waves, current, water temp and tide from Open-Meteo, matched to each entry's hour and place. Tide is the hours before or after the nearest high or low water at that position. These are model estimates for an area. Water temp also comes from NOAA satellite pictures, which are used ahead of the model. What you say about the water always wins.</p><p>On the Map, pick Water temp, Current, Wind or Waves to see now and the next 7 days, then slide through time. To see the day of a past trip instead, open it in Trips and press Show on map. Layers need service. Forecasts come from weather and ocean models and show conditions, not where fish will bite.</p><p>Past entries get satellite water temp by themselves when you have service, as long as they have a position. If you never said a water temp, this is the one used. All of this is added to your entries by itself whenever there is service.</p>`;
function moreList(c, sec) {
  const real = entries().filter(e => !e.sample).length, rs = regs().map(regById).filter(Boolean), row = (k, v) => `<a class="srow" href="#more/${k}"${sec === k ? ' aria-current="page"' : ''}><span>${MSEC[k]}</span>${v ? `<small>${v}</small>` : ''}${CHEV}</a>`;
  return `<div class="setl" role="navigation" aria-label="Settings">${row('reg', rs.length ? plural(rs.length, 'region') : 'None yet')}${row('acct', signed() ? esc(acct.name || acct.email) : 'Not signed in')}${row('priv', '')}${row('backup', c.backed ? esc(day(c.backed)) : real ? 'Never' : '')}${row('speech', c.asr ? 'Ready' : 'Not downloaded')}${PREVIEW ? '' : row('perms', gpsErr === 'blocked' ? 'Location blocked' : [c.loc && 'Location', c.mic && 'Microphone'].filter(Boolean).join(', ') || 'Not allowed yet')}${instHtml() ? row('inst', '') : ''}${PREVIEW ? '' : '<button type="button" class="srow" data-a="tour"><span>Take the tour</span></button>'}${all('trip').some(t => t.sample) ? '' : '<button type="button" class="srow" data-a="sample"><span>See a New Jersey example</span></button>'}${row('about', '')}</div>`;
}
function moreBody(k, c) {
  if (k === 'reg') { const fk = REGIONS.filter(r => hasReg(r.id) && REG.has(r.id) && r.fkb), need = fk.filter(r => !wantFull(r.id));
    return `<h3>Regions</h3><div data-g="reg">${gridHtml.reg()}</div><h3>Depths with no service</h3><div data-g="off">${gridHtml.off()}</div><p id="offP" class="fine" role="status"></p><div class="setl"><button type="button" class="srow" data-a="offmaps"><span>Save the area on screen</span>${CHEV}</button></div>${fk.length ? swRow('', !need.length, 'Keep all detailed shoreline', fineBusy ? 'Getting it now.' : mb((need.length ? need : fk).reduce((a, r) => a + r.fkb, 0)) + '. Sharp close-up coast with no service.', 'finesw') : ''}`; }
  if (k === 'acct') return `${privHtml()}<div id="acctBox">${acctHtml()}</div>`; if (k === 'priv') return privHtml();
  if (k === 'backup') { const real = entries().filter(e => !e.sample).length; return `<p class="st">${c.backed ? 'Last backup: ' + day(c.backed) : real ? 'Never backed up' : 'Nothing to back up yet'}</p><button type="button" class="go wide" data-a="backup">${ready ? 'Save backup file' : 'Make a backup'}</button><p class="fine">Your whole log with its photos and recordings, in one file. Keep it private.</p><div class="setl"><button type="button" class="srow" data-a="restore"><span>Load a backup</span></button><button type="button" class="srow" data-a="csv"><span>Export spreadsheet</span></button><button type="button" class="srow" data-a="gpxs"><span>Import waypoints</span><small>${plural(spots().length, 'spot')} so far</small></button></div>`; }
  if (k === 'speech') return `${c.asr ? '<p class="st">The speech model is on this device.</p>' : '<button type="button" class="go wide" data-a="getasr">Get the speech model</button><p class="fine">About 100 MB, once. Wifi is best.</p>'}${swRow('c-nosay', !c.nosay, 'Show what to say while recording')}${swRow('c-later', !c.later, 'Turn recordings into words right away', 'Off: they wait for Process in Review.')}`;
  if (k === 'perms') return `<div id="perms"></div>${swRow('c-dim', !c.dim, 'Keep the screen on during a trip')}<p id="keepNote" class="fine"></p>`;
  if (k === 'inst') return instHtml();
  return `<h2>Greenhorn Angler</h2><p>For looking back at trips only, never for navigation.</p><p class="fine" id="verLine"></p>${wxNote() ? `<p class="st">${wxNote()}</p>` : ''}<details class="mo"><summary>Data and sources</summary><p>Weather, waves and tide are added to entries by themselves.</p>${WXABOUT}<p>Zoomed in and with service, the Map shows depth contours drawn from NOAA depth surveys. The Layers button on the Map chooses the base map, and what is drawn on top: wrecks, reefs, shipping lanes and work areas, all from NOAA charts and state records. Offline maps, in the same menu, keeps the depths and contours for the water on screen on this device, so they show with no service.</p><p>Otherwise it shows a built-in outline. From Delaware to Maine and along Florida's Gulf coast its shoreline, with inlets, passes, bays, rivers and harbors, is from US Census Bureau TIGER/Line files. Elsewhere, and zoomed far out, the coastline is from Natural Earth, as are the depth lines (200 and 1,000 meters). For looking back at trips only, never for navigation.</p><p>Artificial reef sites and deployments, and New Jersey's named fishing grounds (Ocean Prime Fishing Areas), are from New Jersey Department of Environmental Protection GIS data. This app was developed using that data, but it has not been verified by NJDEP and is not state-authorized or endorsed. Florida's artificial reefs are from the Florida Fish and Wildlife Conservation Commission's list of reef deployments (FWC Division of Marine Fisheries Management, FWC-FWRI). FWC is the source of that data but has not reviewed or endorsed this app; it is not a survey and not for navigation. Chlorophyll and water temp are NOAA satellite data.</p><p>The fish pictures are public-domain engravings, most from US Fish Commission reports of the 1880s and 1890s, scanned by the Freshwater and Marine Image Bank at the University of Washington Libraries. They are a guide to what a species looks like, not a way to tell close relatives apart. A plain outline means there is no picture for that species yet.</p></details>`;
}
let moreWas = null, preWas = '';
function drawMore() {
  const c = cfg(), desk = isDesk(), sec = MSEC[msec] && (msec !== 'inst' || instHtml()) && (msec !== 'perms' || !PREVIEW) ? msec : desk ? 'reg' : '';
  if (sec !== 'reg') { regSel.clear(); secSel.clear(); } else if (preWas !== 'reg') { regPre(); offPre(); } preWas = sec;
  $('v-more').innerHTML = `<div class="set${sec ? ' open' : ''}"><div class="setm">${BACKB}<h1>Settings</h1>${finHtml()}${moreList(c, sec)}</div>${sec ? `<div class="setb" role="region" aria-labelledby="setT">${BACKB}<h2 id="setT" class="sett" tabindex="-1">${MSEC[sec]}</h2>${moreBody(sec, c)}</div>` : ''}</div>`;
  if (sec === 'about' && window.caches) caches.keys().then(k => { const n = k.map(x => /^offshore-(\d+)$/.exec(x)).filter(Boolean).map(m => +m[1]).sort((a, b) => b - a)[0], p = $('verLine'); if (p && n) p.textContent = 'Version ' + n; }).catch(() => {}); /* the version is the name of the app's own store on this device, so it is the one actually running and shows with no service */
  if (sec === 'perms') { permUi(); if (navigator.storage && navigator.storage.persisted && !PREVIEW) navigator.storage.persisted().then(ok => { const p = $('keepNote'); if (p) p.textContent = ok ? 'This device has agreed to keep the log.' : 'This device may clear the log if it runs short of space. A backup file is the sure way.'; }).catch(() => {}); }
  if (moreWas !== null && moreWas !== sec && !desk) { const t = $('setT') || $('v-more').querySelector('h1'); if (t) { t.tabIndex = -1; t.focus({preventScroll: true}); } } moreWas = sec; /* a new screen: a screen reader starts at its title */
}
/* a wide window keeps one entry in the history for Settings, however many parts are looked at; Escape steps back out */
$('v-more').addEventListener('click', e => { const a = e.target.closest('a.srow'); if (a && isDesk() && view === 'more') { e.preventDefault(); if (location.hash !== a.getAttribute('href')) location.replace(a.getAttribute('href')); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && view === 'more' && !$('dlg').open && !ob && !e.defaultPrevented) act.back(); });
/* Enter in a box of the account form presses its button */
for (const id of ['v-more', 'onb']) $(id).addEventListener('keydown', e => { if (e.key !== 'Enter' || !e.target.id || !e.target.id.startsWith('ac-')) return; e.preventDefault(); const k = {'ac-email': 'acctsend', 'ac-code': 'acctcode', 'ac-name': 'acctname'}[e.target.id]; if (k === 'acctsend' && acctStep != null) return act.acctcode(); if (k) act[k](); });
$('v-more').addEventListener('change', e => { const k = e.target.id.slice(2); if (!e.target.id.startsWith('c-')) return; const c = cfg(); c[k] = e.target.type === 'checkbox' ? !e.target.checked : e.target.value.trim(); if (k === 'author') author = c.author; put(c); wake(); if (k === 'later') autoWords(); });
function dropSample(quiet) { if (tour) return; const ids = [...items.values()].filter(o => o.sample).map(o => o.id); ids.forEach(i => items.delete(i)); store('items', s => ids.forEach(i => s.delete(i))).catch(failed); const c = cfg(); c.noSample = 1; put(c); joined = null; clearF(); cam = null; W = 0; if (!quiet) { location.hash = 'log'; changed(); } }
function tripDlg(t, fresh) {
  show(`<h2 id="dlgT">${fresh ? 'Add a past trip' : 'Edit trip'}</h2><div class="fields"><label class="full">Name<input id="t-name" value="${esc(t.name)}"></label><label>Started<input id="t-start" type="datetime-local" value="${local(t.start)}"></label><label>Ended<input id="t-end" type="datetime-local" value="${t.end ? local(t.end) : ''}"></label><label>Boat<input id="t-boat" value="${esc(t.boat)}"></label><label>Crew<input id="t-crew" value="${esc(t.crew)}"></label><label class="full">Notes<textarea id="t-notes" rows="3">${esc(t.notes)}</textarea></label></div><div class="acts"><button type="button" class="go" data-a="tsave" data-t="${esc(t.id)}">Save</button><button type="button" class="quiet" data-a="close">Close</button>${fresh ? '' : `<button type="button" class="wipe" data-a="tdel" data-t="${esc(t.id)}">Delete trip</button>`}</div>`);
}
let draftTrip = null;

/* ---------- one place for every button ---------- */
const act = {
  start() { if (!PREVIEW && all('trip').some(t => t.sample)) dropSample(true); newTrip(); changed(); },
  end() { const t = active(); if (!t) return; if (Date.now() - endArm > 4000) { endArm = Date.now(); drawLog(); setTimeout(() => { if (view === 'log' && active()) drawLog(); }, 4100); return; } endArm = 0; if (rec) stopTalk(); t.end = Date.now(); put(t); wake(); fillFromTrack(); changed(); toast('Trip ended. Review it on land, then make a backup.', null, () => { delete t.end; put(t); gps(); wake(); changed(); }); syncWeather(); },
  bkgo() { location.hash = 'more/backup'; }, async bklater() { await put(Object.assign(cfg(), {bkask: Date.now()})); drawLog(); },
  compon() { compStart(true); $('dlg').close(); },
  locon() { gpsErr = ''; gps(true); drawLog(); }, gpsinfo() { const [c, m] = gpsState(); if (PREVIEW) return toast('Location works in the installed app, not in this preview'); show(`<h2 id="dlgT">${m}</h2>` + (gpsErr === 'blocked' ? blockedHtml() : `<p style="margin-top:10px">${fix ? L.ddm(fix.lat, 1) + ', ' + L.ddm(fix.lon, 0) + '<br>Updated ' + clock(fix.t) + '<br>' + esc(waySay()) : 'No position yet. Indoors it can take a minute, so try near a window or outside.'}</p>${fix ? '<p>On the Map your position is a boat pointing along your course while you move. Stopped or drifting, a course cannot be told from GPS, so it shows a dot' + (window.DeviceOrientationEvent ? (compOn ? ', or the device\'s compass as a dashed line: that is the way the device points, not the boat.' : ', unless you turn on the device\'s compass. That shows the way the device points, not the boat, as a dashed line.') : '.') + '</p>' + (window.DeviceOrientationEvent && !compOn ? '<div class="row wrap"><button type="button" data-a="compon">Use the device\'s compass when stopped</button></div>' : '') : ''}${window.isSecureContext ? '' : '<p>This address is not https, so the browser will not share location.</p>'}`) + '<div class="acts"><button type="button" class="go" data-a="locon">Check again</button><button type="button" data-a="close">Close</button></div>'); },
  here() { const e = ed; if (!fix || Date.now() - fix.t > 6e4) { gps(true); return toast('Still finding your position. Try again in a moment.'); } Object.assign(e, {lat: fix.lat, lon: fix.lon, acc: fix.acc}); delete e.late; delete e.cond; pending.delete(e.id); put(e); changed(); edit(e); },
  pick() { placing = ed; $('dlg').close(); clearF(); if (view === 'map') drawMap(); else location.hash = 'map'; }, place1() { placing = nowhere()[0]; drawMap(); scrollTo(0, 0); }, unplace() { placing = null; drawMap(); }, toreview() { location.hash = 'review'; },
  async ok1(b) { const e = items.get(b.dataset.id); await approve(e); changed(); toast(e.type === 'fish' && e.lat == null ? 'Approved, but it needs a location to show on the map' : 'Approved', null, () => { e.status = 'draft'; put(e); changed(); }); syncWeather(); },
  async transcribe() { await transcribe(true); syncWeather(); }, /* Process: words first, then weather and tide for those entries */ getasr() { transcribe(true); }, async clear() { const w = waiting().filter(e => !L.flags(e, ctx(e)).length && !ctx(e).late); for (const e of w) await approve(e); changed(); toast(plural(w.length, 'entry', 'entries') + ' approved', null, () => { w.forEach(e => { e.status = 'draft'; put(e); }); changed(); }); },
  reread() { ed.text = $('e-text').value.trim(); readWords(ed); delete ed.touched; put(ed); changed(); edit(ed); },
  usespot(b) { ed.spot = b.dataset.n; ed.touched = 1; put(ed); changed(); edit(ed); },
  async save() { const e = ed, was = e.status; if (document.activeElement) document.activeElement.blur(); await approve(e); joined = null; const nx = was !== 'approved' && view === 'review' && waiting().find(x => x.t > e.t && L.flags(x, ctx(x)).length); if (nx) { if (nx.status === 'raw' && nx.text) readWords(nx); draw(); edit(nx); } else $('dlg').close(); syncWeather(); },
  close() { $('dlg').close(); },
  cmp(b) { const la = +b.dataset.la, lo = +b.dataset.lo, s = spots().slice(0, 40).find(x => x.lat === la && x.lon === lo); if (!s) return; wxSel = 's' + spotKey(s); wxCmpOn(); if (panel !== 'wxP') panelOpen('wxP'); wxOpen(); }, /* My Spots: this spot beside a second place, in Weather */
  wxc2() { wxCmpOn(); wxHold = wxSelT; drawWx(); wxFresh(); if (W) paint(); }, wxc2end() { wxCmpOff(); wxHold = wxSelT; drawWx(); if (W) paint(); },
  spotsave() { if (picked) spotDlg(picked.lat, picked.lon, picked.name); }, ptwx() { if (!picked) return; const q = picked; if (panel !== 'wxP') panelOpen('wxP'); wxSelT = null; wxAt(q); }, /* the forecast for the tapped point itself, kept as a place in the Weather list for this visit */ spotnew() { spotDlg(); }, spotfc() { spotHold = 0; spotFc(true); },
  spotput() { const both = L.pair($('sp-la').value) || L.pair($('sp-lo').value), n = $('sp-n').value.trim(), la = both ? both[0] : L.coord($('sp-la').value, 1), lo = both ? both[1] : L.coord($('sp-lo').value, 0);
    if (!n) return toast('Give the spot a name'); if (la == null || lo == null) return toast((la == null ? 'Latitude' : 'Longitude') + ' could not be read. Try it like ' + (la == null ? "40 06.150 N" : "74 01.860 W"));
    if (spots().some(s => s.name.toLowerCase() === n.toLowerCase())) return toast('You already have a spot with that name');
    put({id: uid(), kind: 'spot', name: n, lat: la, lon: lo}); $('dlg').close(); spotHold = 0; changed(); },
  spotdel(b) { const s = items.get(b.dataset.s); if (!s) return; s.deleted = 1; put(s); changed(); toast('Spot removed', null, () => { delete s.deleted; put(s); changed(); }); },
  spotgo(b) { panelShut(); const la = +b.dataset.la, lo = +b.dataset.lo; cam.x = lo; cam.y = my(la); cam.s = Math.max(cam.s, 1500); picked = {lat: la, lon: lo}; drawHits(); paint(); scrollTo({top: 0}); },
  areas() { areaDlg(); },
  areaput() { areaSave(($('ar-n').value || '').trim().slice(0, 60) || 'Saved area'); },
  areastop() { if (saving) saving.stop = true; },
  regsel(b) { const id = b.dataset.s, r = regById(id); if (!r || regBusy.size) return; if (regSel.has(id)) regSel.delete(id); else { for (const x of [...regSel]) if (hasReg(x) !== hasReg(id)) regSel.delete(x); regSel.add(id); } gridUi(b); },
  async regact() { /* the shared button under the region pictures: add what is chosen, or take it off this device */
    const p = regPick(); regSel.clear(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if (p.add.length) { p.add.forEach(r => regBusy.add(r.id)); gridUi(); for (const r of p.add) { await regPut(r.id, !!ob && r === p.add[0]); regBusy.delete(r.id); gridUi(); } }
    else if (p.del.length) { if (!confirm('Remove ' + p.del.map(r => r.name).join(', ') + ' from this device?')) return gridUi(); for (const r of p.del) await regDel(r.id); gridUi(); } },
  secsel(b) { const id = b.dataset.s, it = offItems(!!ob), o = it.find(x => x.id === id); if (!o || saving) return; if (secSel.has(id)) secSel.delete(id); else { for (const x of [...secSel]) { const y = it.find(z => z.id === x); if (!y || offDone(y) !== offDone(o)) secSel.delete(x); } secSel.add(id); } gridUi(b); },
  async secact(b) { /* the shared button under the offline map pictures */
    const p = offPick(!!ob); if (saving) return;
    if (b.dataset.k === 'del') { const del = p.del.length ? p.del : p.save.every(o => o.a) ? p.save : []; /* a part-saved one can be taken off too */ if (!del.length || !confirm('Remove the saved maps for ' + del.map(o => o.name).join(', ') + '?')) return; del.forEach(o => areaDrop(o.a)); secSel.clear(); if (view === 'map') paint(); return offUi('Removed'); }
    const list = (p.save.length ? p.save : p.sel).filter(o => o.s).map(o => o.s), quiet = !$('dlg').open; if (!list.length) return; if (!navigator.onLine) return toast('Saving a map needs service'); secSel.clear(); secQ = list.map(s => s.id); let m = '';
    for (const s of list) { secQ = secQ.filter(x => x !== s.id); m = await sectorSave(s, quiet) || ''; if (!m.startsWith('Saved:')) break; } secQ = []; if (ob && ob.seq[ob.i] === 'maps') obSt.maps = m; offUi(m.startsWith('Saved:') ? '' : m); },
  offgo(b) { const go = () => act[b.dataset.k](b); if (view === 'map') return go(); location.hash = 'map'; setTimeout(go, 500); }, /* from Settings: to the map first, then to that stretch of coast */
  regadd(b) { regAdd(b.dataset.s, b.dataset.go); },
  async regfine(b) { /* keep every close shoreline block of a region, so all of it is sharp with no service */
    const id = b.dataset.s, e = COASTS.find(x => x.id === id); if (!e || fineBusy) return; if (!navigator.onLine) return toast('Keeping the detailed shoreline needs service'); fineBusy = id; if (view === 'more') drawMore(); let bad = 1;
    try { if (!e.got) await coastGet(e, 1); if (e.got) bad = await coastBlocks(e.got); } catch (_) {} fineBusy = '';
    if (!bad && hasReg(id)) fullPut([...new Set([...fullIds(), id])]); else if (bad) toast('Could not keep all of the detailed shoreline. Try again with better service.'); if (view === 'more') drawMore(); }, regno(b) { regNo.add(b.dataset.s); regChipUi(); },
  async finesw(b) { /* one switch for every region on this device: keep all of their close shoreline, or stop keeping it */
    const fk = REGIONS.filter(r => hasReg(r.id) && REG.has(r.id) && r.fkb); if (!b.checked) { fullPut(fullIds().filter(id => !fk.some(r => r.id === id))); return drawMore(); }
    if (!navigator.onLine) { b.checked = false; return toast('Keeping the detailed shoreline needs service'); } for (const r of fk) if (!wantFull(r.id)) await act.regfine({dataset: {s: r.id}}); if (view === 'more') drawMore(); },
  reggo(b) { const r = regById(b.dataset.s); if (!r) return; try { localStorage.setItem('mapview', JSON.stringify({x: r.view[1], y: +my(r.view[0]).toFixed(5), s: W ? W / r.view[2] : 80})); } catch (_) {} if (cam && W) { cam = {x: r.view[1], y: my(r.view[0]), s: W / r.view[2]}; defView = false; } location.hash = '#map'; },
  sectorgo(b) { const s = SECTORS.find(x => x.id === b.dataset.s); if (!s) return; let a = 90, c = -90, d = 180, e = -180; for (let i = 0; i < s.p.length; i += 2) { a = Math.min(a, s.p[i]); c = Math.max(c, s.p[i]); d = Math.min(d, s.p[i + 1]); e = Math.max(e, s.p[i + 1]); } $('dlg').close(); cam.x = (d + e) / 2; cam.y = (my(a) + my(c)) / 2; cam.s = Math.max(30, Math.min(W / (e - d), H / (my(c) - my(a))) * .92); paint(); }, /* a way to jump to any stretch of coast, with or without downloading it */
  areago(b) { const a = areas().find(x => x.id === b.dataset.s); if (!a) return; $('dlg').close(); cam.x = (a.box.x0 + a.box.x1) / 2; cam.y = (a.box.y0 + a.box.y1) / 2; cam.s = Math.min(60000, Math.max(30, Math.min(W / (a.box.x1 - a.box.x0), H / (a.box.y1 - a.box.y0)))); paint(); },
  day(b) { const d = new Date(new Date(photoDay + 'T12:00:00Z').getTime() + (+b.dataset.d) * 864e5).toISOString().slice(0, 10); if (d > ymd(Date.now())) return; photoAuto = false; photoDay = d; dayUi(); paint(); },
  clearday() { photoAuto = false; clearDay(true); },
  mapme() { if (PREVIEW) return toast('Location works in the installed app, not in this preview'); if (gpsErr === 'blocked') return toast('Location is blocked. Press the GPS button at the top to see how to fix it'); compStart(); if (fix && Date.now() - fix.t < 6e4) return goMe(); meWait = true; gps(true); $('meBtn').classList.add('wait'); setTimeout(() => $('meBtn').classList.remove('wait'), 20000); }, /* the button itself shows it is looking */
  measure() { measure = measure ? null : []; $('msBtn').setAttribute('aria-pressed', Boolean(measure)); if (measure) { picked = null; drawHits(); toastOff(); } paint(); },
  full() { setFull(!$('chart').classList.contains('full')); },
  layers() { /* what the Map draws: one base, and switches for everything laid over it. Kept in settings. */
    const c = cfg(), b = baseMap(), R = (v, n, hint) => `<label class="row"><input type="radio" name="ml-base" data-ml="base" value="${v}"${b === v ? ' checked' : ''}> <span>${n}<br><small>${hint}</small></span></label>`, C = (k, n) => `<label class="row"><input type="checkbox" data-ml="${k}"${c[k] ? '' : ' checked'}> ${n}</label>`;
    show(`<h2 id="dlgT">Map layers</h2><h3>On top</h3>${C('nonames', 'Spot names')}${C('nowrecks', 'Wrecks charted by NOAA')}${C('norocks', 'Rocks and obstructions charted by NOAA')}${C('noreefs', 'Artificial reefs, from state records')}${C('nogrounds', 'Named fishing grounds')}${C('nolanes', 'Shipping lanes and work areas')}${C('nogrid', 'Latitude and longitude lines')}${C('noshade', 'Color for wind and wave strength')}${C('noarrows', 'Arrows for wind, waves and current')}${layer && lay && lay.g && layKey(1) ? `<h3>About this ${LAYERS[layer].toLowerCase()} picture</h3><p class="fine">${layKey(1)}</p>` : ''}<h3>What the marks mean</h3>${MAPKEY}<p class="fine">Tap a mark for what it is. Most show once you zoom in.</p><details class="mo"><summary>More about this</summary><p>Base maps, chosen in the Layers menu. Plain outline: built in, works with no service. Depth contours: depth lines with a few numbers in feet, drawn from NOAA depth surveys. The lightest and quickest to load. Tap or point anywhere for the depth there. Satellite photo: a real photo from space for the day you pick, to judge water color. Sharp to about 100 ft on days a satellite passed. Black is no pass, white is cloud. Everything but the plain outline needs service and appears once you zoom in.</p><p>Rocks, obstructions and foul ground are from NOAA charts, Cape May to Maine and Florida's Gulf coast, and show once you zoom well in. Only those NOAA found by a survey, has a measured depth for, or charts as showing above water are listed, the same rule as for wrecks. Tap one for what it is and its depth.</p><p>Fish, water temp, current, wind and waves are in the Layers menu on the map. Wrecks show once you zoom in. They come from NOAA charts, Cape May to Maine and Florida's Gulf coast, and most have no name. Only wrecks NOAA found by a survey, has a measured depth for, or charts as showing above water are listed; ones that were only reported are left off. Artificial reefs are New Jersey's reef sites and Florida's Gulf coast reefs, with every rock pile, ship, subway car and other piece each state has recorded. Zoom in on a reef to see each piece, and tap one for what it is. Shipping lanes are blue dashes: traffic lanes, the zones between them, fairways and anchorages. Work areas are brown dots: dumping grounds, military firing areas and cable areas. Both are from NOAA charts, Cape May to Maine. Tap inside one for what it is. Named fishing grounds are small dots with a name: New Jersey's lumps, ridges, holes and canyons from the state's survey of ocean fishing grounds, the banks, ledges and canyons NOAA charts name up to Maine, and the passes, banks and bays they name on Florida's Gulf coast.</p></details><div class="acts"><button type="button" class="go" data-a="close">Done</button></div>`);
  },
  del() { const e = ed; e.deleted = 1; put(e); $('dlg').close(); changed(); toast('Entry deleted', null, () => { delete e.deleted; put(e); changed(); }); },
  undo() { const u = undo; toastOff(); if (u) u(); },
  keyt() { if (sheetUp()) keyPk = !keyPk; else keyOpen = !keyOpen; keySync(); },
  sheet(b) { hitsAt = performance.now(); sheetShow(b.dataset.s, hs > 1 ? 1 : 2); }, /* hitsAt: the sheet moves under the finger, so the second half of a double press must not land on a button in it */
  backup, restore, csv() { give('greenhorn-log-' + today() + '.csv', new Blob(['\ufeff' + csv()], {type: 'text/csv'})); }, weather() { syncWeather(true); }, sat() { syncSat(true).then(r => { if (r === null) toast(navigator.onLine ? 'Already working on it' : 'You are offline'); }); }, gpxs() { importGpx(); },
  photos(b) { addPhotos(b.dataset.t); }, gpx(b) { importGpx(b.dataset.t); },
  onmap(b) { clearF(); onlyTrip = b.dataset.t; cam = null; W = 0; location.hash = 'map'; },
  addto(b) { const t = items.get(b.dataset.t), e = {id: uid(), kind: 'entry', tripId: t.id, t: t.start + 36e5, type: 'fish', status: 'draft', touched: 1}; put(e); changed(); edit(e); },
  tripedit(b) { tripDlg(items.get(b.dataset.t)); }, moretrips() { const y = window.scrollY; tripsN += 30; drawTrips(); window.scrollTo(0, y); }, past() { const d = new Date(); d.setDate(d.getDate() - 1); d.setHours(6, 0, 0, 0); draftTrip = {id: uid(), kind: 'trip', start: d.getTime(), end: d.getTime() + 288e5, track: [], boat: cfg().boat}; tripDlg(draftTrip, true); },
  tsave(b) { const t = items.get(b.dataset.t) || draftTrip, s = new Date($('t-start').value).getTime(), e = new Date($('t-end').value).getTime(); if (!s || (e && e < s)) return toast('Check the start and end times'); if (!PREVIEW && !t.sample) { if (all('trip').some(x => x.sample)) dropSample(true); } Object.assign(t, {name: $('t-name').value.trim(), start: s, boat: $('t-boat').value.trim(), crew: $('t-crew').value.trim(), notes: $('t-notes').value.trim()}); if (e) t.end = e; put(t); $('dlg').close(); changed(); },
  tdel(b) { const t = items.get(b.dataset.t), es = entries().filter(e => e.tripId === t.id); [t, ...es].forEach(o => { o.deleted = 1; put(o); }); $('dlg').close(); changed(); toast('Trip deleted', null, () => { [t, ...es].forEach(o => { delete o.deleted; put(o); }); changed(); }); },
  phsave(b) { const p = items.get(b.dataset.p); p.entryId = $('phE').value || undefined; delete p.guess; put(p); $('dlg').close(); }, phdel(b) { const p = items.get(b.dataset.p); p.deleted = 1; put(p); $('dlg').close(); changed(); toast('Photo deleted', null, () => { delete p.deleted; put(p); changed(); }); }
};
document.addEventListener('click', v => {
  const b = v.target.closest('[data-a],[data-e],[data-p],[data-q]'); if (!b) return;
  if (performance.now() - hitsAt < 350 && b.closest('.bs')) return;
  if (b.dataset.q) { const e = items.get(b.dataset.q), k = b.dataset.k, x = b.dataset.v; if (k === 'edit') return edit(e); if (k === 'place') { ed = e; return act.pick(); } if (k === 'res') { if (x === 'lost') { e.lost = 1; e.count = 0; delete e.kept; } else { e.count = 1; e.kept = x === 'kept' ? 1 : 0; } delete e.open; } else e[k] = k === 'kept' ? +x : x; put(e); return changed(); }
  if (b.dataset.a) act[b.dataset.a](b); else if (b.dataset.e) { const e = items.get(b.dataset.e); if (e) edit(e); } else photoDlg(b.dataset.p);
});
$('talk').addEventListener('click', talk);
$('typeForm').addEventListener('submit', v => { v.preventDefault(); const x = $('typed').value.trim(); if (!x) return; const e = stamp({text: x}); $('typed').value = ''; });
$('clearSample').addEventListener('click', () => dropSample());
window.addEventListener('hashchange', route);

/* ---------- layout: the map is home, and everything else on it is a panel ----------
   Filters, Stats and My Spots share one kind of panel: a fixed box slid in with a transform, so opening one does not redraw the chart.
   Back on Android: opening a panel, a dialog or the Layers menu leaves one marker in the history. Going back past it closes whatever is on top instead of leaving the page. */
let panel = '', panelFrom = null, panelT = 0, tidyT = 0, going = false, firstOff = false, trav = false, canBack = false;
const PANELS = ['side', 'statP', 'spotP', 'wxP'], deskQ = matchMedia('(min-width:1000px) and (hover:hover) and (pointer:fine)'), sideMode = () => deskQ.matches, noBack = sideMode, /* the web view (html.desk in app.css) is for a wide window worked with a mouse: there every panel opens beside the map and Back leaves it alone. A touch screen of any size gets the bottom sheet. */ armed = () => !!(history.state && history.state.ov), backArm = () => { if (!armed()) history.pushState({ov: 1}, ''); };
const ovAny = () => $('dlg').open || !$('layMenu').hidden || !!(panel && !noBack(panel)) || !!(ob && !ob.full) || $('chart').classList.contains('full') || sheetOn(), ovTidy = () => { clearTimeout(tidyT); tidyT = setTimeout(() => { if (armed() && !ovAny() && !going) { going = true; history.back(); } }, 300); }; /* one timer and one step back at a time: two would leave the app */ /* closed some other way than Back: take the marker out again, so the next Back is not a dead press */
{ const deskSet = () => { const d = deskQ.matches; document.documentElement.classList.toggle('desk', d); for (const k of PANELS) d ? $('v-map').append($(k)) : $('low').insertBefore($(k), $('dock')); sheetHide(); }; for (const k of PANELS) sheetMake(k, {max: 3, shut: () => panelShut()}); sheetMake('hitsBox', {max: 2, shut: () => act.unpick()}); /* on a touch screen the panels are sheets in the column along the bottom of the map; in the web view they stand beside it */
  deskSet(); deskQ.addEventListener('change', () => { if (panelShut.end) panelShut.end(); if (panel) panelShut(1); deskSet(); if (view === 'map') drawHits(); window.dispatchEvent(new Event('resize')); }); }
function dockUi() { document.querySelectorAll('#dock [data-p]').forEach(b => b.setAttribute('aria-expanded', b.dataset.p === panel)); }
function panelOpen(id) {
  if (panel === id) return; { const E = panelShut.end; if (E && E.id !== id) E(); else if (E) { clearTimeout(panelT); panelShut.end = null; $(id).classList.remove('bye'); document.documentElement.classList.remove('pbye'); } } /* a close still under way: another panel ends it at once; the same panel, pressed again, comes straight back from where it had got to */ const swap = !!panel; if (panel) { $(panel).classList.remove('in'); $(panel).hidden = true; if (panel === 'wxP') wxCmpOff(); } const side = sideMode(), R = document.documentElement; if (!side && picked) { picked = null; drawHits(); paint(); } /* one sheet at a time */
  const p = $(id), from = panel ? panelFrom : document.activeElement; panel = id; panelFrom = from; clearTimeout(panelT); menu(false); p.hidden = false;
  R.classList.toggle('statside', side); void p.offsetWidth; if (swap && side) p.style.transition = 'none'; p.classList.add('in'); R.classList.toggle('fside', side && id === 'side'); if (swap && side) { void p.offsetWidth; p.style.transition = ''; } /* beside the map, one panel takes the place of another where it stands, with no slide */
  dockUi(); if (id === 'statP') drawCond(); /* the typical-conditions records are fetched when Stats is opened, not before */ p.querySelector('.shb').scrollTop = 0; if (!side) sheetShow(id, 2); p.querySelector(side ? '.shx' : '.grab').focus({preventScroll: true});
}
/* Closing is one motion (offshore-32). Beside the map the panel slides out to the right exactly as it stands, while the map takes the room at once (html.pbye); on a touch screen the sheet sinks to its handle and fades. Nothing about the panel changes while it goes: its place, its size, what it holds and the classes that lay it out all stay until it is hidden. Before this the classes went first and the panel stood, for a fifth of a second, wherever the page put it without them. now: hide at once (a change of layout, another screen). panelShut.end is the rest of a close still under way. */
function panelShut(now) {
  if (!panel) return; const p = $(panel), id = p.id, from = panelFrom, side = isDesk(), R = document.documentElement; panel = ''; panelFrom = null; clearTimeout(panelT);
  const end = () => { clearTimeout(panelT); panelShut.end = null; p.classList.remove('in', 'bye'); R.classList.remove('statside', 'fside', 'pbye'); PANELS.forEach(k => { if (k !== panel) $(k).hidden = true; }); sheetHide(id); if (id === 'wxP') { wxCmpOff(); if (W && view === 'map') paint(); } }; end.id = id; /* a comparison goes once the panel is out of sight */
  dockUi(); ovTidy(); if (from && from.isConnected && from.focus) from.focus({preventScroll: true}); if (id === 'wxP' && W && view === 'map') paint(); /* the forecast point's ring goes with the press */
  if (now || view !== 'map' || p.hidden || document.hidden || R.classList.contains('mapclear') && !side || matchMedia('(prefers-reduced-motion:reduce)').matches) return end();
  panelShut.end = end; if (side) { R.classList.add('pbye'); p.classList.remove('in'); } else { const s = SHEETS[id]; p.classList.add('bye'); s.body.inert = true; s.body.style.height = '0px'; }
  panelT = setTimeout(end, side ? 210 : 190);
}
window.addEventListener('popstate', () => {
  const own = going; going = false; trav = true; setTimeout(() => { trav = false; }, 50); if (armed()) return; if (own) { if (ovAny()) backArm(); return; } /* own: the app's own step back after something was closed. It closes nothing more, even when a new sheet opened in the same moment */
  if ($('dlg').open) { if (ed || !dlgDirty) { $('dlg').close(); if (panel && !noBack(panel)) backArm(); } else { backArm(); toast('Not saved yet. Press Save, or Close to leave it.'); } }
  else if (!$('layMenu').hidden) menu(false); else if (panel && !noBack(panel)) panelShut(); else if (sheetOn() && location.hash === fullHash) act.unpick(); /* a press on a tab also comes through here, with a new address: that is not a Back, and the point is kept for the return */
  if (sheetOn() && location.hash === fullHash) backArm(); /* something over the sheet was closed: Back closes the sheet next */
});
window.addEventListener('hashchange', () => { canBack = !trav; }); /* Back inside Review and Settings returns to wherever you came from, when you got there by a press and not by the browser's own arrows */
$('dlg').addEventListener('close', ovTidy);
$('layBtn').addEventListener('click', () => { if (!$('layMenu').hidden) backArm(); });
new MutationObserver(() => { if ($('layMenu').hidden) ovTidy(); }).observe($('layMenu'), {attributes: true, attributeFilter: ['hidden']});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('dlg').open && panel) panelShut(); });
/* what the map shows over the chart besides its own controls: the first-run card, the trip chip and the chip for filters that are on */
function askHtml() { const c = cfg(), a = !c.loc && !active(), b = !c.mic; return a || b ? `<p class="hint">${a && b ? 'Your device will ask to use your location and, the first time you press Talk, the microphone. Say Allow to both.' : a ? 'Your device will ask to use your location. Say Allow, so every entry lands on the map.' : 'The first time you press Talk, your device asks to use the microphone. Say Allow.'}</p>` : ''; }
function mapUi() {
  const t = active(), one = onlyTrip && items.get(onlyTrip), k = ['mode', 'year', 'dir', 'tide', 'q', 't0', 't1', 'd0', 'd1', 'wave', 'wind'].filter(x => f[x] !== '' && f[x] != null).length;
  const bits = [one ? tname(one) : '', spSay(), f.months.slice().sort((a, b) => a - b).map(i => MON[i]).join(', '), f.result, k ? plural(k, 'more filter') : ''].filter(Boolean);
  { const n = (one ? 1 : 0) + (f.spp.length ? 1 : 0) + (f.months.length ? 1 : 0) + (f.result ? 1 : 0) + k, b = $('fN').parentNode; $('fN').hidden = !n; $('fN').textContent = n; n ? b.setAttribute('aria-label', 'Filters, ' + n + ' on: ' + bits.join(', ')) : b.removeAttribute('aria-label'); } /* the Filters button itself says how many are on; they are named, changed and cleared in its panel */
  $('tripChip').hidden = !t; if (t) $('tripChip').innerHTML = `<i class="dot ${gpsState()[0]}"></i>Tracking ${outFor(t)}`;
  $('statT').textContent = $('mapTitle').textContent; { const ns = spots().length; sheetSay('side', 'Filters', $('mapTitle').textContent); sheetSay('statP', 'Stats', $('mapTitle').textContent); sheetSay('spotP', 'My Spots', ns ? plural(ns, 'spot') : 'No spots yet'); }
  $('first').innerHTML = all('trip').length || placing || firstOff || ob ? '' : `<div class="card"><button type="button" class="shx" data-a="firstx" aria-label="Close"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>${regs().length ? `<h2>Welcome to Greenhorn Angler</h2>${tourNeed() ? '<p>One minute round the map, with a few example catches.</p><button type="button" class="go big" data-a="tour">Take the tour</button>' : '<p>Press Start when you leave the dock. Then open Log and press Talk when something happens, and say it out loud.</p><button type="button" class="go big" data-a="start">Start a trip</button>'}` :`<h2>Where do you fish?</h2><p class="hint">Pick a stretch of coast to get its wrecks, reefs and shoreline. You can add more in Settings.</p><div class="regs">${REGIONS.map(r => `<button type="button" data-a="regadd" data-s="${r.id}" data-go="1">${rpic(r.id)}<span>${esc(r.name)}</span></button>`).join('')}</div>`}</div>`;
  regChipUi();
}
setInterval(() => { if (view === 'map' && active()) mapUi(); }, 30000);
/* There is no Talk button on the map: talking is on the Log page. While a recording runs, a chip on the map says so and stops it. It copies the state of the Talk button in Log. */
function recUi() { const on = $('talk').classList.contains('on'), t = ($('talkSub').textContent.match(/\d+:\d\d/) || [''])[0], el = $('recChip'), say = on ? $('talkMain').textContent === 'Listening' ? 'Recording ' + t + ' · Stop' : 'Recording · Stop' : ''; el.hidden = !on; if (el.textContent !== say) el.textContent = say; }
new MutationObserver(recUi).observe($('talk'), {attributes: true, attributeFilter: ['class'], subtree: true, childList: true, characterData: true});
{ const start0 = act.start; Object.assign(act, {
  start() { start0(); }, recstop() { if (rec) stopTalk(); },
  panel(b) { panel === b.dataset.p ? panelShut() : panelOpen(b.dataset.p); if (panel === 'wxP') wxOpen(); },
  wxget() { wxGet(wxPlace()); },
  wxcmp() { const p = wxPlace(), box = $('wxCmp'); if (!p || !box) return; const key = wxCmpFor = wxKey(p); if (PREVIEW || !navigator.onLine && !fcIdx.some(x => x[0] === 'cmp|' + p.lat.toFixed(3) + '|' + p.lon.toFixed(3))) { box.innerHTML = '<p>Comparing forecasts needs service, unless you compared this place in the last few days.</p>'; return; } box.innerHTML = '<p role="status">' + tide('', 'm') + 'Getting each forecast. This takes a few seconds.</p>'; cmpHtml(p.lat, p.lon).then(h => { const b = $('wxCmp'); if (b && wxCmpFor === key && panel === 'wxP') b.innerHTML = h; }); }, panelx() { panelShut(); },
  unpick() { picked = null; drawHits(); paint(); }, firstx() { firstOff = true; mapUi(); },
  back() { if (canBack) history.back(); else location.hash = view === 'review' ? 'log' : view === 'more' && msec && !isDesk() ? 'more' : 'map'; },
  async sample() { if (!all('trip').some(t => t.sample)) await putMany(L.sample()); joined = null; cam = null; W = 0; clearF(); location.hash = 'map'; }
}); }

/* ---------- species pictures ----------
   fishpics.webp is one sheet of small engravings, all public domain (credits in About). A species with no engraving gets a plain outline of its body type; a name the app does not know gets nothing. */
const FP = window.FISHPICS || {at: {}, sil: {}, cols: 12}, SIL = {
  R: '<path d="M8 20C16 6 44 4 66 14L84 6 80 20 84 34 66 26C44 36 16 34 8 20Z"/>',
  L: '<path d="M4 20C14 12 44 11 70 16L90 8 86 20 90 32 70 24C44 29 14 28 4 20Z"/>',
  F: '<path d="M6 20C10 2 58 0 70 16L88 9 86 20 88 31 70 24C58 40 10 38 6 20Z"/>',
  M: '<path d="M2 19 26 18C36 11 56 11 72 16L92 6 86 20 92 34 72 24C56 29 36 28 26 22ZM34 13 46 2 66 13Z"/>',
  S: '<path d="M4 21C18 14 34 13 44 13L50 3 58 13C68 14 78 17 84 18L94 8 89 21 92 31 83 23C70 26 52 27 40 27L34 35 30 27C18 26 9 23 4 21Z"/>',
  Y: '<path d="M6 20 34 4 58 20 34 36ZM56 19 94 20.5 56 22Z"/>',
  E: '<path d="M5 22C17 10 29 30 45 20S73 12 92 22" style="fill:none;stroke:var(--soft);stroke-width:6;stroke-linecap:round"/>',
  C: '<ellipse cx="48" cy="23" rx="19" ry="11"/><path d="M30 17 18 10 10 13 18 16 12 20 22 20ZM66 17 78 10 86 13 78 16 84 20 74 20Z"/><path d="M31 27 16 32M35 31 24 38M61 31 72 38M65 27 80 32" style="fill:none;stroke:var(--soft);stroke-width:2.5;stroke-linecap:round"/>',
  B: '<path d="M40 14C52 12 66 14 76 17L90 12 87 20 90 28 76 23C66 26 52 28 40 26 34 25 34 15 40 14Z"/><path d="M38 16 24 8 10 6 6 11 20 14 34 20ZM38 24 24 32 10 34 6 29 20 26 34 20Z"/>',
  Q: '<path d="M92 20 80 10 44 13C40 14 40 26 44 27L80 30Z"/><path d="M42 16 6 12M42 19 4 19M42 22 6 27M42 24 14 33" style="fill:none;stroke:var(--soft);stroke-width:2.5;stroke-linecap:round"/>',
  O: '<path d="M48 4C60 4 66 12 64 20 62 26 34 26 32 20 30 12 36 4 48 4Z"/><path d="M36 22C30 30 22 28 16 34M42 24C40 32 34 32 32 37M48 24V37M54 24C56 32 62 32 64 37M60 22C66 30 74 28 80 34" style="fill:none;stroke:var(--soft);stroke-width:3;stroke-linecap:round"/>',
  H: '<path d="M48 36C30 36 18 26 16 12 26 4 38 2 48 2S70 4 80 12C78 26 66 36 48 36Z"/><path d="M48 36 30 6M48 36 42 3M48 36 54 3M48 36 66 6" style="fill:none;stroke:var(--card);stroke-width:1.5"/>',
  P: '<path d="M14 12C30 6 58 6 72 16 82 24 80 34 70 36L72 30C70 24 62 20 50 20 36 20 24 20 14 12Z"/><path d="M16 12 4 6M16 13 4 14M30 19 26 28M40 20 37 29M50 20 48 29" style="fill:none;stroke:var(--soft);stroke-width:2;stroke-linecap:round"/>'
};
/* The species filter: any number of the fish in the approved entries. f.spp holds the names chosen; f.species stays the one name when exactly one is chosen, as before. The list opens in the Filters panel under its button: a box to check, the fish's picture and its name on each row. */
let spOpen = false;
const spSay = () => f.spp.length > 1 ? f.spp.length + ' species' : f.spp[0] || '';
function spSet(a) { f.spp = a.slice(); f.species = a.length === 1 ? a[0] : ''; }
function spDraw() { const el = $('spList'), b = $('spBtn'); if (!el) return; b.setAttribute('aria-expanded', spOpen); el.hidden = !spOpen; if (!spOpen) { el.innerHTML = ''; return; }
  const key = spNames.map(x => x.join()).join('|') + '#' + f.spp.join('|'); if (el.dataset.k === key && el.firstChild) return; el.dataset.k = key; const at = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.sp : null;
  el.innerHTML = `<button type="button" class="spn" data-a="spnone"${f.spp.length ? '' : ' disabled'}>All species</button>` + spNames.map(([n, c]) => `<label class="spr"><input type="checkbox" data-sp="${esc(n)}"${f.spp.includes(n) ? ' checked' : ''}>${fishPic(n)}<span>${esc(n)}</span><small>${c}</small></label>`).join('');
  if (at != null) { const x = [...el.querySelectorAll('input')].find(i => i.dataset.sp === at); if (x) x.focus({preventScroll: true}); } }
$('spList').addEventListener('change', e => { const n = e.target.dataset.sp; if (n == null) return; spSet(e.target.checked ? [...f.spp.filter(x => x !== n), n] : f.spp.filter(x => x !== n)); drawMap(); });
$('spList').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); spOpen = false; spDraw(); $('spBtn').focus({preventScroll: true}); } });
function fishPic(n, big) {
  const i = FP.at[n], w = big ? 96 : 60, h = big ? 40 : 25;
  if (i != null) return `<i class="fp${big ? ' big' : ''}" style="background-position:-${(i % FP.cols) * w}px -${Math.floor(i / FP.cols) * h}px" aria-hidden="true"></i>`;
  const t = FP.sil[n]; return t && SIL[t] ? `<svg class="fp sil${big ? ' big' : ''}" viewBox="0 0 96 40" aria-hidden="true">${SIL[t]}</svg>` : '';
}
let spNames = [];
Object.assign(act, {
  sppick() { spOpen = !spOpen; spDraw(); if (spOpen) { const c = $('spList').querySelector('input,button'); if (c) c.focus({preventScroll: true}); if (!isDesk() && shOpen === 'side' && hs < 3) sheetShow('side', 3); /* the list wants the room: at half height it showed two rows (offshore-31) */ const sh = $('spBtn').closest('.shb'), up = () => { if (!sh || !spOpen) return; const d = $('spBtn').getBoundingClientRect().top - sh.getBoundingClientRect().top - 8; if (d > 0 && $('spList').getBoundingClientRect().top + 110 > sh.getBoundingClientRect().bottom) sh.scrollTop += d; }; up(); setTimeout(up, 380); /* a short sheet: the list comes up into view under its control */ } },
  spnone() { spSet([]); drawMap(); }
});

/* ---------- account and sync ---------- */
async function sb(path, o = {}) {
  const h = Object.assign({apikey: SBK, 'content-type': 'application/json'}, o.headers); if (o.auth !== false && acct && acct.at) h.authorization = 'Bearer ' + acct.at;
  const r = await fetch(SB + path, {method: o.method || (o.body ? 'POST' : 'GET'), headers: h, body: o.body ? JSON.stringify(o.body) : undefined}), t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (_) {}
  if (!r.ok) { const e = Error((j && (j.msg || j.message || j.error_description)) || 'error ' + r.status); e.status = r.status; e.code = j && (j.code || j.error_code); throw e; }
  return j;
}
const sess = j => { acct = Object.assign(acct || {}, {at: j.access_token, rt: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000}); if (j.user) { acct.uid = j.user.id; acct.email = j.user.email; } delete acct.out; acctSave(); };
async function fresh() { if (acct.exp - Date.now() > 6e4) return; try { sess(await sb('/auth/v1/token?grant_type=refresh_token', {body: {refresh_token: acct.rt}, auth: false})); } catch (e) { if (e.status >= 400 && e.status < 500) { acct.out = 1; acctSave(); } throw e; } }
let acctIn = {email: '', name: '', code: ''}, acctStep = null, acctBusy = false;
/* Android keeps one store for Chrome and the home-screen app, so a sign-in link pressed in the email signs in the browser and this app together. Pick that up here without a reload. (An iPhone keeps them apart, hence the pasted link.) */
window.addEventListener('storage', e => { if (e.key !== 'acct') return; let a = null; try { a = JSON.parse(e.newValue); } catch (_) {} if (a && a.at && (!acct || acct.at !== a.at)) { const first = !acct || acct.out || acct.uid !== a.uid; acct = a; if (first) { for (const o of items.values()) if (synced(o)) dirty.add(o.id); dirtySave(); acctStep = null; toast('Signed in' + (a.name ? ' as ' + a.name : '')); } moreDraw(); sync(); } else if (!a && acct) { acct = null; clearTimeout(syncTim); syncTim = 0; moreDraw(); } });
/* Install: Android and computer Chrome offer the app through an event; an iPhone has no such offer, so it gets written steps. */
let instEv = null; const isApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, ANDROID = /Android/.test(navigator.userAgent);
window.addEventListener('beforeinstallprompt', e => { instEv = e; if (view === 'more') moreDraw(); });
window.addEventListener('appinstalled', () => { instEv = null; toast('Installed. Open it from your home screen from now on.'); if (view === 'more') moreDraw(); });
const instHtml = () => { if (isApp() || PREVIEW) return '';
  return instEv ? '<div id="instBox"><button type="button" class="go wide" data-a="install">Install this app</button><p class="fine">It opens like any other app and works with no service.</p></div>'
    : /iPhone|iPad/.test(navigator.userAgent) ? '<div id="instBox"><ol><li>In Safari, press Share (the square with an arrow).</li><li>Press Add to Home Screen.</li></ol><p class="fine">Open it from there from now on. The home screen app keeps its own log, separate from Safari.</p></div>'
    : ANDROID ? '<div id="instBox"><ol><li>In Chrome, press the three dots at the top right.</li><li>Press Add to Home screen or Install app.</li></ol></div>' : ''; };
const nameOk = n => /^[a-z0-9_]{3,20}$/.test(n);
const moreDraw = () => { obDraw(); if (view === 'more' && !(document.activeElement && document.activeElement.closest && document.activeElement.closest('#acctBox'))) drawMore(); };
async function claim(n) { /* the username is taken the first time an account signs in */
  try { await sb('/rest/v1/profiles', {body: {username: n}, headers: {prefer: 'return=minimal'}}); acct.name = n; acctSave(); try { localStorage.removeItem('acctname'); } catch (_) {} return true; }
  catch (e) { toast(e.code === '23505' ? 'That username is taken. Pick another.' : 'The username could not be saved: ' + e.message); return false; }
}
async function signedIn(j) {
  const was = lsGet('acctwas'), mine = [...items.values()].filter(synced);
  if (was && j.user && was !== j.user.id && mine.length && !confirm('This device holds a log from a different account. Signing in adds that log to this account. Continue?')) return;
  acct = null; sess(j); acct.seq = 0; try { localStorage.setItem('acctwas', acct.uid); } catch (_) {}
  mine.forEach(o => dirty.add(o.id)); dirtySave(); acctStep = null; acctIn.code = '';
  try { const p = await sb('/rest/v1/profiles?select=username'); if (p && p.length) acct.name = p[0].username; else { const n = lsGet('acctname'); if (n && nameOk(n)) await claim(n); } acctSave(); } catch (e) { syncErr = e.message; }
  obDraw(); if (view === 'more') drawMore(); sync(); /* no message: the account box, on screen whenever someone signs in, now reads "Signed in as". Drawn even though the press left the focus inside the box, which moreDraw would take for typing and leave the code boxes up. */
}
async function sync(loud) {
  if (!acct || acct.out || upping || PREVIEW || tour) return; /* the account waits for the tour to end */
  if (!navigator.onLine) { if (loud) toast('No service. Your log will sync when you are back in range.'); return; }
  if (rec || $('dlg').open) return syncSoon(15000); /* never swap a record out from under an open entry */
  upping = true; let got = 0; if (loud) { acct.seq = 0; moreDraw(); }
  try {
    await fresh();
    for (const ids = [...dirty]; ids.length;) {
      const part = ids.splice(0, 100), rows = part.map(id => (tour ? tour.real : items).get(id)).filter(o => o && synced(o)).map(o => ({id: o.id, kind: o.kind, u: o.u || 0, deleted: !!o.deleted, data: o})), us = new Map(rows.map(r => [r.id, r.u]));
      if (rows.length) await sb('/rest/v1/items?on_conflict=user_id,id', {body: rows, headers: {prefer: 'resolution=merge-duplicates,return=minimal'}});
      part.forEach(id => { const o = (tour ? tour.real : items).get(id); if (!o || !us.has(id) || (o.u || 0) === us.get(id)) dirty.delete(id); }); dirtySave(); /* a record changed again while it was going up stays on the list */
    }
    for (;;) {
      const rows = await sb('/rest/v1/items?select=id,u,data,seq&seq=gt.' + (acct.seq || 0) + '&order=seq&limit=500'), take = [];
      for (const r of rows) { const o = r.data, l = (tour ? tour.real : items).get(r.id); if (o && o.id === r.id && synced(o) && (!l || (l.u || 0) < r.u)) take.push(recTidy(o)); else if (l && synced(l) && (l.u || 0) > r.u && !dirty.has(r.id)) { dirty.add(r.id); dirtySave(); } } /* the newest edit wins; a record changed here since is kept and goes up next */
      if (take.length) { if (take.some(o => o.kind === 'trip' && !o.deleted) && all('trip').some(t => t.sample)) dropSample(true); rev++; { const m = tour ? tour.real : items; take.forEach(o => m.set(o.id, o)); } /* the tour: the real log, which stands aside while it runs */ await store('items', s => take.forEach(o => s.put(o))).catch(failed); got += take.length; }
      if (rows.length) { acct.seq = rows[rows.length - 1].seq; acctSave(); }
      if (rows.length < 500) break;
    }
    acct.at2 = Date.now(); acctSave(); syncErr = '';
    if (got) { regLate(); wxSoon(3000); } /* entries from another device get their weather here too */ if (loud && got) toast('Synced. ' + plural(got, 'record') + ' came in from your other devices.'); /* with nothing new, the "Last synced" line in the account box is the sign */
  } catch (e) { syncErr = acct && acct.out ? 'Sign in again to keep syncing.' : e.code === 'PGRST205' ? 'The account service is not set up yet.' : e.status === 401 ? 'Sign-in ran out. It will try again.' : e.message === 'Failed to fetch' || e.name === 'TypeError' ? 'No connection to the account service.' : e.message; if (e.status === 401 && acct) { acct.exp = 0; acctSave(); } if (loud) toast('Sync did not finish: ' + syncErr); }
  upping = false; if (got) { const typing = view === 'more' && document.activeElement && document.activeElement.closest && document.activeElement.closest('#acctBox'); if (typing) { joined = null; $('sampleBar').hidden = !all('trip').some(t => t.sample); const n = waiting().length; $('badge').hidden = !n; $('badge').textContent = n; } else changed(); } else moreDraw(); /* the sample bar and the Review count follow what came in, without wiping a box being typed in */
  if (dirty.size && !syncErr) syncSoon();
}
/* The account box, in Settings and in the setup steps. Signing in is an email address, then the six-digit code from the email. bare: the setup steps, which bring their own buttons in the same place as every other step. */
const acctSay = () => upping ? 'Syncing now' : syncErr ? esc(syncErr) : (acct.at2 ? 'Synced ' + new Date(acct.at2).toLocaleString([], {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'}) : 'Not synced yet') + (dirty.size ? ' · ' + plural(dirty.size, 'change') + ' waiting' : '');
function acctHtml(bare) {
  const a = acct, i = acctIn;
  if (a && !a.out) return `<div class="who"><b>${esc(a.name || a.email)}</b>${a.name ? `<small>${esc(a.email)}</small>` : ''}<small role="status">${upping ? tide('sy') : ''}${acctSay()}</small></div>
    ${a.name ? '' : `<div class="fields"><label class="full">Username<input id="ac-name" autocapitalize="none" autocomplete="username" placeholder="3 to 20 letters, numbers or _" value="${esc(i.name)}"></label></div>`}
    ${bare ? (a.name ? '' : '<div class="row wrap"><button type="button" data-a="acctname">Save username</button></div>') : `<div class="row wrap">${a.name ? '' : '<button type="button" class="go" data-a="acctname">Save username</button>'}<button type="button" data-a="acctsync">Sync now</button><button type="button" data-a="acctout">Sign out</button></div><p class="fine">Trips, entries and spots copy between your devices.</p><div class="danger"><button type="button" class="wipe" data-a="acctdel">Delete account</button></div>`}`;
  if (acctStep != null) return `${acctStep ? `<p class="fine">Code sent to <b>${esc(acctStep)}</b>.</p>` : `<div class="fields"><label class="full">Email<input id="ac-email" type="email" autocapitalize="none" autocomplete="email" value="${esc(i.email)}"></label></div>`}
    <div class="fields"><label class="full">Code from the email<input id="ac-code" inputmode="numeric" autocomplete="one-time-code" autocapitalize="none" value="${esc(i.code)}"></label></div>
    ${bare ? '' : '<div class="row wrap"><button type="button" class="go" data-a="acctcode">Sign in</button><button type="button" class="quiet" data-a="acctback">Use a different email</button></div>'}`;
  return `<div class="fields"><label class="full">Email<input id="ac-email" type="email" autocapitalize="none" autocomplete="email" value="${esc(i.email || (a && a.email) || '')}"></label></div>
    ${bare ? '' : '<div class="row wrap"><button type="button" class="go" data-a="acctsend">Email me a code</button></div>'}<p class="fine">${a ? 'This device was signed out. ' : ''}No password. An account copies your trips, entries and spots between your devices.</p>`;
}
/* after a step of signing in: the box is drawn again wherever it is showing. An iPhone leaves the typing box in charge when a button is pressed, so it is let go first, or the drawing would be skipped to protect it */
function acctUi() { const fa = document.activeElement; if (fa && fa.tagName === 'INPUT' && fa.id.startsWith('ac-')) fa.blur(); if (ob) obDraw(); if (view === 'more') drawMore(); const c = acctStep != null && $('ac-code'); if (c && !c.value) c.focus({preventScroll: true}); }
/* the address sign-in is waiting on is remembered for an hour, so leaving to read the email and coming back to a reloaded app still shows the code box */
const pendPut = e => { try { e ? localStorage.setItem('acctpend', JSON.stringify({e, t: Date.now()})) : localStorage.removeItem('acctpend'); } catch (_) {} }, pendGet = () => { try { const j = JSON.parse(lsGet('acctpend')); return j && Date.now() - j.t < 36e5 ? j.e : ''; } catch (_) { return ''; } };
if (!(acct && !acct.out) && pendGet()) acctStep = pendGet();
/* A code handed in by the address (#code=123456, with &email= when the email knows it): the "Sign in with this code" button in the email. It opens the account box with the code filled in and waits for a press; nothing is signed in by the address alone. */
let codeHold = false;
function acctCode() {
  const h = location.hash.slice(1); if (!/^code=\d/.test(h)) return false; const q = new URLSearchParams(h), code = (q.get('code') || '').replace(/\D/g, ''), em = (q.get('email') || '').trim();
  history.replaceState(null, '', location.pathname + '#more/acct'); if (code.length < 6 || code.length > 10 || (acct && !acct.out)) return true;
  const pe = pendGet(); acctIn.code = code; acctStep = pe || ''; if (!pe && /^\S+@\S+\.\S+$/.test(em) && acct && acct.out && acct.email && acct.email.toLowerCase() === em.toLowerCase()) acctIn.email = acct.email; codeHold = true; return true; /* the email is the one this device asked a code for, never one the link names: a link made by someone else, with their email and their code, would otherwise sign this device in to their account and copy this log up to it. With no request made here the code is filled in and the email is left to be typed */
}
window.addEventListener('hashchange', () => { if (acctCode()) route(); });
$('v-more').addEventListener('input', e => { const k = e.target.id.slice(3); if (e.target.id.startsWith('ac-')) acctIn[k] = e.target.value; });
Object.assign(act, {
  async acctsend(b) {
    const em = acctIn.email.trim() || (acct && acct.email) || '', n = ''; /* the username is asked for after signing in, not before */
    if (!/^\S+@\S+\.\S+$/.test(em)) return toast('Enter your email address'); if (!navigator.onLine) return toast('Signing in needs service'); if (acctBusy) return;
    const wo = waitBtn(b || document.querySelector('[data-a=acctsend]')); acctBusy = true; try { await sb('/auth/v1/otp?redirect_to=' + encodeURIComponent(location.origin + location.pathname), {body: {email: em, create_user: true}, auth: false}); /* the link must come back to the address the app is open at, not only the one set in Supabase */ try { n ? localStorage.setItem('acctname', n) : localStorage.removeItem('acctname'); } catch (_) {} acctStep = em; acctIn.code = ''; pendPut(em); acctUi(); }
    catch (e) { toast(e.status === 429 ? 'Too many sign-in emails just now. Wait a few minutes and try again.' : 'The email could not be sent: ' + e.message); } wo(); acctBusy = false;
  },
  async acctcode(b) {
    /* The email carries a six-digit code. A sign-in link pasted here still works: it signs in with the same one-time token. */
    const raw = acctIn.code.trim(), lk = /[?&]token=([\w-]+)/.exec(raw), ty = (/[?&]type=(\w+)/.exec(raw) || [])[1] || 'magiclink', c = raw.replace(/\D/g, ''), em = acctStep || acctIn.email.trim();
    if (!lk && (/\D/.test(raw.replace(/\s/g, '')) || c.length < 6)) return toast('Enter the code from the email'); if (!lk && !/^\S+@\S+\.\S+$/.test(em)) return toast('Enter your email address'); if (!navigator.onLine) return toast('Signing in needs service'); if (acctBusy) return;
    const wo = waitBtn(b || document.querySelector('[data-a=acctcode]')); acctBusy = true; try { await signedIn(await sb('/auth/v1/verify', {body: lk ? {type: ty, token_hash: lk[1]} : {type: 'email', email: em, token: c}, auth: false})); if (acct && !acct.out) { pendPut(''); codeHold = false; toastOff(); /* a "that code did not work" from an earlier try must not sit under a good sign-in */ } } catch (e) { toast(e.status === 429 ? 'Too many tries. Wait a minute.' : 'That code did not work. It may have run out, so send a new one.'); } wo(); acctBusy = false; acctUi();
  },
  acctback() { acctStep = null; acctIn.code = ''; pendPut(''); acctUi(); },
  async install() { const e = instEv; if (!e) return; try { e.prompt(); await e.userChoice; } catch (_) {} instEv = null; drawMore(); },
  async acctname() { const n = acctIn.name.trim().toLowerCase(); if (!nameOk(n)) return toast('Usernames are 3 to 20 letters, numbers or _'); try { await fresh(); } catch (_) {} if (await claim(n)) drawMore(); /* the account box then shows the name */ },
  acctsync() { sync(true); },
  acctout() { const a = acct; if (!a) return; if (dirty.size && navigator.onLine && !confirm(plural(dirty.size, 'change') + ' on this device have not gone up yet. Sign out anyway? They stay on this device.')) return; if (a.at) sb('/auth/v1/logout', {method: 'POST'}).catch(() => {}); acct = null; acctSave(); dirty.clear(); dirtySave(); clearTimeout(syncTim); syncTim = 0; syncErr = ''; toast('Signed out. Your log is still on this device.'); drawMore(); },
  async acctdel() {
    if (!confirm('Delete your account and the copy of your log kept in it? The log on this device stays. Your other devices keep what they already hold. This cannot be undone.')) return;
    try { await fresh(); await sb('/rest/v1/rpc/delete_account', {body: {}}); acct = null; acctSave(); dirty.clear(); dirtySave(); try { localStorage.removeItem('acctwas'); } catch (_) {} toast('Account deleted. Your log is still on this device.'); drawMore(); } catch (e) { toast('The account could not be deleted: ' + e.message); }
  }
});
/* A sign-in link from the email lands here with the session in the address. */
async function acctLink() {
  acctCode(); /* a code in the address is taken first; it and a session never come together */
  const all = location.hash.slice(1) + '&' + location.search.slice(1), at0 = all.search(/(^|[#&])(access_token|error_description|error_code)=/); if (at0 < 0) return; /* the session can follow another hash (#more#access_token=…), and a refused link can come back in the query */
  const q = new URLSearchParams(all.slice(at0).replace(/^[#&]/, '')); history.replaceState(null, '', location.pathname + '#more/acct'); route();
  if (!q.get('access_token')) { setTimeout(() => toast('That sign-in link did not work: ' + (q.get('error_description') || 'it may have run out') + '. Send a new one.'), 500); return; }
  try { const at = q.get('access_token'), u = await fetch(SB + '/auth/v1/user', {headers: {apikey: SBK, authorization: 'Bearer ' + at}}).then(r => r.ok ? r.json() : Promise.reject(Error('error ' + r.status))); const pe = pendGet(); if (!pe || !u || !u.email || pe.toLowerCase() !== String(u.email).toLowerCase()) { toast('That sign-in link was not asked for on this device. Ask for a code here.'); return; } /* a link made by someone else would sign this device in to THEIR account and copy this log up to it, so a session in the address is only taken for the email this device itself asked a code for in the last hour */ pendPut(''); await signedIn({access_token: at, refresh_token: q.get('refresh_token'), expires_in: +q.get('expires_in') || 3600, user: u}); } catch (e) { toast('That sign-in link did not work. Send a new one.'); }
}
window.addEventListener('hashchange', () => { if (/(^|[#&])(access_token|error_description)=/.test(location.hash)) acctLink().then(() => sync()); }); /* a link opened in a tab that already has the app */
window.addEventListener('online', () => sync()); document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });

/* ---------- first-run setup ----------
   What the app needs is asked for in order, one step a screen, the first time it opens: the coast, location and the microphone (one screen, asked one after the other), the speech download, offline depths, an account, the home screen. Every step is a title, at most a line of small print, and one main button in the same place at the foot of the screen. On an iPhone the home screen comes first, because the home screen app keeps its own storage: setting up in Safari first would mean doing it all twice.
   A step that is already met is left out. "Not now" is remembered (cfg.obskip) so the steps never ask twice, and what was left shows as a "Finish setting up" card in Log and Settings. A log that was here before this existed never gets the full-screen steps, only that card. Nothing here blocks the log: every step can be passed with no service.
   New cfg fields only: obdone (when the steps were finished), obskip (steps answered "Not now"), obhide (the card in Log was hidden), inst (the browser said the app was installed). */
const ACCT_MUST = false; /* true: the account step has no "Not now" while there is service. Waiting on the owner's answer. */
const IOS = /iPhone|iPad/.test(navigator.userAgent), obTest = location.hostname === 'localhost' && !!lsGet('obtest'); /* obtest: lets test pages on this computer open without the steps */
let ob = null, obSt = {}; /* ob: {seq, i, full} while the steps are on screen. full: the first run, which cannot be closed part way */
const signed = () => !!(acct && !acct.out), secsFor = () => SECTORS.filter(s => hasReg(s.reg)), secGot = () => areas().filter(a => a.sector && !a.part && secsFor().some(s => s.id === a.sector));
const OBS = {
  inst: () => !isApp() && !cfg().inst && (IOS || ANDROID),
  reg: () => !regs().length,
  loc: () => !!navigator.geolocation && !cfg().loc,
  mic: () => !!(navigator.mediaDevices && window.MediaRecorder) && !cfg().mic,
  asr: () => !cfg().asr,
  maps: () => !!window.caches && (!regs().length || (secsFor().length > 0 && !secGot().length)), /* before a coast is chosen it counts as to do; a coast with no ready-made download drops it */
  acct: () => !signed()
}, OBN = {inst: 'home screen', reg: 'your coast', loc: 'location', mic: 'microphone', asr: 'speech download', maps: 'offline depths', acct: 'account'};
OBS.perm = () => OBS.loc() || OBS.mic(); /* location and the microphone share a screen. Each still has its own answer in cfg.loc, cfg.mic and cfg.obskip */
const obSkipped = k => { const sk = cfg().obskip || {}; return k === 'perm' ? ['loc', 'mic'].every(x => !OBS[x]() || sk[x]) : !!sk[k]; }, obNames = left => left.flatMap(k => k === 'perm' ? ['loc', 'mic'].filter(x => OBS[x]()) : [k]).map(k => OBN[k]).join(', ');
const obLeft = all => (IOS ? ['inst', 'reg', 'perm', 'asr', 'maps', 'acct'] : ['reg', 'perm', 'asr', 'maps', 'acct', 'inst']).filter(k => OBS[k]() && (all || !obSkipped(k)));
const fixLoc = () => IOS ? '<ol><li>Open the iPhone\'s Settings, then Privacy &amp; Security, then Location Services, and turn it on.</li><li>In that same list, open Safari Websites. Choose While Using the App and turn on Precise Location.</li><li>Come back here and press Try again. If it still fails, close the app fully and reopen it.</li></ol>'
  : ANDROID ? '<ol><li>Open Chrome, press the three dots, then Settings, then Site settings, then Location.</li><li>Find this app under Blocked and set it to Allow.</li><li>Check the device\'s own Location switch is on, then come back and press Try again.</li></ol>'
  : '<ol><li>Press the mark at the left end of the address bar.</li><li>Set Location to Allow, then press Try again.</li></ol>';
const fixMic = () => IOS ? '<ol><li>Open the iPhone\'s Settings, then Safari. On newer iPhones Safari is under Apps.</li><li>Open Microphone and choose Ask or Allow.</li><li>Come back here and press Try again.</li></ol>'
  : ANDROID ? '<ol><li>Open Chrome, press the three dots, then Settings, then Site settings, then Microphone.</li><li>Find this app under Blocked and set it to Allow.</li><li>Come back here and press Try again.</li></ol>'
  : '<ol><li>Press the mark at the left end of the address bar.</li><li>Set Microphone to Allow, then press Try again.</li></ol>';
const askLoc = () => new Promise(res => { if (!navigator.geolocation) return res('none'); navigator.geolocation.getCurrentPosition(p => { onFix(p); res('ok'); }, e => res(e.code === 1 ? 'blocked' : 'slow'), {enableHighAccuracy: false, maximumAge: 6e4, timeout: 15000}); });
async function askMic() { try { const s = await navigator.mediaDevices.getUserMedia({audio: true}); s.getTracks().forEach(t => t.stop()); return 'ok'; } catch (e) { return e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'blocked' : 'none'; } }
/* what the phone already allows, without asking: a permission given earlier counts as done */
async function obPre() {
  const q = n => { try { return navigator.permissions.query({name: n}).then(r => r.state, () => ''); } catch (_) { return Promise.resolve(''); } }, [g, m] = PREVIEW ? ['', ''] : await Promise.all([q('geolocation'), q('microphone')]), c = cfg();
  if ((g === 'granted' && !c.loc) || (m === 'granted' && !c.mic)) { if (g === 'granted') c.loc = 1; if (m === 'granted') c.mic = 1; await put(c); if (wantGps()) gps(); }
  return {g, m};
}
const obInert = on => { for (const e of [document.querySelector('header'), document.querySelector('main'), $('tabs'), $('sampleBar')]) if (e) e.inert = on; };
/* Backup reminder (offshore-31). Photos and recordings are only on this device, and without an account so is everything else. When no trip is running, the log holds real entries from a finished trip, and no backup was made in 14 days, the Log says so once. "Not now" (saved as bkask) or a backup puts it away for 14 days. Never for the example log, in the tour or in setup. */
const BKGAP = 14 * 864e5, bkDue = () => { if (PREVIEW || ob || tour || active()) return false; const c = cfg(), now = Date.now(); if (now - (c.backed || 0) < BKGAP || now - (c.bkask || 0) < BKGAP) return false; const done = new Set(all('trip').filter(t => t.end && !t.sample && !t.deleted).map(t => t.id)); return entries().some(e => !e.sample && !e.deleted && done.has(e.tripId)); },
  bkHtml = () => bkDue() ? `<div class="card fin bk"><div><h2>Back up your log</h2><p class="fine">${signed() ? 'Photos and recordings are only on this device.' : 'This log is only on this device.'} A backup file keeps a copy.</p></div><button type="button" class="go" data-a="bkgo">Make a backup</button><button type="button" class="quiet" data-a="bklater">Not now</button></div>` : '';
const finHtml = () => { if (PREVIEW || obTest || ob || tour) return ''; const left = obLeft(true), set = view === 'more'; if (!left.length || (cfg().obhide && !set)) return ''; return `<div class="card fin"><div><h2>Finish setting up</h2><p class="fine">Left: ${obNames(left)}.</p></div><button type="button" class="go" data-a="obopen">Continue</button>${set ? '' : '<button type="button" class="quiet" data-a="obhide">Hide</button>'}</div>`; };
function obDraw(moved) {
  const el = $('onb'); if (!ob) { if (!el.hidden) { el.hidden = true; el.innerHTML = ''; obInert(false); } return; }
  const fa = document.activeElement; if (!moved && fa && fa.tagName === 'INPUT' && el.contains(fa)) return; /* never wipe a box being typed in */
  const k = ob.seq[ob.i] || 'done', c = cfg(), on = navigator.onLine, s = obSt[k] || '',
    B = (t, a, x) => `<button type="button" class="go big" ${a ? `data-a="${a}"` : 'disabled'}${x || ''}>${t}</button>`, Q = (t, a, x) => `<button type="button" class="obn" data-a="${a}"${x || ''}>${t}</button>`, res = (t, bad) => `<div class="obres${bad ? ' bad' : ''}" role="status">${t}</div>`, fine = t => `<p class="fine">${t}</p>`;
  let T = '', h = '', f = ''; /* the title, what is under it, and the foot: the main button, then the quiet ones */
  if (k === 'reg') { const p = regPick(); T = 'Where do you fish?'; h = fine('Its wrecks, reefs and shoreline are kept on this device.') + `<div data-g="regob">${regGrid(true)}</div>` + (on ? '' : fine('No service. Your choice downloads when it is back.'));
    f = p.add.length ? B('Add and continue' + (p.kb ? ' · ' + mb(p.kb) : ''), 'obregadd') : p.del.length ? B('Remove', 'regact') : regs().length ? B('Continue', 'obnext') : regBusy.size ? B('Downloading') : B('Choose your coast'); } /* one press adds what is chosen and moves on; the download carries on behind the next step, and shows on the picture if you come back */
  else if (k === 'perm') { /* a few words on why, then the device's own question: location first, then the microphone, each from the same button */
    const has = {loc: !!navigator.geolocation, mic: !!(navigator.mediaDevices && window.MediaRecorder)}, st = x => c[x] ? 'ok' : obSt[x] || '', need = x => has[x] && OBS[x]() && !['blocked', 'none', 'skip'].includes(obSt[x] || ''),
      row = (x, name, why, fix) => !has[x] ? '' : `<div class="perm"><b>${name}</b><span>${st(x) === 'ok' ? 'Allowed' : st(x) === 'blocked' ? 'Blocked' : st(x) === 'none' ? 'Not found' : st(x) === 'wait' ? 'Waiting' : ''}</span><p>${why}</p>${st(x) === 'blocked' ? `<details class="mo"><summary>How to fix it</summary>${fix}</details>` : ''}</div>`,
      nx = need('loc') ? 'loc' : need('mic') ? 'mic' : '', wait = obSt.loc === 'wait' || obSt.mic === 'wait', bl = obSt.loc === 'blocked' ? 'obloc' : obSt.mic === 'blocked' ? 'obmic' : '';
    T = has.loc && has.mic ? 'Location and microphone' : has.loc ? 'Location' : 'Microphone';
    h = row('loc', 'Location', 'Stamps each entry with where the boat is.', fixLoc()) + row('mic', 'Microphone', 'Records what you say, only while you press Talk.', fixMic()) + (nx && !wait ? fine('Your device asks next. Choose Allow.') : '');
    f = wait ? B('Waiting for your answer') : nx === 'loc' ? B('Allow location', 'obloc') : nx === 'mic' ? B('Allow the microphone', 'obmic') : B('Continue', 'obnext'); if (nx && !wait) f += Q('Not now', 'obskip'); else if (!nx && bl) f += Q('Try again', bl); }
  else if (k === 'asr') { T = 'Words from your recordings'; h = fine('Recordings turn into words on this device. One download of about 100 MB. Wifi is best.') + (c.asr ? res('On this device.') : busy ? res('Downloading. It carries on while you set up.') : !on ? res('No service. Get it later: Settings, then Speech.') : '');
    f = c.asr || busy ? B('Continue', 'obnext') : !on ? B('Continue', 'obskip') : B('Download · 100 MB', 'getasr') + Q('Continue while it downloads', 'obnext', ' id="obKeep" hidden') + Q('Later on wifi', 'obskip', ' id="obLater"'); }
  else if (k === 'maps') { if (moved && !secGot().length) offPre(true); const got = secGot(), p = offPick(true), run = !!saving || secQ.length > 0; T = 'Depths with no service'; h = fine('Depth contours for your coast, saved on this device. Wifi is best.') + `<div data-g="offob">${offGrid(true)}</div><p id="onbP" class="fine" role="status">${s && !s.startsWith('Saved:') ? esc(s) : ''}</p>` + (on ? '' : fine('No service. Save it later: Settings, then Regions and offline maps.'));
    f = run ? B('Saving') + Q('Continue while it saves', 'obnext') : p.save.length ? B('Save' + (p.mb ? ' · ' + p.mb + ' MB' : ''), 'secact', ' data-k="save"') : p.del.length ? B('Remove', 'secact', ' data-k="del"') : got.length ? B('Continue', 'obnext') : on ? B('Choose an area') : B('Continue', 'obskip'); if (!run && !got.length && on) f += Q('Later on wifi', 'obskip'); }
  else if (k === 'acct') { T = 'Account';
    if (signed()) { h = acctHtml(true); f = B('Continue', 'obnext'); }
    else if (!on) { h = res('No service. Sign in later: Settings, then Account.'); f = B('Continue', 'obskip'); }
    else { h = acctHtml(true); f = (acctStep != null ? B('Sign in', 'acctcode') + Q('Change email', 'acctback') : B('Email me a code', 'acctsend')) + (ACCT_MUST ? '' : Q('Not now', 'obskip')); } }
  else if (k === 'inst') { if (IOS) { T = 'First, put Greenhorn on your home screen'; h = fine('The home screen app keeps its own log, so do the rest of the setup there.') + '<ol><li>In Safari, press Share (the square with an arrow).</li><li>Press Add to Home Screen, then Add.</li><li>Open Greenhorn from your home screen.</li></ol>'; f = Q('Carry on in Safari instead', 'obskip'); }
    else { T = 'Put Greenhorn on your home screen'; h = fine('It opens like any other app and works with no service.') + (instEv ? '' : '<ol><li>In Chrome, press the three dots at the top right.</li><li>Press Add to Home screen or Install app.</li></ol>'); f = instEv ? B('Install', 'install') + Q('Not now', 'obskip') : B('Continue', 'obskip'); } }
  else { const left = obLeft(true); T = 'You are set'; h = fine('Press Talk in Log when something happens, and say it out loud.') + (left.length ? fine('Left for later: ' + obNames(left) + '.') : ''); f = B('Start a trip', 'obstart') + Q('Look at the map first', 'obclose'); }
  el.innerHTML = `<div><div class="obtop">${ob.i > 0 && k !== 'done' ? '<button type="button" data-a="obback">Back</button>' : ''}<b>${k === 'done' ? '' : 'Step ' + (ob.i + 1) + ' of ' + ob.seq.length}</b>${ob.full ? '' : '<button type="button" class="shx" data-a="obclose" aria-label="Close setup"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>'}</div>${k === 'done' ? '' : `<div class="obbar" aria-hidden="true">${ob.seq.map((_, i) => `<i${i <= ob.i ? ' class="on"' : ''}></i>`).join('')}</div>`}<div class="obm"><h1 id="onbT" tabindex="-1">${T}</h1>${h}</div><div class="obf">${f}</div></div>`;
  if (el.hidden) { el.hidden = false; obInert(true); } if (moved) { el.scrollTop = 0; const t = $('onbT'); if (t) t.focus({preventScroll: true}); }
}
async function obOpen(full) {
  await obPre(); const seq = obLeft(!full);
  if (!seq.length) { if (full) { if (!cfg().obdone) await put(Object.assign(cfg(), {obdone: Date.now()})); } return draw(); }
  ob = {seq, i: 0, full}; obSt = {}; if (!full) backArm(); obDraw(true); if (view === 'map') mapUi();
}
function obNext() {
  if (!ob) return; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); /* ask the phone to keep the log, with no step of its own */
  obSt = {}; regSel.clear(); secSel.clear(); ob.i++; while (ob.i < ob.seq.length && !OBS[ob.seq[ob.i]]()) ob.seq.splice(ob.i, 1); /* a step that is no longer needed is taken out of the list, so the count in the header never skips a number */
  if (ob.i >= ob.seq.length) { if (!ob.full) return obClose(true); if (!cfg().obdone) put(Object.assign(cfg(), {obdone: Date.now()})); obClose(); return tourStart('ob'); } /* setup is done, with an account or without: the tour starts here, where the "You are set" screen and its Start a trip button used to be. Most people set up on land */
  obDraw(true);
}
function obClose(said) { if (!ob) return; const full = ob.full; ob = null; obDraw(); if (!full) ovTidy(); draw(); }
async function obStart() {
  if (PREVIEW || obTest || !db || codeHold || tour) return; await obPre(); if (cfg().obdone) return; /* codeHold: the app was opened by the email's code button, so the account box comes first; the steps wait for the next opening */
  if (![...items.values()].some(o => !o.sample && !o.deleted && (o.kind === 'trip' || o.kind === 'entry' || o.kind === 'spot'))) return obOpen(true); /* a new log: the steps, from the first one not yet done */
  if (view === 'log' || view === 'more') draw(); /* a log that was already here: only the card */
}
async function permUi() {
  if (!$('perms')) return; const {g, m} = await obPre(), c = cfg(), box = $('perms'); if (!box) return;
  const row = (name, st, ok, a, fix) => `<div class="perm"><b>${name}</b><span>${st === 'denied' ? 'Blocked' : ok ? 'Allowed' : 'Not asked yet'}</span>${st === 'denied' ? `<button type="button" data-a="${a}">Try again</button><details class="mo"><summary>How to fix it</summary>${fix}</details>` : ok ? '' : `<button type="button" class="go" data-a="${a}">Allow</button>`}</div>`;
  box.innerHTML = row('Location', gpsErr === 'blocked' ? 'denied' : g, !!c.loc, 'permloc', fixLoc()) + row('Microphone', m, !!c.mic, 'permmic', fixMic());
}
$('onb').addEventListener('input', e => { const k = e.target.id.slice(3); if (e.target.id.startsWith('ac-')) acctIn[k] = e.target.value; });
window.addEventListener('appinstalled', () => { put(Object.assign(cfg(), {inst: 1})); obDraw(); });
window.addEventListener('beforeinstallprompt', () => setTimeout(obDraw));
window.addEventListener('online', () => obDraw()); window.addEventListener('offline', () => obDraw());
window.addEventListener('popstate', () => { const top = $('dlg').open; setTimeout(() => { if (!top && ob && !ob.full && !armed()) obClose(); }); }, true); /* Back closes the steps when they were opened from the card */
for (const k of ['acctsend', 'acctcode', 'acctback', 'acctname', 'install']) { const f = act[k]; act[k] = async b => { await f.call(act, b); obDraw(); }; }
Object.assign(act, {
  obopen() { obOpen(false); }, obclose() { obClose(); }, obback() { if (ob && ob.i > 0) { ob.i--; obSt = {}; regSel.clear(); secSel.clear(); obDraw(true); } },
  async obregadd() { /* setup: keep the choice at once (as with no service), start the downloads, and go to the next step without waiting for them */
    const p = regPick(); if (!p.add.length || regBusy.size) return; regSel.clear(); const c = cfg(), r0 = p.add[0]; c.regions = REGIONS.filter(x => p.add.includes(x) || regs().includes(x.id)).map(x => x.id); await put(c);
    if (W) { cam = {x: r0.view[1], y: my(r0.view[0]), s: W / r0.view[2]}; defView = false; } p.add.forEach(r => regBusy.add(r.id));
    (async () => { for (const r of p.add) { try { await regPut(r.id, 0); } catch (_) {} regBusy.delete(r.id); gridUi(); } })(); obNext(); },
  async obnext() { if (ob && ob.seq[ob.i] === 'perm') { const c = cfg(), sk = Object.assign({}, c.obskip); let ch = 0; for (const x of ['loc', 'mic']) if (OBS[x]() && !sk[x]) { sk[x] = ch = 1; } if (ch) { c.obskip = sk; await put(c); } } /* a permission left blocked is not asked for again by the steps; the Finish setting up card still lists it */ obNext(); },
  async obhide() { await put(Object.assign(cfg(), {obhide: 1})); draw(); },
  async obskip() { const k = ob && ob.seq[ob.i]; if (!k) return; const c = cfg();
    if (k === 'perm') { const open = x => OBS[x]() && !['blocked', 'none', 'skip'].includes(obSt[x] || ''), x = open('loc') ? 'loc' : 'mic'; c.obskip = Object.assign({}, c.obskip, {[x]: 1}); await put(c); obSt[x] = 'skip'; if (open('loc') || open('mic')) return obDraw(); return obNext(); } /* "Not now" answers the one being asked; the other is still asked */
    c.obskip = Object.assign({}, c.obskip, {[k]: 1}); await put(c); obNext(); },
  async obloc() { obSt.loc = 'wait'; obDraw(); const s = await askLoc(); if (s === 'ok' || s === 'slow') { if (!cfg().loc) await put(Object.assign(cfg(), {loc: 1})); gpsErr = ''; gps(true); } else if (s === 'blocked') { gpsErr = 'blocked'; status(); } if (!ob) return; obSt.loc = s; obDraw(); },
  async obmic() { obSt.mic = 'wait'; obDraw(); const s = await askMic(); if (s === 'ok' && !cfg().mic) await put(Object.assign(cfg(), {mic: 1})); if (!ob) return; obSt.mic = s; obDraw(); },
  obstart() { obClose(); act.start(); location.hash = 'log'; },
  async getasr() { if (ob) { const kp = $('obKeep'), lt = $('obLater'); if (kp) kp.hidden = false; if (lt) lt.hidden = true; } await transcribe(true); obDraw(); },
  offmaps() { location.hash = 'map'; setTimeout(() => areaDlg(), 500); },
  async permloc() { const s = await askLoc(); if (s === 'ok' || s === 'slow') { if (!cfg().loc) await put(Object.assign(cfg(), {loc: 1})); gpsErr = ''; gps(true); } else toast(s === 'none' ? 'This device has no location' : 'Location is still blocked'); if (view === 'more') drawMore(); },
  async permmic() { const s = await askMic(); if (s === 'ok') { if (!cfg().mic) await put(Object.assign(cfg(), {mic: 1})); } else toast(s === 'none' ? 'No microphone was found' : 'The microphone is still blocked'); if (view === 'more') drawMore(); }
});

/* ---------- the tour (offshore-30) ---------- */
/* A one-minute walk round the map, run on the real controls: each stop puts a light on one control and a short card beside it, and the person presses the control itself to go on (Next does the same press for them; Skip ends it at once). It starts when setup ends, in place of the old "You are set" screen, whether or not an account was made; Settings has "Take the tour"; and the address ?tour=1 starts it on any opening with no setup first (add &auto=1 and it plays itself, for watching).
   The examples are never saved. While it runs, `items` is a second list that holds only a copy of the settings, the example spots and the example catches, and the real log stands aside in tour.real, untouched. Nothing in that second list is ever written to the log's store or copied up to an account (see put), and it is dropped when the tour ends or the page is closed. Whatever the tour changes on the way (layers, filters, the map's position, the forecast place) is put back as it was.
   One set of stops and examples per coast, in TOURS. Only New York and New Jersey is written so far; every coast gets that one until it has its own. Its marks are borrowed for the length of the tour when that coast is not on the device, and handed back after. */
const TOURS = {nynj: {reg: 'nynj',
  /* Both places are New Jersey artificial reef sites, at the middle of the outline the state publishes: nobody's spot is given away */
  spots: [{k: 'girt', name: 'Sea Girt Reef', lat: 40.123, lon: -73.9424, save: 1}, {k: 'shark', name: 'Shark River Reef', lat: 40.1128, lon: -73.6907}], /* save: it is on the map as one of the angler's own spots. The other is only where the example catches were made, so a tap there offers Add spot */
  /* month (0 is January), day, place, then the catches: species, inches, kept, what it took, and how far from the middle of the site it was (degrees north and east) */
  trips: [[7, 16, 'girt', [['Summer flounder', 19, 1, 'white bucktail with gulp', .0021, -.0034], ['Summer flounder', 17, 0, 'white bucktail with gulp', -.0046, .0019], ['Summer flounder', 21, 1, 'killie and squid strip', .0058, .0041]]],
    [9, 25, 'shark', [['Black sea bass', 16, 1, 'clam on a two hook rig', .0017, -.0012], ['Black sea bass', 14, 1, 'clam on a two hook rig', -.0024, .0016], ['Tautog', 17, 1, 'green crab', .0031, .0008]]]],
  fish: 'Summer flounder', tap: 'shark', tap2: 'girt'}};
const tourFor = () => TOURS.nynj; /* one for each coast later: the coast the log is on picks it */
let tourBye = false, tourTim = 0, tourRaf = 0;
const tourNeed = () => !PREVIEW && !cfg().tour, tourSay = s => typeof s === 'function' ? s() : s;
function tourItems(T, c0) {
  const c = Object.assign(JSON.parse(JSON.stringify(c0)), {_tour: 1, nofish: 0, nowrecks: 0, nonames: 0, noreefs: 0, nogrounds: 1 /* the named grounds crowd the two example names off the map at this zoom */, regions: [...new Set([...(c0.regions || []), T.reg])]}); if (c.base === 'photo') c.base = 'contour'; /* the photo is a large download for a one-minute look */
  const m = new Map([['cfg', c]]), last = (mo, d) => { const n = new Date(); let t = new Date(n.getFullYear(), mo, d, 7, 10).getTime(); if (t > n.getTime() - 864e5) t = new Date(n.getFullYear() - 1, mo, d, 7, 10).getTime(); return t; }, by = {};
  for (const s of T.spots) { by[s.k] = s; if (s.save) m.set('tour-s-' + s.k, {id: 'tour-s-' + s.k, kind: 'spot', name: s.name + ' (example)', lat: s.lat, lon: s.lon, sample: 1, _tour: 1, u: 1}); }
  T.trips.forEach(([mo, d, k, fish], i) => { const s = by[k], t0 = last(mo, d), id = 'tour-t-' + i; m.set(id, {id, kind: 'trip', start: t0, end: t0 + 5 * 36e5, name: 'Example trip, ' + s.name, sample: 1, _tour: 1, u: 1, track: [[t0, s.lat, s.lon], [t0 + 5 * 36e5, s.lat, s.lon]]});
    const e = (n, t, o) => m.set(id + '-' + n, Object.assign({id: id + '-' + n, kind: 'entry', tripId: id, t, lat: s.lat, lon: s.lon, acc: 6, status: 'approved', sample: 1, _tour: 1, u: 1}, o));
    e('s', t0 + 6e5, Object.assign({type: 'start', mode: 'bottom', text: ''}, s.save ? {spot: s.name + ' (example)'} : {})); /* a start that names its place makes that place one of the angler's spots, so only the saved one is named */
    fish.forEach(([sp, len, kept, bait, dla, dlo], j) => e(j, t0 + (j + 1) * 50 * 6e4, {type: 'fish', species: sp, count: 1, kept, lost: 0, sizeMax: len, bait, notes: 'Example catch', lat: s.lat + dla, lon: s.lon + dlo})); });
  return m;
}
/* where a stop's light goes: an element, or a point on the map */
const tourR = sc => Math.max(34, Math.round(.0087 * (sc || cam.s) + 12)), /* the ring round a place holds its example catches (they lie within .0066 of a degree), so it grows as the map is brought in */ tourPt = (k, r) => { const s = tourFor().spots.find(x => x.k === k); return {x: X(s.lon), y: Y(s.lat), r: r || tourR(), lat: s.lat, lon: s.lon}; }, TOUR_TAP = 30; /* a place the person is asked to press gets a light on the place alone (offshore-33); the wide ring is kept for showing what a press did */
/* A light is only ever put on something that can be seen (offshore-32): an element that is missing, hidden, of no size, off the screen or lying under another screen gets none, and the stop is dimmed and nothing more. */
function tourVis(el) { if (!el.isConnected) return null; const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; if (r.width < 2 || r.height < 2 || cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) return null; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) return null; const c = document.elementFromPoint(cx, cy), card = $('tourCard'); if (c && !(el.contains(c) || c.contains(el) || (card && card.contains(c)) || c.id === 'tourFinger')) return null; return r; }
function tourBox(a) { if (!a) return null; if (a.rect) return a.rect; if (a.nodeType) { const r = tourVis(a); return r ? [r.left - 5, r.top - 5, r.width + 10, r.height + 10, 12] : null; } const b = $('chart').getBoundingClientRect(); if (view !== 'map' || !b.width || a.x < 0 || a.y < 0 || a.x > b.width || a.y > b.height) return null; return [b.left + a.x - a.r, b.top + a.y - a.r, a.r * 2, a.r * 2, a.r]; }
const tourAim = () => { const s = tour && tour.cur; let a = null; if (tour && tour.fly) return null; /* no light while the map is gliding to a place: it comes on when the place has stopped */ try { a = !s ? null : tour.fin && s.el2 ? s.el2() : s.el ? s.el() : null; } catch (_) {} return a; }; /* el2: where the light goes once the press is made, to show what it did */
function tourFrame() {
  tourRaf = 0; if (!tour && !tourBye) return; tourRaf = requestAnimationFrame(tourFrame);
  const h = $('tourHole'), card = $('tourCard'); if (!h || !card) return; const s = tour && tour.cur, d = $('dlg'), b = d.open ? null : tourBox(tourAim()), vw = innerWidth, vh = innerHeight;
  const host = d.open ? d : document.body; if (card.parentNode !== host) { host.insertBefore(card, host === d ? d.firstChild : null); card.classList.toggle('indlg', host === d); } /* a box that is open is in the browser's top layer, above everything else on the page: the card goes inside it, as messages do */
  h.hidden = d.open; h.classList.toggle('none', !b); h.classList.toggle('see', !b && !!(s && s.see)); h.classList.toggle('soft', !!(b && s && s.soft));
  if (b) { const key = b.map(v => Math.round(v)).join(); if (h.dataset.k !== key) { h.dataset.k = key; h.style.left = b[0] + 'px'; h.style.top = b[1] + 'px'; h.style.width = b[2] + 'px'; h.style.height = b[3] + 'px'; h.style.borderRadius = b[4] + 'px'; } }
  else if (h.dataset.k !== 'none') { h.dataset.k = 'none'; h.style.left = vw / 2 + 'px'; h.style.top = vh / 2 + 'px'; h.style.width = h.style.height = '0px'; }
  const low = b ? b[1] + b[3] / 2 > vh / 2 : !!(s && s.top); card.classList.toggle('top', low); card.classList.toggle('bot', !low); /* the card keeps to the half of the screen the light is not in */
}
function tourCard() {
  const s = tour && tour.cur, card = $('tourCard'); if (!card) return; const n = s ? s.k : 8, text = tourBye ? 'That\u2019s the tour. The examples are gone. It\u2019s in Settings if you want it again.' : tour.fin && s.after ? tourSay(s.after) : tourSay(s.t), fine = !tourBye && s.fine && !(tour.fin && s.after) ? tourSay(s.fine) : '', main = tourBye ? 'Done' : s.btn || 'Next', key = [n, text, fine, main, tourBye].join('|');
  if (card.dataset.k === key) return; card.dataset.k = key; if (tour) tour.t1 = performance.now(); const pv = !tourBye && !!(s && s.priv); card.classList.toggle('tpv', pv);
  card.innerHTML = `<div class="tq"><b>${tourBye ? 'Tour' : 'Stop ' + n + ' of 8'}</b><span class="td" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7, 8].map(i => `<i${i <= n || tourBye ? ' class="on"' : ''}></i>`).join('')}</span>${tourBye ? '' : '<button type="button" data-t="skip">Skip</button>'}</div>${pv ? privHtml('tourT') : `<p id="tourT">${esc(text)}</p>`}${fine ? `<p class="tfine">${esc(fine)}</p>` : ''}<div class="tf"><button type="button" data-t="next"${tourBye || s.btn || s.priv || (s.man && !tour.auto) ? ' class="go"' : ''}>${esc(main)}</button></div>`;
}
/* the moving dot that shows where a press lands, when the tour makes the press itself */
function tourPress(b) { const fg = $('tourFinger'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches; if (!fg || !b) return Promise.resolve(); fg.hidden = false; fg.classList.remove('tap'); fg.style.left = b[0] + b[2] / 2 + 'px'; fg.style.top = b[1] + b[3] / 2 + 'px'; return new Promise(r => setTimeout(() => { fg.classList.add('tap'); setTimeout(() => { fg.classList.remove('tap'); r(); }, calm ? 60 : tour && tour.auto ? 140 : 200); }, calm ? 60 : tour && tour.auto ? 260 : 400)); }
async function tourAct() { /* the tour makes the stop's press: Next, or the tour playing itself */
  const s = tour && tour.cur, n = tour && tour.n; if (!s || tour.acting) return; if ((s.man && !tour.auto) || !s.go || (s.ok && s.ok())) return tourGo(tour.i + 1); /* man: a stop the person tries for as long as they like. Nothing there moves the tour on but Next */
  tour.acting = true; if (!$('dlg').open) await tourPress(tourBox(tourAim())); if (!tour || tour.n !== n) return; try { await s.go(); } catch (_) {} setTimeout(() => { const fg = $('tourFinger'); if (fg && !(tour && tour.acting)) fg.hidden = true; }, 320); if (tour && tour.n === n) { tour.acting = false; if (!s.ok) tourGo(tour.i + 1); }
}
async function tourGo(i) {
  if (!tour) return; const n = ++tour.n, s = tour.steps[i]; if (!s) return tourEnd(true); if (s.gone && s.gone()) return tourGo(i + 1); /* a beat with nothing to show (no forecast arrived, so none to move) is passed over before its card ever appears */
  tour.ready = false; tour.acting = false; tour.fin = 0;
  if (s.pre) { try { await s.pre(); } catch (_) {} if (!tour || tour.n !== n) return; }
  try { const a = s.el && s.el(); if (a && a.nodeType && a.isConnected && !$('dlg').open) { const r = a.getBoundingClientRect(); if (r.height && (r.top < 0 || r.bottom > innerHeight)) { a.scrollIntoView({block: 'center'}); await tourSleep(60); if (!tour || tour.n !== n) return; } } } catch (_) {} /* a control that is off the screen is brought onto it before its light comes on */
  tour.i = i; tour.cur = s; tour.t0 = performance.now(); tour.ready = true; tourCard(); const nx = $('tourCard').querySelector('[data-t=next]'); if (nx && !$('tourCard').contains(document.activeElement)) nx.focus({preventScroll: true});
}
function tourTick() {
  if (!tour) return; const s = tour.cur, now = performance.now(); if (!s || !tour.ready) return; tourCard();
  if (!tour.fin && s.ok && s.ok()) { tour.fin = now; if (s.done) try { s.done(); } catch (_) {} tourCard(); }
  if (tour.fin) { if (s.man && !tour.auto) return; if (now - tour.fin >= (s.after ? (tour.auto ? 600 + 23 * tourSay(s.after).length : 900 + 30 * tourSay(s.after).length) : s.hold || 350)) tourGo(tour.i + 1); return; } /* playing itself, the tour keeps a quicker pace (offshore-32); taken by hand the pace is the person's own */
  if (s.skip && s.skip()) return tourGo(tour.i + 1);
  if (tour.auto && !tour.acting && now - (tour.t1 || tour.t0) >= (s.read || 600 + 23 * tourSay(s.t).length) + (s.fine ? 1000 : 0) + (s.wait && !s.wait() ? 1e9 : 0)) tourAct();
}
const tourWide = yT => { const T = tourFor(), a = T.spots[0], b = T.spots[T.spots.length - 1], s = Math.min(1600, Math.max(600, W * .56 / Math.abs(b.lon - a.lon))); return {x: (a.lon + b.lon) / 2 + (isDesk() ? 0 : 30 / s), y: my((a.lat + b.lat) / 2) + (yT - H / 2) / s, s}; }, tourTop = () => isDesk() ? H * .4 : Math.max(182, H * .22), tourMid = () => isDesk() ? H * .42 : Math.max(150, H * .34);
function tourCam(yT) { cam = tourWide(yT); defView = false; }
/* one example place brought close (offshore-32): it sits in the middle of the map's width, yT dots down, as large as the ring round it is allowed to be (room, in dots; none given, as large as the screen's width suggests) */
const tourNear = (k, yT, room) => { const p = tourFor().spots.find(x => x.k === k); let s = Math.min(9000, Math.max(5200, W * 14)); if (room) s = Math.min(s, Math.max(1700, (room - 12) / .0087)); return {x: p.lon, y: my(p.lat) + (yT - H / 2) / s, s}; };
/* the map glides to a view: the middle of the new view moves straight across the screen as the scale changes, with one true redraw at the end. With motion reduced it jumps. While it moves no stop has a light and no press is taken */
function tourFly(to, ms = tour && tour.auto ? 480 : 650) {
  if (!tour || !cam || !W) return Promise.resolve(); const n = tour.n, a = {x: cam.x, y: cam.y, s: cam.s}, px0 = (to.x - a.x) * a.s + W / 2, py0 = (a.y - to.y) * a.s + H / 2, id = tour.fly = (tour.flyN = (tour.flyN || 0) + 1), end = () => { if (tour && tour.fly === id) tour.fly = 0; };
  const set = e => { const s = a.s * Math.pow(to.s / a.s, e), px = px0 + (W / 2 - px0) * e, py = py0 + (H / 2 - py0) * e; cam = {x: to.x - (px - W / 2) / s, y: to.y + (py - H / 2) / s, s}; defView = false; };
  if (Math.abs(Math.log(to.s / a.s)) < .02 && Math.hypot(px0 - W / 2, py0 - H / 2) < 3) { end(); return Promise.resolve(); }
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { set(1); moving = 0; paint(); return tourSleep(80).then(end); }
  const t0 = performance.now();
  return new Promise(r => { const go = now => { if (!tour || tour.n !== n) { end(); moving = 0; paint(); return r(); } const p = Math.min(1, (now - t0) / ms), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; set(e); if (p < 1) { moving = now + 250; paint(); requestAnimationFrame(go); } else { moving = 0; paint(); setTimeout(() => { end(); r(); }, 90); } }; requestAnimationFrame(go); });
} /* on a touch screen a little to the left, clear of the column of map buttons */ /* the example places side by side, yT dots down from the top of the map */
const tourSleep = ms => new Promise(r => setTimeout(r, ms));
function tourSteps(T) {
  const q = s => document.querySelector(s), qv = s => [...document.querySelectorAll(s)].find(e => e.getClientRects().length) || null /* the one that is showing: the tapped point has its two presses in the strip on a touch screen and in the card in the web view */, tp = el => { tour.own = 1; try { el.click(); } finally { if (tour) tour.own = 0; } } /* the tour's own press on a control, let through the guard */, on = () => navigator.onLine, mk = (la, lo) => snap(la, lo), sp = k => T.spots.find(x => x.k === k), t0 = () => performance.now() - tour.t0;
  const marks = () => (WRECKS || []).some(w => { const x = X(w[1]), y = Y(w[0]); return x > 0 && x < W && y > 0 && y < H; }), ml = () => tour.ml || (tour.ml = marks() ? ['nowrecks', 'Wrecks'] : ['nonames', 'Spot names']), box = () => q(`#dlgF input[data-ml="${ml()[0]}"]`);
  const shut = () => { if ($('dlg').open) $('dlg').close(); menu(false); if (panel) panelShut(); if (picked) { picked = null; drawHits(); } setFull(false); }, lit = () => !!(lay && lay.g);
  const wxLive = () => !!q('#wxSl'), wxAtSpot = k => { const p = wxPlace(), s = sp(k); return !!p && Math.hypot((p.lon - s.lon) * cam.s, (my(p.lat) - my(s.lat)) * cam.s) <= tourR() + 6; }; /* anywhere inside the ring counts */
  const pick = () => { const s = sp(T.tap); picked = mk(s.lat, s.lon); hitsAt = performance.now(); drawHits(); paint(); }, made = () => all('spot').find(o => !o.deleted && o.id.indexOf('tour-s-') && Math.abs(o.lat - sp(T.tap).lat) < .03 && Math.abs(o.lon - sp(T.tap).lon) < .03) /* the spot the person saved at the tapped place. Like everything made while the tour runs it is held in memory only (see put) and goes when the tour does */, spotBox = () => $('dlg').open && !!$('sp-n');
  return [
    {k: 1, btn: 'Show me', t: 'Everyone\u2019s a greenhorn somewhere. Here\u2019s the one-minute tour.', fine: 'The spot and six catches on the map are examples. They leave when the tour does.'},
    {k: 2, t: 'Layers change what the map shows. Tap Layers.', el: () => $('layBtn'), ok: () => !$('layMenu').hidden, go: () => { if ($('layMenu').hidden) tp($('layBtn')); }},
    {k: 2, t: 'Tap Water temp.', el: () => q('#layMenu button[data-s="temp"]'), pre: () => { if ($('layMenu').hidden) tp($('layBtn')); }, ok: () => layer === 'temp', go: () => { menu(false); if (layer !== 'temp') { brk = false; setLayer('temp'); } }},
    {k: 2, see: 1, top: 1, t: () => lit() ? 'That\u2019s the sea surface temperature. The key gives the numbers and where they\u2019re from.' : !on() ? 'No service, so no picture right now. It fills in when you\u2019re back in range.' : t0() > 9000 ? 'The satellite picture is taking its time today. It shows when it lands.' : 'Fetching the satellite picture.', el: () => lit() ? $('key') : null, soft: 1 /* the key is what the words are about: it has the light, and the map is only a little dimmed so the colors still read */, wait: () => lit() || !on() || t0() > 9000},
    {k: 3, t: 'Back in Layers, tap More options.', el: () => q('#layMenu [data-a="layers"]'), pre: async () => { if ($('layMenu').hidden) tp($('layBtn')); await tourSleep(200); const b = q('#layMenu [data-a="layers"]'); if (b) b.scrollIntoView({block: 'nearest'}); /* on a short screen the menu scrolls, and this row is at its foot */ }, ok: () => $('dlg').open && !!box(), go: () => { menu(false); act.layers(); }},
    {k: 3, t: () => `Pick which marks show, and turn off what you don\u2019t fish. Untick ${ml()[1]}.`, el: () => box() && box().closest('label'), pre: () => { if (!($('dlg').open && box())) { menu(false); act.layers(); } const l = box() && box().closest('label'); if (l) { l.classList.add('tourhi'); l.scrollIntoView({block: 'center'}); } }, ok: () => !!cfg()[ml()[0]], hold: 900, go: () => { const b = box(); if (b && b.checked) tp(b); }},
    {k: 3, see: 1, top: 1, t: () => `${ml()[1]} are off the map. Tick them again whenever you like.`, pre: async () => { if ($('dlg').open) $('dlg').close(); await tourSleep(250); }},
    {k: 4, t: 'Tap the example catches.', el: () => tourPt(T.tap, TOUR_TAP), pre: async () => { shut(); if (layer) await setLayer(layer); await tourFly(tourNear(T.tap, tourMid())); }, /* the place is brought close before it is asked for */ ok: () => !!picked && Math.abs(picked.lat - sp(T.tap).lat) < .01 && Math.abs(picked.lon - sp(T.tap).lon) < .01, go: () => { const s = sp(T.tap); picked = mk(s.lat, s.lon); hitsAt = performance.now(); drawHits(); paint(); }},
    {k: 4, t: 'Tap any point on the map and this comes up with what\u2019s there. Add spot saves it. Try it on this one.', el: () => qv('#hitsBox [data-a="spotsave"]'), pre: async () => { if (!picked) pick(); await tourSleep(350); }, ok: spotBox, go: () => { if (!picked) pick(); act.spotsave(); }}, /* Add spot is the real one (offshore-32; before, this stop took no presses at all): it opens the same box, and what is saved there is one more example */
    {k: 4, t: 'Name it and press Save spot.', el: () => q('#dlg [data-a="spotput"]'), also: () => [$('sp-n')], pre: async () => { if (!spotBox()) { if (!picked) pick(); act.spotsave(); } await tourSleep(150); const i = $('sp-n'); if (i) i.value = sp(T.tap).name + ' (example)'; /* named for the place, not for the piece of reef the tap landed on */ if (!isDesk() && document.activeElement === i) i.blur(); /* the name is filled in, so the keyboard stays down until it is asked for */ }, ok: () => !$('dlg').open && !!made(), skip: () => !$('dlg').open && !made() && t0() > 600, done: () => { const o = made(); if (o) o.sample = 1; }, el2: () => tourPt(T.tap), after: 'It\u2019s on the map. It\u2019s an example too, so it leaves with the tour.', go: () => { if (spotBox()) act.spotput(); }},
    {k: 4, priv: 1, read: 7000, t: PRIV.h}, /* who sees the log: the one card with a picture on it, and no control to press. Only Next leaves it */
    {k: 5, t: 'Tap Weather for the forecast right there.', el: () => qv('#hitsBox [data-a="ptwx"]'), pre: async () => { if ($('dlg').open) $('dlg').close(); if (!picked) { pick(); await tourSleep(300); } }, ok: () => panel === 'wxP', go: () => { if (!picked) { const s = sp(T.tap); picked = mk(s.lat, s.lon); } act.ptwx(); }},
    {k: 5, man: 1, also: () => [q('#wxSc')], after: 'Drag along the days. The gauges follow.', t: () => wxLive() ? 'Drag along the days.' : !on() ? 'No service. Weather fills in when you\u2019re back in range.' : t0() > 12000 ? 'The forecast is slow to arrive. It fills in when it does.' : 'Getting the forecast.', el: () => q('#wxSl'), see: 1, top: 1, pre: () => { tour.wx0 = wxSelT; return tourSleep(400); }, wait: () => wxLive() || !on() || t0() > 12000, ok: () => wxLive() && wxSelT != null && wxSelT !== tour.wx0, /* man: dragging shows the second half of the words and changes nothing else. Next moves on */
      go: async () => { const r = wxR, sl = q('#wxSl'); if (!r || !sl || !wxLive()) return tourGo(tour.i + 1); const T0 = r.T[0], T1 = r.T[r.T.length - 1], a = Math.max(T0, Math.round(Date.now() / 36e5) * 36e5), b = Math.min(T1, a + 44 * 36e5), n = tour.n, fg = $('tourFinger'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
        if (fg) fg.hidden = false; for (let i = 1; i <= 22 && tour && tour.n === n; i++) { const t = Math.round((a + (b - a) * i / 22) / 36e5) * 36e5, bx = sl.getBoundingClientRect(); if (fg) { fg.style.transition = 'none'; fg.style.left = bx.left + bx.width * (t - T0) / (T1 - T0) + 'px'; fg.style.top = bx.top + bx.height / 2 + 'px'; } wxGo(t); if (!calm) await tourSleep(70); } if (fg) fg.style.transition = ''; }},
    {k: 5, man: 1, t: 'Now tap the example spot.', after: 'Now tap the example spot. The forecast moves there.', el: () => tourPt(T.tap2, TOUR_TAP), pre: async () => { if (picked) { picked = null; drawHits(); paint(); } /* in the web view the tapped point's card stays up beside the forecast, and lies over the spot */ const ch = $('chart').getBoundingClientRect(), top = $('wxP').getBoundingClientRect().top - ch.top, free = isDesk() || top < 120 ? 0 : top, bar = free ? Math.max(0, $('layBtn').getBoundingClientRect().bottom - ch.top) + 6 : 0, use = free - bar - 6; await tourFly(free ? tourNear(T.tap2, bar + use / 2, Math.min(use / 2 - 6, free * .36)) : tourNear(T.tap2, tourMid())); }, /* clear of the row of buttons along the top of the map as well as of the sheet */ /* the spot is brought close, into the part of the map the forecast sheet leaves showing, before it is asked for */ gone: () => !wxLive(), skip: () => tour.auto && !wxLive() && panel === 'wxP' && t0() > 300, /* taken by hand, only Next leaves this stop (offshore-33): the forecast is off the screen for a moment while the new place's arrives, and that used to move the tour on */ ok: () => wxAtSpot(T.tap2), go: () => { const s = sp(T.tap2); wxAt(mk(s.lat, s.lon)); }},
    {k: 6, t: 'Filters narrow the map to the catches you ask for. Tap Filters.', el: () => q('#dock [data-p="side"]'), pre: async () => { shut(); await tourFly(tourWide(tourTop())); }, /* both places again */ ok: () => panel === 'side', go: () => panelOpen('side')},
    {k: 6, t: 'Six example catches. Tick Summer flounder, fluke to most of us, to see only those.', el: () => { const i = [...document.querySelectorAll('#spList input')].find(x => x.dataset.sp === T.fish); return i && i.closest('label'); }, pre: async () => { if (panel !== 'side') panelOpen('side'); await tourSleep(300); if (!spOpen) act.sppick(); }, ok: () => f.spp.includes(T.fish), done: () => { if (!isDesk() && panel === 'side') sheetShow('side', 1); tourFly(tourNear(T.spots[0].k, tourMid())); }, el2: () => tourPt(T.spots[0].k), /* the sheet is lowered so the map shows what the filter did */ after: 'Three left, all at Sea Girt Reef. Clear filters brings the rest back.', go: () => { spSet([T.fish]); drawMap(); }},
    {k: 7, t: 'This button clears the screen so you can see the water. Tap it.', el: () => $('fullBtn'), pre: async () => { spOpen = false; shut(); clearF(); drawMap(); await tourFly(tourWide(tourTop())); await tourSleep(250); }, ok: () => $('chart').classList.contains('full'), go: () => setFull(true)},
    {k: 7, t: 'Tap it again to bring everything back.', el: () => $('fullBtn'), ok: () => !$('chart').classList.contains('full'), go: () => setFull(false)},
    {k: 8, t: 'On the water: press Start at the dock.', el: () => q('#tripHead [data-a="start"]'), noTap: 1, pre: async () => { shut(); location.hash = 'log'; await tourSleep(120); if (view !== 'log') route(); scrollTo(0, 0); }},
    {k: 8, t: 'Then press Talk and say what happened. We write it down.', el: () => $('talk'), noTap: 1, pre: () => { const r = $('talk').getBoundingClientRect(), nv = q('nav'), nt = nv ? nv.getBoundingClientRect().top : 0; scrollBy(0, r.bottom - (nt > innerHeight / 2 ? nt : innerHeight) + 10); }} /* Talk sits as low as the screen allows, so the card above does not lie over it on a short screen */
  ];
}
function tourGuard(e) { /* while the tour runs, only the card and the lit control answer */
  if ((!tour && !tourBye) || (tour && tour.own)) return; const t = e.target, card = $('tourCard'); if (card && t.nodeType && card.contains(t)) return;
  if (e.type === 'keydown') { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); tourBye ? tourDone() : tourEnd(); return; } if (e.key === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); const bs = [...card.querySelectorAll('button')], i = bs.indexOf(document.activeElement); (bs[(i + (e.shiftKey ? bs.length - 1 : 1)) % bs.length] || bs[0]).focus(); return; } }
  const s = tour && tour.cur, live = s && tour.ready && !tour.acting && !tour.fly, a = live && !s.noTap ? tourAim() : null; let ok = false;
  if (live && s.also && t.nodeType) { let more = []; try { more = s.also().filter(Boolean); } catch (_) {} if (more.some(x => x.contains(t))) return; } /* also: what else answers at this stop (the name in the spot box, the hourly strip under the day slider) */
  if (a && a.nodeType) ok = t.nodeType && a.contains(t); else if (a && !a.rect) { if (e.pointerId != null && tour.ptr === e.pointerId) ok = true; else if (t === cv && e.clientX != null) { const b = tourBox(a); ok = Math.hypot(e.clientX - b[0] - a.r, e.clientY - b[1] - a.r) <= a.r + 6; if (ok && e.type === 'pointerdown') tour.ptr = e.pointerId; } }
  if (tour && (e.type === 'pointerup' || e.type === 'pointercancel') && tour.ptr === e.pointerId) setTimeout(() => { if (tour) tour.ptr = null; });
  if (ok) return; e.stopImmediatePropagation(); if (e.cancelable && e.type !== 'pointermove' && !(e.type === 'keydown' && (e.metaKey || e.ctrlKey || e.altKey || /^F\d+$/.test(e.key)))) e.preventDefault(); /* the browser's own keys (reload and the like) are left alone */
}
for (const n of ['pointerdown', 'pointerup', 'pointercancel', 'pointermove', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'touchstart', 'touchmove', 'touchend', 'wheel', 'keydown']) window.addEventListener(n, tourGuard, {capture: true, passive: false});
async function tourStart(from, auto) {
  if (tour || tourBye || PREVIEW) return; if (rec || active()) return toast('Finish the trip first. The tour will keep.');
  if ($('dlg').open) $('dlg').close(); if (ob) obClose(); toastOff();
  const T = tourFor(), c0 = cfg(), real = items, hash0 = location.hash; if (view !== 'map') { location.hash = 'map'; route(); } for (let i = 0; i < 60 && !(W && H && cam); i++) await tourSleep(50);
  const keep = {hash: hash0, seen, cam: cam ? {x: cam.x, y: cam.y, s: cam.s} : null, defView, f: JSON.parse(JSON.stringify(f)), layer, brk, mode, full: $('chart').classList.contains('full'), firstOff, onlyTrip, wxSel, wxPt, wxSelT, wxKeep: wxKeep.slice(), wxfc: lsGet('wxfc'), mv: lsGet('mapview'), had: hasReg(T.reg), spOpen};
  try { localStorage.setItem('tourmv', JSON.stringify([keep.mv, keep.wxfc])); } catch (_) {} /* the map's place is kept as the tour moves it about: this puts the old one back if the page is closed half way */
  shutAll(); if (layer) { layer = ''; lay = null; fc = null; } clearF(); mode = 'heat'; brk = false;
  tour = {real, keep, from, auto: !!auto, n: 0, i: 0, cur: null, ready: false, fin: 0, ptr: null, steps: null}; items = tourItems(T, c0); rev++; joined = null; tour.steps = tourSteps(T);
  tourCam(isDesk() ? H * .4 : Math.max(182, H * .22)); /* both places near the top of the map, clear of the sheets that come up from the bottom */
  marksLoad().then(() => { if (tour) paint(); }); { const e = COASTS.find(x => x.id === T.reg); if (e) coastGet(e, 1); }
  for (const [id, cls] of [['tourHole', ''], ['tourFinger', ''], ['tourCard', 'bot']]) { const d = document.createElement('div'); d.id = id; d.className = cls; document.body.append(d); } const card = $('tourCard'); card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'Tour'); $('tourFinger').hidden = true; document.documentElement.classList.add('tour');
  card.addEventListener('click', e => { const k = (e.target.closest('[data-t]') || {dataset: {}}).dataset.t; e.stopPropagation(); if (k === 'skip') tourEnd(); else if (k === 'next') tourBye ? tourDone() : tourAct(); });
  changed(); tourTim = setInterval(tourTick, 120); if (!tourRaf) tourRaf = requestAnimationFrame(tourFrame); tourGo(0);
}
const shutAll = () => { if ($('dlg').open) $('dlg').close(); menu(false); if (panel) panelShut(); if (picked) { picked = null; drawHits(); } setFull(false); };
async function tourEnd(done) { /* done: it ran to the end, so the last card is shown; otherwise it was skipped and the app is simply back */
  if (!tour) return; const {real, keep, from, auto} = tour, T = tourFor(); clearInterval(tourTim); tour.n++; document.querySelectorAll('.tourhi').forEach(x => x.classList.remove('tourhi'));
  spotHold = 0; /* the log's own spots are asked about again as soon as they are next drawn */ spOpen = false; shutAll(); wxCmpOff(); if (layer) { layer = ''; lay = null; fc = null; } clearF();
  if (done) { tourBye = true; const h = $('tourHole'); if (h) { h.classList.add('none'); h.classList.remove('see', 'soft'); h.dataset.k = ''; } } /* the last card has no light. It is marked before anything is waited for below: the frame loop stops itself when there is neither a tour nor a last card, and it used to stop here, leaving the light from the Talk stop lying on whatever screen came next (offshore-32) */
  items = real; tour = null; rev++; joined = null; if (done) tourCard(); /* the examples go here: the list that held them is let go, and the log is the log again */
  Object.assign(f, keep.f); mode = keep.mode; brk = keep.brk; firstOff = keep.firstOff; onlyTrip = keep.onlyTrip; wxSel = keep.wxSel; wxPt = keep.wxPt; wxSelT = keep.wxSelT; wxKeep = keep.wxKeep; spOpen = false; if (keep.cam) cam = keep.cam; defView = keep.defView; seen = keep.seen;
  try { keep.wxfc == null ? localStorage.removeItem('wxfc') : localStorage.setItem('wxfc', keep.wxfc); keep.mv == null ? localStorage.removeItem('mapview') : localStorage.setItem('mapview', keep.mv); localStorage.removeItem('tourmv'); } catch (_) {} clearTimeout(viewT);
  regMerge(); if (!keep.had) tourBack(T); /* the marks are the log's own coasts again at once; a coast borrowed for the tour is handed back as soon as anything of it still arriving has landed */
  document.documentElement.classList.remove('tour'); const fg = $('tourFinger'); if (fg) fg.remove();
  if (from !== 'url' && !cfg().tour) await put(Object.assign(cfg(), {tour: Date.now()})); /* seen once: the welcome card stops offering it. ?tour=1 is for watching and leaves no mark */
  if (from === 'url') try { history.replaceState(null, '', location.pathname + location.hash); } catch (_) {} /* ?tour=1 goes from the address, so a reload or a saved link opens the app and not the tour again */
  const to = h => { if (location.hash !== h) { try { history.replaceState(null, '', location.pathname + location.search + h); } catch (_) { location.hash = h; } } route(); }; if (view !== 'map') to('#map'); else changed(); /* the map is drawn once with the log back in it, so nothing of the examples is left in its panels, whichever screen the tour was started from */ to(keep.hash); if (keep.layer) setLayer(keep.layer); if (keep.full && view === 'map') setFull(true); syncSoon();
  if (done) { const tc = $('tourCard'); if (!tc) { tourBye = false; return; } /* Done was pressed while the log was coming back */ const h = $('tourHole'); if (h) h.dataset.k = ''; tourCard(); if (!tourRaf) tourRaf = requestAnimationFrame(tourFrame); const nx = tc.querySelector('[data-t=next]'); if (nx) nx.focus({preventScroll: true}); if (auto) setTimeout(tourDone, 5000); } else tourDone();
}
async function tourBack(T) {
  const e = COASTS.find(x => x.id === T.reg), r = regById(T.reg); if (marksBusy) try { await marksBusy; } catch (_) {} if (e && e.busy) try { await e.busy; } catch (_) {}
  if (tour || hasReg(T.reg)) return; /* the tour was started again, or the coast has been chosen since: it stays */
  REG.delete(T.reg); if (e) { const i = coasts.indexOf(e.got); if (i >= 0) coasts.splice(i, 1); e.got = null; e.ask = 0; coast = coasts[0] || null; coastTiles.clear(); landKey = ''; coastForget(e); setTimeout(() => { if (!tour && !hasReg(T.reg)) coastForget(e); }, 6000); /* and once more, for a close-up block that was still arriving */ }
  if (window.caches && r) caches.open('map-store').then(k => k.delete(regAt(r))).catch(() => {}); regMerge(); if (view === 'map') paint();
}
function tourDone() { tourBye = false; cancelAnimationFrame(tourRaf); tourRaf = 0; for (const id of ['tourHole', 'tourCard', 'tourFinger']) { const e = $(id); if (e) e.remove(); } }
{ let v = null; try { v = JSON.parse(lsGet('tourmv')); } catch (_) {} if (v) try { v[0] == null ? localStorage.removeItem('mapview') : localStorage.setItem('mapview', v[0]); v[1] == null ? localStorage.removeItem('wxfc') : localStorage.setItem('wxfc', v[1]); localStorage.removeItem('tourmv'); wxKeep = JSON.parse(lsGet('wxfc')) || []; } catch (_) {} } /* a tour cut short by closing the page: the map opens where it was before it */
act.tour = () => tourStart(view === 'more' ? 'set' : 'card');

/* ---------- the opening screen stays until the first screen is whole (offshore-32) ----------
   It used to leave as soon as the first screen was drawn, and the map then filled in under the user's eyes: marks arriving, depth lines sharpening. Now it leaves when nothing the starting screen shows is still on its way.
   openBusy() is true while any of that is outstanding. It reads the loaders' own state, it does not guess with a wait:
   - the fonts (names and numbers would be drawn again in them);
   - setup still deciding whether it comes first;
   and, when the Map is the screen in front (not under setup or the tour):
   - a frame waiting to be drawn; the map store not yet opened; the marks (wrecks, reefs, rocks, grounds, places) not yet read;
   - the base map: a picture asked for or about to be (chartCtl, chartDue), saved squares being opened (tileBusy), a picture being built between frames (picQ), the small block of depths (dDue, dBusy), the search for a clear photo day (scanning);
   - the shoreline file and its close-up blocks;
   - a colour layer's picture.
   A request that failed is not outstanding (the app says so and tries again later), and with no service nothing is asked for, so what is on the device counts as whole. The GPS, the account and the Weather panel are not waited for.
   When it has been false for a quarter of a second the chip that offers a region is settled too, one more frame is drawn, and index.html is told (ghOpenDone). index.html keeps the shortest time (1.2 s) and the longest (10 s), so a fault here can never keep anyone behind the screen. */
const depthShows = () => { if (baseMap() !== 'contour' && !photoD() || savedSharp) return false; const vw = W / 2 / cam.s, vh = H / 2 / cam.s; return !charts.some(c => c.b === 'contour' && c.g && !c.g.holes && !(c.x1 < cam.x - vw || c.x0 > cam.x + vw || c.y1 < cam.y - vh || c.y0 > cam.y + vh)); }; /* the small block of depths (probe) is only drawn while no depth picture or saved square covers the view; once one does, it changes nothing on screen and is not waited for */
const openBusy = () => { if (document.fonts && document.fonts.status === 'loading') return 'fonts'; if (obAsk) return 'setup'; if (view !== 'map' || ob || tour) return '';
  if (raf) return 'frame'; if (!mapTried) return 'store'; if (!marksSeen || marksBusy) return 'marks'; if (!W || !cam) return cv.clientWidth ? 'layout' : '';
  if (baseMap() !== 'plain' && chartOn()) { if (Object.values(chartCtl).some(Boolean)) return 'chart'; if (chartDue.size) return 'chart due'; if (tileBusy.size) return 'squares'; if (picQ.some(j => !j.dead)) return 'picture'; if (navigator.onLine && ((dDue || dBusy) && depthShows() || dDue && baseMap() === 'photo' && photoAuto && cam.s > 300)) return 'depths'; if (scanning) return 'photo day'; }
  if (COASTS.some(e => e.busy)) return 'shore'; for (const j of coasts) for (const [k, v] of j.fine) if (v === 1 && !coastFail.has(j.file + '|' + k)) return 'shore block';
  if (layer && lay && lay.wait) return 'layer'; return ''; };
let obAsk = false;
function openWait() { if (!window.ghOpenDone) return; let quiet = 0; const tick = () => { if (!$('ghOpen') || $('ghOpen').classList.contains('go')) return; /* it has left already (the 10 s limit) */ const now = performance.now(), b = openBusy(); window.ghOpenWhy = b; if (b) quiet = 0; else if (!quiet) quiet = now;
    if (quiet && now - quiet >= 250) { if (view === 'map' && cam) { regChipUi(); paint(); } requestAnimationFrame(() => requestAnimationFrame(() => window.ghOpenDone())); return; } setTimeout(tick, 50); }; tick(); }

/* ---------- go ---------- */
(async () => {
  try { db = await openDb(); for (const o of await req(db.transaction('items').objectStore('items').getAll())) items.set(o.id, o); } catch (_) { db = null; if (!PREVIEW) saveBad = true; }
  author = cfg().author || '';
  /* the made-up sample season no longer loads by itself: a new log opens empty, and Settings has "See an example" */
  entries().forEach(e => { if (e.lat == null && Date.now() - e.t < LATE) pending.add(e.id); });
  if (wantGps()) gps(true); wake();
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { if (view === 'map') paint(); }); /* the fonts no longer hold up the first screen, so names already drawn on the map are drawn again in them when they arrive */ if (document.fonts && document.fonts.load) await Promise.race([document.fonts.load('600 16px "Chakra Petch"').catch(() => {}), new Promise(r => setTimeout(r, 400))]); /* the map's names and numbers are set in this typeface, so the first draw waits for it, but never more than 0.4 s: a slow font does not hold the map, and when it does come the line above draws the names again */
  const link = acctLink(), tq = /[?&]tour=1(&|$)/.test(location.search); route(); if (tq) tourStart('url', /[?&]auto=1(&|$)/.test(location.search)); else { obAsk = true; obStart().catch(() => {}).finally(() => { obAsk = false; }); } /* ?tour=1: the tour alone, with no setup before it, for watching it */ openWait(); /* the opening screen (index.html) leaves once the first screen is whole */ syncWeather(); autoWords(); setInterval(gpsCheck, 15000); link.then(() => sync());
  if ('serviceWorker' in navigator && !PREVIEW && location.protocol.startsWith('http')) { const had = navigator.serviceWorker.controller; let swNew = false; const swText = () => { const t = $('typed'); return !!(t && t.value.trim()); }, swGo = () => { if (!swNew || rec || $('dlg').open || swText() || tour) return; if (document.hidden || !(ob || panel || shOpen)) location.reload(); }; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { swNew = true; swGo(); } }); document.addEventListener('visibilitychange', swGo); window.addEventListener('hashchange', swGo); /* A new version (offshore-31) no longer reloads the page under someone's hands. It waits while a recording, a box, the tour or typed words would be lost; with setup, a panel or a tab up it waits until the app is next put away; otherwise it reloads at once, as before. It is looked at again when the app is hidden and when the screen changes */ let swReg = null, swAt = 0; const swCheck = () => { if (swReg && navigator.onLine && Date.now() - swAt > 36e5) { swAt = Date.now(); swReg.update().catch(() => {}); } }; document.addEventListener('visibilitychange', () => { if (!document.hidden) swCheck(); }); /* Asking for a new version (offshore-31): registering again does not make a browser look for one, and left to itself it looks only when a page is opened, sometimes minutes late. So it is asked outright at each start and, at most once an hour, when the app comes back to the front: an installed app that is never closed would otherwise never update */ regInit().then(marksLoad).finally(() => { marksSeen = true; }).then(regSay).then(() => navigator.serviceWorker.register('sw.js').then(r => { swReg = r; swCheck(); }).catch(() => {})); /* the offline copy is fetched after the marks, so on a first visit the two do not share the line */ } else regInit().then(marksLoad).finally(() => { marksSeen = true; }).then(regSay);
})();
}
