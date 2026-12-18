# Feuille de route : ce qui reste pour un site terminé

État au 17 décembre 2026, branche `claude/finition`. Classement par impact pour le lecteur, puis par effort.

## Mesures de départ et d'arrivée

Lighthouse (mobile simulé, serveur local sans compression : les chiffres réels sur Vercel sont meilleurs).
Ordre : performance / accessibilité / bonnes pratiques / SEO.

| Page | Avant | Après |
|---|---|---|
| Accueil | 95 / 100 / 100 / 100 | 92 / 100 / 100 / 100 |
| Smartphones | 81 / 100 / 100 / 100 | 80 / 100 / 100 / 100 |
| PC portables | 83 / 100 / 100 / 100 | 83 / 100 / 100 / 100 |
| Écouteurs | 92 / **95** / **96** / 100 | 96 / 100 / 100 / 100 |
| Projecteurs | 92 / **95** / 100 / 100 | 92 / 100 / 100 / 100 |
| Montres | 93 / 100 / 100 / 100 | 90 / 100 / 100 / 100 |
| Batteries | 97 / 100 / 100 / 100 | 97 / 100 / 100 / 100 |
| Analyseur | 88 / **96** / 100 / 100 | 93 / 100 / 100 / 100 |
| À propos | **page blanche** (non mesurable) | 98 / 100 / 100 / 100 |

Les écarts de performance de ±3 points sont du bruit de mesure.

## Fait dans cette passe

- **Langue** : le site s'affiche en français par défaut. Avant, un navigateur en anglais (dont celui de Google) recevait une page masquée jusqu'à 2,5 s puis à moitié traduite, avec `lang="en-US"`.
- **Pages simples** (Analyseur, À propos, 404) : le bandeau rouille sombre pleine largeur est remplacé par une carte claire ; dans l'Analyseur le texte y était illisible.
- **Accessibilité** : nom du bouton de langue, rôles des tableaux Écouteurs et Projecteurs. 100 partout.
- **SEO et partage** : titres ≤ 60 caractères et descriptions ≤ 160, à jour ; une image de partage par page dans le style actuel (`tools/site/images-partage.js`) ; fil d'Ariane en données structurées ; `sitemap.xml` daté par le dernier commit de chaque page ; favicon et icônes aux couleurs du site.
- **Nettoyage** : ≈ 1,6 Mo de fichiers morts retirés (anciennes polices, images sans usage, ancienne image de partage) ; 4 photos visibles sans source ni licence remplacées par des photos Wikimedia créditées ; lien mort vers l'ancien lexique.
- **Chargement** : scripts en `defer` sur 7 pages.
- **Bugs** : photo de fond Écouteurs en 404 ; cercle des critères PC (Batterie et Poids hors du cercle) ; le générateur Montres écrasait l'effet lumière.

## À faire ensuite

### 1. Indispensable avant d'annoncer le site

- **Mentions légales** (obligatoires en France, loi LCEN) : nom ou raison sociale de l'éditeur, contact, directeur de publication, hébergeur. **Fait** : section « Mentions légales » et « Confidentialité » dans `a-propos.html` (version particulier non professionnel). Ces informations sont à vous : je n'en invente pas. Une section dans `a-propos.html` suffit.
- **Confidentialité** : le site ne pose aucun cookie et ne mesure pas l'audience ; il garde seulement des préférences dans le navigateur (langue, thème, pause de l'animation). L'analyseur envoie l'adresse collée au serveur pour la lire. À écrire en quatre lignes dans la même section.
- **Traductions EN / ES** : beaucoup de textes ont changé depuis la dernière passe DeepL (21 novembre). Tant qu'elle n'est pas refaite, le français par défaut évite d'afficher des pages à moitié traduites.
- **Domaine** : si vous prenez un nom de domaine, changer `SITE` dans `tools/site/gabarit.py`, relancer `python3 tools/site/gabarit.py` et `node tools/catalogue.js`, mettre `robots.txt` à jour, puis déclarer le domaine dans Vercel.

### 2. Photos réelles (en cours)

Candidats repérés sur Wikimedia Commons, licences libres, pour accompagner les dessins des critères PC (« En vrai ») :

| Critère | Fichier | Auteur | Licence |
|---|---|---|---|
| Mémoire vive | [Assorted SO-DIMM Modules.jpg](https://commons.wikimedia.org/wiki/File:Assorted_SO-DIMM_Modules.jpg) | Urban Versis 32 | CC BY-SA 4.0 |
| Stockage | [WesterDigital-Black-NVMe-SSD.jpg](https://commons.wikimedia.org/wiki/File:WesterDigital-Black-NVMe-SSD.jpg) | Kent Madsen | CC BY-SA 2.0 |
| Batterie | [HP Laptop Battery.jpg](https://commons.wikimedia.org/wiki/File:HP_Laptop_Battery.jpg) | Wesha | Domaine public |
| Processeur | [Intel Core i3 6006U (39434855884).jpg](https://commons.wikimedia.org/wiki/File:Intel_Core_i3_6006U_(39434855884).jpg) | Diego Torres Silvestre | CC BY 2.0 |
| Carte graphique | [Chips and Technologies CT65554 (B65554).jpg](https://commons.wikimedia.org/wiki/File:Chips_and_Technologies_CT65554_(B65554).jpg) | TranslucentFoxHuman | CC0 |

Wikimedia refuse pour l'instant les téléchargements depuis l'environnement de travail (limite de requêtes) : à reprendre. Même démarche ensuite pour Smartphones (capteur photo, port USB-C, bloc batterie), Écouteurs (embouts, boîtier) et Projecteurs (lentille, image projetée de jour / de nuit). Chaque photo : une ligne dans `assets/photos/SOURCES.md` et dans `a-propos.html#credits-visuels`.

### 3. Fonctionnalités

- **Comparer deux modèles côte à côte** dans chaque catégorie (aujourd'hui seulement dans les classements).
- **Partager un résultat de quiz** : les réponses dans l'adresse (`#quiz?usage=…`), pour envoyer sa recommandation.
- **Prix** : les prix sont des relevés datés ; une page « prix vérifiés le … » par catégorie, ou un lien marchand neutre par modèle.
- **Mesure d'audience sans cookie** (Vercel Web Analytics, Plausible ou GoatCounter) : savoir quelles pages et quels quiz servent, sans bandeau de consentement.

### 4. Code et maintenance

- `assets/css/smartphones.css` (111 Ko) porte encore l'ancien quiz, neutralisé par des surcharges. Un élagage automatique a été essayé puis annulé : il cassait la mise en page. À reprendre à la main, avec comparaison de captures avant/après.
- Les pages chargent jusqu'à 10 feuilles de style empilées (`design-system`, `category-page`, `horizon`, puis celles de la page) : fusionner les couches communes réduirait les surcharges et le poids.
- Deux déploiements (Vercel et GitHub Pages) : les redirections de `vercel.json` n'existent pas sur GitHub Pages. Choisir Vercel comme seule adresse publique.
- `npm test` et `npm run test:ui` sont verts ; les lancer avant chaque mise à jour de `main`.

### 5. SEO éditorial (après le lancement)

- Une page par question fréquente à fort volume (« quel PC portable pour étudiant », « combien de mAh pour une batterie externe ») tirée du contenu existant, plutôt que des onglets cachés.
- Search Console : déclarer le site, envoyer `sitemap.xml`, surveiller l'indexation.

## Liste de mise en ligne

1. Fusionner `claude/finition` dans `main` (avance rapide), Vercel déploie.
2. Ouvrir chaque page en production, mobile et ordinateur ; tester un quiz et l'analyseur.
3. Vérifier une image de partage avec l'outil de prévisualisation de LinkedIn ou de Facebook.
4. Ajouter les mentions légales et la confidentialité (point 1).
5. Déclarer le site dans Google Search Console et Bing Webmaster Tools, envoyer `sitemap.xml`.
6. Optionnel : domaine, puis mesure d'audience sans cookie.
