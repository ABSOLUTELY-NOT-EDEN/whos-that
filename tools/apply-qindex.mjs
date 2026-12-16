// Builds the per-question answer indexes (store/q/) from a store that's already built, without a full rebuild:
// reads every store/c/*.json record (with its answers Y), runs the game's engine (src/) on them like the builder does,
// writes <OUT>/q/ and <OUT>/meta.json (the store's meta.json plus "q").
//   node tools/apply-qindex.mjs [STORE=store] [OUT=store] [SRC=source]    (env QI_PER: characters per file, LIMIT: sample)
// Then commit <OUT>/q and <OUT>/meta.json. Editing tools/known/*.txt and re-running this updates the indexes in minutes.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { buildQIndex, loadEngine } from './qindex.mjs';
const [STORE = 'store', OUT = STORE, SRC = 'source'] = process.argv.slice(2), LIMIT = +(process.env.LIMIT || 0);
const T0 = Date.now(), log = (...a) => console.error(`[${((Date.now() - T0) / 1000).toFixed(0)}s]`, ...a);
const E = loadEngine(SRC);
const M = JSON.parse(readFileSync(`${STORE}/meta.json`, 'utf8')), recs = []; let seen = 0;
for (let s = 0; s < M.shards; s++) {
  const C = JSON.parse(readFileSync(`${STORE}/c/${s}.json`, 'utf8'));
  for (const [id, r] of Object.entries(C)) {
    if (LIMIT && seen++ % Math.ceil((M.characters || 860000) / LIMIT)) continue; // a spread-out sample
    if (typeof r.Y == 'string') r.Y = (r.Y.match(/../g) || []).map(x => M.asks[parseInt(x, 36)]).filter(Boolean);
    recs.push({ id, ...r });
  }
}
log(`read ${recs.length} characters from ${STORE} (heap ${(process.memoryUsage().heapUsed / 1e6) | 0} MB)`);
const { meta, stats } = await buildQIndex({ recs, E, src: SRC, free: true, dir: new URL('./known/', import.meta.url).pathname, out: OUT, log });
mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/meta.json`, JSON.stringify({ ...M, q: meta }));
log('done', JSON.stringify(stats));
process.exit(0);
