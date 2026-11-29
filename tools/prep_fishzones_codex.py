"""Fishing zones from BDOCodex (tools/bdocodex-fishzones.json, read from its fish item pages:
zone outlines and the zones each fish is caught in). Zone names come from the game's region map
(the region covering most of the zone). Fish known only from waypoints (tools/fishing.json) are
added to the zone their spots fall in.
Needs /tmp-style inputs like prep_fishzones.py: <dir>/rm.bin, rm.json, world.json, worldmap.json.
Usage: python3 tools/prep_fishzones_codex.py <dir>
"""
import colorsys, collections, json, os, sys
import numpy as np
from PIL import Image, ImageDraw

src = sys.argv[1]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(root, "public", "fishzones")
W, H, SCALE = 2890, 2636, 4
meta_old = json.load(open(os.path.join(out, "zones.json")))
X0, Z0, X1, Z1 = (meta_old[k] for k in ("x0", "z0", "x1", "z1"))
d = json.load(open(os.path.join(root, "tools", "bdocodex-fishzones.json")))

zones = {}
for line in d["vec"].split("\n"):
    z, rs = line.split("|", 1)
    rings = []
    for r in rs.split("/"):
        v = list(map(int, r.split()))
        if len(v) < 6:
            continue
        pts = [(v[0], v[1])]
        for i in range(2, len(v) - 1, 2):
            pts.append((pts[-1][0] + v[i], pts[-1][1] + v[i + 1]))
        rings.append(pts)
    if rings:
        zones[int(z)] = rings
masks = {}
for z, rings in zones.items():
    m = np.zeros((H, W), bool)
    for r in rings:
        im = Image.new("1", (W, H), 0)
        ImageDraw.Draw(im).polygon(r, fill=1)
        m ^= np.array(im)
    if m.any():
        masks[z] = m

# game region under each zone, for the name
rm = json.load(open(os.path.join(src, "rm.json")))
grid = np.fromfile(os.path.join(src, "rm.bin"), dtype=np.uint16).reshape(rm["height"], rm["width"])
small = grid[SCALE // 2::SCALE, SCALE // 2::SCALE][:H, :W]
idx2key = {r["index"]: r["key"] for r in rm["regions"]}
regions = {int(r["urn"].rsplit(":", 1)[1]): r for r in json.load(open(os.path.join(src, "world.json")))["regions"]}

fish_in = collections.defaultdict(set)
for gid, a in d["fish"].items():
    for z in a:
        if int(z) in masks:
            fish_in[int(z)].add(int(gid))

order = sorted(masks, key=lambda z: -masks[z].sum())  # big first, small (hotspots) drawn over them
idx = np.zeros((H, W), np.uint8)
num = {z: i + 1 for i, z in enumerate(sorted(masks))}
for z in order:
    idx[masks[z]] = num[z]

# waypoint fish not covered by BDOCodex: zone where their spots fall
codex_fish = {int(g) for g in d["fish"]}
for f in json.load(open(os.path.join(root, "tools", "fishing.json"))).values():
    if not f.get("id") or f["id"] in codex_fish:
        continue
    for x, z in f["pts"]:
        u, v = int((x - X0) / (X1 - X0) * W), int((z - Z0) / (Z1 - Z0) * H)
        if 0 <= u < W and 0 <= v < H and idx[v, u]:
            zz = sorted(masks)[idx[v, u] - 1]
            fish_in[zz].add(f["id"])

out_zones = []
for z in sorted(masks):
    keys = collections.Counter(idx2key.get(int(k)) for k in small[masks[z]] if k)
    names = [regions.get(k, {}).get("name") for k, _ in keys.most_common(3) if k in regions]
    names = list(dict.fromkeys(n for n in names if n))
    r = regions.get(keys.most_common(1)[0][0], {}) if keys else {}
    sea = bool(r.get("ocean") or r.get("sea"))
    out_zones.append({"z": num[z], "id": z, "n": names[0] if names else f"Zone {z}", "near": names[1:3], "w": 1, "fresh": int(not sea), "f": sorted(fish_in[z])})

Image.fromarray(idx, "L").save(os.path.join(out, "idx.png"), optimize=True)
meta = {"w": W, "h": H, "x0": X0, "z0": Z0, "x1": X1, "z1": Z1, "zones": out_zones, "src": "BDOCodex",
        "note": "Fishing zones and their fish from BDOCodex; zone names from the game's regions."}
json.dump(meta, open(os.path.join(out, "zones.json"), "w"), separators=(",", ":"))
if os.path.exists(os.path.join(out, "overlay.webp")):
    os.remove(os.path.join(out, "overlay.webp"))
print(len(out_zones), "zones,", sum(len(z["f"]) for z in out_zones), "fish entries,", len({f for z in out_zones for f in z["f"]}), "fish")
