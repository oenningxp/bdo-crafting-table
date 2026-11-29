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
(root / "public/index.html").write_text(t.replace("%%DATA%%", data).replace("%%COOKING%%", cooking).replace("%%PROCESSING%%", processing).replace("%%CRAFT%%", craft).replace("%%QR%%", qr).replace("%%FZV%%", fzv))
print("public/index.html built")

# version stamp the desktop app checks to pull site-only updates (Ctrl+R in the app)
import json, time, hashlib
h = hashlib.sha1((root / "public/index.html").read_bytes() + (root / "public/game.json").read_bytes()).hexdigest()[:12]
vf = root / "public/site-version.json"
old = json.loads(vf.read_text()) if vf.exists() else {}
if old.get("h") != h:
    vf.write_text(json.dumps({"t": int(time.time()), "h": h}))
