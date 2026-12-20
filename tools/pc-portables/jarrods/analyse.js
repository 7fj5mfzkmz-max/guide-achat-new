'use strict';
/* Analyse des relevés Jarrod's Tech : lecture des noms de configuration, des colonnes de mesures,
   rapprochement avec le catalogue. Sans réseau ni navigateur : testé par scripts/jarrods-analyse-test.js. */

/* « Lenovo Legion 5i (2025) - (Intel Core Ultra 7 255HX/5070 8GB 115W) 80Wh »
   → { modele, annee, cpu, gpu, vram_go, gpu_w, batterie_wh } ; ce qui ne se lit pas reste absent (jamais deviné). */
function lireNom(texte) {
  const brut = String(texte || '').replace(/\s+/g, ' ').trim();
  const out = { brut };
  const m = brut.match(/^(.*?)\s*\((\d{4})\)\s*(?:-\s*\((.*?)\))?\s*(.*)$/);
  if (!m) { out.modele = brut; return out; }
  out.modele = m[1].trim();
  out.annee = Number(m[2]);
  if (m[3]) {
    const [cpu, reste] = m[3].split('/');
    if (cpu) out.cpu = cpu.trim();
    if (reste) {
      const g = reste.match(/^(.*?)(?:\s+(\d+)\s*GB)?(?:\s+(\d+)\s*W)?\s*$/i);
      if (g) {
        out.gpu = g[1].trim();
        if (g[2]) out.vram_go = Number(g[2]);
        if (g[3]) out.gpu_w = Number(g[3]);
      }
    }
  }
  const wh = (m[4] || '').match(/(\d+(?:[.,]\d+)?)\s*Wh/i);
  if (wh) out.batterie_wh = Number(wh[1].replace(',', '.'));
  return out;
}

function nombre(v) {
  if (v === null || v === undefined) return null;
  const s = String(v).replace(/\u00a0/g, ' ').trim();
  const m = s.match(/-?\d[\d,]*(?:\.\d+)?/);
  if (!m) return null;
  return Number(m[0].replace(/,/g, ''));
}

/* Colonnes reconnues d'après leur intitulé. Une colonne inconnue est conservée telle quelle dans « brut ». */
const COLONNES = [
  ['youtube_min', /youtube|video playback/i],
  ['jeu_batterie_min', /gaming/i],
  ['batterie_wh', /\bwh\b|battery size|capacity/i],
  ['poids_kg', /\bkg\b/i],
  ['poids_lb', /\blbs?\b|pounds/i],
  ['timespy', /time ?spy/i],
  ['bruit_db', /\bdb|noise|fan/i],
  ['latence_ms', /latency|\bms\b/i],
];
function cleColonne(intitule) {
  for (const [cle, re] of COLONNES) if (re.test(intitule)) return cle;
  return null;
}

/* Une table extraite ({ entetes:[], lignes:[[]] }) → mesures par configuration. */
function lireTable(table, source) {
  const cles = table.entetes.map(cleColonne);
  return table.lignes.filter(l => l.length && l[0]).map(l => {
    const nom = lireNom(l[0]);
    const mesures = {};
    l.slice(1).forEach((v, i) => {
      const cle = cles[i + 1];
      const n = nombre(v);
      if (cle && n !== null && !(cle in mesures)) mesures[cle] = n;
    });
    if (mesures.poids_lb && !mesures.poids_kg) mesures.poids_kg = Math.round(mesures.poids_lb * 0.4536 * 100) / 100;
    if (nom.batterie_wh && !mesures.batterie_wh) mesures.batterie_wh = nom.batterie_wh;
    return { ...nom, mesures, brut_ligne: l, source };
  });
}

/* Rapprochement avec le catalogue : mots du modèle (marque comprise), année ignorée. */
const VIDES = new Set(['the', 'gaming', 'laptop', 'de', 'et']);
function mots(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').split(' ').filter(w => w && !VIDES.has(w));
}
function proximite(a, b) {
  const A = new Set(mots(a)), B = new Set(mots(b));
  if (!A.size || !B.size) return 0;
  let commun = 0; A.forEach(w => { if (B.has(w)) commun++; });
  return commun / Math.max(A.size, B.size);
}
function rapprocher(modele, catalogue, seuil = 0.6) {
  let meilleur = null;
  for (const r of catalogue) {
    const p = proximite(modele, r.nom);
    if (p >= seuil && (!meilleur || p > meilleur.p)) meilleur = { id: r.id, nom: r.nom, p };
  }
  return meilleur;
}

module.exports = { lireNom, nombre, cleColonne, lireTable, proximite, rapprocher };
