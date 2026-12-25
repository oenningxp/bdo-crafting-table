"""Takes out of game.json the items that are no longer in the game: the client still has their name in the text file,
but no item record (no icon, type or weight). Their recipes go too, and the recipes that need them.
The list, tools/gone-items.json, is written by from_extraction.py."""
import json, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = lambda *p: os.path.join(root, *p)
gone = {int(k) for k in json.load(open(T("tools/gone-items.json"), encoding="utf-8"))}
g = json.load(open(T("public/game.json"), encoding="utf-8"))
n = len(g["items"]), len(g["recipes"])
g["items"] = {k: v for k, v in g["items"].items() if int(k) not in gone}
g["recipes"] = [r for r in g["recipes"] if r[0] not in gone and not any(m[0] in gone for m in r[3])]
json.dump(g, open(T("public/game.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
f = T("public/item-text.json")
if os.path.exists(f):
    t = json.load(open(f, encoding="utf-8"))
    json.dump({k: v for k, v in t.items() if int(k) not in gone}, open(f, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"not in the game any more: {n[0] - len(g['items'])} items, {n[1] - len(g['recipes'])} recipes removed")
