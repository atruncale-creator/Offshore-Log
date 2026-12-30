// Pulls NOAA ENC Direct land for one region: land areas, chart coverage, lakes, rivers, canals and shoreline constructions (jetties, breakwaters, piers) for four chart bands.
// usage: node mapr_enc_get.js <region id>   -> raw/<id>.json   (public domain, NOAA Office of Coast Survey; nothing about the app or its user is sent)
const fs = require('fs'), id = process.argv[2];
const BOX = {newengland: [38.5, -73.7, 45.3, -66.4], nynj: [38.4, -75.7, 42.8, -71.85], midatl: [36.55, -77.6, 39.75, -72.5], carolinas: [32.03, -81.3, 36.55, -74.0], gafl: [24.9, -81.9, 32.03, -78.9], flgulf: [24.2, -88.6, 31.0, -80.2]}[id];
const L = {enc_general: {land: 121, cov: 112, lake: 120, river: 123, canal: 91, slcl: 59}, enc_coastal: {land: 171, cov: 158, lake: 170, river: 174, canal: 129, slcl: 71, slca: 105}, enc_approach: {land: 238, cov: 224, lake: 237, river: 241, canal: 175, slcl: 89, slca: 143}, enc_harbour: {land: 233, cov: 219, lake: 232, river: 236, canal: 170, slcl: 85, slca: 138}};
const sleep = ms => new Promise(r => setTimeout(r, ms)), flat = r => { const o = new Array(r.length * 2); for (let i = 0; i < r.length; i++) { o[2 * i] = r[i][0]; o[2 * i + 1] = r[i][1]; } return o; };
(async () => { const out = {id, box: BOX, when: new Date().toISOString(), bands: {}}; const PAD = .15, [s, w, n, e] = [BOX[0] - PAD, BOX[1] - PAD, BOX[2] + PAD, BOX[3] + PAD]; let req = 0, fail = 0;
  for (const [b, ids] of Object.entries(L)) { const B = out.bands[b] = {}, step = b === 'enc_general' ? 8 : b === 'enc_coastal' ? 2 : 1;
    for (const [kind, lid] of Object.entries(ids)) { const seen = new Map(); let oid = null;
      for (let t = 0; t < 5 && !oid; t++) { try { const m = await (await fetch(`https://encdirect.noaa.gov/arcgis/rest/services/encdirect/${b}/MapServer/${lid}?f=json`, {signal: AbortSignal.timeout(60000)})).json(); oid = (m.fields.find(f => f.type === 'esriFieldTypeOID') || {}).name; if (!oid) break; } catch (x) { await sleep(3000); } }
      if (!oid) { console.log(b, kind, 'NO ID FIELD, skipped'); fail++; B[kind] = []; continue; }
      for (let la = s; la < n; la += step) for (let lo = w; lo < e; lo += step) { const box = [lo, la, Math.min(e, lo + step), Math.min(n, la + step)].map(v => v.toFixed(3)).join(); let o = 0;
        for (;;) { const u = `https://encdirect.noaa.gov/arcgis/rest/services/encdirect/${b}/MapServer/${lid}/query?where=1%3D1&outFields=*&outSR=4326&geometryPrecision=6&geometry=${box}&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects&orderByFields=${encodeURIComponent(oid)}&resultOffset=${o}&resultRecordCount=${kind === 'land' ? 250 : 1000}&f=json`;
          let j; for (let t = 0; t < 5; t++) { try { req++; j = await (await fetch(u, {signal: AbortSignal.timeout(90000)})).json(); if (j.features) break; } catch (x) { j = {err: x.message}; } await sleep(2000 + t * 3000); }
          if (!j.features) { fail++; console.log(b, kind, box, 'FAIL', JSON.stringify(j).slice(0, 160)); break; }
          for (const f of j.features) { if (!f.geometry || seen.has(f.attributes[oid])) continue; const g = f.geometry.rings || f.geometry.paths; if (!g) continue; seen.set(f.attributes[oid], {c: f.attributes.DSNM, a: kind === 'cov' ? f.attributes.CATCOV : kind.startsWith('slc') ? [f.attributes.CATSLC, f.attributes.WATLEV] : undefined, r: g.map(flat)}); }
          if (!j.exceededTransferLimit || !j.features.length) break; o += j.features.length; } }
      B[kind] = [...seen.values()]; console.log(b, kind, B[kind].length, 'features,', B[kind].reduce((a, f) => a + f.r.reduce((x, r) => x + r.length / 2, 0), 0), 'points | requests so far', req); } }
  fs.writeFileSync(__dirname + '/raw/' + id + '.json', JSON.stringify(out)); console.log('done', id, 'requests', req, 'failed boxes', fail); })();
