/* PC portables — catalogue filtrable et lexique (le quiz est dans pc-quiz.js) */
(function(){
'use strict';

var currentFilter='all', catProfile='all', catBudget='all', catalogueItems=[];
function euro(n){return n?new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',minimumFractionDigits:0,maximumFractionDigits:2}).format(n):'Prix à vérifier';}
function ten(n){return Math.round(Number(n)||0);}
function card(p){
  var sc=p.profil_scores||{};
  var chips=[['etudiant','Étudiant',sc.etudiant],['professionnel','Pro',sc.professionnel],['createur','Créateur',sc.createur],['gamer','Gamer',sc.gamer]].filter(x=>typeof x[2]==='number');
  var main=(typeof sc[currentFilter]==='number')?sc[currentFilter]:(sc.etudiant||sc.professionnel||sc.createur||sc.gamer||0);
  var c=p.compatibilite||{}, e=c.ecran||{}, perf=c.performance||{}, bat=c.batterie||{};
  var autonomy=bat.autonomie_heures?bat.autonomie_heures+' h'+(bat.autonomie_source==='annoncee'?' annoncées':''):'—';
  var strengths=(p.points_forts||p.forts||[]).slice(0,2).map(x=>'<li>'+x+'</li>').join('');
  var weaknesses=(p.points_faibles||[]).slice(0,2).map(x=>'<li>'+x+'</li>').join('');
  var links=[];
  if(p.idealo_url)links.push('<a class="idealo-buy-link" href="'+p.idealo_url+'" target="_blank" rel="noopener" title="Acheter au meilleur prix : comparez les offres sur Idealo, puis commandez chez le marchand.">Acheter au meilleur prix · Idealo ↗</a>');
  if(p.marchand_url)links.push('<a href="'+p.marchand_url+'" target="_blank" rel="noopener">Voir la configuration chez le marchand</a>');if(p.fabricant_url)links.push('<a href="'+p.fabricant_url+'" target="_blank" rel="noopener">Fiche fabricant</a>');
  var brand=p.marque||'', nom=p.nom||'';
  var title=(brand&&nom.toLowerCase().indexOf(brand.toLowerCase())===0)?nom:(brand?brand+' ':'')+nom;
  return '<article class="pc-product"><h3>'+title+'</h3><p class="meta">'+euro(p.prix_indicatif)+' · '+(e.diagonale_pouces||'—')+'″ · '+(perf.ram_go||'—')+' Go · '+(perf.stockage_go!=null?perf.stockage_go+' Go':'stockage ?')+' · '+autonomy+'</p><div class="pc-score">'+chips.map(c=>'<span'+(c[0]===currentFilter?' class="is-main"':'')+'>'+c[1]+' '+ten(c[2])+'/9</span>').join('')+'</div><div class="pc-bar"><i data-score="'+main+'"></i></div>'+(strengths?'<details class="pc-why"><summary>Pourquoi ce PC ?</summary><ul>'+strengths+'</ul>'+(weaknesses?'<p><strong>Limites :</strong></p><ul>'+weaknesses+'</ul>':'')+'</details>':'')+(links.length?'<p class="pc-links">'+links.join(' · ')+'</p>':'')+'</article>';
}
var BANDS=[{l:'Moins de 800 €',r:[0,800]},{l:'De 800 à 1 200 €',r:[800,1200]},{l:'De 1 200 à 1 800 €',r:[1200,1800]},{l:'Plus de 1 800 €',r:[1800,1e9]}];
function inBand(p,r){var x=Number(p.prix_indicatif);return x>=r[0]&&x<r[1];}
function bars(){document.querySelectorAll('#pc-catalogue .pc-bar i, #pcd-grid .pc-bar i').forEach(b=>b.style.width=(Math.max(0,+b.dataset.score)/9*100)+'%');}
function openDrawer(title, items, sub){
  var d=document.getElementById('pc-drawer'); if(!d)return;
  d.querySelector('.pcd-title').textContent=title;
  var subEl=d.querySelector('.pcd-sub'); if(subEl)subEl.textContent=sub||'';
  d.querySelector('#pcd-grid').innerHTML=items.map(card).join('')||'<p>Aucun modèle dans cette sélection.</p>';
  if(d.showModal)d.showModal(); else d.setAttribute('open','');
  requestAnimationFrame(bars);
}
/* Catalogue : parcours libre, filtrable par profil et par budget. Suit le profil du questionnaire tant que l'on n'a pas touché un filtre. */
var CAT_PROF=[['all','Tous'],['etudiant','Étudiant'],['professionnel','Pro'],['createur','Créateur'],['gamer','Joueur']];
function catList(){
  var r=catBudget==='all'?null:BANDS[+catBudget].r;
  var list=catalogueItems.filter(p=>!r||inBand(p,r));
  if(catProfile==='all')return list.sort((a,b)=>Number(a.prix_indicatif)-Number(b.prix_indicatif));
  return list.sort((a,b)=>((b.profil_scores||{})[catProfile]||0)-((a.profil_scores||{})[catProfile]||0)||Number(a.prix_indicatif)-Number(b.prix_indicatif));
}
function renderCatalogue(){
  var top=document.getElementById('pc-cat-top'); if(!top||!catalogueItems.length)return;
  var list=catList(), shown=list.slice(0,6), more=list.length-shown.length;
  var saved=currentFilter;currentFilter=catProfile;
  var html='<div class="pc-filters"><div class="pc-fgroup" role="group" aria-label="Profil">'+CAT_PROF.map(x=>'<button type="button" data-cprof="'+x[0]+'" aria-pressed="'+(catProfile===x[0])+'">'+x[1]+'</button>').join('')+'</div>'+
    '<div class="pc-fgroup" role="group" aria-label="Budget"><button type="button" data-cband="all" aria-pressed="'+(catBudget==='all')+'">Tous budgets</button>'+BANDS.map((b,i)=>'<button type="button" data-cband="'+i+'" aria-pressed="'+(catBudget===String(i))+'">'+b.l.replace('De ','').replace('Plus de ','+ de ')+'</button>').join('')+'</div></div>'+
    '<p class="pc-cat-hint" aria-live="polite">'+list.length+' modèle'+(list.length>1?'s':'')+(catProfile==='all'?' au total, du moins cher au plus cher.':' classés pour le profil « '+(CAT_PROF.find(x=>x[0]===catProfile)||[,''])[1].toLowerCase()+' ».')+'</p>'+
    (shown.length?'<div class="pc-catalogue">'+shown.map(card).join('')+'</div>':'<p>Aucun modèle dans cette sélection. Élargissez le budget.</p>')+
    (more>0?'<button type="button" class="pc-more-btn" data-drawer="cat">Voir les '+more+' autres modèles →</button>':'');
  top.innerHTML=html;currentFilter=saved;
  requestAnimationFrame(bars);
}
function loadCatalogue(){
  var root=document.getElementById('pc-catalogue'); if(!root||root.dataset.ready)return; root.dataset.ready='1';
  fetch('data/pc-portables.json',{cache:'no-cache'}).then(r=>r.json()).then(function(data){
    catalogueItems=data.produits||data.products||[];
    var dv=((data.catalogue_meta||{}).derniere_verification||'').split('-'),MO=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],quand=dv.length>1?(dv[2]?Number(dv[2])+' ':'')+MO[Number(dv[1])-1]+' '+dv[0]:'';
    root.innerHTML='<div id="pc-cat-top"></div><p class="pc-price-note">Prix indicatifs'+(quand?' relevés jusqu’au '+quand:'')+'. Vérifiez toujours le prix et la configuration exacte chez le marchand.</p>';
    if(!document.getElementById('pc-drawer')){
      document.body.insertAdjacentHTML('beforeend','<dialog id="pc-drawer" class="pcd"><div class="pcd-head"><h3 class="pcd-title"></h3><button type="button" class="pcd-close" aria-label="Fermer">×</button></div><p class="pcd-sub"></p><div id="pcd-grid" class="pcd-grid pc-catalogue"></div></dialog>');
      var dl=document.getElementById('pc-drawer');
      dl.querySelector('.pcd-close').addEventListener('click',()=>dl.close?dl.close():dl.removeAttribute('open'));
      dl.addEventListener('click',e=>{if(e.target===dl)dl.close?dl.close():dl.removeAttribute('open');});
    }
    root.addEventListener('click',function(e){
      var cp=e.target.closest('[data-cprof]'); if(cp){catTouched=true;catProfile=cp.dataset.cprof;renderCatalogue();return;}
      var cb=e.target.closest('[data-cband]'); if(cb){catBudget=cb.dataset.cband;renderCatalogue();return;}
      var m=e.target.closest('[data-drawer]'); if(m){var saved=currentFilter;currentFilter=catProfile;openDrawer('Tous les modèles de la sélection',catList(),'');currentFilter=saved;}
    });
    renderCatalogue();
  }).catch(()=>{root.innerHTML='<p>Le catalogue PC portables n’a pas pu être chargé.</p>';});
}
function lexique(){
  var root=document.getElementById('pc-lexique'); if(!root||root.dataset.ready)return; root.dataset.ready='1';
  fetch('data/lexique-pc-portables.json').then(r=>r.json()).then(function(data){
    var entries=Array.isArray(data)?data:(data.sections||data.entries||[]);
    var flat=[];
    (entries||[]).forEach(s=>{(s.entrees||[]).forEach(e=>flat.push({term:e.terme||s.titre,text:e.voir||e.change||e.fiche||''}));});
    if(!flat.length&&Array.isArray(entries))flat=entries.map(e=>({term:e.term||e.titre,text:e.definition||e.explication||''}));
    root.innerHTML=flat.slice(0,14).map(e=>'<details><summary>'+e.term+'</summary><p>'+e.text+'</p></details>').join('');
  }).catch(()=>{root.innerHTML='<p>Lexique indisponible.</p>';});
}
/* Le quiz (pc-quiz.js) annonce l’usage coché : le catalogue se classe pour ce profil tant qu’on n’a pas touché ses filtres. */
var catTouched=false;
document.addEventListener('pc:profile',function(e){if(catTouched)return;catProfile=(e.detail&&e.detail.id)||'all';renderCatalogue();});
function init(){loadCatalogue();lexique();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

