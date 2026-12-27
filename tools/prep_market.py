"""Market items without a recipe, and the recipes written only in item descriptions (tools/market-items.json, made by
tools/make_market.py), into the game file. Safe to run again."""
import json, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = lambda *p: os.path.join(root, *p)
load = lambda p: json.load(open(p, encoding="utf-8"))
g, tx, M = load(T("public/game.json")), load(T("public/item-text.json")), load(T("tools/market-items.json"))
have = {r[0] for r in g["recipes"]}
for i, e in M["items"].items():
    d = e.pop("d", ""); tx[i] = d or tx.get(i, ""); g["items"][i] = {**g["items"].get(i, {}), **e}
new = [r for r in M["recipes"] if r[0] not in have]; g["recipes"] += new
for f, v in (("public/game.json", g), ("public/item-text.json", tx)): json.dump(v, open(T(f), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("market items:", len(M["items"]), "new recipes:", len(new))
