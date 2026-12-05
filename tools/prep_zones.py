"""Official monster-zone data from the game (dropuihuntinggroundinfo, via the extractor's zones.json):
recommended total AP/DP, AP cap and the in-game drop list of every zone. Each record is named by its
world-map node. Records are matched to the garmoth grindspots (name + closest AP); the rest are kept
as extra zones so items still show where they drop.
Run after prep_grind.py:  python3 tools/prep_zones.py [path/to/zones.json]
"""
import json, os, re, sys, math

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
gp = os.path.join(root, "public", "game.json")
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, "tools", "game-zones.json")
Z = json.load(open(src, encoding="utf-8"))
g = json.load(open(gp, encoding="utf-8"))
N = {n[0]: n for n in g["nodes"]}
ALIAS = {"zephyros castle": "zephyrus castle", "nymphamaré castle": "nymphamare castle", "great red spot": "dark energy floodlands",
         "southern swamp": "swamp fogan habitat", "glish swamp": "swamp naga habitat", "racid island": "sycraia ruins",
         "darkseekers' retreat": "darkseeker's retreat", "gahaz bandits' lair": "gahaz bandit's lair", "golden pig cave": "golden pig cave",
         "sherekhan necropolis": "sherekhan", "loopy tree forest": "fadus habitat", "longleaf tree sentry post": "cyclops land",
         "gyfin rhasia temple": "gyfin rhasia", "northern plain of serendia": "biraghi den", "ancado coast": "hystria ruins",
         "taphtar plain": "centaurus herd", "weita island": "protty cave", "hasrah cliff": "kratuga ancient ruins",
         "pilgrim's sanctum: obedience": "aakman temple"}
def norm(n):
    n = n.lower()
    n = re.sub(r"\[[^\]]*\]|\([^)]*\)", "", n).strip()
    return ALIAS.get(n, n)
recs = []
for z in Z:
    nd = z.get("node") or {}
    n = N.get(nd.get("key"))
    if not n and not nd.get("pos"):
        continue
    pos = [n[4], n[5]] if n else [round(nd["pos"][0]), round(nd["pos"][2])]
    loot = [int(u.split(":")[-1]) for u in ((z.get("loot") or {}).get("urns") or [])]
    recs.append({"n": n[1] if n else "", "ap": int(float(z["totalAP"])), "dp": int(float(z["totalDP"])),
                 "apl": int(z["effectiveLimit"]), "x": pos[0], "z": pos[1], "l": loot})
spots = g["gg"]["spots"]
def spot_ap(sp):
    a = sp.get("ap") or (g["grind"][sp["b"]] if sp.get("b", -1) >= 0 and not sp.get("lo") else None)
    return a["ap"] if a else None
used = set()
for sp in spots:
    key = norm(sp["n"])
    cand = [i for i, r in enumerate(recs) if r["n"] and (norm(r["n"]) in key or key in norm(r["n"]))]
    ap = spot_ap(sp)
    a = sp.get("ap") or (g["grind"][sp["b"]] if sp.get("b", -1) >= 0 and not sp.get("lo") else None)
    cap = a.get("apl") if a else None
    def score(i):  # closest AP or AP cap (garmoth's starting AP is lower than the game's recommended one)
        r = recs[i]
        return min(abs(r["ap"] - ap) if ap else 0, abs(r["apl"] - cap) if cap else 1e9)
    if not cand and "pos" in sp:  # unnamed records: the game's own zone position
        cand = [i for i, r in enumerate(recs) if math.dist((r["x"], r["z"]), sp["pos"]) < 30000]
    if cand:
        i = min(cand, key=score)
        if ap and score(i) > max(250, ap * .25):
            continue
        sp["ol"] = recs[i]["l"]
        sp["oap"] = [recs[i]["ap"], recs[i]["dp"], recs[i]["apl"]]
        used.add(i)
extra = [r for i, r in enumerate(recs) if i not in used and r["l"]]
# merge duplicates (same place, same AP) and name the unnamed ones after the nearest node
def tidy_zones(extra, nodes):
    out = []
    for r in extra:
        twin = next((o for o in out if o["x"] == r["x"] and o["z"] == r["z"] and o["ap"] == r["ap"] and o["dp"] == r["dp"]), None)
        if twin:
            twin["l"] = twin["l"] + [i for i in r["l"] if i not in twin["l"]]
            continue
        if not r["n"]:
            near = min(nodes, key=lambda n: math.dist((n[4], n[5]), (r["x"], r["z"])), default=None)
            if near and math.dist((near[4], near[5]), (r["x"], r["z"])) < 80000:
                r["n"] = "Near " + near[1]
        out.append(r)
    return out
extra = tidy_zones(extra, [n for n in g["nodes"] if n[1] and n[2] in (0, 1, 2)])
# garmoth's region code is wrong for a few spots (checked in game)
REGION_FIX = {"Sycraia Ruins Lower Zone": "Kamasylvia", "Sycraia Ruins Upper Zone": "Kamasylvia", "Star's End": "Mountain of Eternal Winter"}
for sp in spots:
    if sp["n"] in REGION_FIX: sp["r"] = REGION_FIX[sp["n"]]
g["gz"] = extra
# vendor sell price for drops that have no garmoth price (shown when the market has none either)
vs = os.path.join(root, "tools", "vendor-sell.json")
if os.path.exists(vs):
    for k, v in json.load(open(vs)).items():
        if k in g["items"]:
            g["items"][k]["sv"] = v
json.dump(g, open(gp, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
print(f"zones: {len(recs)} game monster zones, {sum(1 for s in spots if 'ol' in s)}/{len(spots)} grindspots matched, {len(extra)} extra zones")
