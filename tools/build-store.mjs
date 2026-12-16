// v8 (Dec 2026): AniList by id, everything cached between builds; v7: question-led fan wikis, Villains/Heroes wikis; v6: fan wikis, time budget
// Builds store/: the game's built-in character store (Krillion-style). For every fictional character on Wikidata with an
// English name it works out, ahead of time and with the game's own rules (source/engine.js), which questions they fit
// and everything needed to score them. In the game a guess is then a lookup in two small static files instead of a
// dozen slow database queries; anything the store can't settle (fan-wiki-only characters, a "no") still goes live.
//
// Runs on GitHub Actions (.github/workflows/store.yml). Node 20+, no dependencies.
//   store/n/<xx>.json  names -> character ids, sharded by the name's first two letters
//   store/c/<nnn>.json characters, sharded by id number % SHARDS
//   store/meta.json    build date, counts, shard count
import { readFileSync, writeFileSync, appendFileSync, mkdirSync, rmSync, existsSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const UA = 'WhosThatGame/1.0 (https://github.com/ABSOLUTELY-NOT-EDEN/whos-that; store builder)';
const SHARDS = +(process.env.SHARDS || 2048), SRC = process.env.SRC || 'source', LIMIT = +(process.env.LIMIT || 0), OUT = process.env.OUT || 'store';
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Time budget: downloads stop here so the store is always written (GitHub stops a job at 6 hours). What was fetched is
// kept in .cache/ (saved between runs by the workflow), so the next build carries on where this one stopped.
const DEADLINE = Date.now() + (+(process.env.BUDGET_MIN || 270)) * 60000, late = () => Date.now() > DEADLINE;
const CACHE = '.cache', cget = f => { try { return JSON.parse(readFileSync(`${CACHE}/${f}`, 'utf8')); } catch { return null; } },
  cput = (f, v) => { mkdirSync(`${CACHE}/${f.split('/').slice(0, -1).join('/')}`, { recursive: true }); writeFileSync(`${CACHE}/${f}`, JSON.stringify(v)); };
// Many small values (one per character or article) kept in hashed bucket files, each good for `days`.
const hash = s => [...String(s)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
function buckets(prefix, n, days) {
  const mem = new Map(), dirty = new Set();
  const load = b => { let m = mem.get(b); if (!m) { const j = cget(`${prefix}/${b}.json`); m = j && Date.now() - j.at < days * 864e5 ? j.v : {}; mem.set(b, m); } return m; };
  return {
    has: k => Object.hasOwn(load(hash(k) % n), k),
    get: k => { const m = load(hash(k) % n); return Object.hasOwn(m, k) ? m[k] : undefined; },
    set: (k, v) => { const b = hash(k) % n; load(b)[k] = v; dirty.add(b); },
    save: () => { for (const b of dirty) cput(`${prefix}/${b}.json`, { at: Date.now(), v: mem.get(b) }); dirty.clear(); }
  };
}
// a whole value, good for `days`
const keep = async (f, days, fn) => { const j = cget(f); if (j && Date.now() - j.at < days * 864e5) return j.v; const v = await fn(); cput(f, { at: Date.now(), v }); return v; };
const T0 = Date.now(), LOG = (process.env.OUT || 'store') + '-build.log';
const log = (...a) => { const l = `[${((Date.now() - T0) / 60000).toFixed(1)}m] ${a.join(' ')}`; console.error(l); appendFileSync(LOG, l + '\n'); };
writeFileSync(LOG, '');
process.on('uncaughtException', e => { log('CRASH', e.stack); process.exit(1); });
process.on('unhandledRejection', e => { log('CRASH', e?.stack || e); process.exit(1); });

// ---------- network ----------
async function get(url, opts = {}, tries = 4) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { ...opts, signal: AbortSignal.timeout(70000), headers: { 'User-Agent': UA, Accept: 'application/json', ...(opts.headers || {}) } });
      if (r.ok) { const j = await r.json(); if (j?.error?.code == 'maxlag') throw Object.assign(new Error('maxlag'), { wait: 5000 }); return j; }
      if (r.status === 404) return null;
      const ra = +r.headers.get('retry-after') || 0;
      throw Object.assign(new Error('HTTP ' + r.status), { wait: ra * 1000 });
    } catch (e) {
      if (i >= tries) throw e;
      await sleep(Math.min(e.wait ? 90000 : 30000, Math.max(e.wait || 0, 2000 * 2 ** i))); // a server's "come back in N seconds" is honoured (AniList asks for ~60)
    }
  }
}
const sparql = q => get('https://query.wikidata.org/sparql', {
  method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/sparql-results+json' },
  body: 'query=' + encodeURIComponent(q)
}).then(j => j.results.bindings);
const qid = u => u.split('/').pop();
// Run fn over items with n workers.
async function pool(items, n, fn) { let k = 0; await Promise.all(Array.from({ length: n }, async () => { while (k < items.length) { const i = k++; await fn(items[i], i); } })); }
// Keep only what's used (labels, sitelink names, statement ranks and values): full Wikidata records are huge.
const LATIN = /^[\p{Script=Latin}\p{N}\s'’.,:;!?&()\-–]+$/u, LANGS = ['en', 'mul', 'fr', 'es', 'de', 'it', 'pt', 'nl', 'pl', 'sv', 'da', 'nb', 'fi', 'cs', 'ca', 'id'];
const nameOf = e => { for (const l of LANGS) { const v = e.labels?.[l]?.value; if (v && LATIN.test(v)) return v; } return null; };
const slim = e => ({
  id: e.id, labels: nameOf(e) ? { en: { value: nameOf(e) } } : {}, descriptions: e.descriptions?.en ? { en: { value: e.descriptions.en.value } } : {},
  aliases: e.aliases?.en ? { en: e.aliases.en.map(a => ({ value: a.value })) } : {},
  sitelinks: e.sitelinks ? Object.fromEntries(Object.keys(e.sitelinks).map(k => [k, k == 'enwiki' ? { title: e.sitelinks[k].title } : 0])) : undefined,
  claims: e.claims ? Object.fromEntries(Object.entries(e.claims).map(([P, l]) => [P, l.map(x => {
    const v = x.mainsnak?.datavalue?.value;
    return { rank: x.rank, mainsnak: { snaktype: x.mainsnak?.snaktype, datavalue: v ? { value: v.id ? { id: v.id } : v.time ? { time: v.time } : typeof v == 'string' && P == 'P6262' ? v : 0 } : undefined } };
  })])) : undefined
});
// wbgetentities, 50 at a time, into a map. Entities that fail twice are skipped.
async function entities(ids, props, map = new Map(), workers = 3) {
  const K = buckets('wd/' + props.replace(/\W+/g, '-'), 400, 25); // Wikidata records, kept 25 days
  for (const i of new Set(ids)) if (!map.has(i) && K.has(i)) { const v = K.get(i); if (v) map.set(i, v); }
  const todo = [...new Set(ids)].filter(i => !map.has(i) && !K.has(i)), batches = [];
  for (let i = 0; i < todo.length; i += 50) batches.push(todo.slice(i, i + 50));
  let done = 0;
  await pool(batches, workers, async b => {
    const j = await get(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&languages=${LANGS.join('|')}&props=${props}&ids=${b.join('|')}`).catch(() => null);
    if (j?.entities) for (const id of b) { const e = j.entities[id]; if (e && e.missing === undefined) { const v = slim(e); map.set(id, v); K.set(id, v); } else K.set(id, null); }
    if (++done % 200 == 0) log(`  ${props.split('|')[0]}…: ${done}/${batches.length} batches`);
  });
  K.save(); log(`  ${props.split('|')[0]}…: ${todo.length} fetched, ${ids.length - todo.length} from the cache`);
  return map;
}

// ---------- fan-wiki pages: what the game reads live (their summary, categories and character box), 50 pages a call ----------
// 'wiki:Page' -> {t, c, box}, as fandom() in the engine returns it, so stored answers match live ones. Kept 60 days.
const FDP = buckets('fdp', 1500, 60), NONE = { t: '', c: [] };
const FDKEEP = /^(family|relatives?|parents?|father|mother|siblings?|brothers?|sisters?|spouses?|partners?|children|child|sons?|daughters?|occupations?|profession|job|class|position|rank|status|species|race|gender|sex)$/;
const wtPlain = s => s.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/gi, '').replace(/\{\{\s*ref\b[^{}]*\}\}/gi, '').replace(/<sup>\s*\(([^)<]*)\)\s*<\/sup>/gi, ' ($1)')
  .replace(/\[\[(?:file|image):[^\]]*\]\]/gi, '').replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1').replace(/\[https?:\S+ ([^\]]+)\]/g, '$1')
  .replace(/\{\{[^{}]*\}\}/g, '').replace(/\{\{[^{}]*\}\}/g, '').replace(/'{2,3}/g, '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#?\w+;/g, ' ');
function fdFactsOf(pg) {
  const wt = pg.revisions?.[0]?.slots?.main?.['*'] || '', c = (pg.categories || []).map(k => k.title.replace(/^Category:/, '')), rows = [];
  for (const m of wt.matchAll(/^\|\s*([A-Za-z][\w ]{0,25}?)\s*=\s*(.+)$/gm)) { const k = m[1].trim().toLowerCase(); if (FDKEEP.test(k)) rows.push(`<h3>${k}</h3>${wtPlain(m[2]).trim().replace(/\n/g, '<br>')}<br>`); }
  let box = ''; try { box = rows.length ? E.boxFacts('<aside>' + rows.join('') + '</aside>') : ''; } catch {}
  const t = (pg.pageprops?.fandomdescription || wtPlain(wt.replace(/^[\s\S]*?\n\}\}\s*\n/, '')).replace(/\s+/g, ' ')).replace(/\[\d+\]/g, '').trim();
  return { t: t.slice(0, 900), c: c.slice(0, 40), box: box.slice(0, 600) };
}
// fetch what isn't cached yet, wiki by wiki; stops at `until` (a time)
async function fdFetch(pairs, until, workers = 6) {
  const byWiki = new Map();
  for (const [w, t] of pairs) { const k = w + ':' + t; if (!FDP.has(k)) (byWiki.get(w) || byWiki.set(w, []).get(w)).push(t); }
  const batches = []; for (const [w, ts] of byWiki) for (let i = 0; i < ts.length; i += 50) batches.push([w, ts.slice(i, i + 50)]);
  let done = 0, got = 0;
  await pool(batches, workers, async ([w, ts]) => {
    if (Date.now() > until || late()) return;
    const j = await get(`https://${w}.fandom.com/api.php?format=json&redirects=1&action=query&prop=pageprops|categories|revisions&rvprop=content&rvslots=main&rvsection=0&ppprop=fandomdescription&clshow=!hidden&cllimit=max&titles=`
      + encodeURIComponent(ts.map(t => t.replace(/_/g, ' ')).join('|')), {}, 2).catch(() => null);
    if (!j?.query) return;
    const back = {}; for (const r of [...(j.query.normalized || []), ...(j.query.redirects || [])]) back[r.to] = [...(back[r.to] || []), r.from, ...(back[r.from] || [])];
    for (const pg of Object.values(j.query.pages || {})) {
      if (pg.missing !== undefined || !pg.title) continue;
      const v = fdFactsOf(pg); got++;
      for (const t of new Set([pg.title, ...(back[pg.title] || []).flatMap(x => [x, ...(back[x] || [])])])) { FDP.set(w + ':' + t, v); FDP.set(w + ':' + t.replace(/ /g, '_'), v); }
    }
    for (const t of ts) if (!FDP.has(w + ':' + t)) FDP.set(w + ':' + t, null); // no such page
    if (++done % 500 == 0) { FDP.save(); log(`  fan-wiki pages: ${done}/${batches.length} calls`); }
    await sleep(100);
  });
  FDP.save(); log(`  fan-wiki pages: ${got} read (${batches.length} calls${Date.now() > until ? ', stopped for time: carrying on next build' : ''})`);
}
const fdGet = (w, t) => (w && t && (FDP.get(w + ':' + t) || FDP.get(w + ':' + t.replace(/ /g, '_')))) || NONE;

// ---------- the game's engine, unchanged, in a sandbox with no network ----------
let netCalls = 0;
const ctx = vm.createContext({ self: {}, console, setTimeout, clearTimeout, AbortController, URL, fetch: () => { netCalls++; return Promise.reject(new Error('no network in the store builder')); } });
vm.runInContext(readFileSync(`${SRC}/db.js`, 'utf8'), ctx);
vm.runInContext(readFileSync(`${SRC}/engine.js`, 'utf8').replace(/^let OLD=0;/, 'var OLD=0;'), ctx);
const E = vm.runInContext('({P,fits,rarity,evFrom,boxFacts,alMap,norm,fameOf,LINK_I,LINK_W,PV,WD,WD2,FW,FG:typeof FG!="undefined"?FG:new Set()})', ctx);
const { norm } = E;
const QP = E.P.filter(p => p.q), ASKS = E.P.filter(p => !p.n && !p.off), THEMED = E.P.filter(p => (p.g == 'who' || p.g == 'job') && p.k && p.k[0] != 'g');
log(`engine: ${E.P.length} questions, ${QP.length} with Wikidata patterns`);

// ---------- Wikidata "truthy" values (what wdt: means: preferred rank if any, else normal) ----------
const truthy = (e, P) => { const s = (e?.claims?.[P] || []).filter(x => x.rank != 'deprecated' && x.mainsnak?.snaktype == 'value'); const pr = s.filter(x => x.rank == 'preferred'); return pr.length ? pr : s; };
const vals = (e, P) => truthy(e, P).map(x => { const v = x.mainsnak.datavalue.value; return v.id || (v.time ? { t: v.time } : null); }).filter(Boolean);
const ids = (e, P) => vals(e, P).filter(v => typeof v == 'string');
const tnum = t => { const m = t.match(/^([+-])(\d+)-(\d\d)-(\d\d)/); if (!m) return null; const y = +m[2] * (m[1] == '-' ? -1 : 1); return { y, k: y * 10000 + +m[3] * 100 + +m[4] }; };

// ---------- a tiny evaluator for the game's SPARQL patterns, over fetched facts ----------
// Supports exactly what the questions use: triples with wdt: paths (a|b, a/b, P279* towards a known class), VALUES,
// { } UNION { }, MINUS, and the first-appearance date sub-select. Anything else: unknown (the game asks live).
let CL = {}; // class id -> Set of all its subclasses (itself included)
const NODES = new Map(); // id -> entity (characters, works, places, universes)
function parse(q) {
  const tk = q.replace(/[{}]/g, m => ` ${m} `).replace(/\s\.\s/g, ' . ').replace(/\.\s*$/, ' . ').trim().split(/\s+/);
  let i = 0;
  function group() { // until matching }
    const g = { vals: [], tri: [], or: [], minus: [], sub: [] };
    while (i < tk.length && tk[i] != '}') {
      const t = tk[i];
      if (t == '{') {
        i++;
        if (tk[i] == 'SELECT') { // {SELECT (MIN(?a) AS ?d) WHERE{ ... }} FILTER(...)
          const start = i; while (tk[i] != 'WHERE{' && tk[i] != 'WHERE') i++;
          const agg = tk.slice(start, i).join(' ').match(/MIN\((\?\w+)\) AS (\?\w+)/);
          if (tk[i] == 'WHERE') i++; i++;
          const inner = group(); i++; // inner }
          i++; // outer }
          let f = ''; if (/^FILTER/.test(tk[i] || '')) { while (i < tk.length && !/\)$/.test(f.replace(/\s/g, '')) || (f.match(/\(/g) || []).length != (f.match(/\)/g) || []).length) f += ' ' + tk[i++]; }
          g.sub.push({ v: agg[1], inner, f: f.trim() });
          continue;
        }
        const alts = [group()]; i++;
        while (tk[i] == 'UNION') { i += 2; alts.push(group()); i++; }
        g.or.push(alts);
      } else if (t == 'VALUES') { const v = tk[i + 1]; i += 3; const l = []; while (tk[i] != '}') l.push(tk[i++].replace('wd:', '')); i++; g.vals.push([v, l]); }
      else if (t == 'MINUS' || t == 'MINUS{') { i += t == 'MINUS' ? 2 : 1; g.minus.push(group()); i++; }
      else if (t == '.') i++;
      else { g.tri.push([tk[i], tk[i + 1], tk[i + 2]]); i += 3; }
    }
    return g;
  }
  const g = group(); if (i < tk.length) throw Error('parse: ' + q);
  return g;
}
const term = (t, b) => t.startsWith('?') ? b[t] : t.replace('wd:', '');
// objects reachable from node n along path p (string like "wdt:P1441|wdt:P4584" or "wdt:P31/wdt:P279*"); target known for P279*
function walk(n, path, target) {
  const out = [];
  for (const alt of path.split('|')) {
    const steps = alt.split('/').map(s => s.replace('wdt:', ''));
    let cur = [n];
    for (let k = 0; k < steps.length; k++) {
      const s = steps[k];
      if (s.endsWith('*')) { // only ever "towards a known class": keep nodes that are (sub)classes of it
        if (k != steps.length - 1 || !target || !CL[target]) return null;
        cur = cur.filter(x => typeof x == 'string' && CL[target].has(x)).map(() => target);
        continue;
      }
      cur = cur.flatMap(x => typeof x == 'string' ? (NODES.has(x) ? vals(NODES.get(x), s) : (k == 0 ? [] : null)) : []);
      if (cur.some(x => x === null)) return null; // needed facts about a node we don't have
    }
    out.push(...cur);
  }
  return out;
}
const same = (a, b) => typeof a == 'string' ? a === b : !!b && typeof b == 'object' && a.t === b.t;
// all solutions (bindings) of group g extending binding b; null = can't tell
function solve(g, b) {
  let sols = [b];
  for (const [v, l] of g.vals) sols = sols.flatMap(s => s[v] ? (l.includes(s[v]) ? [s] : []) : l.map(x => ({ ...s, [v]: x })));
  for (const [S, path, O] of g.tri) {
    const next = [];
    for (const s of sols) {
      const subj = term(S, s), obj = O.startsWith('?') ? s[O] : O.replace('wd:', '');
      const r = walk(subj, path, typeof obj == 'string' ? obj : undefined);
      if (r === null) return null;
      if (obj !== undefined) { if (r.some(x => same(x, obj))) next.push(s); }
      else for (const x of r) next.push({ ...s, [O]: x });
    }
    sols = next;
  }
  for (const alts of g.or) {
    const next = [];
    for (const s of sols) for (const a of alts) { const r = solve(a, s); if (r === null) return null; next.push(...r); }
    sols = next;
  }
  for (const sb of g.sub) { // MIN(?a) over the inner pattern, then the FILTER on its YEAR
    const next = [];
    for (const s of sols) {
      const r = solve(sb.inner, s); if (r === null) return null;
      const ts = r.map(x => x[sb.v]).filter(x => x && x.t).map(x => tnum(x.t)).filter(Boolean).sort((a, b) => a.k - b.k);
      if (!ts.length) continue;
      const Y = ts[0].y, ok = new Function('Y', 'return ' + sb.f.replace(/^FILTER/, '').replace(/YEAR\(\?\w+\)/g, 'Y'))(Y);
      if (ok) next.push(s);
    }
    sols = next;
  }
  for (const m of g.minus) sols = sols.filter(s => { const r = solve(m, s); return !(r && r.length); });
  return sols;
}
const ASKC = new Map();
function ask(c, q) { let g = ASKC.get(q); if (!g) ASKC.set(q, g = parse(q)); const r = solve(g, { '?c': c }); return r === null ? null : r.length > 0; }

// ---------- 1. who's in ----------
const NOTWP = /^(commons|species|wikidata|meta|mediawiki|sources|outreach|wikimania|incubator)wiki$/;
log('listing character classes…');
// fictional characters, plus myth and legend: deities, mythical characters, legendary figures, mythical creatures
const ROOTS = ['Q95074', 'Q178885', 'Q4271324', 'Q13002315', 'Q2239243'];
const classes = await keep('wd-classes.json', 25, async () => [...new Set((await sparql(`SELECT DISTINCT ?ty WHERE { VALUES ?r { ${ROOTS.map(x => 'wd:' + x).join(' ')} } ?ty wdt:P279* ?r }`)).map(b => qid(b.ty.value)))]);
log(`${classes.length} classes; listing characters…`);
const charIds = new Set(await keep('wd-ids.json', 25, async () => { const charIds = new Set();
{
  // one small query per class: big multi-class queries time out
  let done = 0, failed = 0;
  await pool(classes, 4, async ty => {
    const r = await sparql(`SELECT ?c WHERE { ?c wdt:P31 wd:${ty} }`).catch(() => { failed++; return []; });
    for (const x of r) charIds.add(qid(x.c.value));
    if (++done % 1000 == 0) log(`  ${done}/${classes.length} classes, ${charIds.size} characters`);
  });
  log(`listing done (${failed} classes failed)`);
}
return [...charIds]; }));
let IDS = [...charIds].filter(i => /^Q\d+$/.test(i));
if (LIMIT) IDS = IDS.sort(() => Math.random() - .5).slice(0, LIMIT);
log(`${IDS.length} characters`);

// ---------- 2. the characters themselves ----------
const CH = await entities(IDS, 'labels|aliases|descriptions|sitelinks|claims', new Map(), 3);
const ABRAHAMIC = /\b(abrahamic|monotheis\w*|(christian|islamic|jewish|judaic) (god|deity|concept)|in (christianity|islam|judaism))\b/i;
const chars = [...CH.values()].filter(e => e.labels?.en?.value && !ids(e, 'P31').includes('Q5')
  && !(ABRAHAMIC.test(e.descriptions?.en?.value || '') || /^(god|allah|yahweh|jehovah|holy spirit|god the father|elohim)$/i.test(e.labels.en.value))); // not the Abrahamic God
log(`${chars.length} with English names (fetched ${CH.size})`);
for (const e of chars) NODES.set(e.id, e);

// ---------- 3. what they're linked to ----------
const W1 = new Set(), PL = new Set(), LBL = new Set();
for (const e of chars) {
  for (const P of ['P1441', 'P4584', 'P1080', 'P179', 'P361', 'P8345']) ids(e, P).forEach(x => W1.add(x));
  ids(e, 'P19').forEach(x => PL.add(x));
  const vi = E.LINK_I.flatMap(P => ids(e, P)), vw = E.LINK_W.flatMap(P => ids(e, P));
  [...new Set([...vi, ...vw])].slice(0, 50).forEach(x => LBL.add(x));
  ['P7047', 'P463'].flatMap(P => ids(e, P)).forEach(x => LBL.add(x));
}
log(`${W1.size} works, ${PL.size} places, ${LBL.size} linked items`);
const WK = await entities([...W1], 'labels|descriptions|sitelinks|claims', new Map(), 3);
const PLC = await entities([...PL].filter(x => !NODES.has(x)), 'claims', new Map(), 3);
for (const [k, v] of [...WK, ...PLC]) if (!NODES.has(k)) NODES.set(k, v);
// genre names (rarity's "theme" reads them) and labels for the evidence text
const GEN = new Set(); for (const w of WK.values()) ids(w, 'P136').forEach(x => GEN.add(x));
const LB = await entities([...new Set([...LBL, ...GEN])].filter(x => !CH.has(x) && !WK.has(x)), 'labels|descriptions', new Map(), 3);
const lbl = i => CH.get(i) || WK.get(i) || LB.get(i);

// ---------- 4. subclass sets for the patterns ----------
const targets = new Set();
for (const p of QP) for (const m of p.q.matchAll(/VALUES \?\w+ \{([^}]*)\}|wdt:P279\* wd:(Q\d+)/g)) (m[1] || m[2]).match(/Q\d+/g).forEach(x => targets.add(x));
{ const got = await keep('wd-subclasses.json', 25, async () => { const o = {}; await pool([...targets], 2, async K => {
  const r = await sparql(`SELECT ?s WHERE { ?s wdt:P279* wd:${K} }`).catch(() => null);
  if (r) o[K] = r.map(b => qid(b.s.value));
}); return o; }); for (const [k, v] of Object.entries(got)) CL[k] = new Set(v); }
log(`subclass sets for ${Object.keys(CL).length}/${targets.size} classes`);

// ---------- 5. Wikipedia: lead text and category tags ----------
const WP = new Map(); // title -> {t,c}
{
  const WC = buckets('wp', 400, 25), all = [...new Set(chars.map(e => e.sitelinks?.enwiki?.title).filter(Boolean))], batches = [];
  for (const t of all) if (WC.has(t)) WP.set(t, WC.get(t));
  const titles = all.filter(t => !WC.has(t));
  for (let i = 0; i < titles.length; i += 20) batches.push(titles.slice(i, i + 20));
  let done = 0;
  await pool(batches, 2, async b => {
    let cont = {}, redir = {};
    for (let n = 0; n < 10; n++) {
      const j = await get('https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=extracts|categories&exintro=1&explaintext=1&exlimit=20&clshow=!hidden&cllimit=max&titles='
        + encodeURIComponent(b.join('|')) + Object.entries(cont).map(([k, v]) => `&${k}=${encodeURIComponent(v)}`).join('')).catch(() => null);
      if (!j) break;
      for (const r of j.query?.redirects || []) redir[r.to] = r.from;
      for (const pg of Object.values(j.query?.pages || {})) {
        const t = redir[pg.title] || pg.title, o = WP.get(t) || { t: '', c: [] };
        if (pg.extract && !o.t) o.t = pg.extract.slice(0, 3000);
        for (const k of pg.categories || []) o.c.push(k.title.replace(/^Category:/, ''));
        WP.set(t, o);
      }
      if (!j.continue) break; cont = j.continue;
    }
    if (++done % 200 == 0) log(`  wikipedia: ${done}/${batches.length}`);
  });
  for (const t of titles) WC.set(t, WP.get(t) || { t: '', c: [] }); WC.save();
  log(`${WP.size} Wikipedia articles (${titles.length} fetched)`);
}

// ---------- 6. readers (only matters for the well known: caps at Rookie/Skilled) ----------
{
  const d = new Date(), m = x => x.toISOString().slice(0, 7).replace('-', '') + '0100';
  const from = m(new Date(Date.UTC(d.getUTCFullYear() - 1, d.getUTCMonth(), 1))), to = m(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 0)));
  const famous = chars.filter(e => e.sitelinks?.enwiki && E.fameOf(e) >= 8);
  const VC = buckets('views', 50, 25);
  for (const e of famous) if (VC.has(e.id)) e.views = VC.get(e.id);
  await pool(famous.filter(e => e.views === undefined), 4, async e => {
    try {
      const j = await get(`https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/${encodeURIComponent(e.sitelinks.enwiki.title.replace(/ /g, '_'))}/monthly/${from}/${to}`, {}, 5);
      const v = (j?.items || []).map(x => x.views); e.views = v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0;
    } catch { e.views = -1; }
    if (e.views >= 0) VC.set(e.id, e.views);
    await sleep(100);
  });
  VC.save();
  log(`readers for ${famous.length} well-known characters (${famous.filter(e => e.views < 0).length} unknown)`);
}

// ---------- 7. fictional versions of real people ("Too smart"): kept off the fast path, the game checks them live ----------
const REAL = new Set();
{
  const people = new Set(), analogs = new Set();
  for (const e of chars) ids(e, 'P1074').forEach(x => people.add(x));
  const PE0 = await entities([...people], 'labels|aliases|claims', new Map(), 3), PE = new Map([...PE0].filter(([, e]) => ids(e, 'P31').includes('Q5'))); // real humans only: Hamlet is 'based on' Amleth, a legend
  for (const e of PE.values()) [e.labels?.en?.value, ...(e.aliases?.en || []).map(a => a.value)].filter(Boolean).forEach(n => {
    const k = norm(n); REAL.add(k); const w = k.split(' '); if (w.length > 1 && w[w.length - 1].length >= 4) REAL.add(w[w.length - 1]); // "Hitler", "Lincoln"
  });
  for (const e of chars) if (ids(e, 'P1074').some(x => PE.has(x))) analogs.add(e.id);
  for (const e of chars) if (analogs.has(e.id) || /\b(as depicted|as portrayed|fictional(i[sz]ed)? (version|depiction|portrayal) of)\b/i.test(e.descriptions?.en?.value || '')) { REAL.add(norm(e.labels.en.value)); e.real = 1; }
  log(`${analogs.size} fictional versions of ${people.size} real people; ${REAL.size} names left to the live check`);
}

// ---------- 8. work it all out, with the game's own code ----------
const DW = d => new Set(norm(d || '').split(' ').filter(w => w.length > 3 && !/^(fictional|character|characters|from|with|that|series|film|films|novel|comic|comics|book|video|game|games|anime|manga|television|universe|franchise|appearing|created|main|protagonist|antagonist|version)$/.test(w)));
const recs = [];
{
  // the game shares fame between duplicate entries of one character (a film and a comics version): same here
  const byName = new Map();
  for (const e of chars) { const k = norm(e.labels.en.value); (byName.get(k) || byName.set(k, []).get(k)).push(e); }
  for (const e of chars) {
    const f = E.fameOf(e), dw = DW(e.descriptions?.en?.value);
    e.fame = Math.max(f, ...byName.get(norm(e.labels.en.value)).filter(o => o !== e && [...DW(o.descriptions?.en?.value)].some(w => dw.has(w))).map(E.fameOf));
  }
  // their fan-wiki page, as the game finds it live: Wikidata's Fandom link, else the franchise wiki their description names
  const FWK = Object.keys(E.FW);
  for (const e of chars) {
    const v = (e.claims?.P6262 || []).map(x => x.mainsnak?.datavalue?.value).find(v => typeof v == 'string' && /^[a-z0-9-]+:./.test(v));
    if (v) { const i = v.indexOf(':'); e.fdw = [v.slice(0, i), v.slice(i + 1)]; continue; }
    const d = norm(e.descriptions?.en?.value || ''), w = d && FWK.find(w => E.FW[w][1].test(d));
    if (w && e.labels?.en?.value) e.fdw = [w, e.labels.en.value.replace(/ /g, '_')];
  }
  await fdFetch(chars.filter(e => e.fdw && !e.real).map(e => e.fdw), Date.now() + (DEADLINE - Date.now()) * .3);
  let n = 0, unk = 0;
  for (const e of chars) {
    if (e.real) continue;
    const name = e.labels.en.value, alias = (e.aliases?.en || []).map(a => a.value).filter(a => a.length > 1 && a.length < 40 && !/\|/.test(a)).slice(0, 10),
      desc = e.descriptions?.en?.value || '', wp = e.sitelinks?.enwiki?.title || '';
    const c = { id: e.id, name, alias, desc, wp, fame: e.fame, ok: true, ns: 1, n: 0, hf: 0, works: [], rank: 2 };
    // Wikidata pattern answers (Q), and the "earliest work" fallback for era questions (Q2)
    const Q = [], Q2 = [];
    for (const p of QP) {
      const a = ask(e.id, p.q); if (a === null) unk++; else if (a) Q.push(p.id);
      if (p.y) { const b = ask(e.id, p.q.replace(E.WD, E.WD2)); if (b) Q2.push(p.id); }
    }
    // country of origin, as originOf(): their own, else first appearance's, else the earliest work's
    let O = ids(e, 'P495');
    if (!O.length) O = ids(e, 'P4584').flatMap(w => ids(NODES.get(w), 'P495'));
    if (!O.length) {
      const r = [...ids(e, 'P1441'), ...ids(e, 'P1080')].flatMap(w => { const W = NODES.get(w), d = [...vals(W, 'P577'), ...vals(W, 'P571')].filter(x => x.t).map(x => tnum(x.t)).filter(Boolean).sort((a, b) => a.k - b.k)[0]; return ids(W, 'P495').map(k => ({ k, y: d?.y })); });
      const ys = r.filter(o => o.y != null).sort((a, b) => a.y - b.y);
      O = (ys.length ? r.filter(o => o.y === ys[0].y) : r).map(o => o.k);
    }
    // rarity's row, as rowOf()
    const works = [...new Set(['P1441', 'P4584', 'P179'].flatMap(P => ids(e, P)))].map(w => {
      const W = NODES.get(w); if (!W) return null;
      const wl = W.labels?.en?.value || '', wd = W.descriptions?.en?.value || '', g = ids(W, 'P136').map(x => lbl(x)?.labels?.en?.value).filter(Boolean).join(', ');
      return { n: wl || wd.replace(/ (directed|by|from) .*/, '') || '', t: `${wl} ${wd} ${g}`, sl: Object.keys(W.sitelinks || {}).length };
    }).filter(Boolean).sort((a, b) => b.sl - a.sl);
    const st = Object.values(e.claims || {}).reduce((s, l) => s + l.length, 0);
    const names = [name, ...alias].flatMap(x => x.split(/[\s.]+/)).filter(w => w.length > 3).map(w => w.toLowerCase());
    const R = { st, nw: works.length, h: works[0] ? { n: works[0].n, sl: works[0].sl } : null, tl: works.some(w => names.some(x => w.n.toLowerCase().includes(x))) ? 1 : 0,
      th: works[0] ? THEMED.filter(p => p.k[1].test(works[0].t)).map(p => p.id) : [] }; // rarity's "is the work about this?" per question
    // evidence text, as gather() builds it: Wikidata, Wikipedia and their fan-wiki page (AniList is left to the live check)
    const le = {}; for (const i of [...new Set([...E.LINK_I.flatMap(P => ids(e, P)), ...E.LINK_W.flatMap(P => ids(e, P))])].slice(0, 50)) { const x = lbl(i); if (x) le[i] = x; }
    const x = Object.fromEntries(Object.keys(e.claims || {}).map(P => [P, truthy(e, P)]));
    c.Q = Q; c.Q2 = Q2; c.O = O; c.R = R; c.v = e.views ?? (wp ? 0 : 0);
    c.evp = Promise.resolve(E.evFrom(c, x, le, WP.get(wp) || { t: '', c: [] }, e.fdw ? fdGet(...e.fdw) : NONE, null));
    if (c.v >= 0) E.PV[c.id] = c.v;
    const Y = [];
    for (const p of ASKS) { c.sf = null; c.sfp = null; if (await E.fits(c, p).catch(() => false)) Y.push(p.id); }
    // works' names, for "Name (Series)" guesses
    const w = [...new Set(['P1441', 'P4584', 'P8345', 'P1080', 'P179', 'P361', 'P7047', 'P463'].flatMap(P => ids(e, P)).map(i => lbl(i)?.labels?.en?.value).filter(Boolean))].slice(0, 10); // + enemy of, member of: "Joker (Batman)", "Itachi (Akatsuki)"
    recs.push({ id: e.id, n: name, a: alias, d: desc.slice(0, 140), f: c.fame, v: c.v, wp, w, Y, O, R }); // Q and Q2 are within Y wherever they'd say yes
    if (++n % 5000 == 0) log(`  worked out ${n}/${chars.length}`);
  }
  log(`worked out ${recs.length} characters (${unk} pattern answers unknown, ${netCalls} blocked network calls)`);
}

// ---------- 8b. AniList: anime and manga characters Wikidata doesn't have ----------
// The 5,000 most favourited first (AniList stops a sorted list at 100 pages), then every character by id, 50 at a time.
// Each answer is cached, so a build carries on where the last one stopped.
try {
  const seen = new Map(), got = new Set(); // name -> Wikidata records' text, to skip characters already in
  for (const r of recs) for (const n of [r.n, ...r.a]) { const k = norm(n); (seen.get(k) || seen.set(k, []).get(k)).push(norm(`${r.d} ${r.w.join(' ')}`)); }
  const F = `id favourites name{full alternative}gender description media(perPage:4,sort:POPULARITY_DESC){nodes{title{romaji english}format countryOfOrigin startDate{year}genres}}`;
  const QP_ = `query($p:Int){Page(page:$p,perPage:50){pageInfo{hasNextPage}characters(sort:FAVOURITES_DESC){${F}}}}`, QI = `query($ids:[Int]){Page(perPage:50){characters(id_in:$ids){${F}}}}`;
  let added = 0, dup = 0, fails = 0, streak = 0, fetched = 0; const alEnd = Date.now() + (DEADLINE - Date.now()) * .55; // AniList gets just over half the time left; fan wikis the rest
  async function fetchAL(cf, query, variables) { // cached; null when out of time
    let j = cget(cf);
    if (j && Date.now() - (j.at || 0) < 60 * 864e5) return j;
    for (;;) {
      if (late() || Date.now() > alEnd) return null;
      j = await get('https://graphql.anilist.co', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables }) }, 4).catch(() => { fails++; streak++; return null; });
      if (j?.data) { streak = 0; j.at = Date.now(); cput(cf, j); fetched++; await sleep(2100); return j; } // AniList allows 30-90 requests a minute
      if (streak >= 5) { log(`  anilist: 5 failures in a row; pausing 2 minutes`); await sleep(120000); streak = 0; }
    }
  }
  async function take(list) {
    for (const x of list) {
      const full = x.name?.full; if (!full || !LATIN.test(full) || got.has(x.id)) continue; got.add(x.id);
      const a = E.alMap(x, full), titles = a.w.filter(t => t.length > 2);
      if ([full, ...a.alt].some(n => (seen.get(norm(n)) || []).some(t => titles.some(w => t.includes(w))))) { dup++; continue; } // already in from Wikidata
      const alias = a.alt.filter(n => LATIN.test(n) && n.length > 1 && n.length < 40).slice(0, 10), id = 'AL' + x.id;
      const c = { id, name: full, alias, desc: `fictional character from ${a.from}`, wp: '', fame: Math.min(120, Math.round(a.fav / 100)), ok: true, ns: 1, n: 0, hf: 0, works: [], rank: 2, al: 1, v: 0 };
      c.evp = Promise.resolve(E.evFrom(c, {}, {}, { t: '', c: [] }, { t: '', c: [] }, [a]));
      const Y = []; for (const p of ASKS) { c.sf = null; if (await E.fits(c, p).catch(() => false)) Y.push(p.id); }
      const w = [...new Set(x.media.nodes.flatMap(n => [n.title.english, n.title.romaji]).filter(Boolean))].slice(0, 6);
      recs.push({ id, n: full, a: alias, d: c.desc.slice(0, 140), f: c.fame, v: 0, wp: '', w, Y, O: [], al: 1 });
      added++;
    }
  }
  let page = 1, start = 1, stopped = false;
  for (; page <= 100; page++) { const j = await fetchAL(`al/${page}.json`, QP_, { p: page }); if (!j) { stopped = true; break; } await take(j.data.Page.characters || []); }
  const MAXID = +(process.env.AL_MAXID || 340000), empty = [];
  for (; !stopped && start <= MAXID; start += 50) {
    const j = await fetchAL(`al/ids-${start}.json`, QI, { ids: Array.from({ length: 50 }, (_, i) => start + i) });
    if (!j) { stopped = true; break; }
    await take(j.data.Page.characters || []);
    if ((start - 1) % 25000 == 0) log(`  anilist: ids to ${start + 49}, ${added} added, ${dup} already in`);
  }
  log(`AniList: ${added} characters added, ${dup} already in (${fetched} fetched, ${fails} failed; ${stopped ? `stopped at id ${start}, carrying on next build` : 'all ids read'})`);
} catch (e) { log('AniList step failed (store still written without it):', e.stack); }

// ---------- 8c. Fan wikis: characters only they have ----------
// Names, series and page from each wiki's character categories (and subcategories, two levels down); the answers the
// series alone settles (Naruto: anime, ninja…) are worked out here, the rest is checked live from the page.
// The game's own wikis (FW) plus EXTRA below: franchises picked by working back from the questions (soaps, sitcoms,
// fighting games, RPGs, mecha, magical girls, isekai, kids' books, comic strips…). The Villains and Heroes wikis are
// read whole (nearly every article is a character) and go last, so the characters already in are recognised.
const EXTRA = `eastenders|EastEnders;homeandaway|Home and Away;daysofourlives|Days of Our Lives;theyoungandtherestless|The Young and the Restless;doctors|Doctors (TV series);neighbours|Neighbours;emmerdale|Emmerdale;coronationstreet|Coronation Street;hollyoaks|Hollyoaks;theoffice|The Office;friends|Friends;brooklyn99|Brooklyn Nine-Nine;parksandrecreation|Parks and Recreation;seinfeld|Seinfeld;frasier|Frasier;bigbangtheory|The Big Bang Theory;fawltytowers|Fawlty Towers;onlyfoolsandhorses|Only Fools and Horses;himym|How I Met Your Mother;streetfighter|Street Fighter|g;tekken|Tekken|g;snk|SNK|g;blazblue|BlazBlue|g;soulcalibur|Soulcalibur|g;kof|The King of Fighters|g;mortalkombat|Mortal Kombat|g;genshin-impact|Genshin Impact|g;honkai-star-rail|Honkai: Star Rail|g;masseffect|Mass Effect|g;dragonage|Dragon Age|g;dragonquest|Dragon Quest|g;overwatch|Overwatch|g;apexlegends|Apex Legends|g;borderlands|Borderlands|g;gearsofwar|Gears of War|g;warhammer40k|Warhammer 40,000|g;roalddahl|Roald Dahl's books;mrmen|Mr. Men;goosebumps|Goosebumps;thomasthetankengine|Thomas & Friends;redwall|Redwall;narnia|The Chronicles of Narnia;wimpykid|Diary of a Wimpy Kid;divergent|Divergent;percyjackson|Percy Jackson;shadowhunters|The Shadowhunter Chronicles;calvinandhobbes|Calvin and Hobbes (comic strip);popeye|Popeye (comic strip);tintin|The Adventures of Tintin (comic);asterix|Asterix (comic);dilbert|Dilbert (comic strip);gundam|Gundam (mecha anime);evangelion|Neon Genesis Evangelion (mecha anime);codegeass|Code Geass (mecha anime);prettycure|Pretty Cure (magical girl anime);sailormoon|Sailor Moon (magical girl anime);overlord|Overlord (isekai);rezero|Re:Zero (isekai);mushokutensei|Mushoku Tensei (isekai);konosuba|KonoSuba (isekai);swordartonline|Sword Art Online (isekai);mario|Super Mario|g;kirby|Kirby|g;sonic|Sonic the Hedgehog|g;spyro|Spyro|g;crashbandicoot|Crash Bandicoot|g;zelda|The Legend of Zelda|g;donkeykong|Donkey Kong|g;pikmin|Pikmin|g;animalcrossing|Animal Crossing|g;metroid|Metroid|g;splatoon|Splatoon|g;pokemon|Pokémon|g;beyblade|Beyblade;bakugan|Bakugan;yugioh|Yu-Gi-Oh!;transformers|Transformers (Hasbro);looneytunes|Looney Tunes;tomandjerry|Tom and Jerry;spongebob|SpongeBob SquarePants;avatar|Avatar: The Last Airbender;dannyphantom|Danny Phantom;fairlyoddparents|The Fairly OddParents;adventuretime|Adventure Time;regularshow|Regular Show;gravityfalls|Gravity Falls;rickandmorty|Rick and Morty;futurama|Futurama;stevenuniverse|Steven Universe;americandad|American Dad!;simpsons|The Simpsons;kingofthehill|King of the Hill;archer|Archer;southpark|South Park;bojackhorseman|BoJack Horseman;bobsburgers|Bob's Burgers;peppapig|Peppa Pig;bluey|Bluey;paw-patrol|PAW Patrol;bleach|Bleach;dragonball|Dragon Ball;jojo|JoJo's Bizarre Adventure;hunterxhunter|Hunter × Hunter;fairytail|Fairy Tail;myheroacademia|My Hero Academia;jujutsu-kaisen|Jujutsu Kaisen;chainsaw-man|Chainsaw Man;demonslayer|Demon Slayer;attackontitan|Attack on Titan;onepunchman|One-Punch Man;deathnote|Death Note;mob-psycho-100|Mob Psycho 100;haikyuu|Haikyu!! (sports anime);tokyoghoul|Tokyo Ghoul;inazuma-eleven|Inazuma Eleven (sports);frieren|Frieren;oshinoko|Oshi no Ko;danganronpa|Danganronpa|g;dandadan|Dandadan;aceattorney|Ace Attorney (Capcom)|g;silenthill|Silent Hill|g;touhou|Touhou Project|g;deltarune|Deltarune|g;minecraft|Minecraft|g;poppyplaytime|Poppy Playtime|g;leagueoflegends|League of Legends|g;dota2|Dota 2|g;diablo|Diablo|g;yakuza|Yakuza (Sega)|g;xenogears|Xenogears|g;suikoden|Suikoden|g;atelier|Atelier|g;nier|NieR|g;wheeloftime|The Wheel of Time (novel);discworld|Discworld (novel);dune|Dune (novel);hitchhikers|The Hitchhiker's Guide to the Galaxy;foundation|Foundation (novel);memory-alpha|Star Trek;twinpeaks|Twin Peaks;strangerthings|Stranger Things;breakingbad|Breaking Bad;greysanatomy|Grey's Anatomy;thesopranos|The Sopranos;house|House (TV series);er|ER (TV series);vampirediaries|The Vampire Diaries;lost|Lost (TV series);trueblood|True Blood;charmed|Charmed;smallville|Smallville;arrow|the Arrowverse (DC);gotham|Gotham (DC);titans|Titans (DC);agentsofshield|the Marvel Cinematic Universe;warriors|Warriors (novel series);dc|DC Comics;marvel|Marvel Comics;disney|Disney;dreamworks|DreamWorks;muppet|the Muppets and Sesame Street;starwars|Star Wars;harrypotter|Harry Potter (Wizarding World);tardis|Doctor Who;lego|Lego`.split(';').map(x => x.split('|'));
try {
  const have = new Map(); // name -> descriptions/works already in, to skip characters already in
  const remember = (k, t) => (have.get(k) || have.set(k, []).get(k)).push(t.toLowerCase());
  for (const r of recs) for (const n of [r.n, ...(r.a || [])]) remember(norm(n), `${r.d} ${(r.w || []).join(' ')}`); // the wikis' series patterns are lowercase
  const esc = s => s.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const W = new Map(); // wiki -> [label, series regex (lowercase), game?]
  for (const [w, f] of Object.entries(E.FW)) W.set(w, [f[0], f[1], E.FG.has?.(w)]);
  for (const [w, label, g] of EXTRA) if (!W.has(w)) W.set(w, [label, new RegExp(esc(label.replace(/\s*\(.*\)$/, '').replace(/^the /i, ''))), !!g]);
  const BIG = new Set(['marvel', 'dc', 'starwars', 'warriors', 'tardis', 'memory-alpha', 'disney', 'simpsons', 'spongebob', 'genshin-impact']);
  const CAP = +(process.env.FD_CAP || 40000), BIGCAP = 150000;
  const CATS = ['Characters', 'Individuals', 'Males', 'Females', 'Male characters', 'Female characters', 'Humans', 'Character', 'Characters (franchise)', 'Muppet Characters', 'Sesame Street Characters', '20th century individuals', '21st century individuals', '19th century individuals'];
  const SKIP = /^(list of|lists of|category:|template:|file:|user:)|\/|\b(episode|chapter|volume|season|disambiguation|gallery|transcript|appearances|relationships|history|quotes|soundtrack|merchandise|timeline)\b/i;
  const SUBSKIP = /image|gallery|stub|episode|location|place|item|weapon|organi[sz]ation|group|team|template|quote|song|music|staff|voice|actor|actress|cast|crew|real.world|merch|redirect|disambig|object|vehicle|ship|planet|species list|book|comic|issue|card/i;
  let added = 0, dupd = 0, done = 0;
  async function api(w, q, cf) { // one cached API call
    let j = cget(cf);
    if (!j || Date.now() - (j.at || 0) > 45 * 864e5) {
      if (late()) return null;
      j = await get(`https://${w}.fandom.com/api.php?format=json&${q}`, {}, 3).catch(() => null);
      if (j?.query) { j.at = Date.now(); cput(cf, j); await sleep(200); }
    }
    return j;
  }
  async function members(w, cat, type, onPage) { // every member of one category (ns0 pages or subcategories)
    let cont = '';
    for (let pg = 0; pg < 400; pg++) {
      const j = await api(w, `action=query&list=categorymembers&cmtype=${type}&cmlimit=500&cmtitle=Category:${encodeURIComponent(cat)}${cont}`, `fd/${w}/c-${type}-${cat.replace(/[^\w-]/g, '_')}/${pg}.json`);
      for (const m of j?.query?.categorymembers || []) if (onPage(m.title) === false) return;
      if (!j?.continue?.cmcontinue) return; cont = '&cmcontinue=' + encodeURIComponent(j.continue.cmcontinue);
    }
  }
  async function allPages(w, onPage) { // whole wiki, for wikis that are nothing but characters
    let cont = '';
    for (let pg = 0; pg < 400; pg++) {
      const j = await api(w, `action=query&list=allpages&apnamespace=0&apfilterredir=nonredirects&aplimit=500${cont}`, `fd/${w}/all/${pg}.json`);
      for (const m of j?.query?.allpages || []) if (onPage(m.title) === false) return;
      if (!j?.continue?.apcontinue) return; cont = '&apcontinue=' + encodeURIComponent(j.continue.apcontinue);
    }
  }
  async function addWiki(w, label, re, game, cross) {
    const cap = BIG.has(w) || cross ? BIGCAP : CAP, seenW = new Set(), pending = []; let n = 0;
    const take = t => {
      if (n >= cap) return false;
      if (SKIP.test(t)) return;
      const paren = (t.match(/\(([^)]*)\)\s*$/) || [])[1] || '', name = t.replace(/\s*\([^)]*\)\s*$/, '').trim(), k = norm(name);
      if (!name || name.length > 40 || !LATIN.test(name) || seenW.has(k) || /^(the )?(list|history|timeline)\b/i.test(name)) return; seenW.add(k);
      // cross-franchise wikis (Villains, Heroes): the series is in brackets ("Joker (DC)")
      const series = cross ? (paren && !/^(\d{4}|film|tv|novel|book|game|video game|comics?|anime|manga|character)$/i.test(paren) ? paren : '') : label;
      const known = have.get(k) || [];
      if (cross ? known.some(x => !series || x.includes(series.toLowerCase())) : known.some(x => re.test(x))) { dupd++; return; } // already in, same series
      pending.push([t, name, series]); n++;
    };
    if (cross) await allPages(w, take);
    else {
      const cats = new Set(CATS), done2 = new Set();
      for (let depth = 0; depth < 3 && n < cap; depth++) {
        const next = new Set();
        for (const cat of cats) {
          if (done2.has(cat) || n >= cap) continue; done2.add(cat);
          await members(w, cat, 'page', take);
          if (depth < 2) await members(w, cat, 'subcat', t => { const c = t.replace(/^Category:/, ''); if (!SUBSKIP.test(c) && next.size < 150) next.add(c); });
        }
        cats.clear(); for (const c of next) cats.add(c);
      }
    }
    await fdFetch(pending.map(p => [w, p[0]]), DEADLINE - 3 * 60000, 2); // their pages: summary, categories (Males, Deceased, Dragons…), character box
    for (const [t, name, series] of pending) {
      const id = `FD:${w}:${t}`, kind = cross == 'v' ? 'villain' : cross == 'h' ? 'hero' : 'character';
      const desc = `fictional ${game ? 'video game ' : ''}${kind}${series ? ' from ' + series : ''}`;
      const c = { id, name, alias: [], desc, wp: '', fame: 0, ok: true, ns: 1, n: 0, hf: 0, works: [], rank: 2, al: 1, v: 0, fd: `${w}:${t}` };
      c.evp = Promise.resolve(E.evFrom(c, {}, {}, NONE, fdGet(w, t), null));
      const Y = []; for (const p of ASKS) { c.sf = null; if (await E.fits(c, p).catch(() => false)) Y.push(p.id); }
      recs.push({ id, n: name, a: [], d: desc.slice(0, 140), f: 0, v: 0, wp: '', w: series ? [series] : [], Y, O: [], al: 1, fd: c.fd });
      remember(norm(name), `${desc}`); added++;
    }
    return n;
  }
  await pool([...W.keys()], 4, async w => {
    const [label, re, game] = W.get(w);
    await addWiki(w, label, re, game, false);
    if (++done % 50 == 0) log(`  fan wikis: ${done}/${W.size}, ${added} added, ${dupd} already in`);
  });
  for (const [w, kind] of [['villains', 'v'], ['hero', 'h']]) { const n = await addWiki(w, '', null, false, kind); log(`  ${w} wiki: ${n} characters`); }
  log(`Fan wikis: ${added} characters added from ${W.size + 2} wikis, ${dupd} already in`);
} catch (e) { log('Fan-wiki step failed (store still written without it):', e.stack); }

// ---------- 8b. characters added by hand (tools/manual-characters.json): well known, but in no database ----------
try {
  const M = JSON.parse(readFileSync(new URL('./manual-characters.json', import.meta.url), 'utf8')).chars, have = new Set(recs.map(r => r.id));
  for (const c of M) { const id = 'FD:manual:' + c.n; if (have.has(id)) continue;
    recs.push({ id, n: c.n, a: c.a || [], d: c.d || '', f: c.f || 0, v: 0, wp: '', w: c.w || [], Y: c.Y || [], O: [], al: 1, fd: 'manual:' + c.n }); }
  log(`${M.length} characters added by hand`);
} catch (e) { log('manual characters skipped:', e.message); }

// ---------- 8d. the hand-made answer index (tools/known/<question>.txt): every character listed there counts ----------
// Same matching as the game's known() for db.js lists, but done once here so the lists never reach the browser.
try {
  const dir = new URL('./known/', import.meta.url), byWord = new Map(); let entries = 0;
  for (const f of readdirSync(dir)) {
    const q = f.replace(/\.txt$/, ''); if (!ASKS.some(p => p.id == q)) continue;
    for (const line of readFileSync(new URL(f, dir), 'utf8').split('\n')) {
      const [a, g] = line.trim().split('@'); const e = norm(a || '').split(' ').filter(Boolean); if (!e.length) continue;
      let guard = null; if (g) try { guard = new RegExp(g.replace(/_/g, ' '), 'i'); } catch { guard = /$^/; } // a broken guard matches nothing entries++;
      (byWord.get(e[0]) || byWord.set(e[0], []).get(e[0])).push([q, e, guard]);
    }
  }
  let added = 0;
  for (const r of recs) {
    const names = [r.n, ...(r.a || [])].map(norm).filter(Boolean).map(n => n.split(' ')), seen = new Set();
    for (const w of new Set(names.flat())) for (const [q, e, guard] of byWord.get(w) || []) {
      if (seen.has(q) || (r.Y || []).includes(q)) continue;
      // stricter than the game's known(): every stored character is tagged, so a loose match would hit thousands of namesakes.
      // Full name (or reversed) for multi-word entries; a one-word entry needs the whole name (fame 3+) or, as the first/last
      // word of a short name, a well-known character (fame 8+); a "@series" guard lifts the fame limits.
      const ej = e.join(' '), rev = [...e].reverse().join(' '), f = r.f || 0;
      const exact = names.some(ws => { const j = ws.join(' '); return j == ej || e.length > 1 && j == rev; });
      const part = e.length == 1 && names.some(ws => ws.length <= 3 && (ws[0] == e[0] || ws.at(-1) == e[0]));
      const hit = exact && (e.length > 1 || f >= 3 || guard) || part && (f >= 8 || guard);
      if (!hit || guard && !guard.test(`${r.d || ''} ${(r.w || []).join(' ')} ${(r.a || []).join(' ')}`)) continue;
      (r.Y ||= []).push(q); seen.add(q); added++;
    }
  }
  log(`hand-made answer index: ${entries} entries, ${added} answers added`);
} catch (e) { log('hand-made answer index skipped:', e.message); }

// ---------- 9. write ----------
if (existsSync(OUT)) rmSync(OUT, { recursive: true });
mkdirSync(`${OUT}/n`, { recursive: true }); mkdirSync(`${OUT}/c`, { recursive: true });
const shard = k => { const s = k.slice(0, 2).replace(/[^a-z0-9]/g, '_'); return s.length == 2 ? s : s + '_'; };
const N = Object.create(null); // shard -> { key: [ids] } (no prototype: a character called "constructor" broke a build)  ("~key" = one word of a longer name, e.g. "luffy")
// a real person's name stays off the fast path, unless a well-known character is called that too (Cinderella, Lincoln Loud)
const add = (k, id, fame, tok) => { if (!k || k.length < 2 || REAL.has(k) && (tok || !(fame >= 15))) return; const s = shard(k), K = (tok ? '~' : '') + k; const m = N[s] ||= Object.create(null); (m[K] ||= []).push([id, fame]); };
for (const r of recs) {
  const full = new Set([r.n, ...r.a].map(norm).filter(Boolean));
  for (const k of full) add(k, r.id, r.f);
  const ws = norm(r.n).split(' ');
  if (ws.length > 1) for (const w of new Set([ws[0], ws[ws.length - 1]])) if (w.length >= 3 && !full.has(w)) add(w, r.id, r.f, 1);
}
let keys = 0;
for (const [s, m] of Object.entries(N)) {
  for (const k of Object.keys(m)) {
    m[k] = m[k].sort((a, b) => b[1] - a[1]).map(x => x[0]);
    if (k[0] == '~' && m[k].length > 40) m[k] = m[k].slice(0, 40); // a shared first name ("Annabeth", "Dumbledore"): the best-known few, not none
    keys++;
  }
}
// big two-letter files ("ma") are split by three letters; the game learns which from meta.json
const split = [];
for (const [s, m] of Object.entries(N)) {
  const body = JSON.stringify(m);
  if (body.length < 120000) { writeFileSync(`${OUT}/n/${s}.json`, body); continue; }
  split.push(s); const sub = Object.create(null);
  for (const [k, v] of Object.entries(m)) { const b = k.replace(/^~/, ''), t = (b.slice(0, 3).replace(/[^a-z0-9]/g, '_') + '__').slice(0, 3); (sub[t] ||= Object.create(null))[k] = v; }
  for (const [t, mm] of Object.entries(sub)) writeFileSync(`${OUT}/n/${t}.json`, JSON.stringify(mm));
}
const C = Object.create(null);
const shardId = id => /^FD:/.test(id) ? [...id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % SHARDS : +id.replace(/\D/g, '') % SHARDS;
for (const r of recs) { const s = shardId(r.id); const { id, ...rest } = r; for (const k of ['a', 'w', 'Y', 'O']) if (!rest[k].length) delete rest[k]; if (!rest.wp) delete rest.wp; (C[s] ||= Object.create(null))[id] = rest; }
for (let s = 0; s < SHARDS; s++) writeFileSync(`${OUT}/c/${s}.json`, JSON.stringify(C[s] || {}));
// the better-known characters' names in one small file, for typo-matching anywhere in a name: the name files are split
// by their first two or three letters, so "Mikey Mouse" (a slip in the third letter) would never meet Mickey Mouse
{ const F = Object.create(null);
  for (const r of recs) if ((r.f || 0) >= 5) {
    const full = [r.n, ...r.a].map(norm).filter(Boolean), ws = r.f >= 15 ? full.flatMap(k => k.split(' ')).filter(w => w.length >= 4) : []; // "Narto": Naruto Uzumaki
    for (const k of new Set(full)) if (k.length >= 4 && (!REAL.has(k) || r.f >= 15)) (F[k] ||= []).push([r.id, r.f]);
    for (const w of new Set(ws)) if (!full.includes(w)) (F['~' + w] ||= []).push([r.id, r.f]); // one word of the name: a weaker match
  }
  for (const k of Object.keys(F)) F[k] = F[k].sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]);
  writeFileSync(`${OUT}/fam.json`, JSON.stringify(F)); log(`fam.json: ${Object.keys(F).length} names`); }
writeFileSync(`${OUT}/meta.json`, JSON.stringify({ built: new Date().toISOString().slice(0, 16).replace(/[-:T]/g, ''), characters: recs.length, keys, shards: SHARDS, split, asks: ASKS.map(p => p.id) })); // asks: the questions every stored character was checked against
log(`wrote ${OUT}/: ${recs.length} characters, ${keys} names, ${Object.keys(N).length} name shards`);
