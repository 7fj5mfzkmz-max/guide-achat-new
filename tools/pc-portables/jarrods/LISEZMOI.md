# Récupérer les mesures de Jarrod's Tech

Jarrod's Tech (jarrods.tech) publie des tableaux de mesures sur les PC portables de jeu : autonomie réelle (lecture vidéo, jeu sur batterie), poids, puissance de la carte graphique (W), scores 3DMark, bruit. Ce programme les recopie **avec leur source et leur date**, puis propose de compléter le catalogue.

Le site refuse les serveurs automatiques : le programme se lance **sur votre ordinateur**, dans un vrai navigateur.

## Une fois : installer

```bash
npm ci
npx playwright install chromium
```

## À chaque relevé

```bash
npm run pc:jarrods              # 1. ouvre le navigateur et lit les pages de mesures
npm run pc:jarrods:proposer     # 2. écrit data/sources/jarrods/propositions-AAAA-MM-JJ.csv
```

1. **Relevé.** Une fenêtre de navigateur s'ouvre. Si le site affiche une vérification (« Just a moment… »), faites-la à la main : le programme attend, puis lit une page toutes les 8 secondes. Les pages interdites par le `robots.txt` du site sont sautées. Résultat : `data/sources/jarrods/releve-AAAA-MM-JJ.json` (les faits, l'adresse et la date de chaque page), à committer. Une copie HTML de chaque page reste sur votre ordinateur dans `tools/pc-portables/jarrods/instantanes/` (non committée : c'est la preuve, pas du contenu à republier).
   Pour lire en plus des pages d'avis précises : `npm run pc:jarrods -- https://jarrods.tech/…`
2. **Propositions.** Ouvrez le CSV dans un tableur. Chaque configuration a un statut :
   - `catalogue` : même modèle et même carte graphique qu'une fiche du catalogue ;
   - `autre-config` : modèle présent, mais avec une autre carte graphique (ne pas mélanger) ;
   - `nouveau` : absent du catalogue.
3. **Appliquer (facultatif).** `npm run pc:jarrods:proposer -- --appliquer` recopie dans `data/sources/pc-portables.csv`, pour les seules lignes `catalogue` : le poids et la batterie (Wh) s'ils sont vides, et l'autonomie **mesurée** en lecture vidéo (elle remplace une autonomie annoncée). La source « Jarrod's Tech AAAA-MM-JJ » et la date de vérification sont ajoutées. Puis :

```bash
npm run catalogue && npm test
```

## Ce que le programme ne fait pas, exprès

- **Il ne crée aucun modèle.** Un nouveau modèle demande un prix français daté, son système, sa classe et ses niveaux (voir `docs/CATALOGUE.md`) : Jarrod's Tech ne donne que des prix américains, qu'on ne convertit pas. Ajoutez la ligne à la main ou avec Codex, en citant Jarrod's Tech pour les mesures.
- **Il ne devine rien.** Une valeur absente du tableau reste vide.
- **Il ne republie pas les pages.** Seuls les chiffres et l'adresse de la source entrent dans le dépôt, comme une citation.

Si le site change la forme de ses tableaux, la lecture des colonnes se règle dans `analyse.js` (liste `COLONNES`) ; `node scripts/jarrods-analyse-test.js` vérifie la lecture.
