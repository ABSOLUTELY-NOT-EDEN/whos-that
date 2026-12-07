// Network first, always: players get the newest version whenever they're online. The cached copy is only a fallback
// so the game still opens offline (lookups need the internet, but stats, archive and results show).
const C='whos-that-v1';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 if(e.request.method!='GET'||u.origin!=location.origin)return; // Wikidata, fan wikis etc. go straight to the network
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r})
  .catch(()=>caches.match(e.request).then(r=>r||caches.match('./'))))});
