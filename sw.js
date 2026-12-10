// Network first, always: players get the newest version whenever they're online. The cached copy is only a fallback
// so the game still opens offline (lookups need the internet, but stats, archive and results show).
const C='whos-that-v2';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 if(e.request.method!='GET'||u.origin!=location.origin)return; // Wikidata, fan wikis etc. go straight to the network
 // The character store changes once a month: answer from the cache at once, refresh it in the background.
 if(u.pathname.includes('/store/')&&!u.pathname.endsWith('meta.json')){e.respondWith(caches.open(C).then(async x=>{const hit=await x.match(e.request),
   net=fetch(e.request).then(r=>{if(r.ok)x.put(e.request,r.clone());return r});if(hit){e.waitUntil(net.catch(()=>0));return hit}return net}));return}
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r})
  .catch(()=>caches.match(e.request).then(r=>r||caches.match('./'))))});
