"""Magic Crystals of Infinity: the recipe table of the game files has wrong amounts for them (everything x1), the item's own
description has the right ones. Takes ingredients and amounts from the description (item-text.json or the item's d)."""
import json, os, re
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(root, "public", "game.json")
g = json.load(open(P, encoding="utf8")); it = g["items"]
tp = os.path.join(root, "public", "item-text.json"); T = json.load(open(tp, encoding="utf8")) if os.path.exists(tp) else {}
name = {}
for k in sorted(it, key=int): name.setdefault(it[k]["n"], int(k))
done, out, miss = 0, [], []
for r in g["recipes"]:
    n = it.get(str(r[0]), {}).get("n", "")
    if r[1] != "ALCHEMY" or not n.startswith("Magic Crystal of Infinity"): out.append(r); continue
    t = it[str(r[0])].get("d") or T.get(str(r[0]), ""); sets, cur = [], []
    for l in t.split("\n"):
        m = re.match(r"^\s*(?:OR )?(.+?) x(\d+)\s*$", l)
        if m and m[1] in name:
            if any(c[0] == name[m[1]] for c in cur): sets.append(cur); cur = []
            cur.append([name[m[1]], int(m[2])])
    if cur: sets.append(cur)
    sets = [s for s in sets if len(s) >= 4]
    if not sets: miss.append(n); out.append(r); continue
    key = [x[:3] for x in out if x[0] == r[0] and x[1] == "ALCHEMY"]
    if key: continue
    for s in sets: out.append([r[0], r[1], r[2], s] + r[4:])
    done += 1
g["recipes"] = out
json.dump(g, open(P, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
print("crystals of infinity from their description:", done, "| no recipe in the description:", miss)
