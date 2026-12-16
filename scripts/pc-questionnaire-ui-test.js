'use strict';
/* Quiz PC portables dans le navigateur (Chromium via Playwright, site statique, aucun réseau externe) :
   onglets, cases multiples sans défilement, cinq résultats encadrés et triés, « Le juste PC », budget plafond,
   catalogue qui suit l’usage coché, « Tout décocher ». Ordinateur et mobile. */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (_) { console.error('Playwright introuvable (npm install).'); process.exit(1); }

const ROOT = path.resolve(process.env.SITE_ROOT || path.join(__dirname, '..'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const f = path.normalize(path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
let ok = 0, fails = 0;
async function check(label, fn) { try { await fn(); ok++; console.log('OK    ' + label); } catch (e) { fails++; console.error('ÉCHEC ' + label + ' : ' + e.message); } }

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : {});
  for (const [name, vp] of [['bureau', { width: 1280, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
    const page = await (await browser.newContext({ locale: 'fr-FR', viewport: vp })).newPage();
    const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto(base + '/pc-portables.html', { waitUntil: 'networkidle' });
    await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
    const opt = (s, o) => page.locator('#pcq-opts-' + s + ' [data-opt="' + o + '"]');

    await check(name + ' : l’onglet Quiz est ouvert, avec ses dix critères', async () => {
      if (await page.locator('#pc-tab-quiz').getAttribute('aria-selected') !== 'true') throw new Error('onglet');
      if (await page.locator('#pc-zone-comprendre').isVisible()) throw new Error('Comprendre visible');
      if (await page.locator('#pc-quiz .qz-step').count() !== 10) throw new Error('critères');
      if (!/Aucune case/.test(await page.locator('#pcq-progress').innerText())) throw new Error('progression initiale');
      if (!await page.locator('.qz-wait').isVisible()) throw new Error('invitation à cocher');
    });
    await check(name + ' : cocher ne fait pas défiler la page', async () => {
      await opt('usage', 'etudiant').scrollIntoViewIfNeeded();
      const y0 = await page.evaluate(() => scrollY);
      await opt('usage', 'etudiant').evaluate(b => b.click());
      await page.waitForTimeout(250);
      if (Math.abs(await page.evaluate(() => scrollY) - y0) > 40) throw new Error('défilement');
      if (!/^1 case cochée/.test(await page.locator('#pcq-progress').innerText())) throw new Error('progression');
    });
    await check(name + ' : plusieurs réponses par critère ; aucune n’en retire une autre', async () => {
      await opt('usage', 'professionnel').click();
      await page.locator('#pcq-btn-memoire').click();
      await opt('memoire', 'm16').click();
      if (await page.locator('#pcq-opts-usage [aria-pressed="true"]').count() !== 2) throw new Error('deux usages');
      if (await page.locator('#pcq-opts-memoire [aria-pressed="true"]').count() !== 1) throw new Error('mémoire');
      if (!/Études.*Travail/.test(await page.locator('#pcq-status-usage').innerText())) throw new Error('résumé');
    });
    await check(name + ' : cinq résultats, le meilleur encadré, les autres du moins cher au plus cher', async () => {
      if (await page.locator('#pcq-result .qz-rc').count() !== 5) throw new Error('nombre');
      if (!await page.locator('.qz-rc.is-best .qz-rc-k').isVisible()) throw new Error('meilleur choix');
      const prix = (await page.locator('.qz-list .qz-price').allTextContents()).map(t => Number(t.replace(/[^\d,]/g, '').replace(',', '.')) || Infinity);
      if (JSON.stringify(prix) !== JSON.stringify(prix.slice().sort((a, b) => a - b))) throw new Error(prix.join(' / '));
      if (!/Usage[\s\S]*Mémoire/.test(await page.locator('.qz-rc.is-best .qz-fit').innerText())) throw new Error('liste ✓/✗');
    });
    await check(name + ' : « Le juste PC » compare besoin et machine', async () => {
      const j = page.locator('.qz-rc.is-best .qz-juste');
      if (await j.locator('li').count() < 4) throw new Error('lignes');
      if (!(await j.locator('.qz-juste-v').innerText()).length) throw new Error('verdict');
    });
    await check(name + ' : le budget n’a qu’une valeur et signale les modèles plus chers', async () => {
      await page.locator('#pcq-btn-budget').click();
      await opt('budget', 'eur1000').click();
      await opt('budget', 'eur600').click();
      if (await page.locator('#pcq-opts-budget [aria-pressed="true"]').count() !== 1) throw new Error('une valeur');
      if (!await page.locator('#pcq-result .qz-over').count()) throw new Error('mention « au-dessus du budget »');
    });
    await check(name + ' : le catalogue suit l’usage coché', async () => {
      await page.locator('#pc-tab-modeles').click();
      if (await page.locator('[data-cprof="etudiant"]').getAttribute('aria-pressed') !== 'true') throw new Error('profil du catalogue');
      if (!/relevés jusqu’au/.test(await page.locator('.pc-price-note').innerText())) throw new Error('date du relevé');
      await page.locator('#pc-tab-quiz').click();
    });
    await check(name + ' : « Tout décocher » vide le quiz', async () => {
      await page.locator('#pcq-reset').click();
      if (await page.locator('#pc-quiz [aria-pressed="true"]').count()) throw new Error('cases restées cochées');
      if (!await page.locator('.qz-wait').isVisible()) throw new Error('résultats non vidés');
    });
    await check(name + ' : liens vers les anciennes ancres', async () => {
      await page.goto(base + '/pc-portables.html#critere-gpu', { waitUntil: 'networkidle' });
      if (await page.locator('#pc-tab-comprendre').getAttribute('aria-selected') !== 'true') throw new Error('#critere-gpu');
      await page.goto(base + '/pc-portables.html#audit', { waitUntil: 'networkidle' });
      if (await page.locator('#pc-tab-quiz').getAttribute('aria-selected') !== 'true') throw new Error('#audit');
      await page.goto(base + '/pc-portables.html#lexique', { waitUntil: 'networkidle' });
      if (await page.locator('#pc-tab-questions').getAttribute('aria-selected') !== 'true') throw new Error('#lexique');
    });
    await check(name + ' : pas de débordement horizontal ni d’erreur JavaScript', async () => {
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) throw new Error('débordement');
      if (errs.length) throw new Error(errs.join(' | '));
    });
  }
  await browser.close(); server.close();
  console.log('\n' + ok + ' réussi(s), ' + fails + ' échec(s).');
  process.exit(fails ? 1 : 0);
})();
