"""Adds NPC vendors (who sells each item, and where they stand) to public/game.json.

tools/vendors.json is made from the extractor's items.json (vendors) and npcs.json (spawns).
Run after prep_game.py:  python3 tools/prep_vendors.py
"""
import json, os

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
gp = os.path.join(root, "public", "game.json")
V = json.load(open(os.path.join(root, "tools", "vendors.json"), encoding="utf-8"))
g = json.load(open(gp, encoding="utf-8"))
# items sold by vendors that no recipe/node/grindspot brought in (potions, tools, seeds…)
for k, e in V.get("extraItems", {}).items():
    if k not in g["items"]:
        e = dict(e)
        if os.path.exists(os.path.join(root, "public", "icons", f"{k}.webp")):
            e["ic"] = 1
        g["items"][k] = e
g["vendors"] = {"items": {k: v for k, v in V["items"].items() if k in g["items"]}, "npcs": V["npcs"]}
json.dump(g, open(gp, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
print(f"vendors: {len(g['vendors']['items'])} items, {len(V['npcs'])} NPCs")

# gathering points (bdolytics map): which sources have a points file in public/gather
gi = os.path.join(root, "tools", "gather-index.json")
if os.path.exists(gi):
    g2 = json.load(open(gp, encoding="utf-8"))
    g2["gsrc"] = json.load(open(gi, encoding="utf-8"))["src"]
    json.dump(g2, open(gp, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
    print(f"gather points: {len(g2['gsrc'])} sources")
