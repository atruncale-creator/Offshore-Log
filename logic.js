/* Pure logic: words to fields, stops, flags, filters. No screen code, so it can be tested in Node. */
(function (root) {
'use strict';
const L = {};

/* ---------- numbers and small helpers ---------- */
const UNITS = {zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19};
const TENS = {twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
L.digits = function (s) {
  s = s.toLowerCase().replace(/[’]/g, "'").replace(/(\d),(\d{3})/g, '$1$2').replace(/½/g, '.5').replace(/\bhalf (?:a )?dozen\b/g, '6').replace(/\b(?:a|one) dozen\b/g, '12').replace(/\btwo dozen\b/g, '24').replace(/(\d)c ?bass\b/g, '$1 sea bass').replace(/,\s*(?=tipped with\b)/g, ' ') /* the speech model hears "5 sea bass" as "5C bass" */
    .replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-/g, '$1 ');
  const tok = s.split(/(\s+|[,.;!?](?=\s|$))/), out = [];
  let cur = null, last = '', gap = '';
  const flush = () => { if (cur !== null) { out.push(String(cur)); cur = null; if (gap) out.push(gap); } gap = ''; };
  for (let i = 0; i < tok.length; i++) {
    const w = tok[i];
    if (!w) continue;
    if (/^\s+$/.test(w)) { if (cur !== null) gap = w; else out.push(w); continue; }
    if (w in TENS && (cur === null || last === 'h')) { cur = (cur || 0) + TENS[w]; last = 't'; gap = ''; continue; }
    if (w in TENS && last === 'u' && cur < 10) { cur = cur * 100 + TENS[w]; last = 't'; gap = ''; continue; } /* "one twenty" */
    if (w in UNITS && (cur === null || last === 'h' || (last === 't' && UNITS[w] < 10))) { cur = (cur || 0) + UNITS[w]; last = 'u'; gap = ''; continue; }
    if (w === 'hundred') { if (cur === null) { while (out.length && /^(\s+|a)$/.test(out[out.length - 1])) { const x = out.pop(); if (x === 'a') break; } cur = 1; if (out.length) out.push(' '); } cur *= 100; last = 'h'; gap = ''; continue; }
    if (w === 'and' && cur !== null && last === 'h') continue;
    flush(); out.push(w);
  }
  flush();
  return out.join('').replace(/(\d+) (?:and a half|and 1 half)/g, '$1.5').replace(/(\d+) point (\d+)/g, '$1.$2').replace(/(\d+) 1\/2/g, '$1.5').replace(/\s+/g, ' ').trim();
};
const N = m => m ? parseFloat(m) : null;
L.title = s => s.replace(/\b[a-z]/g, c => c.toUpperCase());
L.nm = function (a, b, c, d) { const r = Math.PI / 180, x = (d - b) * Math.cos((a + c) / 2 * r), y = c - a; return Math.sqrt(x * x + y * y) * 60; };
L.lev = function (a, b) {
  const p = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { let q = p[0]; p[0] = i; for (let j = 1; j <= b.length; j++) { const t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, q + (a[i - 1] === b[j - 1] ? 0 : 1)); q = t; } }
  return p[b.length];
};

/* ---------- vocabulary ---------- */
L.SPECIES = [
  ['Bluefin tuna', 'blue ?fins?(?: tunas?)?'], ['Yellowfin tuna', 'yellow ?fins?(?: tunas?)?'], ['Bigeye tuna', 'big ?eyes?(?: tunas?)?'],
  ['Longfin tuna', 'long ?fins?(?: tunas?)?|albacores?'], ['Skipjack', 'skip ?jacks?'], ['False albacore', 'false albacores?|albies?|little tunny'],
  ['Bonito', 'bonitos?'], ['Mahi', 'mahi(?:[- ]mahi)?s?|dorados?|dolphin ?fish'], ['Wahoo', 'wahoos?'], ['White marlin', 'white marlins?|whites'],
  ['Blue marlin', 'blue marlins?'], ['Sailfish', 'sail ?fish|sails'], ['Swordfish', 'sword ?fish|swords?'],
  ['Black sea bass', '(?:black )?(?:sea|see|c) ?bass|seabass'], ['Striped bass', 'striped bass|strip(?:er|per)s?|rock ?fish'], ['Tautog', 'tautogs?|black ?fish|togs?'],
  ['Summer flounder', 'flukes?|(?:summer )?flounders?'], ['Winter flounder', 'winter flounders?'], ['Scup', 'scup|porg(?:y|ies)'], ['Bluefish', 'blue ?fish|gator blues?'],
  ['Weakfish', 'weak ?fish'], ['Cod', 'cod ?(?:fish)?'], ['Pollock', 'pollocks?'], ['Haddock', 'haddocks?'], ['Tilefish', '(?:golden |blueline )?tile ?fish|tiles'],
  ['Triggerfish', 'trigger ?fish|triggers?'], ['Cobia', 'cobias?'], ['King mackerel', 'king mackerels?|king ?fish'], ['Spanish mackerel', 'spanish mackerels?'],
  ['Red snapper', 'red snappers?'], ['Grouper', 'groupers?'], ['Amberjack', 'amber ?jacks?|ajs?'], ['Mako', 'makos?'], ['Thresher', 'threshers?'], ['Shark', '(?:blue |sandbar |dusky |brown )?sharks?'], ['Sea robin', '(?:sea )?robins?'], ['Dogfish', 'dog ?fish|dogs'],
  ['Conger eel', 'congers?(?: eels?)?'], ['Eel', '(?:american )?eels?'], ['Ocean pout', 'ocean pouts?|eel ?pouts?'], ['Skate', 'skates?'], ['Ling', 'lings?|red hakes?'], ['Whiting', 'whitings?|silver hakes?'], ['Cunner', 'cunners?|bergalls?'], ['Croaker', 'croakers?'], ['Blowfish', 'blow ?fish|puffers?'], ['Sheepshead', 'sheeps ?heads?'], ['Black drum', 'black drums?'], ['Red drum', 'red drums?|red ?fish|bull reds?'],
  /* Florida and the Gulf */
  ['Snook', 'snooks?|robalos?'], ['Tarpon', 'tarpons?|silver kings?'], ['Spotted seatrout', '(?:spotted |speckled )?(?:sea ?)?trouts?|specks?'], ['Gag grouper', 'gags?(?: groupers?)?'], ['Red grouper', 'red groupers?'], ['Black grouper', 'black groupers?'],
  ['Goliath grouper', 'goliaths?(?: groupers?)?|jew ?fish'], ['Scamp', 'scamps?(?: groupers?)?'], ['Mangrove snapper', 'mangrove snappers?|gr[ae]y snappers?|mangroves|mangs?'], ['Lane snapper', 'lane snappers?'], ['Yellowtail snapper', 'yellow ?tails?(?: snappers?)?'],
  ['Mutton snapper', 'muttons?(?: snappers?)?'], ['Vermilion snapper', 'vermilions?(?: snappers?)?|bee ?liners?'], ['Hogfish', 'hog ?fish|hog snappers?'], ['Permit', 'permits?'], ['Pompano', 'pompanos?'], ['Tripletail', 'triple ?tails?'],
  ['Jack crevalle', 'jack crevalles?|crevalles?|jacks?'], ['Ladyfish', 'lady ?fish'], ['Blackfin tuna', 'black ?fins?(?: tunas?)?'], ['White grunt', '(?:white |key west )?grunts?'], ['Barracuda', 'barracudas?|cudas?'],
  ['Blacktip shark', 'black ?tips?(?: sharks?)?'], ['Bull shark', 'bull sharks?'], ['Southern flounder', 'southern flounders?'], ['Gulf flounder', 'gulf flounders?']
].map(([n, r]) => [n, new RegExp('\\b(?:' + r + ')\\b')]);
const LURE = 'jigs?|ballyhoo|bunker|squid|sand ?eels?|butterfish|spreader bar|side ?tracker|tracker bar|daisy chain|cedar plug|green machine|popper|stick ?bait|plug|trolling lure|ilander|islander|bucktail|gulp|teasers?|clams?|green crabs?|white leggers?|crabs?|mackerel|live bait|eels?|chunks?|spearing|feathers?|skirts?|spoon|mojo|swim ?shad|shad|soft plastic|rig|naked|mullet|minnows?|strip|tube|umbrella|pilchards?|pin ?fish|shrimps?|greenbacks?|thread ?fins?|white ?bait|sardines?|cigar minnows?|pog(?:y|ies)|fiddler crabs?|fiddlers?|popping corks?|paddle ?tails?|top ?water';
const lureRe = new RegExp('\\b(?:' + LURE + ')\\b');
const posRe = /\b(?:(?:port|starboard|left|right|center|centre)(?: side)?(?: (?:long|short|wide|far|deep|inside|outside|flat|corner))?(?: ?(?:rigger|tracker|outrigger|flat ?line|corner|line|rod|bar))?|(?:long|short|wide|far) (?:rigger|tracker|outrigger|corner)|shotgun|way ?way ?back|whiskey line|flat ?line|planer|down ?rigger|bow rod|stern rod)\b/;
L.MODES = {bottom: 'Bottom', troll: 'Troll', chunk: 'Chunk', jig: 'Jig', cast: 'Cast'};
L.TYPES = {start: 'Started fishing', leave: 'Left the spot', fish: 'Fish', update: 'Fish update', sighting: 'Sighting', report: 'Report', water: 'Water check', issue: 'Boat issue', note: 'Note'};
const DIRS = {north:'N', northeast:'NE', east:'E', southeast:'SE', south:'S', southwest:'SW', west:'W', northwest:'NW'};
const DIRRE = /\b(north ?east|north ?west|south ?east|south ?west|north|south|east|west)\b/;

/* More species, in a block of their own: fish of the north, sharks and rays, and seafood that is not fish. A name already in the list above is left alone. */
[['Mackerel', '(?:atlantic |boston |tinker |chub )?mackerels?'], ['Herring', '(?:atlantic |sea |blueback )?herrings?'], ['Menhaden', 'menhadens?|bunkers?|pogies|pogy'], ['Shad', '(?:american|hickory|white) shads?'], ['Butterfish', 'butter ?fish'], ['Mullet', 'mullets?'],
  ['Hake', '(?:white )?hakes?'], ['Cusk', 'cusks?'], ['Wolffish', 'wolf ?fish|ocean catfish'], ['Halibut', '(?:atlantic )?halibuts?'], ['Acadian redfish', 'acadian red ?fish|ocean perch'], ['Monkfish', 'monk ?fish|goose ?fish'], ['Spot', 'spot ?fish|norfolk spots?'],
  ['Northern kingfish', 'northern king ?fish|king ?whitings?|sea mullets?'], ['White perch', 'white perch(?:es)?'], ['Smelt', 'smelts?'], ['Tomcod', 'tom ?cods?|frost ?fish'], ['Sculpin', 'sculpins?|sea ravens?'], ['Toadfish', '(?:oyster )?toad ?fish|oyster ?crackers?'],
  ['Lizardfish', 'lizard ?fish'], ['Needlefish', 'needle ?fish|hound ?fish'], ['Sturgeon', 'sturgeons?'], ['Blackfin tuna', 'black ?fins?(?: tunas?)?'], ['Spearfish', 'spear ?fish'],
  ['Blacktip shark', 'black ?tips?(?: sharks?)?'], ['Spinner shark', 'spinner sharks?'], ['Bull shark', 'bull sharks?'], ['Tiger shark', 'tiger sharks?'], ['Hammerhead', 'hammerheads?(?: sharks?)?'], ['Sand tiger', 'sand ?tigers?(?: sharks?)?'], ['Porbeagle', 'porbeagles?'],
  ['Nurse shark', 'nurse sharks?'], ['Lemon shark', 'lemon sharks?'], ['Bonnethead', 'bonnet ?heads?(?: sharks?)?'], ['Sharpnose shark', 'sharp ?nose(?:s| sharks?)?'], ['Ray', 'sting ?rays?|(?:cownose|butterfly|bat|manta|eagle|southern|bullnose) rays?|rays'],
  ['Lobster', '(?:american |maine |northern )?lobsters?'], ['Spiny lobster', 'spiny lobsters?|florida lobsters?|rock lobsters?'], ['Blue crab', 'blue ?claws?(?: crabs?)?|blue crabs?'], ['Stone crab', 'stone crabs?'], ['Jonah crab', 'jonah crabs?'], ['Rock crab', 'rock crabs?'], ['Crab', 'crabs?'],
  ['Squid', 'squids?|calamari'], ['Octopus', 'octopus(?:es)?|octopi'], ['Scallop', '(?:bay |sea )?scallops?'], ['Clam', '(?:hard |surf |soft[- ]?shell |razor |cherrystone |littleneck )?clams?|quahogs?'], ['Oyster', 'oysters?'], ['Mussel', 'mussels?'], ['Whelk', 'whelks?|scungilli'], ['Conch', 'conchs?|conches'], ['Shrimp', 'shrimps?|prawns?']
].forEach(([n, r]) => { if (!L.SPECIES.some(x => x[0] === n)) L.SPECIES.push([n, new RegExp('\\b(?:' + r + ')\\b')]); });
/* Many of these are bait far more often than a catch. After bait wording ("on a live eel", "drifting eels", "tog on green crab") or before a bait or lure word ("squid strip", "bunker spoon") they stay bait. The first group also gives way to any other fish named in the same breath. */
const BAITED = /\b(?:on|with|using|ate|took|drifting|drifted|trolling|trolled|slinging|live|rigged|sand|dead|fresh|green|fiddler|hermit|cut|salted|frozen|chunked|swim|rubber|soft)\s+(?:(?:a|an|the|some|live|rigged|whole|big|small|dead|fresh|cut|green|fiddler|salted|frozen|half|piece of|pieces of|strip of|strips of|chunk of|chunks of)\s+)*$/;
const BAITWORD = /^ (?:strips?|chunks?|bell(?:y|ies)|heads?|baits?|rigs?|pieces?|fillets?|bars?|chains?|spoons?|jigs?|skirts?|teasers?|lures?|fl(?:y|ies)|tipped)\b/, GEAR = /^ (?:pots?|traps?|buoys?|boats?|gear)\b/;
const BAIT1 = new Set(['Eel', 'Squid', 'Clam', 'Crab', 'Shrimp', 'Mussel', 'Menhaden', 'Herring', 'Mackerel', 'Butterfish', 'Mullet', 'Whelk', 'Conch', 'Pinfish', 'Pilchard', 'Ballyhoo']), BAIT2 = new Set(['Bonito', 'Skipjack', 'Bluefish', 'Shad', 'Smelt', 'Spot', 'Blue crab', 'Rock crab', 'Jonah crab', 'Ladyfish', 'Blue runner']);
L.species = function (s) {
  let best = null, low = null;
  for (const [n, r] of L.SPECIES) {
    const m = r.exec(s); if (!m) continue; const after = s.slice(m.index + m[0].length), b1 = BAIT1.has(n);
    if (GEAR.test(after) || ((b1 || BAIT2.has(n)) && (BAITED.test(s.slice(0, m.index)) || BAITWORD.test(after)))) continue;
    const c = {n, i: m.index, m: m[0]}, o = b1 ? low : best;
    if (!o || c.m.length > o.m.length || (c.m.length === o.m.length && c.i < o.i)) { if (b1) low = c; else best = c; }
  }
  return best || low;
};

/* ---------- words to a draft entry ---------- */
/* a count of fish with no species named: '5 fish', '3 more fish'. Never a size or weight ('19 inch fish', '2 pound fish'), never 'fish on', and never none */
const SOMEFISH = new RegExp('\\b([1-9]\\d*)(?: (?!pounds?\\b|lbs?\\b|inch|in\\b|ft\\b|feet\\b|foot\\b|degrees?\\b|fathoms?\\b|minutes?\\b|hours?\\b|miles?\\b)[a-z]+)? fish\\b(?! on\\b(?! (?:(?:a|an|the|some) )?(?:[a-z]+ )?(?:' + LURE + ')\\b))'); /* '5 fish on, lost 2' is five bites, not five fish landed; '5 fish on clams' is five fish */
/* a start that names its place straight after the start word: 'starting on the north barge', 'started at the Mohawk' */
const STARTAT = /^(?:(?:we(?:'re| are)|i'?m|just|now|ok(?:ay)?|all ?right) )*(?:start(?:ing|ed)?|begin(?:ning)?|began)(?: (?:up|out|off|here))? (?:on|at|over) (?:top of )?(?:the )?(?!(?:the|time|my|our|a|an|it|this|that|ebb|flood|incoming|outgoing|slack|high|low|tide|way|next|last|first|second)\b)[a-z_]/;
/* words that open with the bait and name no fish: 'on green crab 40 feet down', 'using clams'. 'rig' alone is left out: 'on the rig' is a place in the Gulf */
const BAITFIRST = new RegExp('^(?:(?:caught|got|had) (?:them|him|her|it|all|both) )?(?:on|using) (?:(?:a|an|the|some) )?(?:(?:green|white|pink|blue|black|purple|red|yellow|chartreuse|zucchini|gold|silver|pearl|rainbow|diamond|live|dead|rigged|chunk|butterfly|slow pitch|fresh|cut|whole|frozen|salted|big|small) ){0,3}(?!(?:rig|naked)\\b)(?:' + LURE + ')\\b');
/* where, said after the bait, is not part of the bait: 'green crab on the wreck' */
const BAITPLACE = / (?:on|at|over|off|near|by)(?: top of)? (?:the |a )?(?:canyon|wreck|reef|rock ?pile|rocks?|ledge|lump|ridge|edge|snags?|rubble|bottom|barge|pots?|drop ?off|hump|channel|inlet|jetty|bridge)\b.*$/;
L.parse = function (text) {
  const s = L.digits(text || ''), e = {};
  if (!s) return {type: 'note'};
  let m;
  const sp = L.species(s);
  const start = /\b(start(?:ing|ed)?|begin(?:ning)?|began|setting up|set up|anchor(?:ed|ing)|lines (?:are )?in|deploying)\b/.test(s) && (/\b(fish(?:ing)?|troll\w*|chunk\w*|jigging|casting|drift\w*|anchor\w*|lines|spread|drop\w*|bottom)\b/.test(s) || STARTAT.test(s)) && !/\b(engine|motor|won'?t start)\b/.test(s); /* 'starting on the north barge' names the place straight after the start word, so it is a start without the word fishing */
  const some = sp ? null : SOMEFISH.exec(s), baitFirst = BAITFIRST.test(s); /* '5 fish' with no species named is still a count of fish; 'on green crab 40 feet down' is a detail about a fish */
  const leave = /\b(leaving|pulling (?:the )?(?:anchor|hook)|done (?:here|fishing)|lines (?:out|up)|heading (?:home|in|back)|picking up|pick up and move|moving (?:off|spots|on)|on the move)\b/.test(s);
  const hooked = /\b(fish on|hooked? ?up|hooked|bites?|bit|knock ?down|strike|double header|on the (?:line|rod))\b/.test(s);
  const out = {
    lost: /\b(lost|broke (?:off|us|him|it)|break ?off|spit|spat|pulled (?:the )?hooks?|hook pulled|came off|come off|chafed|missed|short strikes?|got off|dropped)\b/.test(s),
    landed: /\b(landed|boated|gaffed|got (?:him|her|it)|in the (?:box|boat)|on deck|caught|kept|keepers?|decked|released|let (?:him|her|it) go|tagged|shorts)\b/.test(s)
  };
  const heard = /\b(heard|radio|vhf|reported|report(?:s|ing)?|buddy|another boat|other boat|guys? (?:next|on)|text(?:ed)? from)\b/.test(s);
  const saw = /\b(saw|seeing|seen|spotted|birds?|whales?|dolphins|porpoises?|turtles?|marking|marks|bait balls?|breaking fish|weed ?line|slick)\b/.test(s);

  if (start) e.type = 'start';
  else if (heard) e.type = 'report';
  else if (saw && !out.lost && !out.landed && !hooked && !/^\d/.test(s)) e.type = 'sighting';
  else if (sp || hooked) e.type = 'fish';
  else if (leave) e.type = 'leave';
  else if (/\b(engine|motor|alarm|overheat\w*|bilge|pump|leak\w*|fuel|batter\w*|electronics|steering|broken|not working|prop)\b/.test(s) && !out.lost) e.type = 'issue';
  else if (out.lost || out.landed || /^(?:he|she|it)(?:'s| is| was)\b.*\b(?:inch|pound|lb)/.test(s)) e.type = 'update';
  else if (some) e.type = 'fish'; /* a count of fish with no species: the species stays blank and Review asks for it */
  else if (baitFirst) e.type = 'update';
  else if (/\b(water|temp|current|visibility|color)\b/.test(s)) e.type = 'water';
  else e.type = 'note';

  /* shared readings */
  if ((m = /\bwater(?: temp(?:erature)?)?(?:'s| is| was| at| reads?| up to| down to)? (\d{2}(?:\.\d+)?)(?! ?(?:ft|feet|foot|fathoms?))/.exec(s) || /\b(\d{2}(?:\.\d+)?) ?(?:degrees?|°)(?: f)?(?: water)?/.exec(s) || /\btemp(?:erature)?(?:'s| is| was)? (\d{2}(?:\.\d+)?)/.exec(s))) e.waterTemp = N(m[1]);
  if ((m = /\b(cobalt|purple|clean blue|blue ?green|green|blue|dirty|murky|brown|clear|off ?color|stained|clean)(?: \w+)? water\b/.exec(s) || /\bwater(?:'s| is| was| looks?)(?: \w+)? (cobalt|clean blue|blue ?green|green|blue|dirty|murky|brown|clear|off ?color|stained|clean)\b/.exec(s))) e.clarity = m[1].replace('bluegreen', 'blue green');
  if ((m = /\b(\d+(?:\.\d+)?) ?fathoms?\b/.exec(s))) e.waterDepth = Math.round(N(m[1]) * 6);
  else if ((m = /\b(?:in|depth(?: is| of)?|bottom (?:is |at )) ?(?:about |around )?(\d{2,4}) ?(?:ft|feet|foot|')/.exec(s) || /\b(\d{2,4}) ?(?:ft|feet|foot) of water/.exec(s))) e.waterDepth = N(m[1]);
  if ((m = /\b(\d{1,3}) ?(?:ft|feet|foot|')(?: \w+)? (?:down|deep)\b/.exec(s) || /\bdown (\d{1,3}) ?(?:ft|feet|foot)?\b/.exec(s) || (e.type === 'fish' && /\bat (\d{1,3}) ?(?:ft|feet|foot)\b/.exec(s)))) e.depthCaught = N(m[1]);
  if ((m = /\b(canyon|wreck|reef|rock ?pile|ledge|lump|ridge|temp(?:erature)? break|color change|weed ?line|lobster pots?|high ?flyers?|shelf edge|edge|snags?|rubble)\b/.exec(s))) e.structure = m[1];

  if (e.type === 'start') {
    e.mode = /\b(troll\w*|spread)\b/.test(s) ? 'troll' : /\bchunk\w*/.test(s) ? 'chunk' : /\bjigging\b/.test(s) ? 'jig' : /\b(casting|popping|run and gun)\b/.test(s) ? 'cast' : 'bottom';
    if ((m = DIRRE.exec(s)) && e.mode === 'troll') e.heading = DIRS[m[1].replace(' ', '')];
    if ((m = /\b(\d{1,2})(?: |-)?(?:rods?|lines?)\b/.exec(s))) e.rods = N(m[1]);
    if ((m = /\bspread(?: with| of| is|,|:)?\s+(.{4,})$/.exec(s))) e.spread = m[1].replace(/^(?:with|of|is)\s+/, '');
    e.hold = /\banchor/.test(s) ? 'anchored' : /\bdrift/.test(s) ? 'drifting' : /\b(spot ?lock|trolling motor)\b/.test(s) ? 'spot lock' : null;
    if (e.mode !== 'troll' && (m = /\b(?:on|at|over)(?: top of)? (?:the )?(.+?)(?=,|;|\.(?:\s|$)| (?:in|at|with|and|water|depth) | in$|$)/.exec(s.replace(/\banchor(?:ed|ing) up\b/, 'anchored'))) && !/^(?:anchor|\d)/.test(m[1])) e.spot = L.title(m[1].trim());
    return clean(e);
  }
  if (e.type !== 'fish' && e.type !== 'update') return clean(e);

  if (sp) e.species = sp.n;
  /* counts: "12 keepers, 20 shorts, 3 lost" or "5 sea bass" */
  const k = /\b(\d+)(?: \w+)?(?: \w+)? ?keepers?\b/.exec(s) || /\bkept (\d+)\b/.exec(s) || /\b(\d+)(?! ?(?:inch|inches|in|feet|foot|ft|pounds?|lbs?|degrees?|fathoms?)\b)(?: [a-z]+){0,2} kept\b/.exec(s), /* also '3 kept' and '2 jonah crabs kept', but never a size: '26 inches kept' */ sh = /\b(\d+) (?:shorts?|throw ?backs?|undersized?)\b/.exec(s), rel = /\breleased (\d+)\b/.exec(s) || /\b(\d+) released\b/.exec(s);
  const lo = /\blost (\d+)(?! ?(?:lb|pound|inch|ft|feet))\b/.exec(s) || /\b(\d+)(?: more)? (?:lost|pulled hooks?|break ?offs?)\b/.exec(s);
  let c = null;
  if (sp) { const b = s.slice(0, sp.i).match(/(\d+)(?: (?!pound|lb|inch|ft|feet|degree)[a-z]+){0,2} ?$/); if (b) c = N(b[1]); }
  if (c === null && some && !saw && !heard && !/\blost \d+(?: [a-z]+)? fish\b/.test(s)) c = N(some[1]); /* '5 fish, 3 kept' keeps the 5. Fish seen or heard about are not counted, and 'lost 2 fish' is read as lost, as before */
  if (k || sh) { const kn = k ? N(k[1]) : null, rn = sh ? N(sh[1]) : 0; e.kept = kn === null ? 0 : kn; e.count = Math.max(c || 0, (kn || 0) + rn); }
  else if (c !== null) e.count = c;
  if (rel && c !== null) e.kept = Math.max(0, c - N(rel[1]));
  if (lo) { e.lost = N(lo[1]); if (e.count == null && !out.landed) e.count = 0; }
  else if (out.lost && !(k || sh)) { if (out.landed && c > 0) e.lost = 1; else { e.lost = c || 1; e.count = 0; } }
  if (e.count == null && out.landed) e.count = 1;
  if (e.kept == null && e.count === 1) { if (/\b(released|let (?:him|her|it) go|short|undersized?|tagged)\b/.test(s)) e.kept = 0; else if (/\b(kept|keeper|in the box|gaffed)\b/.test(s)) e.kept = 1; }
  /* 'two snook on live pilchards, released', 'released both': a plain release with no number and no word of any kept means none were kept */
  if (e.kept == null && e.count > 1 && /\breleased(?: (?:them all|all of them|them|both|all|em))?(?=\s*(?:$|[,.;]))/.test(s) && !/\b(kept|keepers?|in the box)\b/.test(s)) e.kept = 0;
  if (e.count === 0) e.kept = null;
  e.open = e.type === 'fish' && e.count == null && e.lost == null;

  /* sizes */
  const IN = '(?:inch(?:es)?|in\\b|")';
  if ((m = /\b(?:biggest|largest|longest|best)(?: \w+){0,3}? (\d{1,3}(?:\.\d+)?)(?! ?(?:lb|pound))/.exec(s))) e.sizeMax = N(m[1]);
  if ((m = /\bsmallest(?: \w+){0,3}? (\d{1,3}(?:\.\d+)?)(?! ?(?:lb|pound))/.exec(s))) e.sizeMin = N(m[1]);
  if (e.sizeMax == null && e.sizeMin == null) {
    if ((m = new RegExp('(\\d+(?:\\.\\d+)?) ?(?:to|-|through) ?(\\d+(?:\\.\\d+)?) ?' + IN).exec(s))) { e.sizeMin = N(m[1]); e.sizeMax = N(m[2]); }
    else if ((m = new RegExp('(\\d+(?:\\.\\d+)?)[ -]?' + IN).exec(s))) e.sizeMin = e.sizeMax = N(m[1]);
  }
  if ((m = /(\d+(?:\.\d+)?)[ -]?(?:pound(?:er|s)?|lbs?)\b(?! (?:leader|test|braid|mono|fluoro|class|line|top))/.exec(s))) e.weight = N(m[1]);
  if ((m = /(\d+)[ -]?(?:pound|lb) (leader|test|braid|mono|fluoro|class|line)/.exec(s))) e.gear = m[0];

  /* bait and rod position */
  const pm = posRe.exec(s);
  if (pm) e.position = pm[0];
  const segs = s.split(/[,;]|\.(?:\s|$)| (?=biggest|smallest|largest|lost|released|kept)/);
  for (const g of segs) {
    let b = /\b(?:on|using|ate|with) (?:a |an |the )?(.+)$/.exec(g);
    if (b && lureRe.test(b[1]) && !(pm && b[1].trim() === pm[0])) { e.bait = b[1].replace(posRe, '').replace(/ (?:in|at|down) \d+.*$/, '').replace(/ \d+(?:\.\d+)? ?(?:ft|feet|foot|'|fathoms?)\b.*$/, '').replace(BAITPLACE, '').replace(/^(?:on|with|the|a) /, '').replace(/ (?:on|with|the)$/, '').trim(); break; }
  }
  if (!e.bait) for (const g of segs) { /* "on a live spot", "on bluefish chunks": a fish that is often bait, named straight after bait wording, is the bait even though it is not in the lure list. "with" needs "live", "dead" and the like, so "a sea bass with a bluefish" stays two fish */
    const b = /\b(on|using|ate|took|with) (?:a |an |the |some )?((?:(?:live|dead|fresh|cut|chunked|rigged|whole|frozen|salted) )*)(.+)$/.exec(g); if (!b || (b[1] === 'with' && !b[2])) continue;
    let hit = null; for (const [n, r] of L.SPECIES) { if (!BAIT1.has(n) && !BAIT2.has(n)) continue; const x = r.exec(b[3]); if (x && x.index === 0 && (!hit || x[0].length > hit.length)) hit = x[0]; }
    if (!hit && b[2]) { const x = /^spots?\b/.exec(b[3]); if (x) hit = x[0]; } /* "spot" alone is usually a place, so it is not a fish name by itself: after "live", "dead" or "cut" it is the bait fish */
    if (hit &&!(pm && b[3].trim() === pm[0])) { const tail = /^ (?:strips?|chunks?|bell(?:y|ies)|heads?|fillets?|pieces?)\b/.exec(b[3].slice(hit.length)); e.bait = (b[2] + hit + (tail ? tail[0] : '')).trim(); break; } }
  if (!e.bait) { const q = new RegExp('((?:(?:green|pink|blue|black|purple|white|zucchini|gold|silver|pearl|rainbow|diamond|live|dead|rigged|chunk|butterfly|slow pitch) )*(?:' + LURE + ')(?: tipped with \\w+)?)\\b').exec(pm ? s.replace(pm[0], ' | ') : s); if (q) e.bait = q[1]; }
  if (e.bait && e.species && (sp && sp.m.split(' ').includes(e.bait) || L.species(e.bait) && L.species(e.bait).m === e.bait && L.species(e.bait).n === e.species)) delete e.bait; /* the fish itself was taken for the bait: "caught an eel" */
  return clean(e);
};
function clean(e) { for (const k in e) if (e[k] === null || e[k] === undefined || e[k] === '' || e[k] === false) delete e[k]; return e; }

/* ---------- stops: built from the start and leave entries ---------- */
L.stops = function (trip, entries) {
  const es = entries.filter(e => e.tripId === trip.id && !e.deleted).sort((a, b) => a.t - b.t), out = [];
  const lastT = Math.max(trip.start, es.length ? es[es.length - 1].t : 0, trip.track && trip.track.length ? trip.track[trip.track.length - 1][0] : 0);
  for (const e of es) {
    const o = out[out.length - 1];
    if (e.type === 'start' || e.type === 'leave') { if (o && !o.end) { o.end = e.t; o.how = e.type === 'leave' ? 'said' : 'next'; } }
    if (e.type === 'start') out.push({entry: e, start: e.t, end: null, fish: []});
    else if (e.type === 'fish' && o && !(o.end && o.how === 'said')) o.fish.push(e);
    else if (e.type === 'fish' && o && o.how === 'said' && e.t - o.end < 9e5) o.fish.push(e);
  }
  for (const o of out) {
    if (o.how !== 'said' && o.entry.mode !== 'troll' && o.entry.mode !== 'cast' && o.entry.lat != null && trip.track) {
      const lastFish = o.fish.length ? o.fish[o.fish.length - 1].t : o.start;
      const off = trip.track.find(p => p[0] > lastFish && p[0] < (o.end || Infinity) && L.nm(p[1], p[2], o.entry.lat, o.entry.lon) > .4);
      if (off) { o.end = off[0]; o.how = 'moved'; }
    }
    if (!o.end) { o.end = trip.end || lastT; o.how = trip.end ? 'trip' : 'open'; }
    o.hours = Math.max(0, (o.end - o.start) / 36e5);
  }
  return out;
};
L.at = function (track, t) {
  if (!track || !track.length) return null;
  let i = track.findIndex(p => p[0] >= t);
  if (i < 0 || (i === 0 && track[0][0] - t > 6e5)) return i < 0 && t - track[track.length - 1][0] < 6e5 ? track[track.length - 1].slice(1, 3) : null;
  if (i === 0) return track[0].slice(1, 3);
  const a = track[i - 1], b = track[i], f = (t - a[0]) / (b[0] - a[0] || 1);
  if (b[0] - a[0] > 18e5) return null;
  return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
};

/* ---------- what still needs a person ---------- */
L.flags = function (e, ctx) {
  const f = [], miss = x => f.push(['missing', x]), bad = x => f.push(['conflict', x]), ask = x => f.push(['unsure', x]);
  if (e.lat == null) miss('No location');
  else if (e.acc > 200) ask('Rough location, within ' + Math.round(e.acc * 3.28) + ' ft');
  if (e.late) ask('Position is from ' + e.late + ' min later');
  if (!e.text && e.audio && !e.touched) { miss('Recording has no words yet'); return f; }
  if (e.type === 'fish') {
    if (!e.species) miss('Which species?');
    if (e.count == null && e.lost == null) miss('Landed or lost?');
    if (e.count > 0 && e.kept == null) miss('How many kept?');
    if (!e.bait) miss('Bait or lure?');
    if (e.kept > e.count) bad('Kept more than were landed');
    if (e.sizeMin > e.sizeMax) bad('Smallest is bigger than biggest');
    if (e.sizeMax > 0 && e.sizeMax < 4) ask('Size looks too small');
    if (e.count > 150) ask('That is a lot of fish');
    if (e.count > 0 && ctx && !ctx.inStop) ask('Not tied to a stop');
  }
  if (e.type === 'fish' && e.text) { const w = L.digits(e.text), a = L.species(w), b = a && L.species(w.replace(a.m, ' ')); if (b && b.n !== a.n && b.n !== e.species && !(e.bait || '').includes(b.m) && !e.touched) ask('Also mentions ' + b.n.toLowerCase() + '. Log it separately?'); }
  if (e.type === 'start') {
    if (!e.mode) miss('What kind of fishing?');
    if (e.mode === 'bottom' && !e.spot) miss('Which spot?');
    if (e.mode === 'bottom' && !e.hold) miss('Anchored or drifting?');
    if (e.mode === 'troll' && !e.spread) miss('What was on each rod?');
    if (ctx && ctx.near && e.spot && ctx.near.name.toLowerCase() !== e.spot.toLowerCase()) ask('You are on top of "' + ctx.near.name + '". Same spot?');
  }
  if (e.type === 'update' && !(ctx && ctx.target)) miss('Which fish is this about?');
  if (e.waterTemp != null && (e.waterTemp < 32 || e.waterTemp > 92)) bad('Water temp looks wrong');
  return f;
};
L.matchSpot = function (e, spots) {
  if (e.lat == null) return null;
  let b = null;
  for (const s of spots) { const d = L.nm(e.lat, e.lon, s.lat, s.lon); if (d < .25 && (!b || d < b.d)) b = {name: s.name, d}; }
  if (b && e.spot) { const x = e.spot.toLowerCase(), y = b.name.toLowerCase(); b.close = x === y || L.lev(x, y) <= Math.max(2, y.length * .35) || y.includes(x) || x.includes(y); }
  return b;
};

/* ---------- filters ---------- */
L.temp = e => e.waterTemp != null ? e.waterTemp : e.cond && e.cond.sat != null ? e.cond.sat : e.cond && e.cond.sst != null ? e.cond.sst : null; /* yours, then satellite, then the model */
const rng = (v, a, b) => (a == null && b == null) || (v != null && (a == null || v >= a) && (b == null || v <= b));
L.placeOk = function (e, f, mode) { /* applies to stops and fish alike */
  const d = new Date(e.t), c = e.cond || {};
  return (!f.months.length || f.months.includes(d.getMonth())) && (!f.year || d.getFullYear() === +f.year) && (!f.mode || mode === f.mode) &&
    rng(L.temp(e), f.t0, f.t1) && rng(c.wave, null, f.wave) && rng(c.wind, null, f.wind) && (!f.tide || L.tideStage(c.tide) === f.tide) && (!f.dir || (c.windDir != null && L.compass(c.windDir) === f.dir)) &&
    rng(e.waterDepth != null ? e.waterDepth : e.stopDepth, f.d0, f.d1);
};
L.fishOk = function (e, f) {
  const q = (f.q || '').toLowerCase().trim();
  return (f.spp && f.spp.length ? f.spp.includes(e.species) : !f.species || e.species === f.species) && (!f.result || (f.result === 'landed' ? e.count > 0 : f.result === 'kept' ? e.kept > 0 : e.lost > 0)) &&
    (!q || [e.bait, e.position, e.gear, e.structure, e.clarity, e.notes, e.text, e.spotName].join(' ').toLowerCase().includes(q));
};
L.weight = (e, f) => f.result === 'landed' ? e.count || 0 : f.result === 'kept' ? e.kept || 0 : f.result === 'lost' ? e.lost || 0 : (e.count || 0) + (e.lost || 0);
L.compass = d => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(((d % 360) + 360) % 360 / 45) % 8];

/* ---------- coordinates, times, moon, files ---------- */
L.ddm = function (v, lat) { const a = Math.abs(v); let d = Math.floor(a), m = ((a - d) * 60).toFixed(3); if (m === '60.000') { d++; m = '0.000'; } return d + '° ' + m.padStart(6, '0') + "' " + (lat ? (v < 0 ? 'S' : 'N') : (v < 0 ? 'W' : 'E')); };
L.coord = function (s, lat) {
  s = String(s || '').trim().toUpperCase(); if (!s) return null;
  const n = (s.match(/\d+(?:\.\d+)?/g) || []).map(Number); if (!n.length) return null;
  let v = n[0] + (n[1] || 0) / 60 + (n[2] || 0) / 3600;
  if (/^-|[SW]/.test(s)) v = -v; else if (!lat && !/E/.test(s) && v > 60) v = -v;
  return Math.abs(v) <= (lat ? 90 : 180) ? v : null;
};
L.moon = t => ['New', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full', 'Waning gibbous', 'Last quarter', 'Waning crescent'][Math.round((((t - 947182440000) / 864e5 % 29.530588 + 29.530588) % 29.530588) / 29.530588 * 8) % 8];
L.csv = function (rows) { return rows.map(r => r.map(v => { v = v == null ? '' : String(v); if (/^[=+@]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\r\n'); };
L.exifTime = function (buf) {
  try {
    const d = new DataView(buf); if (d.getUint16(0) !== 0xFFD8) return null;
    let p = 2;
    while (p < d.byteLength - 10) {
      const mk = d.getUint16(p), len = d.getUint16(p + 2);
      if (mk === 0xFFE1 && d.getUint32(p + 4) === 0x45786966) {
        const b = p + 10, le = d.getUint16(b) === 0x4949, u16 = o => d.getUint16(b + o, le), u32 = o => d.getUint32(b + o, le);
        const find = (ifd, tag) => { const n = u16(ifd); for (let i = 0; i < n; i++) if (u16(ifd + 2 + i * 12) === tag) return ifd + 2 + i * 12; return 0; };
        const x = find(u32(4), 0x8769), g = x && find(u32(x + 8), 0x9003); if (!g) return null;
        let s = ''; const o = u32(g + 8); for (let i = 0; i < 19; i++) s += String.fromCharCode(d.getUint8(b + o + i));
        const m = s.match(/(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/); return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() : null;
      }
      if ((mk & 0xFF00) !== 0xFF00) return null;
      p += 2 + len;
    }
  } catch (_) {}
  return null;
};

/* ---------- map layers: a reply of [time, lat, lon, value, value] rows to an even grid ---------- */
L.grid = function (tb) {
  const r = tb && tb.rows || [], up = (a, b) => a - b, la = [...new Set(r.map(x => x[1]))].sort(up), lo = [...new Set(r.map(x => x[2]))].sort(up), n = la.length, m = lo.length;
  if (n < 2 || m < 2) return null;
  const g = {la0: la[0], lo0: lo[0], dla: (la[n - 1] - la[0]) / (n - 1), dlo: (lo[m - 1] - lo[0]) / (m - 1), n, m, t: Date.parse(r[0][0]), a: new Float32Array(n * m).fill(NaN), b: r[0].length > 4 ? new Float32Array(n * m).fill(NaN) : null};
  for (const x of r) { const k = Math.round((x[1] - g.la0) / g.dla) * m + Math.round((x[2] - g.lo0) / g.dlo); if (x[3] != null && (!g.b || x[4] != null)) { g.a[k] = x[3]; if (g.b) g.b[k] = x[4]; } }
  return g;
};
/* The same grid from NOAA's compact answer (.dods): the bare numbers, about a sixteenth the size of the rows above, which matters on a cell signal. One measure; L.dodsAll gives a picture for each time in the answer (the chlorophyll pieces hold several days), L.dods the one picture of an answer with one time. Each number is 4 or 8 bytes, most significant first, after a short text heading that names them. Anything this does not recognise gives nothing, and the caller asks for the rows instead. Empty squares arrive as "not a number" or a huge stand-in value; both stay empty. */
L.dodsAll = function (buf) {
  const u = new Uint8Array(buf), mark = [68, 97, 116, 97, 58, 10]; let p = -1;
  for (let i = 0; i < Math.min(u.length - 6, 4000) && p < 0; i++) { let ok = true; for (let k = 0; k < 6; k++) if (u[i + k] !== mark[k]) { ok = false; break; } if (ok) p = i + 6; }
  if (p < 0) return null;
  let head = ''; for (let i = 0; i < p; i++) head += String.fromCharCode(u[i]);
  if (/Int16|Int32|UInt|Byte|String|Structure|Sequence/.test(head)) return null;
  const decl = []; head.replace(/(Float32|Float64)\s+(\w+)((?:\[\w+ = \d+\])+);/g, (_, type, name, dims) => { let n = 1; dims.replace(/= (\d+)/g, (_, d) => { n *= +d; }); decl.push({type, name, n}); });
  if (decl.length < 4) return null;
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength), out = {};
  for (const d of decl) { const w = d.type === 'Float32' ? 4 : 8; if (p + 8 + d.n * w > u.length || dv.getUint32(p) !== d.n || dv.getUint32(p + 4) !== d.n) return null; p += 8; const a = new Float64Array(d.n); for (let i = 0; i < d.n; i++) a[i] = w === 4 ? dv.getFloat32(p + i * 4) : dv.getFloat64(p + i * 8); p += d.n * w; if (!(d.name in out)) out[d.name] = a; }
  const v = out[decl[0].name], la = out.latitude, lo = out.longitude, t = out.time;
  if (!v || !la || !lo || !t || !t.length || la.length < 2 || lo.length < 2 || v.length !== t.length * la.length * lo.length) return null;
  const n = la.length, m = lo.length, flip = la[0] > la[n - 1], all = [];
  for (let k = 0; k < t.length; k++) { const g = {la0: flip ? la[n - 1] : la[0], lo0: lo[0], dla: Math.abs(la[n - 1] - la[0]) / (n - 1), dlo: (lo[m - 1] - lo[0]) / (m - 1), n, m, t: Math.round(t[k]) * 1000, a: new Float32Array(n * m).fill(NaN), b: null}, o = k * n * m; /* to the second, as the rows give it */
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = v[o + i * m + j]; if (x === x && Math.abs(x) < 9e5 && x !== -999 && x !== -9999 && x !== -32768 && x !== -32767) g.a[(flip ? n - 1 - i : i) * m + j] = x; }
    all.push(g); }
  return all;
};
/* one time only, as most callers ask */
L.dods = function (buf) { const l = L.dodsAll(buf); return l && l.length === 1 ? l[0] : null; };
L.gridAt = function (g, la, lo) { const i = Math.round((la - g.la0) / g.dla), j = Math.round((lo - g.lo0) / g.dlo), k = i * g.m + j; return i < 0 || j < 0 || i >= g.n || j >= g.m || g.a[k] !== g.a[k] ? null : g.b ? [g.a[k], g.b[k]] : g.a[k]; };

/* ---------- tide: hours before or after the nearest high or low water ---------- */
/* Reads hourly sea level at the entry's position. h is hours since that high or low, so minus means before it. */
L.tide = function (t, sea) {
  const h = sea && sea.hourly, v = h && h.sea_level_height_msl; if (!v || !h.time) return null;
  let b = null;
  for (let i = 1; i < v.length - 1; i++) {
    const a = v[i - 1], m = v[i], c = v[i + 1]; if (a == null || m == null || c == null) continue;
    const k = m > a && m >= c ? 'high' : m < a && m <= c ? 'low' : ''; if (!k) continue;
    const d = a - 2 * m + c, at = (h.time[i] + (d ? .5 * (a - c) / d : 0) * 3600) * 1000, gap = (t - at) / 36e5; /* a curve through three hours finds the turn between them */
    if (Math.abs(gap) < 7 && (!b || Math.abs(gap) < Math.abs(b.gap))) b = {k, gap, at};
  }
  return b ? {k: b.k, h: Math.round(b.gap * 10) / 10 || 0, at: Math.round(b.at)} : null;
};
L.turns = function (sea, from, n) { /* the next n highs and lows after a time, found the same way as L.tide */
  const h = sea && sea.hourly, v = h && h.sea_level_height_msl, out = []; if (!v || !h.time) return out;
  for (let i = 1; i < v.length - 1 && out.length < n; i++) {
    const a = v[i - 1], m = v[i], c = v[i + 1]; if (a == null || m == null || c == null) continue;
    const k = m > a && m >= c ? 'high' : m < a && m <= c ? 'low' : ''; if (!k) continue;
    const d = a - 2 * m + c, at = Math.round((h.time[i] + (d ? .5 * (a - c) / d : 0) * 3600) * 1000); if (at > from) out.push({k, at});
  }
  return out;
};
/* A typed latitude or longitude to a number: 40 06.150 N, 40° 6.15', -74.031, 74 01.86 W. No letter or minus sign means north or west. Nothing is guessed from a value that does not fit. */
L.coord = function (s, lat) {
  s = String(s == null ? '' : s).toUpperCase().replace(/[\u2018\u2019\u2032\u00B4`]/g, "'").replace(/[\u201C\u201D\u2033]/g, '"').replace(/[\u00BA\u02DA]|DEG(REES)?/g, '°').replace(/MIN(UTES)?/g, "'").replace(/[\u2212\u2013\u2014]/g, '-').replace(/NORTH|SOUTH|EAST|WEST/g, m => m[0]).replace(/^(\d{1,3})\.(\d{1,2}\.\d+)$/, '$1 $2').trim(); /* a phone keyboard turns ' and " into curly marks and - into a long dash; a plotter may show 41.45.123 for 41° 45.123' */ if (/[^0-9NSEW.,°'"\s\-]/.test(s) || (lat ? /[EW]/ : /[NS]/).test(s)) return null;
  const p = s.replace(/,/g, '.').match(/\d+(?:\.\d+)?/g); if (!p || p.length > 3 || (p[1] && +p[1] >= 60) || (p[2] && +p[2] >= 60) || (p.length > 1 && /\./.test(p[0]))) return null;
  const v = +p[0] + (p[1] ? +p[1] / 60 : 0) + (p[2] ? +p[2] / 3600 : 0); if (v > (lat ? 90 : 180)) return null;
  return /^-/.test(s) || /[SW]/.test(s) ? -v : /[NE]/.test(s) ? v : lat ? v : -v;
};
/* Both halves typed or pasted into one box: "41 40.5 N, 69 55.2 W", "41.675, -69.92", "41.675 -69.92", "41 40.5 N 69 55.2 W". Gives [latitude, longitude], or nothing if it does not read cleanly as exactly that. */
L.pair = function (s) {
  s = String(s == null ? '' : s).trim(); const tries = [s.split(/\s*[;\/|]\s*/), s.split(/\s*,\s+|\s*,(?=\s*-)/), s.split(/,/), (s.match(/^(.*?[NSns](?:orth|outh)?)\s*,?\s*(.+)$/) || []).slice(1), (s.match(/^(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)$/) || []).slice(1)];
  for (const t of tries) if (t.length === 2) { const la = L.coord(t[0], 1), lo = L.coord(t[1], 0); if (la != null && lo != null) return [la, lo]; }
  return null;
};
/* Weather records to what is usual in each month of the year. air and sea: Open-Meteo daily replies over several years. sst: NOAA monthly satellite averages as an ERDDAP table. Gives 12 months, each {wind, peak, dir, dirPct, wave, temp, tLo, tHi}, null where the records have nothing, and the years each kind covers. Nothing is filled in or smoothed. */
L.clim = function (air, sea, sst) {
  const M = Array.from({length: 12}, () => ({w: [], x: [], d: Array(8).fill(0), h: [], t: []})), span = {}, mo = s => +String(s).slice(5, 7) - 1, yr = (k, s) => { const y = +String(s).slice(0, 4); span[k] = span[k] ? [Math.min(span[k][0], y), Math.max(span[k][1], y)] : [y, y]; };
  const a = air && air.daily, b = sea && sea.daily, r1 = v => Math.round(v * 10) / 10, avg = v => v.length ? r1(v.reduce((p, q) => p + q, 0) / v.length) : null;
  if (a && a.time) a.time.forEach((d, i) => { const m = M[mo(d)], w = a.wind_speed_10m_mean && a.wind_speed_10m_mean[i], x = a.wind_speed_10m_max && a.wind_speed_10m_max[i], q = a.wind_direction_10m_dominant && a.wind_direction_10m_dominant[i]; if (w != null) { m.w.push(w); yr('air', d); } if (x != null) m.x.push(x); if (q != null) m.d[Math.round(((q % 360) + 360) % 360 / 45) % 8]++; });
  if (b && b.time) b.time.forEach((d, i) => { const h = b.wave_height_max && b.wave_height_max[i]; if (h != null) { M[mo(d)].h.push(h * 3.28084); yr('sea', d); } });
  if (sst && sst.table) for (const r of sst.table.rows) if (r[3] != null) { M[mo(r[0])].t.push(r[3] * 1.8 + 32); yr('sst', r[0]); }
  return {span, months: M.map(m => { const n = m.d.reduce((p, q) => p + q, 0), top = n ? m.d.indexOf(Math.max(...m.d)) : -1; return {wind: avg(m.w), peak: avg(m.x), dir: top < 0 ? null : ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][top], dirPct: top < 0 ? null : Math.round(m.d[top] / n * 100), wave: avg(m.h), temp: avg(m.t), tLo: m.t.length ? r1(Math.min(...m.t)) : null, tHi: m.t.length ? r1(Math.max(...m.t)) : null}; })};
};
L.tideText = d => !d ? '' : d.h ? Math.abs(d.h) + ' h ' + (d.h < 0 ? 'before ' : 'after ') + d.k + ' tide' : 'at ' + d.k + ' tide';
L.TIDES = {high: 'Around high', falling: 'Falling', low: 'Around low', rising: 'Rising'};
L.tideStage = d => !d ? '' : Math.abs(d.h) <= 1 ? d.k : (d.k === 'high') === (d.h > 0) ? 'falling' : 'rising';

/* ---------- past conditions from NOAA's own stations and records ---------- */
/* Entries up to WXEDGE days old get the weather service's models. Older ones, and any the service could not answer, are filled from NOAA: tide from the nearest tide station, measured wind, waves, air and water from a buoy or shore station within METNM miles, and where no station is near, NOAA's blended sea winds and wave model for open water. Each value says where it came from (cond.src). Nothing is estimated across land, and a value no source has stays empty. */
L.WXEDGE = 85; L.TIDENM = 30; L.METNM = 20;
/* Inside a bay, sound or river (L.sheltered) a station must be closer, so an ocean buoy outside the bay does not speak for it: wind, air and pressure from within BAYNM miles, waves and water temp from within BAYSEANM. No open-water model is used there. */
L.BAYNM = 10; L.BAYSEANM = 5;
/* stations of a list within max miles, nearest first. i is where the latitude sits in each row (longitude follows it). */
L.nearSt = (list, la, lo, max, i) => (list || []).map(s => ({s, nm: L.nm(la, lo, s[i], s[i + 1])})).filter(x => x.nm <= max).sort((a, b) => a.nm - b.nm);
/* Is this point inside a bay, sound or river? Tide stations stand on the shore, so water with stations all the way round it is enclosed; open water off a beach has them on one side only. Used to keep open-ocean wave figures out of sheltered water.
   offshore-37: the first rule (no half of the compass empty of stations within 15 miles) also caught open ocean wherever the coast bends round it: off Sandy Hook, Rockaway and Cape May out to 3 miles and more, and close in off Manasquan, Ocean City and Virginia Beach, so no waves showed there. Now the ring has to be tighter: no gap wider than 150 degrees among the stations within 8 miles (a bay a few miles across), or none wider than 110 degrees within 15 (a wide bay or sound). Checked against 66 open-beach points from New Hampshire to the Gulf (20 wrongly sheltered before, 4 now) and 24 bays and sounds (1 missed before, 2 now: Pamlico Sound and the Indian River, too wide or too thinly stationed for any ring). */
L.shelGap = function (la, lo, tide, R) {
  const b = (tide || []).filter(s => Math.abs(s[2] - la) < .3 && L.nm(la, lo, s[2], s[3]) <= R).map(s => (Math.atan2((s[3] - lo) * Math.cos(la * Math.PI / 180), s[2] - la) * 180 / Math.PI + 360) % 360).sort((x, y) => x - y);
  if (b.length < 3) return 360; let gap = b[0] + 360 - b[b.length - 1]; for (let i = 1; i < b.length; i++) gap = Math.max(gap, b[i] - b[i - 1]);
  return gap;
};
L.sheltered = (la, lo, tide) => L.shelGap(la, lo, tide, 8) < 150 || L.shelGap(la, lo, tide, 15) < 110;
/* NOAA's high and low water predictions (times in GMT) to [{k, at}] */
L.hilo = j => ((j && j.predictions) || []).map(p => ({k: p.type === 'H' ? 'high' : p.type === 'L' ? 'low' : '', at: Date.parse(String(p.t).replace(' ', 'T') + ':00Z')})).filter(p => p.k && p.at === p.at).sort((a, b) => a.at - b.at);
/* the same record L.tide gives, from a list of highs and lows: the nearest one within 7 hours */
L.tideHL = function (t, turns) { let b = null; for (const x of turns || []) { const gap = (t - x.at) / 36e5; if (Math.abs(gap) < 7 && (!b || Math.abs(gap) < Math.abs(b.gap))) b = {k: x.k, gap, at: x.at}; } return b ? {k: b.k, h: Math.round(b.gap * 10) / 10 || 0, at: b.at} : null; };
/* One station's readings around a time (an ERDDAP table of NOAA's buoy and shore station records) to the app's units. For each reading the row nearest the time is used, if it is within 45 minutes; a sensor that gave nothing gives nothing here. */
L.metAt = function (j, t) {
  const T = j && j.table; if (!T || !T.rows) return {}; const ix = n => T.columnNames.indexOf(n), ti = ix('time');
  const pick = n => { const c = ix(n); if (c < 0) return null; let b = null, bd = 27e5; for (const r of T.rows) { const d = Math.abs(Date.parse(r[ti]) - t); if (d <= bd && r[c] != null && r[c] === r[c]) { bd = d; b = r[c]; } } return b; };
  const r = (v, n) => v == null ? null : +v.toFixed(n || 0), kn = v => v == null ? null : v * 1.943844, o = {}, ws = pick('WSPD'), wv = pick('WVHT'), at = pick('ATMP'), pr = pick('BAR'), wt = pick('WTMP');
  if (ws != null) o.wind = {wind: r(kn(ws)), gust: r(kn(pick('GST'))), windDir: r(pick('WD'))};
  if (wv != null) o.wave = {wave: r(wv * 3.28084, 1), period: r(pick('DPD')), waveDir: r(pick('MWD'))};
  if (at != null) o.air = {air: r(at * 1.8 + 32)}; if (pr != null) o.press = {press: r(pr)}; if (wt != null) o.sst = {sst: r(wt * 1.8 + 32, 1)};
  return o;
};
/* wind as east and north parts in metres a second (NOAA blended sea winds) to knots and the direction it blows from */
L.uvWind = (u, v) => u == null || v == null || u !== u || v !== v ? null : {wind: Math.round(Math.sqrt(u * u + v * v) * 1.943844), gust: null, windDir: Math.round((Math.atan2(-u, -v) * 180 / Math.PI + 360) % 360) % 360};
/* the one row of a single-point ERDDAP grid answer, as {column: value}; null when the square has no value (land) */
L.cell = function (j) { const T = j && j.table; if (!T || !T.rows || !T.rows[0]) return null; const o = {}; T.columnNames.forEach((n, i) => { o[n] = T.rows[0][i]; }); return o; };
/* where a value came from, in plain words. s is one entry of cond.src. */
L.srcText = function (s) {
  if (!s) return ''; const far = s.nm == null ? '' : ', ' + (s.nm < 1 ? 'under 1 nm' : Math.round(s.nm) + ' nm') + ' away';
  return s.k === 'st' ? 'measured at ' + (s.b ? 'buoy ' : 'station ') + s.id + far : s.k === 'co' ? 'NOAA tide station ' + (s.n || s.id) + far : s.k === 'om' ? 'model estimate (Open-Meteo)' : s.k === 'bsw' ? 'model estimate for open water (NOAA blended sea winds)' : s.k === 'ww3' ? 'model estimate for open water (NOAA wave model)' : '';
};

/* ---------- weather replies to one plain record ---------- */
L.cond = function (t, wx, sea) {
  const pick = (j, k) => { if (!j || !j.hourly || !j.hourly[k]) return null; let b = null, bd = 54e5; j.hourly.time.forEach((x, i) => { const d = Math.abs(x * 1000 - t); if (d < bd && j.hourly[k][i] != null) { bd = d; b = j.hourly[k][i]; } }); return b; };
  const r = (v, n) => v == null ? null : +v.toFixed(n || 0), ft = v => v == null ? null : v * 3.28084, F = v => v == null ? null : v * 1.8 + 32, kn = v => v == null ? null : v / 1.852;
  return {air: r(F(pick(wx, 'temperature_2m'))), wind: r(kn(pick(wx, 'wind_speed_10m'))), gust: r(kn(pick(wx, 'wind_gusts_10m'))), windDir: r(pick(wx, 'wind_direction_10m')), press: r(pick(wx, 'pressure_msl')), cloud: r(pick(wx, 'cloud_cover')),
    wave: r(ft(pick(sea, 'wave_height')), 1), period: r(pick(sea, 'wave_period')), waveDir: r(pick(sea, 'wave_direction')), sst: r(F(pick(sea, 'sea_surface_temperature')), 1), cur: r(kn(pick(sea, 'ocean_current_velocity')), 1), curDir: r(pick(sea, 'ocean_current_direction')), tide: L.tide(t, sea)};
};

/* ---------- made-up sample season ---------- */
L.sample = function () {
  let sd = 11; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, P = a => a[Math.floor(R() * a.length)], G = (m, s) => m + (R() + R() + R() - 1.5) * s;
  /* A made-up New Jersey year out of Manasquan. Every place is a public one: a state reef site or a ground named in the state's own fishing-grounds list, at the position the state gives. Summer is fluke, mahi and yellowfin; fall is striped bass, tautog and bluefin; triggerfish, bluefish and a shark or two turn up now and then. */
  const spots = {klon: ['Klondike', 40.1463, -73.9132, 70], ridge: ['Manasquan Ridge', 40.029, -73.9333, 60], axel: ['Axel Carlson Reef', 39.997, -74.011, 75], girt: ['Sea Girt Reef', 40.102, -73.96, 68], shark: ['Shark River Reef', 40.103, -73.697, 125], rocks: ['Shrewsbury Rocks', 40.3412, -73.9262, 35]};
  /* what each fish is caught on, by the way the boat was fishing ('' is any other way) */
  const bait = {
    'Summer flounder': ['white bucktail with gulp', 'bucktail tipped with a squid strip', 'killie and squid strip'],
    'Black sea bass': ['clam on a two hook rig', 'diamond jig tipped with squid', 'squid strip'],
    Tautog: ['green crab', 'white legger crab', 'green crab on a tog jig'],
    Triggerfish: ['small piece of clam', 'squid strip on a small hook'],
    Bluefish: {bottom: ['white bucktail with gulp', 'squid strip'], troll: ['bunker spoon', 'umbrella rig with shads'], cast: ['pencil plug', 'metal with a green tail'], '': ['diamond jig', 'bunker chunk', 'metal with a green tail']},
    'Striped bass': {troll: ['bunker spoon', 'mojo rig', 'umbrella rig with shads'], '': ['live eel', 'live bunker', 'soft plastic shad', 'pencil plug']},
    Mahi: {troll: ['naked ballyhoo', 'small feather', 'cedar plug'], '': ['small bucktail', 'squid chunk', 'live peanut bunker']},
    'Yellowfin tuna': {troll: ['green spreader bar', 'naked ballyhoo', 'cedar plug', 'black and purple skirt'], chunk: ['butterfish chunk', 'sardine chunk'], '': ['slow pitch jig', 'sand eel jig']},
    'Bluefin tuna': {troll: ['ballyhoo behind a blue and white skirt', 'green spreader bar', 'black and purple skirt'], '': ['sand eel jig', 'soft plastic sand eel', 'popper']},
    Mako: ['bluefish fillet under a balloon', 'whole mackerel'], Thresher: ['whole mackerel', 'bunker on the deep line']
  };
  const baits = (n, m) => { const b = bait[n]; return Array.isArray(b) ? b : b[m] || b['']; };
  /* a fish outside these lengths goes back */
  const win = {'Striped bass': [28, 31], 'Summer flounder': [18, 99], Tautog: [15, 99], 'Black sea bass': [13, 99], 'Yellowfin tuna': [27, 99], 'Bluefin tuna': [27, 73]};
  const pos = ['port long rigger', 'starboard long rigger', 'port wide tracker', 'starboard flat line', 'shotgun'];
  /* months (0 is January), mode, place, species: [name, size, hook rate, share lost, share let go], trip name, {j: how far the place wanders north and east, d: water depth, hold, along: a run up and down the beach, rad: how far a troll strays in miles, spread, rods} */
  const plan = [
    [[5, 6, 7], 'bottom', 'klon', [['Summer flounder', 18, 2.4, .2]], 0, {hold: 'drifting'}],
    [[5, 6, 7, 8], 'bottom', 'ridge', [['Summer flounder', 19, 2.2, .2], ['Bluefish', 22, .5, .2, .5]], 0, {hold: 'drifting'}],
    [[6, 7, 8], 'bottom', 'axel', [['Summer flounder', 18, 2.1, .2], ['Triggerfish', 14, .7, .15, .2], ['Black sea bass', 13, 2, .1]], 0, {hold: 'drifting'}],
    [[6, 7, 8], 'bottom', 'girt', [['Triggerfish', 14, .9, .15, .2], ['Black sea bass', 14, 2.2, .1]]],
    [[6, 7, 8], 'troll', [39.4275, -72.1915], [['Yellowfin tuna', 36, 1.0, .25], ['Mahi', 24, .8, .15, .1]], 'Hudson Canyon', {j: [.06, .08], d: 600}],
    [[7, 8], 'chunk', [39.4275, -72.1915], [['Yellowfin tuna', 38, 1.1, .2], ['Mahi', 22, .4, .1, .1]], 'Hudson Canyon overnight', {j: [.05, .06], d: 600}],
    [[6, 7, 8], 'jig', [39.775, -72.9583], [['Mahi', 22, 1.2, .15, .1], ['Yellowfin tuna', 33, .7, .3]], 'Chicken Canyon', {j: [.04, .05], d: 260}],
    [[5, 6, 8], 'chunk', [40.1189, -73.5996], [['Mako', 68, .4, .25, 1], ['Thresher', 84, .3, .25, .7], ['Bluefish', 28, .7, .2, .5]], 'Mud Hole', {j: [.02, .03], d: 180}],
    [[4, 5], 'jig', [39.7, -73.7917], [['Bluefish', 26, 1.1, .2, .5]], 'Barnegat Ridge', {j: [.02, .02], d: 75}],
    [[9, 10, 11], 'bottom', 'rocks', [['Tautog', 16, 3, .3]]],
    [[10, 11], 'bottom', 'girt', [['Tautog', 17, 3, .3]]],
    [[9, 10], 'bottom', 'shark', [['Black sea bass', 16, 2.4, .1], ['Bluefish', 24, .4, .2, .5]]],
    [[9, 10, 11], 'cast', [40.12, -73.99], [['Striped bass', 33, 1.6, .25, .4], ['Bluefish', 27, .4, .2, .5]], 'Sea Girt beach', {j: [.03, .004], d: 30}],
    [[10, 11], 'troll', [40.23, -73.955], [['Striped bass', 36, 1.3, .2, .4]], 'Off Elberon', {j: [.01, .003], d: 45, along: .05, spread: 'bunker spoons on the wire rods, mojos on the outside', rods: 4}],
    [[9, 10, 11], 'troll', [40.0283, -73.71], [['Bluefin tuna', 50, .8, .35, .5]], 'Little Italy', {j: [.03, .04], d: 150, rad: 4}],
    [[10, 11], 'jig', [40.1317, -73.575], [['Bluefin tuna', 46, .9, .3, .5]], 'Monster Ledge', {j: [.02, .03], d: 170}]
  ];
  const sst = [42, 40, 42, 47, 55, 65, 73, 76, 73, 65, 56, 48], items = [], blobs = [];
  for (const k in spots) items.push({id: 's-spot-' + k, kind: 'spot', name: spots[k][0], lat: spots[k][1], lon: spots[k][2], depth: spots[k][3], sample: 1, u: 1});
  let n = 0;
  const tide = t => { const p = t / 36e5 % 12.42, k = p < 3.105 || p >= 9.315 ? 'high' : 'low'; return {k, h: +(k === 'low' ? p - 6.21 : p < 6 ? p : p - 12.42).toFixed(1) || 0}; };
  const mk = (trip, t, lat, lon, o) => { const m = new Date(t).getMonth(), off = lon > -72.9 ? 2 : 0; const w = trip.wx; const e = Object.assign({id: 's-e-' + (n++), kind: 'entry', tripId: trip.id, t, lat, lon, acc: 6, status: 'approved', sample: 1, u: 1, cond: {air: Math.round(sst[m] + G(2, 6)), wind: Math.max(2, Math.round(w.wind + G(0, 3))), windDir: w.dir, wave: +Math.max(.5, w.wave + G(0, .6)).toFixed(1), period: w.per, press: w.press, sst: +(sst[m] + off + w.dt).toFixed(1), cur: +(R() * 1.2).toFixed(1), curDir: 200, tide: tide(t)}}, o); items.push(e); return e; };
  for (const y of [2024, 2025, 2026]) plan.forEach((p, pi) => { for (const mo of p[0]) for (let r = 0; r < 1 + (R() > .7); r++) {
    const day = new Date(y, mo, 2 + Math.floor(R() * 26), 5, 10 + Math.floor(R() * 40)).getTime();
    if (day > new Date(2026, 11, 15).getTime()) continue;
    const o = p[5] || {}, s = typeof p[2] === 'string' ? spots[p[2]] : null, j = o.j || [.12, .12], la = s ? s[1] : p[2][0] + G(0, j[0]), lo = s ? s[2] : p[2][1] + G(0, j[1]);
    const trip = {id: 's-t-' + y + pi + mo + r, kind: 'trip', start: day, end: day + 9 * 36e5, name: s ? s[0] : p[4], port: 'Manasquan', sample: 1, u: 1, track: []};
    trip.wx = {wind: G(10, 8), dir: Math.round(R() * 360), wave: Math.max(.8, G(2.8, 2)), per: 5 + Math.floor(R() * 5), press: Math.round(G(1016, 10)), dt: G(0, 3)};
    const run = Math.max(.6, L.nm(40.1, -74.03, la, lo) / 26) * 36e5, t0 = day + run, hrs = 3 + R() * 2.5; trip.end = t0 + hrs * 36e5 + run;
    for (let i = 0; i <= 8; i++) trip.track.push([Math.round(day + run * i / 8), 40.1 + (la - 40.1) * i / 8, -74.03 + (lo + 74.03) * i / 8]);
    let hd = R() * 6.28, cla = la, clo = lo;
    const steps = Math.round(hrs * 6);
    for (let i = 1; i <= steps; i++) { if (o.along) { cla = la + Math.sin(i / steps * 9.4) * o.along; clo = lo + G(0, .002); } else if (p[1] === 'troll') { hd += G(0, 1.3) + (L.nm(cla, clo, la, lo) > (o.rad || 7) ? 1.6 : 0); cla += Math.sin(hd) * .017; clo += Math.cos(hd) * .022; } else { cla = la + G(0, .0016); clo = lo + G(0, .0016); } trip.track.push([Math.round(t0 + i * 6e5), cla, clo]); }
    trip.track.push([Math.round(trip.end), 40.1, -74.03]);
    mk(trip, t0, la, lo, {type: 'start', mode: p[1], spot: s ? s[0] : undefined, waterDepth: s ? s[3] : o.d, hold: p[1] === 'bottom' ? o.hold || 'anchored' : undefined, spread: p[1] === 'troll' ? o.spread || 'bars on the long riggers, ballyhoo on the flats, tracker wide port' : undefined, rods: p[1] === 'troll' ? o.rods || 5 : undefined, text: ''});
    for (const [name, size, rate, lost, go] of p[3]) {
      const bulk = p[1] === 'bottom' && rate >= 2, k = Math.round(rate * hrs * (R() * 1.3)), lst = baits(name, p[1]), w = win[name] || [0, 999], tuna = / tuna$/.test(name);
      if (bulk && k) { const lx = Math.round(k * lost * R() * 2), a = Math.max(8, size + G(-3, 2)), b = size + Math.abs(G(4, 3)); mk(trip, Math.round(t0 + hrs * 34e5), la, lo, {type: 'fish', species: name, count: k, kept: Math.round(k * (.25 + R() * .35)), lost: lx, sizeMin: Math.round(a * 2) / 2, sizeMax: Math.round(b * 2) / 2, bait: P(lst), whole: 1}); }
      else for (let i = 0; i < Math.min(k, 7); i++) { const t = Math.round(t0 + R() * hrs * 34e5), at = L.at(trip.track, t), isL = R() < lost, len = Math.round(size + G(0, size * .2)), rel = len < w[0] || len > w[1] || R() < (go == null ? .3 : go); mk(trip, t, at[0], at[1], {type: 'fish', species: name, count: isL ? 0 : 1, kept: isL ? undefined : rel ? 0 : 1, lost: isL ? 1 : 0, sizeMax: isL ? undefined : len, sizeMin: undefined, bait: P(lst), position: p[1] === 'troll' && tuna ? P(pos) : undefined, gear: p[1] === 'troll' && tuna ? '50 wide, 130 lb leader' : undefined, notes: isL ? P(['pulled the hook at the boat', 'chafed through', 'came off on the first run', '']) : ''}); }
    }
    delete trip.wx; items.push(trip);
  } });
  /* one trip still waiting for review, using the way you would really talk */
  const d = new Date(2026, 11, 19, 6, 5).getTime(), T = {id: 's-t-new', kind: 'trip', start: d, end: d + 8.6 * 36e5, name: 'Tautog, then a troll', port: 'Manasquan', sample: 1, u: 1, track: [], wx: {wind: 9, dir: 300, wave: 2.4, per: 6, press: 1021, dt: 1}};
  const leg = (m0, m1, a, b, k) => { for (let i = 0; i <= k; i++) T.track.push([d + (m0 + (m1 - m0) * i / k) * 6e4, a[0] + (b[0] - a[0]) * i / k + (k > 6 ? Math.sin(i) * .004 : 0), a[1] + (b[1] - a[1]) * i / k]); };
  leg(0, 70, [40.1, -74.03], [40.103, -73.697], 6); leg(72, 200, [40.103, -73.697], [40.1033, -73.6968], 8); leg(215, 235, [40.1, -73.69], [40.06, -73.7], 3); leg(240, 420, [40.06, -73.7], [40.13, -73.575], 18); leg(425, 515, [40.13, -73.575], [40.1, -74.03], 5);
  [[74, 'Anchored up, starting fishing on the Shark River reef in 125 feet'], [118, 'water temp is 51, water is green, current ripping to the south'], [196, '6 tog on green crabs, biggest 19 inches, smallest 15'], [241, 'Starting trolling northeast with a 5 rod spread'], [287, 'birds working to the east, looks like whales too'], [322, 'Fish on the port wide tracker'], [334, 'landed, 48 inches, released him'], [371, 'heard on the radio they had two bluefin ten miles south of here'], [402, 'bluefin on the green spreader bar, starboard long rigger, pulled the hook']].forEach(([m, x]) => { const t = d + m * 6e4, a = L.at(T.track, t); mk(T, t, a[0], a[1], {text: x, status: 'raw'}); });
  delete T.wx; items.push(T);
  return items;
};

/* Which region of the coast a point belongs to. Every mark is in exactly one region's file, decided by this. The two curved lines run down the middle of Delaware Bay and of Long Island Sound. regions/FORMAT.md holds the same rule for the scripts that build the files. */
{ const lin = (pts, x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0] || i === pts.length - 1) { const [a, b] = pts[i - 1], [c, d] = pts[i]; return b + (d - b) * (x - a) / (c - a); } },
    bay = la => lin([[38.8, -75.03], [39.1, -75.25], [39.3, -75.42], [39.5, -75.55]], la), sound = lo => lin([[-73.7, 40.95], [-72.3, 41.17], [-71.85, 41.22]], lo);
  L.regionOf = function (la, lo) {
    if (la < 32.03) return lo < -81.9 || (la < 27 && lo < -80.9) || (la < 25.35 && lo < -80.2) ? 'flgulf' : 'gafl';
    if (la < 36.55) return 'carolinas';
    if (la < 38.8) return 'midatl';
    if ((la < 39.5 && lo < bay(la)) || (la < 39.75 && lo < -75.6)) return 'midatl';
    if (lo < -73.7) return 'nynj';
    if (lo < -71.85) return la < sound(lo) ? 'nynj' : 'newengland';
    return 'newengland';
  }; }

root.L = L; if (typeof module !== 'undefined') module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
