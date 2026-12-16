/* Quiz PC portables : critères à cocher et « Le juste PC » (sans DOM ; testé par scripts/pc-quiz-test.js).
   Données : data/pc-portables.json (généré depuis data/sources/pc-portables.csv).
   Une donnée absente de la fiche vaut « inconnue » (null) : jamais une correspondance, jamais un échec. */
(function (root) {
  'use strict';

  function c(p) { return p.compatibilite || {}; }
  function num(v) { return typeof v === 'number' && !isNaN(v) ? v : null; }
  var F = {
    prix: function (p) { return num(p.prix_indicatif); },
    poids: function (p) { return num((c(p).mobilite || {}).poids_kg); },
    heures: function (p) { return num((c(p).batterie || {}).autonomie_heures); },
    diag: function (p) { return num((c(p).ecran || {}).diagonale_pouces); },
    tech: function (p) { return (c(p).ecran || {}).technologie || null; },
    hz: function (p) { return num((c(p).ecran || {}).frequence_max_hz); },
    ram: function (p) { return num((c(p).performance || {}).ram_go); },
    ssd: function (p) { return num((c(p).performance || {}).stockage_go); },
    cpu: function (p) { return num((c(p).performance || {}).niveau); },
    gpu: function (p) { return num((c(p).graphique || {}).niveau); },
    dedie: function (p) { var v = (c(p).graphique || {}).dedie; return typeof v === 'boolean' ? v : null; },
    os: function (p) { return p.os && p.os !== 'inconnu' ? p.os : null; },
    score: function (p, profil) { return num((p.profil_scores || {})[profil]); }
  };
  function cmp(v, test) { return v === null ? null : !!test(v); }

  /* Usages : la case « adaptée » veut dire un score de profil de 7 sur 9 ou plus (calculé par construire.py). */
  var USAGES = [
    { id: 'etudiant', label: 'Études et web', detail: 'Cours, notes, visios', photo: 'pc-etudiant' },
    { id: 'professionnel', label: 'Travail de bureau', detail: 'Mails, tableaux, multitâche', photo: 'pc-bureau' },
    { id: 'createur', label: 'Photo et montage', detail: 'Exports, effets, gros fichiers', photo: 'pc-creation' },
    { id: 'gamer', label: 'Jeux vidéo', detail: 'Jeux récents, écran rapide', photo: 'pc-jeu' }
  ];

  function steps() {
    return [
      { id: 'usage', titre: 'Usage', question: 'Qu’allez-vous en faire ?',
        aide: 'L’usage décide de ce qui compte. Plusieurs choix : l’un ou l’autre.',
        options: USAGES.map(function (u) {
          return { id: u.id, label: u.label, detail: u.detail, photo: u.photo,
            test: function (p) { return cmp(F.score(p, u.id), function (s) { return s >= 7; }); } };
        }) },
      { id: 'budget', titre: 'Budget', single: true, budget: true, question: 'Budget maximum ?',
        aide: 'Un plafond : un PC plus cher reste proposé, signalé.',
        options: [600, 800, 1000, 1200, 1500, 1800, 2500, 3500].map(function (max) {
          return { id: 'eur' + max, label: 'Jusqu’à ' + max.toLocaleString('fr-FR') + ' €', max: max,
            test: function (p) { return cmp(F.prix(p), function (v) { return v <= max; }); } };
        }) },
      { id: 'poids', titre: 'Poids', question: 'Poids acceptable ?',
        aide: 'Au-delà de 2 kg, on le porte rarement. Poids absent : compte pour moitié.',
        options: [
          { id: 'leger', label: 'Léger (1,5 kg max)', icon: 'poids-leger', adv: 'Se glisse dans le sac.', comp: 'Souvent moins puissant.',
            test: function (p) { return cmp(F.poids(p), function (w) { return w <= 1.5; }); } },
          { id: 'moyen', label: 'Moyen (1,5 à 2 kg)', icon: 'poids-moyen', adv: 'Transportable.', comp: 'Se sent le soir.',
            test: function (p) { return cmp(F.poids(p), function (w) { return w > 1.5 && w <= 2; }); } },
          { id: 'lourd', label: 'Lourd (plus de 2 kg)', icon: 'poids-lourd', adv: 'Plus de puissance.', comp: 'Reste posé.',
            test: function (p) { return cmp(F.poids(p), function (w) { return w > 2; }); } }
        ] },
      { id: 'autonomie', titre: 'Autonomie', question: 'Loin d’une prise ?',
        aide: 'Heures annoncées ou mesurées. Fiche muette : compte pour moitié.',
        options: [
          { id: 'h8', label: 'Demi-journée (8 h ou plus)', adv: 'Une matinée sans chargeur.', comp: 'Chargeur dans le sac.',
            test: function (p) { return cmp(F.heures(p), function (h) { return h >= 8; }); } },
          { id: 'h12', label: 'Journée (12 h ou plus)', adv: 'Chargeur à la maison.', comp: 'Moins de choix.',
            test: function (p) { return cmp(F.heures(p), function (h) { return h >= 12; }); } }
        ] },
      { id: 'taille', titre: 'Taille d’écran', question: 'Taille d’écran ?',
        aide: '14″ est le compromis courant.',
        options: [
          { id: 'petit', label: 'Compact (13 à 14″)', icon: 'taille-petit', adv: 'Léger et discret.', comp: 'Un peu à l’étroit.',
            test: function (p) { return cmp(F.diag(p), function (d) { return d < 14.6; }); } },
          { id: 'moyen', label: 'Confortable (15 à 16″)', icon: 'taille-moyen', adv: 'Deux fenêtres côte à côte.', comp: 'Plus lourd.',
            test: function (p) { return cmp(F.diag(p), function (d) { return d >= 14.6 && d < 16.6; }); } },
          { id: 'grand', label: 'Grand (17″ et plus)', icon: 'taille-grand', adv: 'Presque un écran de bureau.', comp: 'Lourd, reste posé.',
            test: function (p) { return cmp(F.diag(p), function (d) { return d >= 16.6; }); } }
        ] },
      { id: 'ecran', titre: 'Qualité d’écran', question: 'Qualité d’écran ?',
        aide: 'OLED et mini-LED : noirs profonds.',
        options: [
          { id: 'contraste', label: 'Belles couleurs (OLED, mini-LED)', adv: 'Noirs profonds, couleurs fidèles.', comp: 'Plus cher.',
            test: function (p) { var t = F.tech(p); return t === null ? null : /OLED|Mini-LED/i.test(t); } },
          { id: 'fluide', label: 'Très fluide (120 Hz ou plus)', adv: 'Défilement et jeux plus doux.', comp: 'Batterie plus sollicitée.',
            test: function (p) { return cmp(F.hz(p), function (h) { return h >= 120; }); } }
        ] },
      { id: 'memoire', titre: 'Mémoire vive', question: 'Mémoire vive ?',
        aide: '16 Go : choix serein. Souvent soudée, non évolutive.',
        options: [
          { id: 'm16', label: '16 Go ou plus', adv: 'Beaucoup d’onglets ouverts.', comp: 'Juste pour les gros projets.',
            test: function (p) { return cmp(F.ram(p), function (r) { return r >= 16; }); } },
          { id: 'm32', label: '32 Go ou plus', adv: 'Montage et 3D à l’aise.', comp: 'Inutile pour écrire.',
            test: function (p) { return cmp(F.ram(p), function (r) { return r >= 32; }); } }
        ] },
      { id: 'stockage', titre: 'Stockage', question: 'Stockage ?',
        aide: 'Photos sauvegardées en ligne : 512 Go suffisent.',
        options: [
          { id: 's512', label: '512 Go ou plus', adv: 'Confortable.', comp: 'Se remplit avec les jeux.',
            test: function (p) { return cmp(F.ssd(p), function (s) { return s >= 512; }); } },
          { id: 's1000', label: '1 To ou plus', adv: 'Vidéos et jeux.', comp: 'Plus cher.',
            test: function (p) { return cmp(F.ssd(p), function (s) { return s >= 1000; }); } }
        ] },
      { id: 'graphique', titre: 'Carte graphique', question: 'Partie graphique ?',
        aide: 'Une carte dédiée ne sert qu’au jeu, à la 3D et au montage.',
        options: [
          { id: 'integree', label: 'Intégrée (au quotidien)', adv: 'Léger, autonome, moins cher.', comp: 'Jeux récents limités.',
            test: function (p) { return cmp(F.dedie(p), function (d) { return !d; }); } },
          { id: 'dediee', label: 'Carte dédiée', adv: 'Jeux et montage rapides.', comp: 'Lourd, chauffe.',
            test: function (p) { return cmp(F.dedie(p), function (d) { return d; }); } },
          { id: 'puissante', label: 'Carte puissante (RTX 5070+)', adv: 'Jeux exigeants.', comp: 'Cher, bruyant.',
            test: function (p) { return cmp(F.gpu(p), function (g) { return g >= 5; }); } }
        ] },
      { id: 'systeme', titre: 'Système', question: 'Système ?',
        aide: 'Selon vos logiciels et vos autres appareils.',
        options: [
          { id: 'windows', label: 'Windows', adv: 'Le plus grand choix.', comp: 'Plus d’entretien.', test: function (p) { var o = F.os(p); return o === null ? null : o === 'windows'; } },
          { id: 'macos', label: 'macOS', adv: 'Simple, va avec l’iPhone.', comp: 'Cher, peu de jeux.', test: function (p) { var o = F.os(p); return o === null ? null : o === 'macos'; } },
          { id: 'chromeos', label: 'ChromeOS', adv: 'Léger et rapide.', comp: 'Centré sur le web.', test: function (p) { var o = F.os(p); return o === null ? null : o === 'chromeos'; } }
        ] }
    ];
  }

  /* À égalité de cases : l’usage coché le mieux servi, sinon le meilleur score tous profils. */
  function tiebreak(p, eng) {
    var us = eng.chosenList('usage').map(function (o) { return o.id; });
    var ids = us.length ? us : USAGES.map(function (u) { return u.id; });
    return Math.max.apply(null, ids.map(function (id) { return F.score(p, id) || 0; }));
  }

  /* ---------- Le juste PC : ce dont vous avez besoin, face à ce que le PC apporte ----------
     Besoins par usage (repères du guide, pas des minimums constructeur). Plusieurs usages : on garde le plus exigeant. */
  var BESOINS = {
    etudiant: { cpu: 2, gpu: 0, ram: 16, ssd: 512, poids: 1.6, heures: 10 },
    professionnel: { cpu: 3, gpu: 0, ram: 16, ssd: 512, poids: 1.8, heures: 8 },
    createur: { cpu: 5, gpu: 3, ram: 32, ssd: 1000, poids: null, heures: null },
    gamer: { cpu: 5, gpu: 4, ram: 16, ssd: 1000, poids: null, heures: null }
  };
  function besoins(usages) {
    var b = null;
    usages.forEach(function (u) {
      var x = BESOINS[u]; if (!x) return;
      if (!b) { b = Object.assign({}, x); return; }
      ['cpu', 'gpu', 'ram', 'ssd'].forEach(function (k) { b[k] = Math.max(b[k], x[k]); });
      b.poids = b.poids === null || x.poids === null ? null : Math.max(b.poids, x.poids);
      b.heures = b.heures === null || x.heures === null ? null : Math.max(b.heures, x.heures);
    });
    return b;
  }
  /* Pour chaque composant : le niveau du PC, le besoin, et un verdict « juste », « en trop », « trop juste » ou « inconnu ».
     « En trop » : nettement au-dessus du besoin (vous le payez sans vous en servir). */
  function justePc(p, usages) {
    var b = besoins(usages || []);
    if (!b) return null;
    var rows = [];
    function row(id, label, v, need, opts) {
      var o = opts || {}, st;
      if (need === null) return;
      if (v === null) st = 'inconnu';
      else if (o.moins ? v > need : v < need) st = 'court';
      else if (o.trop(v, need)) st = 'trop';
      else st = 'juste';
      rows.push({ id: id, label: label, v: v, need: need, max: o.max, st: st, txt: o.txt(v, need, st) });
    }
    var ram = F.ram(p), ssd = F.ssd(p), cpu = F.cpu(p), gpu = F.gpu(p), w = F.poids(p), h = F.heures(p);
    row('cpu', 'Processeur', cpu, b.cpu, { max: 7, trop: function (v, n) { return v >= n + 4; },
      txt: function (v, n, st) { return st === 'trop' ? 'Bien plus puissant que nécessaire' : st === 'court' ? 'Un peu juste pour cet usage' : st === 'inconnu' ? 'Niveau non renseigné' : 'À la hauteur'; } });
    row('gpu', 'Carte graphique', gpu, b.gpu, { max: 7, trop: function (v, n) { return n === 0 ? v >= 3 : v >= n + 3; },
      txt: function (v, n, st) { return st === 'trop' ? (n === 0 ? 'Carte dédiée inutile pour vous : poids, chaleur et prix en plus' : 'Plus puissante que nécessaire') : st === 'court' ? 'Trop faible pour cet usage' : st === 'inconnu' ? 'Non renseignée' : (n === 0 ? 'Intégrée : ce qu’il vous faut' : 'À la hauteur'); } });
    row('ram', 'Mémoire vive', ram, b.ram, { max: 64, trop: function (v, n) { return v >= n * 2 && v >= 32; },
      txt: function (v, n, st) { return (v ? v + ' Go : ' : '') + (st === 'trop' ? 'beaucoup plus que nécessaire' : st === 'court' ? n + ' Go conseillés' : st === 'inconnu' ? 'non renseignée' : 'confortable'); } });
    row('ssd', 'Stockage', ssd, b.ssd, { max: 2048, trop: function (v, n) { return v >= n * 4; },
      txt: function (v, n, st) { return (v ? (v >= 1000 ? (v / 1000).toLocaleString('fr-FR') + ' To' : v + ' Go') + ' : ' : '') + (st === 'trop' ? 'bien plus que nécessaire' : st === 'court' ? (n >= 1000 ? '1 To' : n + ' Go') + ' conseillés' : st === 'inconnu' ? 'non renseigné' : 'suffisant'); } });
    row('poids', 'Poids', w, b.poids, { moins: true, max: 3, trop: function () { return false; },
      txt: function (v, n, st) { return st === 'inconnu' ? 'Poids absent de la fiche' : String(v).replace('.', ',') + ' kg : ' + (st === 'court' ? 'lourd à porter tous les jours' : 'facile à porter'); } });
    row('heures', 'Autonomie', h, b.heures, { max: 24, trop: function () { return false; },
      txt: function (v, n, st) { return st === 'inconnu' ? 'Heures non annoncées ni mesurées' : v + ' h : ' + (st === 'court' ? 'courte pour une journée sans prise' : 'de quoi tenir'); } });
    var trop = rows.filter(function (r) { return r.st === 'trop'; }), court = rows.filter(function (r) { return r.st === 'court'; });
    var verdict = !trop.length && !court.length ? 'Taillé pour vous : rien d’important en trop ni en moins.'
      : trop.length && !court.length ? 'Vous payez pour ' + trop.map(function (r) { return r.label.toLowerCase(); }).join(' et ') + ' dont vous ne vous servirez pas : un modèle plus simple peut suffire.'
      : court.length && !trop.length ? 'Attention : ' + court.map(function (r) { return r.label.toLowerCase(); }).join(' et ') + ' en dessous de votre usage.'
      : 'Déséquilibré : ' + trop.map(function (r) { return r.label.toLowerCase(); }).join(', ') + ' en trop, ' + court.map(function (r) { return r.label.toLowerCase(); }).join(', ') + ' en dessous.';
    return { rows: rows, trop: trop.length, court: court.length, verdict: verdict };
  }

  var api = { steps: steps, tiebreak: tiebreak, besoins: besoins, justePc: justePc, USAGES: USAGES, F: F,
    price: function (p) { return F.prix(p); } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PcQuiz = api;
})(typeof window !== 'undefined' ? window : globalThis);
