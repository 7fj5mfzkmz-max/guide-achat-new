'use strict';
/* Parcours navigateur de l'analyseur (Chromium via Playwright).
   - Le site est servi par un petit serveur statique ; le VRAI backend (server/index.js) tourne sur une AUTRE origine,
     ce qui exerce le préflight CORS réel. Les parcours « catalogue » n'ont pas besoin du réseau.
   - Les cas non déterministes (modèle introuvable, panne, variante contradictoire) utilisent des réponses simulées
     qui reprennent le contrat réel du serveur ({ok:false, reason:"model-not-found"} avec HTTP 502).
   Variables : SITE_ROOT (dossier du site, défaut : racine du dépôt), PW_CHANNEL (ex. « chromium »). */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');

let chromium;
try { ({ chromium } = require('playwright')); } catch (_) {
  console.error('Playwright est introuvable. Installez-le avec « npm install » puis « npx playwright install chromium ».');
  process.exit(1);
}

const ROOT = path.resolve(process.env.SITE_ROOT || path.join(__dirname, '..'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.png': 'image/png' };

function freePort() { return new Promise((resolve, reject) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); }); s.on('error', reject); }); }
function staticServer() {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, 'http://x');
      const file = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)));
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('404'); }
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}
async function startBackend() {
  const port = await freePort();
  const child = spawn(process.execPath, [path.join(ROOT, 'server', 'index.js')], { env: Object.assign({}, process.env, { PORT: String(port) }), stdio: 'ignore' });
  const base = 'http://127.0.0.1:' + port;
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(base + '/api/health'); if (r.ok) return { child, base }; } catch (_) {}
    await new Promise(r => setTimeout(r, 100));
  }
  child.kill(); throw new Error('Le backend local n’a pas démarré.');
}

const NOT_FOUND = { status: 502, body: { ok: false, kind: 'product', reason: 'model-not-found', error: 'Modèle non retrouvé dans les sources techniques publiques.', trace: [] } };
const SPECS = { ecran: '6,6" AMOLED, 120 Hz', processeur: 'Exynos 1580', ram: '8 Go', batterie: '5 000 mAh', charge: '45 W', stockage: '256 Go' };
function okResult(name, extra) {
  return { status: 200, body: Object.assign({ ok: true, kind: 'product', strategy: 'phonesdata+crosscheck', product: { name: name, source: 'phonesdata' }, specs: SPECS, specSources: {}, identity: { status: 'identified', name: name, basis: ['test'] }, trace: [] }, extra || {}) };
}

const results = [];
async function main() {
  const site = await staticServer();
  const SITE = 'http://127.0.0.1:' + site.address().port;
  const backend = await startBackend();
  const browser = await chromium.launch({ headless: true, channel: process.env.PW_CHANNEL || undefined });
  const A = '/analyseur.html?cat=smartphones', PC = '/analyseur.html?cat=pc-portables';

  /* mode : "real" (vrai backend, autre origine) | "stub" (réponse simulée, même origine) | "down" (réseau coupé) */
  async function open(pathname, mode, handler) {
    const context = await browser.newContext({ locale: 'fr-FR', viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    page.errors = []; page.calls = []; page.backendCalls = 0; page.backendResponses = [];
    page.on('pageerror', e => page.errors.push(e.message));
    /* Attester que la réponse vient bien du backend, pas du secours local :
       la note « indisponible » du secours est exclue et la RÉPONSE du backend est observée. */
    page.on('response', async res => {
      if (!res.url().startsWith(backend.base + '/api/resolve') || res.request().method() !== 'POST') return;
      try { page.backendResponses.push({ status: res.status(), body: await res.json() }); } catch (_) {}
    });
    await context.route(u => { const s = u.toString(); return !s.startsWith(SITE) && !s.startsWith(backend.base); }, r => r.abort());
    if (mode === 'real') await page.addInitScript(base => { window.GUIDE_API_BASE = base; }, backend.base);
    if (mode === 'stub') {
      await page.route('**/api/resolve', route => {
        const body = JSON.parse(route.request().postData() || '{}'); page.calls.push(body);
        const r = handler(body);
        route.fulfill({ status: r.status, contentType: 'application/json', body: JSON.stringify(r.body) });
      });
    }
    if (mode === 'down') await page.route('**/api/resolve', route => route.abort());
    await page.goto(SITE + pathname, { waitUntil: 'domcontentloaded' });
    page.context_ = context;
    return page;
  }
  const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
  const stageText = page => page.locator('#phone-analyzer-result').innerText();
  async function submitMain(page, text) { await page.fill('#phone-product-url', text); await page.click('#phone-analyzer-form button[type="submit"]'); }
  async function waitAnalysis(page) {
    await page.waitForSelector('#phone-analyzer-result .model-analyzer-profiles li', { timeout: 20000 });
    assert((await page.locator('#phone-analyzer-result .model-analyzer-profiles li').count()) === 4, 'les quatre profils doivent être affichés');
  }
  async function waitText(page, re) {
    await page.waitForFunction(r => new RegExp(r, 'i').test((document.getElementById('phone-analyzer-result') || {}).innerText || ''), re.source, { timeout: 20000 });
  }
  const noAnalysis = async (page, label) => {
    const t = await stageText(page);
    assert((await page.locator('#phone-analyzer-result .model-analyzer-profiles').count()) === 0, label + ' : aucun score ne doit être affiché');
    assert(!/ANALYSE DU MODÈLE/.test(t), label + ' : aucune carte « ANALYSE DU MODÈLE » ne doit apparaître');
    assert(!/identifié à partir du lien/i.test(t), label + ' : aucun « identifié à partir du lien source » ne doit apparaître');
    return t;
  };
  async function run(name, fn) {
    const t0 = Date.now();
    try { await fn(); results.push({ name, ok: true, ms: Date.now() - t0 }); }
    catch (e) { results.push({ name, ok: false, ms: Date.now() - t0, error: e.message.split('\n')[0] }); }
  }
  const close = page => page.context_.close();

  await run('CORS : préflight du vrai serveur (méthode et en-têtes autorisés)', async () => {
    const r = await fetch(backend.base + '/api/resolve', { method: 'OPTIONS', headers: { Origin: SITE, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' } });
    assert(r.status === 204, 'statut 204 attendu, obtenu ' + r.status);
    assert(/POST/.test(r.headers.get('access-control-allow-methods') || ''), 'Access-Control-Allow-Methods doit autoriser POST');
    assert(/content-type/i.test(r.headers.get('access-control-allow-headers') || ''), 'Access-Control-Allow-Headers doit autoriser Content-Type');
  });

  for (const pageName of [A]) {
    await run('Saisie principale + vrai backend (autre origine) + lien vers le classement [' + pageName + ']', async () => {
      const page = await open(pageName, 'real');
      const deps = await page.evaluate(() => ({ refs: typeof window.PhoneReferences, ins: typeof window.PhoneSpecInsights }));
      assert(deps.refs === 'object' && deps.ins === 'object', 'PhoneReferences et PhoneSpecInsights doivent être chargés (obtenu ' + JSON.stringify(deps) + ')');
      await submitMain(page, 'Samsung Galaxy A56');
      await waitAnalysis(page);
      assert(/Galaxy A56/.test(await page.locator('#phone-analyzer-result h3').first().innerText()), 'titre attendu : Galaxy A56 (nom du catalogue actif)');
      assert((await page.locator('#phone-analyzer-result .spec-badge').count()) > 0, 'des verdicts techniques (badges) doivent s’afficher');
      assert((await page.locator('#phone-analyzer-result [data-compare-link]').count()) === 0, 'aucun renvoi vers un guide retiré pour un smartphone');
      assert(page.backendResponses.length >= 1, 'le backend doit avoir réellement répondu (secours local non utilisé)');
      const resp = page.backendResponses.find(r => r.body && r.body.ok === true);
      assert(resp, 'au moins une réponse réussie du backend (ok:true) doit être observée, obtenu : ' + JSON.stringify(page.backendResponses));
      assert(resp.body.product && resp.body.product.id === 'samsung-galaxy-a56', 'la réponse du backend doit porter l’identifiant samsung-galaxy-a56 (stratégie : ' + resp.body.strategy + ')');
      assert(!/indisponible/i.test(await stageText(page)), 'la note d’indisponibilité du secours local ne doit pas apparaître : le vrai backend a été utilisé');
      assert(page.errors.length === 0, 'erreurs JavaScript : ' + page.errors.join(' | '));
      await close(page);
    });
  }

  for (const pageName of [A]) {
    await run('Modèle introuvable : échec honnête, pas de résultat vide [' + pageName + ']', async () => {
      const page = await open(pageName, 'stub', () => NOT_FOUND);
      await submitMain(page, 'ModeleIntrouvableXYZ999');
      await waitText(page, /n’a pas été retrouvé/);
      await noAnalysis(page, 'saisie principale');
      assert(page.calls.length === 1 && page.calls[0].model === 'ModeleIntrouvableXYZ999', 'le serveur doit avoir été interrogé une fois par nom de modèle');
      assert(page.errors.length === 0, 'erreurs JavaScript : ' + page.errors.join(' | '));
      await close(page);
    });
  }
  for (const [reason, expected] of [
    ['challenge', /bloque la lecture/], ['timeout', /dépassé le délai/],
    ['identity-conflict', /modèles différents/], ['notfound', /page introuvable/i],
    ['network', /récupérer la page/], ['http', /pu lire cette page/]
  ]) {
    await run('Lien marchand : ' + reason + ' puis saisie manuelle', async () => {
      const page = await open(A, 'stub', body => body.model ? okResult(body.model) :
        { status: 502, body: { ok: false, kind: 'product', needsCapture: true, reason } });
      await submitMain(page, 'https://amzn.eu/d/061QHJUr');
      await page.waitForSelector('[data-manual] input', { timeout: 5000 });
      const text = await noAnalysis(page, reason);
      assert(expected.test(text), 'cause absente : ' + text);
      assert(/bloque la lecture/.test(text) === (reason === 'challenge'), 'blocage mal attribué');
      await page.fill('[data-manual] input', 'Galaxy A56');
      await page.click('[data-manual] button');
      await waitAnalysis(page);
      assert(page.calls.length === 2 && page.calls[1].model === 'Galaxy A56', 'nouvelle recherche par référence');
      await close(page);
    });
  }

  await run('Smartphones : envoi immédiat puis lecture locale de la fiche après blocage', async () => {
    const page = await open('/smartphones.html', 'stub', () =>
      ({ status: 502, body: { ok: false, kind: 'product', needsCapture: true, reason: 'challenge' } }));
    await page.waitForSelector('.sg-mois-go');
    assert(await page.evaluate(() => !window.PhoneAnalyzerFetcher && !document.querySelector('.sg-card-demo, .sg-step')), 'chargement différé attendu');
    await page.route('**/phone-analyzer/ui.js', async route => {
      await new Promise(resolve => setTimeout(resolve, 200));
      await route.continue();
    });
    await page.evaluate(() => {
      document.querySelector('#phone-product-url').value = 'https://amzn.eu/d/061QHJUr';
      const form = document.querySelector('#phone-analyzer-form');
      form.requestSubmit(); form.requestSubmit();
    });
    await page.click('.ma-paste summary', { timeout: 6000 });
    await page.fill('[data-paste] textarea', 'Coque Samsung Galaxy A56');
    await page.click('[data-paste] button');
    await waitText(page, /Aucun modèle unique/);
    await page.fill('[data-paste] textarea', 'Smartphone Samsung Galaxy A56 5G 128 Go Graphite');
    await page.click('[data-paste] button');
    await page.click('[data-act=yes]', { timeout: 5000 });
    await waitAnalysis(page);
    assert(/texte collé/.test(await stageText(page)), 'provenance à indiquer');
    assert(page.calls.length === 1 && !page.calls[0].model, 'un seul envoi du lien, aucun du texte');
    assert(!await page.evaluate(() => performance.getEntriesByType('resource').some(e => e.name.endsWith('pc-portables.json'))), 'catalogue PC inutile');
    assert(!page.errors.length, page.errors.join(' | '));
    await close(page);
  });

  await run('Lecture lente : passage au texte en local, sans attendre la réponse PC', async () => {
    const page = await open(PC, 'down');
    let release;
    const slow = new Promise(resolve => { release = resolve; });
    await page.route('**/api/resolve', async route => {
      await slow;
      await route.abort().catch(() => {});
    });
    await submitMain(page, 'https://amzn.eu/d/061QHJUr');
    await page.getByRole('button', { name: 'Utiliser le texte de la fiche' }).click({ timeout: 6000 });
    release();
    await page.fill('[data-paste] textarea', 'Apple MacBook Air 13 (M5) 16 Go');
    await page.click('[data-paste] button');
    await page.click('[data-act=yes]', { timeout: 5000 });
    await waitText(page, /texte collé/);
    assert(/MacBook Air 13/.test(await stageText(page)), 'référence PC attendue');
    assert(!await page.evaluate(() => performance.getEntriesByType('resource').some(e => e.name.endsWith('smartphones.json'))), 'catalogue smartphones inutile');
    assert(!page.errors.length, page.errors.join(' | '));
    await close(page);
  });

  await run('Service injoignable : le catalogue local prend le relais, un modèle inconnu est refusé', async () => {
    let page = await open(A, 'down');
    await submitMain(page, 'Samsung Galaxy A56');
    await waitAnalysis(page);
    assert(/indisponible/i.test(await stageText(page)), 'l’indisponibilité du service doit être signalée');
    assert((await page.locator('#phone-analyzer-result [data-compare-link]').count()) === 0, 'aucun renvoi vers un guide retiré, même en secours');
    await close(page);
    page = await open(A, 'down');
    await submitMain(page, 'ModeleIntrouvableXYZ999');
    await waitText(page, /momentanément indisponible/);
    await noAnalysis(page, 'service injoignable');
    await close(page);
  });
  await run('Erreur serveur sans contrat métier (HTTP 500) : traitée comme une indisponibilité', async () => {
    const page = await open(A, 'stub', () => ({ status: 500, body: { error: 'Erreur interne.' } }));
    await submitMain(page, 'ModeleIntrouvableXYZ999');
    await waitText(page, /momentanément indisponible/);
    await noAnalysis(page, 'HTTP 500');
    await close(page);
  });

  await run('Hors catalogue : le lien mène aussi au classement', async () => {
    const page = await open(A, 'stub', () => okResult('Samsung Galaxy A16'));
    await submitMain(page, 'Samsung Galaxy A16');
    await waitAnalysis(page);
    assert((await page.locator('#phone-analyzer-result [data-compare-link]').count()) === 0, 'aucun renvoi vers un guide retiré pour un smartphone');
    await close(page);
  });

  /* Deux analyseurs, deux catégories verrouillées : la catégorie vient de la page (jamais d'une devinette sur
     le lien), est envoyée en mode strict, et le serveur ne re-route plus. */
  await run('Analyseur PC : catégorie verrouillée, requête stricte, profils et libellés PC', async () => {
    const PC_SPECS = { processeur: 'Intel Core Ultra 7 251HX', gpu: 'NVIDIA GeForce RTX 5070 Laptop', ram: '16 Go', ecran: '15.30 pouces 16:10, 2560 x 1600 pixel, OLED, 165 Hz', batterie: '80 Wh', poids: '1.946 kg', os: 'Microsoft Windows 11 Home' };
    const pcResult = () => ({ status: 200, body: { ok: true, kind: 'product', strategy: 'notebookcheck', category: 'pc-portables',
      product: { name: 'Lenovo Legion 5 15IAX11', source: 'notebookcheck', price: 1499 },
      specs: PC_SPECS, specSources: Object.fromEntries(Object.keys(PC_SPECS).map(k => [k, 'notebookcheck'])),
      identity: { status: 'identified', name: 'Lenovo Legion 5 15IAX11', basis: ['fiche technique publique NotebookCheck'] },
      clues: { name: 'Lenovo Legion 5 15IAX11' }, trace: [] } });
    const page = await open(PC, 'stub', pcResult);
    await submitMain(page, 'https://www.fnac.com/a99999999/w-4');
    assert(page.calls.length === 1 && page.calls[0].category === 'pc-portables' && page.calls[0].strict === true, 'requête PC stricte attendue (obtenu : ' + JSON.stringify(page.calls[0]) + ')');
    await waitAnalysis(page);
    const t = await stageText(page);
    assert(/Créateur/.test(t), 'les profils PC doivent être affichés (Créateur)');
    assert(!/Photographe/.test(t), 'le profil Photographe (smartphones) ne doit pas apparaître');
    assert(/Carte graphique/i.test(t), 'les libellés du kit PC doivent être utilisés (Carte graphique)');
    assert(/NotebookCheck/.test(t), 'la provenance NotebookCheck doit être affichée');
    assert(page.errors.length === 0, 'erreurs JavaScript : ' + page.errors.join(' | '));
    await close(page);
  });
  await run('Analyseur smartphone : un PC est refusé (wrong-category), renvoi vers l’analyseur PC', async () => {
    const wrong = () => ({ status: 409, body: { ok: false, kind: 'product', reason: 'wrong-category', category: 'smartphones', detectedCategory: 'pc-portables', error: 'Ce produit semble être un PC portable : il relève de l’autre analyseur.', trace: [] } });
    const page = await open(A, 'stub', wrong);
    await submitMain(page, 'https://www.fnac.com/a99999999/w-4');
    assert(page.calls[0].category === 'smartphones' && page.calls[0].strict === true, 'requête smartphone stricte attendue');
    await page.waitForSelector('#phone-analyzer-stage [role="alert"], #phone-analyzer-result [role="alert"]', { timeout: 8000 });
    const link = page.locator('a[href="pc-portables.html#analyse-modele"]');
    assert(await link.count() === 1, 'lien vers l’analyseur PC attendu');
    assert(page.errors.length === 0, 'erreurs JavaScript : ' + page.errors.join(' | '));
    await close(page);
  });


  await browser.close(); backend.child.kill(); site.close();
}

main().then(() => {
  let failed = 0;
  results.forEach(r => { if (!r.ok) failed++; console.log((r.ok ? 'OK    ' : 'ÉCHEC ') + r.name + (r.ok ? '' : '\n        → ' + r.error)); });
  console.log('\n' + (results.length - failed) + ' réussi(s), ' + failed + ' échec(s), ' + results.length + ' parcours.');
  process.exit(failed ? 1 : 0);
}).catch(e => { console.error(e); process.exit(1); });
