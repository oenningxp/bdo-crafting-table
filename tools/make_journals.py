"""The Journals tab: the game's Adventure Log (Main Story and Journal shelves).
Run after a new extraction: python3 tools/make_journals.py <extraction data folder> <journal folder> [--steps]
The journal folder holds what the extractor pulled for it: jb/ (gamecommondata/binary: journalinfostaticstatusv2.bss, quest.dbss,
allquestlist.bss), jt/ (ui_texture sheets as png), jz/ (quest pictures as webp), j138.json (text table 138), tsc.xml.gz (texturestring_combine.xml).
Writes public/journal/<version>/: index.json (shelves, books, page ids and bonuses), <shelf>.json (pages and their steps), p*.webp (pictures), c0.webp (covers), book.webp and shelf.webp.
The page: src/js/12d-journals.js. Hand-written steps: tools/journal_guides.py. The game's diary text itself is not copied."""
import collections, gzip, hashlib, json, re, shutil, struct, sys
from pathlib import Path
from PIL import Image
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent))
import journal_guides as GD
from quest_table import rewards
KEEP = "--steps" in sys.argv   # only the texts changed: keep the packed pictures of the last run
D, JF = Path(sys.argv[1]), Path(sys.argv[2]); ROOT = Path(__file__).resolve().parent.parent; OUT = ROOT / "public/journal/new"; OLD = next((x for x in (ROOT / "public/journal").glob("*") if x.name != "new"), None)
if not KEEP: shutil.rmtree(ROOT / "public/journal", ignore_errors=True)
OUT.mkdir(parents=True)
load = lambda n: json.load(open(D / n, encoding="utf-8"))
cl = lambda s: re.sub(r"\s+", " ", re.sub(r"\{[^{}]*(\([^)]*\))?[^{}]*\}", "", re.sub(r"<(/?u|PA[^>]*|/?b)>", "", s or ""))).strip()
def put(n, o): (OUT / n).write_text(json.dumps(o, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
Q = {q["id"]: q for q in load("quests.json")}; IT = {i["id"]: i["name"] for i in load("items.json") if i.get("name")}
kn = load("knowledge.json"); KE = {e["key"]: e for e in kn["entries"]}; KT = {t["key"]: t["name"] for t in kn["themes"]}; BYT = collections.defaultdict(list)
for e in kn["entries"]: BYT[int(e["theme"].split(":")[-1])].append(e)
NP = load("npcs.json"); NID = {n["id"]: n for n in NP}; ND = {n["key"]: n["name"] for n in load("world.json")["nodes"]}
CH = {e["id"]: c["name"] for c in load("characters.json") for e in c["entities"]}
AREA = collections.defaultdict(set)
for n in NP:
    for s in n.get("spawns") or []:
        if s.get("regionName"): AREA[n["name"]].add(s["regionName"])
def at(n):   # "Name (place)" when the game puts that NPC in one place only
    a = AREA.get(n) or (); return f"{n} ({next(iter(a))})" if len(a) == 1 else n
# ---- journalinfostaticstatusv2.bss: string pool, then the shelves
d = (JF / "jb/gamecommondata/binary/journalinfostaticstatusv2.bss").read_bytes()
u4 = lambda o: struct.unpack_from("<I", d, o)[0]; u2 = lambda o: struct.unpack_from("<H", d, o)[0]
o = 38440; P = []
while o < len(d) - 4:
    f, n = d[o], u4(o + 1); o += 5
    if f > 1: break
    P.append(d[o:o + n].decode("utf-16le" if f else "latin1", "replace")); o += n
TX = json.load(open(JF / "j138.json"))["138"]; SH = []
for k in sorted(map(int, TX)):
    names = {int(a) & 0xffff: b for a, b in TX[str(k)].items() if int(a) >> 16 == 0x20c}; need = {int(a) & 0xffff: b for a, b in TX[str(k)].items() if int(a) >> 16 == 0x30c}
    for m in re.finditer(re.escape(struct.pack("<I", k)), d[:38400]):
        o = m.start()
        if u4(o + 4) == (0 if k < 100 else 1) and u4(o + 8) == len(names) and u2(o + 12) in names and 0 < u2(o + 14) <= u4(o + 16) < 300: break
    else: sys.exit(f"shelf {k} not found")
    p, bk, seen = o + 12, [], set()
    for _ in names:
        while not (u2(p) in names and u2(p) not in seen and 0 < u2(p + 2) <= u4(p + 4) < 300 and all(f"{u2(p+8+4*x)}-{u2(p+10+4*x)}" in Q for x in range(min(u4(p + 4), 3)))): p += 1
        b, c = u2(p), u4(p + 4); seen.add(b); e = p + 8 + 4 * c
        ix = [u4(e + 27 + 4 * i) for i in range(10)]; cov = [P[i] for i in ix if i < len(P)]
        bk.append((b, cl(names[b]), cl(need.get(b)), [f"{u2(p+8+4*x)}-{u2(p+10+4*x)}" for x in range(c)], cov)); p = e
    SH.append((k, cl(TX[str(k)]["786432"]), int(k >= 100), sorted(bk)))
# ---- quest pictures and rewards
raw = (JF / "jb/gamecommondata/binary/quest.dbss").read_bytes(); PIC = {}
for m in re.finditer(rb"[ -~]{4,}?\.dds", raw, re.I):
    a, b = struct.unpack_from("<HH", raw, m.end() + 8); PIC[f"{a}-{b}"] = m.group().decode().lower()
RW = rewards(JF / "jb/gamecommondata/binary")
B = {0: "All AP +{}", 1: "All DP +{}", 2: "Max HP +{}", 4: "Max Stamina +{}", 5: "Weight Limit +{} LT", 6: "Inventory +{}", 7: "All Accuracy +{}", 8: "All Evasion +{}", 9: "Enhancement Chance +{}", 10: "Max Valks' Cry +{}"}   # 10: Herald's Journal Vol. IV
BON = {p["quest"]["id"]: B[p["bonus"]["type"]].format(p["bonus"]["value"]) for j in load("adventure_journals.json")["journals"] for b in j["books"] for p in b["pages"] if p.get("bonus") and p["bonus"]["type"] in B}
# Book of Margahan: its rewards are Agris Fever upgrades, which the files don't list as bonuses (official wiki, Agris Fever page; page 10 completes the 100,000 total)
BON.update({f"{835 if n > 5 else 834}-{n - 5 if n > 5 else n}": t for n, t in {**{n: "Max Agris Fever +5,000" for n in (1, 2, 3, 6)}, **{n: "Max Agris Fever +10,000" for n in (4, 8, 10)}, 5: "Agris Fever Junk Loot +50%", 7: "Daily Agris Fever +2,500", 9: "Daily Agris Fever +2,500"}.items()})
# ---- steps from the quest conditions. {12|Name} is an item link
def item(i, n=1): return f"{{{i}|{IT.get(i, 'item')}}}" + (f" x{n:,}" if n > 1 else "")
def acq(e):
    s = cl(re.sub(r"\n", " ", e.get("acquisition") or "")).replace("Can be obtained through ", ""); s = re.sub(r"^\[?(Main Quest|Quest|Dialogue|Interaction|Knowledge Exchange)\]?\s*-?\s*", lambda m: {"Main Quest": "main quest: ", "Quest": "quest: ", "Dialogue": "talk to ", "Interaction": "", "Knowledge Exchange": "exchange: "}[m[1]], s).strip(" :-")
    return s if s.lower() != e["name"].lower() else ""
def know(e):
    a = acq(e); n = e["name"]; ar = AREA.get(n) or ()
    if len(ar) == 1 and next(iter(ar)) not in a: a = (a + ", " if a else "") + next(iter(ar))
    return [cl(n), a]
def qn(i):
    q = Q.get(i); return f'"{cl(q["name"])}"' + (f' from {at(cl(q["giver"]))}' if q.get("giver") and q["giver"] not in ("Item", "Black Spirit") else "") if q else ""
def steps(i, story):
    q = Q[i]; S, L, H = [], [], []; dsl = q["conditions"].get("completeDsl") or ""
    G = GD.G.get(i)
    if G: S += [x.strip() for x in G.split("|")]
    if 897 <= int(i.split("-")[0]) <= 903 or i.split("-")[0] in ("960", "961"): S += [x.strip() for x in (GD.BOSS + cl(q["objective"]).strip("; ")).split("|")]; return S, L
    for f, a in re.findall(r"(\w+)\(([^()]*)\)", dsl):
        f = f.lower(); v = [x.strip() for x in a.split(",")]; n = [int(x) if re.fullmatch(r"-?\d+", x) else 0 for x in v]; t = None
        if f == "checkmentaltheme" and n[0] in KT:
            E = BYT[n[0]]; ks = [know(e) for e in E]
            if i.startswith("8725-"): ks = [[f"Chest {x+1}", w] for x, w in enumerate(GD.CH[int(i[-1]) - 1])]
            else: S.append(f"Learn all {len(E)} entries of the knowledge category {cl(KT[n[0]])} (H).")
            L.append([cl(KT[n[0]]), ks]); continue
        if f == "checkcollectitemcount":
            ids = [x for x in n[1::3] if x in IT]; S.append(f"Have {n[0]} different items of the list below in your bag, one of each. You keep them." if n[0] > 1 else "Have one item of the list below in your bag. You keep it."); S.append("Talk to Deve, the Storage Keeper of Altinova, to finish the page.")
            L.append([f"Any {n[0]} of these", [[f"{{{x}|{IT[x]}}}", ""] for x in ids]]); continue
        if G: continue
        if f in ("clearquest", "alreadyclearquest") and len(n) > 1: t = f"Finish the quest {qn(f'{n[0]}-{n[1]}')}." if qn(f"{n[0]}-{n[1]}") else None
        elif f == "collectknowledge" and n[0] in KE: e = KE[n[0]]; a = acq(e); t = f"Learn the knowledge {cl(e['name'])}" + (f" ({a})" if a else "") + "."
        elif f in ("killmonster", "killmonstertogether") and CH.get(n[0]): t = f"Kill {CH[n[0]]}" + (f" x{n[-1]:,}" if n[-1] > 1 else "") + "."
        elif f == "gatheritem" and n[0] in IT: t = f"Get {item(n[0], max(1, n[2]))} yourself; buying it doesn't count."
        elif f == "exchangeitem" and n[0] in IT: t = f"Bring {item(n[0], max(1, n[2]))}" + (f" to {at(NID[n[3]]['name'])}" if len(n) > 3 and n[3] in NID else "") + "."
        elif f == "useitem" and n[0] in IT: t = f"Use {item(n[0])}."
        elif f == "meet" and n[0] in NID and "Black Spirit" not in NID[n[0]]["name"]: t = f"Talk to {at(NID[n[0]]['name'])}."
        elif f == "checkeditstring": t = f"Type {a.strip()} in General chat."
        elif f == "checklinknode": t = f"Link {ND.get(n[0], '')} and {ND.get(n[1], '')} with Contribution Points."
        elif f == "npcworkermaking" and n[0] in IT: t = f"Have a worker craft {item(n[0])}."
        elif f == "checkquestclearcount": t = f"Your family needs {n[0]:,} finished quests. Daily and other repeatable quests don't count."
        if t and t not in S: S.append(t)
    goals = [x for x in (cl(y) for y in q["objective"].split(";")) if x]
    if story or not S: S = goals + ([] if story else S)   # story quests: the goal already says it; the hints below follow
    for l in re.findall(r"※\s*([^\n※]+)", q["desc"] or ""):
        l = cl(l)
        if len(l) > 18 and "must be completed in order" not in l and not l.startswith(("Complete the objective and talk to Deve", "Select the Adventure Log")) and not G: H.append(l if l[-1] in ".!?" else l + ".")
    H = list(dict.fromkeys(H)); return S + [h for h in H if re.match("Hand over", h)] + [h for h in H if not re.match("Hand over", h)], L
if KEEP:
    for f in OLD.glob("*.webp"): shutil.copy(f, OUT)
    oi = json.load(open(OLD / "index.json")); sb, ss, sc = (oi["z"][x] for x in "psc"); shots, pc = {}, {}; cover = lambda c: json.dumps(c)
    for (k, _, _, bs), o in zip(SH, oi["s"]):
        for b, ob, op in zip(bs, o[3], json.load(open(OLD / f"{k}.json"))):
            pc[cover(b[4])] = ob[2]
            for i, p in zip(b[3], op): shots[PIC.get(i)] = p[6]
    big = small = allc = []
else:
    # ---- picture sheets: rows of pictures, a new sheet every ~1,050 px
    shots, order_, sheet = {}, [], []
    for s in SH:
        for b in s[3]:
            for q in b[3]:
                if PIC.get(q) and PIC[q] not in shots:
                    f = JF / "jz" / (re.sub(r"^ui_texture/", "", PIC[q]).replace("/", "__")[:-4] + ".webp")
                    if not f.exists(): f = JF / "jz" / f"icon__quest__{PIC[q].split('/')[-1][:-4]}.webp"
                    shots[PIC[q]] = None
                    if f.exists(): order_.append((PIC[q], f))
    def pack(files, name, W=1080, H=1050, fit=None, q=80):
        pos, img, x, y, h, n = {}, None, 0, 0, 0, 0; sizes = []
        def close():
            nonlocal img
            if img is not None: c = img.crop((0, 0, W, y + h)); c.save(OUT / f"{name}{n}.webp", quality=q, method=3); sizes.append(list(c.size))
        for k, f in files:
            im = (Image.open(f) if isinstance(f, Path) else f).convert("RGBA")
            if fit: im.thumbnail(fit, Image.LANCZOS)
            if im.width > W: im.thumbnail((W, H))
            if x + im.width > W: x, y, h = 0, y + h, 0
            if img is not None and y + im.height > H: close(); n += 1; img = None
            if img is None: img = Image.new("RGBA", (W, H + 400), (0, 0, 0, 0)); x = y = h = 0
            img.paste(im, (x, y)); pos[k] = [n, x, y, im.width, im.height]; x += im.width; h = max(h, im.height)
        close(); return pos, sizes
    big = [(k, f) for k, f in order_ if Image.open(f).width > 150]; small = [(k, f) for k, f in order_ if Image.open(f).width <= 150]
    pb, sb = pack(big, "p", fit=(400, 400)); ps, ss = pack(small, "s", W=960, H=960)
    for k, v in pb.items(): shots[k] = ["p", *v]
    for k, v in ps.items(): shots[k] = ["s", *v]
    # ---- covers: the plain ones go to the site's slate and gold, the painted ones are only calmed down
    UV = {m[1]: (list(map(int, m[2].split())), m[3]) for m in re.finditer(r'<Texture ID="([^"]+)" Size="[^"]*" UV="([^"]+)" Path="([^"]+)"', gzip.open(JF / "tsc.xml.gz").read().decode("utf8", "replace"))}
    def tone(im, k):   # k: how much of the slate/gold recolouring
        a = np.asarray(im.convert("RGBA")).astype(np.float32); rgb = a[..., :3]; l = (rgb @ [.299, .587, .114]) / 255
        hi = np.clip((l - .52) / .3, 0, 1)[..., None]; base = np.array([26, 32, 43]) + (np.array([118, 134, 164]) - [26, 32, 43]) * np.clip(l * 1.25, 0, 1)[..., None]
        t = base * (1 - hi) + np.array([214, 179, 98]) * hi; a[..., :3] = rgb * (1 - k) + t * k; return Image.fromarray(a.clip(0, 255).astype("uint8"), "RGBA")
    cv = {}
    INT = "Combine_Etc_Adventure_Integration_"
    def cover(c):
        # the painted covers: the story window's name → the same picture in the Adventure Log sheets
        c = [y for x in c for y in (INT + re.sub(r"^Combine_Etc_(MorningLand|Edania)_MainQuest_", r"\1_", x), x)]
        c = [x for x in c if re.search(r"_Normal$|_BG$", x) and "Secret" not in x and "Frame_N" not in x and x in UV and "Popup" not in x and (JF / "jt/ui_texture" / (UV[x][1].lower()[:-4] + ".png")).exists() and .55 < (UV[x][0][2] - UV[x][0][0]) / max(1, UV[x][0][3] - UV[x][0][1]) < .9]
        return c[0] if c else "Combine_Etc_Adventure_Integration_Adventure_Book_Default_BG"
    SHEETS = {}
    def cut(n):
        (x0, y0, x1, y1), p = UV[n]; f = JF / "jt/ui_texture" / (p.lower()[:-4] + ".png")
        if f not in SHEETS: SHEETS[f] = Image.open(f).convert("RGBA")
        im = SHEETS[f].crop((x0 - 1, y0 - 1, x1, y1)).resize((190, 262), Image.LANCZOS); return tone(im, .72 if "Default" in n or "Region" in n else .28)
    allc = list(dict.fromkeys(cover(b[4]) for s in SH for b in s[3])); pc, sc = pack([(c, cut(c)) for c in allc], "c", W=1900, H=2700)
    bk = JF / "jt/ui_texture/renewal/pcremaster/remaster_etc_adventurebook.png"
    im = Image.open(bk).convert("RGBA"); a = np.asarray(im).astype(np.float32); l = (a[..., :3] @ [.299, .587, .114]) / 255
    a[..., :3] = np.array([17, 20, 27]) + (np.array([50, 58, 75]) - [17, 20, 27]) * np.clip((l - .1) / .8, 0, 1)[..., None]; Image.fromarray(a.clip(0, 255).astype("uint8"), "RGBA").save(OUT / "book.webp", quality=88, method=3)
    sf = Image.open(JF / "jt/ui_texture/combine/etc/combine_etc_adventure_integration.png").convert("RGBA").crop((0, 0, 1179, 855)); a = np.asarray(sf).astype(np.float32); l = (a[..., :3] @ [.299, .587, .114]) / 255
    a[..., :3] = np.array([11, 13, 18]) + (np.array([92, 106, 134]) - [11, 13, 18]) * np.clip(l * 2.1, 0, 1)[..., None]; Image.fromarray(a.clip(0, 255).astype("uint8"), "RGBA").save(OUT / "shelf.webp", quality=86, method=3)
# ---- output
ix, npg = [], 0
for k, name, ty, books in SH:
    R, X = [], []
    for b, bn, need, qs, c in books:
        inorder = any("must be completed in order" in (Q[q]["desc"] or "") for q in qs); pg = []
        for n, i in enumerate(qs):
            q = Q[i]; S, L = steps(i, not ty); goal = [g for g in (cl(x) for x in (q["objective"] or "").split(";")) if g]
            r = [[a, c2, IT[a]] for a, c2 in dict.fromkeys(RW.get(i) or []) if a in IT and a > 1 and 0 < c2 < 1000000][:8]
            g = cl(q.get("giver")); start = "" if ty or g in ("", "Item", "Black Spirit") else at(g)
            if not ty and g == "Black Spirit": start = "Black Spirit (,)"
            pg.append([i, cl(q["name"]), goal, S, start, r, shots.get(PIC.get(i)) or 0, L]); npg += 1
        X.append(pg); R.append([bn, need, pc[cover(c)], [[i, BON.get(i, "")] if BON.get(i) else i for i in qs], int(inorder)])
    ix.append([k, name, ty, R]); put(f"{k}.json", X)
v0 = {"s": ix, "z": {"p": sb, "s": ss, "c": sc}}; put("index.json", v0)
print("shelves", len(ix), "pages", npg, "pictures", len(big), len(small), "sheets", len(sb), len(ss), "covers", len(allc), "bonus", len(BON)); # ---- what the app's screen reader (src/scan/reader.js) needs to recognise a page: its heading and hashes of some of its words, never its text
def fnv(w):
    h = 2166136261
    for c in w: h = ((h ^ ord(c)) * 16777619) & 0xffffffff
    return h % 65521
import unicodedata
def plain(t): return re.sub(r"[^a-z0-9]+", " ", "".join(c for c in unicodedata.normalize("NFD", t.lower()) if not unicodedata.combining(c))).strip()
SC, freq = {}, collections.Counter()
wd = lambda t: [w for w in plain(t).split(" ") if len(w) > 3 or w.isdigit()]
lines = lambda i: [l for l in (cl(x) for x in re.sub(r"<br ?/?>", "\n", Q[i]["desc"] or "").split("\n")) if l]
for *_, books in SH:
    for b in books:
        for i in b[3]: freq.update(set(wd(" ".join(lines(i)))))
for k, _, _, books in SH:
    SC[k] = [[[plain(lines(i)[0]) if lines(i) and len(lines(i)[0]) < 48 else "", [fnv(w) for w in sorted(set(wd(" ".join(lines(i)))), key=lambda w: (freq[w], w))[:22] ]] for i in b[3]] for b in books]
put("scan.json", SC)
put("find.json", [[k, x, y, cl(Q[q]["name"]), cl(Q[q]["objective"]).strip("; ")] for k, _, _, books in SH for x, b in enumerate(books) for y, q in enumerate(b[3])])
ver = hashlib.sha1(b"".join(f.read_bytes() for f in sorted(OUT.iterdir()))).hexdigest()[:8]; shutil.rmtree(OLD, ignore_errors=True) if KEEP else 0; OUT.rename(OUT.parent / ver); print("version", ver)
