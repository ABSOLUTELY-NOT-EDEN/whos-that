// No fetch handler on purpose. A service worker that answers fetches has to wake up first, and after half a minute
// idle that took up to 10-20 seconds on some devices, stalling every lookup (store, Wikidata, fan wikis).
// Without one the browser goes straight to the network and its own HTTP cache (store files carry the build id,
// so they're cached normally). This worker only stays so the game can still be installed on phones,
// and it clears out the old offline copy that the previous version kept.
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
