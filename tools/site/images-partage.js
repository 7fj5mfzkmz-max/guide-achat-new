#!/usr/bin/env node
/* Images de partage (Open Graph, X) : une par page, 1200 × 630, dans le style du site
   (police Inter, papier clair, photo de couverture de la page).
   Lancer : NODE_PATH=$(npm root -g) node tools/site/images-partage.js
   Sortie : assets/brand/partage-<page>.jpg. Le gabarit (tools/site/gabarit.py) les référence. */
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const PAGES = [
  ['index', 'accueil', 'Quel appareil <em>choisir&nbsp;?</em>', 'Des guides indépendants, selon vos usages et votre budget.'],
  ['smartphones', 'smartphones', 'Quel smartphone <em>choisir&nbsp;?</em>', 'Un questionnaire, des modèles comparés, sans jargon.'],
  ['pc-portables', 'pc-portables', 'Quel PC portable <em>choisir&nbsp;?</em>', '10 critères à cocher, 71 modèles, le juste PC pour vous.'],
  ['montres', 'montres', 'Quelle montre <em>choisir&nbsp;?</em>', 'Ce que les montres connectées mesurent vraiment.'],
  ['ecouteurs', 'ecouteurs', 'Quels écouteurs <em>choisir&nbsp;?</em>', 'Des écouteurs choisis pour ce que vous en faites.'],
  ['batteries-externes', 'batteries-externes', 'Quelle batterie externe <em>choisir&nbsp;?</em>', 'La bonne capacité et la bonne puissance.'],
  ['projecteurs', 'projecteurs', 'Quel projecteur <em>choisir&nbsp;?</em>', 'Des mesures et des duels, sans promesses gonflées.'],
  ['analyseur', 'accueil', 'Analysez un produit <em>en collant son lien</em>', 'Caractéristiques expliquées, usages qui conviennent.'],
  ['a-propos', 'accueil', 'Bien pour tout le monde&nbsp;? <em>On préfère bien pour vous.</em>', 'Un guide indépendant : il ne vend rien.'],
];

const html = (photo, title, lead) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Inter;src:url(${ROOT}/assets/fonts/inter-latin.woff2) format("woff2");font-weight:100 900}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;display:grid;grid-template-columns:600px 600px;background:#fffcf8;font-family:Inter,sans-serif;color:#101114}
.t{padding:64px 56px 56px 72px;display:flex;flex-direction:column;justify-content:space-between}
.m{font-weight:800;font-size:40px;letter-spacing:-.04em;color:#8d3c27}.m i{font-style:normal;color:#c96f4a}
h1{font-weight:760;font-size:64px;line-height:1.02;letter-spacing:-.055em}h1 em{font-style:normal;color:#8d3c27}
p{font-size:26px;line-height:1.35;color:#45484f;max-width:30ch}
.p{background:#f7f1ea url(${ROOT}/assets/photos/couv-${photo}-1200.webp) center/cover;border-radius:28px 0 0 28px}
</style><div class="t"><div class="m">Guide<i>·</i>Achat</div><h1>${title}</h1><p>${lead}</p></div><div class="p"></div>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [name, photo, title, lead] of PAGES) {
    const file = path.join(ROOT, 'assets/brand/partage-' + name + '.jpg');
    const tmp = path.join(require('os').tmpdir(), 'partage.html');
    fs.writeFileSync(tmp, html(photo, title, lead));
    await page.goto('file://' + tmp);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: file, type: 'jpeg', quality: 82 });
    console.log(path.relative(ROOT, file), Math.round(fs.statSync(file).size / 1024) + ' Ko');
  }
  await browser.close();
})();
