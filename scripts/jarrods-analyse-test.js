'use strict';
/* Analyse des relevés Jarrod's Tech (tools/pc-portables/jarrods/analyse.js), sans réseau.
   Les exemples reprennent le format des tableaux publiés par jarrods.tech. */
const assert = require('node:assert/strict');
const { lireNom, nombre, cleColonne, lireTable, rapprocher } = require('../tools/pc-portables/jarrods/analyse.js');

const a = lireNom('Lenovo Legion 5i (2025) - (Intel Core Ultra 7 255HX/5070 8GB 115W) 80Wh');
assert.equal(a.modele, 'Lenovo Legion 5i');
assert.equal(a.annee, 2025);
assert.equal(a.cpu, 'Intel Core Ultra 7 255HX');
assert.equal(a.gpu, '5070');
assert.equal(a.vram_go, 8);
assert.equal(a.gpu_w, 115);
assert.equal(a.batterie_wh, 80);

const b = lireNom('Asus TUF A16');
assert.equal(b.modele, 'Asus TUF A16');
assert.equal(b.annee, undefined, 'une année absente reste absente');
assert.equal(b.gpu_w, undefined, 'des watts absents restent absents');

assert.equal(nombre('28,698'), 28698);
assert.equal(nombre('442 min'), 442);
assert.equal(nombre('—'), null);
assert.equal(cleColonne('YouTube Playback (minutes)'), 'youtube_min');
assert.equal(cleColonne('Gaming (minutes)'), 'jeu_batterie_min');
assert.equal(cleColonne('Time Spy Graphics'), 'timespy');
assert.equal(cleColonne('Colonne inconnue'), null);

const lignes = lireTable({ entetes: ['Laptop', 'YouTube Playback (minutes)', 'Gaming (minutes)'],
  lignes: [['Lenovo Legion 5i (2025) - (Intel Core Ultra 7 255HX/5070 8GB 115W) 80Wh', '442', '136']] }, { url: 'https://jarrods.tech/list-of-laptop-battery-life/' });
assert.equal(lignes[0].mesures.youtube_min, 442);
assert.equal(lignes[0].mesures.jeu_batterie_min, 136);
assert.equal(lignes[0].mesures.batterie_wh, 80, 'les Wh lus dans le nom complètent la ligne');
assert.equal(lignes[0].source.url, 'https://jarrods.tech/list-of-laptop-battery-life/', 'chaque ligne garde sa source');

const cat = [{ id: 'asus-rog-zephyrus-g16', nom: 'Asus ROG Zephyrus G16' }, { id: 'lenovo-loq-15', nom: 'Lenovo LOQ 15' }];
assert.equal(rapprocher('ASUS ROG Zephyrus G16', cat).id, 'asus-rog-zephyrus-g16');
assert.equal(rapprocher('Razer Blade 16', cat), null, 'un modèle absent n’est rapproché de rien');

console.log('OK : relevés Jarrod’s Tech lus (noms de configuration, colonnes, sources, rapprochement).');
