/* Langue de l'application. Les textes sont écrits en français dans le code et passent par tx ; chaque autre langue est un fichier de langues/ : texte français -> texte traduit.
   Un texte sans traduction s'affiche en français. Le choix est gardé à part (CLE), jamais dans les livres.
   Pour ajouter une langue : une ligne dans LANGUES, un fichier langues/xx.js sur le modèle de en.js (et langues/resumes-xx.json), puis ces fichiers dans FILES de sw.js.
   Ce qui est enregistré ou comparé (genres, régions, « Français », « Anglais ») reste en français dans les données : seul l'affichage passe par tx. */
(()=>{
const CLE='mes-lectures-langue',LANGUES={fr:{nom:'Français',loc:'fr-FR'},en:{nom:'English',loc:'en-GB'}};
const lis=k=>{try{return localStorage.getItem(k)}catch{return null}},note=v=>{try{localStorage.setItem(CLE,v);return true}catch{return false}};
/* premier lancement : la langue du téléphone, ou l'anglais si on ne la parle pas encore. Une bibliothèque déjà là reste en français */
let code=lis(CLE);
if(!Object.hasOwn(LANGUES,code??'')){code=lis('mes-lectures-v1')?'fr':(navigator.languages??[navigator.language]).map(l=>l.slice(0,2).toLowerCase()).find(l=>Object.hasOwn(LANGUES,l))??'en';note(code)}
let mots={};
/* tx('texte') ou tx`${n} pages sur ${m}`, dont la clé est « {0} pages sur {1} ». Après « | », une précision pour le traducteur, jamais affichée */
const tx=(t,...v)=>{const k=Array.isArray(t)?t.reduce((a,s,i)=>a+'{'+(i-1)+'}'+s):t??'',m=Object.hasOwn(mots,k)?mots[k]:k;if(m===k&&code!=='fr'&&k)tx.manque.add(k);
  const s=typeof m==='string'?m.replace(/\|\w+$/,''):k;return v.length?s.replace(/\{(\d+)\}/g,(_,i)=>v[i]):s};
Object.assign(tx,{code,langues:LANGUES,loc:LANGUES[code].loc,manque:new Set(),mots:m=>{mots=m},
  /* singulier ? « 0 page » en français, « 0 pages » en anglais */
  un:n=>code==='fr'?n<2:n===1,
  /* « de mars », « d'avril » */
  de:m=>code!=='fr'?m:(/^[aeiouyh]/i.test(m)?'d’':'de ')+m,
  rang:n=>code==='fr'?n<2?'er':'e':{one:'st',two:'nd',few:'rd'}[new Intl.PluralRules('en',{type:'ordinal'}).select(n)]??'th',
  /* les textes écrits directement dans index.html */
  page:r=>{if(code==='fr')return;const w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode,t=n.data.trim();if(t&&!n.parentNode.closest('script,style'))n.data=n.data.replace(t,()=>tx(t))}
    for(const a of['aria-label','placeholder'])for(const e of r.querySelectorAll('['+a+']'))e.setAttribute(a,tx(e.getAttribute(a)))},
  choisir:l=>{if(l!==code&&Object.hasOwn(LANGUES,l)&&note(l))location.reload()}});
globalThis.tx=tx;document.documentElement.lang=code;
if(code!=='fr')document.write('<script src="langues/'+code+'.js"><\/script>');
})();
