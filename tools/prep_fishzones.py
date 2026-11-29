"""Fishing zones layer for the map.

Zones are the game's own regions (regionmap_new from the client). A zone lists
the fish whose known waypoints (tools/fishing.json, 5 per fish) fall inside it,
so the lists are partial.

Inputs: <dir>/rm.bin + rm.json  (decoded region map, see tools/rmdump: copy it into
bdo-data-extractor/cmd/rmdump and run it on regionmap_new.bmp.bkd/.rid),
<dir>/world.json, <dir>/worldmap.json (extractor outputs).
Usage: python3 tools/prep_fishzones.py <dir>
Writes public/fishzones/{zones.json, overlay.webp, idx.png}.
"""
import colorsys, json, os, re, sys
import numpy as np
from PIL import Image

src = sys.argv[1]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(root, "public", "fishzones")
os.makedirs(out, exist_ok=True)
SCALE = 4  # one overlay pixel = 4x4 region-map pixels (about 12 m)

rm = json.load(open(os.path.join(src, "rm.json")))
W, H = rm["width"], rm["height"]
grid = np.fromfile(os.path.join(src, "rm.bin"), dtype=np.uint16).reshape(H, W)
idx2key = {r["index"]: r["key"] for r in rm["regions"]}
T = json.load(open(os.path.join(src, "worldmap.json")))["transform"]
regions = {int(r["urn"].rsplit(":", 1)[1]): r for r in json.load(open(os.path.join(src, "world.json")))["regions"]}
fish = json.load(open(os.path.join(root, "tools", "fishing.json")))

def key_at(x, z):
    px = T["px"][0] * x + T["px"][1] * z + T["px"][2]
    py = T["py"][0] * x + T["py"][1] * z + T["py"][2]
    ix, iy = int(px + .5), int(py + .5)
    if 0 <= ix < W and 0 <= iy < H:
        return idx2key.get(int(grid[iy, ix]))

# fish per region
by_key = {}
for f in fish.values():
    if not f.get("id"):
        continue
    for x, z in f["pts"]:
        k = key_at(x, z)
        if k:
            by_key.setdefault(k, set()).add(f["id"])

# Freshwater: each territory has one fish table for its rivers and lakes (community guides,
# e.g. GrumpyG/Eminent's fishing guide), so a river fish seen anywhere in a territory is
# listed in every river/lake zone of that territory. Sea zones keep only what was seen there.
SEA_NAME = re.compile(r"Sea|Ocean|Coast|Beach|Pier|Port|Harbor|Bay|Gulf|Strait|Island|Isle|Margoria", re.I)
FRESH_NAME = re.compile(r"River|Lake|Falls|Pond|Spring|Stream|Swamp|Marsh|Waterway|Reservoir|Oasis|Brook|Lagoon", re.I)
def is_sea(k):
    r = regions.get(k, {})
    return bool(r.get("ocean") or r.get("sea") or SEA_NAME.search(r.get("name", "")))
fish_regions = {}
for f in fish.values():
    if f.get("id"):
        fish_regions[f["id"]] = [k for k in (key_at(x, z) for x, z in f["pts"]) if k]
# Kamasylvia is the known exception: its waters have several tables (BDO wiki), so no sharing there
no_share = {r.get("territory") for r in regions.values() if r.get("name") in ("Grána", "Old Wisdom Tree", "O'draxxia")}
fresh_by_terr = {}
for fid, ks in fish_regions.items():
    if ks and not any(is_sea(k) for k in ks):
        for k in ks:
            t = regions.get(k, {}).get("territory")
            if t:
                fresh_by_terr.setdefault(t, set()).add(fid)
direct = {k: set(v) for k, v in by_key.items()}
for k, r in regions.items():
    t = r.get("territory")
    if t in fresh_by_terr and t not in no_share and not is_sea(k) and (k in by_key or FRESH_NAME.search(r.get("name", ""))):
        by_key.setdefault(k, set()).update(fresh_by_terr[t])

WATER = re.compile(r"Sea|River|Lake|Falls|Pond|Bay|Lagoon|Ocean|Coast|Beach|Spring|Stream|Swamp|Marsh|Waterway|Reservoir|Cove|Strait|Harbor|Port|Gulf|Delta|Shore|Water|Oasis|Brook|Pier", re.I)
keys = sorted(by_key, key=lambda k: regions.get(k, {}).get("name", ""))
if len(keys) > 254:
    sys.exit("too many zones for an 8-bit index")
zones = []
key2z = {}
for i, k in enumerate(keys, 1):
    r = regions.get(k, {})
    water = bool(r.get("ocean") or r.get("sea") or WATER.search(r.get("name", "")))
    key2z[k] = i
    zones.append({"z": i, "key": k, "n": r.get("name") or f"Region {k}", "w": int(water), "f": sorted(by_key[k]), "fresh": int(not is_sea(k))})

# region index -> zone number, then downscale (nearest)
lut = np.zeros(65536, dtype=np.uint8)
for idx, k in idx2key.items():
    if k in key2z:
        lut[idx] = key2z[k]
small = lut[grid[SCALE // 2::SCALE, SCALE // 2::SCALE]]
h, w = small.shape
Image.fromarray(small, "L").save(os.path.join(out, "idx.png"), optimize=True)

# coloured overlay: fill + a stronger edge
pal = np.zeros((256, 4), dtype=np.uint8)
for zz in zones:
    hue = (zz["z"] * 0.618034) % 1
    r, g, b = colorsys.hsv_to_rgb(hue, .55, .95)
    pal[zz["z"]] = [int(r * 255), int(g * 255), int(b * 255), 110 if zz["w"] else 55]
rgba = pal[small]
edge = np.zeros_like(small, dtype=bool)
edge[1:, :] |= small[1:, :] != small[:-1, :]
edge[:-1, :] |= small[:-1, :] != small[1:, :]
edge[:, 1:] |= small[:, 1:] != small[:, :-1]
edge[:, :-1] |= small[:, :-1] != small[:, 1:]
edge &= small > 0
rgba[edge, 3] = 230
Image.fromarray(rgba, "RGBA").save(os.path.join(out, "overlay.webp"), lossless=True, quality=100, method=6)

# where the image sits in world coordinates (the transform has a negligible shear)
ax, cx = T["px"][0], T["px"][2]
bz, cz = T["py"][1], T["py"][2]
meta = {"w": w, "h": h, "x0": (0 - cx) / ax, "z0": (0 - cz) / bz, "x1": (W - cx) / ax, "z1": (H - cz) / bz,
        "zones": zones, "note": "Zones are the game's regions. Sea zones list the fish whose known spots fall in them; rivers and lakes share one fish table per territory. Lists can be incomplete."}
json.dump(meta, open(os.path.join(out, "zones.json"), "w"), separators=(",", ":"))
print(f"{len(zones)} zones ({sum(z['w'] for z in zones)} water), overlay {w}x{h}")
