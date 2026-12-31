"""Reforge Stones and HAN Reforge Stones: the items (tools/extra_items.json) and the Heating recipes, which the game only
writes in the item description, so the extractor's recipe table doesn't have them. Safe to run again."""
import json, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = lambda *p: os.path.join(root, *p)
load = lambda p: json.load(open(p, encoding="utf-8"))
g, tx, X, W = load(T("public/game.json")), load(T("public/item-text.json")), load(T("tools/extra_items.json")), load(T("tools/item-weights.json"))
STONES, HAN = range(820953, 820964), range(821260, 821271)
have = {(r[0], r[1]) for r in g["recipes"]}
for i in [*STONES, *HAN]:
    e = dict(X[str(i)]); tx[str(i)] = e.pop("d", tx.get(str(i), ""))
    e.update(ic=1, wt=W[str(i)], ms="Reforge")
    e["xs"] = ["World boss rewards in the Land of the Morning Light: Bulgasal, Golden Pig King, Sangoon, Uturi", "Black Shrine party boss rewards", "Central Market"] if i in STONES else ["Crafted only: it can't be bought on the Central Market"]
    g["items"][str(i)] = {**g["items"].get(str(i), {}), **e}
for h, s in zip(HAN, STONES):  # 5 of the same stone, Nev's Fragment, Caphras Stone, Magical Shard, Magical Lightstone Crystal → always 1
    if (h, "HEAT") not in have: g["recipes"].append([h, "HEAT", "", [[s, 5], [821460, 30], [721003, 100], [4918, 100], [766108, 200]], 1, 1])
if (45332, "SIMPLE_ALCHEMY") not in have: g["recipes"].append([45332, "SIMPLE_ALCHEMY", "", [[44335, 1], [44336, 1500]]])  # Vell's Heart: only in the description of Vell's Concentrated Magic
for f, v in (("public/game.json", g), ("public/item-text.json", tx)): json.dump(v, open(T(f), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("reforge stones:", len(STONES), "+", len(HAN))
