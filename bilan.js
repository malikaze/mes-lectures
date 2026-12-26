/* Bilan du mois ou de l'année : une image 1080 × 1920 à partager, dessinée sur l'appareil. Rien n'est envoyé en ligne et aucun livre n'est modifié. */
globalThis.Bilan=(app,coin,club)=>{
const{$,show,head,dlg,say,num,cap,fmt,esc}=app,{TR}=coin.outils,W=1080,H=1920;
/* couleurs du fond, tirées de la charte */
const FOND={rose:{n:'Rose',c:'#efc3cd'},beige:{n:'Beige',c:'#e6d2c0'},rouge:{n:'Rouge',c:'#5e0a12'}},ROUGE='#5e0a12',ENCRE='#7d1a28',MAIN='"Pinyon Script"',SERIF='"EB Garamond"';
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
/* trait de stylo autour d'un mot */
const entoure=(x,X,Y,w,h,r)=>{x.save();x.strokeStyle=ROUGE;x.lineWidth=2.6;x.lineCap='round';x.globalAlpha=.85;x.beginPath();for(let i=0;i<=76;i++){const a=-2.5+i/76*Math.PI*4.15,k=1+.035*Math.sin(a*1.7+r()*.12)+(i/76-.5)*.07;x[i?'lineTo':'moveTo'](X+Math.cos(a)*w/2*k,Y+Math.sin(a)*h/2*k+Math.cos(a)*3)}x.stroke();x.restore()};
/* bordure au point de croix */
const POINT=['0110110','1111111','1111111','0111110','0011100','0001000'],broderie=(x,w,h)=>{const u=3.4,s=7*u+11,m=20;x.fillStyle=ROUGE;const motif=(X,Y)=>POINT.forEach((l,j)=>[...l].forEach((c,i)=>{if(c==='1'){x.beginPath();x.arc(X+(i-3)*u,Y+(j-2.5)*u,u*.41,0,7);x.fill()}})),pt=(X,Y)=>{x.beginPath();x.arc(X,Y,2.1,0,7);x.fill()};
  const nx=Math.round((w-2*m)/s),ny=Math.round((h-2*m)/s),sx=(w-2*m)/nx,sy=(h-2*m)/ny;for(let i=0;i<=nx;i++)for(const Y of[m,h-m]){motif(m+i*sx,Y);if(i<nx)pt(m+(i+.5)*sx,Y)}for(let j=1;j<=ny;j++)for(const X of[m,w-m]){if(j<ny)motif(X,m+j*sy);pt(X,m+(j-.5)*sy)}};
/* places des couvertures : de une à douze, en éventail au-dessus de l'enveloppe */
const places=(n,r)=>{const w=n<2?330:n<3?300:n<4?272:n<6?236:n<9?206:182,rows=n<4?[n]:n<6?[n-2,2]:n<9?[4,n-4]:[4,4,n-8].filter(Boolean),out=[];
  rows.forEach((c,j)=>{const last=j===rows.length-1,Y=rows.length===1?1290:rows.length===2?[1160,1420][j]:[1100,1290,1475][j],span=Math.min(860-w*.55,(c-1)*w*(n<4?1.02:1.06)),mid=540+(j%2?14:-6);for(let i=0;i<c;i++){const q=c>1?i/(c-1)-.5:0;out.push({X:mid+q*span,Y:Y+Math.abs(q)*(last?52:30)+(r()-.5)*26,d:q*(n<4?17:16)+(r()-.5)*(n>1?17:8),w})}});return out};
const paint=async(k,s)=>{const f=facts(k),r=hasard(k),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),F=FOND[s];
  const noms=['grain','page','feuille','carte','carton','enveloppe-fond','enveloppe-poche','noeud','etoile','trombone','cire','tampon','chat'],list=f.list.slice(0,12);
  const[I,photos]=await Promise.all([Promise.all(noms.map(pic)).then(l=>Object.fromEntries(l.map((m,i)=>[noms[i],m]))),Promise.all(list.map(cover)),...[`90px ${MAIN}`,`500 90px ${SERIF}`,'500 32px Figtree','600 32px Figtree'].map(t=>document.fonts.load(t,'Aé0'+f.list.map(b=>b.title+b.author).join('')+f.genre).catch(()=>{}))]);
  x.fillStyle=F.c;x.fillRect(0,0,W,H);x.globalCompositeOperation='overlay';x.drawImage(I.grain,0,0,W,H);x.globalCompositeOperation='source-over';
  pose(x,I.page,905,250,640,9,26,10);pose(x,I.page,120,1330,600,-13,26,10);
  pose(x,I['enveloppe-fond'],540,1390,930,-2,40,16);
  /* la lettre : titre, liste des livres et chiffres */
  pose(x,I.feuille,532,545,930,-1.2,34,14);
  const[small,big]=title(k);
  at(x,532,545,-1.2,()=>{x.textAlign='center';x.fillStyle=ENCRE;x.letterSpacing='7px';x.font=`600 27px ${SERIF}`;x.fillText(small.toUpperCase(),110,-352);x.letterSpacing='0px';x.fillStyle=ROUGE;fit(x,big,f.an?600:800,f.an?225:176,z=>`${z}px ${MAIN}`);x.fillText(big,f.an?90:20,f.an?-185:-200);
    const L=(f.fin.length?f.fin:f.list),max=L.length>5?4:5,seen=L.slice(0,max);x.textAlign='left';let Y=-72;
    seen.forEach((b,i)=>{x.font='600 31px Figtree';x.fillStyle=ROUGE;x.fillText(i+1+'.',-404,Y);const t=court(x,b.title.split(/ ?[:(]/)[0],395);x.fillText(t,-364,Y);if(!i&&f.fin.length>1&&b.rating>=4)entoure(x,-364+x.measureText(t).width/2,Y-10,x.measureText(t).width+30,56,r);
      x.fillStyle=ENCRE;fit(x,b.author,400,45,z=>`${z}px ${MAIN}`);x.fillText(b.author,-346,Y+46);Y+=98});
    if(L.length>max){x.font=`46px ${MAIN}`;x.fillStyle=ROUGE;x.fillText('et '+(L.length-max)+' autres…',-364,Y+6)}
    else if(L.length<4){x.font=`50px ${MAIN}`;x.fillStyle=ENCRE;x.fillText('Lire n’est pas une course.',-398,Math.max(Y+40,215))}});
  /* la carte brodée et ses chiffres */
  at(x,806,706,5,()=>{const w=390,h=440,n=f.four.length;shadow(x,22,9,'#3a0a1259');x.drawImage(I.carte,-w/2,-h/2,w,h);flatten(x);x.save();x.translate(-w/2,-h/2);broderie(x,w,h);x.restore();x.textAlign='center';
    f.four.forEach(([v,t],i)=>{const X=n<2?0:n===3&&i===2?0:(i%2?80:-80),Y=n<3?40:i<2?-22:122;x.fillStyle=ROUGE;fit(x,v,146,92,z=>`500 ${z}px ${SERIF}`);x.fillText(v,X,Y);x.font='500 23px Figtree';x.fillStyle='#4a2a30';const q=t.split(' ');x.fillText(q[0],X,Y+30);x.fillText(q.slice(1).join(' '),X,Y+56)})});
  pose(x,I.noeud,822,506,216,6,12,7);
  /* le genre, sur un carton tenu par un trombone */
  if(f.genre){at(x,214,150,-9,()=>{shadow(x,20,9,'#3a0a1266');x.drawImage(I.carton,-150,-98,300,196);flatten(x);x.textAlign='center';x.fillStyle='#f0c3cc';x.letterSpacing='3px';x.font=`600 20px ${SERIF}`;x.fillText('MON GENRE',14,-22);x.letterSpacing='0px';x.fillStyle='#f9dfe5';const g=f.genre.length>13?f.genre.split(/ (?=\S+$)/):[f.genre],z=Math.min(...g.map(q=>fit(x,q,258,g.length>1?52:70,z=>`${z}px ${MAIN}`)));x.font=`${z}px ${MAIN}`;g.forEach((q,i)=>x.fillText(q,0,g.length>1?26+i*46:46))});pose(x,I.trombone,112,82,42,-14,6,4)}
  /* les couvertures, puis la poche de l'enveloppe par-dessus */
  const P=places(list.length,r);for(const i of P.map((_,i)=>i))livre(x,list[i],photos[i],P[i].X,P[i].Y,P[i].w,P[i].d);
  pose(x,I['enveloppe-poche'],540,1390,930,-2,22,-4,'#3a0a1240');
  at(x,858,1748,-9,()=>{x.globalCompositeOperation='multiply';x.drawImage(I.tampon,-128,-80,256,161)});
  pose(x,I.cire,548,1700,196,4,16,9,'#2a060c80');pose(x,I.chat,196,1742,270,-6,14,7);
  pose(x,I.etoile,1000,985,104,14,12,7);pose(x,I.etoile,70,1010,84,-16,12,7);pose(x,I.etoile,1010,1590,72,-10,10,6);
  return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('image')),'image/jpeg',.93))};

/* ---------- la fiche ---------- */
let P=null,turn=0;
const open=k=>{const t=app.today();P={an:k.slice(0,4),mois:k.length===7?k:k===t.slice(0,4)?t.slice(0,7):k+'-12',k,s:P?.s??'rose'};sheet()};
const sheet=async()=>{const me=++turn,f=facts(P.k),any=f.four.length>0;P.blob=null;const y=dlg.open&&dlg.querySelector('.bilan')?dlg.scrollTop:0,sx=dlg.querySelector('.bilan-styles')?.scrollLeft??0;
  show(head('Mon bilan')+`<div class="bilan"><div class="seg">${[[P.an,'Année '+P.an],[P.mois,cap(fmt(P.mois+'-01',{month:'long',year:'numeric'}))]].map(([k,n])=>`<button data-b-k="${k}" aria-pressed="${k===P.k}">${n}</button>`).join('')}</div>
  <div class="bilan-vue">${any?'<p class="soft" role="status">Je prépare ton image…</p>':'<p class="soft">Rien de noté sur cette période pour l’instant.</p>'}</div>
  <div class="chips bilan-styles" role="group" aria-label="Couleur du fond">${Object.entries(FOND).map(([k,s])=>`<button data-b-s="${k}" aria-pressed="${k===P.s}">${s.n}</button>`).join('')}</div>
  <button class="main" data-b-go disabled>Partager l’image</button>${club?.logged?'<button class="quiet" data-b-story disabled>Mettre dans ma story</button>':''}</div>`);dlg.scrollTop=y;dlg.querySelector('.bilan-styles').scrollLeft=sx;
  if(!any)return;try{const b=await paint(P.k,P.s);if(me!==turn||!dlg.querySelector('.bilan'))return;P.blob=b;if(P.u)URL.revokeObjectURL(P.u);P.u=URL.createObjectURL(b);const i=new Image;i.alt=title(P.k).join(' ')+' : '+f.four.map(q=>q.join(' ')).join(', ');i.src=P.u;await i.decode().catch(()=>{});dlg.querySelector('.bilan-vue').replaceChildren(i);dlg.querySelectorAll('.bilan [disabled]').forEach(e=>e.disabled=false)}
  catch(e){console.error(e);if(me===turn&&dlg.querySelector('.bilan-vue'))dlg.querySelector('.bilan-vue').innerHTML='<p class="soft">L’image n’a pas pu être préparée. Vérifie ta connexion, puis touche une couleur pour réessayer.</p>'}};
const share=async()=>{if(!P.blob)return;const f=new File([P.blob],'mon-bilan-'+P.k+'.jpg',{type:'image/jpeg'});
  if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){if(e.name!=='AbortError')say('Le partage n’a pas abouti. Garde le doigt sur l’image pour l’enregistrer.')}return}
  const a=document.createElement('a');a.href=P.u;a.download=f.name;a.click();say('Image téléchargée')};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.bilan)open(d.bilan);else if(d.bK){P.k=d.bK;sheet()}else if(d.bS){P.s=d.bS;sheet()}else if('bGo'in d)share();else if('bStory'in d&&P.blob){const f=P.blob;dlg.close();club.photo(f)}});
return{open,paint,button:(k,t)=>facts(k).four.length?`<button class="main" data-bilan="${k}" style="width:100%;margin-top:14px">${esc(t)}</button>`:''}};
