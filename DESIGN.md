# Direction graphique de Guide·Achat

Guide·Achat est un site de conseil avant achat pour le grand public. L’accueil donne accès aux catégories et à l’analyse d’un modèle. Les guides aident à faire un choix et à comprendre les résultats de tests.

## Identité visuelle

Le thème clair par défaut utilise un fond blanc, un gris très léger pour distinguer les sections et un texte presque noir. Le bleu (#1856df) identifie les actions principales. Le choix du thème sombre est mémorisé.

Inter est hébergée dans `assets/fonts/`. Les grands titres et les textes utilisent la même famille, sans deuxième police décorative. Les légendes et indications de méthode sont en gris.

La feuille commune `assets/css/horizon.css` est ajoutée par `tools/site/gabarit.py` après les styles de chaque page. Les variables de présentation y complètent `design-system.css`. La disposition de l’accueil est définie dans `home.css`.

## Photographies

Les visuels de l’accueil, des guides et des profils PC sont des photographies sourcées. Les images générées par IA sont exclues. Les photos présentent une famille de produits, sans suggérer qu’il s’agit du modèle recommandé. Les sources sont consignées dans [le registre des photos](docs/home-photo-sources.md) et sur la page À propos.

## Guide Smartphones

L’analyseur permet de vérifier si un téléphone convient aux usages du lecteur. La recommandation du mois et le dernier test publié gardent les résultats accessibles dès l’arrivée sur la page.

### Couleurs des profils et classements

| Usage | Variable | Valeur |
| --- | --- | --- |
| Profil Étudiant | `--pf-etudiant` | `#1c6b3a` vert (sombre : `#7cd698`) |
| Profil Professionnel | `--pf-professionnel` | `#a84b00` orange (sombre : `#ffad66`) |
| Profil Photo | `--pf-photographe` | `#c42c19` rouge (sombre : `#ff9d94`) |
| Profil Gamer | `--pf-gamer` | `#1b4fe0` bleu (sombre : `#9db8ff`) |
| Profil Au quotidien | `--pf-quotidien` | `#6b3fa0` violet (sombre : `#c9a8f2`) |
| Gamme haut / milieu / entrée / bas | `--g-haut` … `--g-bas` | `#12306b`, `#2f8f83`, `#c98a00`, `#c2452d` ; prix non relevé `#b9b6ab`. Seuils : 850, 550, 300 € |

Les couleurs de profil servent au profil déclaré : la carte du profil choisi, les choix du quiz (couleur du premier profil choisi, à la place du bleu clair) et les pastilles de caractéristiques utiles. Les couleurs de gamme ne servent qu’aux classements de l’onglet Tests. Texte blanc dessus (sombre : encre).

### Disposition

- Le titre, l’introduction et les deux actions occupent la colonne de gauche. La recommandation du mois présente à droite les résultats sur l’écran, la puissance, la batterie, la photo et l’étanchéité. Elle passe sous les actions sur petit écran.
- Sous la une, l’encadré « Dernier test publié » (date, titre, testeur, modèle en tête, lien vers le classement).
- Onglets : Analyseur (par défaut), Quiz, Comprendre, Tests. L’analyseur est dans la page ; ses modules sont déclarés en `<script type="text/plain" data-analyzer-module>` et chargés à la demande.
- Quiz : sommaire en rangée (accordéon sous 900 px). Première étape : le profil, cinq choix cumulables. Le résultat n’apparaît qu’après la première réponse, au-dessus du sommaire. Une bande fine fixée en bas de l’écran donne le pourcentage de compatibilité du premier modèle proposé et son nom.
- Comprendre : collage de grandes cartes (coins de 16 px) sur une grille de 12 colonnes, de largeurs inégales ; autocollants d’icônes posés de travers sur le bord, chiffre à regarder sur une bande de ruban inclinée, démonstration interactive, preuve tirée des tests. La maquette en couches ouvre la série.
- Tests : quatre classements (autonomie, performances, écran, photo), dix premiers puis tous ; filtre par gamme et tri par prix.

### Composants

- Option choisie : fond de la couleur du premier profil choisi (bleu clair sans profil), bordure de 2 px. Option indisponible : pointillés, texte atténué.
- Pastilles de caractéristiques : valeur technique, et sa traduction en mots simples au survol ou au focus (toujours visible sur écran tactile). Fond de la couleur du profil quand la caractéristique compte pour ce profil et qu’elle est bonne ; coche dessinée quand elle répond à un choix.
- « Recommencer » : bouton cerné de 2 px avec icône, en haut du quiz dès la première réponse ; un second sous le résultat.
- Compatibilité : chaque critère choisi vaut 1 s’il est respecté d’après la fiche, 0,5 si la donnée manque ; chaque profil pèse comme deux critères, au prorata de ses caractéristiques utiles qui sont bonnes.
- Classement d’autonomie : indice 100 = meilleur de son propre test ; les durées restent affichées, avec le test d’où elles viennent, et ne se comparent pas d’un test à l’autre.
- Les rangs de test sont traduits (« Autonomie parmi les meilleures du comparatif »), le rang brut reste en petit dessous.
- Statut d’une mesure : « Mesure publiée » en plein, « Estimation » et « Ordre de grandeur » en pointillés.

L’analyseur intégré reprend la palette commune. Ses styles sont préfixés `.sg-ana`. Les dessins du guide ne représentent aucun modèle précis.
