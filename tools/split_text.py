"""Moves item descriptions out of public/game.json into public/item-text.json.
The site loads descriptions only when an item page opens (about 20% of game.json, gzipped).
Items whose description says they are a byproduct of cooking/alchemy keep a flag "byp".
Run last (after the other prep_* steps). Running it again does nothing.
"""
import json, os, re
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
gp, tp = os.path.join(root, "public/game.json"), os.path.join(root, "public/item-text.json")
g = json.load(open(gp, encoding="utf8"))
text = {}
for k, v in g["items"].items():
    d = v.pop("d", None)
    if d:
        text[k] = d
        m = re.search(r"byproduct of successful (alchemy|cooking)", " ".join(d.split()), re.I)
        if m: v["byp"] = m.group(1).capitalize()
if text:
    old = json.load(open(tp, encoding="utf8")) if os.path.exists(tp) else {}
    old.update(text)  # a later step may add a few descriptions: keep the ones already split
    json.dump(old, open(tp, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
    json.dump(g, open(gp, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
    print(f"moved {len(text)} descriptions to item-text.json")
else:
    print("descriptions already split")
