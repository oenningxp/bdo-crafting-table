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
json.dump(g, open(gp, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
print(f"grind: {len(spots)} spots, {linked} item links, {sum(1 for v in g['items'].values() if v.get('gs'))} items")
