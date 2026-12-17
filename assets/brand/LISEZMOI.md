# Marque Guide·Achat

- **Nom** : toujours « Guide·Achat », avec le point médian. Jamais traduit (`translate="no"` sur le logo).
- **Slogan** : « Bien pour tout le monde ? On préfère bien pour vous. »
- **Mot-symbole** : Inter 800, couleur action `#8d3c27` (`.ga-wordmark`, `.ga-dot` ; jetons dans `assets/css/horizon.css`). En pied de page, le mot-symbole est repris en très grand.
- **Favicon** (`/favicon.svg`) : le début du mot-symbole, « G » Inter 800 papier `#fffcf8` suivi du point rond pêche `#f0b48f`, sur tuile `#8d3c27` (contour du G extrait de `inter-latin.woff2` avec fontTools, graisse 800). Les icônes d’application (`apple-touch-icon.png` 180 px, `icon-192.png`, `icon-512.png`, déclarées dans `/site.webmanifest`) sont des captures du même SVG en pleine tuile.
- **Images de partage** : `partage-<page>.jpg` (1200 × 630), une par page : papier clair, mot-symbole, question de la page, photo de couverture. Générées par `tools/site/images-partage.js` (Playwright, police du site) et posées par le gabarit dans les balises Open Graph.
- **Fond commun** : papier `#fffcf8`.

En-tête, recherche, pied de page et balises de tête sont communs à toutes les pages : les modifier dans `tools/site/gabarit.py`, puis lancer `python3 tools/site/gabarit.py`.
