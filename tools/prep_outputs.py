"""Fixed output counts for recipes that give more than one item per craft.

The game client has no output count (it is rolled server-side), but some item descriptions
state a fixed amount, e.g. "Heating ... to obtain 10 - Material: Apeiron Ring x1".
tools/outputs.json lists them as {"<output id>": {"<input id>": count}}.
A recipe slot that holds several alternatives with different counts is split, so each
recipe carries one count (5th field of a recipe in public/game.json).
Run after prep_game.py:  python3 tools/prep_outputs.py
"""
import json, os

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
gp = os.path.join(root, "public", "game.json")
OUT = {int(o): {int(i): n for i, n in m.items()} for o, m in
       json.load(open(os.path.join(root, "tools", "outputs.json"))).items() if not o.startswith("_")}
g = json.load(open(gp, encoding="utf-8"))
res, n_set = [], 0
for r in g["recipes"]:
    r = r[:4]
    q = OUT.get(r[0])
    if not q:
        res.append(r)
        continue
    o, t, s, ins = r
    # find the slot whose options carry a count
    done = False
    for j, slot in enumerate(ins):
        opts = [slot[0]] + (slot[2] if len(slot) > 2 else [])
        hit = [x for x in opts if x in q]
        if not hit:
            continue
        groups = {}
        for x in opts:
            groups.setdefault(q.get(x, 1), []).append(x)
        for cnt, xs in groups.items():
            ni = [list(sl) for sl in ins]
            ni[j] = [xs[0], slot[1]] + ([xs[1:]] if len(xs) > 1 else [])
            res.append([o, t, s, ni] + ([cnt] if cnt > 1 else []))
            n_set += cnt > 1
        done = True
        break
    if not done:
        res.append(r)
g["recipes"] = res
json.dump(g, open(gp, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
print(f"outputs: {n_set} recipes with a fixed output count")
