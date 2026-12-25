/* Réseau d'abord, copie locale si l'iPhone est hors ligne. */
const CACHE='mes-lectures',FILES=['./','books.json','lecteurs.js','lecteurs.css','etageres.js','etageres.css','manifest.webmanifest','icon-192.png','fonts/figtree-latin-wght-normal.woff2','fonts/young-serif-latin-400-normal.woff2'];
addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(registration.scope))return;
  e.respondWith(fetch(e.request.url,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(CACHE).then(x=>x.put(e.request,c)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r??Response.error())))});
