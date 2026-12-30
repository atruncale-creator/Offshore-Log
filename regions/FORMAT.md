# Region file format (written by the app agent; data agents: follow this exactly)

Two files per region, plus your meta file:

- `regions/<id>.json`       marks
- `regions/<id>-coast.json` and the folder `regions/<id>-coast/`: shoreline. Built for all six regions by the map rendering agent from NOAA chart land (see the coast section below). Data agents do not build these; a data agent's own TIGER coast file would be overwritten.
- `regions/<id>.meta.json`  name, box, counts, byte sizes, sources, suggested sectors `[{id,name,box:[s,w,n,e]}]`

Region ids: `newengland`, `nynj`, `midatl`, `carolinas`, `gafl`, `flgulf`.

## Which region a point belongs to (authoritative; every mark goes in exactly one region)

```js
const lin = (pts, x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0] || i === pts.length - 1) { const [a, b] = pts[i - 1], [c, d] = pts[i]; return b + (d - b) * (x - a) / (c - a); } };
const bay = la => lin([[38.8, -75.03], [39.1, -75.25], [39.3, -75.42], [39.5, -75.55]], la);   // middle of Delaware Bay: longitude for a latitude
const sound = lo => lin([[-73.7, 40.95], [-72.3, 41.17], [-71.85, 41.22]], lo);               // middle of Long Island Sound: latitude for a longitude
function regionOf(la, lo) {
  if (la < 32.03) return lo < -81.9 || (la < 27 && lo < -80.9) || (la < 25.35 && lo < -80.2) ? 'flgulf' : 'gafl';
  if (la < 36.55) return 'carolinas';
  if (la < 38.8) return 'midatl';
  if ((la < 39.5 && lo < bay(la)) || (la < 39.75 && lo < -75.6)) return 'midatl';  // Delaware side of Delaware Bay, upper Chesapeake
  if (lo < -73.7) return 'nynj';
  if (lo < -71.85) return la < sound(lo) ? 'nynj' : 'newengland';
  return 'newengland';
}
```

Drop anything your sources return that `regionOf` puts in another region. A reef site, lane or ground outline goes by its middle point.

**midatl agent:** the existing Northeast files reach south to 38.5 N, so some existing marks fall in your region. The NOAA-chart ones (wrecks, rocks, lanes, chart-named grounds, buoys) you will rebuild from the same sources. The ones you cannot rebuild (New Jersey's reef list and fishing-grounds survey south of 38.8 N) are in `regions/_handover-midatl.json` in this same format once the app agent's build has run: merge them into `midatl.json` (keys `reefs`, `grounds`, `named`).

## `regions/<id>.json`

```json
{"id":"midatl","v":1,"box":[s,w,n,e],
 "wrecks":[], "rocks":{"c":[],"n":[]}, "reefs":{"types":[],"str":[""],"sites":[]},
 "places":[], "grounds":[], "named":[], "buoys":[], "lanes":{"kinds":[],"g":[]}}
```

Every key present; empty where you have nothing. Never invent a value: 0 or null where the source gives none, as below. Numbers, not strings, for coordinates. Decimal degrees, west negative.

- **wrecks** (as `wrecks.js`): `[lat, lon, leastDepthFt|0, name|0, sourceYear*10 + class]`. Class: 1 found by survey, 2 measured depth recorded, 3 shows above water, 4 no depth and no survey, 5 reported. Include all classes; the app lists only 1 to 3. Records within 200 m are one wreck. Example: `[44.94462,-66.91584,0,0,20013]`
- **rocks** (as `rocks.js`, object): keep only classes 1 to 3; leave out piles, stakes, markers, pipes, cribs, snags and anything within 100 m of a state artificial-reef piece.
  - `c`: tenth-degree squares `[floor(lat*10), floor(lon*10), [dLat, dLon, code, …]]`, three numbers a feature: steps of 0.00001° north and east of the square's SW corner, then `depthFt*16 + (class-1)*4 + kind`. Kind: 0 rock, 1 obstruction, 2 foul ground, 3 fish haven not in a state reef list. Example square: `[449,-672,[248,3153,8,270,2820,8]]`
  - `n`: named ones `[lat, lon, name, kind]`, same position as in `c` to 0.00001°. Example: `[44.0077,-69.08522,"Channel Rock",0]`
- **reefs** (object, self-contained; the app re-numbers when it joins regions): `types` list of deployment types; `str` list of strings with `""` at place 0; `sites` list. Two site shapes, use whichever your source supports:
  - with an outline (as `reefs.js`, New Jersey): `{"n":"Ocean City","u":"https://…pdf or omit","la0":39.156,"lo0":-74.583,"ring":[lat,lon,lat,lon,…closed],"p":[…]}`
  - deployments only (as `gulf-reefs.js`, Florida FWC; deployments within 500 m are one site): `{"n":"Artificial reef (2), Monroe County","l":"label or ''","src":"who published it","la0":24.419,"lo0":-82.041,"ring":[],"p":[…],"d":[…]}`
  - `p`: 7 numbers a deployment: `dLat, dLon` (0.00001° steps from la0, lo0), type (place in `types`), year placed (0 unknown), name (place in `str`, 0 none), material (place in `str`, 0 none), vessel length ft (0 none). `d` (optional): 3 a deployment: depth ft, relief ft, source's accuracy code; 0 where none.
- **places**: passes, inlets, cuts, entrances: `[lat, lon, name]`. Example: `[30.3879,-86.5121,"East Pass"]`
- **grounds** (as `grounds.js`): `[lat, lon, name, fish]`; fish is -1 for a ground named on a NOAA chart (banks, shoals, ledges, lumps, holes, canyons, at the middle of the charted outline), or a sum of 1 tuna, 2 sharks, 4 billfish, 8 bonito and albacore, 16 bluefish when a government survey lists them. Example: `[30.3147,-87.2963,"Middle Ground",-1]`
- **named**: extra names for search only, `[lat, lon, name, 0|1]` (1 = a wreck name from a NOAA chart). Usually empty.
- **buoys** (as `buoys.js`): `[id, lat, lon, name, [firstYear,lastYear]|0, months|0]`; months is 12 entries of `[avgWindKt, avgDailyMaxWindKt, commonDir 0..7 (0 N, clockwise; -1 unknown), pctOfReadings, avgDailyMaxWaveFt, avgWaterF, coolestMonthAvgF, warmestMonthAvgF]`, null where not measured, or 0 for a month without enough readings. Build script: scratchpad `gulf/` (buoys).
- **lanes** (as `lanes.js`, object): `kinds` list; `g` list of `[kind (place in kinds), name|0, [lat,lon,lat,lon,…]]`. Use these kind names where they apply: "Shipping lane", "Separation zone between shipping lanes", "Precautionary area, ships cross here", "Safety fairway", "Two-way shipping route", "Anchorage", "Dumping ground", "Military firing danger area", "Power cable area".

## `regions/<id>-coast.json` and `regions/<id>-coast/` (format v2, 29 Dec: built by the map rendering agent, NOT by data agents)

**Data agents: do not build coast files any more.** The TIGER files made with the old `coast/` scripts are replaced. All six regions are built the same way by two scripts in the scratchpad folder `mapr/`:

```
cd regions/build
node mapr_enc_get.js <id>       # downloads NOAA ENC Direct land for the region's box into regions/build/raw/<id>.json (5 to 20 minutes; make the raw folder first, and never commit or deploy it)
node mapr_coast_build.js <id>   # writes regions/<id>-coast.json and the folder regions/<id>-coast/
```

To add a region, add its box to `BOX` in `mapr_enc_get.js`, run both, and give it a `cv` of 2 or more in `REGIONS` in app.js. Raise `cv` whenever the files are rebuilt.

Source: NOAA Office of Coast Survey, ENC Direct to GIS (the electronic navigational charts; public domain). Land areas, chart coverage, lakes, rivers, canals and shoreline constructions (jetties, breakwaters, piers) at four chart scales, called bands: 2 general, 3 coastal, 4 approach, 5 harbour.

`regions/<id>-coast.json`:
`{"v":2,"src":"…","o":[lon0,lat0],"lv":[{"t":0.125,"s":3500,"ch":8,"c":["bx_by",…]},{"t":0.5,"s":700,"d":{…}},{"t":2,"s":150,"d":{…}}]}`

- `lv`: three levels, closest first. `t` is the square size in degrees, `s` the zoom (screen points per degree) from which the level is used. Top band per level: 5, 4, 3.
- `d`: squares by `"tx_ty"` (counted from `o` in steps of `t`). The closest level has no `d`: its squares are in block files `regions/<id>-coast/<bx>_<by>.json` = `{"d":{…}}`, one block per `ch` × `ch` squares (one degree), listed in `c`.
- A square is a list of groups, widest chart first: `[band, cover, land, kinds, water?, lines?]`.
  - `cover`: `1` when this band's charts cover the whole square (no wider band is then stored), else rings of the covered part. The app wipes this area clean before drawing the group, so a wider chart never shows through a closer chart's water.
  - `land`: rings; `kinds`: for each ring, pairs `[firstPoint, kind]`: 1 shore (gets a coastline), 2 not shore (the side of a square or the edge of a chart).
  - `water`: rings of lakes, rivers and canals charted on top of land. `lines`: jetties, breakwaters and piers charted as lines.
  - All rings and lines are whole numbers, steps of 0.00001° from the previous point, the first from the square's SW corner. Rings are filled with the non-zero rule.

## Handover files (built 29 Dec by the app agent's split of the existing data)

- `_handover-midatl.json`: 96 wrecks, 26 grounds, 8 search names, 5 buoys, 49 rocks, 14 lanes from the old Northeast files that fall in midatl. Rebuild the NOAA ones from source for the whole region; take the New Jersey survey grounds (fish value not -1) and `named` entries from here.
- `_handover-gafl.json`: 3 buoys and 152 rocks (St Johns River and Jacksonville area) from the old Gulf files that fall in gafl. Rebuild from the same NOAA sources; this file is only so you can check nothing went missing.
- Existing regions for reference and as worked examples: `newengland.json`, `nynj.json`, `flgulf.json`.

## Region gaps pass (29 Dec, region gaps agent): what changed in the data, with sources

No format was changed. Details, counts, rules and sources are in each region's `.meta.json` (new for `newengland`, `nynj`, `flgulf`; keys `sectorsMeasured`, `sectorsNote` and, for `gafl`, `regionGaps` added to the other three).

- `newengland.json` v2: `places` 0 to 111 (USGS place names 101, NOAA chart names 10); 5 Massachusetts reef sites (position and name only, Massachusetts Division of Marine Fisheries).
- `nynj.json` v2: `places` 0 to 62 (USGS 52, NOAA 10); 16 New York reef sites with outline (`ring`) and 321 pieces (New York State DEC, Division of Marine Resources); 3 grounds dropped that sat on land.
- `flgulf.json` v2: `lanes` 0 to 91 areas (NOAA coastal-scale charts: 35 safety fairways, 9 anchorages, 30 dumping grounds, 17 military firing danger areas).
- `gafl.json` v2: the 30 Georgia offshore reef sites now carry Georgia DNR's permitted area as `ring` (they had `ring: []`), and the extra key `x_reef_outlines` is gone. `x_livebottom` and `x_livebottom_areas` are still there and still not drawn. Ground "Rocky Reef" (Lake Okeechobee) dropped.
- A reef site that has both `ring` and `src` is worded from `src`, like a site with no ring; the app needed no change for that.
- Sectors (offline depth areas) are defined in `SECTORS` in `app.js`, not in these files. The 13 boxes suggested in the three meta files were added there unchanged and measured (`sectorsMeasured`).
- Fetched 29 December 2026. Build scripts are in the session scratch folder `gp/` (`gp_passes.js`, `gp_build.js`, `gp_merge.js`) and will not survive a restart; the rules they apply are written out in the meta files.
