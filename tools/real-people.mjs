// Famous real people's names, for the game's "that's a real person" check (run by .github/workflows/real.yml).
// Writes real/<first two letters>.json: { "<normalised name>": [label, description, wikipedias, surnameOnly?] }.
// Every human on Wikidata with MIN+ Wikipedia/Wikimedia sitelinks, by English label and English aliases;
// for the very famous (SUR+), their lone surname or single name too ("Hitler", "Lincoln", "Einstein").
// The game only uses it to stop a real name autocorrecting to some other character, and to score fictional
// versions of the person (Family Guy's Barack Obama) as Too smart. Lives outside store/ (the store build replaces store/).
import { writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
const MIN = +(process.env.MIN || 50), SUR = +(process.env.SUR || 100), OUT = process.env.OUT || 'real';
const UA = 'WhosThatGame/1.0 (https://whosthatgame.co.uk; real-people list)';
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^the /, ''); // the game's norm()
const P = `PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wikibase: <http://wikiba.se/ontology#>
PREFIX schema: <http://schema.org/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
`;
// two endpoints, two ways of reaching the sitelink count; the first that gives a sensible answer wins
const ends = [
  ['https://qlever.cs.uni-freiburg.de/api/wikidata', '?item ^schema:about/wikibase:sitelinks ?sl .'],
  ['https://qlever.cs.uni-freiburg.de/api/wikidata', '?item wikibase:sitelinks ?sl .'],
  ['https://query.wikidata.org/sparql', '?item wikibase:sitelinks ?sl .'],
];
async function sparql(url, q) {
  const r = await fetch(url, { method: 'POST', headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'query=' + encodeURIComponent(q), signal: AbortSignal.timeout(300000) });
  if (!r.ok) throw Error(url + ' ' + r.status + ' ' + (await r.text()).slice(0, 300));
  return (await r.json()).results.bindings;
}
const val = (b, k) => b[k]?.value;
let rows = null, used;
for (const [url, sl] of ends) {
  const q = P + `SELECT ?item ?label ?desc ?sl WHERE { ?item wdt:P31 wd:Q5 . ${sl} FILTER(?sl >= ${MIN})
  ?item rdfs:label ?label . FILTER(LANG(?label) = "en")
  OPTIONAL { ?item schema:description ?desc . FILTER(LANG(?desc) = "en") } }`;
  try { const t = Date.now(); rows = await sparql(url, q); console.log(url, sl, '→', rows.length, 'rows in', (Date.now() - t) / 1000, 's'); if (rows.length > 5000) { used = [url, sl]; break; } }
  catch (e) { console.log('failed:', e.message.slice(0, 300)); }
  rows = null;
}
if (!rows) { console.error('no endpoint answered'); process.exit(1); }
let al = [];
try {
  al = await sparql(used[0], P + `SELECT ?item ?alias WHERE { ?item wdt:P31 wd:Q5 . ${used[1]} FILTER(?sl >= ${SUR})
  ?item skos:altLabel ?alias . FILTER(LANG(?alias) = "en") }`); console.log('aliases', al.length);
} catch (e) { console.log('aliases failed:', e.message.slice(0, 200)); }
const people = new Map(); // id -> {label, desc, sl}
for (const b of rows) { const id = val(b, 'item').split('/').pop(); const o = people.get(id) || { label: val(b, 'label'), desc: val(b, 'desc') || '', sl: +val(b, 'sl') || 0 }; people.set(id, o); }
const out = new Map(), put = (k, v) => { if (!k || k.length < 3) return; const o = out.get(k); if (!o || (o[3] && !v[3]) || (!!o[3] == !!v[3] && v[2] > o[2])) out.set(k, v); };
for (const [id, o] of people) {
  const v = [o.label, o.desc.slice(0, 80), o.sl];
  put(norm(o.label), v);
  if (o.sl >= SUR) { const ws = norm(o.label).split(' '); if (ws.length > 1 && ws.at(-1).length >= 4 && !/^(jr|sr|ii|iii|iv)$/.test(ws.at(-1))) put(ws.at(-1), [...v, 1]); }
}
for (const b of al) { const o = people.get(val(b, 'item').split('/').pop()); const a = norm(val(b, 'alias')); if (o && a.length >= 4 && !/\d/.test(a)) put(a, [o.label, o.desc.slice(0, 80), o.sl, a.includes(' ') ? 0 : 1]); }
if (existsSync(OUT)) rmSync(OUT, { recursive: true });
mkdirSync(OUT, { recursive: true });
const sh = new Map();
for (const [k, v] of out) { const s = (k.slice(0, 2).replace(/[^a-z0-9]/g, '_') + '_').slice(0, 2); (sh.get(s) || sh.set(s, {}).get(s))[k] = v[3] ? v : v.slice(0, 3); }
for (const [s, o] of sh) writeFileSync(`${OUT}/${s}.json`, JSON.stringify(o));
writeFileSync(`${OUT}/meta.json`, JSON.stringify({ built: new Date().toISOString().slice(0, 16).replace(/[-:T]/g, ''), people: people.size, names: out.size, min: MIN, sur: SUR }));
console.log('people', people.size, 'names', out.size, 'files', sh.size);
