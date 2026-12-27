/* Badges de lecture. Ils se déduisent des livres et des jours lus : rien n'est à enregistrer, et annuler une lecture reprend le badge.
   Seuls restent gardés les badges récents déjà montrés sur cet appareil (CLE : id -> dates) et les lectures à deux finies (prefs.duos). Images : dossier badges/. */
globalThis.Badges=app=>{
const{$,esc,pl,num,fmt,today,shift,head,show}=app,CLE='mes-lectures-badges';
const FAMILLES={livres:tx('Mes livres finis'),mois:tx('Mes grands mois'),rythme:tx('Mon rythme'),gouts:tx('Mes goûts')};
/* [famille, nom, comment l'obtenir, phrase quand on le gagne, tableau] */
const B={
fini:['livres',tx('Point final'),tx('Termine un livre.'),tx('Tu as terminé un livre.'),tx('Renoir, Bouquet de chrysanthèmes, 1881')],
livres5:['livres',tx('La pile monte'),tx('Termine 5 livres.'),tx('Tu as terminé 5 livres.'),tx('Corot, Une femme lisant, 1869-1870')],
livres10:['livres',tx('La tête haute'),tx('Termine 10 livres.'),tx('Tu as terminé 10 livres.'),tx('Bronzino, Portrait d’un jeune homme, vers 1530')],
livres25:['livres',tx('Puits de science'),tx('Termine 25 livres.'),tx('Tu as terminé 25 livres.'),tx('Le Greco, Saint Jérôme, vers 1610')],
livres50:['livres',tx('Triomphe'),tx('Termine 50 livres.'),tx('Tu as terminé 50 livres.'),tx('Lo Scheggia, Le Triomphe de la Renommée, vers 1449')],
mois3:['mois',tx('Jamais deux sans trois'),tx('Termine 3 livres dans le même mois.'),tx('Tu as terminé 3 livres ce mois-ci.'),tx('Goya, Manuel Osorio, 1787-1788')],
mois5:['mois',tx('Raz-de-marée'),tx('Termine 5 livres dans le même mois.'),tx('Tu as terminé 5 livres ce mois-ci.'),tx('Hokusai, La Grande Vague, vers 1830-1832')],
mois10:['mois',tx('Mois en or'),tx('Termine 10 livres dans le même mois.'),tx('Tu as terminé 10 livres ce mois-ci.'),tx('Regnault, Salomé, 1870')],
objectif:['mois',tx('Mission accomplie'),tx('Atteins ton objectif de l’année.'),tx('Tu as atteint ton objectif de l’année.'),tx('Crivelli, Saint Georges, 1472')],
jours7:['rythme',tx('Sept sur sept'),tx('Lis 7 jours de suite.'),tx('Tu as lu 7 jours de suite.'),tx('Villers, Charlotte du Val d’Ognes, 1801')],
jours30:['rythme',tx('Rien ne m’arrête'),tx('Lis 30 jours de suite.'),tx('Tu as lu 30 jours de suite.'),tx('Bastien-Lepage, Jeanne d’Arc, 1879')],
pages100:['rythme',tx('Encore un chapitre'),tx('Lis 100 pages en un jour.'),tx('Tu as lu 100 pages en un jour.'),tx('Van der Neer, La Lectrice, XVIIe siècle')],
nuit:['rythme',tx('À la bougie'),tx('Note ta lecture entre minuit et 4 h.'),tx('Tu lisais encore après minuit.'),tx('La Tour, La Madeleine pénitente, vers 1640')],
traite:['rythme',tx('D’une traite'),tx('Commence et termine un livre le même jour.'),tx('Tu as dévoré un livre en un jour.'),tx('Cot, La Tempête, 1880')],
pave:['gouts',tx('J’ai survécu au pavé'),tx('Termine un livre de 600 pages ou plus.'),tx('Tu as terminé un livre de 600 pages ou plus.'),tx('Claesz, Nature morte au crâne, 1628')],
coeur:['gouts',tx('Coup de cœur'),tx('Donne 5 étoiles à un livre.'),tx('Tu as donné 5 étoiles à un livre.'),tx('Fragonard, Le Billet doux, vers 1770')],
romance:['gouts',tx('Cœur d’artichaut'),tx('Termine 3 romances.'),tx('Tu as terminé 3 romances.'),tx('Cot, Le Printemps, 1873')],
fantasy:['gouts',tx('Autre monde'),tx('Termine 3 livres de fantasy.'),tx('Tu as terminé 3 livres de fantasy.'),tx('La Licorne se repose dans un jardin, 1495-1505')],
thriller:['gouts',tx('Sang-froid'),tx('Termine 3 thrillers, policiers ou livres d’horreur.'),tx('Tu as terminé 3 livres qui font frissonner.'),tx('Cranach, Judith, vers 1530')],
curieux:['gouts',tx('Esprit curieux'),tx('Termine des livres de 5 genres différents.'),tx('Tu as lu 5 genres différents.'),tx('Collier, Vanité, 1662')],
duo:['gouts',tx('Sous la même lune'),tx('Termine une lecture à deux.'),tx('Vous avez fini le livre tous les deux.'),tx('Friedrich, Deux hommes contemplant la lune, vers 1825-1830')]};
const IDS=Object.keys(B),PLUSIEURS=['fini','mois3','mois5','mois10','objectif','jours7','jours30','pages100','nuit','traite','pave','coeur','duo'];

/* ---------- ce qui est gagné : id -> {n: combien de fois, r: dates d'hier et d'aujourd'hui, d: dernière date, l: livre, p: [où j'en suis, sur combien]} ---------- */
const calcul=()=>{const{books,months,prefs}=app.data(),R={},met=(id,dates,p,l)=>{const d=dates.filter(Boolean).sort();R[id]={t:d,n:dates.length,r:d.filter(x=>x.length===10&&x>=shift(today(),-1)),d:d.at(-1)??null,p,l}};
  const finis=Object.values(books).filter(b=>b.status==='done').sort((a,b)=>(a.end??'').localeCompare(b.end??'')||(a.at??0)-(b.at??0)),fins=finis.map(b=>b.end),
    palier=(id,l,n)=>met(id,l.length>=n?[l[n-1]]:[],[Math.min(l.length,n),n]),un=(id,l)=>met(id,l.map(b=>b.end),[l.length?1:0,1],l.at(-1));
  un('fini',finis);for(const n of[5,10,25,50])palier('livres'+n,fins,n);
  const par=k=>{const o={};for(const f of fins)if(f)(o[f.slice(0,k)]??=[]).push(f);return o},mois=par(7),ans=par(4),ici=today();
  for(const n of[3,5,10])met('mois'+n,Object.values(mois).filter(l=>l.length>=n).map(l=>l[n-1]),[Math.min(n,mois[ici.slice(0,7)]?.length??0),n]);
  const but=Math.max(1,prefs.yearly);met('objectif',Object.values(ans).filter(l=>l.length>=but).map(l=>l[but-1]),[Math.min(but,ans[ici.slice(0,4)]?.length??0),but]);
  const jours=[],cent=[],nuits=[];let max=0;
  for(const[m,v]of Object.entries(months))for(const[d,l]of Object.entries(v.days??{})){if(!l.length)continue;const k=m+'-'+d.slice(1);jours.push(k);
    const n=l.reduce((a,s)=>a+(s.e?0:s.n),0);max=Math.max(max,n);if(n>=100)cent.push(k);if(l.some(s=>!s.e&&s.h&&s.h<'04:00'))nuits.push(k)}
  jours.sort();const sept=[],trente=[];let suite=0,avant='';for(const k of jours){suite=avant&&shift(avant,1)===k?suite+1:1;avant=k;if(suite===7)sept.push(k);if(suite===30)trente.push(k)}
  const cours=avant>=shift(ici,-1)?suite:0;met('jours7',sept,[Math.min(7,cours),7]);met('jours30',trente,[Math.min(30,cours),30]);
  met('pages100',cent,[Math.min(100,max),100]);met('nuit',nuits,[nuits.length?1:0,1]);
  un('traite',finis.filter(b=>b.end?.length===10&&b.start===b.end&&b.pages>=100&&!b.before&&!b.when?.imp));
  un('pave',finis.filter(b=>b.pages>=600&&!b.guess));un('coeur',finis.filter(b=>b.rating===5));
  const g=finis.map(b=>[app.genre(b),b.end]),de=(...l)=>g.filter(x=>l.includes(x[0])).map(x=>x[1]);
  palier('romance',de('Romance','Romantasy'),3);palier('fantasy',de('Fantasy','Romantasy'),3);palier('thriller',de('Thriller','Policier','Horreur'),3);
  const vus=new Set(),neufs=[];for(const[x,e]of g)if(x&&!vus.has(x)){vus.add(x);neufs.push(e)}palier('curieux',neufs,5);
  const duos=Object.entries(prefs.duos??{});met('duo',duos.map(x=>x[1]),[duos.length?1:0,1],books[duos.sort((a,b)=>a[1].localeCompare(b[1])).at(-1)?.[0]]);
  return R};

/* ---------- images ---------- */
const img=(id,c='')=>`<img src="badges/${id}.webp" class="${c}" width="600" height="600" alt="" decoding="async" loading="lazy">`;
const jour=d=>!d?'':d.length===7?tx`en ${fmt(d+'-01',{month:'long',year:'numeric'})}`:tx`le ${fmt(d,{day:'numeric',month:'long',year:'numeric'})}`;
const case_=(id,r)=>`<button data-badge="${id}" class="badge${r.n?'':' verrou'}" aria-label="${esc(B[id][1])}, ${r.n?tx('gagné'):tx`pas encore gagné, ${num(r.p[0])} sur ${num(r.p[1])}`}"><span>${img(id)}${r.n>1&&PLUSIEURS.includes(id)?`<em>×${num(r.n)}</em>`:''}</span><b>${esc(B[id][1])}</b>${r.n||r.p[1]<2?'':`<small>${tx`${num(r.p[0])} sur ${num(r.p[1])}`}</small>`}</button>`;
const panneau=()=>{const R=calcul(),l=IDS.filter(i=>R[i].n).sort((a,b)=>(R[b].d??'').localeCompare(R[a].d??'')),suivants=IDS.filter(i=>!R[i].n).sort((a,b)=>R[b].p[0]/R[b].p[1]-R[a].p[0]/R[a].p[1]);
  return`<section class="panel" id="mes-badges"><div class="row" style="justify-content:space-between"><h2>${tx`Mes badges`}</h2><span class="soft">${tx`${l.length} sur ${IDS.length}`}</span></div><div class="badges">${[...l,...suivants].slice(0,3).map(i=>case_(i,R[i])).join('')}</div><button class="quiet" id="tous-badges" style="width:100%;margin-top:14px">${tx`Voir tous mes badges`}</button></section>`};
const ouvrir=()=>{const R=calcul();delete app.dlg.dataset.id;show(head(tx('Mes badges'))+Object.entries(FAMILLES).map(([f,t])=>`<section><h3>${t}</h3><div class="badges">${IDS.filter(i=>B[i][0]===f).map(i=>case_(i,R[i])).join('')}</div></section>`).join(''))};

/* ---------- un badge en grand : quand on le gagne, ou quand on le touche ---------- */
const ecran=document.createElement('dialog');ecran.id='badge';document.body.append(ecran);let file=[],fete=false;
/* la fin d'un livre : une vraie fête, avec le livre à l'honneur, des fleurs du tableau et des confettis */
const MOTS=[tx('Et un de plus dans ta pile !'),tx('Encore une histoire dans la poche !'),tx('Savoure, tu l’as fini !'),tx('Ça mérite bien un bouquet !'),tx('Quelle belle aventure !'),tx('Une page se tourne, une autre t’attend.')];
const rang=n=>num(n)+tx.rang(n);
const COUL=['#5e0a12','#e4572e','#f6b62d','#2f8f6b','#3f7fc4','#f29aa9','#fffaf0'],fleurs=new Image();let film=0,tirer=null;
const confettis=()=>{const c=ecran.querySelector('canvas');if(!c||matchMedia('(prefers-reduced-motion:reduce)').matches)return;cancelAnimationFrame(film);fleurs.src='badges/fleurs.webp';
  const W=innerWidth,H=innerHeight,k=Math.min(2,devicePixelRatio||1),g=c.getContext('2d'),l=[],al=(a,b)=>a+Math.random()*(b-a);c.width=W*k;c.height=H*k;
  const piece=(x,y,vx,vy)=>l.length<320&&l.push({x,y,vx,vy,f:Math.random()<.36,i:Math.floor(al(0,8)),s:al(.7,1.25),a:al(0,6.3),va:al(-4,4),t:al(0,6.3),vt:al(4,10)});
  tirer=(x,y,n=50)=>{for(let i=0;i<n;i++){const a=al(0,6.3),v=al(120,520);piece(x,y,Math.cos(a)*v,Math.sin(a)*v-260)}if(!film)film=requestAnimationFrame(pas)};
  for(let i=0;i<75;i++){piece(-10,H*.82,al(60,W*1.5),-al(H*.65,H*1.5));piece(W+10,H*.82,-al(60,W*1.5),-al(H*.65,H*1.5))}
  let avant=0,pluie=0,age=0;const pas=t=>{const d=Math.min(.034,avant?(t-avant)/1000:.016);avant=t;age+=d;if(age>1.2&&age<6&&(pluie+=d)>.07){pluie=0;piece(al(0,W),-30,al(-30,30),al(40,120))}
    g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,W,H);for(let i=l.length-1;i>=0;i--){const p=l[i],fin=p.f?150:190;p.vy+=620*d;if(p.vy>fin)p.vy+=(fin-p.vy)*Math.min(1,3*d);p.vx*=1-1.3*d;p.t+=p.vt*d;p.a+=p.va*d;p.x+=(p.vx+Math.sin(p.t*.5)*26)*d;p.y+=p.vy*d;if(p.y>H+40){l.splice(i,1);continue}
      g.save();g.translate(p.x,p.y);g.rotate(p.a);if(p.f){if(fleurs.complete&&fleurs.naturalWidth){const z=30*p.s;g.drawImage(fleurs,p.i*120,0,120,120,-z/2,-z/2,z,z)}}else{g.scale(1,Math.cos(p.t));g.fillStyle=COUL[p.i%7];p.i%3?g.fillRect(-4*p.s,-7*p.s,8*p.s,14*p.s):(g.beginPath(),g.arc(0,0,5*p.s,0,6.3),g.fill())}g.restore()}
    film=ecran.open&&(l.length||age<6)?requestAnimationFrame(pas):0;if(!film)avant=0};film=requestAnimationFrame(pas)};
const bravo=(r,b)=>{const l=r.l,an=today().slice(0,4),n=Object.values(app.data().books).filter(x=>x.status==='done'&&x.end?.startsWith(an)).length;
  ecran.className='joie';ecran.setAttribute('aria-label',tx('Bravo, livre terminé'));
  ecran.innerHTML=`<div class="rayons"></div><canvas aria-hidden="true"></canvas><div class="scene bravo"><h2 aria-label="${tx`Bravo !`}">${[...tx('Bravo !').replace(' ','\u00a0')].map((c,i)=>`<span style="--i:${i}" aria-hidden="true">${c}</span>`).join('')}</h2><p class="mot">${esc(MOTS[(r.n-1)%MOTS.length])}</p>
  <div class="cire" data-fleurs><img src="badges/fini-cire.webp" width="700" height="700" alt=""><img class="bouquet" src="badges/fini-bouquet.webp" width="700" height="700" alt=""><div class="mon-livre">${app.cover(l)}</div></div>
  <p class="titre">${tx`Tu as terminé « ${esc(l.title)} »`}</p><p class="compte">${tx`${rang(n||1)} livre de ${an}`}</p><button class="main" data-suite>${file.length>1?tx`Voir ${file.length>2?tx`mes ${file.length-1} autres badges`:tx('mon autre badge')}`:tx('Continuer')}</button><p class="credit">${tx`Badge « ${esc(b[1])} » · ${esc(b[4])}`}</p></div>`;
  app.tidy(ecran);if(!ecran.open)ecran.showModal();ecran.scrollTop=0;ecran.querySelector('[data-suite]').focus({preventScroll:true});confettis()};
const montrer=()=>{const id=file[0],r=calcul()[id],b=B[id],gagne=r.n>0;if(fete&&id==='fini'&&r.l)return bravo(r,b);ecran.className='';ecran.setAttribute('aria-label',(fete?tx('Nouveau badge : '):'')+b[1]);
  const livre=r.l&&gagne&&id!=='nuit'?tx`« ${esc(r.l.title)} »`:'';
  ecran.innerHTML=`<div class="scene${fete?' fete':''}${gagne?'':' verrou'}"><p class="soft">${fete?tx('Nouveau badge'):gagne?tx('Badge gagné'):tx('Pas encore gagné')}</p><div class="cire">${img(id)}</div><h2>${esc(b[1])}</h2><p>${esc(gagne?b[3]:b[2])}</p>${livre?`<p class="titre">${livre}</p>`:''}
  ${gagne?`<p class="soft">${r.n>1&&PLUSIEURS.includes(id)?tx`Gagné ${num(r.n)} fois${r.d?tx`, la dernière ${jour(r.d)}`:''}`:r.d?tx`Gagné ${jour(r.d)}`:''}</p>`:r.p[1]>1?`<div class="bar" style="width:180px;height:8px"><i style="width:${r.p[0]/r.p[1]*100}%"></i></div><p class="soft">${tx`${num(r.p[0])} sur ${num(r.p[1])}`}</p>`:''}
  <button class="main" data-suite>${file.length>1?tx`Voir le suivant (${file.length-1})`:fete?tx('Continuer'):tx('Fermer')}</button><p class="soft credit">${esc(b[4])}</p></div>`;
  app.tidy(ecran);if(!ecran.open)ecran.showModal();ecran.scrollTop=0;ecran.querySelector('[data-suite]').focus({preventScroll:true})};
const suite=()=>{file.shift();file.length?montrer():ecran.close()};
ecran.addEventListener('click',e=>{if(e.target.closest('[data-suite]'))suite();else if(e.target.closest('[data-fleurs]'))tirer?.(e.clientX,e.clientY)});
ecran.addEventListener('close',()=>{file=[];cancelAnimationFrame(film);film=0;if(fete){fete=false;app.reprise()}});

/* ---------- on compare à ce qui a déjà été montré ; seuls les badges d'aujourd'hui ou d'hier s'annoncent (un import reste discret) ---------- */
const mem=()=>{try{return JSON.parse(localStorage.getItem(CLE))}catch{return null}};let t=0;
const verifier=()=>{const{prefs,books}=app.data();
  let neuf=false;for(const id of app.duos())if(books[id]&&!prefs.duos?.[id]){(prefs.duos??={})[id]=today();neuf=true}if(neuf)app.save();
  if(fete||document.hidden)return;const R=calcul(),vu=mem(),fois=(a,x)=>a.filter(y=>y===x).length,l=vu?IDS.filter(i=>R[i].r.some(x=>fois(R[i].r,x)>fois(vu[i]??[],x))):[];
  const n=JSON.stringify(Object.fromEntries(IDS.filter(i=>R[i].r.length).map(i=>[i,R[i].r])));try{if(n!==JSON.stringify(vu))localStorage.setItem(CLE,n)}catch{return}
  if(l.length){if(ecran.open)ecran.close();file=l;fete=true;app.pause();montrer()}};
const changed=()=>{clearTimeout(t);t=setTimeout(verifier,450)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)changed()});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='tous-badges')ouvrir();else if(b.dataset.badge&&Object.hasOwn(B,b.dataset.badge)){file=[b.dataset.badge];fete=false;montrer()}});
/* les badges gagnés pendant un mois ou une année, pour le grimoire du bilan */
const periode=k=>{const R=calcul();return IDS.filter(i=>R[i].t.some(d=>d.startsWith(k))).map(i=>({id:i,nom:B[i][1]}))};
return{panneau,changed,calcul,periode}};
globalThis.Badges.clean=d=>{const o={};if(d?.duos&&typeof d.duos==='object')for(const[k,v]of Object.entries(d.duos).slice(0,500))if(/^[\w-]{1,60}$/.test(k)&&/^\d{4}-\d\d-\d\d$/.test(v))o[k]=v;return Object.keys(o).length?{duos:o}:{}};
