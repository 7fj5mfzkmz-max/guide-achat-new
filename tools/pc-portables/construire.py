import re
#!/usr/bin/env python3
"""Construit pc-portables.json et le lexique (affiché dans pc-portables.html#lexique) à partir de la liste éditable plus bas.

Les prix et fiches viennent de relevés publics d'octobre 2026 (Les Numériques,
JVTECH, FranceMetrics, fiches constructeur). Ce n'est pas un banc d'essai.
Un score est une compatibilité de profil, plafonnée à 9, jamais une note absolue.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]   # racine du dépôt
DATA = ROOT / "data"

# cpu_niveau : 1 entrée, 2 correct, 3 confort, 4 solide, 5 élevé, 6 très élevé, 7 station
# gpu_niveau : 0 intégré modeste, 2 iGPU solide, 4 RTX 5060, 5 RTX 5070, 7 RTX 5090
# classe_autonomie si les heures ne sont pas sourcées : arm, ultra, poly, gamer
# La liste des modèles est dans data/sources/pc-portables.csv : une ligne par modèle, éditable dans un tableur
# (LibreOffice, Excel, Google Sheets). Ce script la lit, la vérifie et produit data/pc-portables.json.
# Listes (forts, faibles, sources) : valeurs séparées par « | ». Booléens : oui / non. Case vide : donnée inconnue.
SOURCE_CSV = DATA / "sources" / "pc-portables.csv"
OBLIGATOIRES = ["id", "nom", "marque", "prix", "cpu", "cpu_n", "ram", "gpu", "gpu_n", "os", "classe", "note"]
ENTIERS = {"cpu_n", "gpu_n", "ram", "ssd", "hz", "nits"}
NOMBRES = {"prix", "diag", "poids", "heures", "batterie_wh"}
LISTES = {"forts", "faibles", "sources"}
BOOLEENS = {"chargeur_inclus"}
TOUJOURS = ["tech", "diag", "hz", "res", "nits", "poids", "heures", "hsrc", "ssd", "forts", "faibles", "sources"]
VALEURS = {
    "os": {"macos", "windows", "chromeos", "sans", "inconnu"},
    "classe": {"arm", "ultra", "poly", "gamer"},
    "hsrc": {"annoncee", "mesuree", "estimee"},
}
BORNES = {"cpu_n": (1, 7), "gpu_n": (0, 7), "prix": (50, 20000), "ram": (2, 256), "diag": (10, 19), "poids": (0.5, 6), "heures": (1, 40)}


def nombre(txt):
    """Nombre lu dans une case : « 1284 », « 13.6 » ou « 13,6 » (tableur français). None si illisible."""
    t = txt.strip().replace(" ", "").replace("\u202f", "")
    if "," in t and "." not in t:
        t = t.replace(",", ".")
    try:
        return float(t) if "." in t else int(t)
    except ValueError:
        return None


def lire_modeles(chemin=SOURCE_CSV):
    import csv
    texte = chemin.read_text(encoding="utf-8-sig")
    entete = texte.split("\n", 1)[0]
    sep = ";" if entete.count(";") > entete.count(",") else ","
    modeles, erreurs = [], []
    for n, row in enumerate(csv.DictReader(texte.splitlines(), delimiter=sep), start=2):
        if not any((v or "").strip() for v in row.values()):
            continue
        m = {}
        for champ, brut in row.items():
            if champ is None:
                erreurs.append(f"ligne {n} : trop de colonnes (séparateur ou guillemets)")
                continue
            v = (brut or "").strip()
            if not v:
                if champ in TOUJOURS:
                    m[champ] = [] if champ in LISTES else None
                continue
            if champ in LISTES:
                m[champ] = [x.strip() for x in v.split("|") if x.strip()]
            elif champ in BOOLEENS:
                if v.lower() not in ("oui", "non", "true", "false", "1", "0"):
                    erreurs.append(f"ligne {n} : « {champ} » vaut oui ou non, lu « {v} »")
                m[champ] = v.lower() in ("oui", "true", "1")
            elif champ in ENTIERS or champ in NOMBRES:
                x = nombre(v)
                if x is None:
                    erreurs.append(f"ligne {n} ({row.get('id') or '?'}) : « {champ} » doit être un nombre, lu « {v} »")
                    continue
                if champ in ENTIERS and isinstance(x, float):
                    erreurs.append(f"ligne {n} : « {champ} » doit être un nombre entier, lu « {v} »")
                m[champ] = x
            else:
                m[champ] = v
        for champ in OBLIGATOIRES:
            if m.get(champ) in (None, ""):
                erreurs.append(f"ligne {n} ({m.get('id', '?')}) : « {champ} » manquant")
        for champ, permis in VALEURS.items():
            if m.get(champ) is not None and m[champ] not in permis:
                erreurs.append(f"ligne {n} ({m.get('id', '?')}) : « {champ} » = « {m[champ]} », attendu : {', '.join(sorted(permis))}")
        for champ, (lo, hi) in BORNES.items():
            if isinstance(m.get(champ), (int, float)) and not lo <= m[champ] <= hi:
                erreurs.append(f"ligne {n} ({m.get('id', '?')}) : « {champ} » = {m[champ]} hors de [{lo} ; {hi}]")
        if "chargeur_inclus" in m and "batterie_wh" not in m:
            m["batterie_wh"] = None
        modeles.append(m)
    if erreurs:
        raise SystemExit("Catalogue PC à corriger (" + chemin.name + ") :\n  " + "\n  ".join(erreurs))
    return modeles


MODELS = lire_modeles()

WEIGHTS = {
    "etudiant": {"prix": 1.15, "autonomie": 0.8, "mobilite": 0.6, "memoire": 0.55, "performance": 0.35, "ecran": 0.25, "gaming": 0.05},
    "professionnel": {"performance": 0.9, "autonomie": 0.8, "memoire": 0.7, "ecran": 0.65, "mobilite": 0.55, "prix": 0.35, "gaming": 0.1},
    "gamer": {"gaming": 1.7, "performance": 0.55, "ecran": 0.35, "memoire": 0.3, "prix": 0.2, "autonomie": 0.1, "mobilite": 0.05},
    "createur": {"ecran": 1.0, "memoire": 0.9, "performance": 0.8, "gaming": 0.45, "autonomie": 0.35, "mobilite": 0.3, "prix": 0.2},
}


def cap(n):
    return max(1, min(9, int(round(n))))


def prix_score(prix):
    if prix <= 400:
        return 9
    if prix <= 600:
        return 8
    if prix <= 850:
        return 7
    if prix <= 1100:
        return 6
    if prix <= 1500:
        return 5
    if prix <= 2000:
        return 4
    if prix <= 3200:
        return 3
    return 2


def ecran_score(m):
    tech = m["tech"] or ""
    hz = m["hz"] or 0
    if tech == "Mini-LED":
        return 9
    if tech == "OLED" and (hz >= 120 or (m["res"] and "2880" in m["res"] or m["res"] == "3K")):
        return 9
    if tech == "OLED":
        return 8
    if tech == "IPS" and hz >= 144:
        return 7
    if tech == "IPS" and m["diag"] and m["diag"] <= 14:
        return 6
    if tech == "IPS":
        return 5
    return 5


def mobilite_score(poids):
    if poids is None:
        return None
    if poids <= 1.25:
        return 9
    if poids <= 1.4:
        return 8
    if poids <= 1.6:
        return 7
    if poids <= 1.85:
        return 6
    if poids <= 2.15:
        return 5
    if poids <= 2.5:
        return 4
    return 3


def autonomie_score(m):
    h = m["heures"]
    if h:
        if h < 8:
            return 4
        if h < 12:
            return 6
        if h < 16:
            return 7
        if h < 20:
            return 8
        return 9
    return {"arm": 8, "ultra": 7, "poly": 6, "gamer": 4}[m["classe"]]


def memoire_score(ram, ssd):
    base = 3 if ram <= 8 else 6 if ram <= 16 else 7 if ram <= 24 else 8 if ram < 48 else 9
    if ssd is None:
        pass  # stockage non documenté : ni bonus ni malus, la fiche reste honnête
    elif ssd <= 256:
        base -= 1
    elif ssd >= 2048:
        base += 1
    elif ssd >= 1024:
        base += 0.5
    return cap(base)


def perf_score(cpu_n):
    return {1: 3, 2: 4, 3: 5, 4: 6, 5: 7, 6: 8, 7: 9}[cpu_n]


def game_score(gpu_n, cpu_n):
    base = {0: 3, 2: 5, 3: 6, 4: 7, 5: 8, 7: 9}[gpu_n]
    if gpu_n >= 4:
        return base
    return cap(base * 0.8 + perf_score(cpu_n) * 0.2)


def profile_scores(scores, os_name):
    out = {}
    for pid, weights in WEIGHTS.items():
        total = 0
        weight = 0
        for key, w in weights.items():
            total += scores[key] * w
            weight += w
        value = cap(total / weight)
        if os_name == "chromeos":
            if pid == "gamer":
                value = min(value, 3)
            elif pid == "createur":
                value = min(value, 4)
            elif pid == "professionnel":
                value = min(value, 6)
        if os_name == "sans" and pid == "etudiant":
            value = max(1, value - 1)
        if pid == "gamer" and scores["gaming"] < 7:
            value = min(value, 6)
        out[pid] = value
    return out


def fmt_go(n):
    if n is None:
        return "non documenté"
    if n >= 1024 and n % 1024 == 0:
        to = n // 1024
        return f"{to} To" if to > 1 else "1 To"
    return f"{n} Go"


def fmt_diag(d):
    if d is None:
        return None
    s = f"{d:.1f}".replace(".", ",")
    if s.endswith(",0"):
        s = s[:-2]
    return s


def ecran_text(m):
    bits = []
    if m["diag"]:
        bits.append(fmt_diag(m["diag"]) + "\"")
    if m["tech"]:
        bits.append(m["tech"])
    if m["res"]:
        bits.append(m["res"])
    if m["hz"]:
        bits.append(f"{m['hz']} Hz")
    if m["nits"]:
        bits.append(f"{m['nits']} nits")
    return ", ".join(bits) if bits else "À lire sur la fiche marchand"


def auto_text(m):
    if m["heures"] and m["hsrc"] == "mesuree":
        return f"{str(m['heures']).replace('.', ',')} h mesurées en test, pas une annonce marketing"
    if m["heures"] and m["hsrc"] == "annoncee":
        return f"jusqu’à {str(m['heures']).replace('.', ',')} h annoncées (vidéo ou constructeur)"
    return "non chiffrée dans le relevé"


def idealo(nom):
    from urllib.parse import quote_plus
    return "https://www.idealo.fr/prechcat.html?q=" + quote_plus(nom)


def build_product(m):
    scores = {
        "performance": perf_score(m["cpu_n"]),
        "autonomie": autonomie_score(m),
        "ecran": ecran_score(m),
        "prix": prix_score(m["prix"]),
        "gaming": game_score(m["gpu_n"], m["cpu_n"]),
        "mobilite": mobilite_score(m["poids"]) or 5,
        "memoire": memoire_score(m["ram"], m["ssd"]),
    }
    provenance = {
        "sources": m["sources"],
        "autonomie": m.get("prov_autonomie") or (m["hsrc"] or "estimation_de_categorie"),
        "prix": "indicatif_octobre_2026",
    }
    if m["poids"] is None:
        provenance["mobilite"] = "poids_absent_score_neutre_5"
    if not m["heures"]:
        provenance["autonomie_detail"] = m.get("prov_autonomie_detail") or "Pas d’heure sourcée : le score d’autonomie suit la catégorie (Arm, ultraportable, polyvalent, gamer), à remplacer par une mesure."
    os_label = {"macos": "macOS", "windows": "Windows 11", "chromeos": "ChromeOS", "sans": "souvent vendu sans Windows", "inconnu": "non précisé dans le relevé"}[m["os"]]
    return {
        "id": m["id"],
        "nom": m["nom"],
        "marque": m["marque"],
        "prix_indicatif": m["prix"],
        "prix_note": m["note"],
        "caracteristiques": {
            "processeur": m.get("cpu_detail") or m["cpu"],
            "ram": m.get("ram_detail") or f"{m['ram']} Go",
            "stockage": m.get("ssd_detail") or ((fmt_go(m["ssd"]) + (" UFS" if m["id"] == "chromebook-plus-14" else " SSD")) if m["ssd"] is not None else "non documenté"),
            "ecran": m.get("ecran_detail") or ecran_text(m),
            "gpu": m["gpu"],
            "poids": f"{str(m['poids']).replace('.', ',')} kg" if m["poids"] else "non cité dans le relevé",
            "autonomie": m.get("autonomie_detail") or auto_text(m),
            "os": m.get("os_detail") or os_label,
            **({"chargeur": "Inclus", "batterie": str(m["batterie_wh"]).replace(".", ",") + " Wh" if m["batterie_wh"] is not None else "capacité non relevée"} if "chargeur_inclus" in m else {}),
        },
        "points_forts": m["forts"],
        "points_faibles": m["faibles"],
        "profil_adapte": sorted(profile_scores(scores, m["os"]), key=lambda k: -profile_scores(scores, m["os"])[k])[:2],
        "scores": scores,
        "idealo_url": idealo(m["nom"]),
        "fabricant_url": m.get("fabricant_url"),
        "date_verification": m.get("date_verification", "2026-10"),
        "profil_scores": profile_scores(scores, m["os"]),
        "compatibilite": {
            "ecran": {
                "technologie": m["tech"],
                "diagonale_pouces": m["diag"],
                "frequence_max_hz": m["hz"],
                "definition": m["res"],
                "luminosite_nits": m["nits"],
            },
            "performance": {
                "cpu": m["cpu"],
                "niveau": m["cpu_n"],
                "ram_go": m["ram"],
                "stockage_go": m["ssd"],
            },
            "graphique": {
                "gpu": m["gpu"],
                "niveau": m["gpu_n"],
                "dedie": m["gpu_n"] >= 3,
            },
            "batterie": {
                "autonomie_heures": m["heures"],
                "autonomie_source": m["hsrc"],
            },
            "mobilite": {"poids_kg": m["poids"]},
        },
        "os": m["os"],
        "ready_for_recommendation": True,
        **({"marchand_url": m["marchand_url"], "chargeur_inclus": m["chargeur_inclus"]} if "marchand_url" in m else {}),
        "spec_provenance": provenance,
    }


LEXIQUE = [
    {
        "id": "ecran",
        "titre": "Écran",
        "entrees": [
            {
                "id": "oled-ips",
                "terme": "OLED et IPS",
                "voir": "Sur un OLED, le noir d’une lettre est vraiment éteint. Sur un IPS, le noir tire vers le gris, surtout dans le noir complet.",
                "change": "L’OLED est plus agréable pour les films et le mode sombre. L’IPS mat fatigue souvent moins en open space, et il n’a pas de marquage si une barre de tâches reste affichée des heures.",
                "fiche": "Le mot OLED ou IPS est le premier. Ensuite : brillant ou antireflet, et les nits. Un OLED à 300 nits reste fade près d’une fenêtre.",
                "priorite": "Oui si vous montez, regardez des films ou travaillez longtemps. Non si le budget doit d’abord payer 16 Go de mémoire.",
                "definition": "L’OLED allume chaque pixel seul. L’IPS est un LCD : une lampe éclaire toute la dalle, les cristaux liquides la masquent.",
                "fonctionne": "Éteindre un pixel donne un contraste fort. Le rétroéclairage d’un IPS ne s’éteint pas localement, sauf mini-LED.",
                "ne_dit_pas": "OLED n’est pas une promesse de luminosité, ni de fidélité des couleurs, ni de 120 Hz.",
                "comparer": "Mettez côte à côte la techno, les nits, mat ou brillant, et la fréquence. Ignorez « superbe dalle » sans ces trois lignes.",
            },
            {
                "id": "hz-pc",
                "terme": "Hertz de l’écran",
                "voir": "Déplacez une fenêtre vite. À 60 Hz le mouvement saccade un peu. À 120 Hz et plus, il file.",
                "change": "En jeu, 144 ou 240 Hz servent si la carte tient ce rythme. En bureautique, passer de 60 à 120 est visible, au-delà beaucoup moins.",
                "fiche": "Cherchez 60, 90, 120, 144 ou 240 Hz à côté de la diagonale. Un 240 Hz en Full HD peut être moins net qu’un 120 Hz en QHD.",
                "priorite": "Prioritaire pour jouer. Secondaire pour écrire.",
                "definition": "Le hertz est le nombre d’images différentes que la dalle peut afficher en une seconde.",
                "fonctionne": "La dalle ne crée pas les images. Si le jeu tourne à 50 images/s, un écran 240 Hz ne les invente pas.",
                "ne_dit_pas": "Un grand nombre ne dit pas si l’image est lumineuse, ni si le temps de réponse est vraiment bas.",
                "comparer": "Pour un PC gamer, lisez Hz et définition ensemble, puis la carte graphique. Pour un ultraportable, 60 Hz OLED vaut souvent mieux qu’un 120 Hz terne.",
            },
            {
                "id": "definition",
                "terme": "Full HD, QHD, 3K",
                "voir": "En Full HD (1920 × 1080, ou 1920 × 1200), le texte est un peu plus grossier sur un 16 pouces. En QHD ou 2,8K, il est plus fin.",
                "change": "Plus de pixels fatiguent moins les yeux de près et aident le montage. Ils demandent aussi plus à la carte graphique en jeu.",
                "fiche": "La définition est une paire de nombres, pas le mot HD. 1920 × 1200 est du WUXGA, pas du 4K. 2880 × 1800 est un 3K / 2,8K.",
                "priorite": "Oui au-dessus de 15 pouces. Sur un 13 pouces, le Full HD reste lisible.",
                "definition": "La définition compte les pixels en largeur et en hauteur. La densité (ppp) dit s’ils sont serrés.",
                "fonctionne": "Le système agrandit l’interface. Un 3K réglé à 150 % n’affiche pas plus de colonnes Excel qu’un Full HD à 100 %, il les dessine plus nettement.",
                "ne_dit_pas": "4K sur un 14 pouces n’ajoute presque rien au quotidien et coûte de la batterie.",
                "comparer": "Regardez définition + diagonale. Un 18 pouces en 2560 × 1600 est cohérent. Un 16 pouces en 1920 × 1080 est juste.",
            },
            {
                "id": "nits",
                "terme": "Nits, brillant et mat",
                "voir": "Dehors ou face à une baie vitrée, une dalle à 300 nits devient un miroir. Vers 500 nits, le texte reste lisible.",
                "change": "Les nits mesurent la luminosité. Le traitement mat diffuse les reflets. Une dalle brillante a plus de pep mais renvoie les lampes.",
                "fiche": "Méfiez-vous du pic HDR tenu une seconde. Le chiffre utile est la luminosité soutenue, souvent 300, 400 ou 500 nits.",
                "priorite": "Oui si vous bougez, ou si l’écran est brillant. Moins si le PC reste dans une pièce tamisée.",
                "definition": "Un nit est une candela par mètre carré. C’est une luminosité, pas une qualité d’image.",
                "fonctionne": "HDR a besoin d’un pic élevé et d’un noir profond. Un IPS à 300 nits affiche un logo HDR sans pouvoir le tenir.",
                "ne_dit_pas": "1 600 nits sur un MacBook Pro est un pic mini-LED, pas la luminosité de toute la page blanche.",
                "comparer": "Notez nits soutenus, mat ou brillant, et OLED ou IPS. Les trois ensemble.",
            },
            {
                "id": "couleur",
                "terme": "sRGB et DCI-P3",
                "voir": "Deux photos du même fichier n’ont pas le même rouge si une dalle est étroite et l’autre large.",
                "change": "sRGB suffit pour le web et Office. DCI-P3, plus large, sert au montage et à l’impression si l’écran est calibré.",
                "fiche": "100 % sRGB est le plancher correct. 100 % DCI-P3 est le cran créatif. « couleurs vives » sans pourcentage ne veut rien dire.",
                "priorite": "Oui pour la photo et la vidéo. Non pour les cours et les mails.",
                "definition": "Ce sont des espaces : la taille de la palette que la dalle peut afficher.",
                "fonctionne": "Couvrir une palette ne veut pas dire être juste. Sans calibration, un 100 % DCI-P3 peut être trop saturé.",
                "ne_dit_pas": "Le pourcentage marketing est parfois un pic, pas une moyenne mesurée.",
                "comparer": "Demandez sRGB ou DCI-P3, et si possible un delta E publié par un test, pas par la boîte.",
            },
        ],
    },
    {
        "id": "performances",
        "titre": "Performances",
        "entrees": [
            {
                "id": "processeur",
                "terme": "Le processeur",
                "voir": "Vous le voyez quand dix onglets, un appel vidéo et un tableur sont ouverts en même temps, ou quand un export rame.",
                "change": "Intel Core Ultra, AMD Ryzen AI, Apple M et Snapdragon X ne se classent pas par leur numéro marketing. La lettre compte : U économise, H et HX poussent et chauffent.",
                "fiche": "Notez le nom complet, par exemple Core Ultra 7 256V ou Ryzen AI 7 350 ou M5. « Core i7 » seul mélange cinq années.",
                "priorite": "Oui. C’est le premier critère après l’usage réel.",
                "definition": "Le processeur exécute les logiciels. Le NPU à côté accélère certains calculs d’IA, pas Word.",
                "fonctionne": "Plus de cœurs aident le montage et la compilation. Un cœur rapide aide la réactivité. Les deux ne sont pas le même besoin.",
                "ne_dit_pas": "Un Ultra 9 dans un châssis fin peut être bridé par la chaleur. Le nom ne dit pas la puissance tenue.",
                "comparer": "Comparez des tests du même portable, pas le seul badge. Et séparez toujours le processeur de la carte graphique.",
            },
            {
                "id": "ram",
                "terme": "Mémoire vive : 8, 16, 32 Go",
                "voir": "À 8 Go, le portable écrit sur le SSD dès que Chrome et Teams sont ouverts. L’interface accroche.",
                "change": "16 Go est le plancher en 2026 pour Windows et pour un Mac utilisé vraiment. 32 Go sert au montage, aux machines virtuelles, aux gros fichiers. 48 Go et plus, c’est un métier.",
                "fiche": "Lisez « soudée » ou « un emplacement libre ». Soudée : vous ne rajouterez rien. DDR5 en barrette : vous pourrez.",
                "priorite": "Oui, avant le disque et avant l’écran si vous hésitez.",
                "definition": "La RAM est le plan de travail. Le SSD est l’armoire. Remplir le plan de travail oblige à tout ranger sans cesse.",
                "fonctionne": "Sur Apple, la mémoire est unifiée : processeur et graphique la partagent. 8 Go sur le MacBook Neo sont donc partagés, pas réservés au système.",
                "ne_dit_pas": "32 Go ne rendent pas un vieux processeur rapide. Ils évitent seulement qu’il étouffe.",
                "comparer": "Écartez 8 Go sur Windows. Sur Mac, 8 Go ne conviennent qu’au Neo pour un usage léger, pas au montage.",
            },
            {
                "id": "stockage",
                "terme": "SSD, eMMC, UFS",
                "voir": "Le portable démarre vite avec un SSD. Un petit stockage se voit le jour où un jeu ou un rush vidéo ne rentre plus.",
                "change": "512 Go est le confort. 256 Go oblige à trier. 1 To devient utile avec les jeux ou la vidéo. eMMC et UFS, sur certains Chromebook, sont plus lents qu’un SSD NVMe.",
                "fiche": "Cherchez SSD ou NVMe, et la capacité. « 1 To » peut être en option, pas dans le prix affiché.",
                "priorite": "Oui si vous gardez les fichiers en local. Moins si tout est en ligne et que le réseau suit.",
                "definition": "Le stockage garde les fichiers éteints. Ce n’est pas de la mémoire vive.",
                "fonctionne": "Un second emplacement M.2 permet d’ajouter un SSD. Beaucoup d’ultraportables n’en ont qu’un, parfois soudé.",
                "ne_dit_pas": "La capacité ne dit pas le débit. Un petit SSD rapide vaut mieux qu’un gros eMMC pour ouvrir un projet.",
                "comparer": "Prix pour 512 Go minimum en Windows, 256 Go seulement si vous savez pourquoi. Vérifiez l’emplacement libre.",
            },
            {
                "id": "gpu",
                "terme": "Carte graphique et watts",
                "voir": "Un jeu récent saccade, ou un export 3D dure une éternité, quand il n’y a pas de carte dédiée ou qu’elle est bridée.",
                "change": "RTX 5060 : jeu en 1080p élevé. RTX 5070 : cran au-dessus, surtout en QHD. RTX 5090 portable : remplacement de tour, si les watts suivent. 100 W et 175 W ne sont pas la même carte, même nom.",
                "fiche": "Notez le nom exact et le TGP en watts. Sans watts, deux RTX 5070 ne se valent pas.",
                "priorite": "Oui pour jouer ou pour la 3D. Non pour Office, le web et la visio.",
                "definition": "La carte dédiée a sa mémoire. L’iGPU emprunte la RAM et chauffe moins.",
                "fonctionne": "Le processeur prépare l’image, la carte la dessine. Un i5 avec une bonne RTX joue mieux qu’un i9 sans carte.",
                "ne_dit_pas": "« RTX » sans numéro, ou un numéro sans watts, ne suffit pas à classer.",
                "comparer": "Même puce, même watts, même définition d’écran. Le reste est du marketing.",
            },
            {
                "id": "igpu",
                "terme": "Graphique intégré",
                "voir": "L’ordinateur reste fin, silencieux, et tient la journée. Les jeux lourds et Blender non.",
                "change": "Apple M, Arc B390, Radeon 880M/890M et Adreno des Snapdragon X dépassent largement l’UHD d’un ancien Intel. Ils tiennent le montage 1080p et les jeux légers.",
                "fiche": "Si la ligne carte graphique répète le nom du processeur, ou dit Intel Arc / Radeon / Apple, c’est intégré.",
                "priorite": "Comprenez-le pour ne pas payer un PC gamer dont vous n’avez pas besoin, ni l’inverse.",
                "definition": "Le graphique intégré est dans la même puce que le processeur.",
                "fonctionne": "Il partage la RAM. 16 Go deviennent 12 Go utiles si le graphique en prend.",
                "ne_dit_pas": "Intégré n’est pas nul. Dédié n’est pas obligatoire pour Lightroom.",
                "comparer": "Pour la création légère, un M5 ou un Arc récent suffit. Pour le jeu AAA, il faut une RTX et ses watts.",
            },
        ],
    },
    {
        "id": "mobilite",
        "titre": "Mobilité",
        "entrees": [
            {
                "id": "autonomie",
                "terme": "Wh et heures annoncées",
                "voir": "La journée de cours se joue à la prise ou non. Le chiffre « jusqu’à 22 h » est presque toujours une lecture vidéo, luminosité basse.",
                "change": "Les wattheures (Wh) sont la taille du réservoir. Les heures dépendent de l’écran, de la luminosité et du logiciel. OLED et jeu vident plus vite.",
                "fiche": "Préférez les Wh quand ils existent (36,5 Wh sur le MacBook Neo, souvent 60 à 80 Wh sur un 14–16 pouces, 99 Wh max en avion). Traitez les heures comme un plafond.",
                "priorite": "Oui dès que le chargeur ne peut pas suivre.",
                "definition": "Wh = capacité. Heures = résultat d’un scénario, pas une propriété de la batterie.",
                "fonctionne": "Une grosse batterie dans un PC gamer n’offre pas une journée de jeu. Elle offre un trajet.",
                "ne_dit_pas": "Deux annonces « 18 h » ne sont pas comparables si l’une est de la vidéo et l’autre du web.",
                "comparer": "Dans ce catalogue, chaque fiche dit si l’heure est annoncée, mesurée, ou absente. N’inventez pas la troisième.",
            },
            {
                "id": "poids",
                "terme": "Poids",
                "voir": "Sous 1,3 kg, on l’oublie dans le sac. Vers 1,6 kg, on le sent. Au-delà de 2,2 kg, c’est un poste fixe qu’on déplace parfois.",
                "change": "Le poids publié oublie souvent le chargeur. Un 65 W compact change la donne. Un chargeur de PC gamer pèse plusieurs centaines de grammes.",
                "fiche": "Le poids est en kilogrammes, châssis seul. Ajoutez le chargeur de tête.",
                "priorite": "Oui si vous marchez. Non si le PC reste sur un bureau.",
                "definition": "C’est une masse, pas une qualité de fabrication.",
                "fonctionne": "Un 16 pouces léger (Zenbook A16 à 1,2 kg) sacrifie parfois les ports et la réparation. Un 16 pouces à 2,7 kg assume les watts.",
                "ne_dit_pas": "Léger n’est pas fragile, lourd n’est pas solide. Regardez le matériau à part.",
                "comparer": "Même diagonale, puis le poids, puis les ports. Un 13 pouces à 1,5 kg n’a pas d’excuse.",
            },
        ],
    },
    {
        "id": "usage",
        "titre": "Usage",
        "entrees": [
            {
                "id": "os",
                "terme": "Windows, macOS, ChromeOS",
                "voir": "Le logiciel dont vous avez besoin s’installe, ou il s’ouvre dans le navigateur, ou il ne s’installe pas.",
                "change": "Windows fait tout, y compris le jeu. macOS tient longtemps et verrouille la réparation. ChromeOS suffit aux cours en ligne et bloque la plupart des logiciels lourds. Windows sur Arm (Snapdragon) exige encore de vérifier les applications.",
                "fiche": "La ligne système. « Sans OS » veut dire ajouter Windows, environ 100 à 150 €, ou une licence déjà possédée.",
                "priorite": "Oui avant le processeur si un logiciel de cours ou de métier est imposé.",
                "definition": "Le système est la couche sur laquelle les applications tournent.",
                "fonctionne": "ChromeOS peut faire tourner certaines applis Linux ou Android. Ce n’est pas un Windows de secours.",
                "ne_dit_pas": "Un Snapdragon récent n’est pas un Intel. Le nom Windows 11 ne garantit pas chaque jeu ou chaque driver.",
                "comparer": "Listez deux logiciels obligatoires. S’ils n’existent que sur Windows x86, écartez ChromeOS et vérifiez Arm.",
            },
            {
                "id": "npu",
                "terme": "NPU, Copilot+ et TOPS",
                "voir": "Pour l’instant : flou d’arrière-plan, sous-titres, génération d’images locales. Pas un ordinateur plus rapide dans Excel.",
                "change": "40 TOPS est le seuil marketing Copilot+. Un NPU sert aux fonctions d’IA locales. Il ne remplace ni la RAM ni la carte graphique.",
                "fiche": "NPU, TOPS, ou « PC Copilot+ ». Sans ces mots, l’IA se fait dans le cloud, avec un compte et du réseau.",
                "priorite": "Non, sauf besoin précis. Ne payez pas un surcoût seulement pour le badge.",
                "definition": "Le NPU est un bloc de la puce spécialisé dans certains calculs d’inférence.",
                "fonctionne": "Il est efficace sur des modèles prévus pour lui. Un export Premiere continue de dépendre du CPU et du GPU.",
                "ne_dit_pas": "Plus de TOPS n’est pas une note globale du portable.",
                "comparer": "Ignorez le badge tant que 16 Go, l’écran et le poids ne sont pas réglés.",
            },
            {
                "id": "ports",
                "terme": "Ports",
                "voir": "Il manque une prise HDMI le jour de la soutenance, ou un USB-A pour la clé qu’on vous tend.",
                "change": "Deux USB-C dont un seul vraiment rapide, c’est courant sur les fins. HDMI et USB-A évitent l’adaptateur. Le chargeur USB-C partagé avec le téléphone est un vrai plus.",
                "fiche": "Comptez les ports, pas l’adjectif « connectique complète ». USB 2 sur un des ports du MacBook Neo n’est pas un Thunderbolt.",
                "priorite": "Oui si vous branchez un écran ou une clé chaque semaine.",
                "definition": "Le port est le tuyau. Sa version (USB 2, 10 Gbit/s, Thunderbolt, HDMI 2.1) dit le débit et l’image.",
                "fonctionne": "Un seul port peut servir à charger et à l’écran. Il n’en reste alors plus pour la souris, sauf hub.",
                "ne_dit_pas": "USB-C n’implique pas le même débit ni la charge.",
                "comparer": "Listez ce que vous branchez vraiment. Ajoutez le prix d’un hub si la fiche est trop nue.",
            },
        ],
    },
]


AUDIT = [
    {
        "id": "ecran",
        "titre": "Écran",
        "pourquoi": "La techno, la fréquence et la taille se voient tout de suite. Le nombre de pouces ne dit pas si l’image est belle.",
        "criteres": ["technologie", "frequence_max_hz", "diagonale_pouces"],
    },
    {
        "id": "memoire",
        "titre": "Mémoire et stockage",
        "pourquoi": "8 Go se sentent au quotidien. 256 Go se sentent au bout d’un an. Les deux se lisent avant le processeur.",
        "criteres": ["ram_go", "stockage_go"],
    },
    {
        "id": "processeur",
        "titre": "Processeur",
        "pourquoi": "Le niveau résume la famille, pas une note de test. Le nom exact reste dans la fiche.",
        "criteres": ["niveau"],
    },
    {
        "id": "graphique",
        "titre": "Graphique",
        "pourquoi": "C’est le critère qui remplace la photo des smartphones. Intégré ou RTX, puis les watts quand on les a.",
        "criteres": ["niveau", "dedie"],
    },
    {
        "id": "mobilite",
        "titre": "Mobilité",
        "pourquoi": "Poids et heures. Une heure annoncée n’est pas une heure mesurée : le champ autonomie_source le dit.",
        "criteres": ["poids_kg", "autonomie_heures"],
    },
]


def main():
    ids = [m["id"] for m in MODELS]
    if len(ids) != len(set(ids)):
        raise SystemExit(f"ids uniques requis, obtenu {len(ids)} / {len(set(ids))}")
    produits = [build_product(m) for m in MODELS]
    catalogue = {
        "categorie": "pc-portables",
        "produits": produits,
        "profils": {
            "etudiant": {
                "titre": "Étudier",
                "ligne": "Cours, transports, budget. Le prix, l’autonomie et le poids passent avant la carte graphique.",
                "surveiller": "16 Go si possible, poids, vrai prix avec Windows.",
            },
            "professionnel": {
                "titre": "Travailler",
                "ligne": "Journée de mails, tableur et visio, parfois hors bureau. Réactivité, écran lisible, batterie.",
                "surveiller": "16 Go minimum, écran, ports, autonomie qui n’est pas seulement une annonce vidéo.",
            },
            "gamer": {
                "titre": "Jouer",
                "ligne": "La carte et ses watts décident. Le processeur et l’écran suivent. Le poids passe après.",
                "surveiller": "GPU, TGP, Hz, 16 Go vraiment justes, 32 Go plus confortables.",
            },
            "createur": {
                "titre": "Créer",
                "ligne": "Photo, montage, maquette. L’écran et la mémoire remplacent le capteur photo des smartphones.",
                "surveiller": "OLED ou mini-LED, 32 Go dès que les fichiers grossissent, GPU si la 3D entre dans le métier.",
            },
        },
        "poids_des_profils": WEIGHTS,
        "audit_familles": AUDIT,
        "catalogue_meta": {
            "derniere_verification": max(m.get("date_verification", "2026-10") for m in MODELS),
            "detail_verification": "Ajout le 23 octobre 2026 de 11 références LDLC sous 2 600 €, chargeur inclus confirmé. Quatre références sans chargeur exclues de la sélection initiale. Les 60 fiches antérieures conservent leurs relevés et leurs caractéristiques.",
            "count": len(produits),
            "note": "Les scores classent une compatibilité avec un profil. Ils sont plafonnés à 9. Ce ne sont pas des notes de laboratoire.",
            "sources": ["LDLC (références exactes, 23 octobre 2026)", "Les Numériques", "JVTECH", "FranceMetrics", "Que Choisir", "fiches Apple, Asus et HP", "Clubic", "Materiel.net", "Boulanger", "leDénicheur", "Grosbill", "Ratake", "idealo", "frandroid", "Tom's Hardware", "Futura", "La Voix du Nord", "fiches Lenovo, Dell, Samsung et Honor"],
            "scoring": {
                "max": 9,
                "min": 1,
                "principe": "performance vient du niveau CPU, gaming du niveau GPU, prix du prix indicatif, écran de la techno, mobilité du poids, autonomie des heures sourcées ou à défaut de la catégorie. Le détail est dans construire.py.",
                "createur": "Le profil créateur remplace le profil photographe des smartphones : un portable n’a pas de capteur, il a un écran et une mémoire.",
            },
            "note_fiabilite": "Chaque fiche a ses sources et dit si l’autonomie est annoncée, mesurée ou seulement estimée par catégorie. Les prix bougent. Les configurations (8/256 contre 16/512) changent le produit.",
        },
        "meta": {"prix_releves": "11 nouvelles références LDLC relevées le 23 octobre 2026 ; les 60 fiches antérieures conservent leur relevé d'origine (sept.-oct. 2026)"},
    }
    (DATA / "pc-portables.json").write_text(json.dumps(catalogue, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (DATA / "lexique-pc-portables.json").write_text(json.dumps({"categorie": "pc-portables", "sections": LEXIQUE}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(produits)} modèles")


if __name__ == "__main__":
    main()

