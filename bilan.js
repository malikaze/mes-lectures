/* Bilan du mois ou de l'année, le « wrap » : un livre tombe de l'étagère et s'ouvre. Chaque page est une image 1080 × 1920 à partager, dessinée sur l'appareil. Les images ne sont pas envoyées en ligne et aucun livre n'est modifié. Seule recherche faite : le résumé de chaque livre, par titre et auteur, au catalogue de la BnF. */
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
const jpeg=l=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');for(const d of l)d?.(x);return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('image')),'image/jpeg',.93))};
/* ---------- les pages : un collage de feuilles déchirées ----------
   Repère : l'image 1080 × 1920. Le haut (250) et le bas (250) restent sans texte important : Instagram et TikTok y posent leurs boutons.
   Une page = un fond (encre) et des papiers posés dessus (o). L'image à partager les dessine tous ; l'animation les pose un par un. */
const NOIR='#1d1512',GRIS='#5b4d49',CREME='#fff8f0',FIG=(z,g=500)=>`${g} ${z}px Figtree`,EBG=(z,g=500)=>`${g} ${z}px ${SERIF}`;
const o=(t,k,X,Y,w,h,f)=>({t,k,X:X-w/2,Y:Y-h/2,w,h,f});
const ecrit=(x,t,X,Y,font,c=NOIR,al='center')=>{x.textAlign=al;x.fillStyle=c;x.font=font;x.fillText(t,X,Y)};
/* un texte d'une ligne, réduit s'il est trop large */
const ligne=(x,t,X,Y,z,max,c=NOIR,F=EBG,al='center')=>{x.textAlign=al;x.fillStyle=c;const q=fit(x,t,max,z,F);x.fillText(court(x,t,max),X,Y);return q};
const lignes=(x,t,max,n)=>wrap(x,t,max,n).map(q=>court(x,q,max));
/* un papier de n'importe quelle taille : les bords déchirés gardent leur échelle, seul le milieu s'étire */
const feuille=(x,m,w,h)=>{const c=Math.min(70,m.width/3,m.height/3),k=Math.min(1,w/2/c,h/2/c),d=c*k,A=[[0,c,0,d],[c,m.width-2*c,d,w-2*d],[m.width-c,c,w-d,d]],B=[[0,c,0,d],[c,m.height-2*c,d,h-2*d],[m.height-c,c,h-d,d]];
  const t=document.createElement('canvas');t.width=Math.ceil(w);t.height=Math.ceil(h);const g=t.getContext('2d');for(const[sx,sw,dx,dw]of A)for(const[sy,sh,dy,dh]of B)if(dw>0&&dh>0)g.drawImage(m,sx,sy,sw,sh,Math.floor(dx),Math.floor(dy),Math.ceil(dw)+1,Math.ceil(dh)+1);x.drawImage(t,-w/2,-h/2)};
const papier=(t,m,X,Y,w,h,deg,f,k='pose')=>{const d=Math.abs(deg)*Math.PI/180;return o(t,k,X,Y,w+h*d+90,h+w*d+90,x=>at(x,X,Y,deg,()=>{shadow(x,24,11,'#3a0a1248');feuille(x,m,w,h);flatten(x);f?.(x)}))};
const lePoser=(t,b,m,X,Y,w,deg=0)=>o(t,'pose',X,Y,w*1.45,w*1.85,x=>livre(x,b,m,X,Y,w,deg));
const agrafe=(t,I,X,Y,deg=4,w=68)=>o(t,'pose',X,Y,w*2.6,w*4.4,x=>pose(x,I.trombone,X,Y,w,deg,7,5,'#1a050866'));
const etoiles5=(t,X,Y,z,n,pas=z*2.5)=>n>0?Array.from({length:5},(_,i)=>o(t+i*.1,'etoile',X+(i-2)*pas,Y,z*2.8,z*2.8,x=>etoile(x,X+(i-2)*pas,Y,z,n-i>=1?1:n-i>=.5?.5:0))):[];
/* le titre d'une page, sur sa bande de papier */
const titre=(t,I,txt,Y,deg=-1.2)=>{const m=document.createElement('canvas').getContext('2d'),z=fit(m,txt,800,94,EBG),w=m.measureText(txt).width+170;return papier(t,I.feuille,540,Y,w,z+136,deg,x=>ecrit(x,txt,0,z*.31,EBG(z),ROUGE))};
/* un badge gagné : le sceau et son nom sur une étiquette */
const sceauBadge=(t,b,X,Y,w,deg,I)=>{const h=w+90;return o(t,'pose',X,Y,w+130,h+80,x=>{pose(x,b.im,X,Y,w,deg,20,10,'#1a050870');at(x,X,Y+w*.5,deg*.4,()=>{x.font=FIG(29,600);const l=lignes(x,b.nom,w+30,2),L=Math.max(150,...l.map(q=>x.measureText(q).width))+64,H=l.length*34+38;shadow(x,10,5,'#1a050850');feuille(x,I.carton,L,H);flatten(x);l.forEach((q,i)=>ecrit(x,q,0,(i-(l.length-1)/2)*34+10,FIG(29,600),ROUGE))})})};
const plein=d=>/^\d{4}-\d\d-\d\d$/.test(d??''),jm=d=>fmt(d,{day:'numeric',month:'short'}),duAu=(a,b)=>a.slice(0,7)===b.slice(0,7)?tx`du ${+a.slice(8)===1?tx('1er'):+a.slice(8)} au ${jm(b)}`:tx`${jm(a)} au ${jm(b)}`;
const duree=b=>b.status==='done'&&plein(b.start)&&plein(b.end)&&b.start<=b.end&&!b.before&&!b.when?.imp?Math.round((Date.parse(b.end)-Date.parse(b.start))/864e5)+1:0;
const nLivres=(n,fini)=>num(n)+' '+(fini?tx.un(n)?tx('livre fini'):tx('livres finis'):tx.un(n)?tx('livre'):tx('livres'));
const IMAGES=['carte','carton','feuille','page','tampon','trombone','enveloppe-fond','enveloppe-poche','cire'];
const images=s=>Promise.all(['fond-'+s,...IMAGES].map(n=>pic(n).then(m=>[n,m]))).then(l=>{const I=Object.fromEntries(l);I.fond=I['fond-'+s];return I});
const scene=async(k,s)=>{const f=facts(k),r=hasard(k),fin=f.fin,[small,big]=title(k),nom=(app.prenom()??'').trim().slice(0,30),mois=f.an?'':fmt(k+'-01',{month:'long'});
  /* les livres dont on parle */
  const chrono=fin.filter(duree),rapide=chrono.length<2?null:chrono.sort((a,b)=>duree(a)-duree(b)||b.pages-a.pages)[0],pages=b=>b.guess?0:b.pages,autre=(l,b)=>b&&(fin.length<3?!l.includes(b):true)?b:null;
  const coeur=autre([rapide],fin.find(b=>b.rating>=4)),gros=fin.filter(pages).length>2?[...fin].sort((a,b)=>pages(b)-pages(a))[0]:null;
  const ici=app.today(),avenir=ici.startsWith(k)?app.todo().sort((a,b)=>b.at-a.at):[],gagnes=app.badges(k),douze=f.list.slice(0,12),top=f.parMois.toSorted((a,b)=>b.l.length-a.l.length||b.p-a.p)[0];
  const besoin=[...new Set([...douze,...fin.slice(0,12),rapide,coeur,gros,...avenir.slice(0,3),...(f.an?top.l.slice(0,5):[])].filter(Boolean))],textes='Aé0’!«»'+besoin.map(b=>b.title+b.author+(b.notes??'').slice(0,200)).join('')+nom+f.genres.map(g=>tx(g[0])).join('');
  const[I,photos]=await Promise.all([images(s),Promise.all(besoin.map(b=>cover(b).then(m=>[b,m]))).then(l=>new Map(l)),
    Promise.all(gagnes.slice(0,12).map(async b=>{const i=new Image;i.src=`badges/${b.id}.webp`;try{await i.decode();b.im=i}catch(e){console.warn(e)}})),
    ...[EBG(90),EBG(40,600),FIG(32),FIG(32,600)].map(t=>document.fonts.load(t,textes).catch(()=>{}))]);
  const badge=(...l)=>gagnes.find(b=>b.im&&l.includes(b.id)),ph=b=>photos.get(b),L=[];
  /* dessous : des pages de livre déchirées, sous les papiers */
  const ajoute=(id,duree,dit,dessous,objets)=>L.push({id,duree,dit,encre:x=>{x.drawImage(I.fond,0,0,W,H);for(const[X,Y,w,d]of dessous)pose(x,I.page,X,Y,w,d,22,9,'#3a0a1240')},objets:objets.flat(3).filter(Boolean)});
  /* une couverture attachée par un trombone, et son étiquette dessous */
  const fiche=(b,label,sous,plus=[])=>[papier(.3,I.feuille,540,1290,930,620,1,x=>{ligne(x,label,0,-62,46,780,ROUGE,z=>FIG(z,600));x.font=EBG(76);const l=lignes(x,b.title,790,2),z=l.length>1?62:ligne(x,b.title,0,-1e4,78,790);l.forEach((q,i)=>ecrit(x,q,0,24+i*62,EBG(z)));const y=24+(l.length-1)*62;ligne(x,b.author,0,y+62,42,780,GRIS,FIG);if(sous)ligne(x,sous,0,y+128,42,780,ROUGE)}),lePoser(.75,b,ph(b),540,710,510,-2),agrafe(1.15,I,650,372,3),...plus];
  /* 1. l'ouverture : c'est sur elle que le livre s'ouvre */
  ajoute('ouverture',4.4,[small,f.an?big:cap(mois)+' '+k.slice(0,4),nom,f.four.slice(0,2).map(a=>a.join(' ')).join(', ')].filter(Boolean).join('. '),[[800,610,640,7],[250,1590,620,-8]],[
    papier(.1,I.feuille,540,960,900,1040,-1.5,x=>{ecrit(x,small,0,-250,FIG(56));if(f.an)ligne(x,big,0,70,370,760,ROUGE);else{ligne(x,cap(mois),0,-20,230,740,ROUGE);ecrit(x,k.slice(0,4),0,110,EBG(110),ROUGE)}f.four.slice(0,2).forEach((a,i)=>ligne(x,a.join(' '),0,240+i*66,52,740))}),
    nom?papier(.35,I.carton,330,1475,Math.min(560,nom.length*30+220),150,-3,x=>ligne(x,nom,0,19,64,440)):null,o(.6,'tampon',800,1430,400,300,x=>pose(x,I.tampon,800,1430,300,-9,0,0,'transparent')),agrafe(.5,I,260,470,-4)]);
  /* 2. les chiffres, chacun sur son bout de papier */
  if(f.four.length>1){const P=[[I.feuille,400,600,640,600,-3,ROUGE,NOIR,350,20,170],[I.carte,745,1070,530,440,3,CREME,CREME,180,10,96],[I.carton,335,1390,560,360,-2,ROUGE,NOIR,180,10,90],[I.feuille,800,1500,460,350,2,ROUGE,NOIR,170,10,88]];
    ajoute('chiffres',4.6,f.four.map(a=>a.join(' ')).join(', '),[[820,480,520,6],[330,1650,560,-4]],[f.four.map(([v,t],i)=>{const[m,X,Y,w,h,d,c,c2,z,y,e]=P[i];return papier(.2+i*.35,m,X,Y,w,h,d,x=>{ligne(x,v,0,i?y:90,z,w-110,c);ligne(x,t,0,i?e:e+30,i?46:56,w-100,c2,FIG)})}),agrafe(.55,I,560,335,5)])}
  /* 3. le livre lu le plus vite */
  if(rapide){const n=duree(rapide),d=num(n)+' '+tx(n>1?'jours':'jour');ajoute('rapide',4.6,tx`Mon livre lu le plus vite : ${rapide.title}, en ${d}`,[[780,560,640,6]],fiche(rapide,tx('Mon livre lu le plus vite'),n>1?duAu(rapide.start,rapide.end):tx`le ${jm(rapide.end)}`,[papier(1.3,I.carte,835,860,330,300,7,x=>{ligne(x,num(n),0,14,170,220,CREME);ecrit(x,tx(n>1?'jours':'jour'),0,76,FIG(44),CREME)})]))}
  /* 4. les genres : une bande de papier par genre, sa longueur dit le nombre de livres */
  if(f.genres.length>1){const g=f.genres.slice(0,5),reste=f.genres.slice(5).reduce((a,q)=>a+q[1],0);if(reste)g.push(['Autres',reste]);const max=Math.max(...g.map(q=>q[1])),pas=178,y0=960-(g.length-1)*pas/2+60;
    ajoute('genres',3.6+g.length*.3,tx`Mes genres : ${g.map(([n,c])=>tx(n)+', '+nLivres(c)).join('. ')}`,[[260,420,560,-6],[850,1560,560,5]],[papier(.15,I.feuille,540,960,940,g.length*pas+330,-.6,x=>ecrit(x,tx('Ce que j’ai lu'),0,-(g.length*pas+330)/2+140,EBG(88),ROUGE)),
      g.map(([n,c],i)=>{const w=150+570*c/max,Y=y0+i*pas;return[o(.5+i*.25,'apparait',540,Y-28,800,80,x=>{const X=150;ligne(x,tx(n),X,Y-14,54,560,NOIR,EBG,'left');ecrit(x,nLivres(c),930,Y-14,FIG(36),GRIS,'right')}),papier(.6+i*.25,c===max?I.carte:I.carton,145+w/2,Y+38,w,76,i%2?.5:-.5)]})])}
  /* 5. l'année : le meilleur mois et ses livres. Le mois : le calendrier des jours lus */
  if(f.an&&f.parMois.filter(m=>m.l.length||m.p).length>1){const nomM=cap(fmt(top.m+'-01',{month:'long'})),cv=top.l.slice(0,5),w=cv.length<2?400:cv.length<3?340:cv.length<4?290:230,sous=[top.l.length?nLivres(top.l.length,true):'',top.p?num(top.p)+' '+(tx.un(top.p)?tx('page'):tx('pages')):''].filter(Boolean);
    ajoute('mois',4.6,tx`Mon meilleur mois : ${nomM}, ${sous.join(', ')}`,[[300,1420,620,-7]],[papier(.2,I.feuille,540,620,880,650,-1.2,x=>{ecrit(x,tx('Mon meilleur mois'),0,-130,FIG(50));ligne(x,nomM,0,60,220,720,ROUGE);ligne(x,sous.join(' · '),0,170,50,740)}),agrafe(.6,I,250,330,-5),cv.map((b,i)=>{const q=i-(cv.length-1)/2;return lePoser(.8+i*.15,b,ph(b),540+q*Math.min(w*1.04,(900-w)/Math.max(1,cv.length-1)),1290+Math.abs(q)*24,w,q*5+(cv.length<2?-2:0))})])}
  if(!f.an&&f.jours){const n=app.daysIn(k),d0=(new Date(k+'-01T12:00').getDay()+6)%7,rg=Math.ceil((n+d0)/7),pas=112,lus=new Set(f.jourLus),pos=d=>[540+((d-1+d0)%7-3)*112,690+Math.floor((d-1+d0)/7)*pas],dt=f.jours>1?tx('jours de lecture'):tx('jour de lecture'),bas=690+rg*pas+60,HF=bas+130-330;
    ajoute('jours',4.8,num(f.jours)+' '+dt+(f.serie>1?', '+tx`dont ${num(f.serie)} jours de suite`:''),[[820,400,560,6],[240,1600,560,-5]],[papier(.15,I.feuille,540,330+HF/2,950,HF,-.5,x=>{x.translate(-540,-330-HF/2);ligne(x,cap(mois),540,500,130,760,ROUGE);for(let i=0;i<7;i++)ecrit(x,fmt(`2024-01-0${i+1}`,{weekday:'narrow'}),540+(i-3)*112,600,FIG(32,600),GRIS);for(let d=1;d<=n;d++){const[X,Y]=pos(d);if(!lus.has(k+'-'+String(d).padStart(2,'0')))ecrit(x,d,X,Y+14,EBG(42),'#a39590')}
        ligne(x,num(f.jours)+' '+dt,540,bas-20,72,780);if(f.serie>1)ligne(x,tx`dont ${num(f.serie)} jours de suite`,540,bas+44,42,780,GRIS,FIG)}),
      [...lus].map((q,i)=>{const d=+q.slice(8),[X,Y]=pos(d),e=(r()-.5)*8;return o(.5+i*Math.min(.08,1.4/lus.size),'etoile',X,Y,120,120,x=>at(x,X,Y,e,()=>{x.fillStyle=ROUGE;x.beginPath();x.ellipse(0,0,46,43,0,0,7);x.fill();ecrit(x,d,0,14,EBG(42),CREME)}))}),agrafe(.4,I,215,345,-5)])}
  /* 6. la plus longue série de l'année */
  if(f.an&&f.serie>2){const n=f.serie,a=new Date(f.bout+'T12:00');a.setDate(a.getDate()-n+1);const debut=[a.getFullYear(),a.getMonth()+1,a.getDate()].map(q=>String(q).padStart(2,'0')).join('-'),b=badge('jours30','jours7','nuit');
    ajoute('serie',4.2,tx`Ma plus longue série : ${num(n)} jours de suite`,[[790,470,600,7],[270,1500,600,-6]],[papier(.2,I.carte,540,880,820,860,-2,x=>{ecrit(x,tx('Ma plus longue série'),0,-250,FIG(50),CREME);ligne(x,num(n),0,120,440,640,CREME);ligne(x,tx('jours de suite'),0,260,86,640,CREME)}),papier(.7,I.carton,b?400:560,1400,600,170,2,x=>ligne(x,duAu(debut,f.bout),0,18,58,480)),agrafe(.55,I,800,470,4),b&&sceauBadge(1.1,b,820,1390,240,6,I)])}
  /* 7. le coup de cœur */
  if(coeur){const mot=(coeur.notes??'').replace(/\s+/g,' ').trim();ajoute('coeur',5,tx`Mon coup de cœur : ${coeur.title}, ${coeur.author}`,[[300,560,640,-7]],fiche(coeur,tx('Mon coup de cœur'),'',[etoiles5(1.3,540,1510,28,coeur.rating),mot?(()=>{const m=document.createElement('canvas').getContext('2d');m.font=EBG(42);const t=wrap(m,tx`« ${mot} »`,640,2);if(t.at(-1).endsWith('…'))t[t.length-1]=court(m,t.at(-1),600)+tx(' »');return papier(1.7,I.carton,600,1690,Math.max(...t.map(q=>m.measureText(q).width))+130,t.length*52+76,-2,x=>t.forEach((q,i)=>ecrit(x,q,0,(i-(t.length-1)/2)*52+13,EBG(42))))})():null]))}
  /* 8. le plus gros livre, avec sa tranche */
  if(gros&&gros!==rapide&&(gros!==coeur||fin.length>5))ajoute('pave',4.4,tx`Mon plus gros pavé : ${gros.title}, ${num(gros.pages)} pages`,[[760,560,640,6]],[papier(.25,I.feuille,540,1330,930,600,-1,x=>{ligne(x,tx('Mon plus gros pavé'),0,-70,46,780,ROUGE,z=>FIG(z,600));ligne(x,tx`${num(gros.pages)} pages`,0,60,130,780);ligne(x,gros.title,0,140,54,780);ligne(x,gros.author,0,200,40,780,GRIS,FIG)}),
    o(.7,'pose',540,720,800,960,x=>at(x,540,720,3,()=>{for(let i=16;i>0;i--){x.fillStyle=i===16?ROUGE:i%2?'#efe3d0':'#d3c0a4';x.fillRect(-240+i*3.4,-365+i*2.4,490,735)}livre(x,gros,ph(gros),-10,0,490,0)}))]);
  /* 9. les badges gagnés pendant la période */
  const G=gagnes.filter(b=>b.im).slice(0,9);if(G.length){const c=G.length<2?1:G.length<5?2:3,rg=Math.ceil(G.length/c),w=c===1?440:c===2?290:215,px=c===2?390:285,py=c===1?0:c===2?440:360,y0=1000-(rg-1)*py/2-(c===1?0:24);ajoute('badges',4+G.length*.2,tx`Mes badges : ${G.map(b=>b.nom).join(', ')}`,[[260,620,600,-6],[830,1430,600,6]],
    [titre(.15,I,tx(gagnes.length>1?'Mes badges':'Mon badge'),y0-w/2-170),G.map((b,i)=>{const j=Math.floor(i/c),n=Math.min(c,G.length-j*c);return sceauBadge(.5+i*.16,b,540+(i%c-(n-1)/2)*px,y0+j*py,w,(i*37%9)-4,I)}),gagnes.length>G.length?papier(2,I.carton,540,1640,420,120,1,x=>ligne(x,tx`et ${num(gagnes.length-G.length)} de plus`,0,14,46,330,ROUGE)):null])}
  /* 10. les prochaines lectures */
  if(avenir.length){const l=avenir.slice(0,3),n=avenir.length,w=l.length<2?460:l.length<3?380:330;ajoute('avenir',4.4,tx`Mes prochaines lectures : ${l.map(b=>b.title).join(', ')}`,[[800,1330,620,6]],[titre(.15,I,tx('Ma pile à lire'),420),
    l.map((b,i)=>{const q=i-(l.length-1)/2;return lePoser(.5+i*.2,b,ph(b),540+q*300,880+Math.abs(q)*40,w,q*8)}),papier(1.2,I.feuille,540,1420,720,330,1.5,x=>{ligne(x,num(n),0,30,190,560,ROUGE);ligne(x,n>1?tx('livres m’attendent encore'):tx('livre m’attend encore'),0,100,46,600,NOIR,FIG)})])}
  /* 11. les livres sortent de l'enveloppe */
  if(douze.length){const P=places(douze.length,r),dy=-130,env=(n,ty,c)=>o(ty,'monte',540,1390+dy,1040,1080,x=>pose(x,I[n],540,1390+dy,930,-1.5,n==='enveloppe-fond'?34:20,n==='enveloppe-fond'?14:-4,c));
    ajoute('lectures',5+douze.length*.1,f.list.map(b=>b.title).join(', '),[[830,560,560,6]],[titre(.15,I,f.an?tx`Mes livres de ${k}`:tx`Mes livres ${tx.de(mois)}`,430),env('enveloppe-fond',.4,'#1a050850'),
      P.map((q,i)=>({...lePoser(.85+i*Math.min(.13,1/P.length),douze[i],ph(douze[i]),q.X,q.Y+dy,q.w,q.d),k:'monte'})),{...env('enveloppe-poche',.4,'#3a0a1240'),avec:.4},o(1.4+Math.min(1,P.length*.13),'pose',548,1690+dy,260,260,x=>pose(x,I.cire,548,1690+dy,200,4,16,9,'#2a060c80'))])}
  /* 12. toutes les couvertures et leurs étoiles */
  const N=Math.min(12,fin.length);if(N>1){const rangs=[[1],[2],[3],[2,2],[3,2],[3,3],[4,3],[4,4],[3,3,3],[4,3,3],[4,4,3],[4,4,4]][N-1],c=rangs[0],e=26,w=Math.min(N<3?380:330,(850-e*(c-1))/c,(1010/rangs.length-34)/1.76),pas=w*1.76+34,G=pas*rangs.length,HF=G+410,T=960-HF/2,grand=fin.length>12?tx('Mes 12 livres les mieux notés'):tx('Mes étoiles'),l=[];let i=0;
    rangs.forEach((n,j)=>{for(let q=0;q<n;q++,i++){const b=fin[i],X=540+(q-(n-1)/2)*(w+e),Y=T+205+pas*j+w*.75,d=(r()-.5)*3,z=w*.083,u=.4+i*Math.min(.16,1.3/N);l.push(lePoser(u,b,ph(b),X,Y,w,d));if(b.rating>0)l.push(o(u+.35,'etoile',X,Y+w*.75+z+22,w*1.1,z*3,x=>{for(let a=0;a<5;a++)etoile(x,X+(a-2)*z*2.25,Y+w*.75+z+22,z,b.rating-a>=1?1:b.rating-a>=.5?.5:0)}))}});
    ajoute('etoiles',4,grand+(tx.code==='fr'?' : ':': ')+fin.slice(0,N).map(b=>b.title+(b.rating>0?', '+(tx.un(b.rating)?tx`${num(b.rating)} étoile`:tx`${num(b.rating)} étoiles`):'')).join('. '),[[820,300,560,6],[260,1620,560,-5]],[papier(.1,I.feuille,540,960,980,HF,-.5,x=>ligne(x,grand,0,-HF/2+145,88,820,ROUGE)),l,o(1.6,'tampon',540,T+HF-105,300,200,x=>pose(x,I.tampon,540,T+HF-105,200,-4,0,0,'transparent'))])}
  const D={I,s,an:f.an,pages:L,suite:f.suite,small,grand:f.an?big:cap(mois),k};
  D.images=L.map(p=>()=>image(p));D.dits=L.map(p=>p.dit);
  return D};
/* une page entière, en image à partager */
const image=p=>jpeg([p.encre,...p.objets.map(q=>x=>{x.save();if(q.k==='tampon')x.globalCompositeOperation='multiply';q.f(x);x.restore()})]);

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
  const ob=(t,k,f,X,Y,w,h)=>o(t,k,X+w/2,Y+h/2,w,h,f),ry=ty+h0-z+172;
  const objets=[ob(.3,'pose',x=>livre(x,b,photo,316,Y-60,400,-3.5),36,Y-430,560,740)],infos=[t,bas].filter(Boolean);
  if(infos.length)objets.push(ob(.65,'pose',x=>at(x,778,Y-190,3,()=>{const w=390,h=infos.length>1?400:250;shadow(x,22,9,'#1a050866');x.drawImage(I.carte,-w/2,-h/2,w,h);flatten(x);x.textAlign='center';infos.forEach(([v,a,c],i)=>{const y=infos.length>1?(i?105:-85):c?-10:10;x.fillStyle='#fffaf3';const s=typeof v==='number'?num(v)+' '+a:v+' '+a;fit(x,s,284,84,EBG);x.fillText(s,0,y);if(c){x.fillStyle='#f0e4d8';x.font='600 30px Figtree';x.fillText(court(x,c,300),0,y+48)}});if(infos.length>1){x.fillStyle='#f0e4d866';x.fillRect(-60,8,120,2)}}),540,Y-460,480,540));
  if(b.rating>0)for(let i=0;i<5;i++)objets.push(ob(.9+i*.12,'etoile',x=>etoile(x,602+i*84,Y+(genre?112:150),32,b.rating-i>=1?1:b.rating-i>=.5?.5:0),558+i*84,Y+(genre?68:106),88,88));
  if(genre)objets.push(ob(1.1,'pose',x=>at(x,768,Y+(b.rating>0?208:150),-2,()=>{fit(x,genre,350,32,z=>`600 ${z}px Figtree`);const g=court(x,genre,350),w=Math.max(200,x.measureText(g).width+72);shadow(x,12,5,'#1a050840');x.drawImage(I.carton,-w/2,-40,w,80);flatten(x);x.textAlign='center';x.fillStyle=ROUGE;x.fillText(g,0,11)}),540,Y+80,460,200));
  if(hR+hC)objets.push(ob(1.2,'apparait',x=>{x.textAlign='left';x.fillStyle=NOIR;x.font=`500 45px ${SERIF}`;R.forEach((q,i)=>x.fillText(q,110,ry+i*57));if(C.length){const y=ry+hR+(R.length?34:0);x.fillStyle=ROUGE;x.fillRect(110,y-36,6,hC-(R.length?34:0)-4);x.font='600 32px Figtree';x.fillText(tx('Mon commentaire'),140,y-6);x.fillStyle=NOIR;x.font=`500 45px ${SERIF}`;C.forEach((q,i)=>x.fillText(q,140,y+56+i*57))}},90,ry-50,900,hR+hC+30));
  return{id:'livre',objets,duree:hR+hC?Math.min(12,3+[...R,...C].join(' ').length/40):3.6,
    encre:x=>{x.drawImage(I.fond,0,0,W,H);pose(x,I.page,820,Math.max(200,Y-330),560,6,22,9,'#3a0a1240');at(x,540,Y+HF/2,.7,()=>{shadow(x,34,14,'#3a0a1259');feuille(x,I.feuille,1000,HF);flatten(x)});x.save();x.textAlign='left';x.fillStyle=ROUGE;x.font=`600 ${z}px ${SERIF}`;l.forEach((q,i)=>x.fillText(q,108,ty+i*z*.98));x.fillStyle=GRIS;x.font=`500 42px ${SERIF}`;x.fillText(court(x,b.author,860),110,ty+h0-z+62);if(hR+hC){x.fillStyle=ROUGE;x.fillRect(110,ty+h0-z+100,860,3)}x.restore()},
    dit:[b.title,b.author,b.rating?tx`${num(b.rating)} étoiles sur 5`:'',t?.join(' '),bas?.join(' '),genre,R.join(' '),C.length?tx`Mon commentaire : ${C.join(' ')}`:''].filter(Boolean).join('. ')}};

/* ---------- l'animation : on s'approche de l'étagère, le livre du bilan glisse, tombe et s'ouvre sur la première page. Ensuite les pages se tournent. Un toucher à droite (ou un glissé) avance, à gauche recule, le doigt posé met en pause. Un toucher pendant l'arrivée du livre va droit à la première page ---------- */
const Q=.75,calme=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const borne=v=>Math.min(1,Math.max(0,v)),doux=v=>v<.5?4*v**3:1-(2-2*v)**3/2,sort=v=>1-(1-v)**3,rebond=v=>1+2.3*(v-1)**3+1.3*(v-1)**2,entre=(a,b,v)=>a+(b-a)*v;
const calque=(d,X,Y,w,h,q=Q)=>{const c=document.createElement('canvas');c.width=Math.ceil(w*q);c.height=Math.ceil(h*q);const x=c.getContext('2d');x.scale(q,q);x.translate(-X,-Y);d(x);return{c,X,Y,w,h,q}};
const montre=(x,l,{dx=0,dy=0,z=1,r=0,a=1}={})=>{if(a<=0||z<=0)return;const cx=l.X+l.w/2,cy=l.Y+l.h/2;x.save();x.globalAlpha=a;x.translate(cx+dx,cy+dy);x.rotate(r*Math.PI/180);x.scale(z,z);x.drawImage(l.c,-l.w/2,-l.h/2,l.w,l.h);x.restore()};
/* une page prête à filmer : le fond, et un calque par objet */
const prepare=p=>({...p,base:calque(p.encre,0,0,W,H),calques:p.objets.map(q=>({...q,l:calque(q.f,q.X,q.Y,q.w,q.h)}))});
const fini=p=>Math.max(0,...p.objets.map(q=>q.t))+.7;
const peintPage=(x,L,t)=>{montre(x,L.base);L.calques.forEach((q,i)=>{const p=borne((t-q.t)/(q.k==='monte'?.7:.42));if(p<=0)return;const s=sort(p),c=i%2?1:-1;
  if(q.k==='tampon'){x.globalCompositeOperation='multiply';montre(x,q.l,{z:1.7-.7*p*p,a:p});x.globalCompositeOperation='source-over'}
  else if(q.k==='apparait')montre(x,q.l,{a:p});else if(q.k==='etoile')montre(x,q.l,{z:rebond(p),a:Math.min(1,p*2)});
  else if(q.k==='monte')montre(x,q.l,{dy:(1-s)*240,a:Math.min(1,p*3)});else montre(x,q.l,{z:1+.3*(1-s),a:Math.min(1,p*2),r:(1-s)*7*c})})};
/* une feuille (ou une couverture) qui tourne autour de son bord gauche : on la découpe en bandes, chacune à son angle et à sa hauteur. e : 0 à droite, 1 à gauche */
const tourne=(x,recto,verso,e,souple)=>{const n=76,pli=recto.X,LX=recto.w,ds=LX/n,cy=recto.Y+recto.h/2,q0=recto.q;let X=0,Z=0;const l=[];for(let i=0;i<n;i++){const s=(i+.5)/n,a=borne(e+(souple?Math.sin(Math.PI*e)*.26*(s-.35):0))*Math.PI,x0=X,z0=Z;X+=Math.cos(a)*ds;Z+=Math.sin(a)*ds;l.push([x0,z0,X,Z,a,i])}
  const k=Z=>1+Z*.00024,px=(X,Z)=>540+(pli+X-540)*k(Z);x.save();
  /* l'ombre de la feuille sur la page du dessous */
  const o=Math.sin(Math.PI*e);if(o>.02&&e<.6){const b=pli+Math.max(200,X+220),g=x.createLinearGradient(pli,0,b,0);g.addColorStop(0,`rgba(30,8,4,${.4*o})`);g.addColorStop(1,'rgba(30,8,4,0)');x.fillStyle=g;x.fillRect(pli,recto.Y,LX,recto.h)}
  for(const[x0,z0,x1,z1,a,i]of l){const A=px(x0,z0),B=px(x1,z1),K=k((z0+z1)/2),face=B>=A,q=face?recto:verso,d=Math.abs(B-A);if(d<.15||Math.max(A,B)<-20||Math.min(A,B)>W+20)continue;const sx=(face?i:n-1-i)*ds*q0,g=Math.floor(Math.min(A,B)*Q)/Q,L=Math.ceil(Math.max(A,B)*Q)/Q-g;
    x.drawImage(q.c,sx,0,Math.max(.5,Math.min(ds*q0,q.c.width-sx)),q.c.height,g,cy-q.h/2*K,L,q.h*K);x.fillStyle=`rgba(30,8,4,${(face?.34:.24)*Math.sin(a)})`;x.fillRect(g,cy-q.h/2*K,L,q.h*K)}x.restore()};

/* ---------- le livre du bilan : reliure rouge, une étiquette de papier, le logo ---------- */
const LV={X:190,Y:430,w:700,h:1060},TRANCHE=.24;/* épaisseur sur hauteur */
const logoClair=async()=>{const i=new Image;i.src='logo.webp';await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);x.globalCompositeOperation='source-in';x.fillStyle='#f0e4d8';x.fillRect(0,0,c.width,c.height);return c};
const toile=(x,X,Y,w,h,I)=>{x.fillStyle=ROUGE;x.fillRect(X,Y,w,h);x.save();x.globalAlpha=.55;x.drawImage(I.carte,60,60,290,380,X,Y,w,h);x.restore()};
/* un titre en deux lignes à peu près égales */
const lines2=(x,t)=>{const w=t.split(' ');let b=[t],m=1e9;for(let i=1;i<w.length;i++){const l=[w.slice(0,i).join(' '),w.slice(i).join(' ')],v=Math.max(...l.map(q=>x.measureText(q).width));if(v<m){m=v;b=l}}return b};
const livreBilan=async(k,I)=>{const[small,big]=title(k),an=k.length===4,mot=an?big:cap(fmt(k+'-01',{month:'long'})),logo=await logoClair().catch(()=>null);
  const plat=calque(x=>{x.save();x.beginPath();x.roundRect(LV.X,LV.Y,LV.w,LV.h,[4,16,16,4]);x.clip();toile(x,LV.X,LV.Y,LV.w,LV.h,I);at(x,540,LV.Y+400,0,()=>{shadow(x,8,4,'#1a050866');feuille(x,I.feuille,540,430);flatten(x);ligne(x,small,0,-70,48,430,NOIR);ligne(x,mot,0,an?100:80,an?190:130,430,ROUGE)});if(logo)x.drawImage(logo,430,LV.Y+800,220,220*logo.height/logo.width);
    const g=x.createLinearGradient(LV.X,0,LV.X+LV.w,0);for(const[p,c]of[[0,'#0007'],[.02,'#fff2'],[.05,'#0006'],[.075,'#fff1'],[.12,'#0000'],[1,'#0003']])g.addColorStop(p,c);x.fillStyle=g;x.fillRect(LV.X,LV.Y,LV.w,LV.h);x.restore()},LV.X,LV.Y,LV.w,LV.h,1);
  /* le dos : le logo, le titre, et la date sur un bout de papier collé */
  const e=LV.h*TRANCHE,dos=calque(x=>{toile(x,0,0,e,LV.h,I);x.fillStyle='#e6cfae';for(const y of[44,54,LV.h-54,LV.h-44])x.fillRect(0,y,e,3);if(logo)x.drawImage(logo,e*.16,92,e*.68,e*.68*logo.height/logo.width);
    at(x,e/2,LV.h*.47,-90,()=>{x.font=EBG(98);const l=lines2(x,small),z=fit(x,l.reduce((a,b)=>x.measureText(a).width>x.measureText(b).width?a:b),LV.h*.5,98,EBG);l.forEach((q,i)=>ecrit(x,q,0,(i-(l.length-1)/2)*z*1.02+z*.3,EBG(z),'#f6ead9'))});
    at(x,e/2,LV.h*.845,-1.5,()=>{const h=an?116:150;shadow(x,6,3,'#1a050866');x.drawImage(I.feuille,120,120,600,340,-e*.39,-h/2,e*.78,h);flatten(x);if(an)ligne(x,mot,0,28,86,e*.66,ROUGE);else{ligne(x,mot,0,4,60,e*.66,ROUGE);ligne(x,k.slice(0,4),0,50,42,e*.6,ROUGE)}});
    /* dos arrondi : ombre sur les bords, reflet, et le creux de la charnière */
    const g=x.createLinearGradient(0,0,e,0);for(const[p,c]of[[0,'#000b'],[.05,'#0006'],[.09,'#fff1'],[.13,'#0003'],[.34,'#ffffff30'],[.55,'#fff0'],[.85,'#0004'],[.91,'#fff1'],[.95,'#0006'],[1,'#000b']])g.addColorStop(p,c);x.fillStyle=g;x.fillRect(0,0,e,LV.h);const v=x.createLinearGradient(0,0,0,LV.h);for(const[p,c]of[[0,'#fff4'],[.008,'#0003'],[.03,'#0000'],[.97,'#0000'],[1,'#0008']])v.addColorStop(p,c);x.fillStyle=v;x.fillRect(0,0,e,LV.h)},0,0,e,LV.h,1);
  const garde=calque(x=>{toile(x,LV.X,LV.Y,LV.w,LV.h,I);x.drawImage(I.carton,25,18,300,135,LV.X+14,LV.Y+14,LV.w-20,LV.h-28)},LV.X,LV.Y,LV.w,LV.h,1);
  return{plat,dos,garde}};
/* le livre debout ou en train de se retourner. v : 0 on voit le dos, 1 on voit le plat */
const peintLivre=(x,V,cx,cy,h,v,deg,omb)=>at(x,cx,cy,deg,()=>{const a=v*Math.PI/2,e=h*TRANCHE*Math.cos(a),w=h*LV.w/LV.h*Math.sin(a),X=-(e+w)/2;if(omb){shadow(x,30+omb*50,10+omb*70,`rgba(26,5,8,${.55-omb*.25})`);x.fillStyle=ROUGE;x.fillRect(X+2,-h/2+2,e+w-4,h-4);flatten(x)}
  if(e>.5){x.drawImage(V.dos.c,X,-h/2,e,h);x.fillStyle=`rgba(20,4,6,${.5*v})`;x.fillRect(X,-h/2,e,h)}if(w>.5){x.drawImage(V.plat.c,X+e,-h/2,w,h);x.fillStyle=`rgba(20,4,6,${.45*(1-v)})`;x.fillRect(X+e,-h/2,w,h)}});

/* ---------- l'étagère de la personne, avec le livre du bilan glissé dedans ---------- */
const Z0=1.65;/* le dessin est plus grand que l'écran, pour rester net quand on s'approche */
const dessin=u=>{const i=new Image;i.src=u;return i.decode().then(()=>i)};
const rayon=async()=>{const R=coin.tableau(),u=W/390,HT=W*R.haut/3.9,[haut,...rg]=await Promise.all([R.style+'-haut',...Array.from({length:R.rangs},(_,i)=>R.style+'-rang'+(i+1))].map(n=>dessin('etageres/'+n+'.webp'))),visibles=R.poses.filter(p=>HT+p.y*u<H);
  const objets=await Promise.all(visibles.filter(p=>!p.bilan).map(async p=>{try{if(p.d)return{p,m:await dessin(`etageres/d-${p.d}.webp`)};if(p.p==='f')return{p,m:await after(cover(p.b),2500).catch(()=>null)};const[w,h]=p.p==='c'?[p.h,p.w]:[p.w,p.h];
      /* la vraie tranche, comme dans la bibliothèque. Si elle tarde : une tranche tirée de la couverture, et la vraie est posée dès qu'elle arrive */
      let vite=null,tard=false;const q={p},vraie=TR.image(p.b,w,h,u*Z0,c=>{vite=c});vraie.then(m=>{if(m&&tard){q.m=m;q.pose?.()}}).catch(()=>{});q.m=await after(vraie,4000).catch(()=>null);if(!q.m){tard=true;q.m=vite??TR.plain(p.b,w,h,u*Z0)}return q}catch(e){console.warn(e);return null}}));
  const pose1=(x,{p,m})=>{const X=p.x*u,Y=HT+p.y*u,w=p.w*u,h=p.h*u;if(p.p==='f')return livre(x,p.b,m,X+w/2,Y+h/2,w,0);shadow(x,p.d?9:12,p.d?5:3,'#0009');
    if(p.d){const k=Math.min(w/m.width,h/m.height);x.drawImage(m,X+(w-m.width*k)/2,Y+h-m.height*k,m.width*k,m.height*k)}else if(p.p==='c')at(x,X+w/2,Y+h/2,/^(anglais|english)/i.test(p.b.lang||'')?-90:90,()=>x.drawImage(m,-h/2,-w/2,h,w));else x.drawImage(m,X,Y,w,h);flatten(x)};
  const mur=calque(x=>{x.imageSmoothingQuality='high';x.fillStyle=R.sombre?'#17110f':'#efe6dc';x.fillRect(0,0,W,H);for(let i=0,y=HT;y<H;i++,y+=168*u)x.drawImage(rg[i%rg.length],0,y-1,W,168*u+1);x.drawImage(haut,0,0,W,HT);
    for(const q of objets)if(q){pose1(x,q);q.pose=()=>pose1(x,q)}},0,0,W,H,Z0);
  const b=R.poses.find(p=>p.bilan);return{mur,b:{x:(b.x+b.w/2)*u,y:HT+(b.y+b.h/2)*u,h:b.h*u}}};
/* la table où le livre atterrit */
const laTable=I=>calque(x=>{x.drawImage(I.carton,30,22,290,120,0,0,W,H);x.fillStyle='#e9d8c6';x.globalAlpha=.72;x.fillRect(0,0,W,H);x.globalAlpha=1;pose(x,I.page,900,250,560,14,24,10,'#3a0a1233');pose(x,I.page,140,1700,600,-12,24,10,'#3a0a1233');const g=x.createRadialGradient(540,900,500,540,960,1250);g.addColorStop(0,'#3a0a1200');g.addColorStop(1,'#3a0a1238');x.fillStyle=g;x.fillRect(0,0,W,H)},0,0,W,H);
/* les moments de l'arrivée, en secondes */
const T={approche:[.5,2.1],glisse:[2.05,2.6],tombe:[2.55,3.45],pose:[3.45,3.8],ouvre:[4,5.05],entre:[4.6,5.6],fin:5.6};
const arrivee=(x,t,E,page)=>{const p=k=>borne((t-T[k][0])/(T[k][1]-T[k][0])),{mur,b}=E.rayon,V=E.livre,za=2.05,a=doux(p('approche')),z=Math.exp(Math.log(za)*a),bord=(v,m)=>Math.min(m-m/2/z,Math.max(m/2/z,v)),cx=bord(entre(540,b.x,a),W),cy=bord(entre(960,b.y,a),H),ex=(v)=>540+(v-cx)*z,ey=v=>960+(v-cy)*z;
  const f=p('tombe'),chute=f*f,by=H*(1-sort(borne(f*1.15)));/* le haut de la table */
  if(f<1){x.save();x.translate(0,by-H);x.translate(540,960);x.scale(z,z);x.translate(-cx,-cy);montre(x,mur);x.restore();if(p('glisse')>0){const g=p('glisse'),h=b.h*z;x.save();x.translate(0,by-H);const v=x.createLinearGradient(0,ey(b.y)-h/2,0,ey(b.y)+h/2);v.addColorStop(0,'rgba(30,10,6,0)');v.addColorStop(.35,`rgba(30,10,6,${.28*g})`);v.addColorStop(1,`rgba(30,10,6,${.6*g})`);x.fillStyle=v;x.fillRect(ex(b.x)-h*TRANCHE/2,ey(b.y)-h/2,h*TRANCHE,h);x.restore()}}
  if(f>0){if(by>2){const g=x.createLinearGradient(0,by-70,0,by);g.addColorStop(0,'#1a050800');g.addColorStop(1,'#1a050855');x.fillStyle=g;x.fillRect(0,by-70,W,70)}montre(x,E.table,{dy:by})}
  if(t<T.pose[1]){const g=sort(p('glisse')),h0=b.h*z*(1+.14*g),q=p('pose'),saut=q>0?Math.sin(q*Math.PI)*.035*(1-q):0,h=f<=0?h0:f<1?entre(h0,LV.h*1.16,Math.min(1,f*1.6))-(f>.625?LV.h*.16*((f-.625)/.375)**2:0):LV.h*(1+saut);
    const Y=f<=0?ey(b.y)+g*h0*.03:entre(ey(b.y)+h0*.03,960,f)+Math.sin(f*Math.PI)*150,X=entre(ex(b.x),540,sort(f)),deg=f<=0?Math.sin(g*Math.PI*3)*2.2*(1-g)+g*5:entre(5,0,f)-Math.sin(f*Math.PI)*17+Math.sin(q*Math.PI*2)*1.2*(1-q);
    peintLivre(x,V,X,Y,h,f<=0?g*.12:entre(.12,1,sort(borne(f*1.2))),deg,f>=1?.05+saut*4:t<T.glisse[0]?.02:.25+.75*Math.sin(Math.min(1,f*1.1)*Math.PI))}
  else{const v=doux(p('entre')),e=doux(p('ouvre')),k=LV.w/W,zz=1+v*(1/k-1),HP=entre(LV.h-24,H*k,v);x.save();x.translate(540,960);x.scale(zz,zz);x.translate(-540,-960);
    shadow(x,38,16,'#1a050870');x.fillStyle=ROUGE;x.beginPath();x.roundRect(LV.X,LV.Y,LV.w,LV.h,[4,16,16,4]);x.fill();flatten(x);
    if(page&&e>0){x.save();x.beginPath();x.rect(LV.X,960-HP/2,LV.w-14*(1-v),HP);x.clip();x.translate(540,960);x.scale(k,k);x.translate(-540,-960);peintPage(x,page,99);x.restore();const g=x.createLinearGradient(LV.X,0,LV.X+90,0);g.addColorStop(0,`rgba(40,14,8,${.5*(1-v)})`);g.addColorStop(1,'rgba(40,14,8,0)');x.fillStyle=g;x.fillRect(LV.X,960-HP/2,90,HP)}
    if(e<1||v<1)tourne(x,V.plat,V.garde,e);x.restore()}};
let film=null;
/* quoi : tout le bilan, ou seulement les pages livre par livre */
const joue=(k,s,attente,quoi='tout')=>{film?.fin();const d=document.createElement('dialog');d.className='film';d.setAttribute('aria-label',tx('Ton wrap s’ouvre'));d.innerHTML=`<canvas width="${W*Q}" height="${H*Q}" aria-hidden="true"></canvas><p class="film-bas"><span></span><button data-f-fin>${tx`Passer`}</button><button data-f-part hidden disabled>${tx`Partager`}</button></p><p class="film-dit" role="status"></p>`;document.body.append(d);d.showModal();
  const c=d.querySelector('canvas'),x=c.getContext('2d'),compte=d.querySelector('.film-bas span'),dit=d.querySelector('.film-dit'),bPart=d.querySelector('[data-f-part]'),bFin=d.querySelector('[data-f-fin]'),direct=quoi!=='tout'||calme();
  let vivant=true,D=null,E=null,dernier=performance.now(),ta=direct?1e9:0,n=-1,L=null,tl=0,tr=null,pause=false,attend=false,liste=[];const pages=new Map(),photos=new Map();
  const fin=()=>{if(!vivant)return;vivant=false;film=null;pages.clear();photos.clear();d.classList.add('part');setTimeout(()=>{d.close();d.remove()},calme()?0:320)};film={fin};const rate=e=>{console.error(e);fin()};
  const prete=i=>{if(i<0||!liste[i])return null;if(!pages.has(i))pages.set(i,new Promise(ok=>setTimeout(ok,0)).then(()=>liste[i].b?pageLivre(liste[i],D.I):liste[i]).then(prepare));return pages.get(i)};
  const entiere=p=>calque(x=>peintPage(x,p,99),0,0,W,H);
  /* l'image de la page affichée se prépare toute seule : quand on touche « Partager », l'iPhone veut le fichier tout de suite */
  const photo=(i,q)=>{bPart.disabled=!photos.get(i);if(photos.has(i))return;photos.set(i,null);setTimeout(()=>{if(!vivant||n!==i){photos.delete(i);return}image(q).then(b=>{photos.set(i,b);if(n===i)bPart.disabled=false}).catch(e=>{console.warn(e);photos.delete(i)})},950)};
  const arrive=(i,q,t)=>{n=i;L=q;tl=calme()?99:t;compte.textContent=(i+1)+' / '+liste.length;dit.textContent=q.dit;bPart.hidden=false;bFin.textContent=i===liste.length-1?tx('Terminer'):tx('Passer');for(const j of pages.keys())if(Math.abs(j-i)>2)pages.delete(j);for(const j of photos.keys())if(Math.abs(j-i)>2)photos.delete(j);photo(i,q);prete(i+1)?.catch(()=>{});prete(i-1)?.catch(()=>{})};
  const va=async i=>{if(attend||tr||!vivant||!liste.length)return;if(i>=liste.length)return fin();if(i<0){tl=0;return}attend=true;const patience=setTimeout(()=>{compte.textContent='…'},400);
    try{const q=await prete(i);if(!vivant)return;const vieux=L,de=n;attend=false;if(calme()||de<0)return arrive(i,q,99);
      if(i>de){tr={t:0,d:.85,e:v=>v,recto:entiere(vieux)};arrive(i,q,-.5)}else{tr={t:0,d:.85,e:v=>1-v,recto:entiere(q),sous:vieux,apres:()=>{tl=fini(q)}};arrive(i,q,-9)}}catch(e){rate(e)}finally{clearTimeout(patience);attend=false}};
  /* un toucher, un glissé ou les flèches */
  const avance=()=>{if(n<0){if(E)ta=Math.max(ta,T.fin)}else va(n+1)};
  let touche=0,ox=0,glisse=0;bFin.addEventListener('click',fin);bPart.addEventListener('click',()=>{const b=photos.get(n);if(b)partage([[b,n]])});c.addEventListener('pointerdown',e=>{touche=performance.now();ox=e.clientX;pause=true});for(const q of['pointerup','pointercancel','pointerleave'])d.addEventListener(q,()=>{pause=false});c.addEventListener('contextmenu',e=>e.preventDefault());
  c.addEventListener('pointerup',e=>{const v=e.clientX-ox;glisse=0;if(Math.abs(v)>42){glisse=performance.now();v<0?avance():n>=0&&va(n-1)}});
  c.addEventListener('click',e=>{if(performance.now()-glisse<350||performance.now()-touche>450)return;const q=c.getBoundingClientRect();n>=0&&e.clientX-q.left<q.width*.33?va(n-1):avance()});
  d.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key===' '&&e.target===d)avance();if(e.key==='ArrowLeft'&&n>0)va(n-1)});d.addEventListener('cancel',e=>{e.preventDefault();fin()});
  let premiere=null;
  const image1=now=>{if(!vivant)return;requestAnimationFrame(image1);const pas=Math.min(.1,(now-dernier)/1000);dernier=now;x.setTransform(Q,0,0,Q,0,0);x.imageSmoothingQuality='high';
    if(n<0){if(!E||!E.rayon&&!premiere){x.fillStyle='#e9d8c6';x.fillRect(0,0,W,H);return}
      /* le livre attend que la première page soit prête avant de glisser */
      ta=E.rayon?Math.min(ta+(pause?0:pas),premiere?1e9:T.glisse[0]):1e9;if(ta>=T.fin&&premiere)arrive(0,premiere,direct&&!calme()?0:99),tl=direct?tl:fini(premiere)-1.2;else return arrivee(x,Math.min(ta,T.fin),E,premiere)}
    if(!pause||tl<0)tl+=pas;
    const p=tr?borne((tr.t+=pas)/tr.d):1;if(tr){if(tr.sous)peintPage(x,tr.sous,99);else peintPage(x,L,tl);tourne(x,tr.recto,E.envers,tr.e(doux(p)),true);if(p>=1){tr.apres?.();tr=null}}else peintPage(x,L,tl);
    const N=liste.length,seul=N>24,g=8,w=seul?W-80:(W-80-g*(N-1))/N,plein=calme()?1:borne(tl/L.duree);x.fillStyle=s==='beige'?ROUGE:'#fffaf3';for(let i=0;i<(seul?1:N);i++){const v=seul?(n+plein)/N:i<n?1:i>n?0:plein,X=40+i*(w+g);x.globalAlpha=.28;x.fillRect(X,40,w,7);x.globalAlpha=1;x.fillRect(X,40,w*v,7)}
    if(tl>L.duree&&!pause&&!tr&&n<N-1&&!calme()&&!document.hidden)va(n+1)};
  requestAnimationFrame(image1);
  /* l'étagère s'affiche dès qu'elle est prête, même si les pages ne le sont pas encore */
  const debut=(async()=>{const I=await images(s);await Promise.all([EBG(90),FIG(32)].map(t=>document.fonts.load(t).catch(()=>{})));const envers=calque(x=>{x.drawImage(I.carton,30,22,290,120,0,0,W,H)},0,0,W,H);if(direct)return{envers};const[r,l]=await Promise.all([rayon(),livreBilan(k,I)]);return{envers,rayon:r,livre:l,table:laTable(I)}})();
  debut.then(q=>{E=q}).catch(e=>{/* sans étagère, on ouvre directement la première page */console.warn(e);ta=1e9;E={envers:calque(x=>{x.fillStyle='#ead9c8';x.fillRect(0,0,W,H)},0,0,W,H)}});
  attente.then(q=>{if(!vivant)return;D=q;liste=quoi==='tout'?[...D.pages]:D.suite;if(quoi==='tout'&&D.suite.length<9){const i=liste.findIndex(p=>['avenir','lectures'].includes(p.id));liste.splice(i<0?liste.length:i,0,...D.suite)}
    prete(0).then(q=>{premiere=q}).catch(rate);
    /* les résumés arrivent pendant les premières pages, trois à la fois */
    const file=D.suite.map(q=>q.b);for(let i=0;i<3;i++)(async()=>{while(vivant&&file.length)await resume(file.shift())})()}).catch(rate)};

/* ---------- la fiche ---------- */
let P=null,turn=0;
const open=k=>{const t=app.today();P={an:k.slice(0,4),mois:k.length===7?k:k===t.slice(0,4)?t.slice(0,7):k+'-12',k,s:P?.s??'beige'};sheet(true)};
const sheet=async anime=>{const me=++turn,f=facts(P.k),any=f.four.length>0;P.blobs=[];P.i=0;const y=dlg.open&&dlg.querySelector('.bilan')?dlg.scrollTop:0,sx=dlg.querySelector('.bilan-styles')?.scrollLeft??0;
  show(head(tx('Mon wrap'))+`<div class="bilan"><div class="seg">${[[P.an,tx`Année ${P.an}`],[P.mois,cap(fmt(P.mois+'-01',{month:'long',year:'numeric'}))]].map(([k,n])=>`<button data-b-k="${k}" aria-pressed="${k===P.k}">${n}</button>`).join('')}</div>
  <div class="bilan-vue">${any?`<p class="soft" role="status">${tx`Je prépare ton wrap…`}</p>`:`<p class="soft">${tx`Rien de noté sur cette période pour l’instant.`}</p>`}</div>
  ${any?`<p class="soft bilan-n" aria-live="polite"></p>`:''}
  <div class="chips bilan-styles" role="group" aria-label="${tx`Couleur du fond`}">${Object.entries(FOND).map(([k,s])=>`<button data-b-s="${k}" aria-pressed="${k===P.s}">${s.n}</button>`).join('')}</div>
  <button class="main" data-b-go disabled>${tx`Partager en story`}</button>${any?`<p class="soft" style="text-align:center;margin:-4px 0 0">${tx`Choisis Instagram, puis Story. Pour TikTok, enregistre l’image puis ajoute-la dans TikTok.`}</p><button class="quiet" data-b-tout disabled>${tx`Partager toutes les pages`}</button><button class="quiet" data-b-film disabled>${tx`Revoir l’animation`}</button>`:''}${f.suite.length?`<button class="quiet" data-b-livres disabled>${tx`Voir livre par livre`}</button>`:''}${club?.logged?`<button class="quiet" data-b-story disabled>${tx`Ajouter à ma story Reading Society`}</button>`:''}${any&&club?.on&&!app.prenom()?`<button class="link" data-c="modifier">${tx`Ajouter mon prénom sur le wrap`}</button>`:''}</div>`);dlg.scrollTop=y;dlg.querySelector('.bilan-styles').scrollLeft=sx;
  if(!any)return;const sc=scene(P.k,P.s);if(anime&&!calme())joue(P.k,P.s,sc);
  try{const D=await sc;if(me!==turn)return;P.D=D;const v=dlg.querySelector('.bilan-vue');if(!v)return;P.u?.forEach(u=>URL.revokeObjectURL(u));P.u=[];const N=D.images.length,im=[];
    const actif=()=>{const pret=!!P.blobs[P.i];dlg.querySelectorAll('[data-b-go],[data-b-story]').forEach(e=>e.disabled=!pret);const c=dlg.querySelector('.bilan-n');if(c)c.textContent=tx`Page ${P.i+1} sur ${N}`};
    /* on fait glisser d'une image à l'autre : celle du milieu est celle qu'on partage */
    const vise=()=>{const m=v.getBoundingClientRect(),c=m.left+m.width/2,l=im.map(i=>{const r=i.getBoundingClientRect();return Math.abs(r.left+r.width/2-c)});P.i=Math.max(0,l.indexOf(Math.min(...l)));im.forEach((i,n)=>i.classList.toggle('loin',n!==P.i));actif()};v.onscroll=vise;
    for(let n=0;n<N;n++){const b=await D.images[n]();if(me!==turn)return;P.blobs[n]=b;const u=URL.createObjectURL(b),i=new Image;P.u.push(u);i.alt=D.dits[n];i.src=u;await i.decode().catch(()=>{});if(me!==turn)return;im.push(i);if(!dlg.querySelector('.bilan-vue'))continue;if(n)v.append(i);else{v.replaceChildren(i);v.classList.toggle('deux',N>1);dlg.querySelectorAll('[data-b-film],[data-b-livres]').forEach(e=>e.disabled=false)}
      i.onclick=()=>i.scrollIntoView({behavior:calme()?'auto':'smooth',inline:'center',block:'nearest'});vise();await new Promise(k=>setTimeout(k,film?120:0))}
    const t=dlg.querySelector('[data-b-tout]');if(t)t.disabled=false}
  catch(e){console.error(e);if(me===turn&&dlg.querySelector('.bilan-vue'))dlg.querySelector('.bilan-vue').innerHTML=`<p class="soft">${tx`L’image n’a pas pu être préparée. Vérifie ta connexion, puis touche une couleur pour réessayer.`}</p>`}};
const share=(n=P.i)=>partage((n==='tout'?P.blobs.map((b,i)=>[b,i]):[[P.blobs[n],n]]).filter(q=>q[0]));
/* sur le web, on ne peut pas ouvrir une story directement : on passe par la feuille de partage du téléphone. Le titre vide est voulu : sans lui, Instagram peut ne proposer que les Reels */
const partage=async l=>{if(!l.length)return say(tx('Cette page se prépare encore. Réessaie dans un instant.'));const F=l.map(([b,i])=>new File([b],`mon-wrap-${P.k}-${String(i+1).padStart(2,'0')}.jpg`,{type:'image/jpeg'}));
  if(navigator.canShare?.({files:F})){try{await navigator.share({files:F,title:''})}catch(e){if(e.name!=='AbortError')say(tx('Le partage n’a pas abouti. Garde le doigt sur l’image pour l’enregistrer.'))}return}
  for(const f of F){const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),20000);if(F.length>1)await new Promise(k=>setTimeout(k,250))}say(F.length>1?tx('Images téléchargées'):tx('Image téléchargée'))};

document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.bilan)open(d.bilan);else if(d.bK){P.k=d.bK;sheet(true)}else if(d.bS){P.s=d.bS;sheet()}else if('bFilm'in d)joue(P.k,P.s,Promise.resolve(P.D));else if('bLivres'in d)joue(P.k,P.s,Promise.resolve(P.D),'livres');else if('bGo'in d)share();else if('bTout'in d)share('tout');else if('bStory'in d&&P.blobs[P.i]){const f=P.blobs[P.i];dlg.close();club.photo(f)}});
return{open,scene,button:(k,t)=>facts(k).four.length?`<button class="main" data-bilan="${k}" style="width:100%;margin-top:14px">${esc(t)}</button>`:''}};
