"""Royal Workshop guide (#workshop, src/js/12i-workshop.js): the chance of every good in the 20 production workshops and the 84 processing
recipes, from the game's own tables. Writes src/js/12i-workshop-data.js. Run after a new extraction, and again when icons arrive:
  python3 tools/make_workshop.py <folder with the .bss tables> <items.json of the extraction>
palacemanagementstaticstatus: lists of [index, chance / 1e6, exchange key] (production) and [index, exchange key] (processing).
itemexchangesource: key twice, materials at +46 (count, then item u32 + quantity u64), then work and the result group. itemsubgroup: the result."""
import json, os, struct, sys
B, items = sys.argv[1], sys.argv[2]
rd = lambda n: open(os.path.join(B, n), "rb").read()
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s, x, b, U = rd("itemsubgroup.bss"), rd("itemexchangesource.bss"), rd("palacemanagementstaticstatus.bss"), struct.unpack_from
I = {i["id"]: i for i in json.load(open(items, encoding="utf-8"))}
def result(k):
    t = struct.pack("<IIII", k, 0, 0, 0); q = s.find(t)
    while q >= 0:
        n, i = U("<II", s, q + 16)
        if 0 < n < 20 and i in I: return i
        q = s.find(t, q + 1)
def ex(k):
    q = x.find(struct.pack("<II", k, k)); c, = U("<I", x, q + 46); p = q + 50
    M = [v for i in range(c) for v in U("<IQ", x, p + 12 * i)]; p += 12 * (c + 1) + 12
    return result(U("<I", x, p + 11)[0]), M
P, Q, p = [], [], b.find(bytes.fromhex("0100110000000800000000")) 
for _ in range(20):
    _, _, c = U("<HII", b, p); p += 10; P.append([v for j in range(c) for v in (ex(U("<I", b, p + 10 * j + 6)[0])[0], round(U("<I", b, p + 10 * j + 2)[0] / 1e4, 1))]); p += 10 * c
n, = U("<I", b, p); p += 4; assert n == 12
for _ in range(12):
    _, _, c = U("<HII", b, p); p += 10; Q.append([[r, M] for r, M in (ex(U("<I", b, p + 6 * j + 2)[0]) for j in range(c))]); p += 6 * c
S = {i for w in P for i in w[::2]} | {r for w in Q for r, _ in w} | {m for w in Q for _, M in w for m in M[::2]}
ic = lambda i: int(os.path.exists(os.path.join(root, "public/icons", f"{i}.webp")))
D = {i: [I[i]["name"].replace("Artisinal", "Artisanal"), I[i].get("grade", 0), I[i].get("buyPrice") or 0, ic(i)] for i in sorted(S)}
js = lambda v: json.dumps(v, ensure_ascii=False, separators=(",", ":"))
open(os.path.join(root, "src/js/12i-workshop-data.js"), "w", encoding="utf-8").write(
    "/* made by tools/make_workshop.py. RWI: item → [name, grade, trade price, has an icon]; RWP: [item, chance %, …] per production workshop; RWQ: [good, [material, quantity, …]] per processing workshop */\n"
    f"const RWI={js(D)},RWP={js(P)},RWQ={js(Q)};\n")
print("royal workshop:", len(P), "+", sum(len(w) for w in Q), "goods,", sum(1 for v in D.values() if not v[3]), "without icon")
