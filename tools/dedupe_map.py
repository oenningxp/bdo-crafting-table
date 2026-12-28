#!/usr/bin/env python3
"""Keep one of each repeated map square (plain sea, land without a picture) and list where the others go.
    python3 tools/dedupe_map.py            after tools/prep_game.py: removes the copies, writes src/js/17-map-same.js
    python3 tools/dedupe_map.py --restore  puts the copies back in public/map (before tools/make_region_art.py or make_map_clouds.py)
Cloudflare counts files, and about a third of the squares are copies of three pictures."""
import collections, hashlib, json, pathlib, re, shutil, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
MAP, OUT = ROOT / "public/map", ROOT / "src/js/17-map-same.js"

def restore():
    if not OUT.exists(): return 0
    n = 0
    for rep, runs in json.loads(re.search(r"const MSAME=(\{.*?\});", OUT.read_text())[1]).items():
        for r in runs.split(";"):
            z, x, a, b = map(int, r.split(","))
            for y in range(a, b + 1):
                t = MAP / f"{z}/{x}/{y}.webp"
                if not t.exists():
                    t.parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(MAP / (rep + ".webp"), t); n += 1
    return n

print("put back", restore())
if "--restore" not in sys.argv:
    H = collections.defaultdict(list)
    for f in sorted(MAP.glob("[0-9]*/*/*.webp")): H[hashlib.md5(f.read_bytes()).hexdigest()].append(tuple(int(v) for v in f.relative_to(MAP).with_suffix("").parts))
    same, gone = {}, 0
    for L in sorted((sorted(v) for v in H.values() if len(v) > 1), key=len, reverse=True):
        rep, runs = L[0], []
        for z, x, y in L[1:]:
            if runs and runs[-1][:2] == [z, x] and runs[-1][3] == y - 1: runs[-1][3] = y
            else: runs.append([z, x, y, y])
            (MAP / f"{z}/{x}/{y}.webp").unlink(); gone += 1
        same["/".join(map(str, rep))] = ";".join(",".join(map(str, r)) for r in runs)
    OUT.write_text("/* map squares that are copies of another one: picture → zoom,column,first row,last row (written by tools/dedupe_map.py) */\n"
                   "const MSAME=" + json.dumps(same, separators=(",", ":")) + ";\n"
                   'const MSQ=new Map();for(const [p,R] of Object.entries(MSAME))for(const r of R.split(";")){const [z,x,a,b]=r.split(",").map(Number);for(let y=a;y<=b;y++)MSQ.set(`${z}/${x}/${y}`,p)}\n')
    print("removed", gone, "left", len(list(MAP.glob("[0-9]*/*/*.webp"))))
