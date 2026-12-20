'use strict';
/* Recherche du site (tiroir commun) : ouverture, résultats lisibles, surlignage, état vide et « aucun résultat ». */
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
let fail = 0, ok = 0;
const check = (c, m) => { if (c) ok++; else { fail++; console.error('ÉCHEC :', m); } };

const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://l').pathname));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.setHeader('Content-Type', ({ '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp' })[path.extname(f)] || 'application/octet-stream');
  fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch();
  for (const width of [1280, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 860 }, locale: 'fr-FR' });
    const errs = [];
    page.on('pageerror', e => errs.push(String(e)));
    await page.goto(base + 'pc-portables.html', { waitUntil: 'networkidle' });
    await page.click('#search-toggle');
    await page.waitForSelector('#search-panel:not([hidden])');
    check(await page.evaluate(() => document.activeElement.id === 'site-search-input'), width + ' : le champ ne reçoit pas le focus');
    check(await page.$$eval('.search-try [data-q]', b => b.length) >= 4, width + ' : pistes de recherche absentes');
    check(await page.$$eval('.search-quick img', i => i.length) === 6, width + ' : les six guides avec vignette sont attendus');

    await page.fill('#site-search-input', 'batterie');
    await page.waitForSelector('.search-result', { timeout: 15000 });
    const r = await page.evaluate(() => {
      const items = [...document.querySelectorAll('.search-result')];
      const keys = items.map(a => a.querySelector('.search-result-page').textContent + '|' + a.querySelector('.search-result-title').textContent);
      const text = items.map(a => a.innerText).join('\n');
      return { n: items.length, unique: new Set(keys).size, marks: document.querySelectorAll('.search-result mark').length,
        count: (document.querySelector('.search-count') || {}).textContent || '', glued: /[a-zé](PC portables|Smartphones|Batteries externes)/.test(text),
        badPunct: /\s[,.)]/.test(text) };
    });
    check(r.n > 0 && r.n <= 12, width + ' : 1 à 12 résultats attendus, obtenu ' + r.n);
    check(r.unique === r.n, width + ' : résultats en double');
    check(r.marks > 0, width + ' : le mot cherché n’est pas surligné');
    check(/résultat/.test(r.count), width + ' : nombre de résultats absent');
    check(!r.glued, width + ' : texte collé au nom du guide');
    check(!r.badPunct, width + ' : espace avant une ponctuation dans un extrait');

    await page.fill('#site-search-input', 'zzqxw');
    await page.waitForTimeout(300);
    check(await page.$eval('#site-search-results', e => /Aucun résultat/.test(e.textContent) && !!e.querySelector('[data-q]')), width + ' : « aucun résultat » sans pistes');

    await page.fill('#site-search-input', '');
    await page.waitForTimeout(300);
    check(await page.$$eval('.search-try [data-q]', b => b.length) >= 4, width + ' : l’état vide ne revient pas après effacement');

    await page.click('.search-try [data-q="OLED"]');
    await page.waitForSelector('.search-result', { timeout: 15000 });
    check(await page.inputValue('#site-search-input') === 'OLED', width + ' : une piste doit remplir le champ');

    await page.keyboard.press('Escape');
    check(await page.$eval('#search-panel', e => e.hidden), width + ' : Échap doit fermer la recherche');
    if (width === 1280) {
      await page.keyboard.press('Control+k');
      check(await page.$eval('#search-panel', e => !e.hidden), 'Ctrl K doit ouvrir la recherche');
      check(await page.$eval('#search-toggle', b => b.textContent.includes('Rechercher')), 'le bouton de l’en-tête doit afficher « Rechercher »');
    }
    check(!errs.length, width + ' : erreur JS ' + errs[0]);
    await page.close();
  }
  await browser.close(); server.close();
  console.log(`${ok} vérifications réussies, ${fail} échec(s).`);
  process.exit(fail ? 1 : 0);
})();
