/* Builds stations.js: the tide stations and weather stations the app looks up by distance, for the Atlantic and Gulf coasts.
   Sources (US government, public domain):
     NOAA CO-OPS tide prediction stations  https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations.json?type=tidepredictions
     NOAA NDBC active stations             https://www.ndbc.noaa.gov/activestations.xml
   Run:  node regions/build/pw2_stations.js <coops.json> <activestations.xml>   (download the two files first; nothing is fetched here)
   Output: stations.js beside index.html.  tide: [id, name, lat, lon]   met: [id, lat, lon, 1 if a buoy else 0]
   Only stations with a weather sensor (met="y") are kept in met. Positions are kept to 3 decimals (about 100 m). */
const fs = require('fs'), path = require('path');
const [coops, ndbc] = process.argv.slice(2); if (!coops || !ndbc) { console.error('give the two downloaded files'); process.exit(1); }
const BOX = {s: 24, n: 46, w: -98, e: -66}, inb = (la, lo) => la >= BOX.s && la <= BOX.n && lo >= BOX.w && lo <= BOX.e, r3 = v => Math.round(v * 1000) / 1000;
const tide = JSON.parse(fs.readFileSync(coops, 'utf8')).stations.filter(s => inb(s.lat, s.lng) && /^\d{7}$/.test(s.id)).map(s => [s.id, String(s.name).replace(/\s+/g, ' ').trim(), r3(s.lat), r3(s.lng)]).sort((a, b) => a[0] < b[0] ? -1 : 1);
const met = [...fs.readFileSync(ndbc, 'utf8').matchAll(/<station ([^>]*)\/>/g)].map(m => Object.fromEntries([...m[1].matchAll(/(\w+)="([^"]*)"/g)].map(x => [x[1], x[2]]))).filter(s => s.met === 'y' && inb(+s.lat, +s.lon)).map(s => [s.id.toUpperCase(), r3(+s.lat), r3(+s.lon), s.type === 'buoy' ? 1 : 0]).sort((a, b) => a[0] < b[0] ? -1 : 1);
const out = '/* Built by regions/build/pw2_stations.js from NOAA CO-OPS and NDBC station lists. Do not edit by hand. */\nwindow.STN=' + JSON.stringify({made: new Date().toISOString().slice(0, 10), tide, met}) + ';\n';
fs.writeFileSync(path.join(__dirname, '..', '..', 'stations.js'), out);
console.log('tide', tide.length, 'met', met.length, 'bytes', out.length);
