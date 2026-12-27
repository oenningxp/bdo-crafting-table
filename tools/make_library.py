"""The Lightstones, Journals, Knowledge and Class Skills tabs.
Run after a new extraction: python3 tools/make_library.py <extraction data folder> <picture sheets folder>
Writes public/lib/<version>/*.json and *.webp (a new name for new content: the desktop app keeps files it fetched once). The pages: src/js/12b-lightstones.js, 12c-library.js."""
import json, re, sys, shutil, collections
from pathlib import Path
D, PK = Path(sys.argv[1]), Path(sys.argv[2]); ROOT = Path(__file__).resolve().parent.parent; OUT = ROOT / "public/lib/new"
shutil.rmtree(ROOT / "public/lib", ignore_errors=True); OUT.mkdir(parents=True)
load = lambda n: json.load(open(D / n, encoding="utf-8"))
cl = lambda s: re.sub(r"\{TextBind:[^}]*\}", "", re.sub(r"<[^>]*>", "", s or "")).replace("{KeyBind:Manufacture}", "L").strip()
flat = lambda s: re.sub(r"\s*\n\s*", " ", cl(s))
def put(n, o): (OUT / n).write_text(json.dumps(o, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
num = lambda v: f"{v:g}"
def stat(s): return f'{s["stat"]} {s["op"]}{num(s["value"])}{(" " if s.get("unit") not in (None, "%") else "") + (s.get("unit") or "")}'
# ---- lightstones: [name, [stones], [effects], [filters]]
LIFE = ["Gathering", "Fishing", "Hunting", "Cooking", "Alchemy", "Processing", "Training", "Trading", "Farming", "Sailing", "Bartering"]
sets = []
for c in load("lightstone_combinations.json")["combinations"]:
    E = [stat(s) for s in c["effects"]["stats"]["stats"]]; t = "; ".join(E); f = {k for k in LIFE if re.search(k, t)}
    if "Mount EXP" in t: f.add("Training")
    if "Auto-fishing" in t or "Rare Fish" in t: f.add("Fishing")
    if "Matchlock" in t: f.add("Hunting")
    if re.search(r"Life (EXP|Skill)", t): f.add("All life skills")
    life = bool(f)
    if not life:
        for k, r in (("Monsters", "Against (Monsters|Demi|Kama|Edan)|Monster Damage"), ("Humans & Adventurers", "Against (Humans|Adventurers)"), ("AP & Accuracy", "^All AP|; All AP|Accuracy|Extra Damage|Critical"), ("Defense & HP", "All Damage Reduction|Evasion|Max HP|Resistance"), ("EXP", "(Combat|Skill) EXP"), ("Utility", "Weight|Drop Rate|Movement|Jump|Fall|Karma|Knowledge|Stamina|Rage|MP/WP")):
            if re.search(r, t): f.add(k)
    sets.append([cl(c["name"]).split("] [")[0].strip("[]"), [int(u.split(":")[-1]) for u in c["required"]["urns"]], E, sorted(f), int(life)])
put("lightstones.json", {"s": sets}); print("lightstone sets", len(sets), sum(x[4] for x in sets), "life")
# ---- adventure logs
B = {0: "All AP +{}", 1: "All DP +{}", 2: "Max HP +{}", 4: "Max Stamina +{}", 5: "Weight Limit +{} LT", 6: "Inventory +{}", 7: "All Accuracy +{}", 8: "All Evasion +{}", 9: "Enhancement Chance +{}"}
J = []
for j in load("adventure_journals.json")["journals"]:
    bk = []
    for b in j["books"]:
        L = [x for x in cl(b["name"]).split("\n") if x]
        bk.append([L[0], flat(b.get("requirement")), [[p["quest"]["id"], flat(p["quest"]["name"]), "; ".join(x for x in flat(p["quest"]["objective"]).split(";") if x.strip()).replace(";  ", "; "), p["quest"].get("giver") or "",
                   B[p["bonus"]["type"]].format(p["bonus"]["value"]) if p.get("bonus") and p["bonus"]["type"] in B else ""] for p in b["pages"]], int(re.search(r"(\d+)$", b.get("icon") or "").group(1)) if re.search(r"(\d+)$", b.get("icon") or "") else 0])
    J.append([j["key"], cl(j["name"]), flat(j.get("description")), bk])
put("journals.json", J); print("journals", len(J), "chapters", sum(len(b[2]) for j in J for b in j[3]))
# ---- knowledge: themes [key, name, parent index], entries [name, theme index, how to get it, picture, item id]
k = load("knowledge.json"); im = json.load(open(PK / "know.json"))["im"]; miss = set(json.load(open(PK / "know.json"))["miss"]); T = {t["urn"]: t for t in k["themes"]}
E = [e for e in k["entries"] if e.get("name") and e["theme"] in T]
used = set()
for e in E:
    u = e["theme"]
    while u in T and u not in used: used.add(u); u = T[u].get("parent")
TL = [t for t in k["themes"] if t["urn"] in used]; ix = {t["urn"]: i for i, t in enumerate(TL)}
pic = lambda p: im[p] if p in im and p not in miss else im["ui_artwork/collected_study.webp"]
acq = lambda s: re.sub(r"^Can be obtained through \[(\w+)\]\s*", r"\1: ", flat(s)).rstrip(": ")
rows = sorted(([flat(e["name"]), ix[e["theme"]], acq(e.get("acquisition")), pic(e["image"]), *([int(e["item"].split(":")[-1])] if e.get("item") else [])] for e in E), key=lambda r: (r[1], r[0].lower()))
put("knowledge.json", {"t": [[flat(t.get("name") or "Other"), ix.get(t.get("parent"), -1)] for t in TL], "e": rows}); print("knowledge", len(rows), "themes", len(TL))
for f in PK.glob("k-*.webp"): shutil.copy(f, OUT / f.name)
# ---- class skills: one file per class
CLS = {0: "Warrior", 1: "Hashashin", 2: "Sage", 3: "Wukong", 4: "Ranger", 5: "Guardian", 6: "Scholar", 7: "Drakania", 8: "Sorceress", 9: "Nova", 10: "Corsair", 11: "Lahn", 12: "Berserker", 15: "Maegu", 16: "Tamer", 17: "Shai", 19: "Striker", 20: "Musa", 21: "Maehwa", 23: "Mystic", 24: "Valkyrie", 25: "Kunoichi", 26: "Ninja", 27: "Dark Knight", 28: "Wizard", 29: "Archer", 30: "Woosa", 31: "Witch", 32: "Seraph", 33: "Dosa", 34: "Deadeye"}
REQ = re.compile(r"^(Preceding|Prerequisite|Precedent|Skills? you cannot|Main weapon skills? you|Succession skills? you|Weapon:|Auto-learn|\[)", re.I)
def split_desc(d):   # what the skill does | what it needs (and what it locks)
    text, req = [], []
    for l in (x.strip() for x in cl(d).split("\n")):
        if not l: continue
        if REQ.match(l):
            l = "Learned automatically" if l.lower().startswith("auto-learn") and len(l) < 14 else re.sub(r"^Skills? you cannot learn after learning this skill", "Can't be combined with", re.sub(r"\s+", " ", l))
            if l[0] == "[" and req: req[-1] += " " + l
            elif l[0] == "[" : text.append(l)
            else: req.append(l)
        elif req and not text and (req[-1].endswith((",", ":")) or req[-1].count("[") > req[-1].count("]")): req[-1] += " " + l
        else: text.append(l)
    return " ".join(text), req
s = load("class_skills.json"); IC = json.load(open(PK / "skills.json")); G = {g["key"]: g for g in s["groups"]}; idx = {}
for c, nm in sorted(CLS.items(), key=lambda t: t[1]):
    order = {}
    for t in s["trees"]:
        if t["classType"] == c:
            for cell in t["cells"]:
                if cell.get("group") in G: order.setdefault(cell["group"], (0 if t["kind"] == "combat" else 1, cell["y"], cell["x"]))
    R = []
    for key, g in G.items():
        if c not in g["classes"] or not g["ranks"][0].get("name"): continue
        r0 = g["ranks"][0]; raw = r0["name"]; n = flat(raw); prime = "eb9261" in raw.lower(); o = order.get(key, (2, 0, key))
        kind = 3 if r0["kind"] == 2 else 2 if prime else o[0] if o[0] < 2 else (1 if re.match("Core|Flow", n) else 0)
        ranks = []
        for r in g["ranks"]:
            st = ((r.get("effects") or {}).get("stats") or {}).get("stats") or []
            desc, req = split_desc(r.get("description")); x = [flat(r.get("name") or n), desc]
            if st or req: x.append([stat(y) for y in st])
            if req: x.append(req)
            ranks.append(x)
        base = re.sub(r" [IVX]+$", "", n) if len(ranks) > 1 else n
        R.append((kind, o, [base, kind, (IC["s"].get(str(r0["skillNo"])) or ["", 0]), ranks]))
    R.sort(key=lambda x: (x[0], x[1])); R = [x[2] for x in R]; slug = nm.lower().replace(" ", "-"); put(f"skills-{slug}.json", R); idx[slug] = [nm, len(R)]
put("skills.json", {"c": idx, "n": IC["n"]}); print("classes", len(idx), idx)
for f in PK.glob("sk-*.webp"): shutil.copy(f, OUT / f.name)
import hashlib
v = hashlib.sha1(b"".join(f.read_bytes() for f in sorted(OUT.iterdir()))).hexdigest()[:8]; OUT.rename(OUT.parent / v); print("version", v)
