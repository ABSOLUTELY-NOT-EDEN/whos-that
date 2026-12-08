// Builds cidx.js: the game's built-in index of well-known fictional characters (Krillion-style prebuilt list).
// Runs on GitHub Actions (.github/workflows/index.yml), which has internet access. Node 20+, no dependencies.
// Each entry: [qid, English label, aliases joined by "|", description, Wikipedia languages, monthly English readers, enwiki title]
import { writeFileSync } from 'node:fs';

const UA = 'WhosThatGame/1.0 (https://github.com/ABSOLUTELY-NOT-EDEN/whos-that; index builder)';
const MIN = +(process.env.MIN_SITELINKS || 10);
const NOTWP = /^(commons|species|wikidata|meta|mediawiki|sources|outreach|wikimania|incubator)wiki$/;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function get(url, opts = {}, tries = 4) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { ...opts, headers: { 'User-Agent': UA, Accept: 'application/json', ...(opts.headers || {}) } });
      if (r.ok) return await r.json();
      if (r.status === 404) return null;
      throw new Error('HTTP ' + r.status);
    } catch (e) {
      if (i >= tries) throw e;
      await sleep(3000 * (i + 1));
    }
  }
}

// 1. Every item that is an instance of (a subclass of) "fictional character" with enough Wikipedia sitelinks.
const q = `SELECT DISTINCT ?c WHERE { ?ty wdt:P279* wd:Q95074 . ?c wdt:P31 ?ty . ?c wikibase:sitelinks ?sl . FILTER(?sl >= ${MIN}) }`;
const sp = await get('https://query.wikidata.org/sparql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/sparql-results+json' },
  body: 'query=' + encodeURIComponent(q)
});
const ids = [...new Set(sp.results.bindings.map(b => b.c.value.split('/').pop()))];
console.error(`${ids.length} characters with ${MIN}+ sitelinks`);

// 2. Labels, aliases, descriptions and sitelinks, 50 at a time.
const out = [];
for (let i = 0; i < ids.length; i += 50) {
  const j = await get('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&languages=en&props=labels|aliases|descriptions|sitelinks&ids=' + ids.slice(i, i + 50).join('|'));
  for (const [id, e] of Object.entries(j?.entities || {})) {
    const label = e.labels?.en?.value;
    if (!label) continue;
    const desc = e.descriptions?.en?.value || '';
    if (/as depicted|version of|portrayal of|list of|disambiguation/i.test(desc)) continue; // depictions of real people etc.
    const fame = Object.keys(e.sitelinks || {}).filter(k => /wiki$/.test(k) && !NOTWP.test(k)).length;
    const wp = e.sitelinks?.enwiki?.title || '';
    const alias = (e.aliases?.en || []).map(a => a.value).filter(a => a.length > 1 && a.length < 40 && !/\|/.test(a)).slice(0, 8);
    out.push([id, label, alias.join('|'), desc.slice(0, 120), fame, 0, wp]);
  }
  await sleep(150);
}
console.error(`${out.length} with English labels`);

// 3. Average monthly English Wikipedia readers over the last 12 full months (same as the game's views()).
const d = new Date(), m = x => x.toISOString().slice(0, 7).replace('-', '') + '0100';
const from = m(new Date(Date.UTC(d.getUTCFullYear() - 1, d.getUTCMonth(), 1))), to = m(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 0)));
let k = 0;
async function worker() {
  while (k < out.length) {
    const e = out[k++];
    if (!e[6]) continue;
    try {
      const j = await get(`https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/${encodeURIComponent(e[6].replace(/ /g, '_'))}/monthly/${from}/${to}`, {}, 5);
      await sleep(120); // stay well under the pageview API's rate limit
      const v = (j?.items || []).map(x => x.views);
      e[5] = v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0;
    } catch { e[5] = -1; } // unknown: the game will look it up itself
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
console.error(`${out.filter(e => e[5] < 0).length} reader counts still unknown`);

out.sort((a, b) => b[4] - a[4] || a[1].localeCompare(b[1]));
const stamp = new Date().toISOString().slice(0, 10);
writeFileSync('cidx.js', `// Built ${stamp} by tools/build-index.mjs: ${out.length} well-known fictional characters.\nself.WT_IDX=${JSON.stringify(out)};\n`);
console.error(`wrote cidx.js (${out.length} entries)`);
