#!/usr/bin/env python3
"""Turn the bdoct-pack output (site-data.json, icons/, map/) into what the site serves.

    python3 tools/prep_game.py <unzipped-pack-dir>

Writes:
  public/game.json          compact items, merged recipes and nodes
  public/icons/<id>.webp    item icons (only items the site knows)
  public/map/<z>/<x>/<y>.webp  256px world-map tiles (2x2 of the extractor's 128px tiles)
  public/map/meta.json
"""
import json, os, re, shutil, sys
from collections import defaultdict
from itertools import groupby
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from desc import clean

src = sys.argv[1]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
pub = os.path.join(root, "public")
d = json.load(open(os.path.join(src, "site-data.json"), encoding="utf-8"))
items = {i["id"]: i for i in d["items"]}

# ---------------------------------------------------------------- recipes
# The extractor expands every "any of these" slot into one recipe per combination.
# Fold them back: two recipes merge when they differ in exactly one slot.
def merge(recs):
    cur = [tuple((frozenset([a]), c) for a, c in r) for r in recs]
    cur = list(dict.fromkeys(cur))
    changed = True
    while changed:
        changed = False
        for j in range(max((len(r) for r in cur), default=0)):
            buckets = defaultdict(list)
            for r in cur:
                if j >= len(r):
                    buckets[("short", r)].append(r)
                    continue
                key = (len(r), r[j][1], tuple(x for k, x in enumerate(r) if k != j))
                buckets[key].append(r)
            nxt = []
            for key, rs in buckets.items():
                if len(rs) == 1 or key[0] == "short":
                    nxt.extend(rs)
                    continue
                u = frozenset().union(*(r[j][0] for r in rs))
                base = list(rs[0])
                base[j] = (u, base[j][1])
                nxt.append(tuple(base))
                changed = True
            cur = list(dict.fromkeys(nxt))
    return cur

groups = defaultdict(list)
byprod = defaultdict(set)  # item -> items it can come out of as a byproduct
SHINING = 9733  # Shining Powder is what perfumes leave behind, but two perfume pages list it the other way round
for r in d["recipes"]:
    if r.get("bp") and r["bp"] != SHINING:
        byprod[r["o"]].add(r["bp"])
        continue
    groups[(r["o"], r["t"], r.get("s", ""))].append([tuple(x) for x in r["i"]])

def order(s):  # put the item that is a recipe output / lowest id first
    return sorted(s)

recipes = []
for (o, t, s), recs in groups.items():
    for m in merge(recs):
        ins = []
        for ids, c in m:
            ids = order(ids)
            ins.append([ids[0], c] + ([ids[1:]] if len(ids) > 1 else []))
        recipes.append([o, t, s, ins])
recipes.sort(key=lambda r: (r[0], r[1]))

# ---------------------------------------------------------------- items
out_items = {}
# The pack also carries every gear piece (for gear.json): here only what a recipe, a worker, a fishing spot,
# a grind spot or extra_items.json refers to.
xp = os.path.join(root, "tools", "extra_items.json")
extra = json.load(open(xp, encoding="utf-8")) if os.path.exists(xp) else {}
used = {int(k) for k in extra}
used |= {int(l) for l in open(os.path.join(root, "tools", "bdoct-pack", "extra-items.txt")) if l.strip().isdigit()}
for r in d["recipes"]:
    used.add(r["o"])
    used |= {x[0] & 0xFFFFFF for x in r["i"]} | {x[0] for x in r["i"]}
for n in d.get("nodes") or []:
    used |= set(n.get("p") or [])
for i in d["items"]:
    if i["id"] not in used and i.get("c") != "Fish":
        continue
    e = {"n": i["n"]}
    for k_in, k_out in (("g", "g"), ("c", "c"), ("mc", "mc"), ("ms", "ms"), ("gf", "gf"), ("gn", "gn"), ("v", "v"), ("bp", "bp")):
        if i.get(k_in) not in (None, "", [], 0):
            e[k_out] = i[k_in]
    if clean(i.get("d")):
        e["d"] = clean(i["d"])
    if i["id"] in byprod:
        e["by"] = sorted(byprod[i["id"]])
    out_items[i["id"]] = e

# worker products decoded from the raw tables (fallback when the pack has none)
np_path = os.path.join(root, "tools", "node_products.json")
if os.path.exists(np_path) and not any(n.get("p") for n in d.get("nodes") or []):
    npj = json.load(open(np_path, encoding="utf-8"))
    for gid, x in npj["items"].items():
        if int(gid) not in out_items:
            out_items[int(gid)] = {"n": x["n"], "g": x.get("g") or 0, "c": x.get("c") or ""}
    for n in d.get("nodes") or []:
        n["p"] = npj["byNode"].get(str(n["k"]), [])
nodes = []
for n in d.get("nodes") or []:
    for pid in n.get("p") or []:  # worker products -> item's node list
        e = out_items.get(pid)
        if e is not None and n["k"] not in e.setdefault("gn", []):
            e["gn"].append(n["k"])
    nodes.append([n["k"], n["n"], n.get("kind") or 0, 1 if n.get("main") else 0, round(n["x"]), round(n["z"]), n.get("l") or [], n.get("cp") or 0])

# items the site needs that the pack skipped (exist in the game but are in no recipe)
for gid, x in extra.items():
    out_items[int(gid)] = {**x, **out_items.get(int(gid), {})}

# fishing spots (waypoints by flockenberger/bdo-fish-waypoints, from the game's fishing bitmap)
fp = os.path.join(root, "tools", "fishing.json")
if os.path.exists(fp):
    for name, f in json.load(open(fp, encoding="utf-8")).items():
        gid = f.get("id")
        if not gid:
            continue
        e = out_items.get(gid)
        if e is None:
            e = out_items[gid] = {"n": name, "g": f.get("g") or 0, "c": "Fish"}
            if f.get("d") and "{TextBind" not in f["d"]:
                e["d"] = " ".join(re.sub(r"<PA[^>]*>", "", f["d"]).split())
        e["fs"] = f["pts"]

# ---------------------------------------------------------------- icons
icon_src = os.path.join(src, "icons")
icon_dst = os.path.join(pub, "icons")
os.makedirs(icon_dst, exist_ok=True)
n_ic = 0
for gid, e in out_items.items():
    p, q = os.path.join(icon_src, f"{gid}.webp"), os.path.join(icon_dst, f"{gid}.webp")
    if os.path.exists(p):
        shutil.copyfile(p, q)
    if os.path.exists(q):  # new in this pack, or kept from an earlier one (packs reuse icons)
        e["ic"] = 1
        n_ic += 1

# item weight in LT (game items table, extracted on the PC) — the calculator sums it
_wp = os.path.join(root, "tools", "item-weights.json")
if os.path.exists(_wp):
    _w = json.load(open(_wp))
    for _k, _e in out_items.items():
        if str(_k) in _w: _e["wt"] = _w[str(_k)]
json.dump({"v": 1, "items": out_items, "recipes": recipes, "nodes": nodes},
          open(os.path.join(pub, "game.json"), "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
# grind spots (bdolytics) are merged in by tools/prep_grind.py
import subprocess, sys
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "prep_grind.py")], check=False)
print(f"game.json: {len(out_items)} items, {len(recipes)} recipes (from {len(d['recipes'])}), {len(nodes)} nodes, {n_ic} icons")

# ---------------------------------------------------------------- map tiles
from PIL import Image
import numpy as np
mroot = os.path.join(src, "map", "world")
if os.path.isdir(mroot):
    meta = json.load(open(os.path.join(mroot, "meta.json")))
    zs = sorted(int(z) for z in os.listdir(mroot) if z.isdigit())
    ocean = tuple(meta.get("oceanColor", [27, 49, 51]))
    out_root = os.path.join(pub, "map")
    shutil.rmtree(out_root, ignore_errors=True)
    total = 0
    for z in zs[1:]:  # 256px level L = z-1
        L = z - 1
        tiles = {}
        zdir = os.path.join(mroot, str(z))
        for xs in os.listdir(zdir):
            for f in os.listdir(os.path.join(zdir, xs)):
                tiles[(int(xs), int(f[:-5]))] = os.path.join(zdir, xs, f)
        parents = {(x // 2, y // 2) for x, y in tiles}
        for X, Y in parents:
            img = Image.new("RGB", (256, 256), ocean)
            for qx in (0, 1):
                for qy in (0, 1):
                    p = tiles.get((2 * X + qx, 2 * Y + qy))
                    if p:
                        t = Image.open(p).convert("RGBA")
                        img.paste(t, (qx * 128, (1 - qy) * 128), t)  # north (odd y) on top
            # near-ocean pixels get the exact ocean colour, so tiles don't show seams against the background
            a = np.array(img).astype(np.int16)
            a[np.abs(a - np.array(ocean, dtype=np.int16)).max(axis=2) <= 9] = ocean
            img = Image.fromarray(a.astype(np.uint8))
            od = os.path.join(out_root, str(L), str(X))
            os.makedirs(od, exist_ok=True)
            img.save(os.path.join(od, f"{Y}.webp"), "WEBP", quality=78, method=4)
            total += 1
        print(f"map L{L}: {len(parents)} tiles")
    json.dump({"tile": 256, "worldZ0": meta["tileWorldSizeZ0"], "maxZoom": zs[-1] - 1, "ocean": list(ocean)},
              open(os.path.join(out_root, "meta.json"), "w"))
    print("map tiles:", total)
# fixed output counts (tools/outputs.json) are applied by tools/prep_outputs.py
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "prep_outputs.py")], check=False)
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "prep_vendors.py")], check=False)
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "prep_zones.py")], check=False)
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "prep_barter.py")], check=False)
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "prep_quests.py")], check=False)
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "prep_sources.py")], check=False)
