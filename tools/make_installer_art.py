"""Draws the Windows installer pictures (NSIS wants 24-bit BMP files):
  desktop/build/installerSidebar.bmp  164x314  welcome and finish pages (also used by the uninstaller)
  desktop/build/installerHeader.bmp   150x57   top-right corner of the other pages
In the site's colours: dark panel, bronze frame, gold title, the app icon.
Run: python3 tools/make_installer_art.py"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
B = ROOT / "desktop" / "build"
ICON = Image.open(B / "icon.png").convert("RGBA")
FONT = "/usr/share/fonts/truetype/google-fonts/ofl/cardo/Cardo-Bold.ttf"
BG0, BG1 = (13, 14, 16), (32, 28, 22)
FRAME, FRAME2, GOLD, MUTE = (74, 64, 49), (109, 93, 67), (215, 182, 115), (154, 146, 127)
S = 3  # drawn 3x bigger, then shrunk: smooth edges


def gradient(w, h):
    im = Image.new("RGB", (w, h))
    px = im.load()
    for y in range(h):
        for x in range(w):
            # warm glow from the top, like the site's background
            d = min(1, (((x - w * .5) / w) ** 2 + ((y + h * .05) / h) ** 2) ** .5 * 1.25)
            px[x, y] = tuple(round(BG1[i] * (1 - d) + BG0[i] * d) for i in range(3))
    return im


def glow_icon(im, size, cx, cy):
    ic = ICON.resize((size, size), Image.LANCZOS)
    halo = Image.new("RGBA", im.size, (0, 0, 0, 0))
    hd = ImageDraw.Draw(halo)
    r = size * .62
    hd.ellipse((cx - r, cy - r, cx + r, cy + r), fill=GOLD + (70,))
    halo = halo.filter(ImageFilter.GaussianBlur(size * .22))
    im.paste(halo, (0, 0), halo)
    im.paste(ic, (int(cx - size / 2), int(cy - size / 2)), ic)


def centered(d, y, text, font, fill, w):
    tw = d.textlength(text, font=font)
    d.text(((w - tw) / 2, y), text, font=font, fill=fill)


def ornament(d, y, w, s):
    # thin bronze rule with a small diamond in the middle
    d.line((w * .18, y, w * .42, y), fill=FRAME2, width=s)
    d.line((w * .58, y, w * .82, y), fill=FRAME2, width=s)
    c, r = w / 2, 4 * s
    d.polygon([(c, y - r), (c + r, y), (c, y + r), (c - r, y)], fill=GOLD)


def sidebar():
    w, h = 164 * S, 314 * S
    im = gradient(w, h).convert("RGBA")
    d = ImageDraw.Draw(im)
    d.rectangle((S * 4, S * 4, w - S * 5, h - S * 5), outline=FRAME, width=S)
    d.rectangle((S * 7, S * 7, w - S * 8, h - S * 8), outline=(40, 36, 30), width=S)
    glow_icon(im, 92 * S, w / 2, 92 * S)
    d = ImageDraw.Draw(im)
    big, small = ImageFont.truetype(FONT, 23 * S), ImageFont.truetype(FONT, 17 * S)
    centered(d, 156 * S, "BDO", big, GOLD, w)
    centered(d, 184 * S, "Crafting Table", small, GOLD, w)
    ornament(d, 218 * S, w, S)
    tiny = ImageFont.truetype(FONT, 10 * S)
    for i, line in enumerate(["Recipes · Calculator", "Gear · Life skills · Map"]):
        centered(d, (234 + i * 15) * S, line, tiny, MUTE, w)
    centered(d, 290 * S, "bdocraft.com", tiny, FRAME2, w)
    im.convert("RGB").resize((164, 314), Image.LANCZOS).save(B / "installerSidebar.bmp")


def header():
    # the header sits on the installer's white top bar, right side: keep it light with a dark badge
    w, h = 150 * S, 57 * S
    im = Image.new("RGBA", (w, h), (255, 255, 255, 255))
    d = ImageDraw.Draw(im)
    x0 = w - 52 * S
    d.rounded_rectangle((x0, 5 * S, w - 5 * S, h - 5 * S), radius=6 * S, fill=BG1 + (255,), outline=FRAME2, width=S)
    ic = ICON.resize((38 * S, 38 * S), Image.LANCZOS)
    im.paste(ic, (int(x0 + 4.5 * S), int(9.5 * S)), ic)
    f = ImageFont.truetype(FONT, 13 * S)
    d.text((6 * S, 12 * S), "BDO", font=f, fill=(120, 92, 40))
    d.text((6 * S, 28 * S), "Crafting Table", font=ImageFont.truetype(FONT, 11 * S), fill=(120, 92, 40))
    im.convert("RGB").resize((150, 57), Image.LANCZOS).save(B / "installerHeader.bmp")


if __name__ == "__main__":
    sidebar()
    header()
    print("installer art written to", B)
