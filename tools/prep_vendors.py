"""Adds NPC vendors (who sells each item, and where they stand) to public/game.json.

tools/vendors.json is made from the extractor's items.json (vendors) and npcs.json (spawns).
Run after prep_game.py:  python3 tools/prep_vendors.py
"""
import json, os

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
gp = os.path.join(root, "public", "game.json")
V = json.load(open(os.path.join(root, "tools", "vendors.json"), encoding="utf-8"))
g = json.load(open(gp, encoding="utf-8"))
g["vendors"] = {"items": {k: v for k, v in V["items"].items() if k in g["items"]}, "npcs": V["npcs"]}
json.dump(g, open(gp, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
print(f"vendors: {len(g['vendors']['items'])} items, {len(V['npcs'])} NPCs")
