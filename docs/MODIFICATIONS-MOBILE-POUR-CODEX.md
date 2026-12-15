# Modifications mobile et héros (pour Codex)

Ce document liste ce qui a été modifié par Claude sur la branche `claude/polish-hero-photos`, puis intégré à `main`, à reprendre dans la suite du travail Codex. Il ne remplace pas la direction visuelle validée : il décrit des ajustements de contraste, de densité et de lisibilité sur téléphone.

## Commits

| Commit | Objet |
|---|---|
| `2ae9f53` | Contraste du héros, photos mobiles sans recadrage serré, jetons manquants rétablis, survol des mises à jour, détecteur réduit |
| `cfb7e21` | Texte des couvertures sur fond clair sur mobile (suppression du bloc sombre sous la photo) |
| `ea457a4` | Sélecteurs de l'accueil en une ligne défilante, questionnaire en filets, texte courant à 16 px, titres en casse normale |
| `8482512` | Marges entre sections resserrées, chiffres clés en trois colonnes, barre des rubriques compacte |

## Ce qui a été fait

### Photos et couvertures
- Sur mobile (`max-width: 760px` ou `720px` selon la feuille), la photo de couverture garde son format 3:2 au-dessus du texte, au lieu de recouvrir tout l'écran. Elle n'est plus recadrée de façon serrée.
- Le texte de couverture passe sur fond clair (`--paper`, encre `--ink`) sur mobile. Sur ordinateur, la couverture garde son voile sombre et sa photo pleine largeur.
- Fichiers : `assets/css/category-page.css`, `assets/css/smartphones.css`.

### Jetons de couleur rétablis
- Après la fusion Codex, quatre variables utilisées par les anciennes feuilles étaient absentes : `--on-accent`, `--rouge-t`, `--warn`, `--cover-shade`. Elles sont définies dans `assets/css/horizon.css`, avec une variante sombre pour `--rouge-t`.
- Sans elles, des boutons et des voiles tombaient en repli. À conserver.

### Contraste
- Héros Smartphones : sous-titre, bouton secondaire et pastille « Recommandation du mois » lisibles (texte sombre sur bleu pâle pour la pastille).
- Survol des mises à jour (`assets/css/actualites.css`) : texte et fond contrastés, y compris en thème sombre.
- Libellé de tiroir (`.drawer-kicker`) porté à 12 px minimum.

### Densité mobile
- Accueil : les sélecteurs « Un PC portable / Un smartphone / Une montre » et « Votre usage » défilent sur une ligne (`assets/css/home.css`).
- PC portables : les réponses du questionnaire sont des lignes séparées par des filets, sans boîtes imbriquées ; la réponse choisie garde son fond jaune (`assets/css/pc-landing.css`, `assets/css/category-page.css`).
- Texte courant à 16 px et titres en casse normale sur mobile (`assets/css/horizon.css`). Les notes courtes passent à 15 px.
- Marges verticales entre sections : 40 px sur mobile (`assets/css/horizon.css`).
- PC portables : les trois chiffres clés (« 7 critères / 4 questions / 71 modèles ») sont en colonnes égales sur mobile.
- Smartphones : la barre des rubriques est plus compacte sur mobile, sans filet noir épais.

### Brief de surface
- `.impeccable/surfaces/smartphones-html.md` décrit maintenant la direction courante (Inter, bleu d'action, coins arrondis, contraintes mobiles). Ce brief remplace la version « Chantier éditorial », qui n'est plus valable.

## Points ouverts

- Thème sombre sur mobile : pas revérifié après ces changements.
- Smartphones : les marges entre sections ne suivent pas la règle des 40 px (la page utilise ses propres blocs).
- Détecteur Impeccable : 21 signalements restants sur trois pages. Les « side-tab » (filets fins arrondis) et « overused-font » (Inter, choix validé) sont des faux positifs ou des choix assumés. Les « marquee » du bandeau défilant sont déjà en pause au survol et arrêtés avec le mouvement réduit. Deux « cramped-padding » (`sg-fiche`, `sg-hero`) restent à vérifier visuellement.
- Hachures du graphique PC : décoratives, à conserver.

## Règles du projet à respecter

- `main` est la branche déployée. Ne la mettre à jour qu'en avance rapide, et seulement sur demande explicite.
- Ne pas écrire les traductions à la main : pas de modification de `tools/i18n/*.tsv` ni de `assets/i18n/*.json`. Les nouveaux textes FR passent par DeepL.
- Ne pas committer `.claude/settings.local.json` ni `.codex/`.
- Ne pas changer les données, le contenu éditorial, les recommandations ni les calculs lors d'un travail visuel.

## Vérifications

```
python3 tools/site/gabarit.py --verifier
npm run a11y:test
npm run pc:ui-test
npm run quiz:ui-test
npm run batteries:ui-test
npm run i18n:test
```

Captures de contrôle : 390 px et 1280 px, thème clair et sombre, sur l'accueil, Smartphones et PC portables.
Résultat au moment de la rédaction : tous ces tests passent ; `scripts/v113-regression.js` et `analyzer:ui-test` échouaient déjà avant ces changements (backend d'analyse).
