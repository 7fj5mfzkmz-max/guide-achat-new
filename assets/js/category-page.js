/* Pages catégorie : comportements communs (PC portables, montres, batteries, écouteurs, projecteurs).
   - chiffres clés lus dans les données (data-compte), pour qu’un catalogue mis à jour se voie sans retoucher la page
   - choix en cases : les listes déroulantes des formulaires « sur mesure » deviennent des cases à toucher, comme le quiz Smartphones
   - chiffres clés : compteur à l'apparition (sauf mouvement réduit / mode économe)
   - menu « Sections » collant : liste repliable sur mobile, rangée de liens sur bureau */
(function(){
'use strict';
/* ---------- chiffres clés : compteur à l'apparition (sauf mouvement réduit / mode économe) ---------- */
function setupCounters(){
 var els=document.querySelectorAll('.pg-strip b');
 if(!('IntersectionObserver' in window)||document.documentElement.classList.contains('fx-lite')||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches))return;
 var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;io.unobserve(e.target);
  var el=e.target,m=/^(\d+)(.*)$/.exec(el.textContent);if(!m)return;var end=+m[1],t0=null;
  /* data-end : valeur finale posée par un script de page (chiffres lus dans les données) ; relue à chaque image pour ne pas être écrasée */
  function f(t){if(t0===null)t0=t;var k=Math.min(1,(t-t0)/900),to=el.hasAttribute('data-end')?+el.getAttribute('data-end'):end;el.textContent=Math.round(to*(1-Math.pow(1-k,3)))+m[2];if(k<1)requestAnimationFrame(f)}
  requestAnimationFrame(f)})},{threshold:.6});
 els.forEach(function(el){io.observe(el)});
}
/* ---------- chiffres lus dans les données : <b data-compte="data/x.json produits"> reste juste quand le catalogue change ---------- */
function setupComptes(){
 var els=[].slice.call(document.querySelectorAll('[data-compte]'));if(!els.length||!window.fetch)return;
 var cache={};
 els.forEach(function(el){
  var parts=el.getAttribute('data-compte').split(' '),url=parts[0],chemin=(parts[1]||'').split('.').filter(Boolean);
  (cache[url]=cache[url]||fetch(url,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(url);return r.json();})).then(function(d){
   var v=chemin.reduce(function(o,k){return o==null?o:o[k];},d);
   var n=Array.isArray(v)?v.length:(v&&typeof v==='object')?Object.keys(v).length:(typeof v==='number'?v:null);
   if(n===null)return;
   el.setAttribute('data-end',n);el.textContent=String(n);
  }).catch(function(){});
 });
}
/* ---------- choix en cases : chaque liste déroulante d'un formulaire « sur mesure » devient une rangée de cases ----------
   La liste reste dans la page (les scripts de chaque page la lisent) ; les cases la pilotent et envoient « change ». */
function setupChoicePills(){
 var sels=document.querySelectorAll('#mw-form select, #be-needs select, #mw-f-type, #mw-f-os, #mw-f-usage');
 [].forEach.call(sels,function(sel){
  var label=sel.closest('label');if(!label||sel.dataset.pills)return;sel.dataset.pills='1';
  var title='';[].forEach.call(label.childNodes,function(n){if(n.nodeType===3)title+=n.textContent;});title=title.trim();
  var g=document.createElement('div');g.className='pg-pills';g.setAttribute('role','group');g.setAttribute('aria-label',title);
  [].forEach.call(sel.options,function(o){var b=document.createElement('button');b.type='button';b.className='pg-pill';b.dataset.v=o.value;b.innerHTML='<span class="pg-pill-dot" aria-hidden="true"></span>';b.appendChild(document.createTextNode(o.textContent));g.appendChild(b);});
  function sync(){[].forEach.call(g.children,function(b){b.setAttribute('aria-pressed',String(b.dataset.v===sel.value));});}
  g.addEventListener('click',function(e){var b=e.target.closest('.pg-pill');if(!b||b.dataset.v===sel.value)return;sel.value=b.dataset.v;sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}));sync();});
  sel.addEventListener('change',sync);
  sel.classList.add('visually-hidden');sel.tabIndex=-1;sel.setAttribute('aria-hidden','true');
  label.classList.add('pg-pill-field');label.insertAdjacentElement('afterend',g);sync();
 });
}
/* ---------- menu « Sections » collant : liste repliable sur mobile, rangée de liens sur bureau ---------- */
function setupSections(){
 var nav=document.getElementById('pl-sections'),btn=document.getElementById('pl-sections-btn'),list=document.getElementById('pl-sections-list'),cur=document.getElementById('pl-sections-cur');if(!nav||!btn||!list)return;
 var links=[].slice.call(list.querySelectorAll('a'));
 function set(open){nav.classList.toggle('is-open',open);btn.setAttribute('aria-expanded',open)}
 btn.addEventListener('click',function(){set(!nav.classList.contains('is-open'))});
 list.addEventListener('click',function(e){if(e.target.closest('a'))set(false)});
 document.addEventListener('keydown',function(e){if(e.key==='Escape'&&nav.classList.contains('is-open')){set(false);btn.focus()}});
 document.addEventListener('click',function(e){if(nav.classList.contains('is-open')&&!nav.contains(e.target))set(false)});
 function mark(id){links.forEach(function(a){var on=a.getAttribute('href')==='#'+id;if(on){a.setAttribute('aria-current','true');cur.textContent=a.textContent.replace(/^\d+/,'')}else a.removeAttribute('aria-current')})}
 if('IntersectionObserver' in window){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)mark(e.target.id)})},{rootMargin:'-35% 0px -60% 0px'});
  links.forEach(function(a){var t=document.getElementById(a.getAttribute('href').slice(1));if(t)io.observe(t)});
 }
 mark('analyser-modele');
}
setupComptes();setupCounters();setupSections();setupChoicePills();
})();
