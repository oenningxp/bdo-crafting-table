"""Adds barter trades (tools/barter.json, from tools/make_barter.py) to public/game.json.
Run after prep_game.py:  python3 tools/prep_barter.py
"""
import json, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
gp = os.path.join(root, "public", "game.json")
B = json.load(open(os.path.join(root, "tools", "barter.json"), encoding="utf-8"))
g = json.load(open(gp, encoding="utf-8"))
for k, e in B["extraItems"].items():
    if k not in g["items"]:
        e = dict(e)
        if os.path.exists(os.path.join(root, "public", "icons", f"{k}.webp")):
            e["ic"] = 1
        g["items"][k] = e
for k, e in g["items"].items():  # icons added after an item was first merged
    if not e.get("ic") and os.path.exists(os.path.join(root, "public", "icons", f"{k}.webp")):
        e["ic"] = 1
g["barter"] = {"islands": B["islands"], "t": B["t"]}
json.dump(g, open(gp, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
print(f"barter: {len(B['t'])} trades")
