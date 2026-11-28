"""Builds public/index.html from src/template.html + data files.
Run: python3 build.py"""
from pathlib import Path
root = Path(__file__).parent
t = (root / "src/template.html").read_text()
data = (root / "src/alchemy-data.js").read_text()
cooking = (root / "src/cooking.txt").read_text().strip()
(root / "public/index.html").write_text(t.replace("%%DATA%%", data).replace("%%COOKING%%", cooking))
print("public/index.html built")
