(function () {
  "use strict";

  function cleanText(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }

  function normalize(text) {
    return cleanText(String(text || ""))
      .toLocaleLowerCase("fr-FR")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[’'`]/g, " ")
      .replace(/[^a-z0-9€+.%-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function tokens(text) {
    return normalize(text).split(/\s+/).filter(Boolean);
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a) return b.length;
    if (!b) return a.length;
    if (Math.abs(a.length - b.length) > 2) return 99;
    var prev = [], curr = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      curr[0] = i;
      for (j = 1; j <= b.length; j++) {
        var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      }
      var swap = prev; prev = curr; curr = swap;
    }
    return prev[b.length];
  }

  var SEARCH_SYNONYMS = {
    autonomie: ["batterie", "endurance", "mAh", "charge"],
    batterie: ["autonomie", "mAh", "charge"],
    photo: ["camera", "appareil photo", "capteur", "objectif", "video"],
    camera: ["photo", "appareil photo", "capteur", "objectif"],
    appareil: ["photo", "camera"],
    ecran: ["display", "dalle", "amoled", "oled", "120hz", "luminosite"],
    display: ["ecran", "dalle", "amoled", "oled"],
    performance: ["processeur", "cpu", "puce", "ram", "puissance"],
    processeur: ["performance", "cpu", "puce", "gaming", "jeux"],
    cpu: ["processeur", "performance", "puce"],
    ram: ["memoire vive", "multitache", "performance"],
    stockage: ["memoire", "128go", "256go", "512go", "ufs"],
    memoire: ["stockage", "ram"],
    gaming: ["jeux", "jeu", "performance", "processeur", "gpu"],
    jeux: ["gaming", "jeu", "performance"],
    compact: ["taille", "petit", "format"],
    taille: ["compact", "grand ecran", "format"],
    prix: ["budget", "tarif", "cout", "euros"],
    budget: ["prix", "euros", "tarif"],
    eau: ["etancheite", "ip67", "ip68", "resistance"],
    etancheite: ["eau", "ip67", "ip68", "protection"],
    recharge: ["charge", "chargeur", "sans fil", "watt"],
    charge: ["recharge", "chargeur", "autonomie", "batterie"],
    rapide: ["charge", "recharge", "watt"],
    iphone: ["apple", "ios"],
    apple: ["iphone", "ios"],
    samsung: ["galaxy", "android"],
    android: ["samsung", "pixel", "xiaomi", "oneplus", "rog"],
    ios: ["iphone", "apple"],
    "5g": ["connexion", "reseau", "mobile"],
    esim: ["sim", "double sim", "voyage"],
    nfc: ["sans contact", "paiement"],
    ip68: ["etancheite", "eau", "poussiere"],
    ip67: ["etancheite", "eau", "poussiere"],
    hz: ["rafraichissement", "fluidite", "120hz", "60hz"],
    "5g": ["reseau", "bandes", "mobile"],
    "4k": ["video", "uhd", "resolution"],
    "8k": ["video", "resolution"],
    "2k": ["resolution", "ecran"],
    ois: ["stabilisation", "photo", "camera"],
    mp: ["megapixels", "photo", "capteur"],
    mah: ["batterie", "autonomie", "capacite"],
    usb: ["charge", "usb c", "recharge"],
    "usb-c": ["charge", "usb", "recharge"]
  };

  function expandTerms(query) {
    var base = tokens(query);
    var expanded = base.slice();
    base.forEach(function (term) {
      (SEARCH_SYNONYMS[term] || []).forEach(function (synonym) {
        tokens(synonym).forEach(function (part) {
          if (expanded.indexOf(part) === -1) expanded.push(part);
        });
      });
    });
    return { base: base, expanded: expanded };
  }

  /* Dialogue modal (recherche, catégories) : le reste de la page devient inerte et Tab boucle dans le tiroir. */
  var modalBox = null;
  function modalFocusables(box) {
    return Array.prototype.filter.call(box.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'),
      function (e) { return e.getClientRects().length > 0; });
  }
  function setBackgroundInert(on) {
    Array.prototype.forEach.call(document.querySelectorAll(".site-header, main, .site-footer"), function (n) {
      if (on) n.setAttribute("inert", ""); else n.removeAttribute("inert");
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Tab" || !modalBox) return;
    var f = modalFocusables(modalBox);
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1], at = document.activeElement;
    if (!modalBox.contains(at)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && at === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
  });
  window.GuideModal = {
    open: function (box) { modalBox = box; setBackgroundInert(true); },
    close: function () { modalBox = null; setBackgroundInert(false); }
  };

  function initGuideTools() {
    var root = document.documentElement;
    var header = document.querySelector(".site-header");
    var themeButton = document.getElementById("theme-toggle");
    var searchButton = document.getElementById("search-toggle");
    var searchPanel = document.getElementById("search-panel");
    var searchClose = document.getElementById("search-close");
    var searchBackdrop = searchPanel && searchPanel.querySelector(".search-panel-backdrop");
    var searchInput = document.getElementById("site-search-input");
    var searchResults = document.getElementById("site-search-results");

    function applyTheme(theme) {
      var dark = theme === "dark";
      root.classList.toggle("dark-theme", dark);
      if (!themeButton) return;
      themeButton.setAttribute("aria-pressed", dark ? "true" : "false");
      themeButton.setAttribute("aria-label", dark ? "Activer le thème clair" : "Activer le thème sombre");
    }

    var savedTheme = null;
    try { savedTheme = localStorage.getItem("guide-achat-theme"); } catch (e) {}
    applyTheme(savedTheme === "dark" ? "dark" : "light");

    if (themeButton) {
      themeButton.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        var next = root.classList.contains("dark-theme") ? "light" : "dark";
        applyTheme(next);
        var bg = getComputedStyle(document.body).backgroundColor;
        document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.setAttribute("content", bg); });
        try { localStorage.setItem("guide-achat-theme", next); } catch (e) {}
      }, false);
    }

    var lastFocus = null;
    if (searchResults) searchResults.setAttribute("aria-live", "polite");
    /* Raccourci affiché selon le système : ⌘ K sur Mac, Ctrl K ailleurs. */
    var kbd = searchButton && searchButton.querySelector(".header-kbd");
    if (kbd && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) kbd.textContent = "⌘ K";
    function setSearch(open) {
      if (!searchPanel) return;
      if (open === !searchPanel.hidden) return;
      if (open) { lastFocus = document.activeElement; loadIndex(); }
      else { window.GuideModal.close(); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
      searchPanel.hidden = !open;
      if (open) window.GuideModal.open(searchPanel.querySelector(".search-panel-sheet"));
      searchPanel.setAttribute("aria-hidden", open ? "false" : "true");
      document.body.classList.toggle("search-open", open);
      if (searchButton) searchButton.setAttribute("aria-expanded", open ? "true" : "false");
      if (open && searchInput) {
        setTimeout(function () { searchInput.focus(); }, 60);
      }
    }

    if (searchButton) searchButton.addEventListener("click", function (event) {
      event.preventDefault(); event.stopPropagation(); setSearch(true);
    }, false);
    if (searchClose) searchClose.addEventListener("click", function () { setSearch(false); }, false);
    if (searchBackdrop) searchBackdrop.addEventListener("click", function () { setSearch(false); }, false);

    function updateHeader() {
      if (header) header.classList.toggle("is-scrolled", window.scrollY > 18);
    }
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setSearch(false);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault(); setSearch(true);
      }
    });

    var index = [];
    var pages = [
      { url: "index.html", label: "Accueil" },
      { url: "smartphones.html", label: "Smartphones" },
      { url: "batteries-externes.html", label: "Batteries externes" },
      { url: "pc-portables.html", label: "PC portables" },
      { url: "ecouteurs.html", label: "Écouteurs Bluetooth" },
      { url: "projecteurs.html", label: "Projecteurs" },
      { url: "montres.html", label: "Montres et bracelets" },
      { url: "analyseur.html", label: "Analyseur" },
      { url: "a-propos.html", label: "À propos et méthode" }
    ];
    /* En-tête, menus, recherche et pied sont communs à toutes les pages : on ne les indexe pas. */
    var CHROME = ".site-header, .search-panel, .category-menu, .site-footer, nav, form, script, style";

    var BLOCKS = "p,li,div,h1,h2,h3,h4,h5,h6,dt,dd,td,th,tr,summary,section,article,header,footer,figcaption,label,legend,option,output,small,strong,b,span,a,br";
    function textOf(node) {
      if (!node) return "";
      var copy = node.cloneNode(true);
      /* Commandes et décor (boutons, icônes, éléments masqués) : pas du contenu à citer. */
      copy.querySelectorAll("button, select, svg, [aria-hidden=\"true\"], [hidden], script, style").forEach(function (el) { el.remove(); });
      copy.querySelectorAll(BLOCKS).forEach(function (el) { el.insertAdjacentText("afterend", " "); });
      /* L’espace ajouté après un élément en ligne ne doit pas précéder une ponctuation (« 16 Go , »). */
      return cleanText(copy.textContent).replace(/\s+([,.)…])/g, "$1").replace(/\(\s+/g, "(");
    }
    function shortTitle(t) {
      t = cleanText(t);
      if (t.length <= 72) return t;
      var cut = t.slice(0, 72), sp = cut.lastIndexOf(" ");
      return (sp > 30 ? cut.slice(0, sp) : cut) + "…";
    }

    function addRecord(record) {
      if (!record || !record.title) return;
      record.title = cleanText(record.title);
      record.text = cleanText(record.text || record.title);
      record.normalizedTitle = normalize(record.title);
      record.normalizedText = normalize(record.text);
      record.titleTokens = tokens(record.title);
      record.textTokens = tokens(record.text);
      index.push(record);
    }

    function addPageToIndex(doc, page) {
      var seen = {};
      doc.querySelectorAll("h1, h2, h3, h4, .faq-item summary").forEach(function (heading) {
        if (heading.closest(CHROME)) return;
        var title = textOf(heading);
        if (!title || seen[title]) return;
        seen[title] = true;
        var section = heading.closest("section");
        var container = heading.closest("details, article, .pg-panel") || section || heading.closest(".cat-card") || heading.parentElement;
        var text = textOf(container || heading);
        var id = section && section.id ? section.id : (heading.closest("[id]") ? heading.closest("[id]").id : "");
        addRecord({ title:title, text:text.slice(0,1200), page:page.label, url:page.url+(id ? "#"+id : ""), type:"content" });
      });
      // Add dense technical blocks that have no heading of their own. This makes
      // short queries such as 5G, IP68, OIS, 4K and Hz discoverable.
      doc.querySelectorAll("main [id]").forEach(function (node) {
        if (node.closest(CHROME) || node.matches("input, select, button, [hidden]") || node.querySelector("form")) return;
        var text = textOf(node);
        if (!text || text.length < 18) return;
        var titleNode = node.querySelector("h3, h4, strong, span") || node;
        var title = textOf(titleNode);
        if (!title || title.length > 120) title = text.slice(0,80);
        title = shortTitle(title);
        var idNode = node.closest("[id]");
        var id = idNode ? idNode.id : "";
        var key = title + "|" + id;
        if (seen[key]) return;
        seen[key] = true;
        addRecord({ title:title, text:text.slice(0,700), page:page.label, url:page.url+(id ? "#"+id : ""), type:"detail" });
      });
    }


    /* Les noms de modèles viennent des données : ils ne sont pas dans le HTML statique. */
    var PRODUCTS = [
      { url: "data/smartphones-tests.json", list: "modeles", page: "Smartphones", href: "smartphones.html#tests" },
      { url: "data/pc-portables.json", list: "produits", page: "PC portables", href: "pc-portables.html#modeles" }
    ];
    function loadProducts(src) {
      return fetch(src.url).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        ((d && d[src.list]) || []).forEach(function (m) {
          var specs = m.caracteristiques || {};
          var ip = m.specs && m.specs.indices_ip ? m.specs.indices_ip.join(" ") : "";
          addRecord({ title: m.nom, text: [m.nom, m.puce_ecran, m.batterie_charge, ip, specs.processeur, specs.ecran].filter(Boolean).join(" · "),
            page: src.page, url: src.href, type: "product", brand: m.marque || "" });
        });
      }).catch(function () {});
    }
    var indexReady = null;
    function loadIndex() {
      if (indexReady) return indexReady;
      var jobs = PRODUCTS.map(loadProducts).concat(pages.map(function (page) {
        var current = location.pathname.split("/").pop() || "index.html";
        if (current === page.url) {
          addPageToIndex(document, page);
          return Promise.resolve();
        }
        return fetch(page.url).then(function (r) { return r.ok ? r.text() : ""; }).then(function (html) {
          if (!html) return;
          addPageToIndex(new DOMParser().parseFromString(html, "text/html"), page);
        }).catch(function () {});
      }));
      indexReady = Promise.all(jobs).then(function () { if (searchInput && searchInput.value) renderResults(searchInput.value); });
      return indexReady;
    }

    // Mots trop courts ou trop fréquents pour porter un sens de recherche à eux seuls.
    var STOPWORDS = ["le","la","les","un","une","des","de","du","et","ou","est","son","sa","ses",
      "pour","dans","avec","sur","au","aux","en","que","qui","ne","pas","plus","tout","tous",
      "ce","cet","cette","vous","votre","vos","il","elle","ils","elles","se","sont","peut","peuvent"];

    function isStopword(token) {
      return token.length < 2 || STOPWORDS.indexOf(token) !== -1;
    }

    function tokenMatches(queryToken, candidateTokens, candidateText) {
      if (isStopword(queryToken)) return 0;
      // Correspondance exacte d'un mot entier dans le texte (bornée par des séparateurs).
      var exactWord = new RegExp("(^| )" + queryToken.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "( |$)");
      if (exactWord.test(candidateText)) return 1;
      var best = 0;
      candidateTokens.forEach(function (candidate) {
        if (candidate.length < 4) return;
        // Préfixe partagé significatif seulement (au moins 4 caractères communs), pas un simple "e" ou "de".
        if (queryToken.length >= 4) {
          /* Mot en cours de frappe : la requête est le début du mot (« batt » → « batterie »), pas l’inverse. */
          if (candidate.indexOf(queryToken) === 0) best = Math.max(best, queryToken.length === 2 ? .55 : .7);
        }
        if (queryToken.length >= 6 && candidate.length >= 6) {
          var d = levenshtein(queryToken, candidate);
          if (d <= 1 || (d === 2 && candidate.length >= 7)) best = Math.max(best, .5);
        }
      });
      return best;
    }

    function scoreRecord(record, query) {
      var expanded = expandTerms(query);
      var qnorm = normalize(query);
      if (record.type === 'product' && record.normalizedTitle === qnorm) return 100;
      if (record.type === 'product' && qnorm.length >= 3 && record.normalizedTitle.indexOf(qnorm) !== -1) return 90;
      var base = expanded.base.filter(function (t) { return !isStopword(t); });
      if (!base.length) return 0;
      var score = 0;
      var title = record.normalizedTitle;
      var text = record.normalizedText;
      var allTokens = record.titleTokens.concat(record.textTokens);
      var phrase = normalize(query);
      var matchedTerms = 0;
      if (phrase.length >= 2 && title === phrase) score += 100;
      /* Moins de 4 caractères : mot entier seulement (« ram » ne doit pas remonter « programme »). */
      var inside = phrase.length >= 4 ? function (hay) { return hay.indexOf(phrase) !== -1; }
        : function (hay) { return new RegExp("(^| )" + phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "( |$)").test(hay); };
      if (phrase.length >= 2 && inside(title)) score += 55;
      if (phrase.length >= 2 && inside(text)) score += 22;
      base.forEach(function (term) {
        var titleMatch = tokenMatches(term, record.titleTokens, title);
        var textMatch = tokenMatches(term, allTokens, text);
        if (titleMatch > 0 || textMatch > 0) matchedTerms += 1;
        score += titleMatch * 30;
        score += textMatch * 6;
        var synonyms = SEARCH_SYNONYMS[term] || [];
        synonyms.forEach(function (syn) {
          var synTokens = tokens(syn).filter(function (t) { return !isStopword(t); });
          if (synTokens.some(function (st) {
            var re = new RegExp("(^| )" + st.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "( |$)");
            return re.test(text);
          })) score += 4;
        });
      });
      // Exige qu'une part significative des termes saisis trouve un écho réel,
      // sinon une requête à plusieurs mots ne doit pas remonter sur un seul mot vague.
      var coverage = matchedTerms / base.length;
      if (base.length >= 2 && coverage < 0.5) score *= 0.25;
      if (record.type === "product") score += 3;
      if (record.brand && base.some(function (t) { return t.length >= 3 && normalize(record.brand).indexOf(t) !== -1; })) score += 26;
      return score;
    }

    /* Une lettre repliée par lettre (minuscule, sans accent) : les positions restent celles du texte d'origine. */
    function fold(text) {
      return text.split("").map(function (c) { return (c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() || c).charAt(0); }).join("");
    }
    function highlighted(text, terms, max) {
      var folded = fold(text), first = -1;
      terms.forEach(function (t) { var i = folded.indexOf(t); if (i !== -1 && (first === -1 || i < first)) first = i; });
      var start = 0;
      if (first > 70) { start = text.lastIndexOf(" ", first - 50) + 1; }
      var end = Math.min(text.length, start + max);
      if (end < text.length) { var sp = text.lastIndexOf(" ", end); if (sp > start) end = sp; }
      var part = text.slice(start, end), fpart = folded.slice(start, end);
      var frag = document.createDocumentFragment(), pos = 0;
      if (start > 0) frag.appendChild(document.createTextNode("… "));
      while (pos < part.length) {
        var next = -1, len = 0;
        terms.forEach(function (t) { var i = fpart.indexOf(t, pos); if (i !== -1 && (next === -1 || i < next || (i === next && t.length > len))) { next = i; len = t.length; } });
        if (next === -1) { frag.appendChild(document.createTextNode(part.slice(pos))); break; }
        if (next > pos) frag.appendChild(document.createTextNode(part.slice(pos, next)));
        var m = document.createElement("mark"); m.textContent = part.slice(next, next + len); frag.appendChild(m);
        pos = next + len;
      }
      if (end < text.length) frag.appendChild(document.createTextNode(" …"));
      return frag;
    }
    var searchIdle = searchResults ? searchResults.innerHTML : "";
    if (searchResults) searchResults.addEventListener("click", function (e) {
      var b = e.target.closest("[data-q]");
      if (!b || !searchInput) return;
      searchInput.value = b.getAttribute("data-q");
      searchInput.focus();
      loadIndex(); renderResults(searchInput.value);
    });

    function renderResults(query) {
      if (!searchResults) return;
      searchResults.innerHTML = "";
      var q = cleanText(query);
      if (!q) { searchResults.innerHTML = searchIdle; return; }
      if (!index.length) { searchResults.innerHTML = '<p class="search-empty">Chargement de l’index…</p>'; return; }
      var ranked = index.map(function (item) {
        return { item: item, score: scoreRecord(item, q) };
      }).filter(function (entry) { return entry.score >= 12; })
        .sort(function (a, b) { return b.score - a.score; });

      var unique = [];
      var seen = {};
      ranked.forEach(function (entry) {
        var key = entry.item.page + "|" + entry.item.title;
        if (!seen[key]) { seen[key] = true; unique.push(entry.item); }
      });
      var total = unique.length;
      unique = unique.slice(0, 12);

      if (!unique.length) {
        var terms = expandTerms(q).base;
        var suggestions = [];
        terms.forEach(function (term) {
          (SEARCH_SYNONYMS[term] || []).forEach(function (s) {
            if (suggestions.indexOf(s) === -1 && suggestions.length < 5) suggestions.push(s);
          });
        });
        var message = document.createElement("p");
        message.className = "search-empty";
        message.textContent = suggestions.length
          ? "Aucun résultat exact. Essayez : " + suggestions.join(", ") + "."
          : "Aucun résultat. Essayez un terme plus général ou une autre formulation.";
        searchResults.appendChild(message);
        searchResults.insertAdjacentHTML("beforeend", searchIdle);
        return;
      }

      var terms = expandTerms(q).base.filter(function (t) { return !isStopword(t); }).map(fold);
      var count = document.createElement("p");
      count.className = "search-count";
      count.textContent = total > 12 ? "Les 12 plus proches sur " + total + " résultats" : total + (total > 1 ? " résultats" : " résultat");
      searchResults.appendChild(count);
      unique.forEach(function (item) {
        var link = document.createElement("a");
        link.className = "search-result";
        link.href = item.url;
        var page = document.createElement("span");
        page.className = "search-result-page";
        page.textContent = item.page;
        var title = document.createElement("strong");
        title.className = "search-result-title";
        title.appendChild(highlighted(item.title, terms, 200));
        var excerpt = document.createElement("span");
        excerpt.className = "search-result-text";
        var head = item.title.replace(/…$/, "");
        var body = item.text.indexOf(head) === 0 ? item.text.slice(head.length).trim() : item.text;
        excerpt.appendChild(highlighted(body || item.text, terms, 170));
        link.appendChild(page); link.appendChild(title); link.appendChild(excerpt);
        link.addEventListener("click", function () { setSearch(false); });
        searchResults.appendChild(link);
      });
    }

    var searchDebounce = null;
    if (searchInput) searchInput.addEventListener("input", function () {
      var value = searchInput.value;
      window.clearTimeout(searchDebounce);
      searchDebounce = window.setTimeout(function () { renderResults(value); }, 90);
    });

  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initGuideTools, { once: true });
  else initGuideTools();
})();
