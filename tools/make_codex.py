"""Pictures of the Treasure Codex (public/codex, missing icons in public/icons, the Home card), cut from the game's own textures.
Run: python3 tools/make_codex.py <folder with the decoded textures>   (tex/, cx2/tex/ and codex/icons/ inside it; not in the repository)"""
import sys
from pathlib import Path
from PIL import Image, ImageEnhance
src = Path(sys.argv[1]); root = Path(__file__).resolve().parent.parent
out = root / "public/codex"; out.mkdir(exist_ok=True)
E = src / "tex/ui_texture/combine/etc"
A = Image.open(E / "combine_etc_treasure_book.png").convert("RGBA")
S = src / "cx2/tex/ui_texture/new_ui_common_forlua/window/stable"
def put(im, name, q=86): im.save(out / f"{name}.webp", quality=q, method=6)
def tone(im, stops):
    """Same picture in the site's colours: brightness -> a gradient of the site's palette, transparency kept."""
    g = im.convert("L"); L = []
    for ch in range(3):
        t = []
        for v in range(256):
            for (a, ca), (b, cb) in zip(stops, stops[1:]):
                if v <= b: t.append(round(ca[ch] + (cb[ch] - ca[ch]) * (v - a) / max(1, b - a))); break
        L.append(g.point(t))
    r = Image.merge("RGB", L).convert("RGBA"); r.putalpha(im.getchannel("A")); return r
SLATE = [(0, (14, 16, 21)), (60, (28, 31, 39)), (120, (60, 67, 82)), (255, (233, 236, 242))]
LIT = [(0, (16, 18, 24)), (60, (35, 39, 50)), (120, (84, 92, 110)), (255, (233, 236, 242))]
DONE = [(0, (17, 18, 22)), (60, (33, 34, 38)), (120, (88, 78, 58)), (255, (240, 226, 196))]
GOLD = [(0, (18, 18, 20)), (50, (38, 36, 36)), (110, (110, 91, 55)), (170, (210, 173, 94)), (255, (248, 232, 196))]
# UV rectangles of panel_window_treasure_guidebook.xml
tone(A.crop((2, 323, 1600, 1218)), [(0, (13, 15, 20)), (50, (21, 24, 31)), (110, (46, 52, 66)), (255, (180, 190, 210))]).convert("RGB").save(out / "bg.webp", quality=80, method=6)
for n, box in {"c": (1016, 1, 1402, 107), "c-on": (1016, 215, 1402, 321), "d": (1, 1, 387, 107), "d-on": (1, 215, 387, 321), "ring": (908, 1, 1015, 106),
               "ring0": (921, 108, 1015, 201), "deco": (675, 1, 828, 95), "frame": (829, 1, 907, 78), "sel": (675, 96, 721, 242), "mark": (675, 243, 720, 288)}.items():
    c = A.crop(box); put(tone(c, {"c": SLATE, "c-on": LIT, "d": DONE, "d-on": GOLD}[n]) if n in ("c", "c-on", "d", "d-on") else c, n, 92)
for a, b in {"archaeologists-map": "mapstand", "rich-merchants-ring": "jewlybox", "upgraded-compass": "compass", "upgraded-telescope": "telescope", "ebenruths-nol": "evenrusjewl",
             "krogdalos-sanctuary": "krogdalo", "lumaloft-lamp": "dongdonglamp", "star-of-nostos": "nostosstar", "ataniss-shining-bowl": "petfeeder"}.items():
    put(Image.open(E / f"combine_etc_treasure_book_object_{b}.png").convert("RGBA").crop((1, 1, 941, 661)), a, 84)
for a, b in {"arduanatt": 275, "dine": 273, "doom": 279}.items(): put(Image.open(S / f"horse_{b}.png").convert("RGBA").resize((88, 88), Image.LANCZOS), a, 90)
for f in sorted((src / "codex/icons").glob("*.webp")):
    if not (root / "public/icons" / f.name).exists() and not f.stem.startswith("450") and f.stem not in ("40770", "40771"):
        (root / "public/icons" / f.name).write_bytes(f.read_bytes()); print("icon", f.stem)
# Home card
bg = Image.open(out / "bg.webp").convert("RGBA").resize((1000, 560), Image.LANCZOS); bg = ImageEnhance.Brightness(bg).enhance(1.4)
o = Image.open(E / "combine_etc_treasure_book_object_mapstand.png").convert("RGBA").crop((1, 1, 941, 661)).crop((250, 0, 720, 330)).resize((570, 400), Image.LANCZOS)
bg.alpha_composite(o, (215, 40)); bg.convert("RGB").save(root / "public/hero/codex.webp", quality=84, method=6)
