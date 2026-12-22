"""Official monster-zone data from the game (dropuihuntinggroundinfo, tools/game-zones.json from from_extraction.py):
recommended total AP/DP, AP cap and the in-game drop list of every zone, each under its own official name.
The garmoth grindspots and the bdolytics spots take their zone's numbers by name; the zones garmoth doesn't
track are kept as extra zones so items still show where they drop.
Run after prep_grind.py:  python3 tools/prep_zones.py [path/to/zones.json]
"""
import json, os, re, sys

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
gp = os.path.join(root, "public", "game.json")
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, "tools", "game-zones.json")
Z = json.load(open(src, encoding="utf-8"))
g = json.load(open(gp, encoding="utf-8"))
N = {n[0]: n for n in g["nodes"]}
plain = lambda n: re.sub(r"^lv\. ?\d+ ", "", n.lower()).strip()
ALIAS = {"aakman temple": "aakman", "sherekhan (day)": "sherekhan necropolis (day)", "sherekhan (night)": "sherekhan necropolis (night)",
         "gyfin rhasia underground": "gyfin rhasia temple (underground)", "nymphamare castle": "nymphamaré castle",
         "zephyrus castle": "zephyros castle", "dark energy floodlands (great red sea)": "dark energy floodlands (great red spot)"}
recs = []
for z in Z:
    nd = z.get("node") or {}
    n = N.get(nd.get("key"))
    pos = [n[4], n[5]] if n else [round(nd["pos"][0]), round(nd["pos"][2])] if nd.get("pos") else None
    loot = [int(u.split(":")[-1]) for u in ((z.get("loot") or {}).get("urns") or [])]
    recs.append({"n": re.sub(r"^Lv\. ?\d+ ", "", z["name"]), "ap": int(float(z["totalAP"])), "dp": int(float(z["totalDP"])),
                 "apl": int(z["effectiveLimit"]), **({"x": pos[0], "z": pos[1]} if pos else {}), "l": loot})
BY = {plain(z["name"]): i for i, z in enumerate(Z)}
# bdolytics spots use the official names: they get the current level, AP, DP and cap
for s in g["grind"]:
    i = BY.get(plain(s["n"]))
    if i is not None:
        s.update(n=Z[i]["name"], ap=recs[i]["ap"], dp=recs[i]["dp"], apl=recs[i]["apl"])
spots = g["gg"]["spots"]
def official(sp):
    n = plain(sp["n"])
    m = re.match(r"\[dehkia( 2)?\] (.+)", n)
    if m: return f"{m[2]} [dehkia's lantern{' ii' if m[1] else ''}]"
    if n in ALIAS: return ALIAS[n]
    if sp.get("b", -1) >= 0 and not sp.get("lo"): return plain(g["grind"][sp["b"]]["n"])
    return n
used, lost = set(), []
for sp in spots:
    i = BY.get(official(sp))
    if i is None:
        lost.append(sp["n"]); continue
    sp["ol"] = recs[i]["l"]
    sp["oap"] = [recs[i]["ap"], recs[i]["dp"], recs[i]["apl"]]
    used.add(i)
extra = [r for i, r in enumerate(recs) if i not in used and r["l"] and "x" in r]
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
print(f"zones: {len(recs)} game monster zones, {sum(1 for s in spots if 'ol' in s)}/{len(spots)} grindspots matched, {len(extra)} extra zones" + (f", no zone: {lost}" if lost else ""))
