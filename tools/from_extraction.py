"""Brings a new game extraction into the tools/ inputs. Run it first, then prep_game.py, build_data.py and build.py.

    python3 tools/from_extraction.py <folder with bdoct-dados.zip and bdoct-icones.zip unzipped (data/, icons/)> [item id ...]

Extra item ids are items the site should carry from now on although no recipe uses them.
Writes: game-zones.json (official monster zones), extra_items.json, item-weights.json, public/icons/<id>.webp.
Prices, cron counts and drop rates are not in the game files.
"""
import json, os, re, shutil, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = lambda *p: os.path.join(root, *p)
src, add = sys.argv[1], [int(a) for a in sys.argv[2:]]
load = lambda p: json.load(open(p, encoding="utf-8"))
def save(p, v): json.dump(v, open(p, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
I = {i["id"]: i for i in load(os.path.join(src, "data", "items.json"))}
game, gear, life = load(T("public/game.json")), load(T("public/gear.json")), load(T("public/life.json"))
ICONS = next((p for p in (os.path.join(src, "icons"), os.path.join(src, "data", "icons")) if os.path.isdir(p)), src)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from desc import clean
urns = lambda v: [int(u.split(":")[-1]) for u in ((v or {}).get("urns") or [])]

# official monster zones: only what prep_zones.py reads
Z = [{"key": z.get("key", 0), "name": z["name"], "node": {k: v for k, v in z["node"].items() if k in ("key", "pos")},
      "totalAP": z["totalAP"], "totalDP": z["totalDP"], "effectiveLimit": z["effectiveLimit"], "sheetAP": z["sheetAP"], "sheetDP": z["sheetDP"],
      "loot": z.get("loot") or {}} for z in load(os.path.join(src, "data", "zones.json"))]
save(T("tools/game-zones.json"), Z)

# items in no recipe that the site still shows (new drops, quest items…)
X = load(T("tools/extra_items.json"))
ids = {int(k) for k in X} | set(add) | {i for z in Z for i in urns(z["loot"]) if str(i) not in game["items"]}
def entry(i):
    x = I[i]
    e = {"n": x["name"], "g": x.get("grade") or 0, "c": x.get("category") or ""}
    for a, b in (("marketCategory", "mc"), ("marketSubCategory", "ms"), ("buyPrice", "bp"), ("sellPrice", "sv")):
        if x.get(a): e[b] = x[a]
    d = clean(x.get("description"))
    if d: e["d"] = d
    return e
save(T("tools/extra_items.json"), {str(i): (entry(i) if i in I else X[str(i)]) for i in sorted(ids)})

W = load(T("tools/item-weights.json"))
for k in set(game["items"]) | {str(i) for i in ids}:
    w = I.get(int(k), {}).get("weight")
    if w: W[k] = w
save(T("tools/item-weights.json"), dict(sorted(W.items(), key=lambda x: int(x[0]))))

# items left only as a name in the client's text (removed from the game): drop_gone.py takes them off the site
old = load(T("tools/gone-items.json")) if os.path.exists(T("tools/gone-items.json")) else {}
gone = {k: v["n"] for k, v in game["items"].items() if I.get(int(k), {}).get("ghost")} | {k: n for k, n in old.items() if I.get(int(k), {}).get("ghost", True)}
save(T("tools/gone-items.json"), gone)

# icons the site doesn't have yet; garmoth's own ids (gear it lists before release) go by item name
byname = {}
for i, x in I.items():
    if i < 1 << 24 and x.get("icon") and x.get("name"): byname.setdefault(x["name"], i)
new, miss = 0, []
need = {k: v["n"] for k, v in game["items"].items()} | {str(i): (I.get(i) or {}).get("name") for i in ids} | {k: v[0] for k, v in gear["it"].items()}
need |= {k: v[0] for k, v in (life.get("it") or life.get("items") or {}).items()}
clones = T("tools/gear-clones.json")
if os.path.exists(clones): need |= {k: v[0] for k, v in load(clones).items()}
for k, name in need.items():
    dst = T("public/icons", k + ".webp")
    if os.path.exists(dst): continue
    x = I.get(int(k)) or I.get(byname.get(name))
    p = x and x.get("icon") and os.path.join(ICONS, re.sub(r"\.dds$", "", x["icon"].replace("\\", "/").lower()) + ".webp")
    if p and os.path.exists(p): shutil.copyfile(p, dst); new += 1
    else: miss.append((k, name))
print(f"zones {len(Z)}, extra items {len(ids)}, weights {len(W)}, new icons {new}, without icon: {miss[:12]}{'…' if len(miss) > 12 else ''} ({len(miss)})")
