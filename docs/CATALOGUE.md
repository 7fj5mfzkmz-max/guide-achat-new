# Mettre à jour le catalogue du site

Les pages lisent leurs données au chargement (`data/*.json`). Pour changer un prix, ajouter ou retirer un modèle,
on modifie **la source** de la catégorie, puis on lance une seule commande. Aucune page HTML n’est à retoucher :
les compteurs (« 71 modèles repérés »…) et la date du relevé se lisent dans les données.

```bash
npm run catalogue              # reconstruit tout depuis les sources
npm run catalogue -- pc        # seulement une catégorie (pc, smartphones, ecouteurs, projecteurs, montres)
npm run catalogue:verifier     # ne modifie rien ; échoue si une sortie n’est pas à jour (lancé par npm test)
```

En cas d’erreur de saisie, la commande s’arrête et indique la ligne et la case à corriger. Rien n’est publié tant
que `npm test` n’est pas vert.

## Où modifier quoi

| Catégorie | Source à modifier | Format | Sortie générée (ne pas modifier) |
|---|---|---|---|
| PC portables | `data/sources/pc-portables.csv` | tableur, une ligne par modèle | `data/pc-portables.json`, `data/lexique-pc-portables.json` |
| Smartphones (tests) | `data/sources/base-tests-*.md`, `base-smartphones-prix-france-ip-mises-a-jour.md` | texte rédigé | `data/smartphones-tests.json` |
| Écouteurs | `tools/ecouteurs/construire.js` (relevés), `tools/ecouteurs/textes.json` (textes) | code + JSON | `data/ecouteurs.json` |
| Projecteurs | `tools/projecteurs/construire.js` (relevés) | code | `data/projecteurs.json` |
| Montres | `data/montres.json` | JSON | `montres.html` (fiches) |
| Batteries externes | `data/batteries-externes.json` | JSON lu directement | — |

## PC portables : le fichier tableur

Ouvrir `data/sources/pc-portables.csv` dans LibreOffice, Excel ou Google Sheets (importer puis exporter en CSV).
Le séparateur « , » ou « ; » et la virgule décimale (« 13,6 ») sont acceptés.

- **Une ligne = un modèle.** `id` unique, en minuscules avec tirets (il sert aux liens).
- **Case vide = donnée inconnue.** Ne jamais inventer : une case vide reste « non renseignée » sur le site.
- **Listes** (`forts`, `faibles`, `sources`) : éléments séparés par « | ».
- **Oui/non** (`chargeur_inclus`) : `oui` ou `non`.
- Valeurs contrôlées : `os` = macos, windows, chromeos, sans, inconnu ; `classe` = arm, ultra, poly, gamer ;
  `hsrc` (source de l’autonomie) = annoncee, mesuree, estimee.
- Niveaux : `cpu_n` de 1 (entrée) à 7 (station) ; `gpu_n` de 0 (intégré modeste) à 7 (RTX 5090), 3 et plus = carte dédiée.
- `date_verification` (AAAA-MM-JJ) : la plus récente devient la date affichée sous le catalogue.

Les scores de profil (1 à 9) sont **calculés** par `tools/pc-portables/construire.py` : on ne les saisit pas.

## PC portables : mesures de Jarrod's Tech

Autonomie mesurée, poids, puissance de la carte graphique : `tools/pc-portables/jarrods/` les relève sur jarrods.tech avec leur source et leur date, puis propose de compléter le catalogue (`npm run pc:jarrods`, puis `npm run pc:jarrods:proposer`). Mode d'emploi : `tools/pc-portables/jarrods/LISEZMOI.md`.

## Pourquoi les mises à jour apparaissent tout de suite

- Les fichiers `data/*.json` sont servis sans cache long (Vercel : `must-revalidate`, voir `vercel.json`)
  et chargés avec `cache: 'no-cache'` : un visiteur voit la nouvelle version dès la mise en ligne.
- Les nombres affichés en tête de page portent `data-compte="data/fichier.json clé"` : ils sont recomptés au chargement.
