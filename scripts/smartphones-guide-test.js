'use strict';
/* Quiz « Mes critères » de la page Smartphones : cases à cocher, classement par critères respectés, recommandation et preuves.
   Données : data/smartphones-tests.json (fiches + tests publiés).
   Usage : node scripts/smartphones-guide-test.js */
const assert = require('node:assert/strict');
const L = require('../assets/js/smartphones-guide-logic.js');
const data = require('../data/smartphones-tests.json');

let ok = 0, ko = 0;
function check(name, fn) {
  try { fn(); ok++; console.log('OK    ' + name); }
  catch (e) { ko++; console.log('ÉCHEC ' + name + '\n      ' + e.message); }
}

/* Fiches synthétiques : chaque cas isole une règle. */
function phone(id, s) {
  return { id, nom: id, specs: Object.assign({ puce: 'Snapdragon 7 Gen 3', ecran: 'oled', pouces: 6.6, hz: 120, mah: 5000, charge_w: 45, sans_fil: null, mp: 50, tele: null, ois: null }, s || {}) };
}
const synth = [
  phone('a', { puce: 'Helio G81', ecran: 'lcd', pouces: 6.9, hz: 90, mah: 7000, charge_w: 18 }),
  phone('b', { puce: 'Snapdragon 7 Gen 3', pouces: 6.6, mah: 5000, charge_w: 45, tele: false }),
  phone('c', { puce: 'Snapdragon 8 Elite Gen 5', pouces: 6.3, hz: 144, mah: 4500, charge_w: 80, sans_fil: 50, tele: true, ois: true }),
  phone('d', { puce: null, pouces: null, hz: null, mah: null, charge_w: null })
];
const synthData = {
  classements: [{ test: 'X1', metrique: 'Autonomie totale', unite: 's', lignes: [
    { modele: 'b', variante: 'b-5000', rang: 1, mah: 5000 }, { modele: 'c', variante: 'c-4500', rang: 2, mah: 4500 }] }],
  tableaux: [], variantes: {}, observations: []
};

check('Toutes les fiches de la base sont proposées, avec des caractéristiques lues', () => {
  const g = new L.Guide(data.modeles, data);
  assert.equal(g.products.length, data.modeles.length);
  assert.ok(data.modeles.length >= 60);
  const avecMah = data.modeles.filter(m => typeof m.specs.mah === 'number').length;
  assert.ok(avecMah >= data.modeles.length - 2, 'capacités lues : ' + avecMah);
  const classees = data.modeles.filter(m => L.fields.niveau(m) !== null).length;
  assert.equal(classees, data.modeles.length);
  data.modeles.forEach(m => {
    assert.match(m.benchmark_puce.source, /^https:\/\//, m.id);
    assert.equal(L.fields.niveau(m), 1 + data.bareme_puce.filter(seuil => m.benchmark_puce.multicoeur >= seuil).length, m.id);
  });
});

check('« Tous les critères » : le budget France et la protection IP retiennent les valeurs confirmées', () => {
  const g = new L.Guide(data.modeles, data);
  g.choose('prix', 'eur300');
  assert.ok(g.results().length > 0);
  assert.ok(g.results().every(m => m.specs.prix_eur !== null && m.specs.prix_eur <= 300));
  g.clear('prix');
  g.choose('protection', 'ip68');
  assert.ok(g.results().length > 0);
  assert.ok(g.results().every(m => m.specs.indices_ip.includes('IP68')));
  assert.equal(g.step('maj'), null);
});

check('Une recommandation s’affiche dès le départ, et la priorité ne retire aucun modèle', () => {
  const g = new L.Guide(data.modeles, data);
  assert.equal(g.recommend(5).length, 5);
  g.choose('priorite', 'autonomie');
  assert.equal(g.results().length, data.modeles.length);
  assert.equal(g.criteria().length, 0);
});

check('Une donnée absente vaut « inconnue » : elle compte pour moitié, jamais comme un échec', () => {
  const g = new L.Guide(synth);
  const a = g.availability('batterie', 'b5000');
  assert.equal(a.ok, 1); assert.equal(a.unknown, 1);           // b : 5 000 mAh ; d : inconnu
  g.choose('batterie', 'b5000');
  assert.ok(!g.results().some(p => p.id === 'd'));
  assert.equal(g.fit(synth[3]).points, 0.5);
  assert.equal(g.fit(synth[0]).points, 0);
});

check('Plusieurs réponses dans un critère valent « l’une ou l’autre », et cocher n’en retire aucune', () => {
  const g = new L.Guide(synth);
  g.toggle('taille', 'compact'); g.toggle('taille', 'grand');
  assert.deepEqual(g.sel.taille, ['compact', 'grand']);
  assert.equal(g.matchStep('taille', synth[0]), true);      // a : 6,9″
  assert.equal(g.matchStep('taille', synth[2]), true);      // c : 6,3″
  assert.equal(g.matchStep('taille', synth[1]), false);     // b : 6,6″
  g.toggle('batterie', 'b7000');
  assert.deepEqual(g.sel.taille, ['compact', 'grand'], 'un autre critère ne retire rien');
  g.toggle('taille', 'compact');
  assert.deepEqual(g.sel.taille, ['grand']);
});

check('Le budget n’a qu’une valeur et ne retire aucun modèle : il compte comme un critère', () => {
  const g = new L.Guide(data.modeles, data);
  g.toggle('prix', 'eur300'); g.toggle('prix', 'eur500');
  assert.deepEqual(g.sel.prix, ['eur500']);
  assert.equal(g.recommend(5).length, 5);
  const cher = data.modeles.find(m => m.specs.prix_eur > 1000);
  assert.equal(g.overBudget(cher), true);
  assert.equal(g.fit(cher).miss, 1);
});

check('Recommandation : le premier coche le plus de critères ; les suivants vont du moins cher au plus cher', () => {
  const g = new L.Guide(data.modeles, data);
  g.choose('batterie', 'b7000'); g.choose('charge', 'w80'); g.choose('processeur', 'sommet');
  const r = g.recommend(5);
  assert.equal(r.length, 5);
  const top = g.fit(r[0]).points;
  data.modeles.forEach(m => assert.ok(g.fit(m).points <= top, m.id));
  const prix = r.slice(1).map(p => p.specs.prix_eur === null ? Infinity : p.specs.prix_eur);
  assert.deepEqual(prix, prix.slice().sort((x, y) => x - y));
});

check('Aucun modèle ne coche tout : on propose quand même les plus proches', () => {
  const g = new L.Guide(synth);
  g.choose('taille', 'compact'); g.choose('batterie', 'b7000');
  assert.equal(g.results().length, 0);
  const r = g.recommend(3);
  assert.equal(r.length, 3);
  assert.equal(g.fit(r[0]).points, 1);
});

check('Priorité autonomie : la plus grosse batterie passe devant ; un bon rang aux tests compte en plus', () => {
  const g = new L.Guide(synth, synthData);
  g.choose('priorite', 'autonomie');
  assert.equal(g.recommend(1)[0].id, 'a');          // 7 000 mAh
  assert.ok(g.score(synth[1], 'autonomie') > g.score(phone('b2', { mah: 5000, charge_w: 45 }), 'autonomie'), 'le rang publié de « b » le fait passer devant une fiche identique non testée');
});

check('Priorité puissance : la puce la mieux notée d’abord', () => {
  const g = new L.Guide(synth, synthData);
  g.choose('priorite', 'puissance');
  assert.equal(g.recommend(1)[0].id, 'c');
});

check('Étape « Tests » : ne garde que les modèles mesurés dans un classement ou un tableau', () => {
  const g = new L.Guide(data.modeles, data);
  g.choose('preuves', 'mesure');
  const r = g.results();
  assert.ok(r.length >= 20 && r.length < data.modeles.length);
  r.forEach(p => assert.ok(g.measured(p.id) > 0, p.id));
});

check('Rang publié lu dans son test, sans comparaison d’un test à l’autre', () => {
  const g = new L.Guide(data.modeles, data);
  assert.equal(g.autonomyPlace('vivo-x500-pro-max'), 1);  // 1er sur 6 en T07
  assert.equal(L.place({ rang: 6, n: 6 }), 0);
  assert.equal(L.place({ rang: null, n: 4 }), null);
  assert.equal(g.autonomyPlace('iphone-17e'), null);
});

check('Capacité retenue : la plus petite version annoncée (vivo X500 Pro Max Europe : 6 750 mAh)', () => {
  const m = data.modeles.find(x => x.id === 'vivo-x500-pro-max');
  assert.equal(m.specs.mah, 6750);
  assert.equal(m.specs.mah_max, 8000);
});

check('Charge : les watts sans fil et la charge inversée ne comptent pas comme charge filaire', () => {
  const x = data.modeles.find(m => m.id === 'xiaomi-18-pro-max').specs;
  assert.equal(x.charge_w, 100); assert.equal(x.sans_fil, 50);
  assert.equal(data.modeles.find(m => m.id === 'poco-x8-pro-max').specs.charge_w, 100);
  assert.equal(data.modeles.find(m => m.id === 'pixel-11').specs.charge_w, null);
});

check('Téléobjectif : « sans téléobjectif » vaut non, l’absence de mention reste inconnue', () => {
  assert.equal(data.modeles.find(m => m.id === 'oneplus-15r').specs.tele, false);
  assert.equal(data.modeles.find(m => m.id === 'iphone-17e').specs.tele, false);
  assert.equal(data.modeles.find(m => m.id === 'galaxy-s26-ultra').specs.tele, true);
  assert.equal(data.modeles.find(m => m.id === 'xiaomi-17').specs.tele, true);
});

check('Progression : seuls les critères cochés comptent ; la priorité n’est pas un critère', () => {
  const g = new L.Guide(data.modeles, data);
  g.choose('priorite', 'photo');
  assert.equal(g.progress().answered, 0);
  g.choose('ecran', 'oled'); g.choose('ecran', 'ltpo');
  assert.equal(g.progress().answered, 1);
  g.reset();
  assert.equal(g.progress().answered, 0);
  assert.equal(g.results().length, data.modeles.length);
});

check('Les tranches de batterie ne se chevauchent pas aux bornes', () => {
  const bornes = [2999, 3000, 4999, 5000, 6999, 7000, 8000, 8001];
  const g = new L.Guide(bornes.map(mah => phone(String(mah), { mah })));
  const comptes = g.step('batterie').options.map(o => g.availability('batterie', o.id).ok);
  assert.deepEqual(comptes, [1, 2, 2, 2, 1]);
});

console.log('\n' + ok + ' réussi(s), ' + ko + ' échec(s)');
process.exit(ko ? 1 : 0);
