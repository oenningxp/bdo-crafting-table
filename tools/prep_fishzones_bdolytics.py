"""Fishing zones from bdolytics (tools/bdolytics-fishing.json, read from its map: zone names,
outlines and drop tables per category, plus hotspots). Writes public/fishzones/{zones.json, idx.png}.
Usage: python3 tools/prep_fishzones_bdolytics.py
"""
import json, os
import numpy as np
from PIL import Image, ImageDraw

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(root, "public", "fishzones")
W, H = 2890, 2636
X0, Z0, X1, Z1 = -2047506.8714330166, 2047367.9513248305, 1433454.1010480688, -1128114.8767181993
d = json.load(open(os.path.join(root, "tools", "bdolytics-fishing.json")))
FLIP = round(2 * Z0 * W / (X1 - X0))

masks = {}
for line in d["vec"].split("\n"):
    c, rs = line.split("|", 1)
    m = np.zeros((H, W), bool)
    for r in rs.split("/"):
        v = list(map(int, r.split()))
        if len(v) < 6:
            continue
        pts = [(v[0], v[1])]
        for i in range(2, len(v) - 1, 2):
            pts.append((pts[-1][0] + v[i], pts[-1][1] + v[i + 1]))
        # bdolytics stores (x, -z): the file was encoded as if z were the world z, so mirror it back
        pts = [(x, FLIP - y) for x, y in pts]
        im = Image.new("1", (W, H), 0)
        ImageDraw.Draw(im).polygon(pts, fill=1)
        m ^= np.array(im)
    if m.any():
        masks[c] = m

info = {z["c"]: z for z in d["zones"]}
cs = sorted(masks, key=lambda c: info.get(c, {}).get("n", c))
num = {c: i + 1 for i, c in enumerate(cs)}
idx = np.zeros((H, W), np.uint8)
for c in sorted(masks, key=lambda c: -masks[c].sum()):  # small zones drawn last stay on top
    idx[masks[c]] = num[c]
assert len(cs) < 256

CATS = ["price", "rare", "big", "general", "treasure"]
zones = []
for c in cs:
    z = info.get(c, {"n": c})
    # weight 0 = caught there but the rate isn't known: kept, shown without a percentage
    drops = {k: [[i, round(s, 4) if w and s else 0] for i, s, w in z.get(k, [])] for k in CATS}
    zones.append({"z": num[c], "c": c, "n": z["n"], "d": {k: v for k, v in drops.items() if v},
                  "f": sorted({i for k in CATS for i, s in drops[k]})})
def region_name(mask):
    try:
        import collections
        rm = json.load(open("/tmp/rm.json"))
        grid = np.fromfile("/tmp/rm.bin", dtype=np.uint16).reshape(rm["height"], rm["width"])[2::4, 2::4][:H, :W]
        i2k = {r["index"]: r["key"] for r in rm["regions"]}
        regs = {int(r["urn"].rsplit(":", 1)[1]): r.get("name") for r in json.load(open("/tmp/world.json"))["regions"]}
        k = collections.Counter(int(x) for x in grid[mask] if x).most_common(1)
        return regs.get(i2k.get(k[0][0]), "Fishing zone") if k else "Fishing zone"
    except Exception:
        return "Fishing zone"

# fill gaps from BDOCodex (harpoon/Great Ocean fish bdolytics lists elsewhere) and the waypoints:
# a fish is added, as "other", to the bdolytics zones that cover its BDOCodex zone or its known spots
zi = {z["z"]: z for z in zones}
names = {}
try:
    g = json.load(open(os.path.join(root, "public", "game.json")))["items"]
    names = {int(k): v.get("n") for k, v in g.items()}
except Exception:
    pass
have = {names.get(f, f) for z in zones for f in z["f"]}
# the catch-all "Other Regions - Terrain Default" covers whatever no other zone covers: never fill it
default = {z["z"] for z in zones if z["n"].lower().startswith(("other regions", "out-of-bounds"))}
free = (idx == 0) | np.isin(idx, list(default))
def add(zn, fid):
    z = zi.get(int(zn))
    if z and z["z"] not in default and fid not in z["f"]:
        z["f"].append(fid)
        z["d"].setdefault("other", []).append([fid, 0])
cx = os.path.join(root, "tools", "bdocodex-fishzones.json")
cm = {}
if os.path.exists(cx):
    c = json.load(open(cx))
    cm = {}
    for line in c["vec"].split("\n"):
        k, rs = line.split("|", 1)
        m = np.zeros((H, W), bool)
        for r in rs.split("/"):
            v = list(map(int, r.split()))
            if len(v) < 6:
                continue
            pts = [(v[0], v[1])]
            for i in range(2, len(v) - 1, 2):
                pts.append((pts[-1][0] + v[i], pts[-1][1] + v[i + 1]))
            im = Image.new("1", (W, H), 0)
            ImageDraw.Draw(im).polygon(pts, fill=1)
            m ^= np.array(im)
        cm[k] = m
    for gid, zs in c["fish"].items():
        fid = int(gid)
        if names.get(fid, fid) in have:
            continue
        for k in zs:
            m = cm.get(k)
            if m is None or not m.any():
                continue
            vals, cnt = np.unique(idx[m], return_counts=True)
            for v, n in zip(vals, cnt):
                if v and v not in default and "Terrain Default" not in zi[int(v)]["n"] and n >= 0.25 * m.sum():
                    add(v, fid)
miss_pts = 0
for f in json.load(open(os.path.join(root, "tools", "fishing.json"))).values():
    fid = f.get("id")
    if not fid or names.get(fid, fid) in have:
        continue
    for x, zz in f["pts"]:
        u, v = int((x - X0) / (X1 - X0) * W), int((zz - Z0) / (Z1 - Z0) * H)
        if not (0 <= u < W and 0 <= v < H):
            continue
        if free[v, u] and cx and os.path.exists(cx):
            # outside every bdolytics zone (e.g. Land of the Morning Light): use the BDOCodex zone there
            k = next((k for k, m in cm.items() if m[v, u]), None)
            if k is not None:
                n = len(zones) + 1
                fill = cm[k] & free
                if n < 256 and fill.any():
                    idx[fill] = n
                    free &= ~fill
                    zone = {"z": n, "c": "codex-" + k, "n": region_name(fill), "d": {}, "f": []}
                    zones.append(zone)
                    zi[n] = zone
        if not free[v, u]:
            add(idx[v, u], fid)
        else:
            miss_pts += 1
for z in zones:
    z["f"].sort()
print("waypoints outside every zone:", miss_pts)

hot = [{"n": h["n"], "x": (h["a"][0] + h["b"][0]) / 2, "z": -(h["a"][1] + h["b"][1]) / 2, "lv": h["lv"], "i": [i for i, r in h["i"]]} for h in d["hot"]]

Image.fromarray(idx, "L").save(os.path.join(out, "idx.png"), optimize=True)
json.dump({"w": W, "h": H, "x0": X0, "z0": Z0, "x1": X1, "z1": Z1, "zones": zones, "hot": hot, "src": "bdolytics"},
          open(os.path.join(out, "zones.json"), "w"), separators=(",", ":"))
print(len(zones), "zones,", len({f for z in zones for f in z["f"]}), "items,", len(hot), "hotspots")
