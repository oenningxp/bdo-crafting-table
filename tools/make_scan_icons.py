"""The gear import's picture sheet: every icon the reader (src/scan/gear.js) compares the game with, 32x32 each, in one file, plus the
list of what each picture can be. Run it again after new items or icons: python3 tools/make_scan_icons.py
Writes public/scan-icons-<hash>.webp, public/scan-gear-<hash>.json and src/scan/files.json (their names, read by build.py)."""
import glob, hashlib, io, json, math, pathlib
from PIL import Image
root = pathlib.Path(__file__).resolve().parent.parent; pub = root / "public"
G = json.loads(pathlib.Path(sorted(glob.glob(str(pub / "gear*.json")))[0]).read_text()); L = json.loads((pub / "life.json").read_text())
cells, seen = [], {}
def cell(i):
    p = pub / "icons" / f"{i}.webp"
    if not p.exists(): return -1
    a = Image.open(p).convert("RGBA"); bg = Image.new("RGBA", a.size, (20, 20, 24, 255)); bg.alpha_composite(a)
    a = bg.convert("RGB").resize((32, 32), Image.LANCZOS); h = hashlib.md5(a.tobytes()).digest()
    if h not in seen: seen[h] = len(cells); cells.append(a)
    return seen[h]
def rows(d, f):
    out = []
    for k, v in d.items():
        if int(k) >= 1_000_000_000: continue  # the planner's own copies of a game item
        c = cell(k)
        if c >= 0: out.append([int(k), c, *f(v)])
    return out
data = {
    "it": rows(G["it"], lambda v: [v[1], v[2] or 0, v[3] or 0]),                                     # id, cell, slot type, grade, classes
    "cr": rows({k: v for k, v in G["st"]["cr"].items() if not v[1]}, lambda v: [v[6] or ""]),        # id, cell, group
    "life": rows(L["it"], lambda v: [v[1], v[2] or 0, len(v[3])]),                                   # id, cell, slot type, grade, levels
    "lcr": rows({k: v for k, v in L["cr"].items() if not v[1]}, lambda v: []),
    "ls": [[int(k), v[0]] for k, v in G["st"]["cr"].items() if v[1] == 1],                           # lightstones: id, name (read as text)
    "sets": [x[0] for x in G["st"]["ls"]], "lsets": [x[0] for x in L["ls"]],                          # lightstone sets
    "lls": [[766101, "Iridescent Lightstone"]] + [[int(k), v[0]] for k, v in L["cr"].items() if v[1] == 1],
}
n = len(cells); w = math.ceil(math.sqrt(n)); sheet = Image.new("RGB", (w * 32, math.ceil(n / w) * 32))
for i, a in enumerate(cells): sheet.paste(a, (i % w * 32, i // w * 32))
data["w"] = w; data["n"] = n
b = io.BytesIO(); sheet.save(b, "WEBP", quality=90, method=6); img = b.getvalue(); js = json.dumps(data, separators=(",", ":")).encode()
for old in [*pub.glob("scan-icons-*.webp"), *pub.glob("scan-gear-*.json")]: old.unlink()
fi, fd = f"scan-icons-{hashlib.sha1(img).hexdigest()[:8]}.webp", f"scan-gear-{hashlib.sha1(js).hexdigest()[:8]}.json"
(pub / fi).write_bytes(img); (pub / fd).write_bytes(js); (root / "src/scan/files.json").write_text(json.dumps({"img": fi, "data": fd}) + "\n")
print(n, "pictures", len(img) // 1024, "KB", len(js) // 1024, "KB")
