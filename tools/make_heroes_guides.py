"""Pictures behind the title of the Guides (game files and the official GM Notes of 25 Mar 2022 for the four Carracks).
    python3 -I tools/make_heroes_guides.py <hero-src folder> <carrack.jpg>      -> public/hero/<guide>.webp"""
import os, sys
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public/hero")
S = sys.argv[1]
for n, f, box in (("alchemy-stones", S + "/combine_etc_event_vellsommon.jpg", (2, 2, 943, 556)), ("fitness", S + "/blackdesert_winter_loading_01.jpg", None),
                  ("royal-workshop", S + "/combine_etc_palacemanagement_bigimage_5.jpg", (2, 2, 957, 460)), ("carrack", sys.argv[2], None)):
    i = Image.open(f).convert("RGB"); i = i.crop(box) if box else i
    if i.width > 1600: i = i.resize((1600, round(i.height * 1600 / i.width)), Image.LANCZOS)
    i.save(os.path.join(OUT, n + ".webp"), quality=76, method=6); print(n, i.size)
