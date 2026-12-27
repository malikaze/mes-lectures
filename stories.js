/* Création d'une story : écrire, dessiner, coller un chat, un emoji, un lieu ou un livre sur la photo.
   Tout est posé sur l'image dans le téléphone ; seule l'image finie est envoyée (club.publier). Le lieu est un mot tapé par la personne, jamais une position. */
globalThis.Stories=(app,club)=>{
const{esc,say}=app,U=360,BLANC='#ffffff',NOIR='#171717';
const I={x:'<path d="M6 6l12 12M18 6 6 18"/>',crayon:'<path d="m4 20 1.200-4.700L16.600 3.900a1.800 1.800 0 0 1 2.500 0l1 1a1.800 1.800 0 0 1 0 2.500L8.700 18.800ZM14.500 6l3.500 3.500"/>',colle:'<path d="M20 13V8a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v8a4 4 0 0 0 4 4h5ZM20 13c-5 0-7 2-7 7M9 9.500v.6M14.500 9.500v.6M8.500 13c.8 1.200 2 1.800 3.300 1.800"/>',pin:'<path d="M12 21c-4.500-4.500-7-8-7-11a7 7 0 0 1 14 0c0 3-2.500 6.500-7 11Z"/><circle cx="12" cy="10" r="2.500"/>',livre:'<path d="M12 6.500C10 5 7 4.500 3.500 4.800v13.400c3.500-.3 6.500.3 8.500 1.800 2-1.500 5-2.100 8.500-1.800V4.800C17 4.500 14 5 12 6.500ZM12 6.500V20"/>',defaire:'<path d="M9 5 4 10l5 5M4 10h10a5.500 5.500 0 0 1 0 11h-3"/>',poubelle:'<path d="M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13M10 11v5M14 11v5"/>',centre:'<path d="M4 6h16M7 12h10M5 18h14"/>',gauche:'<path d="M4 6h16M4 12h10M4 18h13"/>',droite:'<path d="M4 6h16M10 12h10M7 18h13"/>',retour:'<path d="m15 5-7 7 7 7"/>',
stylo:'<path d="m5 19 1-4L16.500 4.500l3 3L9 18Z"/>',feutre:'<path d="M8 14 16 4l4 3.500L12 17ZM8 14l-2 5 6-2M4 21h9"/>',neon:'<path d="M5 17C8 6 10 6 11 11s3 5 8-5" stroke-width="2.600"/><path d="M4 21h.01M20 12h.01M12 3h.01" stroke-width="3"/>',gomme:'<path d="m8.500 19-4.300-4.300a1.500 1.500 0 0 1 0-2.100l8.400-8.400a1.500 1.500 0 0 1 2.100 0l5 5a1.500 1.500 0 0 1 0 2.100L12 19ZM8.500 8.500l7 7M8 20h12"/>'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const COUL=[[BLANC,tx('Blanc')],[NOIR,tx('Noir')],['#5e0a12',tx('Bordeaux')],['#d7263d',tx('Rouge')],['#eba6b8',tx('Rose')],['#f0e4d8',tx('Beige')],['#f5b921',tx('Jaune')],['#f07f3c',tx('Orange')],['#3f8f5b',tx('Vert')],['#7cc4ee',tx('Bleu ciel')],['#2f5fc4',tx('Bleu')],['#8659c9',tx('Violet')]];
const POL=[[tx('Simple'),'Figtree',800],['Roman','"EB Garamond"',700],[tx('Élégant'),'"Playfair Display"',700],[tx('Affiche'),'Oswald',600],[tx('Conte'),'Cinzel',700]];
const EMO='😂 🤣 😊 😍 🥰 😘 😭 🥹 🥺 😢 😱 😳 🤯 😡 🙄 😬 🫣 🤔 🧐 😏 😎 🤓 😴 🥱 🤡 💀 👻 😈 🫠 🤭 ❤️ 🩷 🧡 💛 💚 💙 💜 🖤 🤍 💔 ❤️‍🔥 💕 💋 🫶 🙏 👏 👀 🤌 👍 👎 ✌️ 🤞 💪 ✨ 🔥 ⭐ 🌙 ☀️ 🌧️ ❄️ 🌈 🌸 🌹 🌷 🌻 🍂 🌊 📖 📚 🔖 📝 🎧 🎬 🕯️ 🛋️ 🛏️ ☕ 🍵 🍿 🍫 🍪 🍰 🥐 🍕 🎉 🎁 🎄 👑 💎 🗡️ 🐉 🐈 🐈‍⬛ 🦋 🥀 🔮 🏰 ✈️ 🚆 💯'.split(' ');
const ed=document.createElement('dialog');ed.id='creer';ed.setAttribute('aria-label',tx('Nouvelle story'));document.body.append(ed);
const q=s=>ed.querySelector(s),cv=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const lum=h=>{const n=parseInt(h.slice(1),16),f=v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4;return f(n>>16)*.2126+f(n>>8&255)*.7152+f(n&255)*.0722};
let E=null;

/* ---------- ce qui est posé sur la photo : dessiné par le même code à l'écran et dans l'image envoyée. U unités = la largeur de l'image ---------- */
const mes=cv(1,1).getContext('2d'),police=o=>`${POL[o.p][2]} ${o.t}px ${POL[o.p][1]}, sans-serif`;
const lignes=o=>{const max=U*.86,out=[];mes.font=police(o);for(const l of o.v.split('\n')){let c='';for(const m of l.match(/\S+\s*|\s+/g)??[]){if(mes.measureText((c+m).trimEnd()).width<=max){c+=m;continue}if(c.trim())out.push(c.trimEnd());c='';for(const g of m){if(c&&mes.measureText(c+g).width>max){out.push(c);c=''}c+=g}}out.push(c.trimEnd())}return out};
const rond=(x,X,Y,w,h,r)=>{r=Math.min(r,w/2,h/2);x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath()};
const SORTE={
  texte:{taille:o=>{const l=o.l=lignes(o);o.lw=l.map(s=>mes.measureText(s).width);return[Math.max(20,...o.lw)+o.t*.8,l.length*o.t*1.24+o.t*.36]},
    peindre:(x,o)=>{const[w,h]=o.wh,g=o.t*1.24;x.font=police(o);x.textBaseline='middle';const X=i=>o.a==='centre'?-o.lw[i]/2:o.a==='gauche'?-w/2+o.t*.4:w/2-o.t*.4-o.lw[i],Y=i=>-h/2+o.t*.18+g*(i+.5);
      if(o.f){x.fillStyle=o.c;o.l.forEach((s,i)=>{if(!s)return;rond(x,X(i)-o.t*.34,Y(i)-g/2-o.t*.06,o.lw[i]+o.t*.68,g+o.t*.12,o.t*.26);x.fill()})}else{x.shadowColor=lum(o.c)>.4?'#0007':'#fff6';const m=x.getTransform();x.shadowBlur=o.t*.14*Math.hypot(m.a,m.b)}
      x.fillStyle=o.f?lum(o.c)>.45?NOIR:BLANC:o.c;o.l.forEach((s,i)=>x.fillText(s,X(i),Y(i)+o.t*.03));x.shadowBlur=0;x.shadowColor='transparent'}},
  chat:{taille:()=>[118,112],peindre:(x,o)=>x.drawImage(o.im,-59,-56,118,112)},
  emoji:{taille:()=>[96,96],peindre:(x,o)=>{x.font='76px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle=NOIR;x.fillText(o.v,0,4);x.textAlign='left'}},
  lieu:{taille:o=>{mes.font='700 20px Figtree, sans-serif';o.m=o.v;while(mes.measureText(o.m).width>U*.76)o.m=o.m.slice(0,-2).trimEnd()+'…';return[mes.measureText(o.m).width+58,46]},
    peindre:(x,o)=>{const[w]=o.wh;x.fillStyle='#fffffff2';rond(x,-w/2+2,-20,w-4,40,13);x.fill();x.save();x.translate(-w/2+11,-11);x.scale(.92,.92);x.strokeStyle='#5e0a12';x.lineWidth=2.1;x.lineCap=x.lineJoin='round';for(const d of TRACE[o.k])x.stroke(new Path2D(d));x.restore();x.font='700 20px Figtree, sans-serif';x.textBaseline='middle';x.fillStyle='#5e0a12';x.fillText(o.m,-w/2+40,1)}}};
SORTE.livre=SORTE.lieu;
const TRACE={lieu:['M12 21c-4.500-4.500-7-8-7-11a7 7 0 0 1 14 0c0 3-2.500 6.500-7 11Z','M9.500 10a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0'],livre:['M12 6.500C10 5 7 4.500 3.500 4.800v13.400c3.500-.3 6.500.3 8.500 1.800 2-1.500 5-2.100 8.500-1.800V4.800C17 4.500 14 5 12 6.500Z','M12 6.500V20']};
const chatImg=k=>{const i=new Image;i.src='data:image/svg+xml,'+encodeURIComponent(app.duo.cat(k).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="516" height="492" '));return i.decode().then(()=>i)};
const pose=(o)=>{const e=o.el;e.style.transform=`translate(-50%,-50%) translate(${o.x*E.u}px,${o.y*E.u}px) rotate(${o.r}rad) scale(${o.s/(o.net??o.s)})`};
const net=o=>{o.wh=SORTE[o.k].taille(o);const[w,h]=o.wh,c=o.el,k=E.u*o.s,d=Math.min(3,devicePixelRatio||1,1600/(w*k),1600/(h*k));c.width=Math.ceil(w*k*d);c.height=Math.ceil(h*k*d);c.style.width=w*k+'px';c.style.height=h*k+'px';const x=c.getContext('2d');x.translate(c.width/2,c.height/2);x.scale(k*d,k*d);SORTE[o.k].peindre(x,o);o.net=o.s;pose(o)};
const ajoute=o=>{o={x:U/2,y:E.h/2,s:1,r:0,...o};o.el=cv(1,1);o.el.className='obj';o.el.setAttribute('role','img');o.el.setAttribute('aria-label',o.v||tx('Chat'));E.l.push(o);q('.objets').append(o.el);net(o);return o};
const ote=o=>{o.el.remove();E.l=E.l.filter(x=>x!==o)};

/* ---------- la photo et le dessin ---------- */
const photo=(x,w,h)=>{const m=E.im,k=Math.min(w/m.width,h/m.height),W=m.width*k,H=m.height*k;x.imageSmoothingQuality='high';if(W<w-2||H<h-2){const t=cv(12,21),y=t.getContext('2d'),z=Math.max(12/m.width,21/m.height);y.imageSmoothingQuality='high';y.drawImage(m,6-m.width*z/2,10.5-m.height*z/2,m.width*z,m.height*z);x.drawImage(t,.5,.5,11,20,0,0,w,h);x.fillStyle='#0004';x.fillRect(0,0,w,h)}x.drawImage(m,(w-W)/2,(h-H)/2,W,H)};
const trait=(x,t,k)=>{const p=t.pts;x.save();x.scale(k,k);x.lineCap=x.lineJoin='round';x.lineWidth=t.w;x.strokeStyle=t.c;
  x.beginPath();x.moveTo(...p[0]);if(p.length<3)x.lineTo(p.at(-1)[0]+.01,p.at(-1)[1]);else{for(let i=1;i<p.length-1;i++)x.quadraticCurveTo(...p[i],(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2);x.lineTo(...p.at(-1))}
  if(t.o==='gomme'){x.globalCompositeOperation='destination-out';x.strokeStyle='#000';x.lineWidth=t.w*1.8;x.stroke()}
  else if(t.o==='feutre'){x.globalAlpha=.45;x.lineWidth=t.w*2.4;x.stroke()}
  else if(t.o==='neon'){x.shadowColor=t.c;x.shadowBlur=t.w*1.6*k;x.stroke();x.stroke();x.shadowBlur=0;x.strokeStyle='#fff';x.lineWidth=t.w*.45;x.stroke()}else x.stroke();x.restore()};
const encre=()=>{const c=q('.encre'),x=c.getContext('2d'),k=c.width/U;x.clearRect(0,0,c.width,c.height);x.drawImage(E.base,0,0);if(E.trait)trait(x,E.trait,k)};
const rebase=()=>{const x=E.base.getContext('2d'),k=E.base.width/U;x.clearRect(0,0,E.base.width,E.base.height);for(const t of E.traits)trait(x,t,k);encre();const u=q('[data-s=defaire]');if(u)u.disabled=!E.traits.length};
/* l'image prend la largeur de l'écran ; tout est gardé en unités, donc on peut la redessiner à une autre taille */
const place=()=>{if(!E)return;const z=q('.zone').getBoundingClientRect(),r=E.ratio,w=Math.min(z.width,z.height*r),h=w/r,s=q('.scene2'),d=Math.min(3,devicePixelRatio||1);if(!w||Math.abs(w-(E.w??0))<1)return;E.w=w;E.u=w/U;E.h=U/r;s.style.width=w+'px';s.style.height=h+'px';
  const f=q('.fond');f.width=w*d;f.height=h*d;photo(f.getContext('2d'),f.width,f.height);const c=q('.encre');c.width=w*d;c.height=h*d;E.base=cv(c.width,c.height);rebase();E.l.forEach(net)};

/* ---------- écran ---------- */
const couleurs=c=>`<div class="couls" role="group" aria-label="${tx`Couleur`}">${COUL.map(([h,n])=>`<button data-s="couleur" data-v="${h}" aria-label="${n}" aria-pressed="${h===c}" style="--c:${h}"></button>`).join('')}</div>`;
const jauge=(v,n)=>`<div class="jauge" role="slider" tabindex="0" aria-label="${n}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(v*100)}" style="--v:${v}"><i></i></div>`;
const ecran=()=>{ed.innerHTML=`<div class="zone"><div class="scene2"><canvas class="fond"></canvas><canvas class="encre"></canvas><div class="objets"></div><div class="jeter" aria-hidden="true">${ic('poubelle')}</div>
  <div class="chrome"><button class="rd" data-s="fermer" aria-label="${tx`Fermer`}">${ic('x')}</button><div class="outils"><button class="rd abc" data-s="ecrire" aria-label="${tx`Écrire`}">${tx`Abc`}</button><button class="rd" data-s="dessiner" aria-label="${tx`Dessiner`}">${ic('crayon')}</button><button class="rd" data-s="coller" aria-label="${tx`Chats, emojis, lieu et livre`}">${ic('colle')}</button></div><input id="s-legende" maxlength="120" autocomplete="off" enterkeyhint="done" placeholder="${tx`Ajoute une légende…`}" aria-label="${tx`Légende`}"></div>
  <div class="plume" hidden></div></div></div>
  <div class="envois"><p class="err" role="alert" hidden></p><button data-s="publier"><span class="av">${club.moi()}</span>${tx`Ta story`}</button><button data-s="publier" data-v="1"><span class="av etoile"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900-4.300-4.100 5.900-.8Z" fill="currentColor"/></svg></span>${tx`Mes abonnés`}</button></div><div class="ecrit" hidden></div><div class="tiroir" hidden></div>`};
const mode=m=>{E.mode=m;ed.dataset.mode=m;ed.classList.toggle('dessine',m==='dessin')};

/* écrire : on tape, puis le texte devient un objet que l'on déplace */
const ecrire=o=>{const n=E.texte={v:'',t:30,p:0,c:BLANC,a:'centre',f:0,...(E.style??{}),...(o?{v:o.v,t:o.t,p:o.p,c:o.c,a:o.a,f:o.f}:{})};E.objet=o??null;if(o)o.el.style.visibility='hidden';mode('texte');const z=q('.ecrit');z.hidden=false;
  z.innerHTML=`<div class="barre-o"><button class="rd" data-s="aligner" aria-label="${tx`Alignement`}"></button><button class="rd abc" data-s="fondu" aria-label="${tx`Fond du texte`}">A</button><button class="ok" data-s="ecrit">OK</button></div>${jauge((n.t-14)/62,tx('Taille du texte'))}<div class="champ"><textarea id="s-texte" rows="1" maxlength="300" autocomplete="off" aria-label="${tx`Ton texte`}"></textarea></div><div class="pied"><div class="pols" role="group" aria-label="${tx`Police`}">${POL.map(([m,f,w],i)=>`<button data-s="police" data-v="${i}" style='font:${w} 16px ${f},sans-serif'>${m}</button>`).join('')}</div>${couleurs(n.c)}</div>`;
  const t=q('#s-texte');t.value=n.v;habille();t.focus();t.setSelectionRange(t.value.length,t.value.length);cale()};
const habille=()=>{const n=E.texte,t=q('#s-texte');if(!t)return;t.style.font=`${POL[n.p][2]} ${n.t*E.u}px/1.24 ${POL[n.p][1]},sans-serif`;t.style.textAlign={centre:'center',gauche:'left',droite:'right'}[n.a];t.style.color=n.f?lum(n.c)>.45?NOIR:BLANC:n.c;t.style.background=n.f?n.c:'none';t.style.caretColor=n.f?t.style.color:n.c;t.style.width=E.w*.86+(n.f?24:0)+'px';t.style.height='auto';t.style.height=t.scrollHeight+'px';
  q('[data-s=aligner]').innerHTML=ic(n.a);q('[data-s=fondu]').classList.toggle('plein',!!n.f);ed.querySelectorAll('.pols button').forEach((b,i)=>b.setAttribute('aria-pressed',i===n.p));ed.querySelectorAll('.ecrit .couls button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===n.c))};
const ecrit=()=>{const n=E.texte,o=E.objet;if(!n)return;n.v=q('#s-texte').value.replace(/\s+$/,'');E.texte=E.objet=null;E.style={t:n.t,p:n.p,c:n.c,a:n.a,f:n.f};if(o){o.el.style.visibility='';if(n.v.trim()){Object.assign(o,n);o.el.setAttribute('aria-label',n.v);net(o)}else ote(o)}else if(n.v.trim())ajoute({k:'texte',...n,y:E.h*.42});q('.ecrit').hidden=true;q('.ecrit').innerHTML='';mode('')};
/* le clavier recouvre le bas de l'écran : l'écran d'écriture prend la place qui reste */
const cale=()=>{const v=visualViewport;if(!v||!ed.open)return;for(const s of['.ecrit','.tiroir']){const z=q(s);if(z){z.style.top=v.offsetTop+'px';z.style.height=v.height+'px'}}};
visualViewport?.addEventListener('resize',cale);visualViewport?.addEventListener('scroll',cale);

/* dessiner */
const OUT=[['stylo',tx('Stylo')],['feutre',tx('Surligneur')],['neon',tx('Néon')],['gomme',tx('Gomme')]];
const dessiner=()=>{E.o??='stylo';E.c??='#ffffff';E.e??=.25;mode('dessin');const z=q('.plume');z.hidden=false;z.innerHTML=`<div class="barre-o"><button class="rd" data-s="defaire" aria-label="${tx`Effacer le dernier trait`}" ${E.traits.length?'':'disabled'}>${ic('defaire')}</button><div class="plumes">${OUT.map(([k,n])=>`<button class="rd" data-s="plume" data-v="${k}" aria-label="${n}" aria-pressed="${k===E.o}">${ic(k)}</button>`).join('')}</div><button class="ok" data-s="dessine">OK</button></div>${jauge(E.e,tx('Épaisseur du trait'))}<div class="pied">${couleurs(E.c)}</div>`};

/* coller : nos chats, les emojis, un lieu, un livre */
const TETE=(t,r)=>`<div class="haut2">${r?`<button class="rd" data-s="coller" aria-label="${tx`Retour`}">${ic('retour')}</button>`:''}<h2>${t}</h2><button class="rd" data-s="ranger" aria-label="${tx`Fermer`}">${ic('x')}</button></div>`;
const tiroir=h=>{const z=q('.tiroir');z.hidden=false;z.innerHTML=`<button class="voile" data-s="ranger" aria-label="${tx`Fermer`}" tabindex="-1"></button><div class="carton">${h}</div>`;mode('colle');cale()};
const ranger=()=>{q('.tiroir').hidden=true;q('.tiroir').innerHTML='';mode('')};
const banque=()=>{const c=app.duo?.chats??[],v=E.b??(c.length?'c':'e'),li=app.recent().length;tiroir(TETE(tx('Ajouter'))+`<div class="duo-b"><button data-s="lieu">${ic('pin')}${tx`Lieu`}</button>${li?`<button data-s="livre">${ic('livre')}${tx`Livre`}</button>`:''}</div>${c.length?`<div class="seg"><button data-s="onglet" data-v="c" aria-pressed="${v==='c'}">${tx`Nos chats`}</button><button data-s="onglet" data-v="e" aria-pressed="${v==='e'}">${tx`Emojis`}</button></div>`:''}<div class="defile">${v==='c'?`<div class="bank">${c.map(([k,n])=>`<button data-s="chat" data-v="${k}">${app.duo.cat(k)}${esc(n)}</button>`).join('')}</div>`:`<div class="bank e">${EMO.map(e=>`<button data-s="emoji" data-v="${e}">${e}</button>`).join('')}</div>`}</div>`)};
const lieu=o=>{E.objet=o??null;const r=club.region();tiroir(TETE(tx('Où es-tu ?'),!o)+`<form id="s-lieu"><input id="s-ou" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="${tx`Une ville, un café, une librairie…`}" aria-label="${tx`Lieu`}" value="${esc(o?.v??'')}"><button class="main">${o?tx('Changer'):tx('Ajouter')}</button></form>${r?`<button class="sugg" data-s="region">${ic('pin')}${esc(r)}</button>`:''}<p class="soft">${tx`C’est toi qui écris le lieu. L’application ne regarde jamais où tu es. N’écris pas ton adresse.`}</p>`);q('#s-ou').focus()};
const situer=v=>{v=v.trim().slice(0,40);if(!v)return;const o=E.objet?.k==='lieu'?E.objet:null;E.objet=null;ranger();if(o){o.v=v;o.el.setAttribute('aria-label',v);net(o)}else{E.l.filter(x=>x.k==='lieu').forEach(ote);ajoute({k:'lieu',v,y:E.h*.25})}};
const livres=()=>tiroir(TETE(tx('Quel livre ?'),1)+`<div class="defile liste">${app.recent().map(b=>`<button data-s="titre" data-v="${esc(b.id)}">${esc(b.title)}<small>${esc(b.author)}</small></button>`).join('')}</div>`);

/* ---------- gestes sur la photo : un doigt déplace, deux doigts agrandissent et tournent ---------- */
const P=new Map();let g=null;
const ici=e=>{const r=q('.scene2').getBoundingClientRect();return[(e.clientX-r.left)/E.u,(e.clientY-r.top)/E.u]};
const depart=()=>{const p=[...P.values()],o=g.o;g.p=p.map(v=>[...v]);if(o)g.at={x:o.x,y:o.y,s:o.s,r:o.r}};
const surJeter=([x,y])=>Math.hypot(x-U/2,y-(E.h-46))<44;
ed.addEventListener('pointerdown',e=>{if(!E||E.envoi)return;const j=e.target.closest('.jauge');if(j){e.preventDefault();glisseJauge(j,e);return}if(!e.target.closest('.scene2')||e.target.closest('button,input,.barre-o,.pied')||E.mode==='texte'||E.mode==='colle')return;const p=ici(e);
  if(E.mode==='dessin'){if(E.trait)return;e.preventDefault();q('.scene2').setPointerCapture(e.pointerId);E.trait={o:E.o,c:E.c,w:2+E.e*E.e*34,pts:[p],id:e.pointerId};encre();ed.classList.add('trace');return}
  P.set(e.pointerId,p);q('.scene2').setPointerCapture(e.pointerId);const vise=E.l.findLast(o=>touche(o,p));if(P.size===1){g={o:vise,bouge:false};if(vise){E.l=[...E.l.filter(o=>o!==vise),vise];q('.objets').append(vise.el)}}else if(g&&!g.o)g.o=vise??null;if(g){if(P.size>1)g.bouge=true;depart()}});
/* touché : dans son cadre, avec une marge pour les doigts */
const touche=(o,[x,y])=>{const c=Math.cos(-o.r),s=Math.sin(-o.r),X=x-o.x,Y=y-o.y,a=(c*X-s*Y),b=(s*X+c*Y);return Math.abs(a)<=Math.max(22,o.wh[0]*o.s/2+4)&&Math.abs(b)<=Math.max(22,o.wh[1]*o.s/2+4)};
ed.addEventListener('pointermove',e=>{if(!E)return;if(E.trait?.id===e.pointerId){const l=e.getCoalescedEvents?.()??[];for(const v of l.length?l:[e]){const p=ici(v),d=E.trait.pts.at(-1);if(Math.hypot(p[0]-d[0],p[1]-d[1])>.8)E.trait.pts.push(p)}if(!E.raf)E.raf=requestAnimationFrame(()=>{if(E){E.raf=0;encre()}});return}
  if(!P.has(e.pointerId)||!g)return;P.set(e.pointerId,ici(e));const p=[...P.values()],a=g.p;if(!g.bouge&&Math.hypot(p[0][0]-a[0][0],p[0][1]-a[0][1])<6)return;g.bouge=true;const o=g.o;if(!o||p.length!==a.length)return;
  if(p.length>1){const v=(q)=>[q[1][0]-q[0][0],q[1][1]-q[0][1]],A=v(a),B=v(p),m=i=>(p[0][i]+p[1][i])/2-(a[0][i]+a[1][i])/2;o.s=Math.max(.3,Math.min(6,g.at.s*Math.hypot(...B)/Math.max(1,Math.hypot(...A))));let r=g.at.r+Math.atan2(B[1],B[0])-Math.atan2(A[1],A[0]);const t=Math.round(r/(Math.PI/2))*Math.PI/2;if(Math.abs(r-t)<.07)r=t;o.r=r;o.x=g.at.x+m(0);o.y=g.at.y+m(1)}
  else{o.x=g.at.x+p[0][0]-a[0][0];o.y=g.at.y+p[0][1]-a[0][1];if(Math.abs(o.x-U/2)<5)o.x=U/2}
  o.x=Math.max(0,Math.min(U,o.x));o.y=Math.max(0,Math.min(E.h,o.y));ed.classList.add('tient');const j=p.length===1&&surJeter(p[0]);if(j!==g.j){g.j=j;q('.jeter').classList.toggle('pret',j);o.el.style.opacity=j?.5:1}pose(o)});
const leve=e=>{if(!E)return;if(E.trait?.id===e.pointerId){const t=E.trait;E.trait=null;E.traits.push(t);rebase();ed.classList.remove('trace');return}
  if(!P.delete(e.pointerId)||!g)return;if(P.size)return depart();ed.classList.remove('tient');q('.jeter').classList.remove('pret');const o=g.o;if(o&&g.bouge){if(g.j&&e.type==='pointerup')ote(o);else{o.el.style.opacity=1;net(o)}}if(e.type==='pointercancel')g.bouge=true};
ed.addEventListener('pointerup',leve);ed.addEventListener('pointercancel',leve);
/* le toucher simple passe par « click » : c'est ce qui permet à l'iPhone d'ouvrir le clavier */
const tape=e=>{if(!g||g.bouge||E.mode||!e.target.closest('.scene2')||e.target.closest('button,input'))return;const o=g.o;g=null;if(document.activeElement?.id==='s-legende')return document.activeElement.blur();if(o?.k==='texte'||!o)ecrire(o);else if(o.k==='lieu')lieu(o)};
const regle=(j,v)=>{v=Math.max(0,Math.min(1,v));j.style.setProperty('--v',v);j.setAttribute('aria-valuenow',Math.round(v*100));if(E.mode==='texte'){E.texte.t=Math.round(14+v*62);habille()}else E.e=v};
const glisseJauge=(j,e)=>{const m=v=>{const r=j.getBoundingClientRect();regle(j,1-(v.clientY-r.top)/r.height)},f=()=>{j.removeEventListener('pointermove',m);j.classList.remove('on')};j.setPointerCapture(e.pointerId);j.classList.add('on');m(e);j.addEventListener('pointermove',m);j.addEventListener('pointerup',f,{once:true});j.addEventListener('pointercancel',f,{once:true})};
ed.addEventListener('keydown',e=>{const j=e.target.closest?.('.jauge'),d={ArrowUp:.05,ArrowRight:.05,ArrowDown:-.05,ArrowLeft:-.05}[e.key];if(j&&d){e.preventDefault();regle(j,j.getAttribute('aria-valuenow')/100+d)}if(e.target.id==='s-legende'&&e.key==='Enter')e.target.blur()});
/* un bouton touché ne doit pas fermer le clavier */
ed.addEventListener('mousedown',e=>{if(E?.mode==='texte'&&e.target.closest('button'))e.preventDefault()});
ed.addEventListener('input',e=>{if(e.target.id==='s-texte')habille()});
ed.addEventListener('submit',e=>{if(e.target.id==='s-lieu'){e.preventDefault();e.stopPropagation();situer(q('#s-ou').value)}});

/* ---------- envoi ---------- */
const image=async()=>{const w=1080,h=Math.round(w/E.ratio),c=cv(w,h),x=c.getContext('2d'),k=w/U;photo(x,w,h);if(E.traits.length){const t=cv(w,h),y=t.getContext('2d');for(const l of E.traits)trait(y,l,k);x.drawImage(t,0,0)}
  for(const o of E.l){x.save();x.translate(o.x*k,o.y*k);x.rotate(o.r);x.scale(k*o.s,k*o.s);SORTE[o.k].peindre(x,o);x.restore()}
  for(const v of[.86,.74,.6,.4]){const b=await new Promise(r=>c.toBlob(r,'image/jpeg',v));if(b&&b.size<19e5)return b}throw Error('taille')};
const publier=async v=>{const s=E;if(s.envoi)return;s.envoi=true;ed.classList.add('part');const er=q('.envois .err'),b=ed.querySelectorAll('.envois button')[v?1:0],n=b.lastChild,t=n.textContent;er.hidden=true;n.textContent=tx('Envoi…');
  try{const l=s.l.find(o=>o.k==='livre');await club.publier(await image(),{texte:q('#s-legende').value.trim(),abonnes:!!v,livre:l?.id});if(E===s){E.fini=true;ed.close()}}
  catch(e){if(E!==s)return;s.envoi=false;ed.classList.remove('part');n.textContent=t;er.textContent=club.why(e);er.hidden=false}};
const fermer=()=>{if(E?.envoi)return;if(E.l.length||E.traits.length||q('#s-legende').value.trim())tiroir(`<h2>${tx`Abandonner cette story ?`}</h2><p>${tx`Ce que tu as écrit et dessiné sera perdu.`}</p><button class="main" data-s="abandonner">${tx`Abandonner`}</button><button class="quiet" data-s="ranger">${tx`Continuer`}</button>`);else ACT.abandonner()};
const ACT={fermer,ecrire:()=>ecrire(),ecrit,dessiner,coller:banque,ranger:()=>{E.objet=null;ranger()},dessine:()=>{q('.plume').hidden=true;q('.plume').innerHTML='';mode('')},publier,
  abandonner:()=>{const r=E.retour;ed.close();r?.()},onglet:v=>{E.b=v;banque()},region:()=>situer(club.region()),lieu:()=>lieu(),livre:livres,
  aligner:()=>{E.texte.a={centre:'gauche',gauche:'droite',droite:'centre'}[E.texte.a];habille()},fondu:()=>{E.texte.f=E.texte.f?0:1;habille()},police:v=>{E.texte.p=+v;habille()},
  couleur:(v,b)=>{if(E.mode==='texte'){E.texte.c=v;return habille()}E.c=v;if(E.o==='gomme')E.o='stylo';b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));ed.querySelectorAll('.plumes button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===E.o))},
  plume:v=>{E.o=v;ed.querySelectorAll('.plumes button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===v))},defaire:()=>{E.traits.pop();rebase()},
  chat:async v=>{const s=E;ranger();const im=await chatImg(v);if(E===s)ajoute({k:'chat',im,x:U/2+(Math.random()-.5)*60,y:E.h*.5+(Math.random()-.5)*80,s:1.1})},emoji:v=>{ranger();ajoute({k:'emoji',v,x:U/2+(Math.random()-.5)*60,y:E.h*.5+(Math.random()-.5)*80})},
  titre:id=>{const b=app.recent().find(x=>String(x.id)===id);if(!b)return;ranger();E.l.filter(x=>x.k==='livre').forEach(ote);ajoute({k:'livre',v:b.title,id:b.id,y:E.h*.7})}};
ed.addEventListener('click',e=>{if(!E)return;const b=e.target.closest('[data-s]');if(!b)return tape(e);if(!Object.hasOwn(ACT,b.dataset.s)||E.envoi)return;Promise.resolve(ACT[b.dataset.s](b.dataset.v,b)).catch(x=>{console.error(x);say(tx('Ça n’a pas marché. Réessaie dans un instant.'))})});
ed.addEventListener('cancel',e=>{e.preventDefault();if(!E||E.envoi)return;if(E.mode==='texte')ecrit();else if(E.mode==='dessin')ACT.dessine();else if(E.mode==='colle')ACT.ranger();else fermer()});
ed.addEventListener('close',()=>{E=null;g=null;P.clear();ed.innerHTML='';ed.className='';delete ed.dataset.mode});
addEventListener('resize',()=>{if(E&&E.mode!=='texte'&&!/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName))place()});
/* les photos presque aussi hautes qu'une story gardent leur forme ; les autres sont posées sur un fond flou */
return{ouvrir:async(blob,retour)=>{const u=URL.createObjectURL(blob),im=new Image;im.src=u;await im.decode();const c=cv(im.naturalWidth,im.naturalHeight);c.getContext('2d').drawImage(im,0,0);URL.revokeObjectURL(u);const r=c.width/c.height;E={im:c,ratio:r<=.7&&r>=.42?r:9/16,l:[],traits:[],retour};ecran();ed.showModal();document.activeElement?.blur();mode('');place();
  for(const[,f,w]of POL)document.fonts.load(`${w} 20px ${f}`).then(()=>E?.l.forEach(net)).catch(()=>{})}};
};
