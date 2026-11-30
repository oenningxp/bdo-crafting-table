"""Grind spots from bdolytics (tools/bdolytics-grind.json: name, AP/DP, monsters, items that drop),
added to public/game.json as "grind" plus "gs" (spot indexes) on each dropped item.
bdolytics stores map points as (x, -z). Run after prep_game.py:  python3 tools/prep_grind.py
"""
import json, os

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = os.path.join(root, "tools", "bdolytics-grind.json")
gp = os.path.join(root, "public", "game.json")
g = json.load(open(gp, encoding="utf-8"))
for v in g["items"].values():
    v.pop("gs", None)
spots, linked = [], 0
if os.path.exists(src):
    for s in json.load(open(src))["spots"]:
        i = len(spots)
        spots.append({"n": s["n"], "ap": s["ap"], "dp": s["dp"], "apl": s["apl"], "x": s["c"][0], "z": -s["c"][1],
                      "m": list(dict.fromkeys(s["m"]))[:12]})
        for gid in dict.fromkeys(s["i"]):
            it = g["items"].get(str(gid))
            if it is not None:
                it.setdefault("gs", []).append(i)
                linked += 1
g["grind"] = spots

# ---- garmoth.com Grind Tracker: community items/hour per spot (tools/garmoth-grind.json) ----
import re
gsrc = os.path.join(root, "tools", "garmoth-grind.json")
REG = {"BALE": "Balenos", "SERE": "Serendia", "CALP": "Calpheon", "MEDI": "Mediah", "VALE": "Valencia",
       "KAMA": "Kamasylvia", "DRIE": "Drieghan", "ODYL": "O'dyllita", "SNOW": "Mountain of Eternal Winter",
       "ULUK": "Ulukita", "LAND": "Land of the Morning Light", "OUTE": "Outer Edania", "INNE": "Inner Edania"}
ALIAS = {"altar imp habitat": "altar imps", "swamp fogan habitat": "swamp fogans", "swamp naga habitat": "swamp nagas",
         "gahaz bandit's lair": "gahaz bandits' lair", "vessel of inquisition pillars": "vessel of inquisition",
         "darkseeker's retreat": "darkseekers' retreat", "unlucky golden pig cave": "golden pig cave",
         "nymphamare castle": "nymphamaré castle", "zephyrus castle": "zephyros castle",
         "gyfin rhasia underground": "gyfin rhasia temple (underground)", "dark energy floodlands": "dark energy floodlands"}
def key(n):
    n = re.sub(r"^lv\. ?\d+ ", "", n.lower().strip())
    n = re.sub(r"\[.*?\]", "", n).strip()
    return ALIAS.get(n, n)
def words(n):
    return " ".join(sorted(re.sub(r"[^a-z0-9 ]", " ", re.sub(r"\(old\)", "old", n.lower())).split()))
gg = None
if os.path.exists(gsrc):
    G = json.load(open(gsrc, encoding="utf-8"))
    bl = {}
    for i, s in enumerate(spots):
        k = key(s["n"]); bl.setdefault(k, []).append(i)
        bl.setdefault(re.sub(r"\s*\(.*?\)", "", k).strip(), []).append(i)
    regw = {words(k): v for k, v in G["reg"].items()}
    REGFIX = {"Sycraia Ruins Lower Zone": "BALE", "Sycraia Ruins Upper Zone": "BALE", "Hermesia Inner Castle": "INNE",
              "Winter Tree Fossil (280)": "SNOW", "Gyfin Rhasia Underground": "KAMA", "Forest Ronaros Area": "KAMA",
              "Gyfin Rhasia Temple": "KAMA", "Mirumok Ruins": "KAMA", "Zephyrus Castle": "OUTE"}
    pic_path = os.path.join(root, "tools", "grind-pictures.json")
    PIC = json.load(open(pic_path)) if os.path.exists(pic_path) else {}
    gap_path = os.path.join(root, "tools", "garmoth-ap.json")
    GAP = json.load(open(gap_path)) if os.path.exists(gap_path) else {}
    out, names, nb = [], {}, 0
    for sid, n, mins, ses, cat, note, hi, top, drops in G["sp"]:
        if cat == "Dead":
            continue  # garmoth marks these as no longer grindable
        dk = "dehkia" in n.lower(); k = key(n)
        cand = bl.get(k) or bl.get(re.sub(r"\s*\(.*?\)", "", k).strip()) or []
        loose = 0
        if cand:
            pick = [i for i in cand if ("dehkia" in spots[i]["n"].lower()) == dk]
            loose = int(not pick or k not in bl)
            b = (pick or cand)[0]; nb += 1
        else:
            b = -1
        reg = REGFIX.get(n) or regw.get(words(n)) or regw.get(words(re.sub(r"\((.*?)\)", "", n))) or ""
        if not reg:
            for rk, rv in G["reg"].items():
                if words(re.sub(r"\(.*?\)|\[.*?\]", "", rk)) == words(re.sub(r"\(.*?\)|\[.*?\]", "", n)):
                    reg = rv; break
        d = []
        for mk, sk, rate, trash, price in drops:
            if rate <= 0: continue
            d.append([mk, rate, trash, price])
            if str(mk) not in g["items"]:
                nm = G["names"].get(f"{mk}_{sk}")
                if nm: names[str(mk)] = [nm[0], nm[1]]
        gap = GAP.get(str(sid))
        ap = None
        if (b < 0 or loose) and gap and gap[1]:
            ap = {"ap": gap[0], "apl": gap[1], "dp": gap[2]}
        pic = PIC.get(str(sid))
        extra = {}
        if pic:
            extra["pic"] = pic[0]
            if b < 0 or loose:
                extra["pos"] = [pic[1], pic[2]]  # where the game's world map draws the zone
        out.append({**({"ap": ap} if ap else {}), **extra, "id": sid, "n": n, "r": REG.get(reg, ""), "c": cat, "nt": note, "h": round(mins / 60), "s": ses,
                    "t": [hi, top], "b": b, "lo": loose, "d": d})
    gg = {"from": G["s"], "to": G["e"], "spots": out, "names": names}
    noreg = [s["n"] for s in out if not s["r"]]
    print(f"garmoth: {len(out)} spots, {nb} matched to bdolytics, no region: {noreg}")
if gg:
    g["gg"] = gg
    # garmoth prices non-trash drops at Central Market prices: ask the market for them too
    # (some, like Ancient Spirit Dust, have no market category in the item table)
    n_mc = 0
    for sp in gg["spots"]:
        for mk, rate, trash, price in sp["d"]:
            it = g["items"].get(str(mk))
            if it is not None and not trash and price > 0 and not it.get("mc"):
                it["mc"] = 1; n_mc += 1
    print(f"market: +{n_mc} grind drops priced by garmoth")
json.dump(g, open(gp, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
print(f"grind: {len(spots)} spots, {linked} item links, {sum(1 for v in g['items'].values() if v.get('gs'))} items")
