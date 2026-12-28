/* Étagères de la bibliothèque et ordre des blocs. Les livres viennent d'index.html : ici on ne garde que leur place, dans prefs.shelf et prefs.blocs. */
globalThis.Etageres=app=>{
const{$,esc,say,show,head,dlg,draw,cover,tintOf,num,pl,plain}=app,p=()=>app.prefs(),IMG='etageres/';
const STYLE={
  fantasy:{n:'Fantasy',s:tx('Bois foncé, esprit médiéval'),anneau:1,lent:1,haut:1.08,clair:1,deco:['dragon','vase','couronne','cristal','potions','lanterne','bougies'],poudre:'#ffd98a'},
  romance:{n:'Romance',s:tx('Vieille librairie, bois clair'),lent:1,haut:.66,deco:['lampe','globe','bougies','chat','plante'],poudre:'#ffd9a0'},
  noir:{n:tx('Noir'),s:tx('Très simple'),haut:.13,clair:1,deco:['plante','chat','lampe','bougies'],poudre:'#ffffff'},
  blanc:{n:tx('Blanc'),s:tx('Très simple'),haut:.13,deco:['plante','bouquet','chat','globe'],poudre:'#ffffff'},
  classique:{n:tx('Classique'),s:tx('Acajou et laiton'),haut:.92,clair:1,deco:['globe','lampe','sablier','plante','bougies'],poudre:'#ffd9a0'},
  thriller:{n:'Thriller',s:tx('Brique et acier'),haut:.54,clair:1,deco:['loupe','lampe','sablier','bougies','chat'],poudre:'#ff6a5a'},
  sf:{n:'Science-fiction',s:tx('Vaisseau spatial'),haut:.48,clair:1,deco:['fusee','globe','cristal','plante'],poudre:'#7de8ff'}};
/* largeur sur hauteur, puis hauteur sur l'étagère */
const DECO={dragon:[tx('Dragon'),.875,120],vase:[tx('Vase de fleurs séchées'),.672,122],couronne:[tx('Couronne'),1.564,58],cristal:[tx('Boule de cristal'),.739,92],potions:[tx('Potions'),1.054,82],lanterne:[tx('Lanterne'),.52,108],bougies:[tx('Bougies'),.94,84],bouquet:[tx('Bouquet de roses'),.738,120],cloche:[tx('Rose sous cloche'),.581,112],chat:[tx('Chat'),.717,96],plante:[tx('Plante'),.997,106],sablier:[tx('Sablier'),.542,84],globe:[tx('Globe'),.689,106],lampe:[tx('Lampe'),.859,100],fusee:[tx('Fusée'),.463,114],loupe:[tx('Loupe et empreintes'),.932,84]};
const COLL={tous:tx('Tous mes livres'),reading:tx('En cours'),todo:tx('À lire'),done:tx('Lus'),stopped:tx('Abandonnés')};
const me=()=>p().shelf??={},style=()=>pret??(Object.hasOwn(STYLE,me().s)?me().s:'fantasy');let pret=null;
let coll='tous',node=null,rows=[],els=new Map(),U=1,drag=null,range=null,mute=0;

/* ---------- mesures, en unités : 390 = largeur de l'étagère ---------- */
const hexv=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),TR=globalThis.Tranches({...app,tone:b=>hexv(app.tint(b)),done:()=>{}});
const LEFT=29,WIDE=332,FLOOR=19,ROW=168,num2=k=>{let h=7;for(const c of k)h=(h*31+c.charCodeAt(0))>>>0;return h};
const parse=k=>k[0]==='*'?{k,d:k.slice(1)}:{k,id:k.slice(0,-2),p:k.at(-1)};
const noms=()=>({...COLL,...Object.fromEntries(app.miennes().map(n=>['~'+n,n]))});
const books=()=>Object.fromEntries((coll==='tous'?app.all():app.of(coll)).map(b=>[b.id,b]));
const size=(it,B)=>{if(it.d){const[,r,h]=DECO[it.d];return{w:h*r,h}}const b=B[it.id],n=num2(b.id),h=106+n%6*4,e=b.dos?h*b.dos.r:Math.max(17,Math.min(42,12+(b.pages||300)/21));return it.p==='f'?{w:h*.665,h}:it.p==='c'?{w:h,h:Math.max(b.dos?8:17,Math.min(34,e))}:{w:e,h}};
/* une rangée se lit de gauche à droite ; les livres couchés qui se suivent forment une pile */
const groups=(row,B)=>{const g=[];for(const it of row){const s=size(it,B),l=g.at(-1);if(it.p==='c'&&l?.pile&&l.h+s.h<=122){l.l.push({it,...s});l.h+=s.h;l.w=Math.max(l.w,s.w)}else g.push({pile:it.p==='c',l:[{it,...s}],w:s.w,h:s.h})}
  let x=0;g.forEach((a,i)=>{const b=g[i-1];if(b)x+=a.l[0].it.p==='t'&&b.l[0].it.p==='t'?1:6;a.x=x;x+=a.w});g.w=x;return g};
/* ce qui dépasse passe au début de la rangée suivante ; toujours une rangée vide en bas pour poser des livres */
const fit=(R,B)=>{R=R.map(r=>[...r]);for(let i=0;i<R.length;i++)while(R[i].length>1&&groups(R[i],B).w>WIDE){(R[i+1]??=[]).unshift(R[i].pop())}while(R.length>2&&!R.at(-1).length&&!R.at(-2).length)R.pop();while(R.length<3||R.at(-1).length)R.push([]);return R};
const tone=c=>{const[r,g,b]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255),M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m;if(d<.12)return 10+M;const h=M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4;return h};
const auto=(B,by='auteur')=>{const l=Object.values(B),t=b=>plain(b.title),out=[];
  if(by==='couleur')l.map(b=>[tone(app.tint(b)),b]).sort((a,b)=>a[0]-b[0]).forEach(([,b],i)=>out.push({k:b.id+'|'+(i%6===3?'f':'t')}));
  else if(by==='taille')l.sort((a,b)=>size({id:b.id,p:'t'},B).h-size({id:a.id,p:'t'},B).h||b.pages-a.pages).forEach(b=>out.push({k:b.id+'|t'}));
  else{const g=new Map();for(const b of l){const a=plain(b.author).split(' ').at(-1)||'~';g.set(a,[...(g.get(a)??[]),b])}let i=0;
    [...g].sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0])).forEach(([,v])=>{v.sort((a,b)=>t(a).localeCompare(t(b),'fr',{numeric:true}));if(v.length===3&&i%2)v.forEach(b=>out.push({k:b.id+'|c'}));else v.forEach((b,j)=>out.push({k:b.id+'|'+(v.length<3&&(i+j)%3===0||v.length>3&&j===0?'f':'t')}));i++})}
  const D=STYLE[style()].deco.slice(0,Math.max(3,Math.min(5,Math.ceil(l.length/6)))),o=out.map(x=>x.k);D.forEach((d,i)=>o.splice(Math.min(o.length,2+i*Math.max(3,Math.round((o.length+D.length)/D.length))),0,'*'+d));
  const R=[[]];for(const k of o){const r=R.at(-1);if(r.length&&groups([...r,parse(k)],B).w>WIDE)R.push([parse(k)]);else r.push(parse(k))}return R};
/* l'étagère Romance n'a plus de roses : les anciens objets posés laissent leur place, une seule fois ; ils restent dans Déco */
const sansRoses=()=>{const m=me();if(pret||style()!=='romance'||m.lib)return;m.lib=1;for(const k in m.r??{}){const R=m.r[k];if(!Array.isArray(R))continue;const la=new Set(R.flat());m.r[k]=R.map(r=>Array.isArray(r)?r.map(x=>{const n={'*bouquet':'*lampe','*cloche':'*globe'}[x];return!n?x:la.has(n)?null:n}).filter(Boolean):r)}app.save()};
const load=()=>{sansRoses();const B=books(),s=me().r?.[coll];if(!s)return fit(auto(B),B);const seen=new Set(),R=s.filter(Array.isArray).map(r=>r.map(parse).filter(i=>{const id=i.d??i.id;if(seen.has(id)||!(i.d?Object.hasOwn(DECO,i.d):Object.hasOwn(B,i.id)))return false;return seen.add(id)}));
  const more=Object.keys(B).filter(id=>!seen.has(id)).map(id=>({k:id+'|t',id,p:'t'}));if(more.length){let r=R.findLastIndex(r=>r.length);if(r<0)r=0;(R[r]??=[]).push(...more)}return fit(R,B)};
const keep=()=>{(me().r??={})[coll]=rows.map(r=>r.map(i=>i.k));while(me().r[coll].length>1&&!me().r[coll].at(-1).length)me().r[coll].pop();app.save()};

/* ---------- affichage ---------- */
const deco=(d,c='')=>`<img class="${c}" src="${IMG}d-${d}.webp" alt="" draggable="false">`;
const make=(it,B)=>{const e=document.createElement('div');if(it.d){e.innerHTML=`<button class="it o" data-k="${it.k}" aria-label="${DECO[it.d][0]}">${deco(it.d)}</button>`;return e.firstChild}
  const b=B[it.id],s=size(it,B),c=it.p;
  if(c==='f')e.innerHTML=`<button class="it f" data-k="${esc(it.k)}" aria-label="${esc(b.title)}">${cover(b)}</button>`;
  else{e.innerHTML=`<button class="it ${c}" data-k="${esc(it.k)}" aria-label="${esc(b.title)}"></button>`;TR.put(e.firstChild,b,c==='t'?s.w:s.h,c==='t'?s.h:s.w,U,c==='c')}
  return e.firstChild};
const at=(x,y)=>`translate(${(x*U).toFixed(2)}px,${(y*U).toFixed(2)}px)`;
/* place chaque objet ; un trou reste ouvert là où le livre tenu va tomber */
const place=(R,B)=>{const box=node.querySelector('.poses'),live=new Set();R.forEach((r,j)=>groups(r,B).forEach(g=>{let up=0;for(const q of g.l){const k=q.it.k;live.add(k);let e=els.get(k);if(!e){e=make(q.it,B);els.set(k,e);box.append(e)}
    const y=(j+1)*ROW-FLOOR-up-q.h;up+=q.h;e.style.width=q.w*U+'px';e.style.height=q.h*U+'px';if(drag?.k===k){drag.home=[LEFT+g.x,y];continue}e.style.transform=at(LEFT+g.x+(g.w-q.w)/2*(g.pile?.4:0),y)}}));
  for(const[k,e]of els)if(!live.has(k)&&drag?.k!==k){e.remove();els.delete(k)}
  const c=node.querySelector('.rangs'),n=STYLE[style()].rangs??1;while(c.children.length>R.length)c.lastChild.remove();while(c.children.length<R.length){const i=document.createElement('i');i.style.backgroundImage=`url(${IMG}${style()}-rang${c.children.length%n+1}.webp)`;c.append(i)}
  box.style.height=c.style.height=R.length*ROW*U+'px'};
const paint=()=>{if(!node)return;if(!Object.hasOwn(noms(),coll))coll='tous';const B=books();rows=load();els.clear();const s=STYLE[style()],nb=Object.keys(B).length;node.className='etag k-'+style();node.innerHTML=`<div class="barre"><label class="quoi"><select id="sh-coll" aria-label="${tx`Livres à montrer`}">${Object.entries(noms()).map(([k,v])=>`<option value="${app.esc(k)}" ${k===coll?'selected':''}>${app.esc(v)}</option>`).join('')}</select><small>${pl(nb,'livre')}</small></label><button data-sh="style">${tx`Style`}</button><button data-sh="deco">${tx`Déco`}</button></div>${coll[0]==='~'?`<button class="cadenas" data-liste="${app.esc(coll.slice(1))}">${tx`Modifier cette liste`}</button>`:''}${app.cadenas(coll)}
  <div class="meuble"><img class="haut" src="${IMG}${style()}-haut.webp" alt="" style="aspect-ratio:3.9/${s.haut}"><div class="corps"><div class="rangs"></div><div class="poses"></div></div></div><p class="aide">${nb?tx('Garde le doigt sur un livre pour le déplacer. Touche-le pour le tourner.'):tx('Aucun livre ici pour l’instant.')}</p>`;measure();place(rows,B)};
const measure=()=>{U=node.querySelector('.corps').clientWidth/390||1;node.style.setProperty('--u',U+'px')};
const refresh=()=>{const B=books();rows=load();els.forEach(e=>e.remove());els.clear();place(rows,B)};
addEventListener('resize',()=>{if(node?.isConnected&&!drag){measure();place(rows,books())}});

/* ---------- déplacer avec le doigt ---------- */
const spot=(cx,cy,B)=>{const r=Math.max(0,Math.min(drag.base.length-1,Math.floor(cy/ROW))),g=groups(drag.base[r],B),x=cx-LEFT;let n=0;for(const a of g){if(drag.it.p==='c'&&a.pile&&x>a.x-8&&x<a.x+a.w+8){let y=(r+1)*ROW-FLOOR;for(const q of a.l){if(cy>y-q.h/2)return[r,n];y-=q.h;n++}return[r,n]}if(x<a.x+a.w/2)return[r,n];n+=a.l.length}return[r,n]};
const lift=()=>{const d=drag;if(!d||d.on)return;d.on=true;clearTimeout(d.timer);const B=books();d.B=B;d.it=parse(d.k);d.s=size(d.it,B);d.base=rows.map(r=>r.filter(i=>i.k!==d.k));d.key='';d.el.classList.add('tenu');document.body.classList.add('tient');const r=d.el.getBoundingClientRect();d.gx=(d.x0-r.left)/U;d.gy=(d.y0-r.top)/U;navigator.vibrate?.(8);carry();d.loop=requestAnimationFrame(roll)};
const carry=()=>{const d=drag,o=node.querySelector('.poses').getBoundingClientRect(),x=(d.x-o.left)/U-d.gx,y=(d.y-o.top)/U-d.gy-10;d.tilt=(d.tilt??0)*.8+Math.max(-9,Math.min(9,(d.x-(d.px??d.x))*.9))*.2;d.px=d.x;d.el.style.transform=at(x,y)+` rotate(${d.tilt.toFixed(1)}deg) scale(1.09)`;
  const[r,n]=spot(x+d.s.w/2,y+d.s.h/2,d.B),key=r+':'+n;if(key!==d.key){d.key=key;const R=d.base.map(l=>[...l]);R[r].splice(n,0,d.it);d.next=fit(R,d.B);place(d.next,d.B)}};
const roll=()=>{const d=drag;if(!d?.on)return;const v=d.y<120?-(120-d.y)/7:d.y>innerHeight-150?(d.y-innerHeight+150)/7:0;if(v){const y=scrollY;scrollBy(0,v);if(scrollY!==y)carry()}d.loop=requestAnimationFrame(roll)};
const release=ok=>{const d=drag;if(!d)return;clearTimeout(d.timer);if(!d.on){drag=null;return}cancelAnimationFrame(d.loop);mute=Date.now();document.body.classList.remove('tient');if(ok&&d.next)rows=d.next;else place(rows,d.B);const[x,y]=d.home;d.el.classList.remove('tenu');d.el.classList.add('pose');d.el.style.transform=at(x,y);setTimeout(()=>d.el.classList.remove('pose'),320);drag=null;place(rows,d.B);if(ok)keep()};
const hold=(t,x,y,wait)=>{const el=t.closest?.('.it');if(!el||drag)return null;drag={k:el.dataset.k,el,x0:x,y0:y,x,y,on:false};if(wait)drag.timer=setTimeout(lift,wait);return drag};
document.addEventListener('touchstart',e=>{if(drag){release(false);return}if(e.touches.length>1||!node?.isConnected)return;const q=e.touches[0];hold(e.target,q.clientX,q.clientY,230)},{passive:true});
document.addEventListener('touchmove',e=>{if(!drag)return;const q=e.touches[0],dx=q.clientX-drag.x0,dy=q.clientY-drag.y0;drag.x=q.clientX;drag.y=q.clientY;if(!drag.on){if(Math.abs(dx)<8&&Math.abs(dy)<8)return;if(!e.cancelable||Math.abs(dy)>Math.abs(dx)){release(false);return}lift()}if(e.cancelable)e.preventDefault();carry()},{passive:false});
document.addEventListener('touchend',()=>release(true));document.addEventListener('touchcancel',()=>release(false));
document.addEventListener('mousedown',e=>{if(e.button||!node?.contains(e.target))return;if(hold(e.target,e.clientX,e.clientY))e.preventDefault()});
document.addEventListener('mousemove',e=>{if(!drag)return;drag.x=e.clientX;drag.y=e.clientY;if(!drag.on&&Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)>5)lift();if(drag.on)carry()});document.addEventListener('mouseup',()=>release(true));
document.addEventListener('contextmenu',e=>{if(e.target.closest?.('.it,.bloc,#ranger'))e.preventDefault()});

/* ---------- feuilles : un livre, le style, la déco ---------- */
const POSE={t:tx('Tranche'),f:tx('De face'),c:tx('Couché')};
const sheetBook=k=>{const i=parse(k);if(i.d)return show(head(DECO[i.d][0])+`<div class="un-objet">${deco(i.d)}</div><button class="main" data-sh="oter" data-v="${i.d}">${tx`Retirer de l’étagère`}</button>`);const b=books()[i.id];if(!b)return;
  show(head(tx('Sur l’étagère'))+`<div class="row" style="gap:16px;align-items:flex-start">${cover(b)}<div class="grow"><b class="t">${esc(b.title)}</b><p class="soft">${esc(b.author)}</p></div></div><div class="seg">${Object.entries(POSE).map(([p,n])=>`<button data-sh="pose" data-v="${p}" data-k="${esc(k)}" aria-pressed="${p===i.p}">${n}</button>`).join('')}</div><button class="main" data-open="${esc(b.id)}">${tx`Voir la fiche du livre`}</button>${TR.field(b)}`)};
const sheetStyle=()=>show(head(tx('Choisis ton étagère'))+`<div class="styles">${Object.entries(STYLE).map(([k,s])=>`<button data-sh="prendre" data-v="${k}" aria-pressed="${k===style()}"><img src="${IMG}${k}-porte.webp" alt="" loading="lazy"><b>${tx(s.n)}</b><small>${s.s}</small></button>`).join('')}</div><h2 style="margin:6px 0 0">${tx`Ranger pour moi`}</h2><p class="soft">${tx`Les livres changent de place d’un coup. Tu peux ensuite les bouger un par un.`}</p><div class="row wrap">${['auteur','couleur','taille'].map(k=>`<button class="quiet" data-sh="ranger" data-v="${k}">${tx`Par ${tx(k)}`}</button>`).join('')}</div>`);
const sheetDeco=()=>{const on=new Set(rows.flat().filter(i=>i.d).map(i=>i.d)),mine=STYLE[style()].deco,g=l=>`<div class="objets">${l.map(d=>`<button data-sh="objet" data-v="${d}" aria-pressed="${on.has(d)}"><span>${deco(d)}</span>${DECO[d][0]}</button>`).join('')}</div>`,y=dlg.open&&dlg.querySelector('.objets')?dlg.scrollTop:0;show(head(tx('Déco'))+`<p class="soft">${tx`Touche un objet pour le poser ou le retirer.`}</p><h2 style="margin:0">${tx`Pour ton étagère ${tx(STYLE[style()].n)}`}</h2>${g(mine)}<h2 style="margin:6px 0 0">${tx`Tous les autres`}</h2>${g(Object.keys(DECO).filter(d=>!mine.includes(d)))}`);dlg.scrollTop=y};
const swap=d=>{const B=books(),k='*'+d;if(rows.some(r=>r.some(i=>i.k===k)))rows=rows.map(r=>r.filter(i=>i.k!==k));else{const it=parse(k),o=node.querySelector('.poses').getBoundingClientRect(),from=Math.max(0,Math.min(rows.length-1,Math.floor(-o.top/U/ROW)+1));let r=rows.findIndex((l,i)=>i>=from&&groups([...l,it],B).w<=WIDE);if(r<0)r=rows.findIndex(l=>groups([...l,it],B).w<=WIDE);rows[r<0?rows.length-1:r].push(it)}rows=fit(rows,B);place(rows,B);keep()};
const DO={style:sheetStyle,deco:sheetDeco,objet:d=>{swap(d);sheetDeco()},oter:d=>{swap(d);dlg.close()},
  prendre:k=>{dlg.close();if(!Object.hasOwn(STYLE,k))return;me().s=k;app.save();door();draw()},
  ranger:by=>{const old=me().r?.[coll];rows=fit(auto(books(),by),books());keep();refresh();dlg.close();say(tx`Livres rangés par ${tx(by)}`,()=>{if(old)me().r[coll]=old;else delete me().r[coll];app.save();if(node.isConnected)paint()})},
  pose:(v,k)=>{rows=rows.map(r=>r.map(i=>i.k===k?parse(k.slice(0,-1)+v):i));rows=fit(rows,books());place(rows,books());keep();dlg.close()},
  vue:v=>{me().on=v==='1';app.save();if(me().on)door();draw();scrollTo(0,0)}};
document.addEventListener('click',e=>{if(Date.now()-mute<350){e.stopPropagation();e.preventDefault();return}const it=e.target.closest('.it');if(it&&node?.contains(it))return sheetBook(it.dataset.k);const b=e.target.closest('[data-sh]');if(b&&Object.hasOwn(DO,b.dataset.sh))DO[b.dataset.sh](b.dataset.v,b.dataset.k)},true);
document.addEventListener('change',e=>{if(e.target.id==='sh-coll'){coll=e.target.value;paint()}});
const choice=()=>`<div class="seg vue" role="group" aria-label="${tx`Présentation`}">${[['0',tx('Normal')],['1',tx('Shelf')]].map(([v,n])=>`<button data-sh="vue" data-v="${v}" aria-pressed="${!!me().on===(v==='1')}">${n}</button>`).join('')}</div>`;

/* ---------- la porte : elle s'ouvre, puis on entre ---------- */
const door=()=>{const k=style(),s=STYLE[k],still=matchMedia('(prefers-reduced-motion:reduce)').matches;$('#porte')?.remove();const o=document.createElement('div');o.id='porte';o.className='k-'+k;
  o.innerHTML=`<div class="antre"><div class="lueur"></div><div class="vantaux"><div class="v g"><i></i>${s.anneau?`<img class="anneau" src="${IMG+k}-anneau.webp" alt="">`:''}</div><div class="v d"><i></i></div></div><img class="cadre" alt=""></div><div class="poudre">${Array.from({length:16},(_,i)=>`<i style="left:${(i*37+11)%100}%;top:${28+(i*53)%62}%;--d:${(i*.17%1.4).toFixed(2)}s;--x:${(i%5-2)*22}px;--t:${1+i%4*.5}"></i>`).join('')}</div>`;o.style.setProperty('--p',s.poudre);document.body.append(o);
  const im=o.querySelector('.cadre'),va=new Image,close=()=>{if(!o.isConnected||o.classList.contains('fin'))return;o.classList.add('fin');setTimeout(()=>o.remove(),still?10:380)};im.src=IMG+k+'-cadre.webp';va.src=IMG+k+'-battants.webp';o.addEventListener('click',close);
  Promise.race([Promise.all([im.decode(),va.decode()]).then(()=>true),new Promise(r=>setTimeout(r,3500,false))]).catch(()=>false).then(ok=>{if(!ok)return close();o.querySelectorAll('.v i').forEach(i=>i.style.backgroundImage=`url(${va.src})`);o.classList.add('la');if(still)return setTimeout(close,500);setTimeout(()=>o.classList.add('ouvre'),520);setTimeout(()=>{o.remove()},s.lent?2950:2750)})};

/* ---------- ordre des blocs : appui long, puis glisser ---------- */
const BLOC={read:{stories:tx('Stories'),livres:tx('Mon livre en cours'),jour:tx('Mes pages du jour'),objectif:tx('Mon objectif du jour'),lecteurs:tx('Les lecteurs')},stats:{passee:tx('Ajouter une lecture passée'),but:tx('Mon objectif de l’année'),badges:tx('Mes badges'),calendrier:tx('Mon calendrier'),annee:tx('Mes livres terminés'),genres:tx('Mes genres')}};
const order=page=>{const all=Object.keys(BLOC[page]),l=(p().blocs?.[page]??[]).filter((k,i,a)=>all.includes(k)&&a.indexOf(k)===i);all.forEach((k,i)=>{if(!l.includes(k))l.splice(l.length?Math.min(i,l.length):0,0,k)});return l};
const blocs=(page,m)=>order(page).map(k=>m[k]?`<div class="bloc" data-bloc="${k}">${m[k]}</div>`:'').join('');
const sortMode=(page,key,y)=>{const v=$('#view');range={page,l:order(page).filter(k=>v.querySelector(`[data-bloc="${k}"]`))};document.body.classList.add('range');const d=document.createElement('div');d.id='ranger';d.innerHTML=`<h2 style="margin:0 0 4px">${tx`Range ta page`}</h2><p class="soft">${tx`Glisse un bloc vers le haut ou vers le bas.`}</p><div class="pile2">${range.l.map(k=>`<div class="ligne" data-b="${k}"><span>${BLOC[page][k]}</span><button data-bas="-1" aria-label="${tx`Monter ${BLOC[page][k]}`}">↑</button><button data-bas="1" aria-label="${tx`Descendre ${BLOC[page][k]}`}">↓</button></div>`).join('')}</div><button class="main" id="range-ok">${tx`Terminé`}</button>`;v.after(d);scrollTo(0,0);key?grab(d.querySelector(`[data-b="${key}"]`),y):lay()};
const STEP=66,lay=()=>{const h=$('#ranger .pile2');h.style.height=range.l.length*STEP+'px';for(const e of h.children)if(e!==range.el)e.style.transform=`translateY(${range.l.indexOf(e.dataset.b)*STEP}px)`};
const grab=(el,y)=>{if(!el)return lay();range.el=el;el.classList.add('tenu');lay();slide(y)};
const slide=y=>{const h=$('#ranger .pile2').getBoundingClientRect(),t=Math.max(-20,Math.min(range.l.length*STEP-40,y-h.top-29)),i=Math.max(0,Math.min(range.l.length-1,Math.round(t/STEP))),k=range.el.dataset.b;range.el.style.transform=`translateY(${t}px) scale(1.03)`;if(range.l.indexOf(k)!==i){range.l=range.l.filter(x=>x!==k);range.l.splice(i,0,k);lay()}};
const letGo=()=>{if(!range?.el)return;range.el.classList.remove('tenu');range.el=null;lay();mute=Date.now()};
const done=()=>{const page=range.page,rest=order(page).filter(k=>!range.l.includes(k));(p().blocs??={})[page]=[...range.l,...rest];app.save();range=null;document.body.classList.remove('range');$('#ranger').remove();draw();say(tx('Ta page est rangée'))};
let press=null;const calm=()=>{clearTimeout(press?.t);press=null};
document.addEventListener('touchstart',e=>{calm();const t=e.target,q=e.touches[0];if(e.touches.length>1||!(t instanceof Element))return;if(range){const l=t.closest('.ligne');if(l&&!t.closest('button'))grab(l,q.clientY);return}
  const b=t.closest('.bloc');if(!b||t.closest('input,textarea,select')||!BLOC[app.tab()])return;press={x:q.clientX,y:q.clientY,t:setTimeout(()=>{const y=press.y;press=null;navigator.vibrate?.(12);sortMode(app.tab(),b.dataset.bloc,y)},520)}},{passive:true});
document.addEventListener('touchmove',e=>{const q=e.touches[0];if(range?.el){if(e.cancelable)e.preventDefault();slide(q.clientY)}else if(press&&Math.hypot(q.clientX-press.x,q.clientY-press.y)>9)calm()},{passive:false});
document.addEventListener('touchend',()=>{calm();letGo()});document.addEventListener('touchcancel',()=>{calm();letGo()});
document.addEventListener('mousedown',e=>{if(!range||e.target.closest('button'))return;const l=e.target.closest('.ligne');if(l){e.preventDefault();grab(l,e.clientY)}});document.addEventListener('mousemove',e=>{if(range?.el)slide(e.clientY)});document.addEventListener('mouseup',letGo);
document.addEventListener('click',e=>{if(!range)return;if(e.target.closest('#nav')){done();return}if(e.target.id==='range-ok')return done();const b=e.target.closest('[data-bas]');if(b){const k=b.parentNode.dataset.b,i=range.l.indexOf(k),j=i+ +b.dataset.bas;if(j>=0&&j<range.l.length){[range.l[i],range.l[j]]=[range.l[j],range.l[i]];lay()}}},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-ranger-page]');if(b){dlg.close();const pg=b.dataset.rangerPage;if(app.tab()!==pg||pg==='stats')app.go(pg);sortMode(pg)}});

/* la porte est chargée d'avance pour s'ouvrir sans attendre */
let ready='';const ahead=()=>{const k=style();if(ready===k)return;ready=k;for(const n of['cadre','battants','haut','rang1'])new Image().src=IMG+k+'-'+n+'.webp'};
const mount=tab=>{if(tab==='read')for(const e of document.querySelectorAll('#view .today .spine[data-open]')){const b=app.book(e.dataset.open);if(b)TR.put(e,b,e.clientWidth*.7,e.clientHeight*.7,1/.7,false)}if(me().on||tab==='lib')setTimeout(ahead,600);const on=tab==='lib'&&!!me().on,s=STYLE[style()];document.body.dataset.shelf=on?style():'';document.body.classList.toggle('sombre',on&&!!s.clair);if(!on){node=null;return}const slot=$('#shelf-ici');node=document.createElement('div');slot.replaceWith(node);paint()};
/* l'étagère telle qu'elle est rangée, avec le livre du bilan glissé dans une rangée bien visible : pour l'animation de bilan.js. Rien n'est enregistré. Sans style choisi, la librairie en bois clair */
const tableau=()=>{const avant=coll,choisi=Object.hasOwn(STYLE,me().s??''),s=choisi?me().s:'romance';coll='tous';pret=s;try{const B={...books(),'~bilan':{id:'~bilan',title:'',author:'',pages:400}},R=load().slice(0,5).map(r=>[...r]),n=i=>R[i]?.length??0,j=n(1)>2?1:n(0)?0:1,r=R[j];
  let i=Math.ceil(r.length/2);while(i<r.length&&r[i-1]?.p==='c'&&r[i].p==='c')i++;r.splice(i,0,{k:'~bilan|t',id:'~bilan',p:'t'});
  const poses=[];fit(R,B).forEach((r,j)=>groups(r,B).forEach(g=>{let up=0;for(const q of g.l){poses.push({x:LEFT+g.x+(g.w-q.w)/2*(g.pile?.4:0),y:(j+1)*ROW-FLOOR-up-q.h,w:q.w,h:q.h,p:q.it.p,d:q.it.d,b:B[q.it.id],bilan:q.it.id==='~bilan'});up+=q.h}}));
  return{style:s,sombre:!!STYLE[s].clair,haut:STYLE[s].haut,rangs:STYLE[s].rangs??1,poses}}finally{coll=avant;pret=null}};
return{tableau,outils:{TR,STYLE,DECO,size},get style(){return style()},get on(){return!!me().on},get busy(){return!!drag?.on||!!range},choice,lib:()=>choice()+'<div id="shelf-ici"></div>',mount,blocs,enter:()=>{coll='tous';if(me().on)door()},pick:s=>{if(Object.hasOwn(noms(),s))queueMicrotask(()=>{if(coll!==s){coll=s;if(node?.isConnected)paint()}})}};
};
/* ce qui vient d'une sauvegarde est vérifié avant d'être gardé */
globalThis.Etageres.clean=d=>{const o={},ok=/^([\w-]{1,60}\|[tfc]|\*[a-z]{1,20})$/,word=/^[a-z]{1,20}$/,s=d?.shelf,b=d?.blocs;
  if(s&&typeof s==='object'){o.shelf={on:!!s.on,...(word.test(s.s??'')?{s:s.s}:{})};if(s.r&&typeof s.r==='object'){o.shelf.r={};for(const k of['tous','reading','todo','done','stopped',...Object.keys(s.r).filter(k=>/^~[^<>"\\]{1,40}$/.test(k)).slice(0,60)])if(Array.isArray(s.r[k]))o.shelf.r[k]=s.r[k].slice(0,3000).filter(Array.isArray).map(r=>r.filter(i=>ok.test(i)).slice(0,200))}}
  if(b&&typeof b==='object'){o.blocs={};for(const k of['read','stats'])if(Array.isArray(b[k]))o.blocs[k]=b[k].filter(i=>word.test(i)).slice(0,20)}return o};
