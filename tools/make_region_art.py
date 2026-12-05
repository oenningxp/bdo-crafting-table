"""Region pictures for the Grind page: a piece of the game's world map (public/map tiles) around each
region's grindspots, 640x360 WebP in public/regions/<slug>.webp.  Run after the map or grind data change:
  python3 tools/make_region_art.py"""
import json, math, re
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PUB = ROOT / "public"
META = json.loads((PUB / "map/meta.json").read_text())
T, Z0, MAXL = META["tile"], META["worldZ0"], META["maxZoom"]
OUT_W, OUT_H = 640, 360
slug = lambda s: re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def tile(L, X, Y):
    p = PUB / "map" / str(L) / str(X) / f"{Y}.webp"
    return Image.open(p).convert("RGB") if p.exists() else None


def crop(cx, cz, span):
    """world box centred on (cx,cz), span world units wide, 16:9"""
    L = max(0, min(MAXL, round(math.log2(Z0 * OUT_W / (T * span)))))
    S = Z0 / 2 ** L  # world units per tile
    w, h = span, span * OUT_H / OUT_W
    x0, x1, z0, z1 = cx - w / 2, cx + w / 2, cz - h / 2, cz + h / 2
    X0, X1, Y0, Y1 = math.floor(x0 / S), math.floor(x1 / S), math.floor(z0 / S), math.floor(z1 / S)
    canvas = Image.new("RGB", ((X1 - X0 + 1) * T, (Y1 - Y0 + 1) * T), tuple(META["ocean"]))
    for X in range(X0, X1 + 1):
        for Y in range(Y0, Y1 + 1):
            im = tile(L, X, Y)
            if im:  # tile Y covers z in [Y*S,(Y+1)*S], north (bigger z) at the top
                canvas.paste(im.resize((T, T)), ((X - X0) * T, (Y1 - Y) * T))
    px = T / S
    left, top = (x0 - X0 * S) * px, ((Y1 + 1) * S - z1) * px
    return canvas.crop((round(left), round(top), round(left + w * px), round(top + h * px))).resize((OUT_W, OUT_H), Image.LANCZOS)


# regions drawn around a well-known town node instead of their grindspots (few spots, or spots off to one side)
ANCHOR = {"Balenos": "Velia", "Serendia": "Heidel", "Calpheon": "Calpheon Market Trade Zone", "Mediah": "Altinova",
          "Drieghan": "Duvencrune", "O'dyllita": "O'draxxia", "Mountain of Eternal Winter": "Mountain of Eternal Winter", "Kamasylvia": "Old Wisdom Tree"}


def main():
    g = json.loads((PUB / "game.json").read_text())
    nodes = {}
    for n in g["nodes"]:
        nodes.setdefault(n[1], (n[4], n[5]))
    gr, P = g.get("grind") or [], {}
    for sp in g["gg"]["spots"]:
        pos = sp.get("pos") or ((gr[sp["b"]]["x"], gr[sp["b"]]["z"]) if sp.get("b", -1) >= 0 and "x" in gr[sp["b"]] else None)
        if pos: P.setdefault(sp["r"], []).append(pos)
    out = PUB / "regions"
    out.mkdir(exist_ok=True)
    for r, pts in P.items():
        if ANCHOR.get(r) in nodes:
            ax, az = nodes[ANCHOR[r]]
            crop(ax, az, 320000).save(out / f"{slug(r)}.webp", quality=82)
            print(r, "around", ANCHOR[r]); continue
        xs, zs = [p[0] for p in pts], [p[1] for p in pts]
        cx, cz = (min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2
        span = max((max(xs) - min(xs)) * 1.5, (max(zs) - min(zs)) * 1.5 * OUT_W / OUT_H, 260000)
        crop(cx, cz, span).save(out / f"{slug(r)}.webp", quality=82)
        print(r, len(pts), "->", slug(r) + ".webp")


if __name__ == "__main__":
    main()
