/* Badges de lecture. Ils se déduisent des livres et des jours lus : rien n'est à enregistrer, et annuler une lecture reprend le badge.
   Seuls restent gardés les badges récents déjà montrés sur cet appareil (CLE : id -> dates) et les lectures à deux finies (prefs.duos). Images : dossier badges/. */
globalThis.Badges=app=>{
const{$,esc,pl,num,fmt,today,shift,head,show}=app,CLE='mes-lectures-badges';
const FAMILLES={livres:'Mes livres finis',mois:'Mes grands mois',rythme:'Mon rythme',gouts:'Mes goûts'};
/* [famille, nom, comment l'obtenir, phrase quand on le gagne, tableau] */
const B={
fini:['livres','Point final','Termine un livre.','Tu as terminé un livre.','Van Gogh, L’Arlésienne, 1888-1889'],
livres5:['livres','La pile monte','Termine 5 livres.','Tu as terminé 5 livres.','Corot, Une femme lisant, 1869-1870'],
livres10:['livres','La tête haute','Termine 10 livres.','Tu as terminé 10 livres.','Bronzino, Portrait d’un jeune homme, vers 1530'],
livres25:['livres','Puits de science','Termine 25 livres.','Tu as terminé 25 livres.','Le Greco, Saint Jérôme, vers 1610'],
livres50:['livres','Triomphe','Termine 50 livres.','Tu as terminé 50 livres.','Lo Scheggia, Le Triomphe de la Renommée, vers 1449'],
mois3:['mois','Jamais deux sans trois','Termine 3 livres dans le même mois.','Tu as terminé 3 livres ce mois-ci.','Goya, Manuel Osorio, 1787-1788'],
mois5:['mois','Raz-de-marée','Termine 5 livres dans le même mois.','Tu as terminé 5 livres ce mois-ci.','Hokusai, La Grande Vague, vers 1830-1832'],
mois10:['mois','Mois en or','Termine 10 livres dans le même mois.','Tu as terminé 10 livres ce mois-ci.','Regnault, Salomé, 1870'],
objectif:['mois','Mission accomplie','Atteins ton objectif de l’année.','Tu as atteint ton objectif de l’année.','Crivelli, Saint Georges, 1472'],
jours7:['rythme','Sept sur sept','Lis 7 jours de suite.','Tu as lu 7 jours de suite.','Villers, Charlotte du Val d’Ognes, 1801'],
jours30:['rythme','Rien ne m’arrête','Lis 30 jours de suite.','Tu as lu 30 jours de suite.','Bastien-Lepage, Jeanne d’Arc, 1879'],
pages100:['rythme','Encore un chapitre','Lis 100 pages en un jour.','Tu as lu 100 pages en un jour.','Van der Neer, La Lectrice, XVIIe siècle'],
nuit:['rythme','À la bougie','Note ta lecture entre minuit et 4 h.','Tu lisais encore après minuit.','La Tour, La Madeleine pénitente, vers 1640'],
traite:['rythme','D’une traite','Commence et termine un livre le même jour.','Tu as dévoré un livre en un jour.','Cot, La Tempête, 1880'],
pave:['gouts','J’ai survécu au pavé','Termine un livre de 600 pages ou plus.','Tu as terminé un livre de 600 pages ou plus.','Claesz, Nature morte au crâne, 1628'],
coeur:['gouts','Coup de cœur','Donne 5 étoiles à un livre.','Tu as donné 5 étoiles à un livre.','Fragonard, Le Billet doux, vers 1770'],
romance:['gouts','Cœur d’artichaut','Termine 3 romances.','Tu as terminé 3 romances.','Cot, Le Printemps, 1873'],
fantasy:['gouts','Autre monde','Termine 3 livres de fantasy.','Tu as terminé 3 livres de fantasy.','La Licorne se repose dans un jardin, 1495-1505'],
thriller:['gouts','Sang-froid','Termine 3 thrillers, policiers ou livres d’horreur.','Tu as terminé 3 livres qui font frissonner.','Cranach, Judith, vers 1530'],
curieux:['gouts','Esprit curieux','Termine des livres de 5 genres différents.','Tu as lu 5 genres différents.','Collier, Vanité, 1662'],
duo:['gouts','Sous la même lune','Termine une lecture à deux.','Vous avez fini le livre tous les deux.','Friedrich, Deux hommes contemplant la lune, vers 1825-1830']};
const IDS=Object.keys(B),PLUSIEURS=['fini','mois3','mois5','mois10','objectif','jours7','jours30','pages100','nuit','traite','pave','coeur','duo'];

/* ---------- ce qui est gagné : id -> {n: combien de fois, r: dates d'hier et d'aujourd'hui, d: dernière date, l: livre, p: [où j'en suis, sur combien]} ---------- */
const calcul=()=>{const{books,months,prefs}=app.data(),R={},met=(id,dates,p,l)=>{const d=dates.filter(Boolean).sort();R[id]={n:dates.length,r:d.filter(x=>x.length===10&&x>=shift(today(),-1)),d:d.at(-1)??null,p,l}};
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
const jour=d=>!d?'':d.length===7?'en '+fmt(d+'-01',{month:'long',year:'numeric'}):'le '+fmt(d,{day:'numeric',month:'long',year:'numeric'});
const case_=(id,r)=>`<button data-badge="${id}" class="badge${r.n?'':' verrou'}" aria-label="${esc(B[id][1])}, ${r.n?'gagné':'pas encore gagné, '+num(r.p[0])+' sur '+num(r.p[1])}"><span>${img(id)}${r.n>1&&PLUSIEURS.includes(id)?`<em>×${num(r.n)}</em>`:''}</span><b>${esc(B[id][1])}</b>${r.n||r.p[1]<2?'':`<small>${num(r.p[0])} sur ${num(r.p[1])}</small>`}</button>`;
const panneau=()=>{const R=calcul(),l=IDS.filter(i=>R[i].n).sort((a,b)=>(R[b].d??'').localeCompare(R[a].d??'')),suivants=IDS.filter(i=>!R[i].n).sort((a,b)=>R[b].p[0]/R[b].p[1]-R[a].p[0]/R[a].p[1]);
  return`<section class="panel" id="mes-badges"><div class="row" style="justify-content:space-between"><h2>Mes badges</h2><span class="soft">${l.length} sur ${IDS.length}</span></div><div class="badges">${[...l,...suivants].slice(0,3).map(i=>case_(i,R[i])).join('')}</div><button class="quiet" id="tous-badges" style="width:100%;margin-top:14px">Voir tous mes badges</button></section>`};
const ouvrir=()=>{const R=calcul();delete app.dlg.dataset.id;show(head('Mes badges')+Object.entries(FAMILLES).map(([f,t])=>`<section><h3>${t}</h3><div class="badges">${IDS.filter(i=>B[i][0]===f).map(i=>case_(i,R[i])).join('')}</div></section>`).join(''))};

/* ---------- un badge en grand : quand on le gagne, ou quand on le touche ---------- */
const ecran=document.createElement('dialog');ecran.id='badge';document.body.append(ecran);let file=[],fete=false;
const montrer=()=>{const id=file[0],r=calcul()[id],b=B[id],gagne=r.n>0;ecran.setAttribute('aria-label',(fete?'Nouveau badge : ':'')+b[1]);
  const livre=r.l&&gagne&&id!=='nuit'?`« ${esc(r.l.title)} »`:'';
  ecran.innerHTML=`<div class="scene${fete?' fete':''}${gagne?'':' verrou'}"><p class="soft">${fete?'Nouveau badge':gagne?'Badge gagné':'Pas encore gagné'}</p><div class="cire">${img(id)}</div><h2>${esc(b[1])}</h2><p>${esc(gagne?b[3]:b[2])}</p>${livre?`<p class="titre">${livre}</p>`:''}
  ${gagne?`<p class="soft">${r.n>1&&PLUSIEURS.includes(id)?`Gagné ${num(r.n)} fois${r.d?', la dernière '+jour(r.d):''}`:r.d?'Gagné '+jour(r.d):''}</p>`:r.p[1]>1?`<div class="bar" style="width:180px;height:8px"><i style="width:${r.p[0]/r.p[1]*100}%"></i></div><p class="soft">${num(r.p[0])} sur ${num(r.p[1])}</p>`:''}
  <button class="main" data-suite>${file.length>1?`Voir le suivant (${file.length-1})`:fete?'Continuer':'Fermer'}</button><p class="soft credit">${esc(b[4])}</p></div>`;
  app.tidy(ecran);if(!ecran.open)ecran.showModal();ecran.scrollTop=0;ecran.querySelector('[data-suite]').focus({preventScroll:true})};
const suite=()=>{file.shift();file.length?montrer():ecran.close()};
ecran.addEventListener('click',e=>{if(e.target.closest('[data-suite]'))suite()});
ecran.addEventListener('close',()=>{file=[];if(fete){fete=false;app.reprise()}});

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
return{panneau,changed,calcul}};
globalThis.Badges.clean=d=>{const o={};if(d?.duos&&typeof d.duos==='object')for(const[k,v]of Object.entries(d.duos).slice(0,500))if(/^[\w-]{1,60}$/.test(k)&&/^\d{4}-\d\d-\d\d$/.test(v))o[k]=v;return Object.keys(o).length?{duos:o}:{}};
