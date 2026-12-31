"""Art of the Carrack guide, all from the game files: ship pictures (combine_etc_heavyship_*), hull textures and sail emblems of the Oquilla overlays (cash_ship_*),
the Ship sign of the zodiac (drawn as stars) and the Bottlenose Dolphin of the knowledge book.
    python3 -I tools/make_carrack_art.py <folder with hs-<colour>.png> <folder with the other png>      -> public/carrack/"""
import os, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps
H, A = sys.argv[1:3]; OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public/carrack")
K = {"advance": ("yellow", "01c", (255, 206, 107)), "balance": ("green", "01b", (134, 214, 130)), "volante": ("blue", "01a", (120, 190, 255)), "valor": ("red", "01", (255, 128, 120))}
for k, (c, s, _) in K.items():
    i = Image.open(f"{H}/hs-{c}.png").convert("RGBA").crop((420, 0, 1510, 535)); i.resize((654, 321), Image.LANCZOS).save(f"{OUT}/{k}.webp", quality=80, method=6)
    Image.open(f"{A}/cash_ship_scales_{s}.png").convert("RGB").resize((512, 512), Image.LANCZOS).save(f"{OUT}/{k}-skin.webp", quality=62, method=6)
def fig(k, a):                      # a = mask; trimmed, on a square, in the colour of the ship
    a = a.crop(a.getbbox()); m = max(a.size); q = Image.new("L", (m, m)); q.paste(a, ((m - a.width) // 2, (m - a.height) // 2)); q = q.resize((420, 420), Image.LANCZOS)
    i = Image.new("RGBA", q.size, K[k][2] + (255,)); i.putalpha(q); i.save(f"{OUT}/{k}-fig.webp", quality=80, method=6)
for k, n in (("valor", "cash_ship_decal_01"), ("balance", "cash_ship_decal_01b")):     # the emblem without its ring
    a = Image.open(f"{A}/{n}.png").convert("RGBA").split()[3]; r = Image.new("L", a.size); ImageDraw.Draw(r).ellipse((50, 50, 461, 461), fill=255); fig(k, ImageChops.multiply(a, r))
# the Ship sign as a star map: its corners as stars, joined by thin lines
P = [(112, 66), (228, 146), (118, 190), (62, 190), (98, 238), (196, 208), (244, 128)]; Z = 4; a = Image.new("L", (300 * Z, 300 * Z)); d = ImageDraw.Draw(a)
for u, v in ((0, 1), (1, 2), (2, 0), (2, 3), (3, 4), (4, 5), (5, 6), (6, 1), (2, 5)): d.line([c * Z for c in P[u] + P[v]], fill=150, width=9)
for n, (x, y) in enumerate(P):
    r = (15, 11, 12, 10, 13, 10, 14)[n] * Z; q = r * .26; x *= Z; y *= Z
    d.ellipse((x - r * .62, y - r * .62, x + r * .62, y + r * .62), fill=0); d.polygon([(x, y - r), (x + q, y - q), (x + r, y), (x + q, y + q), (x, y + r), (x - q, y + q), (x - r, y), (x - q, y - q)], fill=255)
fig("advance", a)
g = Image.open(f"{A}/ic_08627.png").convert("RGBA"); w = Image.new("RGB", g.size, "white"); w.paste(g, (0, 0), g); L = w.convert("L")
b = L.point(lambda v: 255 if v < 246 else 0).filter(ImageFilter.MaxFilter(3)); o = b.copy(); ImageDraw.floodfill(o, (0, 0), 128); s = o.point(lambda v: 0 if v == 128 else 255).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
one = ImageChops.multiply(s, L.point(lambda v: 110 + v * 145 // 255)); one = one.crop(one.getbbox())
two = Image.new("L", (int(one.width * 1.45), int(one.height * 1.5))); t = one.resize((int(one.width * .72), int(one.height * .72)), Image.LANCZOS)
two.paste(one, (0, two.height - one.height)); two.paste(ImageChops.lighter(two.crop((two.width - t.width, 0, two.width, t.height)), t), (two.width - t.width, 0)); fig("volante", two)
