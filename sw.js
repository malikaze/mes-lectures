/* Pages, code et données : réseau d'abord, copie locale si l'iPhone est hors ligne.
   Images et polices : la copie locale d'abord, pour qu'elles soient là dès l'ouverture, puis on vérifie en arrière-plan.
   Couvertures d'Open Library : gardées dans IMAGES (chacune passe par trois adresses et n'est gardée que 3 heures par le navigateur). index.html y fait le ménage. */
const CACHE='mes-lectures',FILES=['./','langue.js','langues/en.js','langues/resumes-en.json','books.json','lecteurs.js','lecteurs.css','stories.js','stories.css','etageres.js','tranches.js','bilan.js','duo.js','duo.css','badges.js','badges.css','titres.json','resumes.json','etageres.css','manifest.webmanifest','icon-192.png','fonts/figtree-latin-wght-normal.woff2','logo.webp','sceau.webp','fonts/grenze-gotisch-latin-wght-normal.woff2','fonts/cinzel-latin-700-normal.woff2','fonts/oswald-latin-600-normal.woff2','fonts/playfair-display-latin-700-normal.woff2','fonts/eb-garamond-latin-wght-normal.woff2'];
const IMAGES='mes-lectures-images',FIXE=/\.(webp|png|woff2)$/;
addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(clients.claim()));
const net=async(e,q)=>{const r=await fetch(q.url,{cache:'no-cache'});if(r.ok){const c=r.clone();e.waitUntil(caches.open(CACHE).then(x=>x.put(q,c)))}return r};
/* nouvelle version publiée : les anciennes images de l'application ne doivent pas s'afficher une dernière fois */
const page=async(e,q)=>{const r=await net(e,q);try{const v=(await r.clone().text()).match(/const V='(\d+)'/)?.[1],c=await caches.open(CACHE),old=await(await c.match('version'))?.text();if(v&&v!==old){for(const k of await c.keys())if(/\.(webp|png)$/.test(new URL(k.url).pathname))await c.delete(k);await c.put('version',new Response(v))}}catch(x){console.warn(x)}return r};
const local=q=>caches.open(CACHE).then(c=>c.match(q,{ignoreSearch:true})).then(r=>r??Response.error());
const fixe=async(e,q)=>{const old=await(await caches.open(CACHE)).match(q);if(!old)return net(e,q);e.waitUntil(net(e,q).catch(()=>{}));return old};
const couverture=async(e,q)=>{const c=await caches.open(IMAGES),old=await c.match(q.url);if(old&&(old.ok||Date.now()-old.headers.get('x-le')<6048e5))return old;
  let r;try{r=await fetch(q.url,{mode:'cors',credentials:'omit',cache:'reload'})}catch{return fetch(q)}
  /* « cette couverture n'existe pas » est retenu une semaine, pour passer tout de suite à la suivante */
  if(r.status===404)e.waitUntil(c.put(q.url,new Response(null,{status:404,headers:{'x-le':Date.now()}})).catch(()=>{}));
  /* une image vide de quelques octets veut dire « pas de couverture » : on ne la garde pas */
  if(r.ok){const k=r.clone();e.waitUntil(k.blob().then(b=>b.size>500&&b.type.startsWith('image/')&&c.put(q.url,new Response(b,{headers:{'content-type':b.type}}))).catch(()=>{}))}return r};
addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;
  if(q.destination==='image'&&q.url.startsWith('https://covers.openlibrary.org/'))return e.respondWith(couverture(e,q));
  if(!q.url.startsWith(registration.scope))return;
  e.respondWith((q.mode==='navigate'?page(e,q):FIXE.test(new URL(q.url).pathname)?fixe(e,q):net(e,q)).catch(()=>local(q)))});
