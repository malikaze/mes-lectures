/* Bilan du mois ou de l'année : un grimoire qui s'ouvre, dont chaque page est une image 1080 × 1920 à partager, dessinée sur l'appareil. Les images ne sont pas envoyées en ligne et aucun livre n'est modifié. Seule recherche faite : le résumé de chaque livre, par titre et auteur, au catalogue de la BnF. */
globalThis.Bilan=(app,coin,club)=>{
const{$,show,head,dlg,say,num,cap,fmt,esc}=app,{TR}=coin.outils,W=1080,H=1920;
/* fonds en papier froissé et déchiré, aux couleurs de la charte : bilan/fond-….webp */
const FOND={beige:{n:tx('Beige')},rouge:{n:tx('Rouge')},noir:{n:tx('Noir')}},ROUGE='#5e0a12',SERIF='"EB Garamond"';
const after=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(Error('trop long')),ms))]);
const pics=new Map(),pic=n=>{if(!pics.has(n)){const i=new Image;i.src='bilan/'+n+'.webp';pics.set(n,i.decode().then(()=>i,e=>{pics.delete(n);throw e}))}return pics.get(n)};

/* ---------- les chiffres et les livres d'une période : « 2026 » ou « 2026-12 » ---------- */
const facts=k=>{const an=k.length===4,B=app.books(),fin=app.finished(k).sort((a,b)=>b.rating-a.rating||b.end.localeCompare(a.end)),months=an?Array.from({length:12},(_,i)=>k+'-'+String(i+1).padStart(2,'0')):[k];
  let days=0,run=0,best=0,bout='';const lusJ=[];const seen=new Map(),lus=new Map();for(const m of months){for(let d=1;d<=app.daysIn(m);d++){const s=app.sessions(m+'-'+String(d).padStart(2,'0'));if(s.length){const j=m+'-'+String(d).padStart(2,'0');days++;lusJ.push(j);if(++run>best){best=run;bout=j}for(const id of new Set(s.map(x=>x.b)))lus.set(id,(lus.get(id)??0)+1);for(const x of s)seen.set(x.b,(seen.get(x.b)??0)+x.n)}else run=0}for(const x of app.loose(m))seen.set(x.b,(seen.get(x.b)??0)+x.n)}
  const pages=months.reduce((a,m)=>a+app.monthPages(m),0),others=[...seen].sort((a,b)=>b[1]-a[1]).map(([id])=>B[id]).filter(b=>b&&!fin.includes(b)),n={};for(const b of fin){const g=app.genre(b);if(g)n[g]=(n[g]??0)+1}
  /* les pages d'un livre importé ne sont pas dans le suivi : le mot « notées » le dit */
  const part=fin.some(b=>b.when?.imp||b.imp&&!seen.has(b.id)),au=new Set(fin.map(b=>app.plain(b.author)).filter(Boolean)).size;
  const four=[[fin.length,tx('livre fini'),tx('livres finis')],[pages,part?tx('page notée'):tx('page lue'),part?tx('pages notées'):tx('pages lues')],[days,tx('jour de lecture'),tx('jours de lecture')],[best>1?best:0,tx('jour de suite'),tx('jours de suite')],[au,tx('auteur lu'),tx('auteurs lus')],[others.length,tx('livre commencé'),tx('livres commencés')]].filter((x,i)=>x[0]>0||i===0&&pages+days>0).slice(0,4);
  return{an,fin,list:[...fin,...others],suite:[...fin.toSorted((a,b)=>a.end.localeCompare(b.end)),...others].map(b=>({b,jours:lus.get(b.id)??0})),four:four.map(([v,a,b])=>[num(v),tx.un(v)?a:b]),jours:days,jourLus:lusJ,serie:best,bout,parMois:months.map(m=>({m,l:fin.filter(b=>b.end.startsWith(m)),p:app.monthPages(m)})),genres:Object.entries(n).sort((a,b)=>b[1]-a[1]),genre:tx(Object.entries(n).sort((a,b)=>b[1]-a[1])[0]?.[0]??'')}};
const title=k=>k.length===4?[tx('Mon année de lecture'),k]:[tx('Mon mois de lecture'),cap(fmt(k+'-01',{month:'long',year:'numeric'}))];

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
/* places des couvertures : de une à douze, en éventail au-dessus de l'enveloppe */
const places=(n,r)=>{const w=n<2?330:n<3?300:n<4?272:n<6?236:n<9?206:182,rows=n<4?[n]:n<6?[n-2,2]:n<9?[4,n-4]:[4,4,n-8].filter(Boolean),out=[];
  rows.forEach((c,j)=>{const last=j===rows.length-1,Y=rows.length===1?1290:rows.length===2?[1160,1420][j]:[1100,1290,1475][j],span=Math.min(860-w*.55,(c-1)*w*(n<4?1.02:1.06)),mid=540+(j%2?14:-6);for(let i=0;i<c;i++){const q=c>1?i/(c-1)-.5:0;out.push({X:mid+q*span,Y:Y+Math.abs(q)*(last?52:30)+(r()-.5)*26,d:q*(n<4?17:16)+(r()-.5)*(n>1?17:8),w})}});return out};
/* le sceau de cire et ses deux pans de ruban */
const ruban=(x,cire)=>{for(const[d,l]of[[13,190],[-11,168]])at(x,548,1705,d,()=>{shadow(x,8,5,'#1a050859');const g=x.createLinearGradient(-19,0,19,0);for(const[p,c]of[[0,'#4a0710'],[.4,'#7c1420'],[1,'#4f0811']])g.addColorStop(p,c);x.fillStyle=g;x.beginPath();x.moveTo(-19,0);x.lineTo(19,0);x.lineTo(19,l);x.lineTo(0,l-20);x.lineTo(-19,l);x.fill()});
  pose(x,cire,548,1690,196,4,16,9,'#2a060c80')};
const jpeg=l=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');for(const d of l)d?.(x);return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('image')),'image/jpeg',.93))};
/* ---------- le grimoire ----------
   Repère : l'image 1080 × 1920. La page de droite va de x=108 (la reliure) à 972 et de y=214 à 1704.
   Une page = de l'encre imprimée sur le parchemin et des objets posés dessus (o). L'image à partager les dessine tous ; l'animation les pose un par un. */
const PLI=108,PG={X:108,Y:214,w:864,h:1490},GOTH='"Grenze Gotisch","EB Garamond"',NOIR='#1d1512',ENCRE='#5e2a18',CREME='#fff6e6',CUIR={beige:'rouge',rouge:'noir',noir:'rouge'};
const o=(t,k,X,Y,w,h,f)=>({t,k,X:X-w/2,Y:Y-h/2,w,h,f});
const ecrit=(x,t,X,Y,font,c=NOIR,al='center')=>{x.textAlign=al;x.fillStyle=c;x.font=font;x.fillText(t,X,Y)};
const lignes=(x,t,max,n)=>wrap(x,t,max,n).map(q=>court(x,q,max));
/* un titre en lettres gothiques, découpé dans du papier */
const titre=(t0,t,Y,{X=540,z=128,max=770,deg=-3,fond=ROUGE,encre=CREME}={})=>{const m=document.createElement('canvas').getContext('2d');m.font=`700 ${z}px ${GOTH}`;let l=[t];
  if(m.measureText(t).width>max&&/ /.test(t)){const w=t.split(' ');let q=1e9;for(let i=1;i<w.length;i++){const d=[w.slice(0,i).join(' '),w.slice(i).join(' ')],v=Math.max(...d.map(a=>m.measureText(a).width));if(v<q){q=v;l=d}}}
  while(z>50&&l.some(q=>m.measureText(q).width>max))m.font=`700 ${z-=3}px ${GOTH}`;const w=Math.max(...l.map(q=>m.measureText(q).width))+z*1.1,h=z*.88*l.length+z*.9;
  return o(t0,'pose',X,Y,w+90,h+110,x=>at(x,X,Y,deg,()=>{x.textAlign='center';x.font=`700 ${z}px ${GOTH}`;x.lineJoin='round';const y=i=>(i-(l.length-1)/2)*z*.88+z*.3;shadow(x,16,8,'#1a050880');x.strokeStyle=fond;x.lineWidth=z*.5;l.forEach((q,i)=>x.strokeText(q,0,y(i)));flatten(x);l.forEach((q,i)=>x.strokeText(q,0,y(i)));x.fillStyle=encre;l.forEach((q,i)=>x.fillText(q,0,y(i)))}))};
/* une image découpée, posée sur la page */
const decoupe=(t,m,X,Y,w,deg=0)=>{const h=w*m.height/m.width,d=Math.hypot(w,h)+60;return o(t,'pose',X,Y,d,d,x=>pose(x,m,X,Y,w,deg,18,9,'#2a100c80'))};
const lePoser=(t,b,m,X,Y,w,deg=0)=>o(t,'pose',X,Y,w*1.45,w*1.85,x=>livre(x,b,m,X,Y,w,deg));
const etoiles5=(t,X,Y,z,n,pas=z*2.5)=>n>0?Array.from({length:5},(_,i)=>o(t+i*.1,'etoile',X+(i-2)*pas,Y,z*2.8,z*2.8,x=>etoile(x,X+(i-2)*pas,Y,z,n-i>=1?1:n-i>=.5?.5:0))):[];
/* un badge gagné : le sceau et son nom sur une étiquette */
const sceauBadge=(t,b,X,Y,w,deg,I)=>{const h=w+90;return o(t,'pose',X,Y,w+130,h+80,x=>{pose(x,b.im,X,Y,w,deg,20,10,'#1a050880');at(x,X,Y+w*.5,deg*.4,()=>{x.font=`600 30px Figtree`;const l=lignes(x,b.nom,w+30,2),W=Math.max(150,...l.map(q=>x.measureText(q).width))+56,H=l.length*34+30;shadow(x,10,5,'#1a050859');x.drawImage(I.carton,-W/2,-H/2,W,H);flatten(x);l.forEach((q,i)=>ecrit(x,q,0,(i-(l.length-1)/2)*34+10,'600 30px Figtree',ROUGE))})})};
/* un cadre gravé autour d'une couverture */
const cadre=(x,X,Y,w,h)=>{const c=(d,l)=>{x.lineWidth=l;x.strokeRect(X-w/2-d,Y-h/2-d,w+2*d,h+2*d)};x.save();x.strokeStyle=x.fillStyle=ENCRE;c(22,3);c(44,9);c(56,2.5);for(const a of[-1,1])for(const b of[-1,1]){const cx=X+a*(w/2+33),cy=Y+b*(h/2+33);x.fillStyle='#efdfc3';x.beginPath();x.arc(cx,cy,33,0,7);x.fill();x.fillStyle=ENCRE;x.lineWidth=5;x.beginPath();x.arc(cx,cy,30,0,7);x.stroke();astre(x,cx,cy,24)}
  for(let i=1;i<14;i++){for(const b of[-1,1])if(i<9){x.beginPath();x.arc(X-w/2+w*i/9,Y+b*(h/2+33),4.5,0,7);x.fill()}for(const a of[-1,1]){x.beginPath();x.arc(X+a*(w/2+33),Y-h/2+h*i/14,4.5,0,7);x.fill()}}x.restore()};
const astre=(x,X,Y,r,n=4,q=.3)=>{x.beginPath();for(let i=0;i<n*2;i++){const a=-Math.PI/2+i*Math.PI/n,v=i%2?r*q:r;x.lineTo(X+v*Math.cos(a),Y+v*Math.sin(a))}x.closePath();x.fill()};
/* lettres d'or frappées dans le cuir */
const dore=(x,t,X,Y,z,max)=>{x.textAlign='center';fit(x,t,max,z,z=>`700 ${z}px ${GOTH}`);x.fillStyle='#0009';x.fillText(t,X-2,Y-3);x.fillStyle='#ffe9b440';x.fillText(t,X+2,Y+2);const g=x.createLinearGradient(X-max/2,Y-z,X+max/2,Y);for(const[p,c]of[[0,'#a87a34'],[.3,'#ecca82'],[.5,'#c4943f'],[.72,'#f0d594'],[1,'#a5752e']])g.addColorStop(p,c);x.fillStyle=g;x.fillText(t,X,Y)};
/* encre de tampon : le texte est un peu mangé, comme le dessin */
const tamponne=(x,I,t,X,Y,z,max)=>{const c=document.createElement('canvas');c.width=max+40;c.height=z*1.6;const g=c.getContext('2d');g.textAlign='center';g.fillStyle=ROUGE;fit(g,t,max,z,z=>`700 ${z}px ${GOTH}`);g.fillText(t,c.width/2,z*1.1);g.globalCompositeOperation='destination-out';g.drawImage(I['grim-usure'],0,0,900,420);x.drawImage(c,X-c.width/2,Y-z*1.1)};
const POTION=['#7a1220','#c9983f','#2f6b57','#d98a9b','#2c3f63','#8a5a2b'];
const plein=d=>/^\d{4}-\d\d-\d\d$/.test(d??''),jm=d=>fmt(d,{day:'numeric',month:'short'}),duAu=(a,b)=>a.slice(0,7)===b.slice(0,7)?tx`du ${+a.slice(8)===1?tx('1er'):+a.slice(8)} au ${jm(b)}`:tx`${jm(a)} au ${jm(b)}`;
const duree=b=>b.status==='done'&&plein(b.start)&&plein(b.end)&&b.start<=b.end&&!b.before&&!b.when?.imp?Math.round((Date.parse(b.end)-Date.parse(b.start))/864e5)+1:0;
const nLivres=(n,fini)=>num(n)+' '+(fini?tx.un(n)?tx('livre fini'):tx('livres finis'):tx.un(n)?tx('livre'):tx('livres'));
const IMAGES=['grim-page','grim-envers','grim-garde','grim-cadre','grim-exlibris','grim-usure','grim-sablier','grim-bougies','grim-cristal','grim-couronne','grim-dragon','carte','carton','enveloppe-fond','enveloppe-poche','cire'];
const scene=async(k,s)=>{const f=facts(k),r=hasard(k),fin=f.fin,B=app.books(),[small,big]=title(k),nom=(app.prenom()??'').trim().slice(0,30),mois=f.an?'':fmt(k+'-01',{month:'long'}),fond='fond-'+s,cuir=CUIR[s];
  /* les livres dont on parle */
  const rapide=fin.filter(duree).sort((a,b)=>duree(a)-duree(b)||b.pages-a.pages)[0],pages=b=>b.guess?0:b.pages,autre=(l,b)=>b&&(fin.length<3?!l.includes(b):true)?b:null;
  const coeur=autre([rapide],fin.find(b=>b.rating>=4)),gros=fin.filter(pages).length>2?[...fin].sort((a,b)=>pages(b)-pages(a))[0]:null;
  const ici=app.today(),avenir=ici.startsWith(k)?app.todo().sort((a,b)=>b.at-a.at):[],gagnes=app.badges(k),douze=f.list.slice(0,12),top=f.parMois.toSorted((a,b)=>b.l.length-a.l.length||b.p-a.p)[0];
  const besoin=[...new Set([...douze,...fin.slice(0,12),rapide,coeur,gros,...avenir.slice(0,3),...(f.an?top.l.slice(0,5):[])].filter(Boolean))],textes='Aé0’!«»'+besoin.map(b=>b.title+b.author).join('')+nom+f.genres.map(g=>tx(g[0])).join('');
  const[I,photos]=await Promise.all([Promise.all([fond,'grim-livre-'+cuir,'grim-couv-'+cuir,...IMAGES].map(n=>pic(n).then(m=>[n,m]))).then(Object.fromEntries),Promise.all(besoin.map(b=>cover(b).then(m=>[b,m]))).then(l=>new Map(l)),
    Promise.all(gagnes.slice(0,12).map(async b=>{const i=new Image;i.src=`badges/${b.id}.webp`;try{await i.decode();b.im=i}catch(e){console.warn(e)}})),
    ...[`700 90px "Grenze Gotisch"`,`500 90px ${SERIF}`,`600 40px ${SERIF}`,'500 32px Figtree','600 32px Figtree'].map(t=>document.fonts.load(t,textes).catch(()=>{}))]);
  I.fond=I[fond];I.livre=I['grim-livre-'+cuir];I.couv=I['grim-couv-'+cuir];const badge=(...l)=>gagnes.find(b=>b.im&&l.includes(b.id)),ph=b=>photos.get(b),L=[];
  const ajoute=(id,duree,dit,encre,objets)=>L.push({id,duree,dit,encre,objets:objets.flat().filter(Boolean)});
  /* 1. l'ex-libris */
  {const m=I['grim-exlibris'],w=nom?610:680,h=w*m.height/m.width,Y=nom?276:290;ajoute('exlibris',4.4,[nom?tx`Ce grimoire appartient à ${nom}`:'',small,big].filter(Boolean).join('. '),()=>{},[
    o(.15,'tampon',540,Y+h/2,w,h,x=>x.drawImage(m,540-w/2,Y,w,h)),
    nom?o(.55,'apparait',540,1370,760,300,x=>{ecrit(x,tx('Ce grimoire appartient à'),540,1308,`500 42px ${SERIF}`);tamponne(x,I,nom,540,1440,140,700)}):null,
    o(nom?.8:.55,'apparait',540,1550,760,180,x=>{ecrit(x,small,540,nom?1530:1450,`500 40px ${SERIF}`,ENCRE);tamponne(x,I,big,540,nom?1610:1580,nom?84:130,660)})])}
  /* 2. mes lectures : les chiffres, puis les livres qui sortent de l'enveloppe */
  {const Z=.84,bas=1640,gx=X=>540+(X-540)*Z,gy=Y=>bas+(Y-1874)*Z,P=places(douze.length,r),env=(n,ty,c)=>o(ty,'monte',540,gy(1390),930*Z+90,969*Z+90,x=>pose(x,I[n],540,gy(1390),930*Z,-1.5,n==='enveloppe-fond'?34:20,n==='enveloppe-fond'?14:-4,c)),q=f.four;
    ajoute('lectures',5.4+douze.length*.1,q.map(a=>a.join(' ')).join(', ')+'. '+f.list.map(b=>b.title).join(', '),x=>q.forEach(([v,t],i)=>{const X=q.length<2||q.length===3&&i===2?540:i%2?722:358,Y=q.length<3?660:i<2?560:740;x.fillStyle=ROUGE;x.textAlign='center';fit(x,v,320,136,z=>`700 ${z}px ${GOTH}`);x.fillText(v,X,Y);x.font=`500 40px ${SERIF}`;ecrit(x,court(x,t,340),X,Y+46,`500 40px ${SERIF}`)}),
    [titre(.15,tx(f.list.length>1?'Mes lectures':'Ma lecture'),366),env('enveloppe-fond',.5,'#1a050866'),P.map((q,i)=>{const X=gx(q.X),Y=gy(q.Y),w=q.w*Z;return{...lePoser(.95+i*Math.min(.13,1/P.length),douze[i],ph(douze[i]),X,Y,w,q.d),k:'monte'}}),{...env('enveloppe-poche',.5,'#3a0a1240'),avec:.5},o(1.5+Math.min(1,P.length*.13),'pose',548,gy(1690),240,240,x=>pose(x,I.cire,548,gy(1690),178,4,16,9,'#2a060c80'))])}
  /* 3. le livre lu le plus vite */
  if(rapide){const n=duree(rapide),b=badge('traite','pages100'),d=tx(n>1?'jours':'jour');ajoute('rapide',4.8,tx`Mon livre lu le plus vite : ${rapide.title}, en ${num(n)+' '+d}`,x=>{cadre(x,540,850,400,600);x.font=`600 56px ${SERIF}`;const l=lignes(x,rapide.title,740,1);ecrit(x,l[0],540,1320,`600 56px ${SERIF}`);ecrit(x,court(x,rapide.author,900),540,1370,`500 38px ${SERIF}`,ENCRE);x.fillStyle=ROUGE;x.font=`700 150px ${GOTH}`;x.fillText(tx`en ${num(n)+' '+d}`,540,1520);ecrit(x,n>1?duAu(rapide.start,rapide.end):tx`le ${jm(rapide.end)}`,540,1588,`500 40px ${SERIF}`)},
    [lePoser(.35,rapide,ph(rapide),540,850,400,0),titre(.75,tx('Dévoré !'),404,{z:170,deg:-5,fond:'#c9983f',encre:NOIR}),decoupe(1.15,I['grim-sablier'],852,1085,190,9),b&&sceauBadge(1.5,b,262,1100,230,-7,I)])}
  /* 4. la potion des genres : chaque liquide prend sa part du flacon */
  if(f.genres.length){const g=f.genres.slice(0,5),reste=f.genres.slice(5).reduce((a,q)=>a+q[1],0);if(reste)g.push(['Autres',reste]);const tot=g.reduce((a,q)=>a+q[1],0),cx=372,cy=1050,R=222,haut=cy-150,bas=cy+R,larg=y=>Math.sqrt(Math.max(0,R*R-(y-cy)**2));let aire=0;for(let y=haut;y<bas;y++)aire+=larg(y);
    const ventre=x=>{x.beginPath();x.moveTo(cx-52,600);x.lineTo(cx-52,cy-R*.96);x.arc(cx,cy,R,Math.PI*1.5-.236,Math.PI*1.5+.236,true);x.lineTo(cx+52,600);x.closePath()};
    let y=bas,somme=0,cible=0;const couches=g.map(([n,c],i)=>{const y1=y;cible+=aire*c/tot;while(somme<cible&&y>haut)somme+=larg(--y);return{n,c,y0:i===g.length-1?haut:y,y1,col:POTION[i]}});
    const Ys=couches.map(c=>(c.y0+c.y1)/2);for(let i=1;i<Ys.length;i++)Ys[i]=Math.min(Ys[i],Ys[i-1]-(couches.length>4?104:118));const sous=Ys.at(-1)<640?640-Ys.at(-1):0;Ys.forEach((_,i)=>Ys[i]+=sous*(i/(Ys.length-1||1)));
    ajoute('potion',4.8,tx`Mes genres : ${g.map(([n,c])=>tx(n)+', '+nLivres(c)).join('. ')}`,x=>{const egal=f.genres[1]?.[1]===f.genres[0][1],mot=egal?tx`${f.genres.length} genres`:f.genre;ecrit(x,egal?tx('Dans mon flacon'):tx('Genre le plus lu'),540,1420,`500 42px ${SERIF}`);x.fillStyle=ROUGE;fit(x,mot,740,150,z=>`700 ${z}px ${GOTH}`);x.fillText(mot,540,1550);x.save();x.strokeStyle=ENCRE;x.lineWidth=7;x.lineJoin='round';ventre(x);x.fillStyle='#fff6';x.fill();x.stroke();x.fillStyle=ENCRE;for(const[X,Y,q]of[[cx-120,560,16],[cx+110,520,20],[cx-40,500,11],[cx+150,640,10],[cx-160,690,11]])astre(x,X,Y,q);x.restore()},
    [titre(.15,tx('Ma potion de lecture'),370),couches.map((c,i)=>o(.5+i*.28,'apparait',cx,(c.y0+c.y1)/2,2*R+20,c.y1-c.y0+30,x=>{x.save();ventre(x);x.clip();x.fillStyle=c.col;x.beginPath();const on=i===couches.length-1?0:9;x.moveTo(cx-R,c.y1+12);x.lineTo(cx-R,c.y0);for(let q=0;q<=40;q++)x.lineTo(cx-R+q*R/20,c.y0+Math.sin(q*.55+i)*on*.6);x.lineTo(cx+R,c.y1+12);x.fill();x.fillStyle='#fff5';for(let q=0;q<5;q++){const X=cx+(r()-.5)*260,Y=c.y0+(c.y1-c.y0)*(.2+r()*.7);x.beginPath();x.arc(X,Y,3+r()*7,0,7);x.fill()}x.restore()})),
     o(.5+g.length*.28,'apparait',cx,860,2*R+80,900,x=>{x.save();ventre(x);x.strokeStyle=ENCRE;x.lineWidth=7;x.lineJoin='round';x.stroke();x.clip();const h=x.createRadialGradient(cx-70,cy-70,30,cx,cy,R*1.05);h.addColorStop(0,'#ffffff30');h.addColorStop(.6,'#fff0');h.addColorStop(1,'#1a050855');x.fillStyle=h;x.fillRect(cx-R,500,2*R,900);x.strokeStyle='#ffffffb0';x.lineWidth=13;x.lineCap='round';x.beginPath();x.arc(cx,cy,R-34,Math.PI*1.02,Math.PI*1.3);x.stroke();x.beginPath();x.arc(cx,cy,R-34,Math.PI*1.36,Math.PI*1.38);x.stroke();x.restore();
       x.fillStyle='#efdfc3';x.strokeStyle=ENCRE;x.lineWidth=7;x.beginPath();x.roundRect(cx-70,590,140,30,12);x.fill();x.stroke();x.fillStyle='#a8743c';x.beginPath();x.roundRect(cx-46,520,92,70,10);x.fill();x.stroke()}),
     couches.map((c,i)=>{const Y=Ys[i],m=(c.y0+c.y1)/2,X0=cx+larg(m)+4;return o(.7+i*.28,'apparait',770,(Y+m)/2,460,Math.abs(Y-m)+150,x=>{x.strokeStyle=c.col;x.lineWidth=4;x.beginPath();x.moveTo(X0,m);x.lineTo(628,Y);x.lineTo(646,Y);x.stroke();x.fillStyle=c.col;x.beginPath();x.arc(X0,m,8,0,7);x.fill();const t=tx(c.n);x.textAlign='left';fit(x,t,262,56,z=>`700 ${z}px ${GOTH}`);x.fillStyle=NOIR;x.fillText(t,660,Y+4);ecrit(x,nLivres(c.c),660,Y+44,`500 36px ${SERIF}`,ENCRE,'left')})})])}
  /* 5. l'année : la rosace des douze mois. Le mois : les jours lus, en lunes */
  if(f.an&&f.parMois.filter(m=>m.l.length||m.p).length>1){const v=top.l.length?m=>m.l.length:m=>m.p,max=v(top),cy=884,nomM=cap(fmt(top.m+'-01',{month:'long'})),sous=[top.l.length?nLivres(top.l.length,true):'',top.p?num(top.p)+' '+(tx.un(top.p)?tx('page'):tx('pages')):''].filter(Boolean).join(' · '),cv=top.l.slice(0,5);
    const petale=(x,i,q,c)=>{const a=-Math.PI/2+i*Math.PI/6,d=Math.PI/12-.035,r1=96+q*196;x.fillStyle=c;x.beginPath();x.arc(540,cy,96,a-d,a+d);x.lineTo(540+(r1-20)*Math.cos(a+d),cy+(r1-20)*Math.sin(a+d));x.quadraticCurveTo(540+(r1+26)*Math.cos(a),cy+(r1+26)*Math.sin(a),540+(r1-20)*Math.cos(a-d),cy+(r1-20)*Math.sin(a-d));x.closePath();x.fill()};
    ajoute('mois',4.8,tx`Mon meilleur mois : ${nomM}, ${sous}`,x=>{x.strokeStyle=ENCRE;x.lineWidth=3;for(const q of[312,376]){x.beginPath();x.arc(540,cy,q,0,7);x.stroke()}x.lineWidth=1.5;x.beginPath();x.arc(540,cy,384,0,7);x.stroke();f.parMois.forEach((m,i)=>{const a=-Math.PI/2+i*Math.PI/6;at(x,540+344*Math.cos(a),cy+344*Math.sin(a),0,()=>{const t=fmt(m.m+'-01',{month:'short'}).replace('.','');x.fillStyle=m===top?ROUGE:ENCRE;x.textAlign='center';fit(x,t,78,34,z=>`600 ${z}px ${SERIF}`);x.fillText(t,0,11)});x.fillStyle=ENCRE;const b=a+Math.PI/12;astre(x,540+344*Math.cos(b),cy+344*Math.sin(b),9);x.globalAlpha=.16;petale(x,i,1,ENCRE);x.globalAlpha=1});
      x.fillStyle=ROUGE;x.textAlign='center';x.font=`700 ${cv.length?130:170}px ${GOTH}`;x.fillText(nomM,540,cv.length?1376:1420);ecrit(x,sous,540,cv.length?1426:1486,`500 42px ${SERIF}`)},
    [titre(.15,tx('Mon meilleur mois'),366,{deg:-2}),f.parMois.map((m,i)=>v(m)?o(.45+i*.07,'pose',540,cy,640,640,x=>petale(x,i,.12+.88*v(m)/max,m===top?ROUGE:'#b98a4a')):null),o(.4,'pose',540,cy,220,220,x=>{const g=x.createRadialGradient(515,cy-28,8,540,cy,86);g.addColorStop(0,'#f6dc95');g.addColorStop(1,'#b5812a');shadow(x,10,4,'#1a050866');x.fillStyle=g;x.beginPath();x.arc(540,cy,82,0,7);x.fill();flatten(x);x.fillStyle=NOIR;x.textAlign='center';x.font=`700 74px ${GOTH}`;x.fillText(k,540,cy+22,140)}),cv.map((b,i)=>lePoser(1.5+i*.12,b,ph(b),540+(i-(cv.length-1)/2)*134,1542,108,(i%2?3:-3)))])}
  if(!f.an&&f.jours){const n=app.daysIn(k),d0=(new Date(k+'-01T12:00').getDay()+6)%7,rg=Math.ceil((n+d0)/7),pas=rg>5?112:124,lus=new Set(f.jourLus),pos=d=>[540+((d-1+d0)%7-3)*106,620+Math.floor((d-1+d0)/7)*pas],b=badge('jours30','jours7','nuit'),y=1410,dt=f.jours>1?tx('jours de lecture'):tx('jour de lecture');
    ajoute('jours',5,num(f.jours)+' '+dt+(f.serie>1?', '+tx`dont ${num(f.serie)} jours de suite`:''),x=>{for(let i=0;i<7;i++)ecrit(x,fmt(`2024-01-0${i+1}`,{weekday:'narrow'}),540+(i-3)*106,540,`600 38px ${SERIF}`,ENCRE);x.strokeStyle='#5e2a1866';x.lineWidth=2.5;for(let d=1;d<=n;d++)if(!lus.has(k+'-'+String(d).padStart(2,'0'))){const[X,Y]=pos(d);x.beginPath();x.arc(X,Y,42,0,7);x.stroke();ecrit(x,d,X,Y+12,`500 34px ${SERIF}`,'#5e2a18b0')}
      const X=b?450:540;x.fillStyle=ROUGE;x.textAlign='center';x.font=`700 150px ${GOTH}`;x.fillText(num(f.jours),X,y);ecrit(x,dt,X,y+54,`500 46px ${SERIF}`);if(f.serie>1)ecrit(x,tx`dont ${num(f.serie)} jours de suite`,X,y+108,`500 40px ${SERIF}`,ENCRE)},
    [titre(.15,tx('Mes jours de lecture'),382,{z:116}),[...lus].map((q,i)=>{const d=+q.slice(8),[X,Y]=pos(d);return o(.5+i*Math.min(.09,1.4/lus.size),'pose',X,Y,130,130,x=>{const g=x.createRadialGradient(X-14,Y-14,4,X,Y,46);g.addColorStop(0,'#f8e3a6');g.addColorStop(1,'#c4943f');shadow(x,8,3,'#1a050859');x.fillStyle=g;x.beginPath();x.arc(X,Y,44,0,7);x.fill();flatten(x);x.fillStyle='#a5752e40';for(const[a,c,e]of[[14,-12,9],[-16,10,7],[8,20,5]]){x.beginPath();x.arc(X+a,Y+c,e,0,7);x.fill()}ecrit(x,d,X,Y+13,`600 38px ${SERIF}`)})}),b&&sceauBadge(2,b,790,1440,220,6,I)])}
  /* 6. la plus longue série de l'année */
  if(f.an&&f.serie>2){const n=f.serie,a=new Date(f.bout+'T12:00');a.setDate(a.getDate()-n+1);const debut=[a.getFullYear(),a.getMonth()+1,a.getDate()].map(q=>String(q).padStart(2,'0')).join('-'),b=badge('jours30','jours7','nuit');ajoute('serie',4.4,tx`Ma plus longue série : ${num(n)} jours de suite`,x=>{x.fillStyle=ROUGE;x.textAlign='center';fit(x,num(n),640,460,z=>`700 ${z}px ${GOTH}`);x.fillText(num(n),540,870);x.fillStyle=NOIR;x.font=`700 110px ${GOTH}`;x.fillText(tx('jours de suite'),540,1010,760);ecrit(x,duAu(debut,f.bout),540,1078,`500 44px ${SERIF}`,ENCRE);x.fillStyle=ENCRE;for(const[X,Y,q]of[[232,640,22],[850,620,26],[270,800,12],[822,800,14],[200,740,10],[884,730,11]])astre(x,X,Y,q)},
    [titre(.15,tx('Ma plus longue série'),382,{fond:NOIR,deg:-2}),decoupe(.7,I['grim-bougies'],b?380:540,1360,b?420:500,-2),b&&sceauBadge(1.1,b,762,1340,270,6,I)])}
  /* 7. le coup de cœur */
  if(coeur){const b=badge('coeur','romance','fantasy','thriller'),mot=(coeur.notes??'').replace(/\s+/g,' ').trim();ajoute('coeur',5,tx`Mon coup de cœur : ${coeur.title}, ${coeur.author}`,x=>{x.font=`600 60px ${SERIF}`;const cz=fit(x,coeur.title,740,60,z=>`600 ${Math.max(44,z)}px ${SERIF}`),cf=`600 ${Math.max(44,cz)}px ${SERIF}`,l=lignes(x,coeur.title,740,mot?1:2);l.forEach((q,i)=>ecrit(x,q,540,1410+i*62,cf,ROUGE));const y=1410+(l.length-1)*62+54;x.font=`500 40px ${SERIF}`;ecrit(x,court(x,coeur.author,740),540,y,`500 40px ${SERIF}`,ENCRE);if(mot){x.font=`500 38px ${SERIF}`;const t=wrap(x,tx`« ${mot} »`,700,2);if(t.at(-1).endsWith('…'))t[t.length-1]=court(x,t.at(-1),660)+tx(' »');t.forEach((q,i)=>ecrit(x,q,540,y+66+i*46,`500 38px ${SERIF}`))}},
    [lePoser(.35,coeur,ph(coeur),540,930,410,-2),decoupe(.8,I['grim-couronne'],520,606,300,-6),titre(1.05,tx('Mon coup de cœur'),366,{deg:-2}),etoiles5(1.3,540,1302,34,coeur.rating),b&&sceauBadge(1.8,b,842,1080,200,8,I)])}
  /* 8. le plus gros pavé, gardé par son dragon */
  if(gros){const b=badge('pave');ajoute('pave',4.6,tx`Mon plus gros pavé : ${gros.title}, ${num(gros.pages)} pages`,x=>{x.fillStyle=ROUGE;x.textAlign='center';x.font=`700 230px ${GOTH}`;x.fillText(num(gros.pages),540,1380,560);ecrit(x,tx('pages'),540,1438,`500 50px ${SERIF}`);x.font=`600 54px ${SERIF}`;ecrit(x,court(x,gros.title,740),540,1520,`600 54px ${SERIF}`);x.font=`500 38px ${SERIF}`;ecrit(x,court(x,gros.author,560),540,1572,`500 38px ${SERIF}`,ENCRE)},
    [o(.35,'pose',370,840,620,800,x=>at(x,370,840,-5,()=>{for(let i=9;i>0;i--){x.fillStyle=i%2?'#e9dcc3':'#cbb694';x.fillRect(-190+i*3.2,-290+i*2.4,390,580)}at(x,0,0,0,()=>livre(x,gros,ph(gros),0,0,392,0))})),decoupe(.8,I['grim-dragon'],756,940,400,3),titre(1.1,tx('Mon plus gros pavé'),376,{deg:-3}),b&&sceauBadge(1.5,b,236,1180,190,-8,I)])}
  /* 9. les badges gagnés pendant la période */
  const G=gagnes.filter(b=>b.im).slice(0,9);if(G.length){const c=G.length<2?1:G.length<5?2:3,rg=Math.ceil(G.length/c),w=c===1?460:c===2?290:218,px=c===2?370:262,py=c===1?0:Math.min(c===2?450:372,1060/rg),y0=960-(rg-1)*py/2-(c===1?0:24);ajoute('badges',4+G.length*.2,tx`Mes badges : ${G.map(b=>b.nom).join(', ')}`,x=>{if(gagnes.length>G.length)ecrit(x,tx`et ${num(gagnes.length-G.length)} de plus`,540,1596,`600 42px ${SERIF}`,ROUGE)},
    [titre(.15,tx(gagnes.length>1?'Mes badges':'Mon badge'),372,{fond:'#c9983f',encre:NOIR}),G.map((b,i)=>{const j=Math.floor(i/c),n=Math.min(c,G.length-j*c);return sceauBadge(.5+i*.16,b,540+(i%c-(n-1)/2)*px,y0+j*py,w,(i*37%9)-4,I)})])}
  /* 10. les prochaines lectures, dans la boule de cristal */
  if(avenir.length){const l=avenir.slice(0,3),n=avenir.length;ajoute('avenir',4.6,tx`Mes prochaines lectures : ${l.map(b=>b.title).join(', ')}`,x=>{x.fillStyle=ROUGE;x.textAlign='center';x.font=`700 170px ${GOTH}`;x.fillText(num(n),540,1500);ecrit(x,n>1?tx('livres m’attendent encore'):tx('livre m’attend encore'),540,1566,`500 48px ${SERIF}`);x.fillStyle=ENCRE;for(const[X,Y,q]of[[236,1420,16],[846,1440,20],[290,1520,10],[800,1540,10]])astre(x,X,Y,q)},
    [titre(.15,tx('Dans ma boule de cristal'),384,{fond:'#2c3f63'}),l.map((b,i)=>{const q=i-(l.length-1)/2;return lePoser(.55+i*.18,b,ph(b),540+q*252,760+Math.abs(q)*38,232,q*11)}),decoupe(1.2,I['grim-cristal'],540,1110,330,0)])}
  /* 11. toutes les couvertures et leurs étoiles */
  const N=Math.min(12,fin.length);if(N){const rangs=[[1],[2],[3],[2,2],[3,2],[3,3],[4,3],[4,4],[3,3,3],[4,3,3],[4,4,3],[4,4,4]][N-1],c=rangs[0],e=26,w=Math.min(N<2?420:N<3?330:300,(748-e*(c-1))/c,(1005/rangs.length-34)/1.76),pas=w*1.76+34,G=pas*rangs.length,T=Math.max(474,983-G/2),grand=fin.length>12?tx('Mes 12 livres les mieux notés'):f.an?N>1?tx`Mes livres de ${k}`:tx`Mon livre de ${k}`:N>1?tx`Mes livres ${tx.de(mois)}`:tx`Mon livre ${tx.de(mois)}`,l=[];let i=0;
    rangs.forEach((n,j)=>{for(let q=0;q<n;q++,i++){const b=fin[i],X=540+(q-(n-1)/2)*(w+e),Y=T+pas*j+w*.75,d=(r()-.5)*3,z=w*.083,u=.4+i*Math.min(.16,1.3/N);l.push(lePoser(u,b,ph(b),X,Y,w,d));if(b.rating>0)l.push(o(u+.35,'etoile',X,Y+w*.75+z+22,w*1.1,z*3,x=>{for(let a=0;a<5;a++)etoile(x,X+(a-2)*z*2.25,Y+w*.75+z+22,z,b.rating-a>=1?1:b.rating-a>=.5?.5:0)}))}});
    ajoute('etoiles',4,grand+(tx.code==='fr'?' : ':': ')+fin.slice(0,N).map(b=>b.title+(b.rating>0?', '+(tx.un(b.rating)?tx`${num(b.rating)} étoile`:tx`${num(b.rating)} étoiles`):'')).join('. '),()=>{},[titre(.15,grand,360,{z:104,max:800,deg:-2}),l,o(1.6,'tampon',540,1600,360,110,x=>{x.drawImage(I['grim-exlibris'],180,0,400,211,452,1512,176,93)})])}
  const D={I,s,pages:L,suite:f.suite,titre:big,couv:x=>{x.drawImage(I.couv,34,186,972,1540);dore(x,big,547,606,f.an?130:100,600);if(nom)dore(x,nom,547,1408,94,480)},dit:title(k).join(' ')};
  D.cire=x=>pose(x,I.cire,547,996,396,-4,30,16,'#0a0203a6');
  /* les images à partager : la couverture, puis chaque page */
  D.images=[()=>jpeg([x=>table(x,D,true),D.couv,D.cire]),...L.map(p=>()=>jpeg([x=>table(x,D),x=>gauche(x,I,'grim-envers'),x=>parchemin(x,I),p.encre,...p.objets.map(q=>x=>{x.save();if(q.k==='tampon')x.globalCompositeOperation='multiply';q.f(x);x.restore()})]))];D.dits=[D.dit,...L.map(p=>p.dit)];
  return D};
/* le fond, l'ombre et le livre : fermé, on ne voit rien à gauche de la reliure */
const table=(x,{I,s},ferme)=>{x.drawImage(I.fond,0,0,W,H);x.save();shadow(x,60,26,'#1a0508a6');x.fillStyle=CUIR[s]==='noir'?'#171517':'#3a060d';x.fillRect(ferme?52:-80,204,ferme?940:1080,1518);flatten(x);if(ferme){x.beginPath();x.rect(100,0,W,H);x.clip()}x.drawImage(I.livre,0,0,W,H);x.restore()};
const ombrePli=(x,a,b,Y,h,f=.5)=>{const g=x.createLinearGradient(a,0,b,0);g.addColorStop(0,`rgba(40,14,8,${f})`);g.addColorStop(.35,`rgba(40,14,8,${f*.36})`);g.addColorStop(1,'rgba(40,14,8,0)');x.fillStyle=g;x.fillRect(Math.min(a,b),Y,Math.abs(b-a),h)};
/* côté gauche : le plat et ses feuilles en miroir, puis la garde marbrée ou l'envers d'une page */
const gauche=(x,I,n)=>{x.save();x.beginPath();x.rect(-800,0,800+PLI,H);x.clip();x.save();x.translate(2*PLI,0);x.scale(-1,1);x.drawImage(I.livre,0,0,W,H);x.restore();const g=n==='grim-garde';x.drawImage(I[n],PLI-PG.w,PG.Y-(g?8:0),PG.w,PG.h+(g?16:0));ombrePli(x,PLI,PLI-90,PG.Y-6,PG.h+12,.62);x.restore()};
const parchemin=(x,I)=>{x.drawImage(I['grim-page'],PG.X,PG.Y,PG.w,PG.h);x.save();x.globalCompositeOperation='multiply';x.globalAlpha=.85;x.drawImage(I['grim-cadre'],PG.X,PG.Y,PG.w,PG.h);x.restore();ombrePli(x,PLI,PLI+110,PG.Y+4,PG.h-8)};

/* ---------- le résumé d'un livre : catalogue de la BnF en français, Open Library en anglais, gardé ensuite sur l'appareil ---------- */
const RESUMES='mes-lectures-resumes'+(tx.code==='fr'?'':'-'+tx.code),TOMES='i ii iii iv v vi vii viii ix x xi xii'.split(' '),resumes=(()=>{try{return JSON.parse(localStorage.getItem(RESUMES))??{}}catch{return{}}})();
const simple=t=>app.plain(t??'').replace(/[^a-z0-9]+/g,' ').trim(),chiffre=v=>TOMES.indexOf(v)+1||+v||0;
const tome=t=>{const m=simple(t).match(/\b(?:tome|t|vol|volume|livre|partie|book) ?(\d+|[ivx]+)\b/)??simple(t).match(/\D (\d{1,2})$/)??simple(t).match(/^(\d{1,2})$/);return m?chiffre(m[1]):0};
const racine=t=>simple(t).replace(/ (?:tome|t|vol|volume|livre|partie|book) ?(?:\d+|[ivx]+)$/,'').replace(/ \d{1,2}$/,'');
const clair=t=>t.replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(n)).replace(/&quot;/g,'"').replace(/&apos;/g,'’').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/<[^>]*>/g,' ');
/* phrases de publicité ou d'éditeur : elles ne racontent pas le livre */
const PUB=/traduction|traduit|édition|collection|phénomène|best-?sell|exemplaires|\bprix\b|adapt|netflix|film|auteur|autrice|roman culte|chef-d.œuvre|lecteurs|lectrices|volet|trilogie|source|electre|extraits|découvrez|préface|dossier|coffret|inédit|\btome \d/i;
const HORS=/activités|agenda|coloriage|cahier|carnet|manga|bande dessinée|roman graphique|album du film/i;
const elide=t=>tx.code==='fr'?t.replace(/(?<!\p{L})(qu|jusqu|lorsqu|puisqu|[ldnscjm]) (?=[aeiouyhàâéèêîô])/giu,'$1’'):t;
const phrases=t=>elide(t.replace(/\s+/g,' ')).replace(/(\p{L})'(?=\p{L})/gu,'$1’').replace(/([.!?…»])(?=[A-ZÀÉÈÊÎÔ«])/g,'$1 ').trim().split(/(?<=[.!?…]["»]?)\s+(?=[A-ZÀÉÈÊÎÔÇ«"—-])/);
const lisible=t=>{const l=phrases(t);while(l.length>1&&(PUB.test(l[0])||l[0].length<18))l.shift();return l.filter(q=>!PUB.test(q)).join(' ')};
/* seules les notices du même titre et du même tome comptent : jamais le résumé d'une autre histoire */
const choisir=(xml,titre,n,sous)=>{const bons=[];for(const e of new DOMParser().parseFromString(xml,'text/xml').getElementsByTagNameNS('*','record')){const z=[...e.getElementsByTagNameNS('*','datafield')],v=(tag,c)=>z.filter(f=>f.getAttribute('tag')===tag).flatMap(f=>[...f.children].filter(q=>c.includes(q.getAttribute('code'))).map(q=>clair(q.textContent)));if(!v('330','a').length)continue;
    const a=v('200','a')[0]??'',h=v('200','h'),t=h.length>1?-1:h.length?tome(h[0]):tome(a),reste=simple(v('200','aei').join(' '));
    if(racine(a.split(/ ?[:(\[]/)[0])!==titre&&simple(a)!==titre)continue;if(n?t!==n&&!(n===1&&!t):t&&t!==1)continue;if(sous&&!reste.includes(sous))continue;
    for(const q of v('330','a')){if(HORS.test(q))continue;const l=lisible(q);if(l.length>70)bons.push(l)}}
  return bons.sort((a,b)=>Math.abs(a.length-600)-Math.abs(b.length-600))[0]??''};
/* resumes.json (et langues/resumes-xx.json) : nos propres résumés des livres les plus lus, « titre|nom de l'auteur ». Ils passent avant la BnF */
let maison=null;const nosResumes=()=>maison??=fetch(tx.code==='fr'?'resumes.json':`langues/resumes-${tx.code}.json`).then(q=>{if(!q.ok)throw Error(q.status);return q.json()}).catch(e=>{console.warn(e);maison=null;return{}});
/* Open Library : la description de l'œuvre du même titre et du même auteur, sans les notes de source, les liens ni la publicité */
const AD=/best-?sell|\baward|\bprize|million copies|\bedition\b|adapt(?:ed|ation)|netflix|major (?:motion|tv)|\bauthor\b|\bseries\b|\btrilogy\b|\breaders?\b|\breviews?\b|masterpiece|isbn|publish|\bcontains?\b|\bsource\b|wikipedia/i;
const anglais=t=>(t.match(/\b(?:the|and|of|to|his|her|is|with|in)\b/gi)?.length??0)/t.split(' ').length>.12;
const propre=t=>{const l=phrases(t.split(/\n-{3,}|\(?\[?source\b|\*\*?(?:also|see)|\bcontains:/i)[0].replace(/\[([^\]]*)\](?:\([^)]*\)|\[\d+\])/g,'$1').replace(/https?:\S+|[*_#>]+/g,' ').replace(/<[^>]*>/g,' ').replace(/ ?--+ ?/g,' – ')).filter(q=>q.length>1&&!AD.test(q));return l.join(' ')};
const openLibrary=async(titre,nom,n)=>{const j=async u=>{const q=await fetch('https://openlibrary.org'+u,{signal:AbortSignal.timeout(12000)});if(!q.ok)throw Error(q.status);return q.json()},t=racine(titre);
  const{docs=[]}=await j('/search.json?'+new URLSearchParams({title:titre,author:nom,limit:'8',fields:'key,title,author_name'}));
  for(const d of docs.filter(d=>{const v=d.title.split(/[:(]/)[0],m=tome(d.title);return(racine(v)===t||simple(v)===simple(titre))&&(n?m===n||n===1&&!m:m<2)&&d.author_name?.some(a=>simple(a).split(' ').includes(nom))}).slice(0,3)){const{description:x}=await j(d.key+'.json'),l=propre((typeof x==='string'?x:x?.value)??'');if(l.length>70&&anglais(l))return l.slice(0,900)}
  return''};
const enCours=new Map(),resume=b=>{const cle=simple(b.title)+'|'+simple(b.author);if(resumes[cle])return Promise.resolve(resumes[cle]);if(!enCours.has(cle))enCours.set(cle,cherche(b,cle));return enCours.get(cle)};
const cherche=async(b,cle)=>{let rate=false;const nom=simple(b.author.split(/[,;&]/)[0]).split(' ').at(-1),[main,...o]=b.title.split(/ ?[:(\[]| - /).map(q=>q.trim()).filter(Boolean),n=tome(b.title),sous=o.map(racine).filter(q=>q.length>3&&!/^(tome|t|vol|volume|livre|partie|book)\b/.test(q)&&q!=='roman')[0]??'';
  if(!main||nom.length<2)return'';const M=await nosResumes(),notre=n<2&&(M[racine(main)+'|'+nom]&&(!sous||n===1||!M[sous+'|'+nom])?M[racine(main)+'|'+nom]:M[sous+'|'+nom]);if(notre)return notre;const garde=l=>{resumes[cle]=l;try{localStorage.setItem(RESUMES,JSON.stringify(resumes))}catch{}return l};
  if(tx.code!=='fr'){try{const l=await openLibrary(main,nom,n);if(l)return garde(l)}catch(e){enCours.delete(cle);console.warn(e)}return''}
  for(const[t,x]of[[racine(main),sous],...(sous?[[sous,'']]:[])]){if(!t)continue;try{const u='https://catalogue.bnf.fr/api/SRU?'+new URLSearchParams({version:'1.2',operation:'searchRetrieve',query:`bib.title all "${t}" and bib.author all "${nom}" and bib.doctype any "a"`,recordSchema:'unimarcXchange',maximumRecords:'50'}),q=await fetch(u,{signal:AbortSignal.timeout(12000)});if(!q.ok)throw Error(q.status);const l=choisir(await q.text(),t,x?n:t===sous?0:n,x).slice(0,900);if(l)return garde(l)}catch(e){rate=true;console.warn(e)}}if(rate)enCours.delete(cle);return''};

/* ---------- la page d'un livre : couverture, étoiles, temps de lecture, résumé ---------- */
const etoile=(x,X,Y,z,v)=>{const p=new Path2D;for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?z*.45:z;p[i?'lineTo':'moveTo'](X+q*Math.cos(a),Y+q*Math.sin(a))}p.closePath();x.lineJoin='round';x.lineWidth=z*.22;const pose=c=>{x.fillStyle=x.strokeStyle=c;x.stroke(p);x.fill(p)};pose('#ddd3cb');if(v>0){x.save();x.beginPath();x.rect(X-z*1.3,Y-z*1.3,z*2.6*Math.min(1,v>=1?1:.5),z*2.6);x.clip();pose('#f5b921');x.restore()}};
const temps=({b,jours})=>{const plein=d=>/^\d{4}-\d\d-\d\d$/.test(d??''),j=d=>fmt(d,{day:'numeric',month:'short'});if(b.status==='done'&&plein(b.start)&&plein(b.end)&&b.start<=b.end){const n=Math.round((Date.parse(b.end)-Date.parse(b.start))/864e5)+1;return[n,tx(n>1?'jours':'jour'),n>1?b.start.slice(0,7)===b.end.slice(0,7)?tx`du ${+b.start.slice(8)===1?tx('1er'):+b.start.slice(8)} au ${j(b.end)}`:tx`${j(b.start)} au ${j(b.end)}`:tx`le ${j(b.end)}`]}
  return jours?[jours,tx(jours>1?'jours':'jour'),tx('de lecture')]:null};
const pageLivre=async(e,I)=>{const{b}=e,[photo,texte]=await Promise.all([after(cover(b),6000).catch(()=>null),after(resume(b),3500).catch(()=>'')]),mot=(b.notes??'').replace(/\s+/g,' ').trim(),genre=tx(app.genre(b)??'');await Promise.all([`600 88px ${SERIF}`,`500 45px ${SERIF}`,'500 38px Figtree','600 30px Figtree'].map(t=>document.fonts.load(t,'Aé0«»'+b.title+b.author+texte+mot+genre).catch(()=>{})));
  const m=document.createElement('canvas').getContext('2d'),t=temps(e),fini=b.status==='done',bas=fini?b.guess?null:[b.pages,tx('pages')]:b.pages&&b.page?[Math.min(99,Math.round(b.page/b.pages*100))+tx(' %'),b.status==='stopped'?tx('puis arrêté'):tx('déjà lu')]:null;
  let z=92,l;for(;;z-=6){m.font=`600 ${z}px ${SERIF}`;l=wrap(m,b.title,860,9);if(l.length<3&&l.every(q=>m.measureText(q).width<=860)||z<=56)break}l=wrap(m,b.title,860,2).map(q=>court(m,q,860));
  /* le résumé s'arrête à la fin d'une phrase quand c'est possible */
  m.font=`500 45px ${SERIF}`;let R=[];const C=mot?wrap(m,tx`« ${mot} »`,820,texte?4:9):[],place=C.length?10-Math.min(4,C.length):9;if(C.length&&C.at(-1).endsWith('…'))C[C.length-1]=court(m,tx`${C.at(-1).slice(0,-1).replace(/[,;:. ]+$/,'')}… »`,820).replace(/[,;:. ]*…$/,tx('… »'));
  if(texte){let g='';for(const q of phrases(texte)){const s=(g+' '+q).trim();if(wrap(m,s,860,99).length>place)break;g=s}R=wrap(m,g||texte,860,place)}
  const hR=R.length*57,hC=C.length?64+C.length*57+(R.length?34:0):0;
  const h0=l.length*z,HF=340+h0+(hR+hC?96+hR+hC:0)+70,haut=Math.max(560,(1920-HF-430)/2+470),Y=haut+(hR+hC?0:-40),ty=Y+330;
  /* même mise en page qu'avant, ramenée à la taille du parchemin */
  const E=.83,mil=(Y-430+Y+HF)/2,ax=X=>540+(X-540)*E,ay=y=>958+(y-mil)*E,ob=(t,k,f,X,Y,w,h)=>o(t,k,ax(X+w/2),ay(Y+h/2),w*E,h*E,x=>{x.save();x.translate(540,958);x.scale(E,E);x.translate(-540,-mil);f(x);x.restore()}),ry=ty+h0-z+172;
  const objets=[ob(.3,'pose',x=>livre(x,b,photo,316,Y-60,400,-3.5),36,Y-430,560,740)],infos=[t,bas].filter(Boolean);
  if(infos.length)objets.push(ob(.65,'pose',x=>at(x,778,Y-190,3,()=>{const w=390,h=infos.length>1?400:250;shadow(x,22,9,'#1a050866');x.drawImage(I.carte,-w/2,-h/2,w,h);flatten(x);x.textAlign='center';infos.forEach(([v,a,c],i)=>{const y=infos.length>1?(i?105:-85):c?-10:10;x.fillStyle='#fffaf3';const s=typeof v==='number'?num(v)+' '+a:v+' '+a;fit(x,s,284,84,z=>`700 ${z}px ${GOTH}`);x.fillText(s,0,y);if(c){x.fillStyle='#f0e4d8';x.font='600 30px Figtree';x.fillText(court(x,c,300),0,y+48)}});if(infos.length>1){x.fillStyle='#f0e4d866';x.fillRect(-60,8,120,2)}}),540,Y-460,480,540));
  if(b.rating>0)for(let i=0;i<5;i++)objets.push(ob(.9+i*.12,'etoile',x=>etoile(x,602+i*84,Y+(genre?112:150),32,b.rating-i>=1?1:b.rating-i>=.5?.5:0),558+i*84,Y+(genre?68:106),88,88));
  if(genre)objets.push(ob(1.1,'pose',x=>at(x,768,Y+(b.rating>0?208:150),-2,()=>{fit(x,genre,350,32,z=>`600 ${z}px Figtree`);const g=court(x,genre,350),w=Math.max(200,x.measureText(g).width+72);shadow(x,12,5,'#1a050840');x.drawImage(I.carton,-w/2,-40,w,80);flatten(x);x.textAlign='center';x.fillStyle=ROUGE;x.fillText(g,0,11)}),540,Y+80,460,200));
  if(hR+hC)objets.push(ob(1.2,'apparait',x=>{x.textAlign='left';x.fillStyle=NOIR;x.font=`500 45px ${SERIF}`;R.forEach((q,i)=>x.fillText(q,110,ry+i*57));if(C.length){const y=ry+hR+(R.length?34:0);x.fillStyle=ROUGE;x.fillRect(110,y-36,6,hC-(R.length?34:0)-4);x.font='600 32px Figtree';x.fillText(tx('Mon commentaire'),140,y-6);x.fillStyle=NOIR;x.font=`500 45px ${SERIF}`;C.forEach((q,i)=>x.fillText(q,140,y+56+i*57))}},90,ry-50,900,hR+hC+30));
  return{id:'livre',objets,duree:hR+hC?Math.min(12,3+[...R,...C].join(' ').length/40):3.6,
    encre:x=>{x.save();x.translate(540,958);x.scale(E,E);x.translate(-540,-mil);x.textAlign='left';x.fillStyle=ROUGE;x.font=`600 ${z}px ${SERIF}`;l.forEach((q,i)=>x.fillText(q,108,ty+i*z*.98));x.fillStyle=ENCRE;x.font=`500 42px ${SERIF}`;x.fillText(court(x,b.author,860),110,ty+h0-z+62);if(hR+hC){x.fillStyle=ROUGE;x.fillRect(110,ty+h0-z+100,860,3)}x.restore()},
    dit:[b.title,b.author,b.rating?tx`${num(b.rating)} étoiles sur 5`:'',t?.join(' '),bas?.join(' '),genre,R.join(' '),C.length?tx`Mon commentaire : ${C.join(' ')}`:''].filter(Boolean).join('. ')}};

/* ---------- l'animation : le grimoire fermé, on touche, le sceau se décolle, la couverture s'ouvre, puis les pages se tournent. Un toucher à droite (ou un glissé) avance, à gauche recule, le doigt posé met en pause ---------- */
const Q=.75,calme=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const borne=v=>Math.min(1,Math.max(0,v)),doux=v=>v<.5?4*v**3:1-(2-2*v)**3/2,sort=v=>1-(1-v)**3,rebond=v=>1+2.3*(v-1)**3+1.3*(v-1)**2;
const calque=(d,X,Y,w,h)=>{const c=document.createElement('canvas');c.width=Math.ceil(w*Q);c.height=Math.ceil(h*Q);const x=c.getContext('2d');x.scale(Q,Q);x.translate(-X,-Y);d(x);return{c,X,Y,w,h}};
const montre=(x,l,{dx=0,dy=0,z=1,r=0,a=1}={})=>{if(a<=0||z<=0)return;const cx=l.X+l.w/2,cy=l.Y+l.h/2;x.save();x.globalAlpha=a;x.translate(cx+dx,cy+dy);x.rotate(r*Math.PI/180);x.scale(z,z);x.drawImage(l.c,-l.w/2,-l.h/2,l.w,l.h);x.restore()};
/* une page prête à filmer : le parchemin imprimé, et un calque par objet */
const prepare=(p,I)=>({...p,base:calque(x=>{parchemin(x,I);p.encre(x)},PG.X,PG.Y-10,PG.w,PG.h+20),calques:p.objets.map(q=>({...q,l:calque(q.f,q.X,q.Y,q.w,q.h)}))});
const fini=p=>Math.max(0,...p.objets.map(q=>q.t))+.7;
const peintPage=(x,L,t)=>{montre(x,L.base);L.calques.forEach((q,i)=>{const p=borne((t-q.t)/(q.k==='monte'?.7:.42));if(p<=0)return;const s=sort(p),c=i%2?1:-1;
  if(q.k==='tampon'){x.globalCompositeOperation='multiply';montre(x,q.l,{z:1.7-.7*p*p,a:p});x.globalCompositeOperation='source-over'}
  else if(q.k==='apparait')montre(x,q.l,{a:p});else if(q.k==='etoile')montre(x,q.l,{z:rebond(p),a:Math.min(1,p*2)});
  else if(q.k==='monte')montre(x,q.l,{dy:(1-s)*240,a:Math.min(1,p*3)});else montre(x,q.l,{z:1+.3*(1-s),a:Math.min(1,p*2),r:(1-s)*7*c})})};
/* une feuille qui tourne autour de la reliure : on la découpe en bandes, chacune à son angle et à sa hauteur. e : 0 à droite, 1 à gauche */
const tourne=(x,recto,verso,e,souple)=>{const n=76,LX=recto.X+recto.w-PLI,ds=LX/n;let X=0,Z=0;const l=[];for(let i=0;i<n;i++){const s=(i+.5)/n,a=borne(e+(souple?Math.sin(Math.PI*e)*.26*(s-.35):0))*Math.PI,x0=X,z0=Z;X+=Math.cos(a)*ds;Z+=Math.sin(a)*ds;l.push([x0,z0,X,Z,a,i])}
  const px=(X,Z)=>540+(PLI+X-540)*(1+Z*.00024),k=Z=>1+Z*.00024;x.save();
  /* l'ombre de la feuille sur la page du dessous */
  const o=Math.sin(Math.PI*e);if(o>.02){const g=x.createLinearGradient(PLI,0,PLI+Math.max(200,X+220),0);g.addColorStop(0,`rgba(30,8,4,${.42*o})`);g.addColorStop(1,'rgba(30,8,4,0)');if(e<.6){x.fillStyle=g;x.fillRect(PLI,PG.Y,PG.w,PG.h)}}
  for(const[x0,z0,x1,z1,a,i]of l){const A=px(x0,z0),B=px(x1,z1),K=k((z0+z1)/2),face=B>=A,q=face?recto:verso,d=Math.abs(B-A);if(d<.15)continue;const cy=958,sx=face?PLI+i*ds-q.X:PLI-(i+1)*ds-q.X;if(sx+ds<0||sx>q.w)continue;const g=Math.floor(Math.min(A,B)*Q)/Q,L=Math.ceil(Math.max(A,B)*Q)/Q-g;x.drawImage(q.c,Math.max(0,sx*Q),0,Math.max(.5,Math.min(ds*Q,q.w*Q-Math.max(0,sx*Q))),q.c.height,g,cy+(q.Y-cy)*K,L,q.h*K);
    if(i*ds<PG.w){x.fillStyle=`rgba(30,8,4,${(face?.34:.26)*Math.sin(a)})`;x.fillRect(g,cy+(PG.Y+6-cy)*K,L,(PG.h-12)*K)}}x.restore()};
let film=null;
/* quoi : tout le grimoire, ou seulement les pages livre par livre */
const joue=(k,s,attente,quoi='tout')=>{film?.fin();const d=document.createElement('dialog');d.className='film';d.setAttribute('aria-label',tx('Ton grimoire s’ouvre'));d.innerHTML=`<canvas width="${W*Q}" height="${H*Q}" aria-hidden="true"></canvas><p class="film-bas"><span></span><button data-f-fin>${tx`Passer`}</button><button data-f-part hidden>${tx`Partager`}</button></p><p class="film-dit" role="status"></p>`;document.body.append(d);d.showModal();
  const c=d.querySelector('canvas'),x=c.getContext('2d'),compte=d.querySelector('.film-bas span'),dit=d.querySelector('.film-dit'),bPart=d.querySelector('[data-f-part]'),bFin=d.querySelector('[data-f-fin]');
  let vivant=true,D=null,E=null,fondSeul=null,depuis=performance.now(),dernier=depuis,n=-1,L=null,tl=0,tr=null,ouvre=0,pause=false,attend=false,liste=[];const pages=new Map();
  const fin=()=>{if(!vivant)return;vivant=false;film=null;pages.clear();d.classList.add('part');setTimeout(()=>{d.close();d.remove()},calme()?0:320)};film={fin};const rate=e=>{console.error(e);fin()};
  const prete=i=>{if(i<0||!liste[i]||!E)return null;if(!pages.has(i))pages.set(i,new Promise(ok=>setTimeout(ok,0)).then(()=>liste[i].b?pageLivre(liste[i],D.I):liste[i]).then(p=>prepare(p,D.I)));return pages.get(i)};
  const entiere=p=>calque(x=>peintPage(x,p,99),PLI,130,W-PLI,1680);
  const arrive=(i,q,t)=>{n=i;L=q;tl=calme()?99:t;compte.textContent=(i+1)+' / '+liste.length;dit.textContent=q.dit;const der=i===liste.length-1;bPart.hidden=q.id==='livre';bFin.textContent=der?tx('Terminer'):tx('Passer');for(const j of pages.keys())if(Math.abs(j-i)>2)pages.delete(j);prete(i+1)?.catch(()=>{});prete(i-1)?.catch(()=>{})};
  const va=async i=>{if(attend||tr||!vivant||!liste.length)return;if(i>=liste.length)return fin();if(i<0){if(quoi!=='tout')tl=0;return}attend=true;const patience=setTimeout(()=>{compte.textContent='…'},400);
    try{const q=await prete(i);if(!vivant)return;const vieux=L,de=n;attend=false;if(calme())return arrive(i,q,99);
      if(de<0){tr={t:0,d:1.25,e:v=>v,recto:E.couv,verso:E.garde,g:null};arrive(i,q,-1.05)}
      else if(i>de){tr={t:0,d:.85,souple:true,e:v=>v,recto:entiere(vieux),verso:E.verso,g:de?E.envers:E.garde};arrive(i,q,-.55)}
      else{tr={t:0,d:.85,souple:true,e:v=>1-v,recto:entiere(q),verso:E.verso,g:i?E.envers:E.garde,sous:vieux,apres:()=>{tl=fini(q)}};arrive(i,q,-9)}}catch(e){rate(e)}finally{clearTimeout(patience);attend=false}};
  const ouvrir=()=>{if(n>=0||ouvre||!E||!liste.length)return;ouvre=performance.now();if(calme())va(0)};
  /* un toucher, un glissé ou les flèches */
  let touche=0,ox=0;bFin.addEventListener('click',fin);bPart.addEventListener('click',()=>share(P.D?.pages.indexOf(liste[n])+1));c.addEventListener('pointerdown',e=>{touche=performance.now();ox=e.clientX;pause=true});for(const q of['pointerup','pointercancel','pointerleave'])d.addEventListener(q,()=>{pause=false});c.addEventListener('contextmenu',e=>e.preventDefault());
  let glisse=0;c.addEventListener('pointerup',e=>{const v=e.clientX-ox;glisse=0;if(Math.abs(v)>42){glisse=performance.now();n<0?ouvrir():va(n+(v<0?1:-1))}});
  c.addEventListener('click',e=>{if(performance.now()-glisse<350||performance.now()-touche>450)return;if(n<0)return ouvrir();const q=c.getBoundingClientRect();va(e.clientX-q.left<q.width*.33?n-1:n+1)});
  d.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key===' '&&e.target===d)n<0?ouvrir():va(n+1);if(e.key==='ArrowLeft'&&n>0)va(n-1)});d.addEventListener('cancel',e=>{e.preventDefault();fin()});
  pic('fond-'+s).then(m=>{fondSeul=m}).catch(rate);
  const image=now=>{if(!vivant)return;requestAnimationFrame(image);const pas=Math.min(.1,(now-dernier)/1000);dernier=now;x.setTransform(Q,0,0,Q,0,0);x.imageSmoothingQuality='high';if(!E){if(fondSeul)x.drawImage(fondSeul,0,0,W,H);return}
    if(n<0){const a=calme()?1:sort(borne((now-depuis)/750)),dy=(1-a)*1500;
      x.drawImage(fondSeul??D.I.fond,0,0,W,H);x.save();x.translate(0,dy);x.drawImage(E.fermee.c,0,0,W,H);montre(x,E.couv);
      /* le sceau tremble de temps en temps, puis se décolle quand on ouvre */
      const u=ouvre?borne((now-ouvre)/620):0,v=((now-depuis)/1000)%3.2;montre(x,E.cire,{r:ouvre?Math.sin(u*22)*4*(1-u)-14*u*u:v>2.6&&!calme()?Math.sin((v-2.6)*42)*2.4:0,dy:-190*u*u,z:1+.45*u*u,a:1-u**3});x.restore();
      if(!ouvre&&a===1){const q=.75+.25*Math.sin((now-depuis)/420);x.globalAlpha=q;x.textAlign='center';x.font='600 44px Figtree';x.fillStyle=s==='beige'?ROUGE:'#fffaf3';x.fillText(tx('Touche le grimoire pour l’ouvrir'),540,1850,1000);x.globalAlpha=1}
      if(u>=1)va(0);return}
    if(!pause||tl<0)tl+=pas;
    const p=tr?borne((tr.t+=pas)/tr.d):1,e=tr?tr.e(doux(p)):1;if(tr&&!tr.g&&e<.5)x.drawImage(E.fermeeFond.c,0,0,W,H);else x.drawImage(E.table.c,0,0,W,H);
    if(tr){if(tr.g)montre(x,tr.g);if(tr.sous)peintPage(x,tr.sous,99);else peintPage(x,L,tl);tourne(x,tr.recto,tr.verso,e,tr.souple);if(p>=1){tr.apres?.();tr=null}}
    else{montre(x,n?E.envers:E.garde);peintPage(x,L,tl)}
    const N=liste.length,seul=N>24,g=8,w=seul?W-80:(W-80-g*(N-1))/N,plein=calme()?1:borne(tl/L.duree);x.fillStyle=s==='beige'?ROUGE:'#fffaf3';for(let i=0;i<(seul?1:N);i++){const v=seul?(n+plein)/N:i<n?1:i>n?0:plein,X=40+i*(w+g);x.globalAlpha=.28;x.fillRect(X,40,w,7);x.globalAlpha=1;x.fillRect(X,40,w*v,7)}
    if(tl>L.duree&&!pause&&!tr&&n<N-1&&!calme()&&!document.hidden)va(n+1)};
  requestAnimationFrame(image);
  attente.then(q=>{if(!vivant)return;D=q;const I=D.I;liste=quoi==='tout'?[...D.pages]:D.suite;if(quoi==='tout'&&D.suite.length<9){const i=liste.findIndex(p=>['avenir','etoiles'].includes(p.id));liste.splice(i<0?liste.length:i,0,...D.suite)}
    const cote=(n)=>calque(x=>gauche(x,I,n),PLI-920,170,920,1590);
    E={table:calque(x=>table(x,D),0,0,W,H),fermeeFond:calque(x=>table(x,D,true),0,0,W,H),garde:cote('grim-garde'),envers:cote('grim-envers'),verso:calque(x=>{x.drawImage(I['grim-envers'],PLI-PG.w,PG.Y,PG.w,PG.h);ombrePli(x,PLI,PLI-90,PG.Y+4,PG.h-8,.5)},PLI-920,170,920,1590),couv:calque(D.couv,34,170,W-34,1590),cire:calque(D.cire,547-280,996-280,560,560)};
    /* le livre fermé sans le fond, pour le faire entrer par le bas */
    E.fermee=calque(x=>table(x,{s,I:{...I,fond:Object.assign(document.createElement('canvas'),{width:1,height:1})}},true),0,0,W,H);depuis=performance.now();prete(0).catch(rate);
    /* les résumés arrivent pendant les premières pages, trois à la fois */
    const file=D.suite.map(q=>q.b);for(let i=0;i<3;i++)(async()=>{while(vivant&&file.length)await resume(file.shift())})();if(quoi!=='tout'){n=0;prete(0).then(q=>arrive(0,q,0)).catch(rate);n=-1;ouvre=-1e9}}).catch(rate)};

/* ---------- la fiche ---------- */
let P=null,turn=0;
const open=k=>{const t=app.today();P={an:k.slice(0,4),mois:k.length===7?k:k===t.slice(0,4)?t.slice(0,7):k+'-12',k,s:P?.s??'beige'};sheet(true)};
const sheet=async anime=>{const me=++turn,f=facts(P.k),any=f.four.length>0;P.blobs=[];P.i=0;const y=dlg.open&&dlg.querySelector('.bilan')?dlg.scrollTop:0,sx=dlg.querySelector('.bilan-styles')?.scrollLeft??0;
  show(head(tx('Mon grimoire'))+`<div class="bilan"><div class="seg">${[[P.an,tx`Année ${P.an}`],[P.mois,cap(fmt(P.mois+'-01',{month:'long',year:'numeric'}))]].map(([k,n])=>`<button data-b-k="${k}" aria-pressed="${k===P.k}">${n}</button>`).join('')}</div>
  <div class="bilan-vue">${any?`<p class="soft" role="status">${tx`Je prépare ton grimoire…`}</p>`:`<p class="soft">${tx`Rien de noté sur cette période pour l’instant.`}</p>`}</div>
  ${any?`<p class="soft bilan-n" aria-live="polite"></p>`:''}
  <div class="chips bilan-styles" role="group" aria-label="${tx`Couleur du fond`}">${Object.entries(FOND).map(([k,s])=>`<button data-b-s="${k}" aria-pressed="${k===P.s}">${s.n}</button>`).join('')}</div>
  <button class="main" data-b-go disabled>${tx`Partager cette page`}</button>${any?`<button class="quiet" data-b-tout disabled>${tx`Partager toutes les pages`}</button><button class="quiet" data-b-film disabled>${tx`Rouvrir le grimoire`}</button>`:''}${f.suite.length?`<button class="quiet" data-b-livres disabled>${tx`Voir livre par livre`}</button>`:''}${club?.logged?`<button class="quiet" data-b-story disabled>${tx`Mettre cette page dans ma story`}</button>`:''}${any&&club?.on&&!app.prenom()?`<button class="link" data-c="modifier">${tx`Ajouter mon prénom sur le grimoire`}</button>`:''}</div>`);dlg.scrollTop=y;dlg.querySelector('.bilan-styles').scrollLeft=sx;
  if(!any)return;const sc=scene(P.k,P.s);if(anime&&!calme())joue(P.k,P.s,sc);
  try{const D=await sc;if(me!==turn)return;P.D=D;const v=dlg.querySelector('.bilan-vue');if(!v)return;P.u?.forEach(u=>URL.revokeObjectURL(u));P.u=[];const N=D.images.length,im=[];
    const actif=()=>{const pret=!!P.blobs[P.i];dlg.querySelectorAll('[data-b-go],[data-b-story]').forEach(e=>e.disabled=!pret);const c=dlg.querySelector('.bilan-n');if(c)c.textContent=tx`Page ${P.i+1} sur ${N}`};
    /* on fait glisser d'une image à l'autre : celle du milieu est celle qu'on partage */
    const vise=()=>{const m=v.getBoundingClientRect(),c=m.left+m.width/2,l=im.map(i=>{const r=i.getBoundingClientRect();return Math.abs(r.left+r.width/2-c)});P.i=Math.max(0,l.indexOf(Math.min(...l)));im.forEach((i,n)=>i.classList.toggle('loin',n!==P.i));actif()};v.onscroll=vise;
    for(let n=0;n<N;n++){const b=await D.images[n]();if(me!==turn)return;P.blobs[n]=b;const u=URL.createObjectURL(b),i=new Image;P.u.push(u);i.alt=D.dits[n];i.src=u;await i.decode().catch(()=>{});if(me!==turn)return;im.push(i);if(!dlg.querySelector('.bilan-vue'))continue;if(n)v.append(i);else{v.replaceChildren(i);v.classList.toggle('deux',N>1);dlg.querySelectorAll('[data-b-film],[data-b-livres]').forEach(e=>e.disabled=false)}
      i.onclick=()=>i.scrollIntoView({behavior:calme()?'auto':'smooth',inline:'center',block:'nearest'});vise();await new Promise(k=>setTimeout(k,film?120:0))}
    const t=dlg.querySelector('[data-b-tout]');if(t)t.disabled=false}
  catch(e){console.error(e);if(me===turn&&dlg.querySelector('.bilan-vue'))dlg.querySelector('.bilan-vue').innerHTML=`<p class="soft">${tx`L’image n’a pas pu être préparée. Vérifie ta connexion, puis touche une couleur pour réessayer.`}</p>`}};
const share=async(n=P.i)=>{const l=(n==='tout'?P.blobs.map((b,i)=>[b,i]):[[P.blobs[n],n]]).filter(q=>q[0]);if(!l.length)return say(tx('Cette page se prépare encore. Réessaie dans un instant.'));const F=l.map(([b,i])=>new File([b],`mon-grimoire-${P.k}-${String(i+1).padStart(2,'0')}.jpg`,{type:'image/jpeg'}));
  if(navigator.canShare?.({files:F})){try{await navigator.share({files:F})}catch(e){if(e.name!=='AbortError')say(tx('Le partage n’a pas abouti. Garde le doigt sur l’image pour l’enregistrer.'))}return}
  for(const f of F){const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),20000);if(F.length>1)await new Promise(k=>setTimeout(k,250))}say(F.length>1?tx('Images téléchargées'):tx('Image téléchargée'))};

document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.bilan)open(d.bilan);else if(d.bK){P.k=d.bK;sheet(true)}else if(d.bS){P.s=d.bS;sheet()}else if('bFilm'in d)joue(P.k,P.s,Promise.resolve(P.D));else if('bLivres'in d)joue(P.k,P.s,Promise.resolve(P.D),'livres');else if('bGo'in d)share();else if('bTout'in d)share('tout');else if('bStory'in d&&P.blobs[P.i]){const f=P.blobs[P.i];dlg.close();club.photo(f)}});
return{open,scene,button:(k,t)=>facts(k).four.length?`<button class="main" data-bilan="${k}" style="width:100%;margin-top:14px">${esc(t)}</button>`:''}};
