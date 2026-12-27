"""Pictures of the four codex treasures that have no furniture in the game (infinite potions, La Orzeca, Nouverikant).
Run: python3 tools/codex_extra_art.py <folder with the decoded textures>   (treasure4/ inside it)"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageEnhance
S = Path(sys.argv[1]) / "treasure4"; O = Path(__file__).resolve().parent.parent / "public/codex"
W, H = 940, 660
def soft(w, h, pad, r):   # feathered rectangle mask
    m = Image.new("L", (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((pad, pad, w - pad, h - pad), r, fill=255); return m.filter(ImageFilter.GaussianBlur(pad / 2.2))
def glow(col, rad, a):
    g = Image.new("L", (W // 4, H // 4), 0); c = (W // 8, H // 8); r = rad // 4; ImageDraw.Draw(g).ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=a)
    im = Image.new("RGBA", (W, H), (*col, 0)); im.putalpha(g.filter(ImageFilter.GaussianBlur(r / 3.4)).resize((W, H), Image.BICUBIC)); return im
E = Image.open(S / "combine_etc_event_potion.png").convert("RGB")
for name, cx, cy, r, col in (("ornettes-spirit-essence", 283, 231, 71, (226, 96, 44)), ("odores-spirit-essence", 672, 124, 66, (60, 160, 226))):
    d = 430; c = E.crop((cx - r, cy - r, cx + r, cy + r)).resize((d, d), Image.LANCZOS).filter(ImageFilter.UnsharpMask(3, 90, 2))
    m = Image.new("L", (d * 2, d * 2), 0); ImageDraw.Draw(m).ellipse((6, 6, d * 2 - 6, d * 2 - 6), fill=255); m = m.resize((d, d), Image.LANCZOS)
    im = glow(col, 215, 150); im.paste(c, ((W - d) // 2, (H - d) // 2), m); im.save(O / f"{name}.webp", quality=86, method=6)
N = Image.open(S / "nouver.png").convert("RGB"); N = N.crop((0, 0, 832, 640)).resize((858, 660), Image.LANCZOS)
im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); im.paste(N, ((W - 858) // 2, 0), soft(858, 660, 70, 160)); im.save(O / "nouverikant.webp", quality=84, method=6)
P = Image.open(S / "combine_etc_elaservinlandscapes_2.png").convert("RGB")
x, y = round(619 * 1920 / 1400) + 3, round(226 * 1344 / 980) + 3; P = P.crop((x, y, x + 205, y + 300)).resize((430, 629), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 60, 2))
im = glow((40, 170, 170), 215, 130); im.paste(P, ((W - 430) // 2, 15), soft(430, 629, 12, 14)); im.save(O / "la-orzeca.webp", quality=86, method=6)
