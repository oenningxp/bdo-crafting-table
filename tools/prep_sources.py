"""Other ways to get an item, from bdolytics (database.getItem) for items the game files gave no source for:
boss/monster drops, boxes that contain it, farming, exchanges, NPC gifts, achievements.
tools/item-sources.json: {itemId: {bdolytics field: [[id, name, rate (/1e6), [min, max]], ...]}}
"""
import json, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
gp = os.path.join(root, "public", "game.json")
S = json.load(open(os.path.join(root, "tools", "item-sources.json"), encoding="utf-8"))
g = json.load(open(gp, encoding="utf-8"))
def amt(a):
    if not a: return ""
    a = a if isinstance(a, list) else [a]
    return f" ×{a[0]}" if len(a) == 1 or a[0] == a[-1] else f" ×{a[0]}–{a[-1]}"
def pct(r):
    if not r or r >= 1000000: return ""
    p = r / 10000
    return f" ({p:.3g}%)"
FMT = {
    "itemDropsFromNpcs": lambda e: f"Dropped by {e[1]}{pct(e[2])}{amt(e[3])}",
    "itemIsObtainedFromUnboxingItems": lambda e: f"Inside {e[1]}{pct(e[2])}{amt(e[3])}",
    "itemIsObtainedFromFarmables": lambda e: f"Farming: {e[1]}",
    "itemIsObtainedFromExchanges": lambda e: f"Exchange: {e[1]}",
    "itemIsObtainedFromNpcs": lambda e: f"Given by {e[1]}",
    "itemIsSoldByNpcs": lambda e: f"Sold by {e[1]}",
    "itemIsObtainedFromQuests": lambda e: f"Quest reward: {e[1]}",
    "itemIsObtainedFromAchievements": lambda e: f"Achievement: {e[1]}",
    "itemIsObtainedFromAttendances": lambda e: f"Attendance reward: {e[1]}",
}
n = 0
for k, src in S.items():
    if k not in g["items"]:
        continue
    lines, seen = [], set()
    for f in FMT:  # drops first, then boxes, farming...
        for e in src.get(f, []):
            nm = e[1] or ""
            if not nm or not nm.isascii() or "NOT FOR" in nm or "ONLY]" in nm or (f, nm) in seen:
                continue
            seen.add((f, nm))
            lines.append(FMT[f](e))
    if lines:
        g["items"][k]["xs"] = lines[:12]
        n += 1
# written by hand: places the game files don't mention (tools/item-notes.json: {itemId: [line, ...]})
for k, lines in json.load(open(os.path.join(root, "tools", "item-notes.json"), encoding="utf-8")).items():
    if k in g["items"]:
        e = g["items"][k]
        e["xs"] = lines + [l for l in e.get("xs", []) if l not in lines]
        n += 1
# byproducts the patch notes list by skill level (tools/byproducts.json: {itemId: {k: skill, lv: [[level, [items]], ...]}})
for k, b in json.load(open(os.path.join(root, "tools", "byproducts.json"), encoding="utf-8")).items():
    if k in g["items"]:
        g["items"][k]["byp"] = b["k"]
        g["items"][k]["by"] = [i for _, L in b["lv"] for i in L if str(i) in g["items"]]
        g["items"][k]["byl"] = [[lv, [i for i in L if str(i) in g["items"]]] for lv, L in b["lv"]]  # the same, by skill level
# weights again: vendors and barter add items after prep_game.py
W = json.load(open(os.path.join(root, "tools", "item-weights.json"), encoding="utf-8"))
for k, e in g["items"].items():
    if k in W: e["wt"] = W[k]
json.dump(g, open(gp, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
print(f"sources: {n} items")
