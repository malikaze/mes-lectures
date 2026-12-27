/* Tranches des livres. Chacune est imprimée à partir de la vraie couverture (image, couleur du fond, couleur du titre), ou montre la photo prise par la personne : b.dos = {i: image, r: largeur sur hauteur}. */
globalThis.Tranches=app=>{
const{esc,show,head,say,dlg}=app,H0=460,FONT={c:['"Cinzel"',700,1],o:['"Oswald"',600,1],p:['"Playfair Display"',700,0],g:['"EB Garamond"',600,0],f:['Figtree',750,0]};
const num=k=>{let h=7;for(const c of k)h=(h*31+c.charCodeAt(0))>>>0;return h},cv=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const lum=v=>{const[r,g,b]=v.map(n=>(n/=255)<=.03928?n/12.92:((n+.055)/1.055)**2.4);return r*.2126+g*.7152+b*.0722},ct=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)},css=(v,a=1)=>`rgba(${v.map(n=>Math.round(n)).join()},${a})`,sat=v=>Math.max(...v)-Math.min(...v),far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);

/* ---------- la couverture, relue pixel par pixel ---------- */
const wait=[];let run=0;const turn=f=>new Promise((ok,no)=>{wait.push(()=>f().then(ok,no).finally(()=>{run--;next()}));next()}),next=()=>{while(run<5&&wait.length){run++;wait.shift()()}};
const bitmap=async b=>{try{return await createImageBitmap(b)}catch{const i=new Image,u=URL.createObjectURL(b);i.src=u;await i.decode();return i}};
const picture=async u=>{if(u.startsWith('data:')){const i=new Image;i.src=u;await i.decode();return i}
  const box=await globalThis.caches?.open('mes-lectures-tranches').catch(()=>null),old=await box?.match(u);if(old)return bitmap(await old.blob());
  let r=await fetch(u.replace('-M.jpg','-L.jpg'),{cache:'reload'}).catch(()=>null);if(!r?.ok)r=await fetch(u,{cache:'reload'});if(!r.ok)throw Error(r.status);const m=await bitmap(await r.blob()),k=Math.min(1,560/m.height),c=cv(m.width*k,m.height*k);if(c.width<20)throw Error('vide');c.getContext('2d').drawImage(m,0,0,c.width,c.height);
  c.toBlob(b=>b&&box?.put(u,new Response(b)).catch(()=>{}),'image/jpeg',.88);return c};
const read=m=>{const W=100,H=150,c=cv(W,H),x=c.getContext('2d',{willReadFrequently:true}),iw=m.width,ih=m.height;x.drawImage(m,iw*.02,ih*.015,iw*.96,ih*.97,0,0,W,H);const d=x.getImageData(0,0,W,H).data,px=(i,j)=>{const o=(j*W+i)*4;return[d[o],d[o+1],d[o+2]]};
  const mode=(x0,x1)=>{const g={};let n=0;for(let j=0;j<H;j+=2)for(let i=x0;i<x1;i++){const v=px(i,j),k=v.map(q=>q>>5).join(),o=g[k]??=[0,0,0,0];o[0]++;v.forEach((q,z)=>o[z+1]+=q);n++}return Object.values(g).map(o=>({n:o[0]/n,v:o.slice(1).map(q=>q/o[0])})).sort((a,b)=>b.n-a.n)};
  const edge=mode(0,9),bg=edge[0].v,flat=edge.filter(o=>far(o.v,bg)<46).reduce((a,o)=>a+o.n,0),all=mode(0,W);
  /* détail de chaque colonne : le texte et les visages en ont beaucoup, on préfère une bande calme de l'image */
  const busy=Array.from({length:W-1},(_,i)=>{let s=0;for(let j=1;j<H;j++){const v=px(i,j);s+=Math.min(120,far(v,px(i+1,j)))+Math.min(120,far(v,px(i,j-1)))*.6}return s/H});
  /* aplats du bord : une couverture crème en haut et corail en bas donne une tranche crème et corail */
  const row=Array.from({length:H},(_,j)=>{const v=[0,1,2].map(z=>{let s=0;for(let i=1;i<8;i++)s+=px(i,j)[z];return s/7});let e=0;for(let i=1;i<8;i++)e=Math.max(e,far(px(i,j),v));return{v,e}}),bands=[];for(let j=0;j<H;j++){const l=bands.at(-1);if(l&&far(l.v,row[j].v)<34){l.v=l.v.map((c,z)=>(c*l.n+row[j].v[z])/(l.n+1));l.n++}else bands.push({v:row[j].v,n:1,y:j})}
  const big=bands.filter(o=>o.n>=H*.09),plainEdge=row.filter(o=>o.e<30).length>H*.86&&big.reduce((a,o)=>a+o.n,0)>H*.9;
  /* couleur qui résume la couverture : fréquente, et plutôt vive */
  const main=all.map(o=>({...o,s:Math.sqrt(o.n)*(38+sat(o.v))})).sort((a,b)=>b.s-a.s)[0].v;
  return{bg:flat>.55?bg:main,flat,busy,all,bands:plainEdge&&big.length>1&&big.length<5?big.map((o,i)=>({v:o.v,y:i?o.y/H:0})):null}};

/* ---------- papier ---------- */
let grainy=null;const grain=()=>{if(grainy)return grainy;const c=cv(128,128),x=c.getContext('2d'),d=x.createImageData(128,128);let s=9;for(let i=0;i<d.data.length;i+=4){s=(s*16807)%2147483647;const v=s%255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=15}x.putImageData(d,0,0);return grainy=c};
/* vertical : le livre debout, w sur h pixels */
const finish=(x,w,h,n,k,photo)=>{const g=x.createLinearGradient(0,0,w,0);for(const[p,c]of photo?[[0,'#0006'],[.05,'#0000'],[.95,'#0000'],[1,'#0006']]:[[0,'#0009'],[.035,'#0004'],[.10,'#0001'],[.2,'#fff1'],[.32,'#fff2'],[.5,'#fff0'],[.78,'#0001'],[.93,'#0003'],[1,'#0009']])g.addColorStop(p,c);
  if(!photo){x.save();x.globalCompositeOperation='overlay';x.fillStyle=x.createPattern(grain(),'repeat');x.fillRect(0,0,w,h);x.restore();
    /* plis de lecture d'un livre de poche épais */
    if(w/k>27&&n%5===0)for(let i=0;i<1+n%2;i++){const a=w*(.3+.4*((n>>i*3)%10)/10);for(const[o,c]of[[0,'#ffffff30'],[k*.45,'#00000026']]){x.strokeStyle=c;x.lineWidth=k*.4;x.beginPath();x.moveTo(a+o,0);for(let j=1;j<=12;j++)x.lineTo(a+o+Math.sin(j*2.1+n+i)*k*.28,h*j/12);x.stroke()}}
    x.fillStyle='#ffffff40';x.fillRect(w*.08,0,w*.84,k*.45);x.fillStyle='#0004';x.fillRect(0,h-k*.6,w,k*.6);x.fillStyle='#ffffff55';for(const[a,b,r]of[[0,0,1.1],[w,0,.8],[0,h,.8],[w,h,1.1]]){x.beginPath();x.arc(a,b,k*r*(.6+n%5*.12),0,7);x.fill()}}
  x.fillStyle=g;x.fillRect(0,0,w,h)};
const kind=b=>{const g=app.genre(b);return FONT[/fantas|jeunesse/i.test(g)?'c':/thriller|polic|science|horreur|manga|bd/i.test(g)?'o':/roman(ce|tasy)|adult/i.test(g)?'p':/développ|histoire|biogr/i.test(g)?'f':['g','g','p','f','o'][num(b.id+'z')%5]]};
const lines=(x,t,max)=>{const w=t.split(/\s+/),all=x.measureText(t).width;if(all<=max)return[t];let best=null;for(let i=1;i<w.length;i++){const a=w.slice(0,i).join(' '),b=w.slice(i).join(' '),m=Math.max(x.measureText(a).width,x.measureText(b).width);if(!best||m<best.m)best={m,l:[a,b]}}return best?best.l:[t]};
const CALM=globalThis.TR_CALM??11;
const print=(b,w,h,k,m)=>{const c=cv(w*k,h*k),x=c.getContext('2d'),n=num(b.id),W=c.width,H=c.height,[ff,fw,up]=kind(b),r=m?read(m):null;let bg=r?.bg??app.tone(b),art=false;
  if(!r){const q=.62-.12*(n%3);bg=lum(bg)>.4&&n%2?bg.map(v=>v*q):bg}
  x.fillStyle=css(bg);x.fillRect(0,0,W,H);
  const z=Math.max(2,Math.round(Math.min(.6,w/(h*.665))*100));let best=0,low=1e9,zones=[bg];
  if(r&&!r.bands&&r.flat<.8)for(let i=0;i+z<=99;i++){let s=0;for(let j=i;j<i+z;j++)s+=r.busy[j]/z;if(s<low){low=s;best=i}}
  if(r?.bands){zones=r.bands.map(o=>o.v);r.bands.forEach(o=>{x.fillStyle=css(o.v);x.fillRect(0,o.y*H,W,H)})}
  else if(low<CALM){/* un morceau calme de l'illustration, sans lettres, comme une jaquette qui fait le tour du livre */art=true;const iw=m.width,ih=m.height;x.imageSmoothingQuality='high';x.drawImage(m,iw*(.02+.96*best/100),ih*.015,iw*.96*z/100,ih*.97,0,0,W,H);
    zones=[];for(let j=0;j<6;j++){const p=x.getImageData(0,H*j/6|0,W,H/6|0).data,a=[0,0,0];let q=0;for(let i=0;i<p.length;i+=68){a[0]+=p[i];a[1]+=p[i+1];a[2]+=p[i+2];q++}zones.push(a.map(v=>v/q))}}
  const least=c=>Math.min(...zones.map(o=>ct(c,o))),W0=[252,249,242],B0=[22,18,18];let plainInk=least(W0)>=least(B0)?W0:B0;
  if(least(plainInk)<3.2&&zones.length>1){art=false;zones=[bg=r.bg];x.fillStyle=css(bg);x.fillRect(0,0,W,H);plainInk=ct(W0,bg)>=ct(B0,bg)?W0:B0}
  let ink=r?.all.filter(o=>o.n>.004&&least(o.v)>4.6).map(o=>({v:o.v,s:Math.sqrt(o.n)*(45+sat(o.v))})).sort((a,b)=>b.s-a.s)[0]?.v??plainInk;
  let second=least(ink)>7?ink:plainInk;
  /* bandeau d'éditeur dans l'autre couleur de la couverture */
  const other=r&&!art&&zones.length===1&&w>=20&&n%2?r.all.filter(o=>o.n>.04&&far(o.v,bg)>75).sort((a,b)=>b.n*(50+sat(b.v))-a.n*(50+sat(a.v)))[0]?.v:null;
  let foot=H-7*k;
  let topY=7*k;if(!m||n%5===0&&!art){x.fillStyle=css(ink,.75);for(const y of[5,7.2]){x.fillRect(0,y*k,W,k*(y===5?.9:.35));x.fillRect(0,H-y*k,W,k*(y===5?.9:.35))}topY=13*k;foot=Math.min(foot,H-13*k)}
  /* le titre monte sur un livre français, descend sur un livre anglais */
  const L=foot-topY,fr=!/^(anglais|english)/i.test(b.lang||''),name=b.author.split(/,|&/)[0].trim(),title=(t=>up?t.toLocaleUpperCase('fr'):t)(b.title.replace(/\s+[-–]\s+tome/i,' tome'));
  x.save();x.translate(W/2,topY+L/2);x.rotate(fr?-Math.PI/2:Math.PI/2);x.textBaseline='middle';
  let az=Math.max(5.2,Math.min(8,w*.27))*k;x.font=`600 ${az}px Figtree, sans-serif`;let who=name.toLocaleUpperCase('fr');if(x.measureText(who).width>L*.42)who=who.split(' ').at(-1);let aw=x.measureText(who).width;if(aw>L*.42){az*=L*.42/aw;x.font=`600 ${az}px Figtree, sans-serif`;aw=L*.42}if(w<13)aw=0;
  if(other&&aw){x.save();x.setTransform(1,0,0,1,0,0);const y0=fr?foot-aw-7*k:0,y1=fr?H:topY+aw+7*k;x.fillStyle=css(other);x.fillRect(0,y0,W,y1-y0);x.fillStyle=css(plainInk,.5);x.fillRect(0,fr?y0:y1,W,k*.5);second=ct(W0,other)>=ct(B0,other)?W0:B0;x.restore()}
  const room=L-(aw?aw+(other?11:6)*k:0),set=s=>x.font=`${fw} ${s}px ${ff}, Georgia, serif`;let s=Math.min(19,w*.6)*k,l;for(;s>4*k;s-=.4*k){set(s);l=lines(x,title,room);const tall=l.length*s*1.02;if(Math.max(...l.map(t=>x.measureText(t).width))<=room&&tall<=W*.82&&(l.length===1||s<=W*.4))break}
  const over=Math.max(...l.map(t=>x.measureText(t).width));const tx=fr?L/2-room/2:-L/2+room/2,ax=fr?-L/2+aw/2:L/2-aw/2;x.textAlign='center';if(art){x.shadowColor=lum(ink)>.4?'#000a':'#fff8';x.shadowBlur=k*1.6}
  const tX=tx,sg=1;x.fillStyle=css(ink);l.forEach((t,i)=>x.fillText(t,tX*sg,(i-(l.length-1)/2)*s*1.04+s*.04,Math.max(room,1)));if(aw){x.font=`600 ${az}px Figtree, sans-serif`;x.fillStyle=css(second,.95);x.fillText(who,ax,az*.04)}x.restore();
  finish(x,W,H,n,k,false);return c};

/* ---------- la tranche d'éditeur : les vraies lettres et la vraie image de la couverture ----------
   titres.json dit où sont les textes de chaque couverture du catalogue : lignes du titre | lignes de l'auteur (quatre coins) | autres textes (rectangles), en millièmes, deux caractères en base 36 par nombre. */
let spots=null;const where=()=>spots??=fetch('titres.json').then(r=>r.ok?r.json():{}).catch(()=>{spots=null;return{}});
/* couverture inconnue de titres.json : un petit programme repère les textes sur l'appareil, une seule fois par couverture */
const SEEN='mes-lectures-v1-textes';let found={};try{found=JSON.parse(localStorage.getItem(SEEN))??{}}catch{}let worker=null,asked=0;const pend=new Map();
const seek=(id,m)=>{if(typeof found[id]==='string'&&/^\|\|[0-9a-z]*$/.test(found[id]))return Promise.resolve(found[id]);if(worker===false)return Promise.reject(Error('sans repérage'));
  if(!worker)try{worker=new Worker('textes/reperer.js',{type:'module'});worker.onmessage=({data:d})=>{const p=pend.get(d.id);pend.delete(d.id);if(d.e)return p?.[1](Error(d.e));p?.[0](d.t)};worker.onerror=e=>{worker=false;for(const p of pend.values())p[1](Error('repérage'));pend.clear()}}catch(e){worker=false;return Promise.reject(e)}
  const h=736,w=Math.max(160,Math.min(736,Math.round(m.width/m.height*h/32)*32)),c=cv(w,h),x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(m,0,0,w,h);const px=x.getImageData(0,0,w,h).data,n=++asked;
  return new Promise((ok,no)=>{pend.set(n,[ok,no]);worker.postMessage({id:n,w,h,px},[px.buffer])}).then(t=>{found[id]=t;const k=Object.keys(found);if(k.length>500)delete found[k[0]];try{localStorage.setItem(SEEN,JSON.stringify(found))}catch{}return t})};
/* une ligne de texte, redressée ; les lettres sont séparées du décor par leur couleur */
const unpack=t=>{const[a,b,c]=t.split('|').map(p=>(p.match(/../g)??[]).map(v=>parseInt(v,36))),cut=(l,n)=>Array.from({length:l.length/n|0},(_,i)=>l.slice(i*n,i*n+n)),T=cut(a,8),A=cut(b,8),R=q=>[Math.min(q[0],q[6]),Math.min(q[1],q[3]),Math.max(q[2],q[4]),Math.max(q[5],q[7])];return[T,A,[...T.map(R),...A.map(R),...cut(c,4)]]};
const letters=(m,q,tall)=>{const p=[0,1,2,3].map(i=>[q[i*2]/1000*m.width,q[i*2+1]/1000*m.height]),L=Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1]),T=Math.hypot(p[3][0]-p[0][0],p[3][1]-p[0][1]);if(L<8||T<5)return null;const a=Math.atan2(p[1][1]-p[0][1],p[1][0]-p[0][0]),pad=T*.14,z=Math.max(1,Math.min(6,tall/T)),W=Math.round((L+2*pad)*z),H=Math.round((T+2*pad)*z),c=cv(W,H),x=c.getContext('2d',{willReadFrequently:true});
  x.imageSmoothingQuality='high';x.scale(z,z);x.translate(pad,pad);x.rotate(-a);x.translate(-p[0][0],-p[0][1]);x.drawImage(m,0,0);const I=x.getImageData(0,0,W,H),d=I.data,N=W*H,st=Math.max(1,Math.round(Math.sqrt(N/2600))),P=[],r=Math.max(1,Math.round(pad*z*.62));
  for(let j=0;j<H;j+=st)for(let i=0;i<W;i+=st){const o=(j*W+i)*4;if(d[o+3]>250)P.push([d[o],d[o+1],d[o+2],j<r||j>=H-r||i<r||i>=W-r?1:0])}if(P.length<60)return null;
  /* cinq couleurs ; celles qui sont rares au bord du cadre sont l'encre */
  let C=[P[0].slice(0,3)];while(C.length<5){let b=null,h=-1;for(let i=0;i<P.length;i+=3){const v=Math.min(...C.map(c=>far(c,P[i])));if(v>h){h=v;b=P[i]}}if(h<22)break;C.push(b.slice(0,3))}
  let S;for(let t=0;t<9;t++){S=C.map(()=>[0,0,0,0,0]);for(const v of P){let b=0,h=1e9;for(let i=0;i<C.length;i++){const e=far(C[i],v);if(e<h){h=e;b=i}}const s=S[b];s[0]+=v[0];s[1]+=v[1];s[2]+=v[2];s[3]++;s[4]+=v[3]}C=C.map((c,i)=>S[i][3]?S[i].slice(0,3).map(v=>v/S[i][3]):c)}
  const edge=P.reduce((a,v)=>a+v[3],0),inner=P.length-edge,kind=C.map((c,i)=>{const e=S[i][4]/edge,n=(S[i][3]-S[i][4])/inner;return{c,e,n,k:n>.02&&e<n*.42}}),ink=kind.filter(o=>o.k),back=kind.filter(o=>!o.k&&o.e>.03);if(!ink.length||!back.length)return null;const share=ink.reduce((a,o)=>a+o.n,0);if(share<.06||share>.72)return null;
  const off=o=>Math.min(...back.map(b=>far(b.c,o.c))),top=ink.reduce((a,o)=>o.n*off(o)**1.5>a.n*off(a)**1.5?o:a),flat=ink.every(o=>back.some(b=>far(b.c,o.c)+far(o.c,top.c)<far(b.c,top.c)*1.12)),gap=Math.min(...back.map(o=>far(o.c,top.c)));if(gap<48)return null;
  /* une encre à mi-chemin entre deux fonds n'est que le contour des lettres */
  if(back.some(o=>back.some(q=>{const D=far(o.c,q.c);return D>90&&far(o.c,top.c)+far(top.c,q.c)<D*1.1})))return null;
  let x0=W,x1=0,y0=H,y1=0;for(let j=0;j<H;j++)for(let i=0;i<W;i++){const o=(j*W+i)*4,v=[d[o],d[o+1],d[o+2]];let A=1e9,B=1e9;for(const t of ink)A=Math.min(A,far(t.c,v));for(const t of back)B=Math.min(B,far(t.c,v));let u=B/(A+B+.01);u=Math.max(0,Math.min(1,(u-.4)/.22));u=u*u*(3-2*u);if(d[o+3]<250)u=0;
    if(u<.9&&u>0){const n=ink.length>1?ink.reduce((a,t)=>far(t.c,v)<far(a.c,v)?t:a):top;d[o]=n.c[0];d[o+1]=n.c[1];d[o+2]=n.c[2]}if(flat){d[o]=top.c[0];d[o+1]=top.c[1];d[o+2]=top.c[2]}d[o+3]=u*255;if(u>.5&&j>r*.4&&j<H-r*.4){if(i<x0)x0=i;if(i>x1)x1=i;if(j<y0)y0=j;if(j>y1)y1=j}}
  if(x1-x0<6||y1-y0<4)return null;x.putImageData(I,0,0);const g=2,o=cv(x1-x0+1+g*2,y1-y0+1+g*2);o.getContext('2d').drawImage(c,g-x0,g-y0);o.tone=top.c;return o};
/* range les lignes bout à bout, sur une, deux ou trois rangées, avec les lettres les plus grandes possible */
const compose=(L,len,thick)=>{const n=L.length,big=Math.max(...L.map(c=>c.height));let best=null;const go=(i,rows)=>{if(i===n){const gap=big*.32,R=rows.map(r=>({r,w:r.reduce((a,c)=>a+c.width,0)+gap*(r.length-1),h:Math.max(...r.map(c=>c.height))})),W=Math.max(...R.map(r=>r.w)),H=R.reduce((a,r)=>a+r.h,0)+big*.16*(R.length-1),s=Math.min(len/W,thick/H),area=R.reduce((a,r)=>a+r.r.reduce((b,c)=>b+c.width*c.height,0),0)*s*s;if(!best||area>best.area)best={R,W,H,s,area,gap}
    return}if(rows.length)go(i+1,[...rows.slice(0,-1),[...rows.at(-1),L[i]]]);if(rows.length<3)go(i+1,[...rows,[L[i]]])};if(n>7)return null;go(0,[]);return best};
const stamp=(x,b,cx,ink)=>{let y=-b.H*b.s/2;for(const r of b.R){let X=cx-r.w*b.s/2;for(const c of r.r){let o=c;if(ink){o=cv(c.width,c.height);const t=o.getContext('2d');t.drawImage(c,0,0);t.globalCompositeOperation='source-in';t.fillStyle=css(ink);t.fillRect(0,0,o.width,o.height)}x.drawImage(o,X,y+(r.h-c.height)/2*b.s,c.width*b.s,c.height*b.s);X+=(c.width+b.gap)*b.s}y+=(r.h+Math.max(...b.R.flatMap(r=>r.r.map(c=>c.height)))*.16)*b.s}};
/* le décor : une bande de la couverture ; là où un texte la traverse, on prend le décor voisin */
const scenery=(x,W,H,m,O,f)=>{const iw=m.width,ih=m.height,B=O.map(([a,b,c,d])=>[a/1000-.012,b/1000-.008,c/1000+.012,d/1000+.008]),I=.018,hit=(o,y0,y1)=>B.some(b=>b[0]<o+f&&b[2]>o&&b[1]<y1&&b[3]>y0),cost=o=>B.reduce((a,b)=>b[0]<o+f&&b[2]>o?a+(b[3]-b[1])*Math.min(f,Math.min(b[2],o+f)-Math.max(b[0],o)):a,0);let best=I,low=1e9;for(let o=I;o+f<=1-I;o+=.01){const s=cost(o)/f+.05*Math.min(o,1-f-o);if(s<low){low=s;best=o}}
  x.imageSmoothingQuality='high';const y=v=>(v*(1-2*I)+I)*ih,put=(o,a,b,fe)=>{const t=cv(W,(b-a)*H),z=t.getContext('2d');z.imageSmoothingQuality='high';o(z,t.width,t.height);if(fe){const g=z.createLinearGradient(0,0,0,t.height),e=Math.min(.45,.02*H/t.height);g.addColorStop(0,a<=0?'#000':'#0000');g.addColorStop(e,'#000');g.addColorStop(1-e,'#000');g.addColorStop(1,b>=1?'#000':'#0000');z.globalCompositeOperation='destination-in';z.fillStyle=g;z.fillRect(0,0,t.width,t.height)}x.drawImage(t,0,a*H)};
  x.drawImage(m,best*iw,I*ih,f*iw,ih*(1-2*I),0,0,W,H);
  /* bandes de rangées à remplacer */
  let R=B.filter(b=>b[0]<best+f&&b[2]>best).map(b=>[(b[1]-I)/(1-2*I)-.022,(b[3]-I)/(1-2*I)+.022]).sort((a,b)=>a[0]-b[0]),Z=[];for(const r of R){const l=Z.at(-1);if(l&&r[0]<l[1]+.01)l[1]=Math.max(l[1],r[1]);else Z.push(r)}
  for(let[a,b]of Z){a=Math.max(0,a);b=Math.min(1,b);const ya=y(a)/ih,yb=y(b)/ih;let alt=null;for(let o=I;o+f<=1-I;o+=.01)if(!hit(o,ya,yb)&&(alt===null||Math.abs(o-best)<Math.abs(alt-best)))alt=o;
    if(alt!==null){put((z,w,h)=>z.drawImage(m,alt*iw,ya*ih,f*iw,(yb-ya)*ih,0,0,w,h),a,b,1);continue}
    /* sinon la marge libre, retournée en miroir autant de fois qu'il faut */
    const l=Math.min(1,...B.filter(q=>q[1]<yb&&q[3]>ya).map(q=>q[0]))-I,r=1-I-Math.max(0,...B.filter(q=>q[1]<yb&&q[3]>ya).map(q=>q[2])),g=Math.max(l,r);
    if(g>.035){const o=l>=r?I:1-I-g,n=Math.ceil(f/g);put((z,w,h)=>{for(let i=0;i<n;i++){z.save();const t=w*g/f;if(i%2){z.translate(t*(i+1),0);z.scale(-1,1)}else z.translate(t*i,0);z.drawImage(m,o*iw,ya*ih,g*iw,(yb-ya)*ih,0,0,t+.6,h);z.restore()}},a,b,1);continue}
    /* sinon on relie ce qu'il y a au-dessus et au-dessous */
    put((z,w,h)=>{const k=ih*.012;if(a>0){z.drawImage(m,best*iw,Math.max(0,ya*ih-k),f*iw,k,0,0,w,h)}if(b<1){const t=cv(w,h),u=t.getContext('2d');u.drawImage(m,best*iw,Math.min(ih-k,yb*ih),f*iw,k,0,0,w,h);if(a>0){const g=u.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0000');g.addColorStop(1,'#000');u.globalCompositeOperation='destination-in';u.fillStyle=g;u.fillRect(0,0,w,h)}z.drawImage(t,0,0)}},a,b,1)}};
const publish=(b,w,h,k,m,S)=>{const[T,A,O]=S,W=Math.round(w*k),H=Math.round(h*k),tall=Math.min(150,W*1.1),t=T.map(q=>letters(m,q,tall)),real=t.length>0&&t.every(Boolean),c=cv(W,H),x=c.getContext('2d',{willReadFrequently:true}),[ff,fw,up]=kind(b),f=Math.min(.5,w/(h*m.width/m.height));scenery(x,W,H,m,O,f);
  const mean=(a,b)=>{const y=Math.max(0,Math.round(a*H)),d=x.getImageData(0,y,W,Math.max(1,Math.round((b-a)*H))).data,s=[0,0,0];let n=0,e=0;for(let i=0;i<d.length;i+=52){s[0]+=d[i];s[1]+=d[i+1];s[2]+=d[i+2];n++}const v=s.map(q=>q/n);for(let i=0;i<d.length;i+=52)e+=far([d[i],d[i+1],d[i+2]],v);return{v,e:e/n}};
  const fr=!/^(anglais|english)/i.test(b.lang||''),n=num(b.id),pad=.055,L=H*(1-2*pad),au=A.map(q=>letters(m,q,tall*.6)),own=au.length&&au.every(Boolean),al=L*(own||b.author?.27:0),tl=L-al-H*.035;
  const span=fr?[pad,pad+tl/H]:[1-pad-tl/H,1-pad],as=fr?[1-pad-al/H,1-pad]:[pad,pad+al/H],W0=[252,249,242],B0=[20,17,17],toward=(c,to,bg,least)=>{for(let i=0;i<20&&ct(c,bg)<least;i++)c=c.map((v,j)=>v+(to[j]-v)*.13);return c};
  /* un seul voile sur toute la tranche, dans la couleur du décor : le titre reste lisible sans dégradé */
  const face=real?t.reduce((a,c)=>c.width*c.height>a.width*a.height?c:a).tone:null,all=mean(0,1),lightInk=face?ct(face,all.v)>1.9?lum(face)>lum(all.v):lum(all.v)<.32:lum(all.v)<.3,grey=(all.v[0]+all.v[1]+all.v[2])/3,rich=all.v.map(c=>Math.max(0,Math.min(255,grey+(c-grey)*1.5))),far0=lightInk?rich.map(c=>c*.36):rich.map(c=>c+(255-c)*.74),veil=Math.min(.74,Math.max(0,(all.e-10)/70)+(face?Math.max(0,(4.5-ct(face,all.v))*.1):0));if(veil>.04){x.fillStyle=css(far0,veil);x.fillRect(0,0,W,H)}
  const plain=lightInk?W0:B0,place=(set,sp,tone)=>{const g=mean(...sp),ink=ct(tone,g.v)<6||(lum(tone)>lum(g.v))!==lightInk?toward(tone,plain,g.v,7.5):null;x.save();x.translate(W/2,(sp[0]+sp[1])/2*H);x.rotate(fr?-Math.PI/2:Math.PI/2);set(ink,tone);x.restore()};
  let bt=real?compose(t,tl,W*.8):null,th=W*.5,cap=face;if(bt)place(ink=>stamp(x,bt,0,ink),span,face);
  else{/* titre recomposé, dans la couleur la plus marquante de la couverture */const title=(t=>up?t.toLocaleUpperCase('fr'):t)(b.title.replace(/\s+[-–]\s+tome/i,' tome')),g=mean(...span),r=read(m),tone=r.all.filter(o=>o.n>.004&&ct(o.v,g.v)>4&&lum(o.v)>lum(g.v)===lightInk).map(o=>({v:o.v,s:Math.sqrt(o.n)*(40+sat(o.v))})).sort((a,b)=>b.s-a.s)[0]?.v??plain;cap=tone;
    place((ink,tone)=>{const set=s=>x.font=`${fw} ${s}px ${ff}, Georgia, serif`;let s=Math.min(24*k,W*.66),l;for(;s>4*k;s-=.4*k){set(s);l=lines(x,title,tl);if(Math.max(...l.map(t=>x.measureText(t).width))<=tl&&l.length*s*1.02<=W*.84&&(l.length===1||s<=W*.42))break}th=s;x.textAlign='center';x.textBaseline='middle';x.fillStyle=css(ink??tone);l.forEach((t,i)=>x.fillText(t,0,(i-(l.length-1)/2)*s*1.04+s*.04,tl))},span,tone)}
  
  const ba=own?compose(au,al,Math.min(W*.5,(bt?bt.H*bt.s:th)*.9)):null;if(ba)place(ink=>stamp(x,ba,0,ink),as,au[0].tone);
  else if(b.author)place((ink,tone,plain)=>{const who=b.author.split(/,|&/)[0].trim().toLocaleUpperCase('fr');let z=Math.min(W*.36,11.5*k);x.font=`600 ${z}px Figtree, sans-serif`;const q=x.measureText(who).width;if(q>al){z*=al/q;x.font=`600 ${z}px Figtree, sans-serif`}x.textAlign='center';x.textBaseline='middle';x.fillStyle=css(ink??tone);x.fillText(who,0,z*.05)},as,cap??plain);
  finish(x,W,H,n,k,false);return c};

/* ---------- l'image d'une tranche, debout ou couchée ---------- */
const made=new Map(),drop=id=>{for(const k of made.keys())if(k.startsWith(id+'|'))made.delete(k)};
const flat=(c,fr)=>{const o=cv(c.height,c.width),x=o.getContext('2d');x.translate(o.width/2,o.height/2);x.rotate(fr?Math.PI/2:-Math.PI/2);x.drawImage(c,-c.width/2,-c.height/2);return o};
/* une tranche à la fois, jamais pendant que la porte se prépare : l'écran reste fluide */
let line=Promise.resolve();const calm=f=>{const r=line.then(async()=>{do await new Promise(r=>setTimeout(r,document.querySelector('#porte:not(.la)')?60:8));while(document.querySelector('#porte:not(.la)'));return f()});line=r.catch(()=>{});return r};
const draw=async(b,w,h,k,later)=>{if(b.dos){const m=await picture(b.dos.i),c=cv(w*k,h*k),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(m,0,0,c.width,c.height);finish(x,c.width,c.height,0,k,true);return c}
  const[f,g]=kind(b);await Promise.all([document.fonts.load(`${g} 20px ${f}`,b.title),document.fonts.load('600 20px Figtree')]).catch(()=>{});const all=await where();for(const u of app.srcs(b))try{const m=await turn(()=>picture(u)),id=/id\/(\d+)-/.exec(u)?.[1],S=id&&Object.hasOwn(all,id)?all[id]:null;if(S!==null)return await calm(()=>publish(b,w,h,k,m,unpack(S)));later?.(await calm(()=>print(b,w,h,k,m)));const t=await calm(()=>seek(id??'p'+num(u.slice(-300)),m));return await calm(()=>publish(b,w,h,k,m,unpack(t)))}catch(e){console.warn(e)}return null};
const look=new IntersectionObserver(l=>{for(const e of l)if(e.isIntersecting){look.unobserve(e.target);e.target.go?.()}},{rootMargin:'500px'});
/* pose une tranche dans el ; w et h sont les mesures du livre debout, u la taille d'une unité à l'écran */
const put=(el,b,w,h,u,lying)=>{const k=Math.max(2,Math.min(3,devicePixelRatio||2))*u,key=[b.id,Math.round(w*10),Math.round(h*10),lying?1:0,k.toFixed(2),b.dos?num(b.dos.i.slice(-90)):app.srcs(b)[0]?.slice(-40)??'',b.title,b.author,b.genre].join('|'),set=c=>{c.className='tr';c.setAttribute('aria-hidden','true');el.querySelector('.tr')?.remove();el.prepend(c)},fr=!/^(anglais|english)/i.test(b.lang||''),lay=c=>lying?flat(c,fr):c;
  if(made.has(key))return set(made.get(key));set(lay(print(b,w,h,k,null)));el.go=async()=>{const c=await draw(b,w,h,k,c=>el.isConnected&&set(lay(c))).catch(e=>(console.warn(e),null));if(!c)return;const o=lay(c);if(made.size>400)made.clear();made.set(key,o);if(el.isConnected)set(o)};look.observe(el)};

/* ---------- photographier la vraie tranche : on place quatre points sur les coins, la photo est redressée ---------- */
let P=null;
const open=async(b,file)=>{try{const m=await bitmap(file),k=Math.min(1,1500/Math.max(m.width,m.height)),c=cv(m.width*k,m.height*k);c.getContext('2d').drawImage(m,0,0,c.width,c.height);P={b,c,q:[[.4,.12],[.6,.12],[.6,.88],[.4,.88]]}}catch(e){console.error(e);return say(tx('Cette photo n’a pas pu être ouverte.'))}
  show(head(tx('La vraie tranche'))+`<p class="soft">${tx`Place les quatre points sur les coins de la tranche de «&nbsp;${esc(b.title)}&nbsp;».`}</p><div class="coins"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon/></svg>${[tx('haut gauche'),tx('haut droit'),tx('bas droit'),tx('bas gauche')].map((n,i)=>`<button data-coin="${i}" aria-label="${tx`Coin ${n}`}"></button>`).join('')}</div><button class="main" data-tr="ok">${tx`Mettre sur mon étagère`}</button>`);
  const z=dlg.querySelector('.coins');P.c.className='photo';z.prepend(P.c);z.style.aspectRatio=P.c.width+'/'+P.c.height;z.style.width=`min(100%,${(58*P.c.width/P.c.height).toFixed(1)}dvh)`;move()};
const move=()=>{const z=dlg.querySelector('.coins');P.q.forEach(([x,y],i)=>{const e=z.querySelector(`[data-coin="${i}"]`);e.style.left=x*100+'%';e.style.top=y*100+'%'});z.querySelector('polygon').setAttribute('points',P.q.map(p=>p.map(v=>v*100).join()).join(' '))};
document.addEventListener('pointerdown',e=>{const t=e.target.closest?.('[data-coin]');if(!t||!P)return;e.preventDefault();t.setPointerCapture(e.pointerId);const i=+t.dataset.coin,r=t.parentNode.getBoundingClientRect(),dx=P.q[i][0]-(e.clientX-r.left)/r.width,dy=P.q[i][1]-(e.clientY-r.top)/r.height,mv=v=>{const r=t.parentNode.getBoundingClientRect();P.q[i]=[(v.clientX-r.left)/r.width+dx,(v.clientY-r.top)/r.height+dy].map(n=>Math.max(0,Math.min(1,n)));move()},end=()=>{t.removeEventListener('pointermove',mv);t.removeEventListener('pointerup',end);t.removeEventListener('pointercancel',end)};t.addEventListener('pointermove',mv);t.addEventListener('pointerup',end);t.addEventListener('pointercancel',end)});
const solve=A=>{const n=A.length;for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(A[j][i])>Math.abs(A[p][i]))p=j;[A[i],A[p]]=[A[p],A[i]];if(Math.abs(A[i][i])<1e-9)throw Error('coins');for(let j=0;j<n;j++)if(j!==i){const f=A[j][i]/A[i][i];for(let k=i;k<=n;k++)A[j][k]-=f*A[i][k]}}return A.map((r,i)=>r[n]/r[i])};
const straighten=()=>{const s=P.c,q=P.q.map(([x,y])=>[x*s.width,y*s.height]),L=(a,b)=>Math.hypot(q[a][0]-q[b][0],q[a][1]-q[b][1]),across=(L(0,1)+L(3,2))/2,down=(L(0,3)+L(1,2))/2,side=across>down,r=Math.max(.04,Math.min(.6,side?down/across:across/down)),W=side?H0:Math.round(H0*r),H=side?Math.round(H0*r):H0;
  const A=[];[[0,0],[W,0],[W,H],[0,H]].forEach(([u,v],i)=>{const[x,y]=q[i];A.push([u,v,1,0,0,0,-u*x,-v*x,x],[0,0,0,u,v,1,-u*y,-v*y,y])});const[a,b,c,d,e,f,g,h]=solve(A),src=s.getContext('2d').getImageData(0,0,s.width,s.height),o=cv(W,H),x=o.getContext('2d'),D=x.createImageData(W,H),S=src.data,w4=s.width*4;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=i+.5,v=j+.5,t=g*u+h*v+1,X=Math.max(0,Math.min(s.width-1.01,(a*u+b*v+c)/t-.5)),Y=Math.max(0,Math.min(s.height-1.01,(d*u+e*v+f)/t-.5)),x0=X|0,y0=Y|0,fx=X-x0,fy=Y-y0,p=y0*w4+x0*4,z=(j*W+i)*4;for(let k=0;k<3;k++)D.data[z+k]=(S[p+k]*(1-fx)+S[p+4+k]*fx)*(1-fy)+(S[p+w4+k]*(1-fx)+S[p+w4+4+k]*fx)*fy;D.data[z+3]=255}
  x.putImageData(D,0,0);const fr=!/^(anglais|english)/i.test(P.b.lang||''),up=side?flat(o,!fr):o;return{i:up.toDataURL('image/jpeg',.8),r:+r.toFixed(3)}};
document.addEventListener('change',e=>{if(e.target.id!=='tr-photo'||!e.target.files[0])return;const b=app.book(e.target.dataset.id);if(b)open(b,e.target.files[0])});
document.addEventListener('click',e=>{const t=e.target.closest?.('[data-tr]');if(!t)return;if(t.dataset.tr==='ok'&&P){let v;try{v=straighten()}catch(x){return say(tx('Place les quatre points sur les coins de la tranche.'))}const b=P.b;P=null;if(app.dos(b.id,v)){drop(b.id);dlg.close();app.done(b.id);say(tx('La vraie tranche est sur ton étagère'))}}else if(t.dataset.tr==='non'){const id=t.dataset.id;if(app.dos(id,null)){drop(id);dlg.close();say(tx('Photo retirée'))}}});
const field=b=>`<label class="pick quiet">${b.dos?tx('Reprendre la photo de la tranche'):tx('Photographier la vraie tranche')}<input id="tr-photo" data-id="${esc(b.id)}" type="file" accept="image/*"></label>${b.dos?`<button class="link" data-tr="non" data-id="${esc(b.id)}" style="text-decoration:underline">${tx`Retirer la photo de la tranche`}</button>`:''}`;
return{put,field,photo:picture,image:draw,plain:(b,w,h,k)=>print(b,w,h,k,null)}};
/* ce qui vient d'une sauvegarde est vérifié avant d'être gardé */
globalThis.Tranches.clean=d=>/^data:image\/jpeg;base64,[\w+/=]+$/.test(d?.i??'')&&d.r>=.04&&d.r<=.6?{i:d.i,r:+d.r}:null;
