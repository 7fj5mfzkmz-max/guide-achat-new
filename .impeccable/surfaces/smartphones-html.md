---
version: 2
slug: "smartphones-html"
primary_target: "smartphones.html"
related_targets: []
---

# Surface brief: smartphones.html

Mode: Read (un guide), avec un parcours interactif de type Operate (« Mes critères », quiz, analyseur).
Lecteur : grand public francophone avant un achat, sans jargon, souvent sur téléphone.
Action : choisir ses critères, comprendre pourquoi un modèle est recommandé, vérifier les preuves (tests publiés, sources, dates).
Contenu réel : 62 modèles, 17 tests publiés (data/smartphones-tests.json), notions de composants. Aucune photo de produit par modèle : ne pas en inventer.
Contraintes : thème clair par défaut (thème sombre disponible), Inter pour toute l'interface et les titres, bleu pour les actions, animations discrètes (réduites si l'utilisateur le demande), photos libres de droits avec crédits.

## Direction contract

THESIS: Un guide lisible et calme, qui ressemble à une fiche de test bien faite : une photo d'usage réelle en tête de page, un titre net, puis des sections qui rendent les chiffres vérifiables.

OWN-WORLD: fond blanc chaud, encre quasi noire, bleu d'action (#154fd6) pour les boutons et liens, bleu pâle (#cddfff) pour les sélections, bordures fines, coins arrondis (rayon 18 à 22 px), pastilles pour les étiquettes. Pas de fond sombre sur la couverture hors thème sombre.

STORY: Le lecteur voit une scène d'usage, comprend en une phrase ce que la page lui apporte, puis choisit ses critères ou analyse un modèle. La recommandation du mois est une fiche blanche posée sur la photo.

FIRST VIEWPORT: photo couv-smartphones (3:2 sur mobile, pleine largeur sur bureau, voile renforcé derrière le texte), filet de date lisible, titre « Ce téléphone est-il fait pour vous ? », chapeau clair, bouton bleu « Analyser un téléphone » et bouton secondaire « Mon profil » à fond sombre translucide ; à droite, la fiche « Recommandation du mois ».

CONTRASTS: texte du héros ≥ 4,5:1 sur la photo (voile renforcé) ; pastille « Recommandation du mois » en texte sombre sur bleu pâle ; survol des mises à jour : texte et fond toujours contrastés.

MOBILE: aucune photo de couverture recadrée à plus de 1,5 fois sa largeur ; la photo garde son format 3:2 au-dessus du texte.

FINISH: revue visuelle aux tailles 390 px et 1280 px, thème clair et sombre, détecteur sans nouveau signalement non justifié, tests a11y et quiz verts, provenance de chaque photo dans assets/photos/SOURCES.md.
