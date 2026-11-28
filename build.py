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
(root / "public/index.html").write_text(t.replace("%%DATA%%", data).replace("%%COOKING%%", cooking).replace("%%PROCESSING%%", processing).replace("%%CRAFT%%", craft).replace("%%QR%%", qr))
print("public/index.html built")

# version stamp the desktop app checks to pull site-only updates (Ctrl+R in the app)
import json, time, hashlib
h = hashlib.sha1((root / "public/index.html").read_bytes() + (root / "public/game.json").read_bytes()).hexdigest()[:12]
vf = root / "public/site-version.json"
old = json.loads(vf.read_text()) if vf.exists() else {}
if old.get("h") != h:
    vf.write_text(json.dumps({"t": int(time.time()), "h": h}))
