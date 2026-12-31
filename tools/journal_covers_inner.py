"""Painted covers of the seven Inner Edania books: python3 tools/journal_covers_inner.py <folder with combine_etc_edania_mainquest_3.png and _4.png>
Adds a cover sheet (c1.webp) to the packed journals and points the books at it. Run after tools/make_journals.py. Safe to run again."""
import hashlib, json, shutil, sys
from pathlib import Path
import numpy as np
from PIL import Image
R = Path(__file__).resolve().parent.parent / "public/journal"; D = next(d for d in R.iterdir() if d.is_dir()); S = Path(sys.argv[1])
AT = [(3, 1, 1), (3, 989, 1), (3, 495, 340), (3, 495, 679), (3, 1, 1018), (4, 1, 1), (4, 989, 1)]   # Prologue, Agris, Marctanan, Elion, Aal, Hadum, Epilogue (texturestring_combine.xml, Castle*_Normal)
W, H = 190, 262; sh = Image.new("RGBA", (W * 7, H), (0, 0, 0, 0))
for n, (f, x, y) in enumerate(AT):
    im = Image.open(S / f"combine_etc_edania_mainquest_{f}.png").convert("RGBA").crop((x, y, x + 246, y + 338)).resize((W, H), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32); rgb = a[..., :3]; l = (rgb @ [.299, .587, .114]) / 255   # same calm tone as the other painted covers
    hi = np.clip((l - .52) / .3, 0, 1)[..., None]; b = np.array([26, 32, 43]) + (np.array([118, 134, 164]) - [26, 32, 43]) * np.clip(l * 1.25, 0, 1)[..., None]
    a[..., :3] = rgb * .72 + (b * (1 - hi) + np.array([214, 179, 98]) * hi) * .28; sh.paste(Image.fromarray(a.clip(0, 255).astype("uint8"), "RGBA"), (n * W, 0))
sh.save(D / "c1.webp", quality=80, method=3)
p = D / "index.json"; v = json.loads(p.read_text(encoding="utf-8")); v["z"]["c"] = [v["z"]["c"][0], [W * 7, H]]
bk = next(s for s in v["s"] if s[1] == "Inner Edania")[3]; assert len(bk) == 7
for n, b in enumerate(bk): b[2] = [1, n * W, 0, W, H]
p.write_text(json.dumps(v, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
ver = hashlib.sha1(b"".join(f.read_bytes() for f in sorted(D.iterdir()))).hexdigest()[:8]; D.rename(R / ver); print("version", ver)
