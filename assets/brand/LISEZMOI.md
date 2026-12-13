# Marque Guide·Achat

- **Nom** : toujours « Guide·Achat », avec le point médian. Jamais traduit (`translate="no"` sur le logo).
- **Slogan** : « Bien pour tout le monde ? On préfère bien pour vous. »
- **Mot-symbole** : Barlow Condensed 800 en capitales ; le point médian est un carré plein rouge `#cf2a1e` (`.ga-wordmark`, `.ga-dot` dans `assets/css/design-system.css`), encre `#15161c`. En pied de page, le mot-symbole est repris en très grand.
- **Symbole** (`guide-achat-symbole.svg`) : un G crème `#f3f0e9` sur tuile nuit `#15142b`, suivi du carré rouge. Le même dessin sert au favicon (`/favicon.svg`) et aux icônes d’application (`apple-touch-icon.png` 180 px, `icon-192.png`, `icon-512.png`, déclarées dans `/site.webmanifest`). Le G est le contour de la lettre de Barlow Condensed 800 (police sous licence OFL).
- **Image de partage** : `partage.png` (1200 × 630) : photo d’accueil voilée, titre en capitales, bande rouge des catégories. Utilisée par les balises Open Graph et Twitter de toutes les pages.
- **Fond commun** : papier `#f3f0e9`.
- **Taille minimale** du mot-symbole : 18 px de haut ; en dessous, le symbole seul.

Les PNG se régénèrent depuis le SVG (capture Playwright à la taille voulue). En-tête, recherche et pied de page sont communs à toutes les pages : les modifier dans `tools/site/gabarit.py`, puis lancer `python3 tools/site/gabarit.py`.
