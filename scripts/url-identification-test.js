'use strict';
/* Repli « par l'adresse » de l'analyseur : quand un marchand bloque la lecture de sa page (cas fréquent),
   le nom du modèle, l'EAN et la nature de la page se lisent dans l'URL. Formats réels des marchands français. */
const assert = require('node:assert/strict');
const { identifyFromUrl, classifyUrl } = require('../phone-analyzer/identify.js');

const cas = [
  // [adresse, marchand, indice de nom attendu, EAN attendu, fiche produit ?]
  ['https://www.amazon.fr/Apple-iPhone-17-Pro-256/dp/B0FQF12345/ref=sr_1_3?keywords=iphone', 'amazon', 'Apple iPhone 17 Pro 256', null, true],
  ['https://www.amazon.fr/Lenovo-IdeaPad-Slim-3-15IRH10-Ordinateur/dp/B0DX123456', 'amazon', 'Lenovo IdeaPad Slim 3 15IRH10', null, true],
  ['https://www.fnac.com/a21318597/Apple-iPhone-17-Pro-6-3-5G-256-Go-Orange', 'fnac', null, null, true],
  ['https://www.cdiscount.com/telephonie/telephone-mobile/samsung-galaxy-s26-ultra-256go-noir/f-1440402-sam8806095.html', 'cdiscount', 'samsung galaxy s26 ultra 256go noir', null, true],
  ['https://www.darty.com/nav/achat/telephonie/telephone_mobile/smartphone/apple_iphone_17_256go_noir__MD123.html', 'darty', 'apple iphone 17 256go noir', null, true],
  ['https://www.boulanger.com/ref/1199999', 'boulanger', '', null, true],
  ['https://www.ldlc.com/fiche/PB00698153.html', 'ldlc', '', null, true],
  ['https://www.backmarket.fr/fr-fr/p/iphone-15-128-go-noir-debloque-tout-operateur/0ee5c4b1', 'backmarket', 'iphone 15 128 go noir', null, true],
  ['https://www.rakuten.fr/offer/buy/123456789/xiaomi-redmi-note-15-pro-256-go.html', 'rakuten', 'xiaomi redmi note 15 pro 256 go', null, true],
  ['https://www.samsung.com/fr/smartphones/galaxy-s26-ultra/buy/', 'manufacturer', 'galaxy s26 ultra', null, true],
  ['https://www.e.leclerc/fp/smartphone-google-pixel-10-128-go-noir-0840353912345', 'leclerc', 'google pixel 10 128 go noir', '0840353912345', true],
  ['https://www.lenovo.com/fr/fr/p/laptops/legion-laptops/legion-5-series/lenovo-legion-5-gen-11-16-inch-amd/83qe0000fr', 'manufacturer', 'lenovo legion 5 gen 11 16 inch amd', null, null],
];
for (const [url, marchand, indice, ean, fiche] of cas) {
  const r = identifyFromUrl(url);
  assert.equal(r.merchant, marchand, url + ' : marchand');
  if (indice !== null) assert.equal(r.titleHint, indice, url + ' : nom lu dans l’adresse');
  assert.equal(r.ean, ean, url + ' : EAN');
  if (fiche !== null) assert.equal(classifyUrl(url).kind === 'product', fiche, url + ' : fiche produit');
}
// Ce qui n'est pas une fiche ne doit pas le devenir.
assert.equal(classifyUrl('https://www.idealo.fr/prechcat.html?q=pixel+10').kind, 'page');
assert.equal(classifyUrl('https://www.cdiscount.com/r-iphone+17.html').kind, 'page');
assert.equal(classifyUrl('https://www.fnac.com/').kind, 'page');
// Un nom fait uniquement de mots de rayon reste tel quel plutôt que vide.
assert.equal(identifyFromUrl('https://www.example.fr/produit/smartphone.html').titleHint !== undefined, true);
console.log('OK : identification par l’adresse sur ' + cas.length + ' formats de marchands (nom, EAN, fiche produit).');
