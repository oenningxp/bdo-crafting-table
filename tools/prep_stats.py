#!/usr/bin/env python3
"""Garmoth-style All AP data for the profile gear board.

Input: tools/garmoth-stats.json (dumped from garmoth.com's gear planner: items with every stat per
enhancement level, caphras, crystals/lightstones, item & crystal sets, lightstone combos,
AP/DP brackets, class base stats, adventure-log table) and tools/garmoth-crystal-icons.json.

Output:
- public/gear.json: {"cls": {...}, "it": {id: [name, type, grade, classes|0, [stats per level]|0, caphras cat|0, sets|0]},
  "st": {cap, cr, sets, ls, br, cls}}  (only the stats that feed monster AP / AAP / DR)
- public/icons/<crystal id>.webp for crystals and lightstones that had no icon yet
"""
import json, os, base64
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = lambda p: os.path.join(root, p)
g = json.load(open(T("tools/garmoth-stats.json"), encoding="utf-8"))
src = json.load(open(T("tools/garmoth-gear.json"), encoding="utf-8"))

KEYS = {"ap", "aap", "apmin", "apmax", "aapmin", "aapmax", "hap", "bap", "baap", "eaam", "beaam", "beaaam",
        "dp", "dr", "hdr", "mdr", "hmedr", "hradr", "hmadr", "mldr", "radr", "madr", "memdr", "ramdr", "mamdr", "edtas", "edtkm", "edth", "edtd", "edta", "edtae", "edtad", "mlap", "rap", "map"}

def keep(d):
    if not isinstance(d, dict):
        return {}
    r = {}
    for k, v in d.items():
        if k in KEYS and v:
            v = round(float(v), 2)
            r[k] = int(v) if v == int(v) else v
    return r

it = {}
for k, v in src["items"].items():
    name, typ, rar, cls, enh, _img = v
    if not name or name == "None" or "(Costume)" in name:
        continue
    gi = g["items"].get(k)
    if gi and isinstance(gi.get("e"), list) and gi["e"] and isinstance(gi["e"][0], dict):
        E = [keep(e) for e in gi["e"]]
        sets = [[s["set"], s.get("count", 1)] for s in (gi.get("set") or []) if s.get("set")]
        it[k] = [name, typ, rar, cls or 0, E, gi.get("cc") or 0, sets or 0, gi.get("cr") or 0]
    else:  # items garmoth doesn't have (tomes/insignias we added by hand): AP/DP pairs only
        it[k] = [name, typ, rar, cls or 0, [({"ap": a} if a else {}) | ({"dp": d} if d else {}) for a, d in enh] if enh else 0, 0, 0]

# Weapons garmoth hasn't listed yet: the game gives a new class weapon exactly the enhancement curve of the
# same-tier weapon of another class (checked against the extracted tables).
# tools/gear-clones.json: {itemId: [name, class, id of the twin]}
for k, (name, c, twin) in json.load(open(T("tools/gear-clones.json"), encoding="utf-8")).items():
    if k not in it and str(twin) in it:
        t = it[str(twin)]
        it[k] = [name, t[1], t[2], [c]] + t[4:]
cap = {}
for lv, cats in g["caphras"].items():
    cap[lv] = {c: [keep(s) for s in v["stats"]] for c, v in cats.items()}

ip = T("tools/garmoth-crystal-icons.json")
icons = json.load(open(ip)) if os.path.exists(ip) else {}
cr = {}
for k, v in g["crystals"].items():
    if k == "0" or v.get("h"):
        continue
    st = v["st"] if isinstance(v["st"], dict) else {}
    s = keep(st)
    sets = [[x["set"], x.get("count", 1)] for x in (v.get("set") or []) if x.get("set")]
    # every stat line, for the picker's description (short ids like "hp", "acc", "eaam")
    allst = {a: b for a, b in st.items() if b}
    cr[k] = [v["n"], 1 if v["ls"] else 0, v["r"], s, sets or 0, allst, v.get("g") or "", v.get("t") or 0]
    p = T(f"public/icons/{k}.webp")
    if not os.path.exists(p) and k in icons:
        open(p, "wb").write(base64.b64decode(icons[k]))

sets = {k: {n: keep(s) for n, s in v.items() if keep(s)} for k, v in g["sets"].items()}
sets = {k: v for k, v in sets.items() if v}
# like garmoth: every required lightstone (but Iridescent) also accepts its Amplified version (id + 200)
req = lambda R: [r if isinstance(r, list) or r == 766101 else [r, r + 200] for r in R]
ls = [[x["name"], req(x["required"]), keep(x["stats"]), {a: b for a, b in x["stats"].items() if b}] for x in g["L"] if x.get("mode") == "combat"]
cls = {}
for k, v in g["cls"].items():
    spl = {s: a for s, a in (v.get("spl") or {}).items() if s in KEYS}
    cls[k] = [keep(v["stats"]), spl, v.get("dmg") or ""]

x = json.load(open(T("tools/garmoth-extra.json"), encoding="utf-8"))
pas = {}
for k, v in x["sp"].items():
    lv = [keep(l) for l in v["lv"]]
    if any(lv):
        pas[k] = [v["n"], v["cls"] or [], lv, v.get("type") or "all"]  # type: all / pre (awakening + succession) / succ (succession only)
cons = {}
for k, v in x["cons"].items():
    st = v["st"] if isinstance(v["st"], dict) else {}
    if st:  # every buff garmoth lists (some only add HP / stamina), so the list matches the game
        cons[k] = [v["n"], v["type"], keep(st), {a: b for a, b in st.items() if b}]
gf = [[f["fame"], keep(f["stats"])] for f in x["Ct"] if keep(f["stats"])]
out = {"cls": src["cls"], "it": it, "st": {"cap": cap, "cr": cr, "sets": sets, "ls": ls, "br": g["br"], "cls": cls, "gp": x["R"], "gf": gf, "pas": pas, "cons": cons}}
json.dump(out, open(T("public/gear.json"), "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
print("gear.json:", len(it), "items,", len(cr), "crystals,", len(ls), "lightstone combos")
