# Continuer le site seul

Ce guide sert à faire vivre Guide·Achat sans développeur : corriger un texte, changer un prix, ajouter un modèle, mettre en ligne, et réparer si quelque chose casse. Les gestes se font sur le site de GitHub ou en donnant une consigne à Codex (ChatGPT). Les consignes prêtes à copier sont plus bas.

## Les trois règles

1. **On ne travaille jamais directement sur `main`.** `main`, c'est le site en ligne : Vercel le publie à chaque changement. On travaille sur une branche, puis on met `main` à jour.
2. **Coche verte avant de publier.** À chaque envoi sur GitHub, les tests du site tournent seuls (onglet **Actions** du dépôt). Coche verte : tout va bien. Croix rouge : quelque chose est cassé, on ne publie pas.
3. **On n'invente aucun chiffre.** Un prix, une autonomie ou une note viennent d'une source datée. Une donnée inconnue reste vide : le site affiche « non renseignée ».

## Où regarder

| Je veux savoir… | Où |
|---|---|
| si le site en ligne va bien | https://guide-achat-new.vercel.app |
| si une modification casse quelque chose | GitHub → onglet **Actions** → la ligne de la branche (coche verte ou croix rouge) ; cliquer dessus montre l'étape en échec |
| quelle version est en ligne | Vercel → projet → **Deployments** (la ligne « Production ») |
| ce qui reste à faire | `docs/FEUILLE-DE-ROUTE.md` |
| comment modifier le catalogue | `docs/CATALOGUE.md` |

## Les gestes courants

### Corriger une faute ou une phrase

Sur GitHub : ouvrir la page (par exemple `pc-portables.html`), cliquer sur le crayon, corriger, puis en bas choisir **« Create a new branch »** et valider. Attendre la coche verte, puis publier (voir « Mettre en ligne »).

Attention à deux exceptions :
- **En-tête, recherche et pied de page** sont communs à toutes les pages : ils se modifient dans `tools/site/gabarit.py`, pas dans chaque page. Passer par Codex.
- **`montres.html`** est fabriquée par `tools/montres/construire.py` : une correction faite directement dans la page serait effacée. Passer par Codex.

### Changer un prix, ajouter ou retirer un PC portable

Le catalogue PC est un tableur : `data/sources/pc-portables.csv` (une ligne par modèle ; règles des colonnes dans `docs/CATALOGUE.md`). Après la modification, il faut reconstruire les données du site (`npm run catalogue`) : sur GitHub seul ce n'est pas possible, la coche passerait au rouge avec « Sorties à régénérer ». Le plus simple est de demander à Codex (consigne 2 ci-dessous).

Les autres catégories ont chacune leur source, listée dans `docs/CATALOGUE.md`.

### Mettre en ligne

Quand la branche a sa coche verte :

- **Sur GitHub** : bouton **« Compare & pull request »**, puis **« Merge pull request »**. Vercel publie en une à deux minutes.
- **Ou avec Codex** : consigne 5.

### Revenir en arrière si le site en ligne est cassé

Sur Vercel : **Deployments**, choisir la dernière version qui marchait, menu « ⋯ », **Promote to Production** (ou **Instant Rollback**). Le site revient immédiatement, sans toucher au code. Corriger ensuite sur une branche, à tête reposée.

## Consignes prêtes à copier pour Codex

Codex lit d'abord `AGENTS.md` (règles du projet). Copier la consigne, remplacer ce qui est entre crochets.

**1. Corriger un texte**
> Sur une nouvelle branche, dans [page.html], remplace « [ancien texte] » par « [nouveau texte] ». Si le texte fait partie de l'en-tête ou du pied de page, modifie `tools/site/gabarit.py` puis lance `python3 tools/site/gabarit.py`. Lance `npm test`, puis pousse la branche. Ne touche à rien d'autre.

**2. Modifier le catalogue PC**
> Sur une nouvelle branche, dans `data/sources/pc-portables.csv`, [change le prix du modèle « id » à X € / ajoute ce modèle : …, source : lien]. Ne remplis aucune case dont tu n'as pas la source : laisse-la vide. Mets `date_verification` à la date du jour. Lance `npm run catalogue`, puis `npm test`, puis pousse la branche. Montre-moi la ligne modifiée.

**2 bis. Compléter le catalogue PC avec les mesures de Jarrod's Tech** (sur votre ordinateur : le site refuse les serveurs)
> Lance `npm run pc:jarrods` (je ferai la vérification du site dans la fenêtre si elle apparaît), puis `npm run pc:jarrods:proposer`. Montre-moi les lignes « catalogue » et « nouveau » du fichier de propositions. Si je valide, lance `npm run pc:jarrods:proposer -- --appliquer`, puis `npm run catalogue` et `npm test`. N'ajoute aucun nouveau modèle sans prix français daté.

**3. Vérifier une source avant de l'utiliser**
> Ouvre [lien] et dis-moi exactement ce que la page affirme sur [modèle / caractéristique], avec la date de la page. N'en tire aucune modification du site.

**4. Ajouter une question à la FAQ d'une page**
> Sur une nouvelle branche, ajoute dans la section des questions de [page.html] la question « [question] » avec la réponse « [réponse] », au même format que les questions voisines. Lance `npm test` et pousse la branche.

**5. Mettre en ligne**
> Vérifie que la branche [nom] a passé les tests sur GitHub (Actions). Si oui, et seulement si `main` peut avancer sans fusion (avance rapide), mets `main` à jour avec cette branche et pousse. Sinon, explique-moi pourquoi et ne force rien.

**6. Comprendre une croix rouge**
> Les tests GitHub échouent sur la branche [nom]. Lis le journal de l'onglet Actions, explique-moi en deux phrases ce qui est cassé, propose la correction la plus petite, applique-la et relance `npm test`.

## Tâches techniques (pour Codex ou un développeur)

| Tâche | Commande |
|---|---|
| Tous les tests | `npm test` puis `npm run test:ui` |
| Reconstruire les données du catalogue | `npm run catalogue` (ou `npm run catalogue -- pc`) |
| Appliquer l'en-tête, la recherche et le pied communs | `python3 tools/site/gabarit.py` |
| Régénérer les images de partage (après un changement de titre ou de photo de couverture) | `NODE_PATH=$(npm root -g) node tools/site/images-partage.js` |
| Lister les textes pas encore traduits | `npm run i18n:sync` |

Les traductions anglaise et espagnole viennent de DeepL : ne pas les écrire à la main (règle dans `CLAUDE.md`). Tant qu'elles ne sont pas refaites, le site s'affiche en français par défaut.

## Mentions légales

La section « Mentions légales » de `a-propos.html` est rédigée pour **un particulier sans activité professionnelle** : la loi (LCEN, article 6) lui permet de ne pas afficher son nom, à condition que l'hébergeur le connaisse (c'est le cas : le compte Vercel).

**Si le site devient professionnel** (publicité, liens affiliés rémunérés, société), il faut remplacer le paragraphe « Éditeur » par : nom et prénom ou dénomination sociale, forme juridique et capital, numéro SIREN, adresse, téléphone et e-mail, et ajouter « Directeur de la publication : [nom] ». Passer aussi de l'offre gratuite de Vercel à une offre payante : l'offre gratuite est réservée à un usage non commercial.

La partie « Confidentialité » décrit ce que fait le code aujourd'hui (aucun cookie, aucune mesure d'audience). **Si vous ajoutez une mesure d'audience ou de la publicité, mettez ce paragraphe à jour** ; un outil qui pose des cookies impose en plus un bandeau de consentement.

## Comptes à garder

- **GitHub** (dépôt `7fj5mfzkmz-max/guide-achat-new`) : le code et l'historique. Tout y est, rien n'est perdu.
- **Vercel** : la publication. Relié à GitHub, il publie `main` tout seul.
- **Codex / ChatGPT** : pour les modifications. Il suit `AGENTS.md`.

## Nettoyer les branches GitHub (à faire une fois, depuis votre ordinateur)

Les branches déjà intégrées à `main` peuvent être supprimées sans rien perdre ; les autres sont d'abord archivées en étiquette (tag). Dans le dossier du dépôt :

```bash
git fetch --prune origin
# 1. Archiver les 7 branches non fusionnées (rien n'est perdu)
for b in claude/great-ride-nyngul archive/dev-codex dev feat/smartphone-catalogue-candidat fix/smartphone-v1-1-reliability fix/smartphone-v1-hero feat/smartphone-redesign; do
  git push origin "refs/remotes/origin/$b:refs/tags/archives/${b//\//-}"
done
# 2. Supprimer les branches (fusionnées + archivées) ; il reste main et claude/finition
git push origin --delete claude/lava-categories claude/icones-poids claude/marges-mobile claude/pc-clarte claude/pc-refonte claude/categories-style claude/quiz-cases claude/polish-hero-photos claude/codex-theme-clair-photos codex/refonte-theme-clair style/claude claude/great-ride-nyngul archive/dev-codex dev feat/smartphone-catalogue-candidat fix/smartphone-v1-1-reliability fix/smartphone-v1-hero feat/smartphone-redesign
```

Ou sur GitHub : onglet **Branches**, icône corbeille à côté de chaque branche. Une étiquette d'archive se restaure en branche avec `git push origin refs/tags/archives/<nom>:refs/heads/<nom>`.
