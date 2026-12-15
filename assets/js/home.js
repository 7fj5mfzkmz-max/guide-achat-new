(function () {
  'use strict';
  var product = 'pc', usage = 'mobile';
  var products = document.querySelectorAll('[data-product]');
  var chips = document.querySelectorAll('[data-usage]');
  var content = {
    pc: {
      labels: ['Toujours en mouvement', 'Encore une partie', 'Créer, sans ralentir'],
      mobile: ['Léger. Endurant.', 'Un PC qui tient la journée et se fait oublier dans le sac.', 'Poids', 'Autonomie', 'En déplacement', 'Chaque gramme compte.'],
      play: ['Le jeu en premier.', 'Pour vos jeux, regardez la carte graphique avant le poids du PC.', 'Carte graphique', 'Écran', 'À la maison', 'Place au jeu.'],
      create: ['De la marge pour créer.', 'Vos montages et vos gros fichiers demandent de la mémoire et de la puissance.', 'Mémoire', 'Processeur', 'En création', 'Moins d’attente.']
    },
    phone: {
      labels: ['Loin d’une prise', 'Encore une partie', 'Tout en photo'],
      mobile: ['La journée sans prise.', 'L’autonomie et la lisibilité dehors passent avant la puissance maximale.', 'Autonomie', 'Lisibilité', 'Toute la journée', 'La prise attendra.'],
      play: ['Fluide, même en jeu.', 'La puce compte. La chauffe et la stabilité pendant une partie aussi.', 'Performances', 'Chauffe', 'En pleine partie', 'Gardez le rythme.'],
      create: ['Vos photos, en vrai.', 'Regardez les tests photo et le rendu en basse lumière, pas seulement les mégapixels.', 'Tests photo', 'Basse lumière', 'Sur le vif', 'Au-delà des pixels.']
    },
    watch: {
      labels: ['Je cours', 'Je dors mal', 'Petit budget'],
      mobile: ['Un GPS qui suit la route.', 'Pour courir, regardez la régularité du GPS et ajoutez une ceinture pour le pouls.', 'GPS', 'Pouls', 'Sur le parcours', 'Chaque mètre compte.'],
      play: ['Des nuits bien lues.', 'Pour le sommeil, l’autonomie compte autant que le capteur : une montre rechargée chaque jour dort sur le chargeur.', 'Sommeil', 'Autonomie', 'La nuit', 'Dormez, elle mesure.'],
      create: ['Juste, sans se ruiner.', 'Sous 100 €, un bracelet porté au bras peut suivre le pouls aussi bien qu’une montre chère.', 'Pouls', 'Prix', 'Au quotidien', 'Moins cher, aussi juste.']
    }
  };
  // Déplacer uniquement la rangée qui déborde, sans faire sauter la page.
  function revealChoice(button) {
    var row = button.parentElement;
    if (row.scrollWidth <= row.clientWidth) return;
    var a = row.getBoundingClientRect(), b = button.getBoundingClientRect();
    var dx = b.left + b.width / 2 - a.left - a.width / 2;
    var instant = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('fx-lite');
    row.scrollBy({ left: dx, behavior: instant ? 'instant' : 'smooth' });
  }
  function render() {
    var data = content[product], result = data[usage];
    products.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.product === product)); });
    chips.forEach(function (b, i) { b.textContent = data.labels[i]; b.setAttribute('aria-pressed', String(b.dataset.usage === usage)); });
    document.getElementById('device').className = 'device device-' + product;
    document.getElementById('result-title').textContent = result[0];
    document.getElementById('result-copy').textContent = result[1];
    document.querySelectorAll('#priority-pills span').forEach(function (pill, i) { pill.textContent = result[i + 2]; });
    document.getElementById('tag-one').textContent = result[4];
    document.getElementById('tag-two').textContent = result[5];
    var link = document.getElementById('profile-link');
    var pcAnchors = {mobile: 'profils', play: 'audit', create: 'audit'};
    var phoneAnchors = {mobile: 'criteres', play: 'criteres', create: 'presentation'};
    var watchAnchors = {mobile: 'marathon', play: 'sommeil', create: 'choisir'};
    link.href = product === 'pc' ? 'pc-portables.html#' + pcAnchors[usage] : product === 'phone' ? 'smartphones.html#' + phoneAnchors[usage] : 'montres.html#' + watchAnchors[usage];
    link.firstChild.textContent = product === 'pc' ? 'Trouver mon PC ' : product === 'phone' ? 'Trouver mon smartphone ' : 'Trouver ma montre ';
    // Le contenu est mis à jour immédiatement, y compris pour les lecteurs d'écran.
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && !document.documentElement.classList.contains('fx-lite')) {
      [document.querySelector('.usage-result'), document.getElementById('device')].forEach(function (el) {
        if (!el || !el.animate) return;
        el.getAnimations().forEach(function (animation) { animation.cancel(); });
        el.animate([{ opacity: 0.7, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 280, easing: 'ease-out' });
      });
    }
  }
  products.forEach(function (b) {
    b.addEventListener('click', function () {
      if (product !== b.dataset.product) { product = b.dataset.product; render(); }
      revealChoice(b);
      revealChoice(document.querySelector('[data-usage][aria-pressed="true"]'));
    });
  });
  chips.forEach(function (b) {
    b.addEventListener('click', function () {
      if (usage !== b.dataset.usage) { usage = b.dataset.usage; render(); }
      revealChoice(b);
    });
  });

  /* Mobile : les colonnes du pied de page se replient ; le thème passe dans le menu des catégories. */
  var small = window.matchMedia('(max-width: 720px)');
  function foldFooter() {
    document.querySelectorAll('.site-footer .footer-col').forEach(function (col) {
      var title = col.querySelector('.footer-title'), list = col.querySelector('ul');
      if (!title || !list) return;
      var btn = col.querySelector('.footer-toggle');
      if (small.matches && !btn) {
        btn = document.createElement('button'); btn.type = 'button'; btn.className = 'footer-toggle';
        btn.setAttribute('aria-expanded', 'false');
        while (title.firstChild) btn.appendChild(title.firstChild);
        title.appendChild(btn); title.classList.add('is-fold');
        list.hidden = true;
        btn.addEventListener('click', function () { var open = btn.getAttribute('aria-expanded') !== 'true'; btn.setAttribute('aria-expanded', String(open)); list.hidden = !open; });
      } else if (!small.matches && btn) {
        while (btn.firstChild) title.appendChild(btn.firstChild);
        btn.remove(); title.classList.remove('is-fold'); list.hidden = false;
      }
    });
  }
  function addPrefs() {
    var panel = document.querySelector('#category-menu .category-menu-panel'), theme = document.getElementById('theme-toggle');
    if (!panel || !theme || panel.querySelector('.menu-prefs')) return;
    var box = document.createElement('div'); box.className = 'menu-prefs';
    var b = document.createElement('button'); b.type = 'button';
    function label() { var dark = theme.getAttribute('aria-pressed') === 'true'; b.textContent = dark ? 'Passer au thème clair' : 'Passer au thème sombre'; }
    b.addEventListener('click', function () { theme.click(); label(); });
    label(); box.appendChild(b); panel.appendChild(box);
  }
  foldFooter(); addPrefs();
  if (small.addEventListener) small.addEventListener('change', foldFooter);
})();
