# Déploiement du Guide·Achat

Le site est publié sur Vercel (avec l’analyse des liens) et sur GitHub Pages (statique). L’analyse approfondie des liens marchands requiert un backend Node :

- **Vercel** (publication principale) : `api/resolve.js` sert l’analyse des liens, `vercel.json` porte les redirections et le cache.
- **GitHub Pages** : sert les pages et le catalogue statiques ; l’analyseur utilise alors son repli local (identification par URL/catalogue) et n’a pas les capacités du résolveur serveur.


**Délais.** Une analyse répond toujours avant la limite de la plateforme : 25,5 s au plus sur Vercel (`maxDuration` 30 s). Passé ce délai, la réponse porte `reason: "timeout"` et l’interface propose de taper le nom du modèle.

**Réseau.** Le serveur ne lit que des adresses publiques, en HTTP ou HTTPS sur les ports 80 et 443. L’adresse est vérifiée au moment même de la connexion, ce qui empêche un nom de domaine de pointer vers le réseau interne après le contrôle.

Les marchands peuvent bloquer les requêtes serveur et certaines caractéristiques ne sont pas publiques. Dans ce cas l’outil présente les données disponibles et propose la saisie/capture manuelle ; il ne doit pas inventer de spécifications. Les fiches et résultats de sources tierces peuvent évoluer sans préavis.
