'use strict';
/* Quiz PC portables : cases multiples, classement par critères respectés, « Le juste PC ».
   Usage : node scripts/pc-quiz-test.js */
const assert = require('node:assert/strict');
const Q = require('../assets/js/quiz-cases.js');
const P = require('../assets/js/pc-quiz-logic.js');
const data = require('../data/pc-portables.json');
const items = data.produits;
let ok = 0, ko = 0;
function check(name, fn) { try { fn(); ok++; console.log('OK    ' + name); } catch (e) { ko++; console.log('ÉCHEC ' + name + '\n      ' + e.message); } }
const make = () => new Q.Engine(items, P.steps(), { tiebreak: P.tiebreak, price: P.price });

check('Chaque réponse du quiz correspond à au moins un modèle du catalogue', () => {
  const e = make();
  e.steps.forEach(s => s.options.forEach(o => assert.ok(e.availability(s.id, o.id).ok > 0, s.id + ' / ' + o.id)));
});
check('Plusieurs réponses dans un critère valent « l’une ou l’autre » ; cocher n’en retire aucune', () => {
  const e = make();
  e.toggle('usage', 'gamer'); e.toggle('usage', 'etudiant'); e.toggle('memoire', 'm16');
  assert.deepEqual(e.sel.usage, ['gamer', 'etudiant']);
  const g = items.find(p => p.profil_scores.gamer >= 7 && p.profil_scores.etudiant < 7);
  assert.equal(e.matchStep('usage', g), true);
  e.toggle('usage', 'gamer');
  assert.deepEqual(e.sel.usage, ['etudiant']);
  assert.deepEqual(e.sel.memoire, ['m16']);
});
check('Le budget n’a qu’une valeur et ne retire aucun modèle', () => {
  const e = make();
  e.toggle('budget', 'eur800'); e.toggle('budget', 'eur1200');
  assert.deepEqual(e.sel.budget, ['eur1200']);
  const cher = items.find(p => p.prix_indicatif > 3000);
  assert.equal(e.overBudget(cher), true);
  assert.equal(e.recommend(5).length, 5);
});
check('Recommandation : le premier coche le plus de cases ; les suivants du moins cher au plus cher', () => {
  const e = make();
  e.toggle('usage', 'gamer'); e.toggle('budget', 'eur1500'); e.toggle('graphique', 'dediee'); e.toggle('stockage', 's1000');
  const r = e.recommend(5), top = e.fit(r[0]).points;
  items.forEach(p => assert.ok(e.fit(p).points <= top, p.id));
  const prix = r.slice(1).map(p => p.prix_indicatif);
  assert.deepEqual(prix, prix.slice().sort((a, b) => a - b));
});
check('Donnée absente : la case compte pour moitié (poids non renseigné)', () => {
  const e = make();
  e.toggle('poids', 'leger');
  const sans = items.find(p => !p.compatibilite.mobilite.poids_kg);
  assert.equal(e.fit(sans).points, 0.5);
});
check('Le juste PC : une carte dédiée est « en trop » pour des études', () => {
  const gamer = items.find(p => p.compatibilite.graphique.niveau >= 5);
  const j = P.justePc(gamer, ['etudiant']);
  assert.equal(j.rows.find(r => r.id === 'gpu').st, 'trop');
  assert.match(j.verdict, /payez|Déséquilibré/);
});
check('Le juste PC : 8 Go sont « trop justes » pour du montage ; sans usage, pas de verdict', () => {
  const petit = items.find(p => p.compatibilite.performance.ram_go === 8);
  assert.equal(P.justePc(petit, ['createur']).rows.find(r => r.id === 'ram').st, 'court');
  assert.equal(P.justePc(petit, []), null);
});
check('Le juste PC : plusieurs usages, on garde le besoin le plus exigeant', () => {
  const b = P.besoins(['etudiant', 'gamer']);
  assert.equal(b.gpu, 4); assert.equal(b.poids, null);
});
console.log('\n' + ok + ' réussi(s), ' + ko + ' échec(s)');
process.exit(ko ? 1 : 0);
