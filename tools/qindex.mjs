// Per-question answer indexes: store/q/<question>/<shard>.json — the game's authority on who counts for a question and
// how rare each answer is. Used by tools/build-store.mjs (after every answer is known) and tools/apply-qindex.mjs (from a
// store already built).
//
// Who's in a question's index: everyone the game would accept for it from their stored record (the game's own fits() on
// the stored record: the build's answers Y, plus what the record's name, description and works already say, plus db.js
// lists), plus the hand-made list tools/known/<question>.txt, minus the hand-made exclusions tools/known/<question>.no.txt.
// Each with the game's own rarity(c,p) for that question, or the tier written in the hand-made list ("name=God").
//
// File format: shard = qKey(id)[0] (FNV-1a hash of the id modulo the question's shard count); inside, a JSON array of
// up to 11 strings, one per tier (0..4 Rookie..God; 5..9 the same tiers set by hand, which no game-time cap changes; 10:
// struck off by hand in <question>.no.txt, so not even a db.js list makes them count), each
// the sorted 6-character keys (qKey(id)[1], a second hash) of its characters run together. ~4 bytes a character gzipped.
// The keys are hashes, not ids, so a character not in the index matches by chance about once in two billion checks
// per character in the shard.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import vm from 'node:vm';

// the game's engine (src/db.js + src/engine.js), unchanged, in a sandbox with no network (as tools/build-store.mjs runs it)
export function loadEngine(src) {
  const ctx = vm.createContext({ self: {}, console, setTimeout, clearTimeout, AbortController, URL, fetch: () => Promise.reject(new Error('no network')) });
  vm.runInContext(readFileSync(`${src}/db.js`, 'utf8'), ctx);
  vm.runInContext(readFileSync(`${src}/engine.js`, 'utf8').replace(/^let OLD=0;/, 'var OLD=0;'), ctx);
  return vm.runInContext('({P,fits,rarity,withRec,qKey,TIERS,norm})', ctx);
}

export const TIER_NAMES = ['rookie', 'skilled', 'pro', 'veteran', 'god'];

// One hand-made list line: "full name", "full name@series regex", optionally "=Tier" at the end.
export function parseLine(line, norm) {
  let s = line.trim(); if (!s) return null;
  let tier = null; const m = s.match(/\s*=\s*(rookie|skilled|pro|veteran|god)\s*$/i);
  if (m) { tier = TIER_NAMES.indexOf(m[1].toLowerCase()); s = s.slice(0, m.index); }
  const at = s.indexOf('@'), a = at < 0 ? s : s.slice(0, at), g = at < 0 ? '' : s.slice(at + 1);
  const e = norm(a).split(' ').filter(Boolean); if (!e.length) return null;
  let guard = null; if (g) try { guard = new RegExp(g.replace(/_/g, ' '), 'i'); } catch { guard = /$^/; } // a broken guard matches nothing
  return { e, guard, tier };
}

// tools/known/<q>.txt (answers) and <q>.no.txt (exclusions), for the questions in `ids`, indexed by first word
export function readKnown(dir, ids, norm) {
  const add = new Map(), no = new Map(); let entries = 0, tiers = 0, nos = 0;
  if (!existsSync(dir)) return { add, no, entries, tiers, nos };
  const put = (m, w, v) => (m.get(w) || m.set(w, []).get(w)).push(v);
  for (const f of readdirSync(dir)) {
    const x = f.match(/^(.+?)(\.no)?\.txt$/); if (!x || !ids.has(x[1])) continue;
    for (const line of readFileSync(dir + '/' + f, 'utf8').split('\n')) {
      const en = parseLine(line, norm); if (!en) continue; en.q = x[1];
      if (x[2]) { put(no, en.e[0], en); nos++; } else { put(add, en.e[0], en); entries++; if (en.tier != null) tiers++; }
    }
  }
  return { add, no, entries, tiers, nos };
}

// The build's matching rule for hand-made lists (stricter than the game's known(): every stored character is tested,
// so a loose match would hit thousands of namesakes). Full name (or reversed) for multi-word entries; a one-word entry
// needs the whole name (fame 3+) or, as the first/last word of a short name, a well-known character (fame 8+); a
// "@series" guard lifts the fame limits, and so does loose (exclusions: every namesake, unless a guard narrows it).
// Calls hit(entry) for each entry that matches record r.
export function matchRec(r, byWord, norm, hit, loose = false) {
  const names = [r.n, ...(r.a || [])].map(norm).filter(Boolean).map(n => n.split(' '));
  for (const w of new Set(names.flat())) for (const en of byWord.get(w) || []) {
    const { e, guard } = en, ej = e.join(' '), rev = [...e].reverse().join(' '), f = r.f || 0;
    const exact = names.some(ws => { const j = ws.join(' '); return j == ej || e.length > 1 && j == rev; });
    const part = e.length == 1 && names.some(ws => ws.length <= 3 && (ws[0] == e[0] || ws.at(-1) == e[0]));
    const ok = exact && (e.length > 1 || f >= 3 || guard || loose) || part && (f >= 8 || guard || loose);
    if (!ok || guard && !guard.test(`${r.d || ''} ${(r.w || []).join(' ')} ${(r.a || []).join(' ')}`)) continue;
    hit(en);
  }
}

// recs: [{id,n,a,d,f,v,wp,w,Y:[ids],O,R,al,fd}] (as the builder holds them, or as read back from store/c with Y as ids)
// E: the engine's {fits,rarity,withRec,qKey,norm,P} from a vm sandbox with no network
// Returns { meta: {question: shards}, stats }
// Who counts for which question, and their tier, for these records: [[question, {h: Uint32Array (first hash of the id),
// k: string (6-character keys run together), t: Uint8Array (tiers)}]] (compact: 7 million answers pass between threads)
async function score(recs, E, dir, progress = () => {}) {
  const { norm } = E, ASKS = E.P.filter(p => !p.n && !p.off), K = readKnown(dir, new Set(ASKS.map(p => p.id)), norm);
  const IX = new Map(ASKS.map(p => [p.id, { h: [], k: [], t: [] }])), st = { answers: 0, fromFits: 0, fromLists: 0, excluded: 0, fitsMs: 0, rarityMs: 0, n: 0 };
  for (const r of recs) {
    const Y = new Set(r.Y || []), over = new Map(), no = new Set();
    matchRec(r, K.add, norm, en => { if (!Y.has(en.q)) { Y.add(en.q); st.fromLists++; } if (en.tier != null && !over.has(en.q)) over.set(en.q, en.tier); });
    if (K.no.size) matchRec(r, K.no, norm, en => no.add(en.q), true);
    // the game's candidate, as storeFind() makes it from this record
    const c = E.withRec({ id: r.id, name: r.n, alias: r.a || [], desc: r.d || '', fame: r.f || 0, wp: r.wp || '', ok: true, ns: 1, n: 0, hf: 0, rank: 2, idx: 1 }, { ...r, Y: [...Y] });
    // for rarity: no fan-wiki link count (no network here; the game skips its live count once the index has a tier)
    const cr = { ...c, fd: undefined };
    let t = Date.now(); const yes = [];
    for (const p of ASKS) {
      let ok = Y.has(p.id);
      if (!ok) { ok = await E.fits(c, p).catch(() => false); if (ok) st.fromFits++; } // what else the game accepts from the record (name, description, db.js lists)
      if (no.has(p.id)) { if (ok) st.excluded++; ok = false; const l = IX.get(p.id), [h, k] = E.qKey(r.id, 4294967296); l.h.push(h); l.k.push(k); l.t.push(10); }
      if (ok) yes.push(p);
    }
    st.fitsMs += Date.now() - t; t = Date.now();
    for (const p of yes) {
      let tier = over.get(p.id);
      if (tier != null) tier += 5;
      else { const o = await E.rarity(cr, p).catch(() => null); tier = o ? Math.max(0, E.TIERS.findIndex(x => x[1] == o.tier)) : 1; }
      const l = IX.get(p.id), [h, k] = E.qKey(r.id, 4294967296); l.h.push(h); l.k.push(k); l.t.push(tier); st.answers++;
    }
    st.rarityMs += Date.now() - t;
    if (++st.n % (+process.env.QI_LOG || 50000) == 0) progress(st.n + ' (heap ' + (process.memoryUsage().heapUsed / 1e6 | 0) + ' MB)');
  }
  return { ix: [...IX].map(([q, l]) => [q, { h: Uint32Array.from(l.h), k: l.k.join(''), t: Uint8Array.from(l.t) }]), st };
}
if (!isMainThread && workerData?.qindex) {
  const { src, dir, recs } = workerData;
  const out = await score(recs, loadEngine(src), dir, n => parentPort.postMessage({ progress: n }));
  parentPort.postMessage(out, out.ix.flatMap(([, l]) => [l.h.buffer, l.t.buffer]));
}

// recs: [{id,n,a,d,f,v,wp,w,Y:[ids],O,R,al,fd}] (as the builder holds them, or as read back from store/c with Y as ids)
// E: the engine from loadEngine(src). With src, the work is shared between worker threads (one engine each).
// Writes <out>/q/ and returns { meta: {question: number of files}, stats }
export async function buildQIndex({ recs, E, src, dir, out, free = false, log = console.error, per = +(process.env.QI_PER || 2500), workers = +(process.env.QI_WORKERS || Math.min(4, availableParallelism())) }) {
  const T0 = Date.now(), { norm } = E, ASKS = E.P.filter(p => !p.n && !p.off), K = readKnown(dir, new Set(ASKS.map(p => p.id)), norm);
  log(`qindex: ${ASKS.length} questions, ${recs.length} characters, ${src && workers > 1 ? workers : 1} threads; hand-made ${K.entries} entries (${K.tiers} with a tier), ${K.nos} exclusions`);
  const slim = r => ({ id: r.id, n: r.n, a: r.a, d: r.d, f: r.f, v: r.v, wp: r.wp, w: r.w, Y: r.Y, O: r.O, R: r.R, al: r.al, fd: r.fd });
  let parts;
  if (src && workers > 1) {
    const ps = Array.from({ length: workers }, (_, i) => new Promise((res, rej) => {
      const w = new Worker(new URL(import.meta.url), { workerData: { qindex: 1, src, dir, recs: recs.filter((_, k) => k % workers == i).map(slim) } });
      w.on('message', m => m.progress ? log(`  qindex thread ${i}: ${m.progress} characters`) : res(m)); w.once('error', rej); w.once('exit', c => c && rej(new Error('qindex worker exit ' + c)));
    }));
    if (free) recs.length = 0; // (apply-qindex: the threads have their own copies)
    parts = await Promise.all(ps);
  } else parts = [await score(recs, E, dir, n => log('  qindex: ' + n + ' characters'))];
  const IX = new Map(ASKS.map(p => [p.id, []])), st = {};
  for (const { ix, st: s } of parts) { for (const [q, l] of ix) IX.get(q).push(l); for (const k in s) st[k] = (st[k] || 0) + s[k]; }
  // write
  if (existsSync(`${out}/q`)) rmSync(`${out}/q`, { recursive: true });
  const meta = {}; let files = 0, bytes = 0, coll = 0, biggest = 0;
  for (const p of ASKS) {
    const ls = IX.get(p.id), size = ls.reduce((a, l) => a + l.t.length, 0); let s = 1; while (size / s > per) s *= 2;
    const sh = Array.from({ length: s }, () => Array.from({ length: 11 }, () => new Map()));
    for (const l of ls) for (let j = 0; j < l.t.length; j++) {
      const i = l.h[j] % s, k = l.k.slice(6 * j, 6 * j + 6), t = l.t[j], seen = sh[i].find(x => x.has(k)); // (the same key twice in a file: two ids' hashes met; ~1 in the whole store; the lower tier is kept)
      if (seen) { coll++; if (seen.get(k) <= t) continue; seen.delete(k); } sh[i][t].set(k, t);
    }
    IX.delete(p.id);
    mkdirSync(`${out}/q/${p.id}`, { recursive: true });
    sh.forEach((tiers, i) => {
      const a = tiers.map(x => [...x.keys()].sort().join('')); while (a.length && !a.at(-1)) a.pop();
      const body = JSON.stringify(a); writeFileSync(`${out}/q/${p.id}/${i}.json`, body); files++; bytes += body.length; biggest = Math.max(biggest, body.length);
    });
    meta[p.id] = s;
  }
  const stats = { questions: ASKS.length, ...st, keyCollisions: coll, files, bytes, biggest, sec: Math.round((Date.now() - T0) / 1000) };
  log(`qindex: ${JSON.stringify(stats)}`);
  return { meta, stats };
}
