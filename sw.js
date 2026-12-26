/* Réseau d'abord, copie locale si l'iPhone est hors ligne. */
const CACHE='mes-lectures',FILES=['./','books.json','lecteurs.js','lecteurs.css','etageres.js','tranches.js','bilan.js','duo.js','duo.css','badges.js','badges.css','titres.json','resumes.json','etageres.css','manifest.webmanifest','icon-192.png','fonts/figtree-latin-wght-normal.woff2','logo.webp','sceau.webp','fonts/cinzel-latin-700-normal.woff2','fonts/oswald-latin-600-normal.woff2','fonts/playfair-display-latin-700-normal.woff2','fonts/eb-garamond-latin-wght-normal.woff2'];
addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(registration.scope))return;
  e.respondWith(fetch(e.request.url,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(CACHE).then(x=>x.put(e.request,c)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r??Response.error())))});
