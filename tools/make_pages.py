"""Stand-alone pages that search engines can read: one per recipe, the guides, About, Contact, sitemap.xml and robots.txt.
Called by build.py. Data: tools/pages.json (written by tools/dump_pages.mjs from the app's own item data)."""
import html, json, math, shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUB = ROOT / "public"
SITE = "https://bdocraft.com"
DATE, PATCH = "2026-12-24", "December 24, 2026"   # game data of the pages
CLIENT = "ca-pub-6137772746593463"
LADDER = LADDER_ = ["Beginner", "Apprentice", "Skilled", "Professional", "Artisan", "Master", "Guru"]
HERO = {"Cooking": "mediah", "Alchemy": "serendia", "Processing": "kamasylvia"}
VERB = {"Heating": "heat", "Drying": "dry", "Grinding": "grind", "Shaking": "shake", "Chopping": "chop", "Filtering": "filter"}
esc = lambda s: html.escape(str(s), quote=True)
num = lambda n: f"{n:,.2f}".rstrip("0").rstrip(".") if isinstance(n, float) and n % 1 else f"{int(n):,}"
D = json.loads((ROOT / "tools/pages.json").read_text(encoding="utf-8"))
I, GROUPS = D["items"], D["groups"]
nm = lambda k: I[k]["n"] if k in I else k
# dried fish all say the same thing (dry one fish): one line in the Processing guide is enough
for _x in I.values():
    if _x.get("page") and _x["n"].startswith("Dried ") and _x["r"] and _x["r"][0]["pt"] == "Drying" and len(_x["r"][0]["i"]) == 1: _x["page"] = 0
import re
for _x in I.values():
    for _r in _x["r"]:
        _m = _r["sk"] in ("Cooking", "Alchemy") and not _r["pt"] and not _r["lv"] and re.search(r"if at least " + _r["sk"] + r" (\w+ \d+)", re.split(r"chance", _x.get("d") or "")[0])
        if _m and _m.group(1).split()[0] in LADDER_: _r["lv"] = _m.group(1)
is_page = lambda k: k in I and I[k].get("page")


def lvkey(lv):
    p = lv.split()
    return (LADDER.index(p[0]) if p and p[0] in LADDER else 9, int(p[1]) if len(p) > 1 and p[1].isdigit() else 0)


def join(xs, word="and"):
    xs = list(xs)
    return xs[0] if len(xs) == 1 else ", ".join(xs[:-1]) + f" {word} " + xs[-1] if xs else ""


def icon(gid, size=32):
    return f'<img src="/icons/{gid}.webp" alt="" width="{size}" height="{size}" loading="lazy">'


def link(k, pic=True):
    x = I.get(k)
    if not x: return esc(k)
    inner = (icon(x["gid"]) if pic and x["ic"] else "") + f'<span class="c{x["gr"]}">{esc(x["n"])}</span>'
    if is_page(k): return f'<a class="it" href="/recipe/{k}">{inner}</a>'
    return f'<span class="it">{inner}</span>'


def text_link(k):
    return f'<a href="/recipe/{k}">{esc(nm(k))}</a>' if is_page(k) else esc(nm(k))


GAME = {k: v["n"] for k, v in json.loads((ROOT / "public/game.json").read_text(encoding="utf-8"))["items"].items() if v.get("n")}
GAME.update({k: v for k, v in json.loads((ROOT / "shared/treasures.json").read_text(encoding="utf-8"))["names"].items() if k.isdigit() and k not in GAME})  # every item page of the app
GIDS = {str(x["gid"]) for x in I.values() if x.get("gid")} | set(GAME)
_names = {}
for _g, _n in [(str(x["gid"]), x["n"]) for x in I.values() if x.get("gid")] + list(GAME.items()):
    if re.fullmatch(r"[A-Z][\w'’-]*(?: (?:of|the|and|[A-Z])[\w'’-]*)+", _n): _names.setdefault(_n, set()).add(_g)
_names = {v: next(iter(g)) for n, g in _names.items() if len(g) == 1 and n != "Areha Palm Forest" for w in {n, re.sub(r"^([A-Z][a-z-]+[^s\W]) of ", r"\1s of ", n)} for v in {w, esc(w)}}  # also "Crystals of Flavor"
_LEAD = set("The A An Use Take Buy Get Bring Each One Two Your And Or With Combine Craft Make Some Any Trade Cook Gather Keep".split())
_nrx = re.compile(r"(?<![\w-])(" + "|".join(re.escape(n) for n in sorted(_names, key=len, reverse=True)) + r")(?![\w-]| [A-Z])")


def item_links(path, body):
    """Every item with a picture opens its page in the app (/#i-<game id>); in the guides, items named in the text too."""
    a = lambda g: f'href="/#i-{g}"'
    body = re.sub(r'<span class="it">(<img src="/icons/(\d+)\.webp"[^>]*><span[^>]*>[^<]*</span>)</span>', lambda m: f'<a class="it" {a(m[2])}>{m[1]}</a>' if m[2] in GIDS else m[0], body)
    body = re.sub(r'(<div class="yaz".*?</div>)', lambda y: re.sub(r'<img src="/icons/(\d+)\.webp"[^>]*>', lambda m: f'<a {a(m[1])}>{m[0]}</a>' if m[1] in GIDS else m[0], y[1]), body, flags=re.S)
    if not path.startswith("/guide/"): return body
    out, skip = [], 0
    for t in re.split(r"(<[^>]+>)", body):
        if t.startswith("<"):
            m = re.match(r"</?(a|h1|script|button|summary|th)\b", t)
            if m: skip += -1 if t[1] == "/" else 1
        elif not skip:
            def f(m):
                w = re.search(r"(\]|[A-Z][\w'’-]*) $", m.string[:m.start()])  # part of a longer name ("Verdure Black Stone")
                if w and w[1] not in _LEAD or m.string[:m.start()].endswith("["): return m[1]  # [quest names]
                return f'<a {a(_names[m[1]])}>{m[1]}</a>'
            t = _nrx.sub(f, t)
        out.append(t)
    return "".join(out)


def shell(path, title, desc, body, hero="home", ads=True, ld=None):
    body = item_links(path, body)
    ldj = f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False).replace("<", chr(92) + "u003c")}</script>' if ld else ""
    return f"""<!DOCTYPE html>
<html lang="en" data-ads="{1 if ads else 0}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title><meta name="description" content="{esc(desc)}"><link rel="canonical" href="{SITE}{path}">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}"><meta property="og:url" content="{SITE}{path}"><meta property="og:image" content="{SITE}/icon-512.png"><meta property="og:type" content="article">
<meta name="google-adsense-account" content="{CLIENT}"><meta name="theme-color" content="#15171a"><link rel="icon" href="/favicon.ico"><link rel="stylesheet" href="/pages.css">{ldj}<script src="/pages.js" defer></script></head>
<body><header class="top"><a class="brand" href="/"><img src="/logo-mark.png" alt="" width="34" height="34">BDO Crafting Table</a><a href="/recipes">Recipes</a><a href="/guides">Guides</a><a class="open" href="/">Open the calculator</a></header>
<main style="--hero:url(/hero/{hero}.webp)">{body}</main>
<footer><div class="wrap"><nav><a href="/recipes">Recipes</a><a href="/guides">Guides</a><a href="/about">About</a><a href="/claude">Use with Claude</a><a href="/contact">Contact</a><a href="/privacy">Privacy</a></nav>
BDO Crafting Table is a free, fan-made tool. Not affiliated with or endorsed by Pearl Abyss; Black Desert and its content belong to Pearl Abyss.</div></footer></body></html>
"""


# ------------------------------------------------------------------ recipe pages
def where(k):
    """One plain sentence on how to get a material."""
    x, o = I[k], []
    if x["npc"]:
        o.append(f'NPC vendors for {num(x["npc"])} silver' + (f' ({esc(join(x["towns"][:3]))})' if x["towns"] else ""))
    if x["r"]:
        r = x["r"][0]
        o.append("make it with " + (r["pt"] if r["sk"] != "Craft House" and r["pt"] else r["pt"] and f'a {r["pt"]}' or r["sk"]))
    if x["nodes"]: o.append("worker node: " + esc(join([n.replace(" · ", " (") + (")" if " · " in n else "") for n in x["nodes"][:2]], "or")))
    if x["gf"]: o.append("gather from " + esc(join(x["gf"][:3], "or")))
    if x["fish"]: o.append("fishing")
    if x["grind"]: o.append("drops at " + esc(join(x["grind"][:2])))
    if x["barter"] and len(o) < 2: o.append("barter")
    if not o and x["ob"]: o.append(esc(x["ob"][0]))
    if not o and x["quest"]: o.append("quest rewards")
    if not o: return "Central Market"
    s = "; ".join(o[:3])
    return s[0].upper() + s[1:]


def effects(d):
    """The effect lines of the in-game description."""
    out, on = [], False
    for ln in (d or "").split("\n"):
        t = ln.strip()
        low = t.lstrip("- ").lower()
        if low.startswith(("effect:", "effects:", "effect ", "effects ")) or low.startswith("usage") and "effect" in low:
            on = True
            rest = t.split(":", 1)[1].strip() if ":" in t else ""
            if rest and "following" not in rest: out.append(rest)
        elif t.startswith(("- ", "※")):
            m = [p for p in ("duration", "cooldown") if low.startswith(p)]
            if m and out: out.append(t[2:].strip())
            on = False
        elif on and t.startswith("(") and out: out[-1] += " " + t
        elif on and t: out.append(t)
    seen = []
    for x in out:
        if x not in seen and len(x) < 90: seen.append(x)
    return seen[:9]


def avg(r): return 1 if r["fx"] else r.get("av") or 2.5


def base(k, qty, seen, acc, steps):
    """Raw materials for qty of k, with every material that has a simple recipe made by hand."""
    x = I.get(k)
    r = x and x["r"][0] if x and x["r"] else None
    if not r or x["npc"] or k in seen or r["sk"] not in ("Cooking", "Alchemy", "Processing") or x["nodes"] or x["gf"] and r["sk"] == "Processing" and len(r["i"]) > 2:
        acc[k] = acc.get(k, 0) + qty
        return
    crafts = math.ceil(qty / (r["o"] * avg(r)))
    steps[k] = steps.get(k, 0) + crafts
    for m in r["i"]: base(m["id"], crafts * m["q"], seen | {k}, acc, steps)


def recipe_page(k):
    x = I[k]
    rs = [r for r in x["r"] if r["sk"] in ("Cooking", "Alchemy", "Processing")] or x["r"]
    r = next((q for q in rs if q["sk"] in ("Cooking", "Alchemy") and not q["pt"]), rs[0])
    sk, lv, n = r["sk"], r["lv"], x["n"]
    how = r["pt"] or sk
    make = num(r["o"] * avg(r) * 100)
    verb = "dishes" if sk == "Cooking" else "items"
    ings = r["i"]
    # --- opening text
    lead = f'{n} is made with {how}'
    if lv: lead += f' from {lv}'
    lead += f': combine {join([f"{num(m["q"])} {nm(m["id"])}" for m in ings])}'
    lead += f'. 100 crafts give about {make} of them' + (f' and {num(r["exp"] * 100)} base {sk} EXP' if r["exp"] else "") + "."
    side = [("Skill", how if how == sk or sk == "Processing" else f"{sk} ({how})")]
    if lv: side.append(("Needs", lv))
    if r["exp"]: side.append(("EXP per craft", num(r["exp"])))
    side.append(("Made per craft", num(r["o"]) if r["fx"] else f'{r["o"]}–{r["o"] * (2 if r.get("av") else 4)}'))
    if x["wt"]: side.append(("Weight", f'{num(float(x["wt"]))} LT'))
    side += [("Type", x["c"]), ("Item ID", x["gid"])]
    rows = "".join(f'<tr><td>{link(m["id"])}</td><td class="n" data-l="×">{num(m["q"])}</td><td class="n" data-l="100 crafts:">{num(m["q"] * 100)}</td><td class="w">{where(m["id"]) if m["id"] in I else ""}</td></tr>' for m in ings)
    h = [f'<h2>Ingredients</h2><div class="tw"><table class="ing"><thead><tr><th>Item</th><th class="n">Per craft</th><th class="n">For 100</th><th>Where to get it</th></tr></thead><tbody>{rows}</tbody></table></div>']
    # --- what can be swapped
    subs = [m for m in ings if m["alt"]]
    if subs:
        li = []
        for m in subs:
            a = [nm(q) for q in m["alt"] if q in I]
            if not a: continue
            more = f" and {len(m['alt']) - 12} more" if len(m["alt"]) > 12 else ""
            li.append(f'<li><b>{esc(nm(m["id"]))}</b> can be replaced by {esc(join(a[:12], "or") if not more else ", ".join(a[:12]))}{more}.</li>')
        if li:
            h.append(f'<h2>What you can swap</h2><p>The game accepts other items in the same slot, in the same amount. Use whichever is cheapest or already in your storage.</p><ul>{"".join(li)}</ul>'
                     + ('<p><a href="/guide/ingredient-substitutions">All substitution groups for Cooking and Alchemy</a></p>' if sk != "Processing" else ""))
    # --- shopping list and costs
    npc = [(m, I[m["id"]]["npc"]) for m in ings if m["id"] in I and 0 < I[m["id"]]["npc"] <= 1000]
    wt = sum(m["q"] * I[m["id"]]["wt"] for m in ings if m["id"] in I) * 100
    allwt = all(m["id"] in I and I[m["id"]]["wt"] for m in ings)
    p = []
    if npc:
        cost = sum(m["q"] * c for m, c in npc) * 100
        p.append(f'{"All of it" if len(npc) == len(ings) else join([esc(nm(m["id"])) for m, _ in npc])} can be bought from NPC vendors: {num(cost)} silver for 100 crafts.' + ("" if len(npc) == len(ings) else " The rest comes from the Central Market, your workers or your own gathering."))
    if allwt and wt: p.append(f'The materials for 100 crafts weigh {num(float(round(wt, 1)))} LT' + (f', and the {make} {verb} you get back weigh about {num(float(round(x["wt"] * r["o"] * avg(r) * 100, 1)))} LT.' if x["wt"] else ".") + " Check your free weight before you leave the character crafting.")
    acc, steps = {}, {}
    for m in ings: base(m["id"], m["q"] * 100, frozenset([k]), acc, steps)
    if p or steps: h.append("<h2>Planning 100 crafts</h2>" + "".join(f"<p>{q}</p>" for q in p))
    if steps:
        st = join([f'{text_link(s)} ({num(c)} craft{"s" if c > 1 else ""})' for s, c in list(steps.items())[:8]])
        lst = "".join(f"<li>{num(q)} × {text_link(a)}</li>" for a, q in sorted(acc.items(), key=lambda t: -t[1]))
        h.append(f'<p>If you make the parts yourself instead of buying them, start with {st}. At the average output, everything together takes:</p><ul class="lst">{lst}</ul>')
    # --- result
    by = [b for b in r["by"] if b in I or b]
    res = ""
    if not r["fx"]:
        if sk == "Processing": res = f'Each successful {how} makes 1 to {2 if r.get("av") else 4}{f" × {r['o']}" if r["o"] > 1 else ""}, about {avg(r)} on average. To end up with 1,000 {esc(n)}, plan for roughly {num(math.ceil(1000 / (avg(r) * r["o"])))} crafts.'
        else: res = f'Each craft makes 1 to 4, about 2.5 on average with no mastery. {sk} mastery raises the chance of getting 4, so the average grows with your gear. To end up with 1,000 {esc(n)}, plan for roughly {num(math.ceil(1000 / (2.5 * r["o"])))} crafts without mastery.'
    if by: res += f' You can also get {join([text_link(b) if b in I else esc(D["names"].get(b, b)) for b in by])} as a byproduct.'
    if res: h.append(f"<h2>What you get</h2><p>{res.strip()}</p>")
    ef = effects(x.get("d"))
    if ef: h.append("<h2>Effect</h2><ul>" + "".join(f"<li>{esc(e)}</li>" for e in ef) + "</ul>")
    # --- other ways to make it
    oth = [q for q in rs if q is not r]
    if oth:
        h.append("<h2>Other recipes</h2><ul>" + "".join(f'<li>{esc(q["pt"] or q["sk"])}: {join([f"{num(m["q"])} " + text_link(m["id"]) + (" (or a similar item)" if m["alt"] else "") for m in q["i"]])}</li>' for q in oth) + "</ul>")
    used = x.get("used") or []
    if used:
        ui = "".join(f'<li>{link(u) if u in I else esc(t)}</li>' for u, t, _ in used[:60])
        h.append(f'<h2>Used in {len(used)} recipe{"s" if len(used) > 1 else ""}</h2><ul class="lst">{ui}</ul>' + (f'<p class="note">And {len(used) - 60} more in the calculator.</p>' if len(used) > 60 else ""))
    if lv:
        near = sorted((q for q in I if q != k and is_page(q) and any(z["sk"] == sk and not z["pt"] and z["lv"].split()[0:1] == lv.split()[0:1] for z in I[q]["r"])), key=lambda q: (abs(lvkey(next(z["lv"] for z in I[q]["r"] if z["sk"] == sk and not z["pt"]))[1] - lvkey(lv)[1]), I[q]["n"]))[:9]
        if near: h.append(f'<h2>More {lv.split()[0]} {sk} recipes</h2><ul class="lst">' + "".join(f"<li>{link(q)}</li>" for q in near) + "</ul>")
    g = {"Cooking": ("cooking", "Cooking guide"), "Alchemy": ("alchemy", "Alchemy guide"), "Processing": ("processing", "Processing guide")}.get(sk, ("crafting-profit", "Crafting profit guide"))
    facts = "".join(f"<dt>{a}</dt><dd>{esc(b)}</dd>" for a, b in side)
    body = f"""<div class="hero"><div class="wrap"><div class="crumb"><a href="/recipes">Recipes</a> › <a href="/recipes#{sk.lower()}">{sk}</a></div>
<div class="ttl c{x['gr']}">{f'<img src="/icons/{x["gid"]}.webp" alt="{esc(n)} icon" width="72" height="72">' if x['ic'] else ''}<h1>{esc(n)}</h1></div><p class="lead">{esc(lead)}</p></div></div>
<div class="wrap cols"><article>{''.join(h)}</article>
<aside class="side"><dl>{facts}</dl><a class="btn" href="/#{k}">Calculate cost and profit</a><p>Live EU Central Market prices, your mastery and your own amounts.</p><p><a href="/guide/{g[0]}">{g[1]}</a></p><p>Read from the {PATCH} game client.</p></aside></div>"""
    title = f"{n} recipe: ingredients and materials | BDO {sk}"
    ld = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Recipes", "item": SITE + "/recipes"}, {"@type": "ListItem", "position": 2, "name": n, "item": f"{SITE}/recipe/{k}"}]}
    return shell(f"/recipe/{k}", title, lead[:300], body, HERO.get(sk, "valencia"), ld=ld), sk, lv


def simple(path, title, desc, lead, content, hero="home", ads=True, crumb=""):
    return shell(path, title, desc, f'<div class="hero"><div class="wrap">{crumb}<div class="ttl"><h1>{esc(title.split(" | ")[0])}</h1></div><p class="lead">{lead}</p></div></div><div class="wrap" style="padding-bottom:50px"><article>{content}</article></div>', hero, ads)


def main():
    from guides import GUIDES   # tools/guides.py: the written guides
    out = PUB / "recipe"
    shutil.rmtree(out, ignore_errors=True); out.mkdir()
    shutil.rmtree(PUB / "guide", ignore_errors=True); (PUB / "guide").mkdir()
    by = {}
    urls = ["/", "/recipes", "/guides", "/about", "/claude", "/contact", "/privacy"]
    for k in sorted(q for q in I if is_page(q)):
        page, sk, lv = recipe_page(k)
        (out / f"{k}.html").write_text(page, encoding="utf-8")
        by.setdefault(sk, []).append((k, lv)); urls.append(f"/recipe/{k}")
    # all recipes, by skill and level
    c = ""
    for sk in ("Cooking", "Alchemy", "Processing"):
        L = by.get(sk, [])
        c += f'<h2 id="{sk.lower()}">{sk} ({len(L)})</h2>'
        if sk == "Processing": groups = {}; [groups.setdefault(I[k]["r"][0]["pt"] or "Other", []).append(k) for k, _ in L]; order = sorted(groups)
        else: groups = {}; [groups.setdefault(lv.split()[0] if lv else "Special recipes", []).append(k) for k, lv in L]; order = [q for q in LADDER if q in groups] + [q for q in groups if q not in LADDER]
        for g in order: c += f'<h3>{esc(g)}</h3><ul class="lst">' + "".join(f"<li>{link(k)}</li>" for k in sorted(groups[g], key=nm)) + "</ul>"
    total = sum(map(len, by.values()))
    (PUB / "recipes.html").write_text(simple("/recipes", "Black Desert recipes | BDO Crafting Table", f"{total} Black Desert Online recipes for Cooking, Alchemy and Processing, with ingredients, substitutions and where to get each material.",
        f'{total} Cooking, Alchemy and Processing recipes with their ingredients, what you can swap and where each material comes from. For furniture, gear and everything else, <a href="/">search in the calculator</a>.', c, "mediah"), encoding="utf-8")
    gl = ""
    for g in GUIDES(globals()):
        (PUB / "guide" / f'{g["id"]}.html').write_text(simple(f'/guide/{g["id"]}', g["title"] + " | BDO Crafting Table", g["desc"], g["lead"], g["html"] + f'<p class="note">Checked against the {PATCH} game client. Found a mistake? <a href="/contact">Tell us</a>.</p>', g.get("hero", "calpheon"), crumb='<div class="crumb"><a href="/guides">Guides</a></div>'), encoding="utf-8")
        gl += f'<li><a href="/guide/{g["id"]}">{esc(g["title"])}</a><p>{esc(g["desc"])}</p></li>'; urls.append(f'/guide/{g["id"]}')
    from treasure_guides import TREASURE_GUIDES   # tools/treasure_guides.py: the treasures of the codex
    tl = ""
    for g in TREASURE_GUIDES(globals()):
        (PUB / "guide" / f'{g["id"]}.html').write_text(g["page"], encoding="utf-8")
        tl += f'<li><a href="/guide/{g["id"]}">{esc(g["title"])}</a><p>{esc(g["desc"])}</p></li>'; urls.append(f'/guide/{g["id"]}')
    (PUB / "guides.html").write_text(simple("/guides", "Black Desert guides | BDO Crafting Table", "Guides to the 13 treasures of the Treasure Codex with drop chances, and to Cooking, Alchemy, Processing, crafting profit, worker nodes and timers in Black Desert Online.",
        "Every treasure of the Treasure Codex, piece by piece, and how the life skills behind our recipes work.", f'<h2 id="treasures">Treasures</h2><ul class="guides">{tl}</ul><h2 id="life-skills">Life skills and tools</h2><ul class="guides">{gl}</ul>', "serendia"), encoding="utf-8")
    (PUB / "about.html").write_text(simple("/about", "About BDO Crafting Table | BDO Crafting Table", "Who makes BDO Crafting Table, where the data comes from and how the numbers are calculated.",
        "A free crafting calculator for Black Desert Online, made by a player in spare time.", f"""<h2>What it does</h2><p>Pick any item and the calculator breaks its recipe down to raw materials, prices each one with the EU Central Market and tells you whether it is cheaper to buy or to craft every part. It also has a world map with nodes, fishing zones and grind spots, a boss timer, coupon codes, and a profile for your gear and life skills.</p>
<h2>Where the data comes from</h2><ul><li><b>Recipes, items, vendors, nodes and quests</b> are read from the game client itself. The current data is from the {PATCH} patch.</li><li><b>Prices</b> are from the EU Central Market and refresh every 30 minutes.</li><li><b>Drop rates while grinding</b> are community averages, so treat them as estimates.</li><li><b>Boss times</b> follow the EU schedule.</li></ul>
<h2>How we keep it right</h2><p>After each large patch we read the client again and compare the result with the previous version before publishing. Some things the game files don't contain, such as skill requirements of a few recipes, are checked by hand. If something looks wrong, <a href="/contact">tell us</a> and we will look into it.</p>
<h2>Who pays for it</h2><p>The site is free. Donations and, on the website, ads help with the server and the domain. Donors see no ads, and the desktop app never shows any.</p>""", "valencia", ads=False), encoding="utf-8")
    (PUB / "claude.html").write_text(simple("/claude", "Use Claude with BDO Crafting Table | BDO Crafting Table", "Connect BDO Crafting Table to your own Claude account and ask about Black Desert Online recipes, prices, grindspots, bosses and nodes in plain words.",
        "Connect BDO Crafting Table to your own Claude account, and Claude answers your Black Desert questions with our data.",
        """<p><a class="btn" href="https://claude.ai/customize/connectors?modal=add-custom-connector&amp;connectorName=BDO%20Crafting%20Table&amp;connectorUrl=https%3A%2F%2Fbdocraft.com%2Fmcp" target="_blank" rel="noopener"><b>Connect to Claude</b></a></p>
<h2>How to connect</h2><ol><li>Press <b>Connect to Claude</b>. Claude opens its "Add custom connector" window with the name and address filled in. Log in first if it asks.</li><li>Check the address, <code>https://bdocraft.com/mcp</code>. For the sign-in method choose <b>No sign-in</b>: there is no login, password or key.</li><li>Add the connector.</li><li>Start a new chat and ask. If Claude asks to use a tool from BDO Crafting Table, allow it.</li></ol>
<h2>What you can ask</h2><ul><li>"Materials and cost for 1,000 Simple Cron Meal"</li><li>"I have 1800 AP. Which grindspots fit me, and what do they drop?"</li><li>"Most profitable food I can cook at Skilled 5"</li><li>"When is the next Vell in my time zone?"</li><li>"Which elixir gives the most AP, and what does it cost to make?"</li></ul><p>Write in any language. Item names are in English, as in the game.</p>
<h2>Good to know</h2><ul><li>It works on Claude's free plan, which allows one custom connector. What you ask counts towards your own account's limits.</li><li>The connector only reads: item data from the game client, prices from the EU Central Market, community drop averages, the EU boss schedule, and current events and coupons. It cannot change anything.</li><li>You talk to Claude, by Anthropic. We don't see your chats, and we don't store what Claude asks our server. More on the <a href="/privacy">privacy page</a>.</li><li>Claude can make mistakes. For big investments, check the numbers on the item's page.</li></ul>
<p class="note">BDO Crafting Table is a fan project and isn't affiliated with Anthropic or Pearl Abyss. Other apps that support remote MCP servers can use the same address.</p>""", ads=False), encoding="utf-8")
    (PUB / "contact.html").write_text(simple("/contact", "Contact | BDO Crafting Table", "How to report a mistake, suggest a feature or reach the maker of BDO Crafting Table.", "Found a wrong recipe, a bug, or have an idea? Here is how to reach us.",
        """<h2>Suggestions in the app</h2><p>The fastest way. <a href="/#suggest">Open the suggestion box</a>, write your message and send it. You don't need an account, but if you log in first you can follow what happens to it.</p>
<h2>GitHub</h2><p>For bugs with the website or the desktop app, you can also <a href="https://github.com/oenningxp/bdo-crafting-table/issues" rel="noopener">open an issue on GitHub</a>.</p>
<h2>What helps us fix it</h2><ul><li>The name of the item or page</li><li>What you see, and what the game shows</li><li>Whether you use the website, a phone or the desktop app</li></ul>
<p>Questions about your data or deleting your account are answered in the <a href="/privacy">privacy policy</a>.</p>""", "balenos", ads=False), encoding="utf-8")
    pv = (ROOT / "src/privacy.html").read_text(encoding="utf-8").strip().replace("<h3>", "<h2>").replace("</h3>", "</h2>").replace("<h2>Privacy Policy</h2>", "", 1)
    (PUB / "privacy.html").write_text(simple("/privacy", "Privacy Policy | BDO Crafting Table", "What BDO Crafting Table keeps about you, why, and how to delete it.", "What we keep, why, and what you can do about it.", pv, ads=False), encoding="utf-8")
    (PUB / "pages.css").write_text((ROOT / "src/pages.css").read_text())
    (PUB / "pages.js").write_text((ROOT / "src/pages.js").read_text().rstrip("\n") + "\n" + (ROOT / "src/js/13h-tcalc.js").read_text() + "tcalc(document);\n")
    (PUB / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"<url><loc>{SITE}{u}</loc><lastmod>{DATE}</lastmod></url>\n" for u in urls) + "</urlset>\n")
    (PUB / "robots.txt").write_text(f"User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: {SITE}/sitemap.xml\n")
    print(f"pages: {total} recipes, {len(urls)} addresses in the sitemap")


if __name__ == "__main__": main()
