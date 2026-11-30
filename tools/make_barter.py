"""Builds tools/barter.json from the game's barter tables (gamecommondata/binary/barter_normal.bss)
plus the extractor's items.json and npcs.json.
  python3 tools/make_barter.py <gamecommondata/binary dir> <extractor data dir>
barter_normal.bss: "PABR", then two sections (barter trades; coin/material exchanges), each:
u32 groups, per group u16 regionKey + u32 count + count × 70-byte records
<H I I Q Q I Q Q I I I I I I> = region, chance, giveItem, giveCount, -, getItem, getCount, -, ...
"""
import json, os, struct, sys
bdir, ddir = sys.argv[1], sys.argv[2]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
items = {x["id"]: x for x in json.load(open(os.path.join(ddir, "items.json"), encoding="utf-8"))}
npcs = json.load(open(os.path.join(ddir, "npcs.json"), encoding="utf-8"))
d = open(os.path.join(bdir, "barter_normal.bss"), "rb").read()
assert d[:4] == b"PABR"
o, trades = 4, []
for kind in (0, 1):
    ng = struct.unpack_from("<I", d, o)[0]; o += 4
    for _ in range(ng):
        rk, n = struct.unpack_from("<HI", d, o); o += 6
        for _ in range(n):
            r = struct.unpack_from("<HIIQQIQQIIIIII", d, o); o += 70
            t = [rk, r[2], r[3], r[5], r[6], kind]
            if r[2] and r[5] and t not in trades:
                trades.append(t)
islands = {}
for n in npcs:
    for s in n.get("spawns", []):
        rk = s["regionKey"]
        if rk in {t[0] for t in trades} and (rk not in islands or "Node" in (n.get("title") or "")):
            islands[rk] = [s["regionName"], round(s["pos"][0]), round(s["pos"][2])]
g = json.load(open(os.path.join(root, "public", "game.json"), encoding="utf-8"))
extra = {}
for t in trades:
    for i in (t[1], t[3]):
        if str(i) not in g["items"] and i in items:
            x = items[i]
            extra[str(i)] = {"n": x.get("name") or f"Item {i}", "g": x.get("grade", 0), "c": x.get("category", ""), "d": x.get("description", "")}
json.dump({"islands": islands, "t": trades, "extraItems": extra}, open(os.path.join(root, "tools", "barter.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
open(os.path.join(root, "tools", "barter-icons.txt"), "w").write("\n".join(sorted(extra)) + "\n")
print(f"barter: {len(trades)} trades on {len(islands)} islands, {len(extra)} new items")
