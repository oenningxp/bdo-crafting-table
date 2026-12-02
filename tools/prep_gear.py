#!/usr/bin/env python3
"""public/gear.json for the profile gear board, from tools/garmoth-gear.json
(garmoth.com gear planner data: every weapon, armor piece, accessory, artifact and alchemy stone
with its AP/DP at each enhancement level, and the classes that can use it).

gear.json = {"cls": {garmoth class id: name}, "it": {item id: [name, slot type, grade, [class ids] | 0, [[ap,dp] per level] | 0]}}
slot type: 1 helmet 2 armor 3 gloves 4 shoes 5 main 6 awakening 7 sub 8 ring 9 necklace 10 belt 11 earring 12 alchemy stone 17 artifact
"""
import json, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = json.load(open(os.path.join(root, "tools/garmoth-gear.json"), encoding="utf-8"))
it = {}
for k, v in src["items"].items():
    name, typ, rar, cls, enh, _img = v
    if not name or name == "None" or "(Costume)" in name:
        continue
    it[k] = [name, typ, rar, cls or 0, enh or 0]
json.dump({"cls": src["cls"], "it": it}, open(os.path.join(root, "public/gear.json"), "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
print("gear.json:", len(it), "items")
