#!/usr/bin/env python3
"""Life skill data for the profile (life gear, buffs, level progress) and the calculator (mastery, EXP bonus).

Inputs (tools/):
- garmoth-stats.json   items with every stat per enhancement level, crystals / lightstones, lightstone sets (garmoth.com)
- garmoth-extra.json   buffs & food (garmoth.com)
- item-names.json      names + grade of every game item (PC extraction, data/items.json)
- life_skill_progression.json   EXP needed per life skill level (PC extraction)

Output: public/life.json
  it:   {id: [name, slot type, grade, [stats per level]]}   life gear only (mastery / life EXP stats)
  cr:   {id: [name, lightstone 0/1, grade, stats]}            life crystals and Flora lightstones
  ls:   [[name, [required ids], stats]]                        lightstone sets with life stats
  cons: {id: [name, kind, stats]}                              buffs & food with life stats
  gb:   [[key, name, stats, note]]                             temporary guild skills (game text)
  exp:  {skill: [EXP needed at level 0..180]}
"""
import json, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = lambda p: os.path.join(root, p)
g = json.load(open(T("tools/garmoth-stats.json"), encoding="utf-8"))
x = json.load(open(T("tools/garmoth-extra.json"), encoding="utf-8"))
names = json.load(open(T("tools/item-names.json"), encoding="utf-8"))
prog = json.load(open(T("tools/life_skill_progression.json"), encoding="utf-8"))

ROD_KEYS = ("fa", "aft", "ctclf", "ctcrf")  # fishing rods: fishing speed, auto-fishing time, big / rare fish chance
def life_keys(d, rod=False):
    return {k: v for k, v in (d or {}).items() if v and (k.startswith("mast") or (k.startswith("exp") and k not in ("expcom", "expski")) or (rod and k in ROD_KEYS))}

def rnd(d):
    return {k: (int(v) if float(v) == int(v) else round(float(v), 2)) for k, v in d.items()}

LIFE_TYPES = {2, 8, 9, 10, 11, 12, 13, 14, 17, 19, 100, 101, 102, 103, 104, 105, 200, 600, 601}
it = {}
for k, v in g["items"].items():
    if v["t"] not in LIFE_TYPES:
        continue
    rod = v["t"] == 200  # every rod is listed, even one with no life stats
    E = [rnd(life_keys(e, rod)) if isinstance(e, dict) else {} for e in (v.get("e") or [])] or [{}]
    if not any(E) and not rod:
        continue
    n = names.get(k)
    if not n or "(Costume)" in n[0]:
        continue
    it[k] = [n[0], v["t"], n[2] if len(n) > 2 else 0, E]

cr = {}
for k, v in g["crystals"].items():
    st = rnd(life_keys(v["st"] if isinstance(v["st"], dict) else {}))
    if st and not v.get("h"):
        cr[k] = [v["n"], 1 if v["ls"] else 0, v["r"], st]

req = lambda R: [r if isinstance(r, list) or r == 766101 else [r, r + 200] for r in R]
ls = [[L["name"], req(L["required"]), rnd(life_keys(L["stats"]))] for L in g["L"] if life_keys(L["stats"])]

cons = {}
for k, v in x["cons"].items():
    st = rnd(life_keys(v["st"] if isinstance(v["st"], dict) else {}))
    if st:
        cons[k] = [v["n"], v["type"], st]

# temporary guild skills (game skill texts): cast by the guild, 2–3 h
gb = [
    ["cry", "Experienced Cry", {"explifeall": 10}, "Combat & Life EXP +10% · 2 h"],
    ["perf", "Complete Perfection", {"explifeall": 20}, "Life EXP +20% · 2 h"],
    ["guru", "Guru's Touch", {"explifeall": 50, "mastall": 50}, "Life EXP +50%, Mastery +50 · 3 h"],
    ["xguru", "Exquisite Guru's Touch", {"explifeall": 75, "mastall": 75}, "Life EXP +75%, Mastery +75 · 3 h (400K guild fame)"],
    ["angler", "Angler's Wisdom", {"expfis": 5}, "Fishing EXP +5% · 2 h"],
    ["gather", "Sharp Eyes of a Gatherer", {"expgat": 5}, "Gathering EXP +5% · 2 h"],
    ["trade", "Trader's guild skill", {"exptrad": 5}, "Trading EXP +5% · 2 h"],
]

# game life skill type → our skill names
TYPES = {0: "gathering", 1: "fishing", 2: "hunting", 3: "cooking", 4: "alchemy", 5: "processing", 6: "training",
         7: "trading", 8: "farming", 9: "sailing", 10: "barter"}
exp = {}
for t in prog:
    if t["type"] in TYPES:
        exp[TYPES[t["type"]]] = [l["requiredExperience"] for l in sorted(t["levels"], key=lambda l: l["level"])]

out = {"it": it, "cr": cr, "ls": ls, "cons": cons, "gb": gb, "exp": exp}
# fishing floats (201) and harpoons (202): in the game's fishing gear, with no life EXP or mastery of their own
for i, n, t, g, lv in ((16167, "Ash Tree Float", 201, 2, 11), (16168, "Maple Float", 201, 2, 11), (16154, "Thin Harpoon", 202, 1, 1), (16155, "Thick Harpoon", 202, 2, 1)):
    out["it"][str(i)] = [n, t, g, [{} for _ in range(lv)]]
json.dump(out, open(T("public/life.json"), "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
print("life.json:", len(it), "gear,", len(cr), "crystals/lightstones,", len(ls), "sets,", len(cons), "buffs")
