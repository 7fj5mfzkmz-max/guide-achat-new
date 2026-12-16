'use strict';
/* Reconstruit en une commande toutes les données de catalogue du site, à partir de leurs sources éditables.
   Usage :
     node tools/catalogue.js              reconstruit tout (à lancer après avoir modifié une source)
     node tools/catalogue.js pc montres   reconstruit seulement ces catégories
     node tools/catalogue.js --verifier   ne modifie rien ; échoue si une sortie n’est pas à jour (npm test)
   Sources et sorties : voir docs/CATALOGUE.md. */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const ETAPES = [
  { id: 'pc', nom: 'PC portables', cmd: ['python3', 'tools/pc-portables/construire.py'],
    sources: ['data/sources/pc-portables.csv'], sorties: ['data/pc-portables.json', 'data/lexique-pc-portables.json'] },
  { id: 'smartphones', nom: 'Smartphones (tests publiés)', cmd: ['python3', 'tools/donnees/construire-tests.py'],
    sources: ['data/sources/base-tests-T01-T11.md', 'data/sources/base-tests-T12-T16.md', 'data/sources/base-smartphones-prix-france-ip-mises-a-jour.md'], sorties: ['data/smartphones-tests.json'] },
  { id: 'ecouteurs', nom: 'Écouteurs', cmd: ['node', 'tools/ecouteurs/construire.js'],
    sources: ['tools/ecouteurs/construire.js', 'tools/ecouteurs/textes.json'], sorties: ['data/ecouteurs.json'] },
  { id: 'projecteurs', nom: 'Projecteurs', cmd: ['node', 'tools/projecteurs/construire.js'],
    sources: ['tools/projecteurs/construire.js'], sorties: ['data/projecteurs.json'] },
  { id: 'montres', nom: 'Montres', cmd: ['python3', 'tools/montres/construire.py'],
    sources: ['data/montres.json'], sorties: ['montres.html'] }
];
/* Fichiers touchés en passant par certains générateurs, sans être des données (date du plan du site). */
const A_PRESERVER = ['sitemap.xml'];

const args = process.argv.slice(2), verifier = args.includes('--verifier');
const choisies = args.filter(a => !a.startsWith('--'));
const etapes = choisies.length ? ETAPES.filter(e => choisies.includes(e.id)) : ETAPES;
const inconnues = choisies.filter(a => !ETAPES.some(e => e.id === a));
if (inconnues.length) { console.error('Catégorie inconnue : ' + inconnues.join(', ') + ' (connues : ' + ETAPES.map(e => e.id).join(', ') + ')'); process.exit(2); }

const lire = f => { const p = path.join(ROOT, f); return fs.existsSync(p) ? fs.readFileSync(p) : null; };
const ecrire = (f, b) => { const p = path.join(ROOT, f); if (b === null) { if (fs.existsSync(p)) fs.unlinkSync(p); } else fs.writeFileSync(p, b); };

const avant = {};
etapes.forEach(e => e.sorties.forEach(f => { avant[f] = lire(f); }));
A_PRESERVER.forEach(f => { avant[f] = lire(f); });

let echecs = 0;
const perimees = [];
for (const e of etapes) {
  try {
    const out = execFileSync(e.cmd[0], e.cmd.slice(1), { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    const changees = e.sorties.filter(f => !Buffer.from(lire(f) || '').equals(Buffer.from(avant[f] || '')));
    if (changees.length) perimees.push(...changees.map(f => f + ' (' + e.nom + ')'));
    console.log((verifier ? (changees.length ? 'PÉRIMÉ ' : 'OK     ') : (changees.length ? 'MIS À JOUR ' : 'INCHANGÉ   ')) + e.nom +
      (verifier ? '' : ' — ' + (out.trim().split('\n').pop() || '')));
  } catch (err) {
    echecs++;
    console.error('ÉCHEC  ' + e.nom + '\n' + String(err.stderr || err.message).trim().split('\n').map(l => '       ' + l).join('\n'));
  }
}
A_PRESERVER.forEach(f => ecrire(f, avant[f]));
if (verifier) {
  Object.keys(avant).forEach(f => ecrire(f, avant[f]));
  if (perimees.length) console.error('\nSorties à régénérer (lancer « npm run catalogue ») :\n  ' + perimees.join('\n  '));
  process.exit(echecs || perimees.length ? 1 : 0);
}
process.exit(echecs ? 1 : 0);
