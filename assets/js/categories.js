/* Registre des catégories : source unique du menu « Catégories » (category-menu.js).
   Ajouter une catégorie : une entrée ici et une vignette assets/photos/vignette-<photo>.webp. */
(function () {
  "use strict";
  window.GuideCategories = { list: [
    { label: "Smartphones", href: "smartphones.html", photo: "smartphones",
      blurb: "Écran, autonomie, photo et performances : les points qui changent réellement l’usage." },
    { label: "PC portables", href: "pc-portables.html", photo: "pc-portables",
      blurb: "Choisir un PC selon les logiciels, la mobilité et le budget." },
    { label: "Batteries externes", href: "batteries-externes.html", photo: "batteries-externes",
      blurb: "Capacité, puissance de charge et compatibilité USB-C." },
    { label: "Écouteurs Bluetooth", href: "ecouteurs.html", photo: "ecouteurs",
      blurb: "Qualité sonore, confort, autonomie et réduction de bruit." },
    { label: "Montres", href: "montres.html", photo: "montres",
      blurb: "Pouls, GPS, sommeil et santé mesurés contre des références médicales." },
    { label: "Projecteurs", href: "projecteurs.html", photo: "projecteurs",
      blurb: "Luminosité, contraste et distance de projection." }
  ] };
})();
