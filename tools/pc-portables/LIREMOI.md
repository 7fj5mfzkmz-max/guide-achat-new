# PC portables — données et génération

## Fichier à modifier

`data/sources/pc-portables.csv` — une ligne par modèle (prix, caractéristiques, points forts et faibles, sources).
Mode d’emploi complet : `docs/CATALOGUE.md`.

## Générer

```bash
npm run catalogue -- pc          # ou : python3 tools/pc-portables/construire.py
```

- `data/pc-portables.json` — catalogue chargé par la page (quiz, modèles) ;
- `data/lexique-pc-portables.json` — lexique.

`construire.py` lit le tableur, le vérifie (cases obligatoires, nombres, valeurs permises, bornes) et calcule les scores
de profil. Les règles d’identification des titres/marques sont dans `category-kit/pc-portables.js`.

## Lecture des scores

Les scores vont de 1 à 9 et mesurent l'adéquation à un profil, pas la qualité absolue du PC. Une donnée non confirmée
reste vide plutôt que d'être inventée. Les champs `spec_provenance` distinguent autonomie annoncée, mesurée ou estimée.
