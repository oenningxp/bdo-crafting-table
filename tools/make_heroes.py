"""Pictures behind the title of each tab and of each Grind region (official pictures of the Black Desert site, its Adventurer's Guide and press releases).
    python3 -I tools/make_heroes.py <folder of the region sources (png)> <bdoct-abas*.json ...>      -> public/hero/<tab>.webp, public/hero/r-<region>.webp"""
import base64, io, json, os, runpy, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public/hero"); os.makedirs(OUT, exist_ok=True)
# region: source, x, y, width, height (logos are left out of the cut)
R = {"balenos": ("balenos", 0, 0, 1398, 700), "serendia": ("serendia", 0, 0, 1398, 700), "calpheon": ("calpheon", 0, 0, 1392, 700), "mediah": ("mediah", 0, 0, 1398, 700), "valencia": ("valencia", 60, 0, 1300, 700),
     "kamasylvia": ("kamasylvia", 0, 0, 1398, 700), "drieghan": ("drieghan", 60, 40, 1080, 600), "mountain-of-eternal-winter": ("winter", 0, 0, 1398, 700), "land-of-the-morning-light": ("seoul2", 0, 370, 1400, 417),
     "outer-edania": ("edania1", 0, 0, 1200, 430), "o-dyllita": ("ody1", 0, 0, 1400, 787), "ulukita": ("ulu1", 0, 0, 1400, 749)}
def save(i, n): i.convert("RGB").save(os.path.join(OUT, n + ".webp"), quality=76, method=6)
for k, (s, x, y, w, h) in R.items(): save(Image.open(os.path.join(sys.argv[1], s + ".png")).crop((x, y, x + w, y + h)), "r-" + k)
tabs = {}
for f in sys.argv[2:]: tabs.update(json.load(open(f)))          # later files win (the first one has the phone cut of three wallpapers)
for k, d in tabs.items():
    i = Image.open(io.BytesIO(base64.b64decode(d.split(",")[1])))
    if k == "processing": i = i.crop((0, 0, i.width, int(i.height * .9)))      # the game's progress bar
    save(i, k)
print("heroes:", len(R) + len(tabs))
