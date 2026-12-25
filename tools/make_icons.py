"""The app icon, drawn from code: a forged gold frame with the four item grades around the orange stone.
Writes assets-src/icon/{icon,icon-small,icon-tile}.svg; tools/make_icons.mjs turns them into every picture the site and the app use."""
from pathlib import Path
OUT = Path(__file__).resolve().parent.parent / "assets-src/icon"
WHITE, GREEN, BLUE, YELLOW, ORANGE = "#d5d8de", "#5fa845", "#3b82cf", "#dcae3a", "#e8703a"
C = 256


def shade(c, f):
    v = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return "#%02x%02x%02x" % tuple(int(255 * (x + (1 - x) * f if f > 0 else x * (1 + f))) for x in v)


def poly(pts, fill): return f'<polygon points="{" ".join(f"{a:.1f},{b:.1f}" for a, b in pts)}" fill="{fill}"/>'
def dia(x, y, r, fill): return poly([(x, y - r), (x + r, y), (x, y + r), (x - r, y)], fill)


def ring(x, y, R, w, c=("url(#a1)", "url(#a2)", "url(#a3)", "url(#a4)")):
    r = R - w
    T, Ri, B, L = (0, -1), (1, 0), (0, 1), (-1, 0)
    q = lambda a, b: [(x + a[0] * R, y + a[1] * R), (x + b[0] * R, y + b[1] * R), (x + b[0] * r, y + b[1] * r), (x + a[0] * r, y + a[1] * r)]
    return poly(q(L, T), c[0]) + poly(q(T, Ri), c[1]) + poly(q(Ri, B), c[2]) + poly(q(B, L), c[3])


def frame(R, w):
    a = w * .62   # an outer bevel, and an inner one lit the other way round
    return dia(C, C, R + w * .22, "#0a0b0f") + ring(C, C, R, a) + ring(C, C, R - a, w - a, ("#6b4c1f", "#8a662c", "#e2c07a", "#b98f45"))


def gem(x, y, r, c, t=.5):
    i = r * t
    P = lambda *a: [(x + p, y + q) for p, q in a]
    return (poly(P((0, -r), (-r, 0), (-i, 0), (0, -i)), shade(c, .42)) + poly(P((0, -r), (r, 0), (i, 0), (0, -i)), shade(c, .08))
            + poly(P((0, r), (-r, 0), (-i, 0), (0, i)), shade(c, -.3)) + poly(P((0, r), (r, 0), (i, 0), (0, i)), shade(c, -.52))
            + dia(x, y, i, c) + poly(P((0, -i), (-i, 0), (0, 0)), shade(c, .22)))


def flat(x, y, r, c): return dia(x, y, r, c) + poly([(x, y - r), (x, y), (x - r, y)], shade(c, .3))   # for 16-32 px


DEFS = """<defs><linearGradient id="a1" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#d9b76f"/><stop offset="1" stop-color="#fbeab9"/></linearGradient>
<linearGradient id="a2" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e8c983"/><stop offset="1" stop-color="#b98d43"/></linearGradient>
<linearGradient id="a3" x1="1" y1="0" x2="0" y2="1"><stop stop-color="#94692c"/><stop offset="1" stop-color="#6d4b1e"/></linearGradient>
<linearGradient id="a4" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#cda55a"/><stop offset="1" stop-color="#8e662b"/></linearGradient>
<radialGradient id="in"><stop stop-color="#343a47"/><stop offset="1" stop-color="#14161c"/></radialGradient></defs>"""
four = lambda f, d, r: "".join(f(x, y, r, c) for x, y, c in ((C, C - d, WHITE), (C - d, C, BLUE), (C + d, C, GREEN), (C, C + d, YELLOW)))
full = frame(244, 46) + dia(C, C, 198, "url(#in)") + four(gem, 92, 72) + dia(C, C, 76, "#101218") + gem(C, C, 60, ORANGE)
small = dia(C, C, 256, "#0a0b0f") + ring(C, C, 250, 42, ("#f3d995", "#dcb668", "#a87b36", "#c39a4f")) + dia(C, C, 208, "#14161c") + four(flat, 104, 84) + dia(C, C, 86, "#101218") + flat(C, C, 62, "#f27a3f")
svg = lambda b: f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{DEFS}{b}</svg>\n'
OUT.mkdir(parents=True, exist_ok=True)
(OUT / "icon.svg").write_text(svg(full))
(OUT / "icon-small.svg").write_text(svg(small))
(OUT / "icon-tile.svg").write_text(svg(f'<rect width="512" height="512" fill="#15171d"/><g transform="translate(256 256) scale(.86) translate(-256 -256)">{full}</g>'))
