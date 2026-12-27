/* Bilan du mois ou de l'année : une image 1080 × 1920 à partager, dessinée sur l'appareil. L'image n'est pas envoyée en ligne et aucun livre n'est modifié. Seule recherche faite : le résumé de chaque livre, par titre et auteur, au catalogue de la BnF. */
globalThis.Bilan=(app,coin,club)=>{
const{$,show,head,dlg,say,num,cap,fmt,esc}=app,{TR}=coin.outils,W=1080,H=1920;
/* fonds en papier froissé et déchiré, aux couleurs de la charte : bilan/fond-….webp */
const FOND={beige:{n:tx('Beige')},rouge:{n:tx('Rouge')},noir:{n:tx('Noir')}},ROUGE='#5e0a12',SERIF='"EB Garamond"';
const after=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(Error('trop long')),ms))]);
const pics=new Map(),pic=n=>{if(!pics.has(n)){const i=new Image;i.src='bilan/'+n+'.webp';pics.set(n,i.decode().then(()=>i,e=>{pics.delete(n);throw e}))}return pics.get(n)};

/* ---------- les chiffres et les livres d'une période : « 2026 » ou « 2026-12 » ---------- */
const facts=k=>{const an=k.length===4,B=app.books(),fin=app.finished(k).sort((a,b)=>b.rating-a.rating||b.end.localeCompare(a.end)),months=an?Array.from({length:12},(_,i)=>k+'-'+String(i+1).padStart(2,'0')):[k];
  let days=0,run=0,best=0;const seen=new Map(),lus=new Map();for(const m of months){for(let d=1;d<=app.daysIn(m);d++){const s=app.sessions(m+'-'+String(d).padStart(2,'0'));if(s.length){days++;best=Math.max(best,++run);for(const id of new Set(s.map(x=>x.b)))lus.set(id,(lus.get(id)??0)+1);for(const x of s)seen.set(x.b,(seen.get(x.b)??0)+x.n)}else run=0}for(const x of app.loose(m))seen.set(x.b,(seen.get(x.b)??0)+x.n)}
  const pages=months.reduce((a,m)=>a+app.monthPages(m),0),others=[...seen].sort((a,b)=>b[1]-a[1]).map(([id])=>B[id]).filter(b=>b&&!fin.includes(b)),n={};for(const b of fin){const g=app.genre(b);if(g)n[g]=(n[g]??0)+1}
  /* les pages d'un livre importé ne sont pas dans le suivi : le mot « notées » le dit */
  const part=fin.some(b=>b.when?.imp||b.imp&&!seen.has(b.id)),au=new Set(fin.map(b=>app.plain(b.author)).filter(Boolean)).size;
  const four=[[fin.length,tx('livre fini'),tx('livres finis')],[pages,part?tx('page notée'):tx('page lue'),part?tx('pages notées'):tx('pages lues')],[days,tx('jour de lecture'),tx('jours de lecture')],[best>1?best:0,tx('jour de suite'),tx('jours de suite')],[au,tx('auteur lu'),tx('auteurs lus')],[others.length,tx('livre commencé'),tx('livres commencés')]].filter((x,i)=>x[0]>0||i===0&&pages+days>0).slice(0,4);
  return{an,fin,list:[...fin,...others],suite:[...fin.toSorted((a,b)=>a.end.localeCompare(b.end)),...others].map(b=>({b,jours:lus.get(b.id)??0})),four:four.map(([v,a,b])=>[num(v),tx.un(v)?a:b]),genre:tx(Object.entries(n).sort((a,b)=>b[1]-a[1])[0]?.[0]??'')}};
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
/* trait de stylo sous le livre préféré */
const souligne=(x,X,Y,w)=>{x.save();x.strokeStyle=ROUGE;x.lineWidth=4;x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(X-4,Y+2);x.quadraticCurveTo(X+w*.5,Y-5,X+w+10,Y-1);x.quadraticCurveTo(X+w*.6,Y+3,X+w*.3,Y+8);x.stroke();x.restore()};
/* places des couvertures : de une à douze, en éventail au-dessus de l'enveloppe */
const places=(n,r)=>{const w=n<2?330:n<3?300:n<4?272:n<6?236:n<9?206:182,rows=n<4?[n]:n<6?[n-2,2]:n<9?[4,n-4]:[4,4,n-8].filter(Boolean),out=[];
  rows.forEach((c,j)=>{const last=j===rows.length-1,Y=rows.length===1?1290:rows.length===2?[1160,1420][j]:[1100,1290,1475][j],span=Math.min(860-w*.55,(c-1)*w*(n<4?1.02:1.06)),mid=540+(j%2?14:-6);for(let i=0;i<c;i++){const q=c>1?i/(c-1)-.5:0;out.push({X:mid+q*span,Y:Y+Math.abs(q)*(last?52:30)+(r()-.5)*26,d:q*(n<4?17:16)+(r()-.5)*(n>1?17:8),w})}});return out};
/* le sceau de cire et ses deux pans de ruban */
const ruban=(x,cire)=>{for(const[d,l]of[[13,190],[-11,168]])at(x,548,1705,d,()=>{shadow(x,8,5,'#1a050859');const g=x.createLinearGradient(-19,0,19,0);for(const[p,c]of[[0,'#4a0710'],[.4,'#7c1420'],[1,'#4f0811']])g.addColorStop(p,c);x.fillStyle=g;x.beginPath();x.moveTo(-19,0);x.lineTo(19,0);x.lineTo(19,l);x.lineTo(0,l-20);x.lineTo(-19,l);x.fill()});
  pose(x,cire,548,1690,196,4,16,9,'#2a060c80')};
const jpeg=l=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');for(const d of l)d?.(x);return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('image')),'image/jpeg',.93))};
/* la scène : chaque élément du collage est une fonction qui le dessine à sa place. L'image finale les enchaîne, l'animation les bouge un par un */
const scene=async(k,s)=>{const f=facts(k),r=hasard(k),fond='fond-'+s;
  const noms=[fond,'page','feuille','carte','carton','enveloppe-fond','enveloppe-poche','trombone','cire','tampon'],list=f.list.slice(0,12);
  const[I,photos]=await Promise.all([Promise.all(noms.map(pic)).then(l=>Object.fromEntries(l.map((m,i)=>[noms[i],m]))),Promise.all(list.map(cover)),...[`500 90px ${SERIF}`,`600 40px ${SERIF}`,'500 32px Figtree','600 32px Figtree'].map(t=>document.fonts.load(t,'Aé0'+f.list.map(b=>b.title+b.author).join('')+f.genre).catch(()=>{}))]);
  const D={I,suite:f.suite};D.fond=x=>{x.drawImage(I[fond],0,0,W,H);
  pose(x,I.page,905,250,640,9,26,10);pose(x,I.page,120,1330,600,-13,26,10)};
  D.dos=x=>pose(x,I['enveloppe-fond'],540,1390,930,-2,40,16);
  /* la lettre : titre et liste des livres, en noir et rouge foncé sur papier clair */
  const[small,big]=title(k),L=f.fin.length?f.fin:f.list,NOIR='#171717';
  D.lettre=x=>{pose(x,I.feuille,535,540,960,-1.2,34,14);
  at(x,535,540,-1.2,()=>{x.textAlign='left';x.fillStyle=NOIR;x.font='600 32px Figtree';x.fillText(small,-392,-330);x.fillStyle=ROUGE;const z=fit(x,big,780,f.an?230:150,z=>`600 ${z}px ${SERIF}`);x.fillText(big,-396-z*.02,f.an?-165:-195);
    x.fillRect(-392,-128,784,3);let Y=-62,vus=0;
    for(const[i,b]of L.entries()){if(i>3||Y>205)break;vus++;const X=-392;x.fillStyle=ROUGE;x.font=`600 46px ${SERIF}`;x.fillText(i+1,X,Y);x.fillStyle=NOIR;const l=wrap(x,b.title.split(/ ?[:(]/)[0],355,Y>140&&L.length>3?1:2).map(q=>court(x,q,385));l.forEach((q,j)=>x.fillText(q,X+44,Y+j*44));if(!i&&f.fin.length>1&&b.rating>=4)souligne(x,X+44,Y+(l.length-1)*44+14,x.measureText(l.at(-1)).width);
      Y+=l.length*44-6+(!i&&f.fin.length>1&&b.rating>=4?12:0);x.font='500 28px Figtree';x.fillStyle='#4a4446';x.fillText(court(x,b.author,385),X+44,Y);Y+=58}
    if(L.length>vus){x.font='600 30px Figtree';x.fillStyle=ROUGE;x.fillText(tx`et ${num(L.length-vus)+' '+tx(L.length-vus>1?tx('autres livres'):tx('autre livre'))}`,-348,Y)}
    else if(L.length<3){x.font=`600 40px ${SERIF}`;x.fillStyle=ROUGE;x.fillText(tx('Lire n’est'),-392,170);x.fillText(tx('pas une course.'),-392,214)}})};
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
  D.genre=x=>f.genre&&at(x,262,944,-4,()=>{shadow(x,16,7,'#1a050859');x.drawImage(I.carton,-172,-68,344,136);flatten(x);x.textAlign='center';x.fillStyle='#4a3a34';x.font='600 24px Figtree';x.fillText(tx('Genre le plus lu'),0,-14);x.fillStyle=ROUGE;fit(x,f.genre,290,48,z=>`600 ${z}px ${SERIF}`);x.fillText(f.genre,0,34)});
  /* la page des étoiles : les livres finis, les mieux notés d'abord, douze au plus */
  const N=Math.min(12,f.fin.length);if(N){const rangs=[[1],[2],[3],[2,2],[3,2],[3,3],[4,3],[4,4],[3,3,3],[4,3,3],[4,4,3],[4,4,4]][N-1],c=rangs[0],e=26,w=Math.min(N<2?460:N<3?380:330,(890-e*(c-1))/c,(1115/rangs.length-34)/1.76),pas=w*1.76+34,G=pas*rangs.length,HF=300+G+255,T=960-HF/2,mois=fmt(k+'-01',{month:'long'}),grand=f.fin.length>12?tx('Mes 12 livres les mieux notés'):f.an?N>1?tx`Mes livres de ${k}`:tx`Mon livre de ${k}`:N>1?tx`Mes livres ${tx.de(mois)}`:tx`Mon livre ${tx.de(mois)}`;
    D.etoiles={T,HF,dit:grand+' : '+f.fin.slice(0,N).map(b=>b.title+(b.rating>0?', '+(tx.un(b.rating)?tx`${num(b.rating)} étoile`:tx`${num(b.rating)} étoiles`):'')).join('. '),
      feuille:x=>{at(x,540,960,-.6,()=>{shadow(x,34,14,'#3a0a1259');x.drawImage(I.feuille,-505,-HF/2,1010,HF);flatten(x)});x.textAlign='center';x.fillStyle='#171717';x.font='600 34px Figtree';x.fillText(f.fin.length>12?f.an?title(k).join(' '):title(k)[1]:title(k)[0],540,T+128);x.fillStyle=ROUGE;fit(x,grand,840,92,z=>`600 ${z}px ${SERIF}`);x.fillText(grand,540,T+226)},
      tampon:x=>at(x,540,T+HF-172,-4,()=>{x.globalCompositeOperation='multiply';x.drawImage(I.tampon,-108,-68,216,136)}),livres:[]};
    let i=0;rangs.forEach((n,j)=>{for(let q=0;q<n;q++,i++){const b=f.fin[i],m=photos[i],X=540+(q-(n-1)/2)*(w+e),Y=T+290+pas*j+w*.75,d=(r()-.5)*3,z=w*.083;D.etoiles.livres.push({X,Y,w,couverture:x=>livre(x,b,m,X,Y,w,d),note:b.rating>0?x=>{for(let a=0;a<5;a++)etoile(x,X+(a-2)*z*2.25,Y+w*.75+z+22,z,b.rating-a>=1?1:b.rating-a>=.5?.5:0)}:null})}});
    D.imageEtoiles=()=>jpeg([D.fond,D.etoiles.feuille,...D.etoiles.livres.flatMap(l=>[l.couverture,l.note]),D.etoiles.tampon])}
  D.image=()=>jpeg([D.fond,D.dos,D.lettre,D.tampon,D.carte,...D.livres,D.poche,D.sceau,D.genre]);
  return D};
const paint=async(k,s)=>(await scene(k,s)).image();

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
const page=async(e,I)=>{const{b}=e,[photo,texte]=await Promise.all([after(cover(b),6000).catch(()=>null),after(resume(b),3500).catch(()=>'')]),mot=(b.notes??'').replace(/\s+/g,' ').trim(),genre=tx(app.genre(b)??'');await Promise.all([`600 88px ${SERIF}`,`500 45px ${SERIF}`,'500 38px Figtree','600 30px Figtree'].map(t=>document.fonts.load(t,'Aé0«»'+b.title+b.author+texte+mot+genre).catch(()=>{})));
  const m=document.createElement('canvas').getContext('2d'),t=temps(e),fini=b.status==='done',bas=fini?b.guess?null:[b.pages,tx('pages')]:b.pages&&b.page?[Math.min(99,Math.round(b.page/b.pages*100))+tx(' %'),b.status==='stopped'?tx('puis arrêté'):tx('déjà lu')]:null;
  let z=92,l;for(;;z-=6){m.font=`600 ${z}px ${SERIF}`;l=wrap(m,b.title,860,9);if(l.length<3&&l.every(q=>m.measureText(q).width<=860)||z<=56)break}l=wrap(m,b.title,860,2).map(q=>court(m,q,860));
  /* le résumé s'arrête à la fin d'une phrase quand c'est possible */
  m.font=`500 45px ${SERIF}`;let R=[];const C=mot?wrap(m,tx`« ${mot} »`,820,texte?4:9):[],place=C.length?10-Math.min(4,C.length):9;if(C.length&&C.at(-1).endsWith('…'))C[C.length-1]=court(m,tx`${C.at(-1).slice(0,-1).replace(/[,;:. ]+$/,'')}… »`,820).replace(/[,;:. ]*…$/,tx('… »'));
  if(texte){let g='';for(const q of phrases(texte)){const s=(g+' '+q).trim();if(wrap(m,s,860,99).length>place)break;g=s}R=wrap(m,g||texte,860,place)}
  const hR=R.length*57,hC=C.length?64+C.length*57+(R.length?34:0):0;
  const h0=l.length*z,HF=340+h0+(hR+hC?96+hR+hC:0)+70,haut=Math.max(560,(1920-HF-430)/2+470),Y=haut+(hR+hC?0:-40),ty=Y+330;
  const feuille=calque(x=>{at(x,540,Y+HF/2,.7,()=>{shadow(x,34,14,'#3a0a1259');x.drawImage(I.feuille,-500,-HF/2,1000,HF);flatten(x)});x.textAlign='left';x.fillStyle=ROUGE;x.font=`600 ${z}px ${SERIF}`;l.forEach((q,i)=>x.fillText(q,108,ty+i*z*.98));x.fillStyle='#4a4446';x.font='500 38px Figtree';x.fillText(court(x,b.author,860),110,ty+h0-z*.98+z*.98-z+62);if(hR+hC){x.fillStyle=ROUGE;x.fillRect(110,ty+h0-z+100,860,3)}},0,Y-60,W,HF+120);
  const ry=ty+h0-z+172,recit=hR+hC?calque(x=>{x.textAlign='left';x.fillStyle='#171717';x.font=`500 45px ${SERIF}`;R.forEach((q,i)=>x.fillText(q,110,ry+i*57));if(C.length){const y=ry+hR+(R.length?34:0);x.fillStyle='#eba6b8';x.fillRect(110,y-36,6,hC-(R.length?34:0)-4);x.fillStyle=ROUGE;x.font='600 32px Figtree';x.fillText(tx('Mon commentaire'),140,y-6);x.fillStyle='#171717';x.font=`500 45px ${SERIF}`;C.forEach((q,i)=>x.fillText(q,140,y+56+i*57))}},90,ry-50,900,hR+hC+30):null;
  const cw=400,cx=316,cy=Y-60,couverture=calque(x=>livre(x,b,photo,cx,cy,cw,-3.5),cx-280,cy-370,560,740);
  const infos=[t,bas].filter(Boolean),carte=infos.length?calque(x=>at(x,778,Y-190,3,()=>{const w=390,h=infos.length>1?400:250;shadow(x,22,9,'#1a050866');x.drawImage(I.carte,-w/2,-h/2,w,h);flatten(x);x.textAlign='center';infos.forEach(([v,a,c],i)=>{const y=infos.length>1?(i?105:-85):c?-10:10;x.fillStyle='#fffaf3';const s=typeof v==='number'?num(v)+' '+a:v+' '+a;fit(x,s,284,78,z=>`600 ${z}px ${SERIF}`);x.fillText(s,0,y);if(c){x.fillStyle='#f0e4d8';x.font='600 30px Figtree';x.fillText(court(x,c,300),0,y+48)}});if(infos.length>1){x.fillStyle='#f0e4d866';x.fillRect(-60,8,120,2)}}),540,Y-460,480,540):null;
  const etoiles=b.rating>0?Array.from({length:5},(_,i)=>calque(x=>etoile(x,602+i*84,Y+(genre?112:150),32,b.rating-i>=1?1:b.rating-i>=.5?.5:0),602+i*84-44,Y+(genre?68:106),88,88)):[];
  const label=genre?calque(x=>at(x,768,Y+(b.rating>0?208:150),-2,()=>{fit(x,genre,350,32,z=>`600 ${z}px Figtree`);const g=court(x,genre,350),w=Math.max(200,x.measureText(g).width+72);shadow(x,12,5,'#1a050840');x.drawImage(I.carton,-w/2,-40,w,80);flatten(x);x.textAlign='center';x.fillStyle=ROUGE;x.fillText(g,0,11)}),540,Y+80,460,200):null;
  return{feuille,recit,label,couverture,carte,etoiles,duree:hR+hC?Math.min(12,3+[...R,...C].join(' ').length/40):3.6,dit:[b.title,b.author,b.rating?tx`${num(b.rating)} étoiles sur 5`:'',t?.join(' '),bas?.join(' '),genre,R.join(' '),C.length?tx`Mon commentaire : ${C.join(' ')}`:''].filter(Boolean).join('. ')}};
const pageEtoiles=q=>({grille:q.livres.map(l=>({couverture:calque(l.couverture,l.X-l.w*.62,l.Y-l.w*.88,l.w*1.24,l.w*1.76),note:l.note&&calque(l.note,l.X-l.w/2,l.Y+l.w*.75,l.w,l.w*.32+20)})),feuille:calque(q.feuille,0,q.T-60,W,q.HF+120),tampon:calque(q.tampon,400,q.T+q.HF-267,280,190),duree:4,reste:true,dit:q.dit});
const peintLivre=(x,L,t,dx)=>{if(!L)return;if(L.grille){const p=(a,b)=>borne((t-a)/(b-a)),n=L.grille.length,u=Math.min(.16,1.3/n);montre(x,L.feuille,{dx});L.grille.forEach((g,i)=>{const d=.4+i*u,c=sort(p(d,d+.45)),q=p(d+.35,d+.7);montre(x,g.couverture,{dx,dy:-(1-c)*160,z:1+.2*(1-c),a:p(d,d+.2),r:(1-c)*(i%2?8:-8)});if(g.note&&q>0)montre(x,g.note,{dx,z:rebond(q),a:Math.min(1,q*2)})});
  const q=p(.9+n*u,1.08+n*u);x.globalCompositeOperation='multiply';montre(x,L.tampon,{dx,z:1.9-.9*q*q,a:q});x.globalCompositeOperation='source-over';return}
  const p=(a,b)=>borne((t-a)/(b-a));montre(x,L.feuille,{dx});const c=sort(p(.3,.8));montre(x,L.couverture,{dx,dy:-(1-c)*260,z:1+.25*(1-c),a:p(.3,.5),r:(1-c)*-9});
  if(L.carte)montre(x,L.carte,{dx,z:.6+.4*rebond(p(.65,1)),a:p(.65,.8),r:(1-p(.65,1))*9});L.etoiles.forEach((e,i)=>montre(x,e,{dx,z:rebond(p(.9+i*.12,1.25+i*.12)),r:(1-p(.9+i*.12,1.25+i*.12))*-70}));
  if(L.label)montre(x,L.label,{dx,z:.6+.4*rebond(p(1.1,1.4)),a:p(1.1,1.25),r:(1-p(1.1,1.4))*-8});
  if(L.recit){const q=p(1.2,2);montre(x,L.recit,{dx,dy:(1-sort(q))*26,a:q})}};

/* ---------- l'animation : enveloppe fermée, le sceau se décolle, le rabat s'ouvre, la lettre et les livres sortent. Ensuite, chaque livre a sa page : un toucher à droite avance, à gauche recule, le doigt posé met en pause ---------- */
const Q=.75,PLI=-67.9,LARGE=930,RABAT=416.6,calme=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const borne=v=>Math.min(1,Math.max(0,v)),doux=v=>v<.5?4*v**3:1-(2-2*v)**3/2,sort=v=>1-(1-v)**3,rebond=v=>1+2.3*(v-1)**3+1.3*(v-1)**2;
const calque=(d,X,Y,w,h)=>{const c=document.createElement('canvas');c.width=w*Q;c.height=h*Q;const x=c.getContext('2d');x.scale(Q,Q);x.translate(-X,-Y);d(x);return{c,X,Y,w,h}};
const montre=(x,l,{dx=0,dy=0,z=1,r=0,a=1}={})=>{if(a<=0||z<=0)return;const cx=l.X+l.w/2,cy=l.Y+l.h/2;x.save();x.globalAlpha=a;x.translate(cx+dx,cy+dy);x.rotate(r*Math.PI/180);x.scale(z,z);x.drawImage(l.c,-l.w/2,-l.h/2,l.w,l.h);x.restore()};
let film=null;
const joue=(k,s,attente,direct=false)=>{film?.fin();const d=document.createElement('dialog');d.className='film';d.setAttribute('aria-label',tx('Ton bilan s’ouvre'));d.innerHTML=`<canvas width="${W*Q}" height="${H*Q}" aria-hidden="true"></canvas><p class="film-bas"><span></span><button data-f-fin>${tx`Passer`}</button><button data-f-part hidden>${tx`Partager`}</button></p><p class="film-dit" role="status"></p>`;document.body.append(d);d.showModal();
  const x=d.querySelector('canvas').getContext('2d');let vivant=true,go=0,S=null,E=null,depuis=performance.now();
  const fin=()=>{if(!vivant)return;vivant=false;film=null;d.classList.add('part');setTimeout(()=>{d.close();d.remove()},calme()?0:320)};film={fin};const rate=e=>{console.error(e);fin()};
  /* les pages des livres : on prépare la suivante d'avance et on oublie les anciennes */
  let liste=[],n=-1,L=null,avant=null,tl=0,sens=1,pause=false,attend=false,dernier=0;const pages=new Map(),prete=i=>{if(!liste[i]||!E)return null;if(!pages.has(i))pages.set(i,liste[i].etoiles?new Promise(k=>k(pageEtoiles(liste[i].etoiles))):Promise.all(['feuille','carte','carton'].map(pic)).then(([feuille,carte,carton])=>page(liste[i],{feuille,carte,carton})));return pages.get(i)};
  const va=async i=>{if(attend||!vivant)return;if(i>=liste.length)return fin();if(i<0){tl=0;return}attend=true;const compte=d.querySelector('.film-bas span'),patience=setTimeout(()=>{compte.textContent='…'},400);try{const q=await prete(i);if(!vivant)return;sens=i<n?-1:1;avant=n<0?null:L;L=q;n=i;tl=calme()?9:0;clearTimeout(patience);compte.textContent=(i+1)+' / '+liste.length;d.querySelector('.film-dit').textContent=q.dit;d.querySelector('[data-f-part]').hidden=!q.reste;d.querySelector('[data-f-fin]').textContent=q.reste?tx('Terminer'):tx('Passer');for(const j of pages.keys())if(Math.abs(j-i)>2)pages.delete(j);prete(i+1);prete(i+2)}catch(e){console.error(e);fin()}finally{clearTimeout(patience);attend=false}};
  let touche=0;d.querySelector('[data-f-fin]').addEventListener('click',fin);d.querySelector('[data-f-part]').addEventListener('click',()=>share(1));const c=d.querySelector('canvas');c.addEventListener('pointerdown',()=>{touche=performance.now();pause=true});for(const q of['pointerup','pointercancel','pointerleave'])d.addEventListener(q,()=>{pause=false});c.addEventListener('contextmenu',e=>e.preventDefault());
  c.addEventListener('click',e=>{if(performance.now()-touche>450||!liste.length)return;const o=c.getBoundingClientRect();va(n>=0&&e.clientX-o.left<o.width*.33?n-1:n+1)});d.addEventListener('keydown',e=>{if(!liste.length)return;if(e.key==='ArrowRight')va(n+1);if(e.key==='ArrowLeft')va(n-1)});d.addEventListener('cancel',e=>{e.preventDefault();fin()});
  const fermee=Promise.all(['fond-'+s,'page','enveloppe-fond','enveloppe-poche','enveloppe-rabat','cire'].map(pic)).then(([fond,page,dos,poche,rabat])=>{E={rabat,dos,
    fond:calque(x=>{x.drawImage(fond,0,0,W,H);pose(x,page,905,250,640,9,26,10);pose(x,page,120,1330,600,-13,26,10)},0,0,W,H),
    corps:calque(x=>at(x,540,1390,-2,()=>{const k=LARGE/960;shadow(x,36,16,'#1a050859');x.drawImage(dos,0,424,960,576,-LARGE/2,PLI-6*k,LARGE,576*k)}),20,1240,1040,680),
    poche:calque(x=>pose(x,poche,540,1390,LARGE,-2,22,-4,'#3a0a1240'),20,1240,1040,680)}});
  /* angle du rabat : 0 fermé, 1 ouvert */
  const rabat=(dy,o)=>{const a=o*Math.PI,c=Math.cos(a),h=Math.max(.004,Math.abs(c));x.save();x.translate(540,1390+dy);x.rotate(-2*Math.PI/180);x.translate(0,PLI);x.scale(1+.07*Math.sin(a),h);if(c>0){if(o<.3){x.shadowBlur=14;x.shadowOffsetY=6*(1+o*4);x.shadowColor='#1a05084d'}x.drawImage(E.rabat,-LARGE/2,-11,LARGE,RABAT+7)}else x.drawImage(E.dos,0,0,960,430,-LARGE/2,-RABAT,LARGE,RABAT);x.restore()};
  const image=now=>{if(!vivant)return;requestAnimationFrame(image);if(!E)return;const t=go?(now-go)/1000:0,p=(a,b)=>borne((t-a)/(b-a));x.setTransform(Q,0,0,Q,0,0);x.imageSmoothingQuality='high';const pas=Math.min(.1,(now-dernier)/1000);dernier=now;
    if(n>=0){if(!pause)tl+=pas;const e=calme()?1:sort(borne(tl/.55));montre(x,E.fond);if(e<1){if(avant)peintLivre(x,avant,99,-sens*1200*e);else if(E.fin){x.globalAlpha=1-e;x.drawImage(E.fin,0,0,W,H);x.globalAlpha=1}}peintLivre(x,L,tl,sens*1200*(1-e));
      const N=liste.length,seul=N>24,g=8,w=seul?W-80:(W-80-g*(N-1))/N,plein=calme()?1:borne(tl/L.duree);x.fillStyle=s==='beige'?ROUGE:'#fffaf3';for(let i=0;i<(seul?1:N);i++){const v=seul?(n+plein)/N:i<n?1:i>n?0:plein,X=40+i*(w+g);x.globalAlpha=.28;x.fillRect(X,30,w,7);x.globalAlpha=1;x.fillRect(X,30,w*v,7)}
      if(tl>L.duree&&!pause&&!L.reste&&!calme())va(n+1);return}
    if(direct)return montre(x,E.fond);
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
    if(t>5.1&&!E.fin){const q=document.createElement('canvas');q.width=W*Q;q.height=H*Q;q.getContext('2d').drawImage(c,0,0);E.fin=q;va(0)}};
  fermee.then(async()=>{const cire=await pic('cire');E.sceau=calque(x=>ruban(x,cire),420,1560,260,360)}).catch(rate);requestAnimationFrame(image);
  attente.then(async D=>{await fermee;liste=[...D.suite,...(D.etoiles?[D]:[])];prete(0);prete(1);
    /* les résumés arrivent pendant l'enveloppe, trois à la fois */
    const file=D.suite.map(q=>q.b);for(let i=0;i<3;i++)(async()=>{while(vivant&&file.length)await resume(file.shift())})();if(direct){E.fin=E.fond.c;return va(0)}S={lettre:calque(D.lettre,20,10,1030,1070),carte:calque(D.carte,600,380,430,580),genre:calque(D.genre,70,850,400,190),tampon:calque(D.tampon,700,70,280,190),livres:D.livres.map((f,i)=>{const{X,Y,w}=D.places[i];return calque(f,X-w,Y-w,w*2,w*2)})};
    await new Promise(k=>setTimeout(k,Math.max(0,900-(performance.now()-depuis))));go=performance.now()}).catch(rate)};

/* ---------- la fiche ---------- */
let P=null,turn=0;
const open=k=>{const t=app.today();P={an:k.slice(0,4),mois:k.length===7?k:k===t.slice(0,4)?t.slice(0,7):k+'-12',k,s:P?.s??'beige'};sheet(true)};
const sheet=async anime=>{const me=++turn,f=facts(P.k),any=f.four.length>0;P.blobs=[];P.i=0;const y=dlg.open&&dlg.querySelector('.bilan')?dlg.scrollTop:0,sx=dlg.querySelector('.bilan-styles')?.scrollLeft??0;
  show(head(tx('Mon bilan'))+`<div class="bilan"><div class="seg">${[[P.an,tx`Année ${P.an}`],[P.mois,cap(fmt(P.mois+'-01',{month:'long',year:'numeric'}))]].map(([k,n])=>`<button data-b-k="${k}" aria-pressed="${k===P.k}">${n}</button>`).join('')}</div>
  <div class="bilan-vue">${any?`<p class="soft" role="status">${tx`Je prépare ton image…`}</p>`:`<p class="soft">${tx`Rien de noté sur cette période pour l’instant.`}</p>`}</div>
  <div class="chips bilan-styles" role="group" aria-label="${tx`Couleur du fond`}">${Object.entries(FOND).map(([k,s])=>`<button data-b-s="${k}" aria-pressed="${k===P.s}">${s.n}</button>`).join('')}</div>
  <button class="main" data-b-go disabled>${tx`Partager l’image`}</button>${f.suite.length?`<button class="quiet" data-b-livres disabled>${tx`Revoir ma story`}</button>`:''}${club?.logged?`<button class="quiet" data-b-story disabled>${tx`Mettre dans ma story`}</button>`:''}</div>`);dlg.scrollTop=y;dlg.querySelector('.bilan-styles').scrollLeft=sx;
  if(!any)return;const sc=scene(P.k,P.s);let pret;if(anime&&!calme())joue(P.k,P.s,new Promise((ok,no)=>{pret=ok;sc.catch(no)}));
  try{const D=await sc,B=await Promise.all([D.image(),D.imageEtoiles?.()].filter(Boolean));if(me===turn){P.blobs=B;P.D=D}pret?.(D);if(me!==turn||!dlg.querySelector('.bilan'))return;P.u?.forEach(u=>URL.revokeObjectURL(u));P.u=B.map(b=>URL.createObjectURL(b));
    const im=await Promise.all(P.u.map(async(u,n)=>{const i=new Image;i.alt=n?D.etoiles.dit:title(P.k).join(' ')+' : '+f.four.map(q=>q.join(' ')).join(', ');i.src=u;await i.decode().catch(()=>{});return i})),v=dlg.querySelector('.bilan-vue');if(me!==turn||!v)return;v.replaceChildren(...im);v.classList.toggle('deux',im.length>1);
    /* on fait glisser d'une image à l'autre : celle du milieu est celle qu'on partage */
    const vise=()=>{const m=v.getBoundingClientRect(),c=m.left+m.width/2,l=im.map(i=>{const r=i.getBoundingClientRect();return Math.abs(r.left+r.width/2-c)});P.i=l.indexOf(Math.min(...l));im.forEach((i,n)=>i.classList.toggle('loin',n!==P.i))};v.onscroll=vise;im.forEach(i=>i.onclick=()=>i.scrollIntoView({behavior:calme()?'auto':'smooth',inline:'center',block:'nearest'}));vise();dlg.querySelectorAll('.bilan [disabled]').forEach(e=>e.disabled=false)}
  catch(e){console.error(e);if(me===turn&&dlg.querySelector('.bilan-vue'))dlg.querySelector('.bilan-vue').innerHTML=`<p class="soft">${tx`L’image n’a pas pu être préparée. Vérifie ta connexion, puis touche une couleur pour réessayer.`}</p>`}};
const share=async(n=P.i)=>{const b=P.blobs[n];if(!b)return;const f=new File([b],(n?'mes-etoiles-':'mon-bilan-')+P.k+'.jpg',{type:'image/jpeg'});
  if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){if(e.name!=='AbortError')say(tx('Le partage n’a pas abouti. Garde le doigt sur l’image pour l’enregistrer.'))}return}
  const a=document.createElement('a'),u=URL.createObjectURL(b);a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),20000);say(tx('Image téléchargée'))};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.bilan)open(d.bilan);else if(d.bK){P.k=d.bK;sheet(true)}else if(d.bS){P.s=d.bS;sheet()}else if('bLivres'in d)joue(P.k,P.s,Promise.resolve(P.D),true);else if('bGo'in d)share();else if('bStory'in d&&P.blobs[P.i]){const f=P.blobs[P.i];dlg.close();club.photo(f)}});
return{open,paint,button:(k,t)=>facts(k).four.length?`<button class="main" data-bilan="${k}" style="width:100%;margin-top:14px">${esc(t)}</button>`:''}};
