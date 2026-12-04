"""Builds public/index.html from src/template.html + data files.
Run: python3 build.py"""
from pathlib import Path
root = Path(__file__).parent
t = (root / "src/template.html").read_text()
data = (root / "src/alchemy-data.js").read_text()
cooking = (root / "src/cooking.txt").read_text().strip()
processing = (root / "src/processing.txt").read_text().strip()
craft = (root / "src/crafthouse.txt").read_text().strip()
qr = (root / "src/qr.js").read_text().replace('if(typeof module!=="undefined")module.exports=QR;', "")
import hashlib
fz = root / "public/fishzones"
fzv = hashlib.sha1(b"".join((fz / f).read_bytes() for f in ("zones.json", "idx.png") if (fz / f).exists())).hexdigest()[:8]
# versioned copies: browsers and the desktop app's file cache never serve an old zone table
for old in list(fz.glob("zones.*.json")) + list(fz.glob("idx.*.png")):
    old.unlink()
for f in ("zones.json", "idx.png"):
    if (fz / f).exists():
        stem, ext = f.split(".")
        (fz / f"{stem}.{fzv}.{ext}").write_bytes((fz / f).read_bytes())
# gear data under a name that changes with its content: the desktop app keeps files it fetched once, so a new name is a fresh download
gsrc = root / "public/gear.json"
gearfile = "gear.json"
if gsrc.exists():
    gearfile = "gear-" + hashlib.sha1(gsrc.read_bytes()).hexdigest()[:8] + ".json"
    for old in (root / "public").glob("gear-*.json"):
        if old.name != gearfile: old.unlink()
    (root / "public" / gearfile).write_bytes(gsrc.read_bytes())
t = t.replace("%%GEARFILE%%", gearfile)
lsrc = root / "public/life.json"
lifefile = "life.json"
if lsrc.exists():
    lifefile = "life-" + hashlib.sha1(lsrc.read_bytes()).hexdigest()[:8] + ".json"
    for old in (root / "public").glob("life-*.json"):
        if old.name != lifefile: old.unlink()
    (root / "public" / lifefile).write_bytes(lsrc.read_bytes())
t = t.replace("%%LIFEFILE%%", lifefile)
# picture fingerprints: the desktop app keeps pictures it fetched once, and uses this list to
# fetch a picture again when it changed on the site (a fixed icon, a new boss picture…)
import json as _json
man = {}
for d in ("icons", "bosses", "buffs", "classes", "ui", "gather", "map/icons", "map/grind"):
    base = root / "public" / d
    if base.exists():
        for f in sorted(base.rglob("*")):
            if f.is_file() and f.suffix in (".webp", ".png"):
                man[str(f.relative_to(root / "public"))] = hashlib.sha1(f.read_bytes()).hexdigest()[:10]
(root / "public/assets.json").write_text(_json.dumps(man, separators=(",", ":")))
(root / "public/index.html").write_text(t.replace("%%DATA%%", data).replace("%%COOKING%%", cooking).replace("%%PROCESSING%%", processing).replace("%%CRAFT%%", craft).replace("%%QR%%", qr).replace("%%FZV%%", fzv).replace("%%PRIVACY%%", (root / "src/privacy.html").read_text().strip()))
# the same policy as a stand-alone page at /privacy (AdSense and Stripe want a real URL)
priv = (root / "src/privacy.html").read_text().strip()
(root / "public/privacy.html").write_text(f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Privacy Policy — BDO Crafting Table</title><link rel="icon" href="/favicon.ico"><link rel="canonical" href="https://bdocraft.com/privacy">
<style>body{{margin:0;background:#141518;color:#ddd6c5;font:16px/1.7 system-ui,sans-serif}}main{{max-width:820px;margin:0 auto;padding:28px 20px 60px}}h2,h3{{color:#e2c178}}a{{color:#e2c178}}.note{{color:#9a9488}}ul{{padding-left:22px}}header a{{text-decoration:none;font-weight:700}}</style></head>
<body><main><header><a href="/">← BDO Crafting Table</a></header>{priv}</main></body></html>
""")
print("public/index.html built")

# version stamp the desktop app checks to pull site-only updates (Ctrl+R in the app)
import json, time, hashlib
h = hashlib.sha1((root / "public/index.html").read_bytes() + (root / "public/game.json").read_bytes()).hexdigest()[:12]
vf = root / "public/site-version.json"
old = json.loads(vf.read_text()) if vf.exists() else {}
if old.get("h") != h:
    vf.write_text(json.dumps({"t": int(time.time()), "h": h}))
# app-version.json follows desktop/package.json, so it never falls behind a release
_ver = _json.loads((root / "desktop/package.json").read_text())["version"]
_rel = "https://github.com/oenningxp/bdo-crafting-table/releases/latest/download/"
(root / "public/app-version.json").write_text(_json.dumps({"version": _ver, "url": _rel + "BDO-Crafting-Table-Setup.exe", "linux": _rel + "BDO-Crafting-Table.AppImage"}))
# the worker's price sweep only needs the ids sold on the Central Market
_g = _json.loads((root / "public/game.json").read_text())
(root / "public/market-ids.json").write_text(_json.dumps(sorted((int(k) for k, v in _g["items"].items() if v.get("mc")))))
