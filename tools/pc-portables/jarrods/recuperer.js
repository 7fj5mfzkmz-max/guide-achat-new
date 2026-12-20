#!/usr/bin/env node
'use strict';
/* Récupère les tableaux de mesures publiés par Jarrod's Tech (jarrods.tech), avec leur source et leur date.
   À lancer sur VOTRE ordinateur : le site refuse les serveurs automatiques, pas un navigateur ordinaire.
   Un vrai navigateur s'ouvre ; si le site affiche une vérification (« Just a moment… »), faites-la à la main,
   le programme attend puis continue seul.

     node tools/pc-portables/jarrods/recuperer.js                 # les pages de mesures listées ci-dessous
     node tools/pc-portables/jarrods/recuperer.js <url> [<url>…]  # en plus : des pages d'avis précises

   Sorties :
     data/sources/jarrods/releve-AAAA-MM-JJ.json   faits relevés (tableaux, adresse, titre, date) : à committer
     tools/pc-portables/jarrods/instantanes/…      copie HTML de chaque page, preuve locale (non committée)
   Ensuite : node tools/pc-portables/jarrods/proposer.js  (voir LISEZMOI.md). */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../../..');
const PAGES = [
  'https://jarrods.tech/list-of-laptop-battery-life/',
  'https://jarrods.tech/gaming-laptop-weight-list/',
  'https://jarrods.tech/best-gaming-laptop-3dmark-results/',
  'https://jarrods.tech/laptop-fan-noise/',
  'https://jarrods.tech/gpu-power-scaling',
  'https://jarrods.tech/list-of-gaming-laptops-with-mux-switch/',
  'https://jarrods.tech/gaming-laptops-with-lowest-latency/',
];
const PAUSE_MS = 8000; // une page toutes les 8 s au plus : lecture d'une personne, pas une aspiration
const jour = new Date().toISOString().slice(0, 10);
const attendre = ms => new Promise(r => setTimeout(r, ms));
const slug = u => u.replace(/^https?:\/\/[^/]+\//, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'accueil';

function interdit(robots, url) {
  // Règles « User-agent: * » du robots.txt : on ne lit pas une page interdite.
  let actif = false; const regles = [];
  for (const ligne of robots.split('\n')) {
    const [k, ...v] = ligne.split(':'); const val = v.join(':').trim();
    if (/^user-agent$/i.test(k.trim())) actif = val === '*';
    else if (actif && /^disallow$/i.test(k.trim()) && val) regles.push(val);
  }
  const chemin = new URL(url).pathname;
  return regles.some(r => chemin.startsWith(r));
}

async function passerVerification(page) {
  for (let i = 0; i < 90; i++) {
    const titre = await page.title().catch(() => '');
    if (!/just a moment|attention required|un instant|vérification/i.test(titre)) return true;
    if (i === 0) console.log('   Vérification du site affichée : faites-la dans la fenêtre, j’attends (3 min max).');
    await attendre(2000);
  }
  return false;
}

(async () => {
  const urls = [...PAGES, ...process.argv.slice(2).filter(a => /^https:\/\/jarrods\.tech\//.test(a))];
  const profil = path.join(os.homedir(), '.guide-achat-jarrods'); // profil de navigateur dédié, hors du dépôt
  const ctx = await chromium.launchPersistentContext(profil, { headless: false, viewport: { width: 1280, height: 900 } });
  const page = ctx.pages()[0] || await ctx.newPage();

  await page.goto('https://jarrods.tech/robots.txt', { waitUntil: 'domcontentloaded' });
  await passerVerification(page);
  const robots = await page.evaluate(() => document.body ? document.body.innerText : '');

  const dossierInst = path.join(__dirname, 'instantanes', jour);
  fs.mkdirSync(dossierInst, { recursive: true });
  const releve = { source: "Jarrod's Tech", site: 'https://jarrods.tech', releve_le: jour,
    note: 'Valeurs recopiées des tableaux publiés ; chaque page garde son adresse et sa date. Ne pas modifier à la main.', pages: [] };

  for (const url of urls) {
    if (interdit(robots, url)) { console.log('-- ignorée (robots.txt) :', url); continue; }
    console.log('-> ', url);
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
      if (!await passerVerification(page)) { console.log('   vérification non passée, page ignorée'); continue; }
      await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
      const lu = await page.evaluate(() => {
        const txt = el => (el ? el.innerText : '').replace(/\s+/g, ' ').trim();
        const meta = n => { const m = document.querySelector(`meta[property="${n}"], meta[name="${n}"]`); return m ? m.content : ''; };
        const tables = [...document.querySelectorAll('table')].map(t => {
          const lignes = [...t.querySelectorAll('tr')].map(tr => [...tr.querySelectorAll('th,td')].map(txt));
          const tete = t.querySelector('thead tr');
          const entetes = tete ? [...tete.querySelectorAll('th,td')].map(txt) : (lignes.shift() || []);
          return { entetes, lignes: tete ? lignes.slice(1) : lignes };
        }).filter(t => t.lignes.length);
        return { titre: document.title, h1: txt(document.querySelector('h1')),
          publie_le: meta('article:published_time'), modifie_le: meta('article:modified_time') || meta('og:updated_time'), tables };
      });
      fs.writeFileSync(path.join(dossierInst, slug(url) + '.html'), await page.content());
      releve.pages.push({ url, ...lu });
      console.log(`   ${lu.tables.length} tableau(x), ${lu.tables.reduce((n, t) => n + t.lignes.length, 0)} ligne(s)`);
    } catch (e) {
      console.log('   échec :', e.message.split('\n')[0]);
    }
    await attendre(PAUSE_MS);
  }
  await ctx.close();

  const sortie = path.join(ROOT, 'data/sources/jarrods', `releve-${jour}.json`);
  fs.mkdirSync(path.dirname(sortie), { recursive: true });
  fs.writeFileSync(sortie, JSON.stringify(releve, null, 1) + '\n');
  console.log(`\nRelevé écrit : ${path.relative(ROOT, sortie)} (${releve.pages.length} page(s)).`);
  console.log('Suite : node tools/pc-portables/jarrods/proposer.js');
})();
