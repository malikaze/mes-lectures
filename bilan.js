/* Bilan du mois ou de l'année : une image 1080 × 1920 à partager, dessinée sur l'appareil. Rien n'est envoyé en ligne et aucun livre n'est modifié. */
globalThis.Bilan=(app,coin,club)=>{
const{$,show,head,dlg,say,num,cap,fmt,esc}=app,{TR,STYLE,DECO,size}=coin.outils,NOM='The Reading Society',W=1080,H=1920,U=W/390,LEFT=29,WIDE=332,ROW=168,FLOOR=19;
const MUR={fantasy:['#2c1d14','#120b07'],romance:['#fdf3f0','#f3d3d0'],noir:['#2a2a2d','#0d0d0e'],blanc:['#fbf9f6','#e9e4dd'],classique:['#1f3a30','#0b1712'],thriller:['#2b1a1e','#0c0709'],sf:['#16233d','#070c16']};
const after=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(Error('trop long')),ms))]);
const pics=new Map(),pic=n=>{if(!pics.has(n)){const i=new Image;i.src='etageres/'+n+'.webp';pics.set(n,i.decode().then(()=>i,e=>{pics.delete(n);throw e}))}return pics.get(n)};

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
const face=async(x,b,X,Y,w,h)=>{let m=null;for(const u of app.srcs(b))try{m=await after(TR.photo(u),9000);break}catch(e){console.warn(e)}
  x.save();shadow(x,16,8);x.fillStyle=app.tint(b);x.beginPath();x.roundRect(X,Y,w,h,[4,8,8,4]);x.fill();flatten(x);x.clip();
  if(m){const k=Math.max(w/m.width,h/m.height);x.imageSmoothingQuality='high';x.drawImage(m,X+(w-m.width*k)/2,Y+(h-m.height*k)/2,m.width*k,m.height*k)}
  else{x.fillStyle='#171717';x.textAlign='left';x.textBaseline='alphabetic';x.font='500 34px "EB Garamond"';wrap(x,b.title,w-46,5).forEach((l,i)=>x.fillText(l,X+28,Y+48+i*34));x.font='500 19px Figtree';wrap(x,b.author,w-46,2).forEach((l,i)=>x.fillText(l,X+28,Y+h-42+i*22))}
  const g=x.createLinearGradient(X,0,X+w,0);for(const[p,c]of[[0,'#0005'],[.03,'#fff4'],[.055,'#0004'],[.1,'#0000'],[.45,'#ffffff18'],[1,'#0002']])g.addColorStop(p,c);x.fillStyle=g;x.fillRect(X,Y,w,h);x.restore()};
const spine=async(b,w,h)=>{let c=null;return after(TR.image(b,w,h,U,v=>c=v),9000).catch(()=>null).then(v=>v??c??TR.plain(b,w,h,U))};
const thing=async(x,d,X,base,h)=>{const m=await pic('d-'+d),w=h*DECO[d][1];x.save();shadow(x,9,5,'#0009');x.drawImage(m,X*U,base-h*U,w*U,h*U);x.restore()};
/* rangée du bas : tranches et déco, dans l'ordre des livres */
const lower=(B,s)=>{const D=STYLE[s].deco.filter(d=>d!=='chat').map(d=>({d,w:DECO[d][1]*DECO[d][2],h:DECO[d][2]})),take=[];let left=WIDE-14;const nd=B.length>6?1:2;for(const o of D.slice(0,nd))left-=o.w+7;
  for(const b of B){const z=size({id:b.id,p:'t'},{[b.id]:b});if(z.w+1>left)break;left-=z.w+1;take.push({b,...z})}
  const deco=D.slice(0,nd);for(const o of D.slice(nd))if(o.w+9<left){left-=o.w+9;deco.push(o)}
  const cut=Math.ceil(take.length/Math.max(1,deco.length-1)),G=[];deco.forEach((o,i)=>{G.push([o]);const l=take.slice(i*cut,(i+1)*cut);if(l.length)G.push(l)});
  const wide=G.map(l=>l.reduce((a,i)=>a+i.w,0)+l.length-1),sum=wide.reduce((a,v)=>a+v,0),gap=Math.min(30,(WIDE-sum)/Math.max(1,G.length-1));let X=LEFT+(WIDE-sum-gap*(G.length-1))/2;const out=[];G.forEach((l,i)=>{let at=X;for(const o of l){out.push({...o,X:at});at+=o.w+1}X+=wide[i]+gap});return out};
const paint=async(k,s)=>{const f=facts(k),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),S=STYLE[s],ink=S.clair?'#fff':'#3a2027',soft=S.clair?'#ffffffc9':'#6b4a53';
  await Promise.all(['500 90px "EB Garamond"','500 32px Figtree','600 32px Figtree'].map(t=>document.fonts.load(t,'Aé0'))).catch(()=>{});
  const top=x.createRadialGradient(W/2,420,60,W/2,700,1350);top.addColorStop(0,MUR[s][0]);top.addColorStop(1,MUR[s][1]);x.fillStyle=top;x.fillRect(0,0,W,H);
  x.textAlign='center';x.fillStyle=soft;x.font='600 40px Figtree';const[small,big]=title(k);x.fillText(small,W/2,186);x.fillStyle=ink;let z=f.an?190:128;x.font=`500 ${z}px "EB Garamond"`;while(x.measureText(big).width>W-120)x.font=`500 ${--z}px "EB Garamond"`;x.fillText(big,W/2,f.an?336:314);
  /* quatre chiffres, tous à la même taille */
  const n=f.four.length,cw=(W-96)/Math.max(n,1);z=100;x.font=`500 ${z}px "EB Garamond"`;while(f.four.some(q=>x.measureText(q[0]).width>cw-26))x.font=`500 ${--z}px "EB Garamond"`;const nf=x.font;
  f.four.forEach(([v,t],i)=>{const X=48+cw*(i+.5);x.font=nf;x.fillStyle=ink;x.fillText(v,X,470);x.font='500 31px Figtree';x.fillStyle=soft;const w=t.split(' ');x.fillText(w[0],X,516);x.fillText(w.slice(1).join(' '),X,552);if(i){x.globalAlpha=.28;x.fillStyle=ink;x.fillRect(48+cw*i,408,2,140);x.globalAlpha=1}});
  /* le meuble */
  const haut=await pic(s+'-haut'),hh=W*haut.height/haut.width,free=H-566-hh-2*ROW*U-120,y0=566+Math.max(0,free*.42);x.drawImage(haut,0,y0,W,hh+1);
  for(let r=0;r<2;r++)x.drawImage(await pic(s+'-rang'+(r%(S.rangs??1)+1)),0,y0+hh+r*ROW*U,W,ROW*U+1);
  const base=r=>y0+hh+((r+1)*ROW-FLOOR)*U,three=f.list.slice(0,3),ch=118,cwu=ch*.665,cat=96*DECO.chat[1],tot=three.length*(cwu+8)+cat;let X=LEFT+(WIDE-tot)/2;
  for(const b of three){await face(x,b,X*U,base(0)-ch*U,cwu*U,ch*U);X+=cwu+8}await thing(x,'chat',X,base(0),96);
  for(const o of lower(f.list.slice(3),s)){if(o.d)await thing(x,o.d,o.X,base(1),o.h);else{const m=await spine(o.b,o.w,o.h);x.save();shadow(x,9,3);x.drawImage(m,o.X*U,base(1)-o.h*U,o.w*U,o.h*U);x.restore()}}
  const foot=y0+hh+2*ROW*U,mid=(foot+H)/2;x.textAlign='center';if(f.genre){x.font='500 34px Figtree';x.fillStyle=soft;x.fillText('Genre le plus lu : '+f.genre,W/2,mid-6)}x.font='500 42px "EB Garamond"';x.fillStyle=ink;x.fillText(NOM,W/2,mid+(f.genre?36:12));
  return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('image')),'image/jpeg',.93))};

/* ---------- la fiche ---------- */
let P=null,turn=0;
const open=k=>{const t=app.today();P={an:k.slice(0,4),mois:k.length===7?k:k===t.slice(0,4)?t.slice(0,7):k+'-12',k,s:coin.style};sheet()};
const sheet=async()=>{const me=++turn,f=facts(P.k),any=f.four.length>0;P.blob=null;const y=dlg.open&&dlg.querySelector('.bilan')?dlg.scrollTop:0,sx=dlg.querySelector('.bilan-styles')?.scrollLeft??0;
  show(head('Mon bilan')+`<div class="bilan"><div class="seg">${[[P.an,'Année '+P.an],[P.mois,cap(fmt(P.mois+'-01',{month:'long',year:'numeric'}))]].map(([k,n])=>`<button data-b-k="${k}" aria-pressed="${k===P.k}">${n}</button>`).join('')}</div>
  <div class="bilan-vue">${any?'<p class="soft" role="status">Je prépare ton image…</p>':'<p class="soft">Rien de noté sur cette période pour l’instant.</p>'}</div>
  <div class="chips bilan-styles" role="group" aria-label="Étagère">${Object.entries(STYLE).map(([k,s])=>`<button data-b-s="${k}" aria-pressed="${k===P.s}">${s.n}</button>`).join('')}</div>
  <button class="main" data-b-go disabled>Partager l’image</button>${club?.logged?'<button class="quiet" data-b-story disabled>Mettre dans ma story</button>':''}</div>`);dlg.scrollTop=y;dlg.querySelector('.bilan-styles').scrollLeft=sx;
  if(!any)return;try{const b=await paint(P.k,P.s);if(me!==turn||!dlg.querySelector('.bilan'))return;P.blob=b;if(P.u)URL.revokeObjectURL(P.u);P.u=URL.createObjectURL(b);const i=new Image;i.alt=title(P.k).join(' ')+' : '+f.four.map(q=>q.join(' ')).join(', ');i.src=P.u;await i.decode().catch(()=>{});dlg.querySelector('.bilan-vue').replaceChildren(i);dlg.querySelectorAll('.bilan [disabled]').forEach(e=>e.disabled=false)}
  catch(e){console.error(e);if(me===turn&&dlg.querySelector('.bilan-vue'))dlg.querySelector('.bilan-vue').innerHTML='<p class="soft">L’image n’a pas pu être préparée. Vérifie ta connexion, puis touche une étagère pour réessayer.</p>'}};
const share=async()=>{if(!P.blob)return;const f=new File([P.blob],'mon-bilan-'+P.k+'.jpg',{type:'image/jpeg'});
  if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){if(e.name!=='AbortError')say('Le partage n’a pas abouti. Garde le doigt sur l’image pour l’enregistrer.')}return}
  const a=document.createElement('a');a.href=P.u;a.download=f.name;a.click();say('Image téléchargée')};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.bilan)open(d.bilan);else if(d.bK){P.k=d.bK;sheet()}else if(d.bS){P.s=d.bS;sheet()}else if('bGo'in d)share();else if('bStory'in d&&P.blob){const f=P.blob;dlg.close();club.photo(f)}});
return{open,paint,button:(k,t)=>facts(k).four.length?`<button class="main" data-bilan="${k}" style="width:100%;margin-top:14px">${esc(t)}</button>`:''}};
