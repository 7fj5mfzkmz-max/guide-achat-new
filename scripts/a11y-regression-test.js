'use strict';
// Non-régression de l'audit d'accessibilité et de performance (décembre 2026) :
// focus piégé dans les tiroirs, lien d'évitement, repères de navigation nommés, zones cliquables d'au moins 24 px,
// aucun texte HTML sous 12 px, photos servies à la bonne taille.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const file = path.resolve(root, '.' + new URL(req.url, 'http://local').pathname);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
const PAGES = ['index', 'smartphones', 'pc-portables', 'batteries-externes', 'ecouteurs', 'montres', 'projecteurs', 'a-propos', 'analyseur', '404'];

(async () => {
  let browser;
  try {
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    const base = 'http://127.0.0.1:' + server.address().port + '/';
    browser = await chromium.launch(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : {});

    // 1. tiroirs : le focus reste dedans (Tab et Maj+Tab), Échap ferme et rend le focus, la page est réactivée
    {
      const page = await (await browser.newContext({ locale: 'fr-FR', viewport: { width: 1280, height: 800 } })).newPage();
      await page.goto(base + 'index.html');
      for (const [btn, box, nom] of [['#search-toggle', '.search-panel-sheet', 'recherche'], ['#category-menu-toggle', '.category-menu-panel', 'catégories']]) {
        await page.click(btn);
        await page.waitForTimeout(250);
        const inside = () => page.evaluate(b => document.querySelector(b).contains(document.activeElement), box);
        for (let i = 0; i < 14; i++) { await page.keyboard.press('Tab'); assert.ok(await inside(), nom + ' : Tab sort du tiroir (arrêt ' + (i + 1) + ')'); }
        for (let i = 0; i < 14; i++) { await page.keyboard.press('Shift+Tab'); assert.ok(await inside(), nom + ' : Maj+Tab sort du tiroir'); }
        await page.keyboard.press('Escape');
        await page.waitForTimeout(200);
        assert.equal(await page.evaluate(() => document.activeElement.id), btn.slice(1), nom + ' : le focus doit revenir au bouton');
        assert.equal(await page.evaluate(() => document.querySelectorAll('[inert]').length), 0, nom + ' : la page doit être réactivée à la fermeture');
      }
      await page.close();
      console.log('OK : tiroirs recherche et catégories, focus retenu');
    }

    // 2. lien d'évitement, main#main, repères nav nommés de façon unique
    for (const p of PAGES) {
      const page = await (await browser.newContext({ locale: 'fr-FR', viewport: { width: 1280, height: 800 } })).newPage();
      await page.goto(base + p + '.html');
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.className), 'skip-link', p + ' : le premier arrêt doit être le lien d’évitement');
      assert.ok(await page.evaluate(() => document.activeElement.getBoundingClientRect().top >= 0), p + ' : le lien d’évitement doit apparaître au focus');
      assert.equal(await page.locator('main#main').count(), 1, p + ' : main#main attendu');
      const navs = await page.$$eval('nav', n => n.map(x => x.getAttribute('aria-label') || ''));
      assert.ok(navs.every(Boolean), p + ' : un repère nav sans nom');
      assert.equal(new Set(navs).size, navs.length, p + ' : deux repères nav portent le même nom : ' + navs.join(' | '));
      await page.close();
    }
    console.log('OK : lien d’évitement et repères nav uniques sur ' + PAGES.length + ' pages');

    // 3. mobile : zone cliquable >= 24 px (WCAG AA 2.5.8), texte HTML >= 12 px
    for (const p of PAGES) {
      const ctx = await browser.newContext({ locale: 'fr-FR', viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
      const page = await ctx.newPage();
      await page.goto(base + p + '.html');
      await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}.site-header,.sg-rubriques,.pl-sections{position:static!important}' });
      const bad = [];
      for (const h of await page.$$('a,button,[role=tab],summary,select,input:not([type=hidden])')) {
        const info = await h.evaluate(e => {
          const b = e.getBoundingClientRect(), s = getComputedStyle(e);
          if (!b.width || !b.height || s.visibility === 'hidden' || e.closest('[hidden],[inert],[aria-hidden="true"]')) return null;
          if (e.tagName === 'A' && s.display === 'inline' && e.closest('p,li,dd,small,td,figcaption') && !e.closest('nav,.footer-col')) return null;
          return { w: b.width, h: b.height, n: e.tagName.toLowerCase() + '.' + [...e.classList].join('.') + ' « ' + (e.getAttribute('aria-label') || e.textContent || e.id || '').trim().slice(0, 24) + ' »' };
        });
        if (!info || (info.w >= 24 && info.h >= 24)) continue;
        await h.scrollIntoViewIfNeeded();
        const eff = await h.evaluate(e => {
          const b = e.getBoundingClientRect(), cx = b.x + b.width / 2, cy = b.y + b.height / 2;
          const hit = (x, y) => { const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t)); };
          let up = 0, down = 0;
          for (let k = 1; k < 40 && hit(cx, cy - k); k++) up = k;
          for (let k = 1; k < 40 && hit(cx, cy + k); k++) down = k;
          return up + down + 1;
        });
        if (Math.max(info.h, eff) < 24) bad.push(info.n + ' (' + Math.round(info.w) + '×' + Math.round(info.h) + ')');
      }
      assert.deepEqual(bad, [], p + ' : zones cliquables sous 24 px');
      const small = await page.evaluate(() => {
        const out = new Set();
        document.querySelectorAll('main *,.site-footer *').forEach(e => {
          if (e.closest('svg') || e.closest('[hidden]')) return;
          if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1)) return;
          const b = e.getBoundingClientRect();
          if (!b.width || !b.height) return;
          const fs = parseFloat(getComputedStyle(e).fontSize);
          if (fs < 12) out.add(fs.toFixed(1) + 'px ' + e.tagName.toLowerCase() + '.' + [...e.classList].join('.'));
        });
        return [...out].slice(0, 6);
      });
      assert.deepEqual(small, [], p + ' : texte sous 12 px');
      await ctx.close();
    }
    console.log('OK : zones cliquables >= 24 px et texte >= 12 px sur ' + PAGES.length + ' pages (390 px)');

    // 4. Contrastes des couvertures et commandes mobiles des trois parcours principaux.
    for (const width of [390, 1280]) {
      const page = await browser.newPage({ locale: 'fr-FR', viewport: { width, height: 844 }, reducedMotion: 'reduce' });
      await page.goto(base + 'index.html');
      await page.click('#theme-toggle');
      await page.click('[data-product="watch"]');
      await page.click('[data-usage="create"]');
      assert.match(await page.getAttribute('#profile-link', 'href'), /montres.html#choisir/);
      await page.goto(base + 'smartphones.html');
      await page.waitForSelector('.sg-mois .sg-mr small');
      assert.ok(await page.locator('html').evaluate(el => el.classList.contains('dark-theme')));
      for (let i = 0; i < 2; i++) {
        const ratios = await page.evaluate(() => {
          function luminance(rgb) {
            const linear = rgb.match(/\d+/g).slice(0, 3).map(n => n / 255)
              .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
            return linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722;
          }
          const bg = luminance(getComputedStyle(document.querySelector('.sg-mois')).backgroundColor);
          return ['.sg-mois-name', '.sg-mois-sub', '.sg-mois .sg-mr small', '.sg-mois-go'].map(sel => {
            const fg = luminance(getComputedStyle(document.querySelector(sel)).color);
            return (Math.max(bg, fg) + .05) / (Math.min(bg, fg) + .05);
          });
        });
        assert.ok(ratios.every(r => r >= 4.5), 'Contraste de la recommandation du mois : ' + ratios);
        if (!i) await page.click('#theme-toggle');
      }
      await page.goto(base + 'pc-portables.html');
      const skip = await page.locator('.pg-cover .pg-skip').evaluate(el => getComputedStyle(el).color);
      assert.equal(skip === 'rgb(255, 255, 255)', width === 1280, 'Contraste du lien sur la couverture PC');
      await page.close();
    }
    console.log('OK : sélecteurs, thèmes et contrastes des couvertures');
    // 5. photos : jamais plus de 2,5 fois la largeur affichée (srcset)
    for (const p of ['index', 'pc-portables']) {
      const page = await (await browser.newContext({ locale: 'fr-FR', viewport: { width: 1440, height: 900 } })).newPage();
      await page.goto(base + p + '.html');
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } });
      await page.waitForTimeout(300);
      const over = await page.evaluate(() => [...document.querySelectorAll('img')]
        .filter(i => i.complete && i.naturalWidth && i.getBoundingClientRect().width > 0 && i.naturalWidth / i.getBoundingClientRect().width > 2.5)
        .map(i => i.currentSrc.split('/').pop()));
      assert.deepEqual(over, [], p + ' : photos trop grandes pour leur affichage');
      await page.close();
    }
    console.log('OK : photos servies à la bonne taille (accueil, PC portables)');
  } finally { if (browser) await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
