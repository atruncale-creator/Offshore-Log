// Builds the small map pictures shown beside each region and offline sector.
//   node regions/build/gx_regionpics.js
// Writes, in the project folder:
//   regionpic.webp  one picture of the whole coast's land, used as a cut-out (mask) so the app's own land colour shows through in light and dark
//   regionpics.js   where each region sits in that picture, the part of it that is the region, a few place names, and the code that draws a picture
// The land is our own: NOAA chart land from regions/<id>-coast.json (widest level), over the built-in outline in geo.js for land no region reaches. No outside map tiles.
const fs = require('fs'), http = require('http'), cp = require('child_process'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), sleep = ms => new Promise(r => setTimeout(r, ms));
global.window = {}; require(ROOT + '/logic.js'); const L = window.L;
const my = la => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) * 180 / Math.PI, iy = y => (2 * Math.atan(Math.exp(y * Math.PI / 180)) - Math.PI / 2) * 180 / Math.PI;
// The regions, as in REGIONS in app.js (id and box), with the frame of each picture: middle latitude, middle longitude, width in degrees of longitude. Pictures are square.
const REG = [
  {id: 'newengland', box: [38.5, -73.7, 45.3, -66.4], f: [43.0, -70.2, 7.6], l: [['Cape Cod', 41.9, -69.95, 'e'], ['Maine', 44.3, -68.9, 'e']]},
  {id: 'nynj', box: [38.4, -75.7, 42.8, -71.85], f: [40.05, -73.6, 4.8], l: [['Long Island', 40.62, -72.6, 'e'], ['Cape May', 38.93, -74.6, 's']]},
  {id: 'midatl', box: [36.55, -77.6, 39.75, -71.9], f: [38.1, -75.6, 4.6], l: [['Norfolk', 36.9, -76.2, 'e'], ['Ocean City', 38.33, -75.0, 'e']]},
  {id: 'carolinas', box: [32.03, -81.3, 36.55, -74.5], f: [34.3, -78.0, 7.0], l: [['Hatteras', 35.22, -75.45, 'e'], ['Charleston', 32.72, -79.8, 's']]},
  {id: 'gafl', box: [24.9, -81.9, 32.03, -78.4], f: [28.55, -80.3, 8.6], l: [['Jacksonville', 30.33, -81.3, 's'], ['Miami', 25.77, -80.05, 's']]},
  {id: 'flgulf', box: [24.2, -88.6, 31.0, -80.2], f: [27.55, -84.0, 9.0], l: [['Tampa', 27.75, -82.9, 'e'], ['Key West', 24.55, -81.8, 'e'], ['Pensacola', 30.2, -87.2, 's']]}
];
const PPD = 40, X0 = -88.8, X1 = -66.2, YT = my(46.2), YB = my(23.0), W = Math.round((X1 - X0) * PPD), H = Math.round((YT - YB) * PPD);

// The part of each frame that belongs to the region, as a path in a 0..100 square: used to dim everything else.
function maskPath(r) {
  const [la0, lo0, span] = r.f, yc = my(la0), x0 = lo0 - span / 2, yt = yc + span / 2, N = 100, step = span / N, rows = [];
  for (let j = 0; j < N; j++) { const la = iy(yt - (j + .5) * step), runs = []; let a = -1;
    for (let i = 0; i <= N; i++) { const lo = x0 + (i + .5) * step, on = i < N && L.regionOf(la, lo) === r.id && la >= r.box[0] && la <= r.box[2] && lo >= r.box[1] && lo <= r.box[3]; if (on && a < 0) a = i; if (!on && a >= 0) { runs.push([a, i]); a = -1; } }
    rows.push(runs); }
  const rects = [], open = new Map(); /* rows with the same run are joined into one tall box */
  for (let j = 0; j <= N; j++) { const now = new Set((rows[j] || []).map(x => x.join())); for (const [k, j0] of [...open]) if (!now.has(k)) { const [a, b] = k.split(',').map(Number); rects.push([a, j0, b - a, j - j0]); open.delete(k); } for (const k of now) if (!open.has(k)) open.set(k, j); }
  return rects.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}z`).join('');
}

const PAGE = `<!doctype html><meta charset=utf-8><script src="/geo.js"></script><script>
const my=la=>Math.log(Math.tan(Math.PI/4+la*Math.PI/360))*180/Math.PI, PPD=${PPD},X0=${X0},YT=${YT},W=${W},H=${H},REG=${JSON.stringify(REG.map(r => ({id: r.id, box: r.box})))};
async function build(){ const c=document.createElement('canvas'); c.width=W;c.height=H; const x=c.getContext('2d'); x.fillStyle='#fff'; x.strokeStyle='#fff';
  const tf=(ox,y0)=>x.setTransform(PPD,0,0,-PPD,(ox-X0)*PPD,(YT-y0)*PPD);
  /* the built-in outline first, for land no region's charts reach */
  tf(0,0); const p=new Path2D(); for(const a of window.GEO.land){ let lo=0,la=0; for(let i=0;i<a.length;i+=2){ lo+=a[i]; la+=a[i+1]; i?p.lineTo(lo/1000,my(la/1000)):p.moveTo(lo/1000,my(la/1000)); } p.closePath(); } x.fill(p,'evenodd'); x.lineWidth=1.2/PPD; x.lineJoin='round'; x.stroke(p); /* the line closes the hairline between two states */
  for(const r of REG){ const j=await (await fetch('/regions/'+r.id+'-coast.json')).json(), lv=j.lv[j.lv.length-1], ts=[];
    for(const k in lv.d){ const [i,jj]=k.split('_').map(Number), ox=j.o[0]+i*lv.t, oy=j.o[1]+jj*lv.t, y0=my(oy), gs=[];
      const ring=(q,path,shut)=>{ let a=0,b=0; for(let n=0;n<q.length;n+=2){ a+=q[n]; b+=q[n+1]; const px=a/1e5, py=my(oy+b/1e5)-y0; n?path.lineTo(px,py):path.moveTo(px,py);} if(shut) path.closePath(); };
      for(const g of lv.d[k]){ const o={b:g[0],full:g[1]===1,c:new Path2D(),f:new Path2D(),w:null}; if(!o.full) for(const q of g[1]) ring(q,o.c,1); for(const q of g[2]) ring(q,o.f,1); if(g[4]&&g[4].length){ o.w=new Path2D(); for(const q of g[4]) ring(q,o.w,1);} gs.push(o); }
      ts.push({ox,y0,w:lv.t,h:my(oy+lv.t)-y0,g:gs}); }
    /* each region draws only inside its own box, so one region's charts never wipe a neighbour's land */
    x.save(); x.setTransform(1,0,0,1,0,0); x.beginPath(); x.rect((r.box[1]-X0)*PPD,(YT-my(r.box[2]))*PPD,(r.box[3]-r.box[1])*PPD,(my(r.box[2])-my(r.box[0]))*PPD); x.clip();
    for(let b=2;b<=5;b++){ const gs=[]; for(const t of ts) for(const g of t.g) if(g.b===b) gs.push([t,g]); if(!gs.length) continue; const e=0;
      x.globalCompositeOperation='destination-out'; for(const [t,g] of gs){ tf(t.ox,t.y0); if(g.full) x.fillRect(-e,-e,t.w+2*e,t.h+2*e); else x.fill(g.c); }
      x.globalCompositeOperation='source-over'; for(const [t,g] of gs){ tf(t.ox,t.y0); x.fill(g.f); x.lineWidth=1/PPD; x.stroke(g.f); }
      x.globalCompositeOperation='destination-out'; for(const [t,g] of gs) if(g.w){ tf(t.ox,t.y0); x.fill(g.w); } x.globalCompositeOperation='source-over'; }
    x.restore(); }
  return [c.toDataURL('image/webp',.82), c.toDataURL('image/png')]; }
</script>`;

(async () => {
  const srv = http.createServer((q, r) => { if (q.url === '/') { r.writeHead(200, {'content-type': 'text/html'}); return r.end(PAGE); } fs.readFile(ROOT + decodeURIComponent(q.url.split('?')[0]), (e, b) => { r.writeHead(e ? 404 : 200, {'content-type': q.url.endsWith('.js') ? 'text/javascript' : 'application/json'}); r.end(e ? '' : b); }); }).listen(8812);
  const prof = fs.mkdtempSync(path.join(require('os').tmpdir(), 'gxprof-')), ch = cp.spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=9461', '--user-data-dir=' + prof, '--no-first-run', 'about:blank'], {stdio: 'ignore'});
  try { let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9461/json')).json(); break; } catch (_) { await sleep(250); } }
    const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let n = 0; const wait = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
    const cdp = (method, params = {}) => new Promise(r => { const id = ++n; wait.set(id, r); ws.send(JSON.stringify({id, method, params})); }), ev = async x => { const d = await cdp('Runtime.evaluate', {expression: x, awaitPromise: true, returnByValue: true}); if (d.result.exceptionDetails) throw Error(JSON.stringify(d.result.exceptionDetails).slice(0, 500)); return d.result.result.value; };
    await cdp('Page.enable'); await cdp('Page.navigate', {url: 'http://localhost:8812/'}); await sleep(1200);
    const [webp, png] = (await ev('build()')).map(u => Buffer.from(u.split(',')[1], 'base64'));
    fs.writeFileSync(ROOT + '/regionpic.webp', webp); console.log('regionpic.webp', webp.length, 'bytes (png would be', png.length + ')', W + 'x' + H);
    ws.close(); } finally { ch.kill(); srv.close(); await sleep(300); fs.rmSync(prof, {recursive: true, force: true}); }
  const data = {img: 'regionpic.webp', w: W, h: H, x0: X0, yt: +YT.toFixed(4), ppd: PPD, f: {}, m: {}, l: {}};
  for (const r of REG) { data.f[r.id] = r.f; data.m[r.id] = maskPath(r); data.l[r.id] = r.l; }
  const code = fs.readFileSync(__dirname + '/gx_regionpics.run.js', 'utf8');
  fs.writeFileSync(ROOT + '/regionpics.js', '/* Small map pictures for regions and offline sectors. Built by regions/build/gx_regionpics.js from our own chart land; do not edit by hand. */\nwindow.REGPIC=' + JSON.stringify(data) + ';\n' + code);
  console.log('regionpics.js', fs.statSync(ROOT + '/regionpics.js').size, 'bytes; masks', Object.values(data.m).map(s => s.length).join(','));
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
