/* Quiz PC portables (interface) : cases à cocher, résultats encadrés et « Le juste PC ».
   Logique : assets/js/quiz-cases.js (moteur commun) et assets/js/pc-quiz-logic.js (critères PC), testés par scripts/pc-quiz-test.js.
   Données : data/pc-portables.json. Rien ne fait défiler la page sans action explicite. */
(function () {
  'use strict';
  var root = document.getElementById('pc-quiz');
  if (!root || !window.QuizCases || !window.PcQuiz) return;
  var P = window.PcQuiz, eng = null, open = { usage: true }, last = {};

  var ICO = {
    usage: '<circle cx="12" cy="7.6" r="3.4"/><path d="M4.8 20.4a7.7 7.7 0 0 1 14.4 0"/>',
    budget: '<path d="M4 6a2 2 0 0 1 2-2h6l8 8a2 2 0 0 1 0 3l-5 5a2 2 0 0 1-3 0l-8-8z"/><circle cx="8.5" cy="8.5" r="1"/>',
    poids: '<path d="M6 8h12l2 12H4z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
    autonomie: '<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 10.5v3M6.5 10v4M9.5 10v4M12.5 10v4"/>',
    taille: '<rect x="3" y="5" width="18" height="12" rx="1.6"/><path d="M2 19h20"/>',
    ecran: '<rect x="3" y="5" width="18" height="12" rx="1.6"/><path d="m8 14 4-5 3 3 2-2"/>',
    memoire: '<rect x="3" y="8" width="18" height="8" rx="1.2"/><path d="M6 11h2M10 11h2M14 11h2M7 16v3M12 16v3M17 16v3"/>',
    stockage: '<ellipse cx="12" cy="6" rx="7" ry="2.6"/><path d="M5 6v12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6M5 12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6"/>',
    graphique: '<rect x="2.5" y="7" width="19" height="9" rx="1.5"/><circle cx="9" cy="11.5" r="2.6"/><circle cx="16" cy="11.5" r="2.6"/><path d="M5 16v3M8 16v3"/>',
    systeme: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h5"/>'
  };
  /* Petits dessins pour le poids et la taille d’écran (un par réponse). */
  var VIS = {
    /* plume (léger), mallette (moyen), haltère (lourd) */
    'poids-leger': '<path d="M20.2 3.8C13 3.5 7.5 7 6.5 14.5L5 19l4.5-1.5C17 16.5 20.5 11 20.2 3.8z"/><path d="M5 19 14 10"/>',
    'poids-moyen': '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
    'poids-lourd': '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
    'taille-petit': '<rect x="6" y="7" width="12" height="8" rx="1"/><path d="M4 18h16"/>',
    'taille-moyen': '<rect x="4" y="6" width="16" height="10" rx="1.2"/><path d="M2 19h20"/>',
    'taille-grand': '<rect x="2" y="4" width="20" height="13" rx="1.4"/><path d="M1 20h22"/>'
  };
  function vis(key) { return '<span class="qz-vis" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false">' + (VIS[key] || '') + '</svg></span>'; }
  function icon(id) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICO[id] || '') + '</svg>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function euro(n) { return n ? new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: n % 1 ? 2 : 0 }).format(n) : ''; }
  function short(o) { return o.label.replace(/ \(.*\)$/, ''); }
  function title(p) { var b = p.marque || '', n = p.nom || ''; return b && n.toLowerCase().indexOf(b.toLowerCase()) === 0 ? n : (b ? b + ' ' : '') + n; }

  /* ---------- Squelette ---------- */
  function build() {
    root.innerHTML =
      '<div class="qz-bar"><p class="qz-progress" id="pcq-progress" aria-live="polite"></p>' +
      '<button type="button" class="qz-reset" id="pcq-reset" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/></svg>Tout décocher</button></div>' +
      '<div class="qz-grid"><ol class="qz-steps" id="pcq-steps">' + eng.steps.map(function (s) {
        return '<li class="qz-step" id="pcq-step-' + s.id + '">' +
          '<button type="button" class="qz-step-btn" id="pcq-btn-' + s.id + '" aria-expanded="false" aria-controls="pcq-panel-' + s.id + '">' +
          '<span class="qz-ico">' + icon(s.id) + '</span><span class="qz-step-tt"><span class="qz-step-t">' + esc(s.titre) + '</span>' +
          '<span class="qz-step-v" id="pcq-status-' + s.id + '"></span></span><span class="qz-chev" aria-hidden="true"></span></button>' +
          '<div class="qz-panel" id="pcq-panel-' + s.id + '" role="group" aria-labelledby="pcq-btn-' + s.id + '" hidden>' +
          '<p class="qz-q">' + esc(s.question) + (s.single ? '' : ' <span class="qz-q-n">Plusieurs choix</span>') + '</p>' +
          '<ul class="qz-opts' + (s.id === 'usage' ? ' qz-opts-usage' : '') + (s.options[0].icon ? ' qz-opts-icons' : '') + (s.single ? ' qz-opts-single' : '') + '" id="pcq-opts-' + s.id + '"></ul>' +
          '<div class="qz-explain" id="pcq-explain-' + s.id + '" aria-live="polite"></div></div></li>';
      }).join('') + '</ol>' +
      '<div class="qz-result" id="pcq-result" aria-live="polite"></div></div>' +
      '<div class="qz-band" id="pcq-band" hidden><button type="button" class="qz-band-in" id="pcq-band-btn"><span class="qz-band-n" id="pcq-band-n"></span>' +
      '<span class="qz-band-t" id="pcq-band-t"></span><span class="qz-band-go">Voir</span></button></div>';
  }

  /* ---------- Critères ---------- */
  function renderSteps() {
    eng.steps.forEach(function (s) {
      var on = eng.chosenList(s.id), li = document.getElementById('pcq-step-' + s.id), isOpen = !!open[s.id];
      li.classList.toggle('is-done', on.length > 0);
      li.classList.toggle('is-open', isOpen);
      document.getElementById('pcq-btn-' + s.id).setAttribute('aria-expanded', String(isOpen));
      document.getElementById('pcq-panel-' + s.id).hidden = !isOpen;
      document.getElementById('pcq-status-' + s.id).textContent = on.length ? on.map(short).join(' · ') : 'Peu importe';
      document.getElementById('pcq-opts-' + s.id).innerHTML = s.options.map(function (o) {
        var sel = eng.isOn(s.id, o.id), n = eng.availability(s.id, o.id).ok;
        var m = /^(.*?) \((.*)\)$/.exec(o.label), lab = s.budget ? o.label.replace(/^Jusqu’à /, '') : (m ? m[1] : o.label);
        var det = o.detail || (m ? m[2] : '');
        return '<li><button type="button" class="qz-opt' + (sel ? ' is-on' : '') + '" data-step="' + s.id + '" data-opt="' + o.id + '" aria-pressed="' + sel + '">' +
          (o.photo ? '<img class="qz-photo" src="assets/photos/' + o.photo + '-96.webp" alt="" width="40" height="40" loading="lazy" decoding="async">' : o.icon ? vis(o.icon) : '<span class="qz-box" aria-hidden="true"></span>') +
          '<span class="qz-lab">' + esc(lab) + (det ? ' <span class="qz-det">' + esc(det) + '</span>' : '') + '</span>' +
          '<span class="qz-count" title="' + n + ' modèle' + (n > 1 ? 's' : '') + ' du catalogue">' + n + '</span></button></li>';
      }).join('');
      /* Sous les cases : avantage et inconvénient de la dernière réponse touchée ; tant qu’aucune, un repère d’une ligne. */
      var ex = document.getElementById('pcq-explain-' + s.id), o = last[s.id] && eng.option(s.id, last[s.id]);
      if (o && (o.adv || o.comp)) {
        ex.className = 'qz-explain';
        ex.innerHTML = '<p class="qz-ex-t">' + esc(short(o)) + '</p>' +
          (o.adv ? '<p class="qz-pro"><i aria-hidden="true">+</i><span><b>Avantage</b> ' + esc(o.adv) + '</span></p>' : '') +
          (o.comp ? '<p class="qz-con"><i aria-hidden="true">−</i><span><b>Inconvénient</b> ' + esc(o.comp) + '</span></p>' : '');
      } else { ex.className = 'qz-explain is-hint'; ex.innerHTML = '<p>' + esc(s.aide) + '</p>'; }
    });
  }

  /* ---------- Résultats ---------- */
  function priceHtml(p) {
    var v = eng.price(p);
    return (v ? '<span class="qz-price">' + euro(v) + '</span>' : '<span class="qz-price is-nd">Prix à vérifier</span>') +
      (eng.overBudget(p) ? '<span class="qz-over">Au-dessus de votre budget</span>' : '');
  }
  /* Score lisible : des entiers seulement. Une case « inconnue » n’est ni cochée ni manquée : on la signale à part. */
  function scoreTxt(f) {
    if (!f.total) return '';
    var t = f.ok + ' sur ' + f.total + ' respectée' + (f.ok > 1 ? 's' : '');
    return f.unknown ? t + ' · ' + f.unknown + ' non renseignée' + (f.unknown > 1 ? 's' : '') : t;
  }
  function fitList(f) {
    return '<ul class="qz-fit">' + f.rows.map(function (r) {
      var k = r.match === true ? 'ok' : r.match === null ? 'nd' : 'ko';
      return '<li class="is-' + k + '"><span class="qz-fit-m" aria-hidden="true">' + { ok: '✓', ko: '✗', nd: '?' }[k] + '</span><span class="visually-hidden">' +
        { ok: 'Respecté', ko: 'Non respecté', nd: 'Non renseigné' }[k] + ' : </span>' + esc(r.step.titre) + ' <small>' + esc(eng.chosenList(r.step.id).map(short).join(' ou ')) + '</small></li>';
    }).join('') + '</ul><p class="qz-legend">✓ respecté · ✗ non respecté · ? non renseigné dans la fiche (compte pour moitié)</p>';
  }
  function usages() { return eng.chosenList('usage').map(function (o) { return o.id; }); }
  /* Le juste PC : besoin (repère) face au niveau du PC, composant par composant. */
  /* Le juste PC : pour chaque composant, une échelle à trois zones (trop juste, juste, en trop) et un repère là où se situe le PC. */
  var POS = { court: 17, juste: 50, trop: 83 }, ST = { court: 'Trop juste', juste: 'Juste', trop: 'En trop', inconnu: 'Non renseigné' };
  function justeHtml(p) {
    var j = P.justePc(p, usages());
    if (!j) return '<div class="qz-juste is-wait"><p class="qz-juste-h">Le juste PC</p><p>Cochez un usage : on vous montre ce que ce PC a en trop ou en moins pour vous.</p></div>';
    return '<div class="qz-juste"><p class="qz-juste-h">Le juste PC <span>Ce PC face à votre usage</span></p>' +
      '<div class="qz-j-head" aria-hidden="true"><span></span><span class="qz-j-zones"><span>Trop juste</span><span>Juste</span><span>En trop</span></span></div><ul>' + j.rows.map(function (r) {
      return '<li class="is-' + r.st + '"><span class="qz-j-l">' + esc(r.label) + '</span>' +
        '<span class="qz-j-scale" aria-hidden="true"><i></i><i></i><i></i>' + (POS[r.st] ? '<b style="left:' + POS[r.st] + '%"></b>' : '') + '</span>' +
        '<span class="qz-j-t"><span class="visually-hidden">' + ST[r.st] + ' : </span>' + esc(r.txt) + '</span></li>';
    }).join('') + '</ul><p class="qz-juste-v">' + esc(j.verdict) + '</p></div>';
  }
  /* Bilan « Le juste PC » sous chaque modèle (la liste ✓ / ✗ / ? des critères est déjà au-dessus). */
  function trop(p) {
    var f = eng.fit(p), j = P.justePc(p, usages()), parts = [];
    if (j) {
      var t = j.rows.filter(function (r) { return r.st === 'trop'; }).map(function (r) { return r.label.toLowerCase(); });
      var c = j.rows.filter(function (r) { return r.st === 'court'; }).map(function (r) { return r.label.toLowerCase(); });
      if (t.length) parts.push('<span class="is-trop">En trop : ' + esc(t.join(', ')) + '</span>');
      if (c.length) parts.push('<span class="is-court">Trop juste : ' + esc(c.join(', ')) + '</span>');
    }
    /* Pas de « taillé pour vous » tant qu’une case manque ou n’est pas renseignée : la liste ci-dessus le dit déjà. */
    if (!parts.length) {
      if (!f.miss && !f.unknown) parts.push('<span class="is-juste">Taillé pour vous : coche toutes vos cases</span>');
      else return '';
    }
    return '<p class="qz-mini">' + parts.join('') + '</p>';
  }
  function fiche(p) {
    var car = p.caracteristiques || {}, L = [['processeur', 'Processeur'], ['ram', 'Mémoire'], ['stockage', 'Stockage'], ['ecran', 'Écran'], ['gpu', 'Carte graphique'], ['poids', 'Poids'], ['autonomie', 'Autonomie'], ['os', 'Système'], ['chargeur', 'Chargeur']];
    var dl = L.filter(function (a) { return car[a[0]]; }).map(function (a) { return '<div><dt>' + a[1] + '</dt><dd>' + esc(car[a[0]]) + '</dd></div>'; }).join('');
    var li = function (a) { return (a || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join(''); };
    var links = [];
    if (p.idealo_url) links.push('<a class="hx-link" href="' + esc(p.idealo_url) + '" target="_blank" rel="noopener">Comparer les prix (Idealo)</a>');
    if (p.marchand_url) links.push('<a class="hx-link" href="' + esc(p.marchand_url) + '" target="_blank" rel="noopener">Voir la configuration chez le marchand</a>');
    return '<details class="qz-more"><summary>Voir sa fiche</summary>' + (dl ? '<dl class="qz-dl">' + dl + '</dl>' : '') +
      ((p.points_forts || []).length ? '<p class="qz-sub">Points forts</p><ul>' + li(p.points_forts) + '</ul>' : '') +
      ((p.points_faibles || []).length ? '<p class="qz-sub">Limites</p><ul>' + li(p.points_faibles) + '</ul>' : '') +
      (p.prix_note ? '<p class="qz-fine">' + esc(p.prix_note) + '</p>' : '') + (links.length ? '<p class="qz-links">' + links.join('') + '</p>' : '') + '</details>';
  }
  var best = null, bestFit = null;
  function renderResult() {
    var box = document.getElementById('pcq-result');
    if (!eng.criteria().length) {
      best = null;
      box.innerHTML = '<div class="qz-wait"><p class="qz-sub" id="pcq-result-title">Vos résultats</p><p>Cochez au moins une case : les cinq PC les plus proches de votre demande s’affichent ici, et « Le juste PC » vous dit ce que le premier a en trop ou en moins.</p></div>';
      band(); return;
    }
    var recos = eng.recommend(5), all = eng.results().length;
    best = recos[0]; bestFit = eng.fit(best);
    var tie = recos.slice(1).some(function (q) { return eng.fit(q).points === bestFit.points; });
    box.innerHTML = '<p class="qz-sub" id="pcq-result-title">Vos résultats</p>' +
      '<p class="qz-why">' + (all ? all + ' modèle' + (all > 1 ? 's cochent' : ' coche') + ' toutes vos cases.' : 'Aucun modèle ne coche toutes vos cases : voici les plus proches.') + '</p>' +
      '<article class="qz-rc is-best"><p class="qz-rc-k">Meilleur choix</p><h3 class="qz-rc-name">' + esc(title(best)) + '</h3>' +
      '<p class="qz-rc-meta">' + priceHtml(best) + '<span class="qz-score">' + scoreTxt(bestFit) + '</span></p>' + fitList(bestFit) + trop(best) +
      (tie ? '<p class="qz-fine">À égalité de cases avec d’autres modèles : il passe devant grâce à son adéquation à votre usage.</p>' : '') +
      justeHtml(best) + fiche(best) + '</article>' +
      (recos.length > 1 ? '<p class="qz-sub qz-others">Autres options, du moins cher au plus cher</p><ol class="qz-list">' + recos.slice(1).map(function (q) {
        var f = eng.fit(q);
        return '<li><article class="qz-rc"><h3 class="qz-rc-name">' + esc(title(q)) + '</h3><p class="qz-rc-meta">' + priceHtml(q) +
          '<span class="qz-score">' + scoreTxt(f) + '</span></p>' + fitList(f) + trop(q) + fiche(q) + '</article></li>';
      }).join('') + '</ol>' : '') +
      '<p class="qz-fine">Le premier coche le plus de cases, quel que soit son prix ; à égalité, l’usage coché le mieux servi passe devant. Une donnée absente de la fiche compte pour moitié.</p>';
    band();
  }
  /* Barre du bas (mobile surtout) : visible pendant que l’on coche, masquée quand les résultats sont à l’écran. */
  var resultVisible = false, stepsVisible = true;
  function band() {
    var b = document.getElementById('pcq-band'), panel = root.closest('[role="tabpanel"]');
    if (!b) return;
    var show = !!best && stepsVisible && !resultVisible && !(panel && panel.hidden);
    b.hidden = !show;
    if (!show) return;
    document.getElementById('pcq-band-n').textContent = bestFit.ok + '/' + bestFit.total;
    document.getElementById('pcq-band-t').textContent = 'Meilleur choix : ' + title(best);
  }
  function progress() {
    var n = eng.criteria().length;
    document.getElementById('pcq-progress').innerHTML = n ? '<b>' + n + '</b> case' + (n > 1 ? 's' : '') + ' cochée' + (n > 1 ? 's' : '') + ' · résultats mis à jour' : 'Aucune case cochée';
    document.getElementById('pcq-reset').hidden = !n;
  }
  function render() { renderSteps(); renderResult(); progress(); }

  function onClick(e) {
    var t = e.target.closest('button');
    if (!t) return;
    if (t.classList.contains('qz-step-btn')) { var id = t.id.replace('pcq-btn-', ''); open[id] = !open[id]; renderSteps(); return; }
    if (t.dataset.opt) {
      var s = t.dataset.step, o = t.dataset.opt;
      eng.toggle(s, o);
      last[s] = eng.isOn(s, o) ? o : null;
      render();
      var again = document.querySelector('#pcq-opts-' + s + ' [data-opt="' + o + '"]');
      if (again) again.focus({ preventScroll: true });
      if (s === 'usage') document.dispatchEvent(new CustomEvent('pc:profile', { detail: { id: usages()[0] || null } }));
      return;
    }
    if (t.id === 'pcq-reset') { eng.reset(); last = {}; render(); document.dispatchEvent(new CustomEvent('pc:profile', { detail: { id: null } })); return; }
    if (t.id === 'pcq-band-btn') {
      var r = document.getElementById('pcq-result'), rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      r.scrollIntoView({ block: 'start', behavior: rm ? 'auto' : 'smooth' });
      var h = document.getElementById('pcq-result-title'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    }
  }

  function start(data) {
    eng = new window.QuizCases.Engine(data.produits || [], P.steps(), { tiebreak: P.tiebreak, price: P.price });
    build(); render();
    root.addEventListener('click', onClick);
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (x) {
          if (x.target.id === 'pcq-result') resultVisible = x.isIntersecting;
          if (x.target.id === 'pcq-steps') stepsVisible = x.isIntersecting;
        });
        band();
      }, { rootMargin: '-100px 0px -80px' });
      io.observe(document.getElementById('pcq-result')); io.observe(document.getElementById('pcq-steps'));
    }
    document.addEventListener('pg:tab', band);
  }
  fetch('data/pc-portables.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(start).catch(function () { root.innerHTML = '<p class="qz-wait">Le catalogue n’a pas pu être chargé. Rechargez la page.</p>'; });
})();
