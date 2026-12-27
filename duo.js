/* Lecture à deux : un livre, deux lecteurs, et des réactions accrochées à une page. La base (base/duo.sql) garde fermées celles de l'autre
   tant qu'on n'est pas arrivé à leur page : ici, on ne reçoit alors que la page et le genre. La bibliothèque reste gérée par index.html. */
globalThis.Duo=(app,club)=>{
const{$,esc,say,show,head,dlg,draw,num,pl}=app;if(!club?.on)return null;
const CLE='mes-lectures-duos',mem=()=>{try{return JSON.parse(localStorage.getItem(CLE))??{}}catch{return{}}};
const I={back:'<path d="m15 5-7 7 7 7"/>',next:'<path d="m9 5 7 7-7 7"/>',dots:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',cam:'<path d="M4 8h3.500L9 5.500h6L16.500 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.600"/>',smile:'<circle cx="12" cy="12" r="9"/><path d="M8.500 14.500c1.800 2.400 5.200 2.400 7 0M9 9.500v.6M15 9.500v.6"/>',up:'<path d="M12 19V5M6 11l6-6 6 6"/>',heart:'<path d="M12 20C5 15.500 3 12 3 8.800 3 6 5 4.500 7.200 4.500c2 0 3.700 1.200 4.800 3.200 1.100-2 2.800-3.200 4.800-3.200C19 4.500 21 6 21 8.800c0 3.200-2 6.700-9 11.200z"/>',duo:'<circle cx="8.500" cy="8" r="3.500"/><path d="M2.500 19.500c0-3.600 2.600-6 6-6s6 2.400 6 6M15.500 4.800a3.500 3.500 0 0 1 0 6.400M17.500 14c2.400.7 4 2.800 4 5.500"/>'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

/* ---------- la banque de chats : une tête, douze humeurs ---------- */
const HEAD='M20 34 21 14c0-3 3-4 5-2l12 10c5-1 11-1 16 0l12-10c2-2 5-1 5 2l1 20c3 5 4 10 3 15-3 13-15 19-29 19S20 62 17 49c-1-5 0-10 3-15Z';
const H=(x,y,z,f='#c93b63')=>`<path transform="translate(${x} ${y}) scale(${z})" d="M0 9C-9 3-10-2-9-5c2-5 7-4 9 0 2-4 7-5 9 0 1 3 0 8-9 14Z" fill="${f}"/>`;
const NOSE='<path d="M43.500 49h5L46 52Z" fill="#eba6b8" stroke-width="1.800"/>',DROP=(x,y,z=1)=>`<path transform="translate(${x} ${y}) scale(${z})" d="M0-7c4 6 5 8 5 10a5 5 0 0 1-10 0c0-2 1-4 5-10Z" fill="#7cc4ee" stroke-width="2"/>`;
const BLUSH='<path d="M23 52h7M62 52h7" stroke="#f3b3c3" stroke-width="5"/>',DOTS='<path d="M33 42v3M59 42v3" stroke-width="5.500"/>',HAPPY='<path d="M28 45c2-5 8-5 10 0M54 45c2-5 8-5 10 0"/>';
const CATS={
 rire:[tx('Mort de rire'),'<path d="m28 38 9 5-9 4M64 38l-9 5 9 4"/>'+NOSE+'<path d="M36 54h20c0 7-4 11-10 11s-10-4-10-11Z" fill="#96315a"/>'+DROP(18,52)+DROP(74,52)],
 choc:[tx('Sous le choc'),'<circle cx="32" cy="41" r="8" fill="#fff"/><circle cx="60" cy="41" r="8" fill="#fff"/><path d="M32 41v.1M60 41v.1" stroke-width="5"/>'+NOSE+'<ellipse cx="46" cy="59" rx="4.500" ry="5.500" fill="#96315a"/><path d="M27 28l6-2M65 28l-6-2"/>'],
 larmes:[tx('En larmes'),'<path d="M27 42c2 4 8 4 10 0M55 42c2 4 8 4 10 0"/><path d="M29 47v17M63 47v17" stroke="#7cc4ee" stroke-width="6"/>'+NOSE+'<path d="M39 60c4-5 10-5 14 0"/>'],
 amour:[tx('Amoureux'),H(32,41,.95)+H(60,41,.95)+NOSE+'<path d="M38 55c4 6 12 6 16 0"/>',"#fff"],
 savais:[tx('Je le savais'),'<path d="M21 36h50l-3 10c-2 5-14 5-17 0l-3-5h-4l-3 5c-3 5-15 5-17 0Z" fill="#171717"/><path d="m29 40 4 4M57 40l4 4" stroke="#fff"/>'+NOSE+'<path d="M40 57c5 4 11 3 15-2"/>'],
 louche:[tx('C’est louche'),'<path d="M26 41h13M53 41h13M27 33l11 2M65 29l-11 3"/><path d="M35 44v1M62 44v1" stroke-width="5"/>'+NOSE+'<path d="M40 58h12"/>'],
 rage:[tx('Trop en colère'),'<path d="m26 34 12 5M66 34l-12 5"/>'+DOTS+NOSE+'<path d="M38 60c3-5 13-5 16 0"/><path d="M70 8l3 5 5-3M80 20l-5-1 1-5" stroke="#c93b63" stroke-width="3"/>','#f6b6c4'],
 peur:[tx('J’ai peur'),'<circle cx="32" cy="42" r="6.500" fill="#fff"/><circle cx="60" cy="42" r="6.500" fill="#fff"/><path d="M32 42v.1M60 42v.1" stroke-width="3.500"/>'+NOSE+'<path d="m36 58 4-3 4 3 4-3 4 3 4-3"/>'+DROP(73,26,.9)+'','#dcebf7'],
 brise:[tx('Cœur brisé'),'<path d="M28 43c2 3 7 3 9 0M55 43c2 3 7 3 9 0M27 35l8-3M65 35l-8-3"/>'+NOSE+'<path d="M41 58c3-3 7-3 10 0"/>'+H(68,64,1.35)+'<path d="m68 60-3 5 5 2-3 6" stroke="#fff" stroke-width="2.200"/>'],
 gene:[tx('Trop gênant'),'<path d="M35 42v3M62 42v3" stroke-width="5.500"/><path d="M21 51h12M59 51h12" stroke="#ee8fa8" stroke-width="7"/>'+NOSE+'<path d="m39 58 4 2 4-2 4 2 3-2"/>'+DROP(21,27,.8)],
 fondre:[tx('Trop mignon'),HAPPY+BLUSH+NOSE+'<path d="M46 52c0 4-6 5-8 2M46 52c0 4 6 5 8 2"/>'+H(77,16,.75,'#eba6b8')+H(14,14,.55,'#eba6b8')],
 dodo:[tx('Juste une page'),'<path d="M27 42h10M55 42h10"/>'+NOSE+'<ellipse cx="46" cy="58" rx="3.500" ry="3" fill="#96315a"/><path d="M71 6h9l-9 9h9M61 0h6l-6 6h6" stroke-width="2.600" stroke="#96315a"/>'+DROP(58,62,.7)]};
const cat=k=>{const[n,d,f='#fff']=CATS[k];return`<svg viewBox="3 -5 86 82" role="img" aria-label="${tx`Chat : ${n}`}" fill="none" stroke="#171717" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="${HEAD}" stroke="#00000018" stroke-width="11" transform="translate(0 1.500)"/><path d="${HEAD}" stroke="#fff" stroke-width="9"/><path d="${HEAD}" fill="${f}"/><path d="m26 20 7 6-7 5ZM66 20l-7 6 7 5Z" fill="#eba6b8" stroke="none"/><path d="m16 47-9-2M16 53l-8 2M76 47l9-2M76 53l8 2" stroke-width="2"/>${d}</svg>`};
const EMO='😂 😭 😱 😍 🥰 🤯 😡 🙄 😳 🥺 😬 🫣 🤔 🧐 😏 😴 🤡 💀 🔥 ✨ 💔 ❤️ 🫶 👏 🙏 👀 🤌 🍿 ☕ 📖'.split(' ');
const DIT={mot:tx('un mot'),chat:tx('un chat'),emoji:tx('un emoji'),selfie:tx('un selfie')};

/* ---------- état : liste gardée sur l'appareil pour s'afficher tout de suite, même hors ligne ----------
   liens : duo -> livre d'ici. dit : ce que cet appareil a déjà envoyé, pour qu'un second appareil en retard ne fasse pas reculer la page. */
let M=mem(),l=[],E=null,pret=false,occupe=null,minuteur=0,choix=null,banque='c',pris=null;
if(M.qui&&M.qui===club.uid){l=M.l??[];pret=true}
const garder=()=>{try{localStorage.setItem(CLE,JSON.stringify({qui:club.uid,l,liens:M.liens??{},dit:M.dit??{}}))}catch{}};
const rpc=(f,o={})=>club.db('rpc/'+f,{method:'POST',body:o});
const livre=d=>{const b=app.data().books,i=(M.liens??={})[d.id];if(b[i])return b[i];const o=app.owned({title:d.titre,author:d.auteur});if(o){M.liens[d.id]=o.id;garder()}return o??null};
const etat=b=>[Math.min(b.page,b.pages),b.pages,b.status==='done'?Math.round((b.rating||0)*2)/2:0];
const ou=d=>{const b=livre(d);return b?etat(b):[d.page,d.pages,+d.ma_note||0]};
const de=(d,t)=>tx.code!=='fr'?d.prenom:(/^[aeiouyàâéèêëîïôöùûüh]/i.test(d.prenom)?t.replace(/de $/,'d’'):t)+d.prenom;

/* ---------- réseau ---------- */
const charger=async()=>{if(!club.logged||!navigator.onLine)return;const qui=club.uid,n=await rpc('mes_duos');if(club.uid!==qui||!Array.isArray(n))return;
  const avant=JSON.stringify([pret,l]);if(M.qui!==qui)M={qui};l=n;pret=true;
  /* point de départ de cet appareil, noté tout de suite : sinon la première page avancée ici n'est pas envoyée */
  for(const d of l){const b=livre(d);if(b)(M.dit??={})[d.id]??=etat(b).join()}garder();
  if(E&&!l.some(d=>d.id===E.id&&d.accepte)){ecran.close();say(tx('Cette lecture à deux est terminée.'))}
  if(avant!==JSON.stringify([pret,l])&&!document.querySelector('#view :focus'))draw()};
/* envoie ma page si elle a changé sur cet appareil */
const envoyer=async()=>{let n=0;for(const d of l){const b=livre(d);if(!b)continue;const e=etat(b),s=e.join(),dit=(M.dit??={})[d.id];
    if(dit===undefined){M.dit[d.id]=s;garder();continue}if(dit===s)continue;
    await rpc('duo_avancer',{cible:d.id,page:e[0],pages:e[1],note:e[2]||null});M.dit[d.id]=s;garder();n++}return n};
const suivre=async()=>{if(!club.logged||!navigator.onLine)return;if(occupe)return occupe.then(suivre);
  occupe=(async()=>{try{const avant=new Map(l.map(d=>[d.id,d.nouvelles]));const bouge=await envoyer();await charger();
    if(E)await lire(bouge);if(bouge)for(const d of l)if(d.id!==E?.id&&d.nouvelles>(avant.get(d.id)??0)){app.ajoute(ouvre(d,d.nouvelles-(avant.get(d.id)??0)));break}}
    catch(e){console.warn(e)}finally{occupe=null}})();return occupe};
const ouvre=(d,n)=>n>1?tx`${n} réactions ${de(d,'de ')} s’ouvrent`:tx`La réaction ${de(d,'de ')} s’ouvre`;
const changed=()=>{if(!l.length||!club.logged)return;clearTimeout(minuteur);minuteur=setTimeout(suivre,400);
  if(E)setTimeout(()=>{if(dlg.open&&dlg.dataset.id===livre(duoDe(E.id)??{})?.id){dlg.close();app.dock()}dessiner()})};
const duoDe=id=>l.find(d=>d.id===id);

/* ---------- accueil et fiche du livre ---------- */
const visage=(u,c='')=>`<span class="av ${c}" aria-hidden="true">${u?club.face(u):club.moi()}</span>`;
const ligne=d=>{if(!d.accepte)return[tx`Invitation envoyée à ${d.prenom}`,tx('En attente de sa réponse')];
  return[tx`À deux avec ${d.prenom}`,d.nouvelles?d.nouvelles>1?tx`${d.nouvelles} réactions viennent de s’ouvrir`:tx('Une réaction vient de s’ouvrir'):d.prochaine!=null?tx`${d.prenom} t’a laissé ${DIT[d.prochain_genre]} page ${num(d.prochaine)}`:d.il_a_fini?tx`${d.prenom} a fini le livre`:tx`${d.prenom} est page ${num(d.sa_page)}`]};
const bouton=(d,titre='')=>{const[a,b]=ligne(d);return`<button class="pour ${d.accepte?'':'pale'}" data-duo="${d.accepte?'ouvrir':'attente'}" data-id="${d.id}">${ic('duo')}<span>${esc(titre||a)}<small>${esc(titre?a+'. '+b:b)}</small></span>${d.nouvelles?`<i class="pt" aria-label="${tx`Nouveau`}"></i>`:''}${ic('next')}</button>`};
const a=id=>l.filter(d=>(d.accepte||!d.recue)&&livre(d)?.id===id);
const inviterBtn=id=>`<button class="pour pale" data-duo="inviter" data-id="${id}">${ic('duo')}<span>${tx`Lire à deux`}<small>${tx`Invite quelqu’un qui lit ce livre`}</small></span>${ic('next')}</button>`;
/* sous un livre en cours ; l'invitation n'est proposée qu'une fois sur l'accueil, au premier livre lu en solo */
const card=(id,list)=>{if(!pret||!club.logged)return'';const m=a(id);return m.length?m.map(d=>bouton(d)).join(''):list.find(b=>!a(b.id).length)?.id===id?inviterBtn(id):''};
const pair=id=>{const d=pret&&club.logged&&a(id).find(d=>d.accepte);return d?`<i class="pair">${visage()}${visage(d)}</i>`:''};
const fiche=id=>!club.logged?inviterBtn(id):!pret?'':a(id).map(d=>bouton(d)).join('')+inviterBtn(id);
/* invitations reçues, et lectures dont le livre n'est plus « en cours » mais où il se passe quelque chose */
const loose=()=>{if(!pret||!club.logged)return'';return l.filter(d=>!d.accepte&&d.recue).map(d=>`<section class="invit"><div class="row">${visage(d)}<p><b>${esc(d.prenom)}</b> ${tx`te propose de lire à deux`}<br><span class="t">${esc(d.titre)}</span></p></div><div class="row"><button class="main" data-duo="accepter" data-id="${d.id}">${tx`Accepter`}</button><button class="quiet" data-duo="refuser" data-id="${d.id}">${tx`Non merci`}</button></div></section>`).join('')+
  l.filter(d=>{const b=livre(d);return d.accepte&&(!b||b.status!=='reading'&&d.nouvelles)}).map(d=>bouton(d,d.titre)).join('')};

/* ---------- le livre à deux, plein écran ---------- */
const ecran=document.createElement('dialog');ecran.id='duo';ecran.setAttribute('aria-label',tx('Lecture à deux'));document.body.append(ecran);
ecran.addEventListener('close',()=>{E=null;ecran.innerHTML='';ecran.style.cssText='';app.dock();draw()});
const corps=r=>r.genre==='mot'?`<p class="dit">${esc(r.texte)}</p>`:r.genre==='chat'?`<span class="chat">${cat(r.chat)}</span>`:r.genre==='emoji'?`<span class="emo">${esc(r.texte)}</span>`:`<div class="pol">${club.pic(r.photo,tx('Selfie'))}${r.texte?`<p>${esc(r.texte)}</p>`:''}${r.chat?`<span class="colle">${cat(r.chat)}</span>`:''}</div>`;
const item=(r,d)=>`<li class="${r.a_moi?'moi':''} ${E.neuf.has(r.id)?'neuf':''}" id="r-${r.id}"><span class="num">${num(r.page)}</span><div class="corps"><div class="par">${r.a_moi?tx`${visage()}Toi`:visage(d)+esc(d.prenom)}${r.a_moi?`<em>${r.vue?tx`Vu par ${esc(d.prenom)}`:r.fermee?tx`${esc(d.prenom)} l’ouvrira page ${num(r.page)}`:tx('Envoyé')}</em>${r.aimee?`<span class="aime" role="img" aria-label="${tx`${esc(d.prenom)} aime`}">${ic('heart')}</span>`:''}`:''}</div>
  ${r.a_moi?`<button class="sien" data-duo="toucher" data-id="${r.id}" aria-expanded="${E.touche===r.id}">${corps(r)}</button>${E.touche===r.id?`<button class="ote" data-duo="oter" data-id="${r.id}">${tx`Supprimer pour nous deux`}</button>`:''}`:`${corps(r)}<div><button class="coeur" data-duo="aimer" data-id="${r.id}" aria-pressed="${r.aimee}" aria-label="${tx`J’aime`}">${ic('heart')}</button></div>`}</div></li>`;
const repere=(cls,part,qui,nom,sous)=>`<div class="who ${cls} ${part>.62?'fin':''}" style="left:${part*100}%">${qui}<span><b>${esc(nom)}</b>${sous}</span></div>`;
const avis=(d,note)=>`<div class="avis"><h3>${note?tx('Ton avis'):tx('Ton avis ?')}</h3><div class="stars" id="d-note" role="slider" tabindex="0" aria-label="${tx`Ma note`}" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${note}" aria-valuetext="${note?num(note)+' sur 5':tx('Pas de note')}">${[0,1,2,3,4].map(i=>`<span style="${app.starFill(note,i)}">★</span>`).join('')}</div>
  ${d.sa_note!=null&&note?`<h3>${tx`L’avis ${esc(de(d,'de '))}`}</h3><p class="rate" style="${app.starFill(+d.sa_note/5,0)};font-size:30px" role="img" aria-label="${tx`${num(+d.sa_note)} sur 5`}">★★★★★</p>`:`<p>${!d.il_a_fini?note?tx`C’est gardé. Vos deux avis s’ouvriront ensemble quand ${esc(d.prenom)} aura fini.`:tx`${esc(d.prenom)} le verra seulement après avoir fini le livre.`:note?tx`${esc(d.prenom)} n’a pas encore donné son avis.`:tx`${esc(d.prenom)} a fini aussi. Donne ton avis pour découvrir le sien.`}</p>`}</div>`;
const pas=b=>{const pc=app.data().prefs.unit==='%';return`<div class="steps"><form data-to="${b.id}"><input id="d-page" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="${pc?tx('À quel % ?'):tx('Quelle page ?')}" aria-label="${pc?tx('Pourcentage atteint'):tx('Page atteinte')}"><button class="quiet">OK</button></form>${(pc?[1,5]:[1,10]).map((s,i)=>`<button class="${i?'main':'quiet'}" data-plus="${b.id}" data-n="${s}">+${s}${pc?' %':''}</button>`).join('')}</div>`};
const dessiner=()=>{const d=E&&duoDe(E.id);if(!d)return;const b=livre(d),[p,N,note]=ou(d),part=p/N,sien=d.il_a_fini?1:Math.min(1,d.sa_page/d.pages);
  const f=E.l.filter(r=>!r.a_moi&&r.fermee).sort((x,y)=>x.page-y.page),o=E.l.filter(r=>r.a_moi||!r.fermee),une=f[0],plus=f.length-1,reste=une?Math.max(1,une.page-p):0;
  if(!ecran.querySelector('.fil-duo'))ecran.innerHTML=`<div class="tete"><button class="ico" data-duo="fermer" aria-label="${tx`Retour`}">${ic('back')}</button><h2>${tx`À deux`}</h2><button class="ico" data-duo="options" aria-label="${tx`Options`}">${ic('dots')}</button></div><div class="fil-duo"></div>
    <form id="d-dire"><p class="err" role="alert" hidden></p><div><input id="d-mot" autocomplete="off" enterkeyhint="send" maxlength="300"><button type="button" class="rond nt" data-duo="banque" aria-label="${tx`Chats et emojis`}">${ic('smile')}</button><button class="rond go" hidden aria-label="${tx`Envoyer`}">${ic('up')}</button></div><button type="button" class="rond nt go" data-duo="selfie" aria-label="${tx`Selfie`}">${ic('cam')}</button></form>`;
  const m=$('#d-mot'),z=ecran.querySelector('.fil-duo'),y=z.scrollTop,t=$('#d-page')?.value??'',ici=document.activeElement?.id;m.placeholder=tx`Ta réaction, page ${num(p)}`;m.setAttribute('aria-label',m.placeholder);
  z.innerHTML=`${b?app.hero(b):`<div class="note"><p><b>${esc(d.titre)}</b> ${tx`n’est plus dans ta bibliothèque.`}</p><button class="quiet" data-duo="remettre" data-id="${d.id}" style="margin-top:10px">${tx`Le remettre`}</button></div>`}
  <div class="piste"><span class="fond"></span><span class="fait" style="width:calc(${part*100}% + ${part<1?19:38}px)"></span>${f.map(r=>`<i class="scel" style="left:${r.page/N*100}%"></i>`).join('')}${repere('m',part,visage(),tx('Toi'),part>=1?tx('Fini !'):tx`page ${num(p)}`)}${repere('c',sien,visage(d),d.prenom,d.il_a_fini?tx('Fini !'):tx`page ${num(d.sa_page)}`)}</div>
  ${part>=1?avis(d,note):b?pas(b):''}
  <ol class="traits">${plus>0?`<li class="loin"><span class="num">···</span><span class="soft">${tx`${plus===1?tx('Une autre réaction t’attend'):tx`${num(plus)} autres réactions t’attendent`} plus loin`}</span></li>`:''}
  ${une?`<li><span class="num">${num(une.page)}</span><div class="ferme"><img src="sceau.webp" width="78" height="79" alt=""><div><b>${tx`${esc(d.prenom)} t’a laissé ${DIT[une.genre]}`}</b><span>${tx`S’ouvre dans ${pl(reste,'page')}`}</span></div></div></li>`:''}
  <li class="ici"><span class="num">${num(p)}</span><b>${part>=1?tx('Tu as fini le livre'):tx('Tu es ici')}</b></li>${o.map(r=>item(r,d)).join('')}</ol>
  ${E.vide?`<p class="soft" style="text-align:center">${E.vide}</p>`:!E.l.length?`<p class="soft" style="text-align:center;padding:0 20px">${tx`Laisse ta première réaction. ${esc(d.prenom)} la lira en arrivant à ta page.`}</p>`:''}`;
  z.scrollTop=y;const i=$('#d-page');if(i&&t){i.value=t}if(ici==='d-page'||ici==='d-note')$('#'+ici)?.focus({preventScroll:true});E.neuf.clear()};
const montrer=id=>{const e=document.getElementById('r-'+id),z=ecran.querySelector('.fil-duo');if(e&&z)z.scrollTo({top:e.offsetTop-90,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
const lire=async bouge=>{const e=E;if(!e)return;const n=await rpc('duo_lire',{cible:e.id});if(E!==e)return;const d=duoDe(e.id),neuves=n.filter(r=>r.nouvelle&&!r.a_moi),s=JSON.stringify([n.map(r=>({...r,nouvelle:0})),d]);if(d)d.nouvelles=0;
  if(s!==e.sig||e.vide){e.sig=s;e.vide='';e.l=n;neuves.forEach(r=>e.neuf.add(r.id));dessiner()}
  if(neuves.length&&d){if(bouge)app.ajoute(neuves.length===1&&neuves[0].genre==='mot'?tx`Le mot ${de(d,'de ')} s’ouvre`:ouvre(d,neuves.length));montrer(neuves[0].id)}};
const ouvrir=id=>{const d=duoDe(id);if(!d?.accepte)return;if(dlg.open)dlg.close();E={id,l:[],neuf:new Set(),touche:'',sig:'',vide:tx('Chargement…')};ecran.innerHTML='';dessiner();if(!ecran.open)ecran.showModal();ecran.querySelector('[data-duo=fermer]').blur();
  lire().catch(e=>{if(E?.id===id&&E.vide){E.vide=esc(club.why(e));dessiner()}})};

/* ---------- laisser une réaction ---------- */
const rate=m=>{const e=ecran.querySelector('#d-dire .err');if(e){e.textContent=m??'';e.hidden=!m}};
const poster=async o=>{const id=E.id,d=duoDe(id),[page,pages]=ou(d),r=await rpc('duo_reagir',{cible:id,genre:'mot',texte:'',chat:null,photo:null,page,pages,...o});
  if(E?.id===id){E.sig='';E.neuf.add(r);await lire().catch(e=>console.warn(e));montrer(r)}
  say(tx`Accroché à la page ${num(page)}`,()=>{oter(r,o.photo).catch(e=>say(club.why(e)))})};
const oter=async(r,photo)=>{await rpc('duo_effacer',{reaction:r});if(photo)club.drop([photo]);if(E){E.l=E.l.filter(x=>x.id!==r);E.sig='';dessiner()}};
const vite=async o=>{if(dlg.open)dlg.close();rate();try{await poster(o)}catch(e){rate(club.why(e))}};
const tape=()=>{const v=!!$('#d-mot').value.trim();ecran.querySelector('#d-dire .go:not(.nt)').hidden=!v;ecran.querySelectorAll('#d-dire .nt').forEach(e=>e.hidden=v)};
const fbanque=()=>show(head(tx('Ta réaction'))+`<div class="seg"><button data-duo="onglet" data-id="c" aria-pressed="${banque==='c'}">${tx`Nos chats`}</button><button data-duo="onglet" data-id="e" aria-pressed="${banque==='e'}">${tx`Emojis`}</button></div>${banque==='c'?`<div class="bank">${Object.keys(CATS).map(k=>`<button data-duo="chat" data-id="${k}">${cat(k)}${CATS[k][0]}</button>`).join('')}</div>`:`<div class="bank e">${EMO.map(e=>`<button data-duo="emoji" data-id="${e}">${e}</button>`).join('')}</div>`}`);
/* le selfie : l'appareil photo de l'application, côté visage, puis un mot et un chat si on veut */
const revue=document.createElement('dialog');revue.id='selfie';revue.setAttribute('aria-label',tx('Ton selfie'));document.body.append(revue);
revue.addEventListener('close',()=>{if(pris)URL.revokeObjectURL(pris.u);pris=null;revue.innerHTML='';revue.style.cssText=''});
const essayer=blob=>{if(!E)return;$('#toast').hidden=true;pris={blob,u:URL.createObjectURL(blob),chat:''};revue.innerHTML=`<div class="vue"><img src="${pris.u}" alt="${tx`Ton selfie`}"><button class="rond x" data-duo="jeter" aria-label="${tx`Fermer`}">${ic('x')}</button><span class="tag">${tx`Page ${num(ou(duoDe(E.id))[0])}`}</span><span class="colle"></span><form id="d-photo"><p class="err" role="alert" hidden></p><input id="d-leg" autocomplete="off" enterkeyhint="done" maxlength="80" placeholder="${tx`Ajoute un mot`}" aria-label="${tx`Ajoute un mot`}"></form></div>
  <div class="bas"><div class="rang">${Object.keys(CATS).map(k=>`<button data-duo="coller" data-id="${k}" aria-pressed="false" aria-label="${CATS[k][0]}">${cat(k)}</button>`).join('')}</div><button class="rond parti" data-duo="envoyer" aria-label="${tx`Envoyer`}">${ic('up')}</button></div>`;revue.showModal();document.activeElement?.blur()};
const partir=async()=>{const s=pris,b=revue.querySelector('.parti'),er=revue.querySelector('.err');if(!s||!E||b.disabled)return;b.disabled=true;er.hidden=true;let p;
  try{p=await club.send(s.blob);club.poser(p,s.blob);const o={genre:'selfie',photo:p,chat:s.chat||null,texte:$('#d-leg').value.trim()};await poster(o);p=null;if(pris===s)revue.close();app.dock()}
  catch(e){if(p)club.drop([p]);if(pris===s){b.disabled=false;er.textContent=club.why(e);er.hidden=false}}};

/* ---------- inviter ---------- */
let guet=0;
const invite=()=>{const b=app.data().books[choix.livre],q=$('#d-q')?.value??'',dedans=new Set(a(b.id).map(d=>d.autre)),g=(choix.trouve??choix.amis)?.filter(u=>!dedans.has(u.id)),qui=choix.qui;
  const liste=!g?`<p class="soft">${tx`Chargement…`}</p>`:g.map(u=>`<button class="ami" data-duo="ami" data-id="${u.id}" aria-pressed="${qui?.id===u.id}">${visage(u)}<span>${esc(u.prenom)}<small>@${esc(u.pseudo)}</small></span></button>`).join('')||`<p class="soft">${choix.trouve?tx('Personne ne porte ce nom.'):tx('Cherche la personne par son prénom ou son pseudo.')}</p>`;
  if($('#d-amis')){$('#d-amis').innerHTML=liste;const m=$('#d-inviter');m.disabled=!qui;m.textContent=qui?tx`Inviter ${qui.prenom}`:tx('Inviter');return}
  show(head(tx('Lire à deux'))+`<p class="soft">${tx`Avec qui lire « ${esc(b.title)} » ?`}</p><input id="d-q" type="search" placeholder="${tx`Chercher un lecteur`}" aria-label="${tx`Chercher un lecteur`}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(q)}"><div id="d-amis">${liste}</div><button class="main" id="d-inviter" data-duo="envoyer-invitation" ${qui?'':'disabled'}>${qui?tx`Inviter ${esc(qui.prenom)}`:tx('Inviter')}</button><p class="soft" style="text-align:center">${tx`Vous verrez vos pages pour ce livre et, à la fin, vos deux notes. Rien d’autre.`}</p><button data-duo="lien">${tx`Cette personne n’a pas encore l’appli ?`}</button>`)};
const quitter=async(id,mot)=>{const mes=E?.id===id?E.l.filter(r=>r.a_moi&&r.photo).map(r=>r.photo):[];await rpc('duo_quitter',{cible:id});club.drop(mes);l=l.filter(d=>d.id!==id);garder();dlg.close();if(E?.id===id)ecran.close();draw();say(mot)};
const sur=(t,p,act,b,id)=>show(head(t)+`<p>${p}</p><button class="main" data-duo="${act}" data-id="${id}">${b}</button><button class="quiet" data-close>${tx`Annuler`}</button>`);

const ACT={
  ouvrir,fermer:()=>ecran.close(),
  inviter:async id=>{if(!club.logged)return club.join();choix={livre:id,amis:null,trouve:null,qui:null};if(dlg.open)dlg.close();invite();const c=choix;c.amis=await club.amis().catch(()=>[]);if(choix===c&&$('#d-amis')&&dlg.open)invite()},
  ami:id=>{const u=[...(choix.trouve??[]),...(choix.amis??[])].find(u=>u.id===id);choix.qui=choix.qui?.id===id?null:u;invite()},
  'envoyer-invitation':async(id,b)=>{const u=choix.qui,k=app.data().books[choix.livre];if(!u||!k)return;b.disabled=true;try{const e=etat(k),n=await rpc('duo_inviter',{qui:u.id,titre:k.title.slice(0,160),auteur:(k.author??'').slice(0,100),couverture:app.covOf(k)||null,page:e[0],pages:e[1]});(M.liens??={})[n]=k.id;(M.dit??={})[n]=e.join();garder();await charger().catch(()=>{});dlg.close();draw();say(tx`Invitation envoyée à ${u.prenom}`)}catch(e){b.disabled=false;b.nextElementSibling.textContent=club.why(e)}},
  lien:async()=>{const url=location.origin+location.pathname;try{if(navigator.share)await navigator.share({title:'Reading Society',text:tx('On lit un livre à deux ? Crée ton compte ici :'),url});else{await navigator.clipboard.writeText(url);say(tx('Lien copié'))}}catch(e){if(e.name!=='AbortError')say(tx('Le lien n’a pas pu être partagé.'))}},
  attente:id=>{const d=duoDe(id);sur(tx('Invitation envoyée'),tx`${esc(d.prenom)} n’a pas encore répondu pour « ${esc(d.titre)} ».`,'annuler',tx('Annuler l’invitation'),id)},
  annuler:id=>quitter(id,tx('Invitation annulée')),refuser:id=>quitter(id,tx('Invitation refusée')),
  accepter:async(id,btn)=>{const d=duoDe(id);btn.disabled=true;try{let b=livre(d);if(b?.status==='todo')app.lire(b.id);else if(!b)app.add({title:d.titre,author:d.auteur,cov:d.couverture??'',pages:d.pages},'reading');b=livre(d);const e=b?etat(b):[0,d.pages,0];await rpc('duo_accepter',{cible:id,page:e[0],pages:e[1]});(M.dit??={})[id]=[e[0],e[1],0].join();garder();await charger();ouvrir(id);say(tx`C’est parti avec ${d.prenom}`);suivre()}catch(e){btn.disabled=false;say(club.why(e))}},
  remettre:id=>{const d=duoDe(id);app.add({title:d.titre,author:d.auteur,cov:d.couverture??'',pages:d.pages},'reading');const b=livre(d);if(b&&d.page){app.save(b.id,{page:Math.min(d.page,b.pages-1)})}dessiner()},
  options:()=>{const d=duoDe(E.id);show(head(tx('Options'))+`<div class="liste"><button class="red" data-duo="arreter" data-id="${d.id}">${tx`Arrêter cette lecture à deux`}</button><button class="red" data-c="signaler" data-v="${d.autre}" data-s="">${tx`Signaler ${esc(d.prenom)}`}</button><button class="red" data-c="bloquer" data-v="${d.autre}">${tx`Bloquer ${esc(d.prenom)}`}</button></div>`)},
  arreter:id=>sur(tx('Arrêter cette lecture à deux ?'),tx('Vos réactions sont effacées pour vous deux. On ne peut pas les récupérer. Ton livre et ta page restent.'),'arreter-oui',tx('Arrêter'),id),'arreter-oui':id=>quitter(id,tx('Lecture à deux arrêtée')),
  banque:fbanque,onglet:v=>{banque=v;fbanque()},chat:k=>vite({genre:'chat',chat:k}),emoji:t=>vite({genre:'emoji',texte:t}),
  selfie:()=>club.selfie(essayer),jeter:()=>revue.close(),envoyer:partir,
  coller:k=>{pris.chat=pris.chat===k?'':k;revue.querySelector('.colle').innerHTML=pris.chat?cat(k):'';revue.querySelectorAll('.rang button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===pris.chat))},
  aimer:async(id,b)=>{const r=E.l.find(r=>r.id===id),v=!r.aimee,set=y=>{r.aimee=y;b.setAttribute('aria-pressed',y)};set(v);try{await rpc('duo_aimer',{reaction:id,oui:v})}catch(e){set(!v);rate(club.why(e))}},
  toucher:id=>{E.touche=E.touche===id?'':id;dessiner()},oter:async id=>{const r=E.l.find(r=>r.id===id);await oter(id,r?.photo);say(tx('Réaction supprimée'))}};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-duo]');if(!b||!Object.hasOwn(ACT,b.dataset.duo))return;try{await ACT[b.dataset.duo](b.dataset.id,b)}catch(x){say(club.why(x))}});
ecran.addEventListener('submit',async e=>{if(e.target.id!=='d-dire')return;const i=$('#d-mot'),v=i.value.trim();if(!v||i.readOnly)return;rate();i.readOnly=true;try{await poster({texte:v});i.value='';i.blur();tape()}catch(x){rate(club.why(x))}finally{i.readOnly=false}});
revue.addEventListener('submit',()=>$('#d-leg').blur());
ecran.addEventListener('input',e=>{if(e.target.id==='d-mot'){rate();tape()}});
dlg.addEventListener('input',e=>{if(e.target.id!=='d-q')return;clearTimeout(guet);guet=setTimeout(async()=>{const c=choix,v=e.target.value;try{const r=await club.cherche(v);if(choix===c&&$('#d-q')?.value===v){c.trouve=r;invite()}}catch(x){if($('#d-amis'))$('#d-amis').innerHTML=`<p>${esc(club.why(x))}</p>`}},300)});
/* note : la moitié gauche d'une étoile vaut une demie */
const noter=n=>{const b=livre(duoDe(E.id));if(b){app.save(b.id,{rating:Math.max(0,Math.min(5,n))});dessiner()}else say(tx('Remets d’abord ce livre dans ta bibliothèque.'))};
ecran.addEventListener('click',e=>{const s=e.target.closest('#d-note');if(!s)return;const x=(e.clientX-s.firstElementChild.getBoundingClientRect().left)/48;noter(Math.max(.5,Math.ceil(x*2)/2))});
ecran.addEventListener('keydown',e=>{if(e.target.id!=='d-note')return;const k={ArrowRight:.5,ArrowUp:.5,ArrowLeft:-.5,ArrowDown:-.5}[e.key];if(k){e.preventDefault();noter(+e.target.getAttribute('aria-valuenow')+k)}});
/* le clavier de l'iPhone recouvre la page : l'écran prend la place qui reste */
const cale=()=>{const v=visualViewport;for(const x of[ecran,revue])if(x.open){x.style.height=v.height+'px';x.style.top=v.offsetTop+'px'}};
globalThis.visualViewport?.addEventListener('resize',cale);globalThis.visualViewport?.addEventListener('scroll',cale);
setInterval(()=>{if(E&&!document.hidden)suivre()},8000);setInterval(()=>{if(!E&&!document.hidden)suivre()},30000);
return{cat,chats:Object.entries(CATS).map(([k,v])=>[k,v[0]]),card,pair,fiche,loose,changed,finis:()=>l.filter(d=>d.accepte&&d.il_a_fini).map(livre).filter(b=>b?.status==='done').map(b=>b.id),refresh:suivre,reset:()=>{l=[];M={};pret=false;try{localStorage.removeItem(CLE)}catch{}if(ecran.open)ecran.close()},
  donnees:async()=>{const r=[];for(const d of await rpc('mes_duos'))r.push({titre:d.titre,avec:d.prenom,page:d.page,pages:d.pages,note:d.ma_note,reactions:d.accepte?(await rpc('duo_lire',{cible:d.id,regarder:false})).filter(x=>x.a_moi):[]});return r}};
};
