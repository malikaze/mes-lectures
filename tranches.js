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
  let r=await fetch(u.replace('-M.jpg','-L.jpg'),{cache:'reload'}).catch(()=>null);if(!r?.ok)r=await fetch(u,{cache:'reload'});if(!r.ok)throw Error(r.status);const m=await bitmap(await r.blob()),k=Math.min(1,480/m.height),c=cv(m.width*k,m.height*k);if(c.width<20)throw Error('vide');c.getContext('2d').drawImage(m,0,0,c.width,c.height);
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
    if(w/k>25&&n%3)for(let i=0;i<1+n%3;i++){const a=w*(.3+.4*((n>>i*3)%10)/10);for(const[o,c]of[[0,'#ffffff30'],[k*.45,'#00000026']]){x.strokeStyle=c;x.lineWidth=k*.4;x.beginPath();x.moveTo(a+o,0);for(let j=1;j<=12;j++)x.lineTo(a+o+Math.sin(j*2.1+n+i)*k*.28,h*j/12);x.stroke()}}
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
  let foot=H-7*k;/* marque au pied */const R=Math.min(4.2,w*.14)*k,mark=()=>{const y=H-9*k-R;x.strokeStyle=x.fillStyle=css(second,.9);x.lineWidth=k*.55;x.beginPath();if(n%4===0){x.arc(W/2,y,R,0,7);x.stroke();x.beginPath();x.arc(W/2,y,R*.45,0,7);x.fill()}else if(n%4===1){x.moveTo(W/2,y-R);x.lineTo(W/2+R*.8,y);x.lineTo(W/2,y+R);x.lineTo(W/2-R*.8,y);x.closePath();x.fill()}else if(n%4===2){for(const u of[-1,1]){x.moveTo(W/2,y+R*.7);x.quadraticCurveTo(W/2+u*R*.6,y+R*.2,W/2+u*R*1.1,y+R*.5);x.lineTo(W/2+u*R*1.1,y-R*.7);x.quadraticCurveTo(W/2+u*R*.6,y-R,W/2,y-R*.5)}x.stroke()}else{x.rect(W/2-R*.75,y-R*.75,R*1.5,R*1.5);x.stroke();x.fillRect(W/2-R*.3,y-R*.3,R*.6,R*.6)}};if(w>=17){mark();foot=H-14*k-2*R}
  let topY=7*k;if(!m||n%5===0&&!art){x.fillStyle=css(ink,.75);for(const y of[5,7.2]){x.fillRect(0,y*k,W,k*(y===5?.9:.35));x.fillRect(0,H-y*k,W,k*(y===5?.9:.35))}topY=13*k;foot=Math.min(foot,H-13*k)}
  /* le titre monte sur un livre français, descend sur un livre anglais */
  const L=foot-topY,fr=!/^(anglais|english)/i.test(b.lang||''),name=b.author.split(/,|&/)[0].trim(),title=(t=>up?t.toLocaleUpperCase('fr'):t)(b.title.replace(/\s+[-–]\s+tome/i,' tome'));
  x.save();x.translate(W/2,topY+L/2);x.rotate(fr?-Math.PI/2:Math.PI/2);x.textBaseline='middle';
  let az=Math.max(5.2,Math.min(8,w*.27))*k;x.font=`600 ${az}px Figtree, sans-serif`;let who=name.toLocaleUpperCase('fr');if(x.measureText(who).width>L*.42)who=who.split(' ').at(-1);let aw=x.measureText(who).width;if(aw>L*.42){az*=L*.42/aw;x.font=`600 ${az}px Figtree, sans-serif`;aw=L*.42}if(w<13)aw=0;
  if(other&&aw){x.save();x.setTransform(1,0,0,1,0,0);const y0=fr?foot-aw-7*k:0,y1=fr?H:topY+aw+7*k;x.fillStyle=css(other);x.fillRect(0,y0,W,y1-y0);x.fillStyle=css(plainInk,.5);x.fillRect(0,fr?y0:y1,W,k*.5);second=ct(W0,other)>=ct(B0,other)?W0:B0;if(fr&&w>=17)mark();x.restore()}
  const room=L-(aw?aw+(other?11:6)*k:0),set=s=>x.font=`${fw} ${s}px ${ff}, Georgia, serif`;let s=Math.min(19,w*.6)*k,l;for(;s>4*k;s-=.4*k){set(s);l=lines(x,title,room);const tall=l.length*s*1.02;if(Math.max(...l.map(t=>x.measureText(t).width))<=room&&tall<=W*.82&&(l.length===1||s<=W*.4))break}
  const over=Math.max(...l.map(t=>x.measureText(t).width));const tx=fr?L/2-room/2:-L/2+room/2,ax=fr?-L/2+aw/2:L/2-aw/2;x.textAlign='center';if(art){x.shadowColor=lum(ink)>.4?'#000a':'#fff8';x.shadowBlur=k*1.6}
  const tX=tx,sg=1;x.fillStyle=css(ink);l.forEach((t,i)=>x.fillText(t,tX*sg,(i-(l.length-1)/2)*s*1.04+s*.04,Math.max(room,1)));if(aw){x.font=`600 ${az}px Figtree, sans-serif`;x.fillStyle=css(second,.95);x.fillText(who,ax,az*.04)}x.restore();
  finish(x,W,H,n,k,false);return c};

/* ---------- l'image d'une tranche, debout ou couchée ---------- */
const made=new Map(),drop=id=>{for(const k of made.keys())if(k.startsWith(id+'|'))made.delete(k)};
const flat=(c,fr)=>{const o=cv(c.height,c.width),x=o.getContext('2d');x.translate(o.width/2,o.height/2);x.rotate(fr?Math.PI/2:-Math.PI/2);x.drawImage(c,-c.width/2,-c.height/2);return o};
const draw=async(b,w,h,k)=>{if(b.dos){const m=await picture(b.dos.i),c=cv(w*k,h*k),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(m,0,0,c.width,c.height);finish(x,c.width,c.height,0,k,true);return c}
  const[f,g]=kind(b);await Promise.all([document.fonts.load(`${g} 20px ${f}`,b.title),document.fonts.load('600 20px Figtree')]).catch(()=>{});for(const u of app.srcs(b))try{return print(b,w,h,k,await turn(()=>picture(u)))}catch(e){}return null};
const look=new IntersectionObserver(l=>{for(const e of l)if(e.isIntersecting){look.unobserve(e.target);e.target.go?.()}},{rootMargin:'500px'});
/* pose une tranche dans el ; w et h sont les mesures du livre debout, u la taille d'une unité à l'écran */
const put=(el,b,w,h,u,lying)=>{const k=Math.max(2,Math.min(3,devicePixelRatio||2))*u,key=[b.id,Math.round(w*10),Math.round(h*10),lying?1:0,k.toFixed(2),b.dos?num(b.dos.i.slice(-90)):app.srcs(b)[0]?.slice(-40)??'',b.title,b.author,b.genre].join('|'),set=c=>{c.className='tr';c.setAttribute('aria-hidden','true');el.querySelector('.tr')?.remove();el.prepend(c)},fr=!/^(anglais|english)/i.test(b.lang||''),lay=c=>lying?flat(c,fr):c;
  if(made.has(key))return set(made.get(key));set(lay(print(b,w,h,k,null)));el.go=async()=>{const c=await draw(b,w,h,k).catch(e=>(console.warn(e),null));if(!c)return;const o=lay(c);if(made.size>400)made.clear();made.set(key,o);if(el.isConnected)set(o)};look.observe(el)};

/* ---------- photographier la vraie tranche : on place quatre points sur les coins, la photo est redressée ---------- */
let P=null;
const open=async(b,file)=>{try{const m=await bitmap(file),k=Math.min(1,1500/Math.max(m.width,m.height)),c=cv(m.width*k,m.height*k);c.getContext('2d').drawImage(m,0,0,c.width,c.height);P={b,c,q:[[.4,.12],[.6,.12],[.6,.88],[.4,.88]]}}catch(e){console.error(e);return say('Cette photo n’a pas pu être ouverte.')}
  show(head('La vraie tranche')+`<p class="soft">Place les quatre points sur les coins de la tranche de «&nbsp;${esc(b.title)}&nbsp;».</p><div class="coins"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon/></svg>${['haut gauche','haut droit','bas droit','bas gauche'].map((n,i)=>`<button data-coin="${i}" aria-label="Coin ${n}"></button>`).join('')}</div><button class="main" data-tr="ok">Mettre sur mon étagère</button>`);
  const z=dlg.querySelector('.coins');P.c.className='photo';z.prepend(P.c);z.style.aspectRatio=P.c.width+'/'+P.c.height;z.style.width=`min(100%,${(58*P.c.width/P.c.height).toFixed(1)}dvh)`;move()};
const move=()=>{const z=dlg.querySelector('.coins');P.q.forEach(([x,y],i)=>{const e=z.querySelector(`[data-coin="${i}"]`);e.style.left=x*100+'%';e.style.top=y*100+'%'});z.querySelector('polygon').setAttribute('points',P.q.map(p=>p.map(v=>v*100).join()).join(' '))};
document.addEventListener('pointerdown',e=>{const t=e.target.closest?.('[data-coin]');if(!t||!P)return;e.preventDefault();t.setPointerCapture(e.pointerId);const i=+t.dataset.coin,r=t.parentNode.getBoundingClientRect(),dx=P.q[i][0]-(e.clientX-r.left)/r.width,dy=P.q[i][1]-(e.clientY-r.top)/r.height,mv=v=>{const r=t.parentNode.getBoundingClientRect();P.q[i]=[(v.clientX-r.left)/r.width+dx,(v.clientY-r.top)/r.height+dy].map(n=>Math.max(0,Math.min(1,n)));move()},end=()=>{t.removeEventListener('pointermove',mv);t.removeEventListener('pointerup',end);t.removeEventListener('pointercancel',end)};t.addEventListener('pointermove',mv);t.addEventListener('pointerup',end);t.addEventListener('pointercancel',end)});
const solve=A=>{const n=A.length;for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(A[j][i])>Math.abs(A[p][i]))p=j;[A[i],A[p]]=[A[p],A[i]];if(Math.abs(A[i][i])<1e-9)throw Error('coins');for(let j=0;j<n;j++)if(j!==i){const f=A[j][i]/A[i][i];for(let k=i;k<=n;k++)A[j][k]-=f*A[i][k]}}return A.map((r,i)=>r[n]/r[i])};
const straighten=()=>{const s=P.c,q=P.q.map(([x,y])=>[x*s.width,y*s.height]),L=(a,b)=>Math.hypot(q[a][0]-q[b][0],q[a][1]-q[b][1]),across=(L(0,1)+L(3,2))/2,down=(L(0,3)+L(1,2))/2,side=across>down,r=Math.max(.04,Math.min(.6,side?down/across:across/down)),W=side?H0:Math.round(H0*r),H=side?Math.round(H0*r):H0;
  const A=[];[[0,0],[W,0],[W,H],[0,H]].forEach(([u,v],i)=>{const[x,y]=q[i];A.push([u,v,1,0,0,0,-u*x,-v*x,x],[0,0,0,u,v,1,-u*y,-v*y,y])});const[a,b,c,d,e,f,g,h]=solve(A),src=s.getContext('2d').getImageData(0,0,s.width,s.height),o=cv(W,H),x=o.getContext('2d'),D=x.createImageData(W,H),S=src.data,w4=s.width*4;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=i+.5,v=j+.5,t=g*u+h*v+1,X=Math.max(0,Math.min(s.width-1.01,(a*u+b*v+c)/t-.5)),Y=Math.max(0,Math.min(s.height-1.01,(d*u+e*v+f)/t-.5)),x0=X|0,y0=Y|0,fx=X-x0,fy=Y-y0,p=y0*w4+x0*4,z=(j*W+i)*4;for(let k=0;k<3;k++)D.data[z+k]=(S[p+k]*(1-fx)+S[p+4+k]*fx)*(1-fy)+(S[p+w4+k]*(1-fx)+S[p+w4+4+k]*fx)*fy;D.data[z+3]=255}
  x.putImageData(D,0,0);const fr=!/^(anglais|english)/i.test(P.b.lang||''),up=side?flat(o,!fr):o;return{i:up.toDataURL('image/jpeg',.8),r:+r.toFixed(3)}};
document.addEventListener('change',e=>{if(e.target.id!=='tr-photo'||!e.target.files[0])return;const b=app.book(e.target.dataset.id);if(b)open(b,e.target.files[0])});
document.addEventListener('click',e=>{const t=e.target.closest?.('[data-tr]');if(!t)return;if(t.dataset.tr==='ok'&&P){let v;try{v=straighten()}catch(x){return say('Place les quatre points sur les coins de la tranche.')}const b=P.b;P=null;if(app.dos(b.id,v)){drop(b.id);dlg.close();app.done(b.id);say('La vraie tranche est sur ton étagère')}}else if(t.dataset.tr==='non'){const id=t.dataset.id;if(app.dos(id,null)){drop(id);dlg.close();say('Photo retirée')}}});
const field=b=>`<label class="pick quiet">${b.dos?'Reprendre la photo de la tranche':'Photographier la vraie tranche'}<input id="tr-photo" data-id="${esc(b.id)}" type="file" accept="image/*"></label>${b.dos?`<button class="link" data-tr="non" data-id="${esc(b.id)}" style="text-decoration:underline">Retirer la photo de la tranche</button>`:''}`;
return{put,field}};
/* ce qui vient d'une sauvegarde est vérifié avant d'être gardé */
globalThis.Tranches.clean=d=>/^data:image\/jpeg;base64,[\w+/=]+$/.test(d?.i??'')&&d.r>=.04&&d.r<=.6?{i:d.i,r:+d.r}:null;
