"""NPC exchanges that work like recipes, added to public/game.json as "EXCHANGE" recipes so the calculator
can work out what they cost (e.g. how much Inner Edania trash 30 Sycraia Shards take).
Source: patch notes Sep 10, 2026 (Inner Edania - Junk Item Exchange). Running it again does nothing new.
"""
import json, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
gp = os.path.join(root, "public/game.json")
g = json.load(open(gp, encoding="utf8"))
LAFI = "Lafi Bedmountain (Angavu Outpost)"
DIVINE = 980170
# item, made by, [(ingredient, qty)]
EXCHANGES = [
    *[(DIVINE, LAFI, [(gid, q)]) for gid, q in [(980127, 85), (980128, 80), (980129, 70), (980131, 65), (980130, 65), (980132, 60)]],
    *[(gid, "Manage Currency", [(DIVINE, 10)]) for gid in (821344, 821347, 821182)],  # Gluttony Crystal, Sycraia Shard, Gem of Void
]
g["items"].setdefault(str(DIVINE), {"n": "Divine Coin", "g": 3, "c": "Etc", "ic": 1, "wt": 0.0001,
    "d": "A coin imbued with the authority of the divinities. Exchange Inner Edania monster-zone junk with Lafi Bedmountain at Angavu Outpost; spend it in Manage Currency."})
have = {(r[0], json.dumps(r[3])) for r in g["recipes"] if r[1] == "EXCHANGE"}
n = 0
for out, by, ins in EXCHANGES:
    r = [out, "EXCHANGE", by, [list(x) for x in ins]]
    if (out, json.dumps(r[3])) not in have:
        g["recipes"].append(r); n += 1
json.dump(g, open(gp, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
print(f"exchanges: {n} added")
