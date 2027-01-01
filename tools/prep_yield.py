"""How many items a Processing craft makes, where it is not the usual 1-4 (2.5 on average).

The game files have no output count. Only the basic material chain (ores, timber, hides, grain, thread, gems, dried food)
rolls 1-4. Crystals, gear, furniture, enhancement and boss materials make exactly 1: a player lost materials to the 2.5 on
01/01/2027 (HAN Dawn Crystal). Checked against EU market prices: for those the materials cost what ONE item sells for.
When it is not known, 1 is used: it never leaves anyone short of materials. Sturdy plywood makes 1-2 (blackdesertfoundry.com).
Writes the 6th field of a recipe in public/game.json: 1 = fixed, 1.5 = the average. Run after prep_outputs.py and prep_reforge.py.
"""
import json, os, collections
p = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "game.json")
g = json.load(open(p, encoding="utf-8")); I = g["items"]
TYPES = {"HEAT", "GRIND", "SHAKE", "DRY", "FIREWOOD", "THINNING"}
BASIC = {"Grain", "Meat", "Seafood", "Hide", "Ore/Gem", "Plants"}
ALSO = {"Distilled Water", "Purified Water", "Trace of Nature", "Beeswax", "Salt", "Sun-Dried Salt", "Glue", "Lump of Raw Sugar", "Cooking Honey",
        "High-quality Cooking Honey", "Top-quality Cooking Honey", "Delotia Powder", "Insectivore Plant Powder", "Insectivore Plant Sap",
        "Mystical Cleaning Oil", "Perilla Oil", "Red Pepper Powder", "[Event] Cacao Powder", "Butter", "Cream", "Cheese", "Haystack", "Chicken Feed"}
def rolls(t, i):
    if t not in TYPES: return False
    if i["n"] in ALSO or i.get("c") in ("Cook", "Fish"): return True
    return i.get("mc") == "Material" and (i.get("ms") in BASIC or i.get("c") == "Wood")
n = collections.Counter()
# Cooking that never gives more than one, whatever the mastery: the gukbaps (told by a player who cooks them, 01/01/2027)
ONE = {"Moodle Gukbap", "Dalbeol Gukbap", "Byeot County Gukbap", "Bukpo Gukbap", "Yukjo Gukbap", "Unjongga Gukbap"}
for r in g["recipes"]:
    if r[1] == "COOK" and (I.get(str(r[0])) or {}).get("n") in ONE and not (len(r) > 5 and r[5]): r[4:] = [r[4] if len(r) > 4 else 1, 1]; n["gukbap"] += 1
for r in g["recipes"]:
    if r[1] not in TYPES | {"CRAFT", "GUILD"} or (len(r) > 5 and r[5]): continue
    i = I.get(str(r[0]))
    if not i: continue
    o = r[4] if len(r) > 4 else 1
    f = 1 if not rolls(r[1], i) else 1.5 if i["n"].startswith("Sturdy ") and i["n"].endswith("Plywood") else 0
    if f: r[4:] = [o, f]
    n[f] += 1
json.dump(g, open(p, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
print("processing recipes: always 1:", n[1], "| 1-2:", n[1.5], "| 1-4:", n[0], "| gukbap:", n["gukbap"])
