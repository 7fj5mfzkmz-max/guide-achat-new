#!/usr/bin/env node
'use strict';
/* Transforme un relevé Jarrod's Tech en propositions pour le catalogue PC, chaque valeur avec sa source.

     node tools/pc-portables/jarrods/proposer.js [data/sources/jarrods/releve-AAAA-MM-JJ.json]
         → data/sources/jarrods/propositions-AAAA-MM-JJ.csv (à relire dans un tableur)
     node tools/pc-portables/jarrods/proposer.js --appliquer
         → recopie dans data/sources/pc-portables.csv, pour les modèles déjà au catalogue dont la
           configuration correspond (même carte graphique) : poids, batterie (Wh) et autonomie MESURÉE
           (lecture vidéo), en ajoutant « Jarrod's Tech <date> » aux sources. Ne crée aucun modèle :
           un nouveau modèle demande un prix français daté, que Jarrod's Tech ne donne pas.
   Puis : npm run catalogue && npm test. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { lireTable, rapprocher } = require('./analyse.js');

const ROOT = path.resolve(__dirname, '../../..');
const DOSSIER = path.join(ROOT, 'data/sources/jarrods');
const CSV = path.join(ROOT, 'data/sources/pc-portables.csv');
const appliquer = process.argv.includes('--appliquer');

const fichier = process.argv.slice(2).find(a => a.endsWith('.json')) ||
  (fs.existsSync(DOSSIER) && fs.readdirSync(DOSSIER).filter(f => /^releve-.*\.json$/.test(f)).sort().map(f => path.join(DOSSIER, f)).pop());
if (!fichier) { console.error('Aucun relevé : lancez d’abord node tools/pc-portables/jarrods/recuperer.js'); process.exit(2); }
const releve = JSON.parse(fs.readFileSync(fichier, 'utf8'));
const jour = releve.releve_le;

/* Catalogue lu par le même code que la construction du site (mêmes règles de lecture). */
const catalogue = JSON.parse(execFileSync('python3', ['-c',
  'import json,sys; sys.path.insert(0,"tools/pc-portables"); import construire as c; print(json.dumps([{"id":m["id"],"nom":m["nom"],"gpu":m.get("gpu","")} for m in c.lire_modeles()]))'],
  { cwd: ROOT, encoding: 'utf8' }));

/* 1. Toutes les lignes de tous les tableaux, regroupées par configuration (nom complet). */
const configs = new Map();
for (const p of releve.pages) for (const t of p.tables) for (const ligne of lireTable(t, { url: p.url, date: p.modifie_le || jour })) {
  const cle = ligne.brut.replace(/\s*\d+(?:[.,]\d+)?\s*Wh\s*$/i, '');
  const c = configs.get(cle) || { ...ligne, mesures: {}, sources: {} };
  for (const [k, v] of Object.entries(ligne.mesures)) if (!(k in c.mesures)) { c.mesures[k] = v; c.sources[k] = p.url; }
  configs.set(cle, c);
}

/* 2. Rapprochement : même modèle ET même carte graphique (une RTX 5070 n'est pas une RTX 5080). */
const gpuNum = s => (String(s || '').match(/\b(\d{4})\b/) || [])[1];
const lignes = [];
for (const c of configs.values()) {
  const r = rapprocher(c.modele, catalogue);
  const cat = r && catalogue.find(x => x.id === r.id);
  const memeGpu = cat && gpuNum(c.gpu) && gpuNum(cat.gpu) === gpuNum(c.gpu);
  lignes.push({ statut: !r ? 'nouveau' : memeGpu ? 'catalogue' : 'autre-config', id: r ? r.id : '', nom_catalogue: r ? r.nom : '',
    proximite: r ? r.p.toFixed(2) : '', config_jarrods: c.brut, annee: c.annee || '', cpu: c.cpu || '', gpu: c.gpu || '', gpu_w: c.gpu_w || '',
    batterie_wh: c.mesures.batterie_wh || '', autonomie_video_h: c.mesures.youtube_min ? (c.mesures.youtube_min / 60).toFixed(1) : '',
    jeu_batterie_min: c.mesures.jeu_batterie_min || '', poids_kg: c.mesures.poids_kg || '', timespy: c.mesures.timespy || '',
    bruit_db: c.mesures.bruit_db || '', sources: [...new Set(Object.values(c.sources))].join(' | '), releve_le: jour });
}
const champs = Object.keys(lignes[0] || { statut: '' });
const q = v => /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
fs.mkdirSync(DOSSIER, { recursive: true });
const sortie = path.join(DOSSIER, `propositions-${jour}.csv`);
fs.writeFileSync(sortie, [champs.join(','), ...lignes.map(l => champs.map(k => q(l[k])).join(','))].join('\n') + '\n');
const n = s => lignes.filter(l => l.statut === s).length;
console.log(`${lignes.length} configurations : ${n('catalogue')} au catalogue (même carte), ${n('autre-config')} autre configuration, ${n('nouveau')} nouvelles.`);
console.log('Propositions : ' + path.relative(ROOT, sortie));
if (!appliquer) process.exit(0);

/* 3. --appliquer : seulement les modèles au catalogue avec la même carte graphique. */
function lireCsv(texte) {
  const sep = texte.split('\n', 1)[0].includes(';') ? ';' : ',';
  const rows = []; let row = [], cell = '', inq = false;
  for (let i = 0; i < texte.length; i++) {
    const ch = texte[i];
    if (inq) { if (ch === '"' && texte[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') inq = false; else cell += ch; }
    else if (ch === '"') inq = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return { sep, rows: rows.filter(r => r.some(c => c !== '')) };
}
const { sep, rows } = lireCsv(fs.readFileSync(CSV, 'utf8').replace(/^\ufeff/, ''));
const tete = rows[0], col = k => tete.indexOf(k);
let modifies = 0;
for (const l of lignes.filter(x => x.statut === 'catalogue')) {
  const r = rows.find(x => x[col('id')] === l.id);
  if (!r) continue;
  const avant = r.join('\u0001');
  if (l.poids_kg && !r[col('poids')]) r[col('poids')] = String(l.poids_kg);
  if (l.batterie_wh && !r[col('batterie_wh')]) r[col('batterie_wh')] = String(l.batterie_wh);
  if (l.autonomie_video_h && r[col('hsrc')] !== 'mesuree') {
    r[col('heures')] = l.autonomie_video_h; r[col('hsrc')] = 'mesuree';
    r[col('autonomie_detail')] = `Lecture vidéo YouTube, mesurée par Jarrod's Tech (${l.config_jarrods})`;
  }
  if (r.join('\u0001') !== avant) {
    const s = r[col('sources')];
    if (!s.includes("Jarrod's Tech")) r[col('sources')] = (s ? s + ' | ' : '') + `Jarrod's Tech ${jour}`;
    r[col('date_verification')] = jour;
    modifies++;
  }
}
const qs = v => (v.includes(sep) || v.includes('"') || v.includes('\n')) ? '"' + v.replace(/"/g, '""') + '"' : v;
fs.writeFileSync(CSV, rows.map(r => r.map(qs).join(sep)).join('\n') + '\n');
console.log(`${modifies} fiche(s) du catalogue complétée(s). Lancez : npm run catalogue && npm test`);
