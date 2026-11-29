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
    r = list(r[:4])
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
            res.append([o, t, s, ni] + ([cnt, 1] if cnt > 1 else []))
            n_set += cnt > 1
        done = True
        break
    if not done:
        res.append(r)
# Mass processing: the same recipe with every input ×10 plus one catalyst (Black Stone Powder,
# Ibellab's Essence…) makes 10 at once. Mastery procs still apply, so it is not "fixed".
def slots(r):
    return {(sl[0], tuple(sl[2]) if len(sl) > 2 else ()): sl[1] for sl in r[3]}
by = {}
for r in res:
    by.setdefault((r[0], r[1], r[2]), []).append(r)
n_mass = 0
for rs in by.values():
    for big in rs:
        if len(big) > 4:
            continue
        sb = slots(big)
        for small in rs:
            if small is big:
                continue
            ss = slots(small)
            extra = set(sb) - set(ss)
            if len(extra) == 1 and set(ss) <= set(sb) and all(sb[k] == ss[k] * 10 for k in ss):
                big.append(10 * (small[4] if len(small) > 4 else 1)); big.append(0)
                n_mass += 1
                break
g["recipes"] = res
json.dump(g, open(gp, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
print(f"outputs: {n_set} recipes with a fixed output count, {n_mass} mass-processing recipes (×10)")
