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
        aide: 'Un PC n’est pas bon « en général » : l’usage décide de ce qui compte. Plusieurs usages : le PC doit convenir à l’un d’eux.',
        options: USAGES.map(function (u) {
          return { id: u.id, label: u.label, detail: u.detail, photo: u.photo,
            test: function (p) { return cmp(F.score(p, u.id), function (s) { return s >= 7; }); } };
        }) },
      { id: 'budget', titre: 'Budget', single: true, budget: true, question: 'Quel est votre budget maximum ?',
        aide: 'Un plafond, pas un filtre : un modèle plus cher reste proposé, signalé au-dessus de votre budget.',
        options: [600, 800, 1000, 1200, 1500, 1800, 2500, 3500].map(function (max) {
          return { id: 'eur' + max, label: 'Jusqu’à ' + max.toLocaleString('fr-FR') + ' €', max: max,
            test: function (p) { return cmp(F.prix(p), function (v) { return v <= max; }); } };
        }) },
      { id: 'poids', titre: 'Poids', question: 'Combien peut-il peser dans le sac ?',
        aide: 'Au-delà de 2 kg, on le porte rarement tous les jours. Le poids manque sur certaines fiches : il compte alors pour moitié.',
        options: [
          { id: 'leger', label: 'Léger (1,5 kg ou moins)', adv: 'On l’oublie dans le sac.', comp: 'Souvent moins puissant, moins de ports.',
            test: function (p) { return cmp(F.poids(p), function (w) { return w <= 1.5; }); } },
          { id: 'moyen', label: 'Moyen (1,5 à 2 kg)', adv: 'Transportable sans effort.', comp: 'Se sent sur une longue journée.',
            test: function (p) { return cmp(F.poids(p), function (w) { return w > 1.5 && w <= 2; }); } },
          { id: 'lourd', label: 'Peu importe (plus de 2 kg)', adv: 'Plus de puissance et de refroidissement.', comp: 'Reste surtout posé sur un bureau.',
            test: function (p) { return cmp(F.poids(p), function (w) { return w > 2; }); } }
        ] },
      { id: 'autonomie', titre: 'Autonomie', question: 'Combien d’heures loin d’une prise ?',
        aide: 'Heures annoncées par le fabricant ou mesurées par un test. Beaucoup de fiches ne les donnent pas : elles comptent pour moitié.',
        options: [
          { id: 'h8', label: 'Une demi-journée (8 h ou plus)', adv: 'Une matinée de cours ou de réunions.', comp: 'Prévoir le chargeur pour la journée.',
            test: function (p) { return cmp(F.heures(p), function (h) { return h >= 8; }); } },
          { id: 'h12', label: 'Une journée (12 h ou plus)', adv: 'Le chargeur reste à la maison.', comp: 'Souvent des puces Arm ou Apple, moins pour le jeu.',
            test: function (p) { return cmp(F.heures(p), function (h) { return h >= 12; }); } }
        ] },
      { id: 'taille', titre: 'Taille d’écran', question: 'Quelle taille d’écran ?',
        aide: 'La diagonale décide du poids et du confort de lecture. 14 pouces est le compromis le plus courant.',
        options: [
          { id: 'petit', label: 'Compact (13 à 14″)', adv: 'Léger, tient sur une tablette de train.', comp: 'Moins confortable pour deux fenêtres côte à côte.',
            test: function (p) { return cmp(F.diag(p), function (d) { return d < 14.6; }); } },
          { id: 'moyen', label: 'Confortable (15 à 16″)', adv: 'Deux documents côte à côte.', comp: 'Plus lourd à porter.',
            test: function (p) { return cmp(F.diag(p), function (d) { return d >= 14.6 && d < 16.6; }); } },
          { id: 'grand', label: 'Grand (17″ et plus)', adv: 'Presque un écran de bureau.', comp: 'Lourd, reste souvent posé.',
            test: function (p) { return cmp(F.diag(p), function (d) { return d >= 16.6; }); } }
        ] },
      { id: 'ecran', titre: 'Qualité d’écran', question: 'Qu’attendez-vous de l’écran ?',
        aide: 'L’OLED et le mini-LED donnent des noirs profonds ; 120 Hz ou plus rend le défilement et les jeux plus fluides.',
        options: [
          { id: 'contraste', label: 'Belles couleurs (OLED ou mini-LED)', adv: 'Noirs profonds, couleurs fidèles pour la photo.', comp: 'Plus cher ; l’OLED consomme plus sur fond blanc.',
            test: function (p) { var t = F.tech(p); return t === null ? null : /OLED|Mini-LED/i.test(t); } },
          { id: 'fluide', label: 'Très fluide (120 Hz ou plus)', adv: 'Défilement et jeux plus doux.', comp: 'Consomme un peu plus de batterie.',
            test: function (p) { return cmp(F.hz(p), function (h) { return h >= 120; }); } }
        ] },
      { id: 'memoire', titre: 'Mémoire vive', question: 'Combien de mémoire vive ?',
        aide: '16 Go est le choix serein pour la plupart des usages ; 32 Go pour le montage lourd. Souvent soudée : elle ne s’ajoute pas après l’achat.',
        options: [
          { id: 'm16', label: '16 Go ou plus', adv: 'Beaucoup d’onglets et de logiciels ouverts.', comp: 'Juste pour les très gros projets.',
            test: function (p) { return cmp(F.ram(p), function (r) { return r >= 16; }); } },
          { id: 'm32', label: '32 Go ou plus', adv: 'Montage, 3D, gros fichiers.', comp: 'Inutile pour écrire et naviguer.',
            test: function (p) { return cmp(F.ram(p), function (r) { return r >= 32; }); } }
        ] },
      { id: 'stockage', titre: 'Stockage', question: 'Combien de place pour vos fichiers ?',
        aide: '512 Go suffisent si vos photos sont sauvegardées en ligne. 1 To pour les vidéos et les jeux.',
        options: [
          { id: 's512', label: '512 Go ou plus', adv: 'Confortable pour la plupart des gens.', comp: 'Se remplit vite avec les jeux.',
            test: function (p) { return cmp(F.ssd(p), function (s) { return s >= 512; }); } },
          { id: 's1000', label: '1 To ou plus', adv: 'Vidéos, jeux, projets photo.', comp: 'Plus cher, inutile si tout est en ligne.',
            test: function (p) { return cmp(F.ssd(p), function (s) { return s >= 1000; }); } }
        ] },
      { id: 'graphique', titre: 'Carte graphique', question: 'Quelle partie graphique ?',
        aide: 'Une carte dédiée ne sert qu’au jeu, à la 3D et au montage exigeant. Sinon, elle ajoute surtout du poids, de la chaleur et du prix.',
        options: [
          { id: 'integree', label: 'Intégrée (suffit au quotidien)', adv: 'Plus léger, plus autonome, moins cher.', comp: 'Limité pour les jeux récents.',
            test: function (p) { return cmp(F.dedie(p), function (d) { return !d; }); } },
          { id: 'dediee', label: 'Carte dédiée', adv: 'Jeux et montage plus rapides.', comp: 'Plus lourd, chauffe, vide la batterie.',
            test: function (p) { return cmp(F.dedie(p), function (d) { return d; }); } },
          { id: 'puissante', label: 'Carte dédiée puissante (RTX 5070 ou plus)', adv: 'Jeux exigeants en haute qualité.', comp: 'Cher, lourd, bruyant en charge.',
            test: function (p) { return cmp(F.gpu(p), function (g) { return g >= 5; }); } }
        ] },
      { id: 'systeme', titre: 'Système', question: 'Quel système ?',
        aide: 'Regardez d’abord vos logiciels et vos autres appareils. Windows offre le plus grand choix ; macOS s’accorde avec l’iPhone ; ChromeOS est simple et centré sur le web.',
        options: [
          { id: 'windows', label: 'Windows', test: function (p) { var o = F.os(p); return o === null ? null : o === 'windows'; } },
          { id: 'macos', label: 'macOS', test: function (p) { var o = F.os(p); return o === null ? null : o === 'macos'; } },
          { id: 'chromeos', label: 'ChromeOS', test: function (p) { var o = F.os(p); return o === null ? null : o === 'chromeos'; } }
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
