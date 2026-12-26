/* Bilan du mois ou de l'année : une image 1080 × 1920 à partager, dessinée sur l'appareil. Rien n'est envoyé en ligne et aucun livre n'est modifié. */
globalThis.Bilan=(app,coin,club)=>{
const{$,show,head,dlg,say,num,cap,fmt,esc}=app,{TR}=coin.outils,W=1080,H=1920;
/* fonds en papier froissé et déchiré, aux couleurs de la charte : bilan/fond-….webp */
const FOND={beige:{n:'Beige'},rouge:{n:'Rouge'},noir:{n:'Noir'}},ROUGE='#5e0a12',SERIF='"EB Garamond"';
const after=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(Error('trop long')),ms))]);
const pics=new Map(),pic=n=>{if(!pics.has(n)){const i=new Image;i.src='bilan/'+n+'.webp';pics.set(n,i.decode().then(()=>i,e=>{pics.delete(n);throw e}))}return pics.get(n)};

/* ---------- les chiffres et les livres d'une période : « 2026 » ou « 2026-12 » ---------- */
const facts=k=>{const an=k.length===4,B=app.books(),fin=app.finished(k).sort((a,b)=>b.rating-a.rating||b.end.localeCompare(a.end)),months=an?Array.from({length:12},(_,i)=>k+'-'+String(i+1).padStart(2,'0')):[k];
  let days=0,run=0,best=0;const seen=new Map();for(const m of months){for(let d=1;d<=app.daysIn(m);d++){const s=app.sessions(m+'-'+String(d).padStart(2,'0'));if(s.length){days++;best=Math.max(best,++run);for(const x of s)seen.set(x.b,(seen.get(x.b)??0)+x.n)}else run=0}for(const x of app.loose(m))seen.set(x.b,(seen.get(x.b)??0)+x.n)}
  const pages=months.reduce((a,m)=>a+app.monthPages(m),0),others=[...seen].sort((a,b)=>b[1]-a[1]).map(([id])=>B[id]).filter(b=>b&&!fin.includes(b)),n={};for(const b of fin){const g=app.genre(b);if(g)n[g]=(n[g]??0)+1}
  /* les pages d'un livre importé ne sont pas dans le suivi : le mot « notées » le dit */
  const part=fin.some(b=>b.when?.imp||b.imp&&!seen.has(b.id)),au=new Set(fin.map(b=>app.plain(b.author)).filter(Boolean)).size;
  const four=[[fin.length,'livre fini','livres finis'],[pages,part?'page notée':'page lue',part?'pages notées':'pages lues'],[days,'jour de lecture','jours de lecture'],[best>1?best:0,'jour de suite','jours de suite'],[au,'auteur lu','auteurs lus'],[others.length,'livre commencé','livres commencés']].filter((x,i)=>x[0]>0||i===0&&pages+days>0).slice(0,4);
  return{an,fin,list:[...fin,...others],four:four.map(([v,a,b])=>[num(v),v<2?a:b]),genre:Object.entries(n).sort((a,b)=>b[1]-a[1])[0]?.[0]??''}};
const title=k=>k.length===4?['Mon année de lecture',k]:['Mon mois de lecture',cap(fmt(k+'-01',{month:'long',year:'numeric'}))];

/* ---------- le dessin ---------- */
const shadow=(x,b,dy,c='#000a')=>{x.shadowBlur=b;x.shadowOffsetY=dy;x.shadowColor=c},flatten=x=>{x.shadowBlur=0;x.shadowOffsetY=0;x.shadowColor='transparent'};
const wrap=(x,t,max,n)=>{const l=[''];for(const w of t.split(/\s+/)){const s=(l.at(-1)+' '+w).trim();if(l.at(-1)&&x.measureText(s).width>max)l.push(w);else l[l.length-1]=s}if(l.length>n){l.length=n;l[n-1]+='…'}return l};
const cover=async b=>{for(const u of app.srcs(b))try{return await after(TR.photo(u),9000)}catch(e){console.warn(e)}return null};
/* le hasard est toujours le même pour un même bilan : l'image ne change pas d'une ouverture à l'autre */
const hasard=t=>{let h=7;for(const c of t)h=(h*31+c.charCodeAt(0))>>>0;return()=>((h=(h*1103515245+12345)>>>0)>>>8)/16777216};
const at=(x,X,Y,deg,f)=>{x.save();x.translate(X,Y);x.rotate(deg*Math.PI/180);const r=f();return r?.finally?r.finally(()=>x.restore()):(x.restore(),r)};
const pose=(x,m,X,Y,w,deg=0,b=18,dy=8,c='#3a0a1259')=>at(x,X,Y,deg,()=>{const h=w*m.height/m.width;shadow(x,b,dy,c);x.drawImage(m,-w/2,-h/2,w,h);flatten(x)});
const fit=(x,t,max,z,f)=>{x.font=f(z);while(z>20&&x.measureText(t).width>max)x.font=f(z-=2);return z};
const court=(x,t,max)=>{if(x.measureText(t).width<=max)return t;while(t&&x.measureText(t+'…').width>max)t=t.slice(0,-1);return t.trimEnd()+'…'};
/* un livre posé à plat, couverture légèrement en relief */
const livre=(x,b,m,X,Y,w,deg)=>at(x,X,Y,deg,()=>{const h=w*1.5,l=-w/2,t=-h/2;shadow(x,24,12,'#2a060c80');x.fillStyle=app.tint(b);x.beginPath();x.roundRect(l,t,w,h,[3,7,7,3]);x.fill();flatten(x);x.save();x.clip();
  if(m){const k=Math.max(w/m.width,h/m.height);x.imageSmoothingQuality='high';x.drawImage(m,-m.width*k/2,-m.height*k/2,m.width*k,m.height*k)}
  else{const z=w/8.2;x.fillStyle='#171717';x.textAlign='left';x.font=`500 ${z}px ${SERIF}`;wrap(x,b.title,w-w*.22,5).forEach((q,i)=>x.fillText(q,l+w*.13,t+w*.2+i*z*1.05));x.font=`500 ${w/13}px Figtree`;wrap(x,b.author,w-w*.22,2).forEach((q,i)=>x.fillText(q,l+w*.13,t+h-w*.17+i*w/11))}
  const g=x.createLinearGradient(l,0,l+w,0);for(const[p,c]of[[0,'#0004'],[.03,'#fff5'],[.055,'#0004'],[.09,'#0000'],[.5,'#ffffff1f'],[1,'#0002']])g.addColorStop(p,c);x.fillStyle=g;x.fillRect(l,t,w,h);x.restore()});
/* trait de stylo sous le livre préféré */
const souligne=(x,X,Y,w)=>{x.save();x.strokeStyle=ROUGE;x.lineWidth=4;x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(X-4,Y+2);x.quadraticCurveTo(X+w*.5,Y-5,X+w+10,Y-1);x.quadraticCurveTo(X+w*.6,Y+3,X+w*.3,Y+8);x.stroke();x.restore()};
/* places des couvertures : de une à douze, en éventail au-dessus de l'enveloppe */
const places=(n,r)=>{const w=n<2?330:n<3?300:n<4?272:n<6?236:n<9?206:182,rows=n<4?[n]:n<6?[n-2,2]:n<9?[4,n-4]:[4,4,n-8].filter(Boolean),out=[];
  rows.forEach((c,j)=>{const last=j===rows.length-1,Y=rows.length===1?1290:rows.length===2?[1160,1420][j]:[1100,1290,1475][j],span=Math.min(860-w*.55,(c-1)*w*(n<4?1.02:1.06)),mid=540+(j%2?14:-6);for(let i=0;i<c;i++){const q=c>1?i/(c-1)-.5:0;out.push({X:mid+q*span,Y:Y+Math.abs(q)*(last?52:30)+(r()-.5)*26,d:q*(n<4?17:16)+(r()-.5)*(n>1?17:8),w})}});return out};
/* le sceau de cire et ses deux pans de ruban */
const ruban=(x,cire)=>{for(const[d,l]of[[13,190],[-11,168]])at(x,548,1705,d,()=>{shadow(x,8,5,'#1a050859');const g=x.createLinearGradient(-19,0,19,0);for(const[p,c]of[[0,'#4a0710'],[.4,'#7c1420'],[1,'#4f0811']])g.addColorStop(p,c);x.fillStyle=g;x.beginPath();x.moveTo(-19,0);x.lineTo(19,0);x.lineTo(19,l);x.lineTo(0,l-20);x.lineTo(-19,l);x.fill()});
  pose(x,cire,548,1690,196,4,16,9,'#2a060c80')};
/* la scène : chaque élément du collage est une fonction qui le dessine à sa place. L'image finale les enchaîne, l'animation les bouge un par un */
const scene=async(k,s)=>{const f=facts(k),r=hasard(k),fond='fond-'+s;
  const noms=[fond,'page','feuille','carte','carton','enveloppe-fond','enveloppe-poche','trombone','cire','tampon'],list=f.list.slice(0,12);
  const[I,photos]=await Promise.all([Promise.all(noms.map(pic)).then(l=>Object.fromEntries(l.map((m,i)=>[noms[i],m]))),Promise.all(list.map(cover)),...[`500 90px ${SERIF}`,`600 40px ${SERIF}`,'500 32px Figtree','600 32px Figtree'].map(t=>document.fonts.load(t,'Aé0'+f.list.map(b=>b.title+b.author).join('')+f.genre).catch(()=>{}))]);
  const D={I};D.fond=x=>{x.drawImage(I[fond],0,0,W,H);
  pose(x,I.page,905,250,640,9,26,10);pose(x,I.page,120,1330,600,-13,26,10)};
  D.dos=x=>pose(x,I['enveloppe-fond'],540,1390,930,-2,40,16);
  /* la lettre : titre et liste des livres, en noir et rouge foncé sur papier clair */
  const[small,big]=title(k),L=f.fin.length?f.fin:f.list,NOIR='#171717';
  D.lettre=x=>{pose(x,I.feuille,535,540,960,-1.2,34,14);
  at(x,535,540,-1.2,()=>{x.textAlign='left';x.fillStyle=NOIR;x.font='600 32px Figtree';x.fillText(small,-392,-330);x.fillStyle=ROUGE;const z=fit(x,big,780,f.an?230:150,z=>`600 ${z}px ${SERIF}`);x.fillText(big,-396-z*.02,f.an?-165:-195);
    x.fillRect(-392,-128,784,3);let Y=-62,vus=0;
    for(const[i,b]of L.entries()){if(i>3||Y>205)break;vus++;const X=-392;x.fillStyle=ROUGE;x.font=`600 46px ${SERIF}`;x.fillText(i+1,X,Y);x.fillStyle=NOIR;const l=wrap(x,b.title.split(/ ?[:(]/)[0],355,Y>140&&L.length>3?1:2).map(q=>court(x,q,385));l.forEach((q,j)=>x.fillText(q,X+44,Y+j*44));if(!i&&f.fin.length>1&&b.rating>=4)souligne(x,X+44,Y+(l.length-1)*44+14,x.measureText(l.at(-1)).width);
      Y+=l.length*44-6+(!i&&f.fin.length>1&&b.rating>=4?12:0);x.font='500 28px Figtree';x.fillStyle='#4a4446';x.fillText(court(x,b.author,385),X+44,Y);Y+=58}
    if(L.length>vus){x.font='600 30px Figtree';x.fillStyle=ROUGE;x.fillText('et '+(L.length-vus)+(L.length-vus>1?' autres livres':' autre livre'),-348,Y)}
    else if(L.length<3){x.font=`600 40px ${SERIF}`;x.fillStyle=ROUGE;x.fillText('Lire n’est',-392,170);x.fillText('pas une course.',-392,214)}})};
  D.tampon=x=>at(x,838,164,8,()=>{x.globalCompositeOperation='multiply';x.drawImage(I.tampon,-114,-72,228,143)});
  /* les chiffres, en clair sur un papier rouge foncé */
  D.carte=x=>{at(x,812,700,3.5,()=>{const w=380,h=463,n=f.four.length;shadow(x,22,9,'#1a050866');x.drawImage(I.carte,-w/2,-h/2,w,h);flatten(x);x.textAlign='center';
    f.four.forEach(([v,t],i)=>{const X=n<2?0:n===3&&i===2?0:(i%2?82:-82),Y=n<3?0:i<2?-88:106;x.fillStyle='#fffaf3';fit(x,v,138,96,z=>`600 ${z}px ${SERIF}`);x.fillText(v,X,Y);x.font='600 27px Figtree';x.fillStyle='#f0e4d8';const q=t.split(' ');x.fillText(q[0],X,Y+38);x.fillText(q.slice(1).join(' '),X,Y+70)})});
  pose(x,I.trombone,826,482,44,6,6,4)};
  /* les couvertures, puis la poche de l'enveloppe par-dessus */
  const P=places(list.length,r);D.places=P;D.livres=P.map((q,i)=>x=>livre(x,list[i],photos[i],q.X,q.Y,q.w,q.d));
  D.poche=x=>pose(x,I['enveloppe-poche'],540,1390,930,-2,22,-4,'#3a0a1240');
  D.sceau=x=>ruban(x,I.cire);
  /* le genre, sur une étiquette déchirée */
  D.genre=x=>f.genre&&at(x,262,944,-4,()=>{shadow(x,16,7,'#1a050859');x.drawImage(I.carton,-172,-68,344,136);flatten(x);x.textAlign='center';x.fillStyle='#4a3a34';x.font='600 24px Figtree';x.fillText('Genre le plus lu',0,-14);x.fillStyle=ROUGE;fit(x,f.genre,290,48,z=>`600 ${z}px ${SERIF}`);x.fillText(f.genre,0,34)});
  D.image=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');for(const d of[D.fond,D.dos,D.lettre,D.tampon,D.carte,...D.livres,D.poche,D.sceau,D.genre])d(x);return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('image')),'image/jpeg',.93))};
  return D};
const paint=async(k,s)=>(await scene(k,s)).image();

/* ---------- l'animation : enveloppe fermée, le sceau se décolle, le rabat s'ouvre, la lettre et les livres sortent ---------- */
const Q=.75,PLI=-67.9,LARGE=930,RABAT=416.6,calme=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const borne=v=>Math.min(1,Math.max(0,v)),doux=v=>v<.5?4*v**3:1-(2-2*v)**3/2,sort=v=>1-(1-v)**3,rebond=v=>1+2.3*(v-1)**3+1.3*(v-1)**2;
const calque=(d,X,Y,w,h)=>{const c=document.createElement('canvas');c.width=w*Q;c.height=h*Q;const x=c.getContext('2d');x.scale(Q,Q);x.translate(-X,-Y);d(x);return{c,X,Y,w,h}};
const montre=(x,l,{dx=0,dy=0,z=1,r=0,a=1}={})=>{if(a<=0||z<=0)return;const cx=l.X+l.w/2,cy=l.Y+l.h/2;x.save();x.globalAlpha=a;x.translate(cx+dx,cy+dy);x.rotate(r*Math.PI/180);x.scale(z,z);x.drawImage(l.c,-l.w/2,-l.h/2,l.w,l.h);x.restore()};
let film=null;
const joue=(k,s,attente)=>{film?.fin();const d=document.createElement('dialog');d.className='film';d.setAttribute('aria-label','Ton bilan s’ouvre');d.innerHTML=`<canvas width="${W*Q}" height="${H*Q}" aria-hidden="true"></canvas><button>Passer</button>`;document.body.append(d);d.showModal();
  const x=d.querySelector('canvas').getContext('2d');let vivant=true,go=0,S=null,E=null,depuis=performance.now();
  const fin=()=>{if(!vivant)return;vivant=false;film=null;d.classList.add('part');setTimeout(()=>{d.close();d.remove()},calme()?0:320)};film={fin};d.addEventListener('click',fin);d.addEventListener('cancel',e=>{e.preventDefault();fin()});
  const fermee=Promise.all(['fond-'+s,'page','enveloppe-fond','enveloppe-poche','enveloppe-rabat','cire'].map(pic)).then(([fond,page,dos,poche,rabat])=>{E={rabat,dos,
    fond:calque(x=>{x.drawImage(fond,0,0,W,H);pose(x,page,905,250,640,9,26,10);pose(x,page,120,1330,600,-13,26,10)},0,0,W,H),
    corps:calque(x=>at(x,540,1390,-2,()=>{const k=LARGE/960;shadow(x,36,16,'#1a050859');x.drawImage(dos,0,424,960,576,-LARGE/2,PLI-6*k,LARGE,576*k)}),20,1240,1040,680),
    poche:calque(x=>pose(x,poche,540,1390,LARGE,-2,22,-4,'#3a0a1240'),20,1240,1040,680)}});
  /* angle du rabat : 0 fermé, 1 ouvert */
  const rabat=(dy,o)=>{const a=o*Math.PI,c=Math.cos(a),h=Math.max(.004,Math.abs(c));x.save();x.translate(540,1390+dy);x.rotate(-2*Math.PI/180);x.translate(0,PLI);x.scale(1+.07*Math.sin(a),h);if(c>0){if(o<.3){x.shadowBlur=14;x.shadowOffsetY=6*(1+o*4);x.shadowColor='#1a05084d'}x.drawImage(E.rabat,-LARGE/2,-11,LARGE,RABAT+7)}else x.drawImage(E.dos,0,0,960,430,-LARGE/2,-RABAT,LARGE,RABAT);x.restore()};
  const image=now=>{if(!vivant)return;requestAnimationFrame(image);if(!E)return;const t=go?(now-go)/1000:0,p=(a,b)=>borne((t-a)/(b-a));x.setTransform(Q,0,0,Q,0,0);x.imageSmoothingQuality='high';
    const entree=sort(borne((now-depuis)/600)),dy=-640*(1-doux(p(1.35,2.15)))+(go?0:Math.sin((now-depuis)/650)*7)+(1-entree)*1000,o=doux(p(.75,1.45));
    montre(x,E.fond);if(o>=.5)rabat(dy,o);montre(x,E.corps,{dy});
    if(S&&o>.5){x.save();x.beginPath();x.rect(0,-900,W,900+1840+dy);x.clip();
      const l=doux(p(1.75,2.65));montre(x,S.lettre,{dy:dy+(1-l)*1270,z:.84+.16*borne(l*1.3-.3),r:(1-l)*2});
      if(t>3.05)montre(x,S.carte,{z:.6+.4*rebond(p(3.05,3.4)),a:p(3.05,3.2),r:(1-p(3.05,3.4))*9});
      S.livres.forEach((b,i)=>{const n=S.livres.length,d=2.2+i*Math.min(.12,.9/n),q=p(d,d+.7);if(q>0)montre(x,b,{dx:(540-b.X-b.w/2)*(1-sort(q))*.6,dy:(1-rebond(q))*(1720-b.Y-b.h/2)+dy,z:.8+.2*q,r:(1-q)*(i%2?14:-14)})});x.restore()}
    montre(x,E.poche,{dy});if(o<.5)rabat(dy,o)
    if(S){if(t>3.35)montre(x,S.genre,{z:.6+.4*rebond(p(3.35,3.65)),a:p(3.35,3.5),r:(1-p(3.35,3.65))*-10});
      if(t>3.6){const q=p(3.6,3.78);x.globalCompositeOperation='multiply';montre(x,S.tampon,{z:1.9-.9*q*q,a:q});x.globalCompositeOperation='source-over'}}
    /* le sceau : il tremble, se décolle, puis revient se poser à la fin */
    const u=p(.6,1);if(E.sceau){if(u<1)montre(x,E.sceau,{dy:dy-150*u*u,z:1+.5*u*u,a:1-u*u,r:Math.sin(p(.2,.62)*Math.PI*5)*5*(1-u)-16*u*u});if(t>3.9){const q=p(3.9,4.1);montre(x,E.sceau,{z:1.7-.7*q*q,a:q})}}
    if(t>4.95)fin()};
  fermee.then(async()=>{const cire=await pic('cire');E.sceau=calque(x=>ruban(x,cire),420,1560,260,360)}).catch(fin);requestAnimationFrame(image);
  attente.then(async D=>{await fermee;S={lettre:calque(D.lettre,20,10,1030,1070),carte:calque(D.carte,600,380,430,580),genre:calque(D.genre,70,850,400,190),tampon:calque(D.tampon,700,70,280,190),livres:D.livres.map((f,i)=>{const{X,Y,w}=D.places[i];return calque(f,X-w,Y-w,w*2,w*2)})};
    await new Promise(k=>setTimeout(k,Math.max(0,900-(performance.now()-depuis))));go=performance.now()}).catch(fin)};

/* ---------- la fiche ---------- */
let P=null,turn=0;
const open=k=>{const t=app.today();P={an:k.slice(0,4),mois:k.length===7?k:k===t.slice(0,4)?t.slice(0,7):k+'-12',k,s:P?.s??'beige'};sheet(true)};
const sheet=async anime=>{const me=++turn,f=facts(P.k),any=f.four.length>0;P.blob=null;const y=dlg.open&&dlg.querySelector('.bilan')?dlg.scrollTop:0,sx=dlg.querySelector('.bilan-styles')?.scrollLeft??0;
  show(head('Mon bilan')+`<div class="bilan"><div class="seg">${[[P.an,'Année '+P.an],[P.mois,cap(fmt(P.mois+'-01',{month:'long',year:'numeric'}))]].map(([k,n])=>`<button data-b-k="${k}" aria-pressed="${k===P.k}">${n}</button>`).join('')}</div>
  <div class="bilan-vue">${any?'<p class="soft" role="status">Je prépare ton image…</p>':'<p class="soft">Rien de noté sur cette période pour l’instant.</p>'}</div>
  <div class="chips bilan-styles" role="group" aria-label="Couleur du fond">${Object.entries(FOND).map(([k,s])=>`<button data-b-s="${k}" aria-pressed="${k===P.s}">${s.n}</button>`).join('')}</div>
  <button class="main" data-b-go disabled>Partager l’image</button>${club?.logged?'<button class="quiet" data-b-story disabled>Mettre dans ma story</button>':''}</div>`);dlg.scrollTop=y;dlg.querySelector('.bilan-styles').scrollLeft=sx;
  if(!any)return;const sc=scene(P.k,P.s);let pret;if(anime&&!calme())joue(P.k,P.s,new Promise((ok,no)=>{pret=ok;sc.catch(no)}));
  try{const D=await sc,b=await D.image();pret?.(D);if(me!==turn||!dlg.querySelector('.bilan'))return;P.blob=b;if(P.u)URL.revokeObjectURL(P.u);P.u=URL.createObjectURL(b);const i=new Image;i.alt=title(P.k).join(' ')+' : '+f.four.map(q=>q.join(' ')).join(', ');i.src=P.u;await i.decode().catch(()=>{});dlg.querySelector('.bilan-vue').replaceChildren(i);dlg.querySelectorAll('.bilan [disabled]').forEach(e=>e.disabled=false)}
  catch(e){console.error(e);if(me===turn&&dlg.querySelector('.bilan-vue'))dlg.querySelector('.bilan-vue').innerHTML='<p class="soft">L’image n’a pas pu être préparée. Vérifie ta connexion, puis touche une couleur pour réessayer.</p>'}};
const share=async()=>{if(!P.blob)return;const f=new File([P.blob],'mon-bilan-'+P.k+'.jpg',{type:'image/jpeg'});
  if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){if(e.name!=='AbortError')say('Le partage n’a pas abouti. Garde le doigt sur l’image pour l’enregistrer.')}return}
  const a=document.createElement('a');a.href=P.u;a.download=f.name;a.click();say('Image téléchargée')};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.bilan)open(d.bilan);else if(d.bK){P.k=d.bK;sheet(true)}else if(d.bS){P.s=d.bS;sheet()}else if('bGo'in d)share();else if('bStory'in d&&P.blob){const f=P.blob;dlg.close();club.photo(f)}});
return{open,paint,button:(k,t)=>facts(k).four.length?`<button class="main" data-bilan="${k}" style="width:100%;margin-top:14px">${esc(t)}</button>`:''}};
