"""Region covers of the Grind tab: cuts the official pictures (Adventurer's Guide of the Black Desert site, Pearl Abyss press releases) to 16:9.
    python3 tools/make_region_covers.py <folder with the source pictures as png>      -> public/regions/city/<region>.webp"""
import os, sys
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public/regions/city")
os.makedirs(OUT, exist_ok=True)
# region: source, x, y, width (logos and characters are left out of the cut)
C = {"balenos": ("balenos", 0, 0, 1398), "serendia": ("serendia", 0, 0, 1398), "calpheon": ("calpheon", 0, 0, 1392), "mediah": ("mediah", 0, 0, 1398), "valencia": ("valencia", 60, 0, 1300),
     "kamasylvia": ("kamasylvia", 0, 0, 1398), "drieghan": ("drieghan", 60, 40, 1080), "mountain-of-eternal-winter": ("winter", 0, 0, 1398), "land-of-the-morning-light": ("seoul2", 356, 398, 688),
     "outer-edania": ("edania1", 400, 0, 730), "inner-edania": ("edania3", 560, 60, 840), "o-dyllita": ("ody1", 0, 0, 1400), "ulukita": ("ulu1", 690, 0, 710)}
for k, (s, x, y, w) in C.items():
    i = Image.open(os.path.join(sys.argv[1], s + ".png")); h = w * 9 // 16
    assert x + w <= i.width and y + h <= i.height, (k, i.size)
    i.crop((x, y, x + w, y + h)).resize((960, 540), Image.LANCZOS).save(os.path.join(OUT, k + ".webp"), quality=80, method=6)
print("region covers:", len(C))
