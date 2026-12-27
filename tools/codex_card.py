"""The Treasure Codex card on the Home: five of the treasures standing in Shakatu's hoard, lit by its sunset. Called by make_codex.py."""
from PIL import Image, ImageChops, ImageEnhance, ImageFilter, ImageDraw
W, H = 1400, 750
def card(src, out):
    E = src / "tex/ui_texture/combine/etc"
    bg = Image.open(src / "combine_etc_event_shakatugift.png").convert("RGB").crop((3, 3, 941, 505)).resize((W, H), Image.LANCZOS)
    bg = ImageEnhance.Brightness(bg.filter(ImageFilter.GaussianBlur(3.2))).enhance(.8)
    # file, head-to-foot height, centre x, top y; back to front
    for name, h, cx, top in (("mapstand", 800, 205, 60), ("jewlybox", 640, 985, 70), ("dongdonglamp", 660, 1235, 40), ("telescope", 860, 455, 40), ("compass", 900, 745, 95)):
        o = Image.open(E / f"combine_etc_treasure_book_object_{name}.png").convert("RGBA").crop((1, 1, 941, 661))
        o = o.crop(o.getchannel("A").point(lambda v: 255 * (v > 40)).getbbox()); w = round(o.width * h / o.height)
        o = o.resize((w, h), Image.LANCZOS); a = o.getchannel("A"); x = cx - w // 2
        # the sunset's colour on the object, darker towards the ground
        warm = ImageChops.multiply(o.convert("RGB"), Image.new("RGB", o.size, (255, 226, 186)))
        warm = ImageEnhance.Brightness(warm).enhance(1.12)
        fall = Image.linear_gradient("L").resize(o.size).point(lambda v: 255 - round(v * .62))
        warm = ImageChops.multiply(warm, Image.merge("RGB", (fall,) * 3))
        # rim light on the edge that faces the sun (x 480, high up)
        dx = 3 if cx > 480 else -3
        rim = ImageChops.subtract(a, ImageChops.offset(a, dx, 3)).filter(ImageFilter.GaussianBlur(1.2))
        rim = ImageChops.multiply(rim, fall.point(lambda v: max(0, round((v - 120) * 1.15))))
        warm = ImageChops.screen(warm, ImageChops.multiply(Image.merge("RGB", (rim,) * 3), Image.new("RGB", o.size, (255, 190, 105))))
        # soft shadow around it, so it sits in the scene
        sh = Image.new("L", (W, H), 0); sh.paste(a, (x + (14 if cx > 480 else -14), top + 14)); sh = sh.filter(ImageFilter.GaussianBlur(20)).point(lambda v: round(v * .62))
        bg.paste((22, 13, 7), (0, 0), sh); bg.paste(warm, (x, top), a)
    # haze of the sun over everything
    g = Image.new("RGB", (W, H)); ImageDraw.Draw(g).ellipse((180, -330, 780, 270), fill=(120, 74, 28)); bg = ImageChops.screen(bg, g.filter(ImageFilter.GaussianBlur(130)))
    bg.save(out, quality=86, method=6)
if __name__ == "__main__":
    import sys; from pathlib import Path
    card(Path(sys.argv[1]), Path(sys.argv[2]))
