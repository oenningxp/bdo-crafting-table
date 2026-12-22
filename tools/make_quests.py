"""Builds tools/quest-rewards.json from the game's quest tables plus the extractor's quests.json and items.json.
  python3 tools/make_quests.py <gamecommondata/binary dir> <extractor data dir>
quest.dbss holds one record per quest, in allquestlist.bss order:
  lead bytes, two UTF-16 condition scripts, source objective, the quest id, a u32-counted u16 list, 8 bytes, a block
  kind (4 or 7), extra bytes, then two u32-counted reward lists (always given; pick one), and later the id again.
A reward holds its item at +25 and the count at +29. LAYOUTS lists the sizes that changed between clients; the one
that walks every record to the end of the file is the right one.
"""
import json, os, re, struct, sys
bdir, ddir = sys.argv[1], sys.argv[2]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = open(os.path.join(bdir, "quest.dbss"), "rb").read()
a = open(os.path.join(bdir, "allquestlist.bss"), "rb").read()
ids = struct.unpack_from(f"<{struct.unpack_from('<I', a, 4)[0]}I", a, 8)
U = lambda o: struct.unpack_from("<I", d, o)[0]
SLOT = re.compile(rb"\x0f\x00\x00\x00\x00")
LAYOUTS = [(12, 0, 178, 13), (12, 10, 178, 11), (16, 17, 180, 11)]  # lead, extra, reward size, trailer (last: client 3554, Dec 2026)

def walk(lead, extra, stride, trailer):
    out, p = {}, 4
    for q in ids:
        p += lead
        for _ in range(2):  # accept / complete scripts
            n = struct.unpack_from("<Q", d, p)[0]
            if n > 20000: return None
            p += 8 + 2 * n
        key = struct.pack("<I", q)
        k = d.find(key, p, p + 20000)
        while k >= 0:  # the id follows the objective text, whose length must end right before the category
            c = k + 8
            n = U(c)
            if n < 200 and d[c + 4 + 2 * n + 8] in (4, 7): break
            k = d.find(key, k + 1, p + 20000)
        if k < 0: return None
        c += 4 + 2 * n + 9 + extra
        rew = []
        for _ in range(2):
            n = U(c); c += 4
            if n > 256: return None
            rew += [(U(c + i * stride + 25), U(c + i * stride + 29)) for i in range(n)]
            c += n * stride
        e = d.find(key, c)
        if e < 0: return None
        # rewards in later blocks (season and class quests): same slot, 0x0f then a zero, right before item and count
        for m in SLOT.finditer(d, c, e):
            rew.append(struct.unpack_from("<II", d, m.end()))
        out[f"{q & 0xFFFF}-{q >> 16}"] = rew
        p = e + 4 + trailer
    return out if p == len(d) else None

rec = next((r for r in (walk(*l) for l in LAYOUTS) if r), None)
if not rec: sys.exit("quest.dbss: the record layout changed again — add it to LAYOUTS (see the extractor's quest decoder)")
quests = {x["id"]: x for x in json.load(open(os.path.join(ddir, "quests.json"), encoding="utf-8"))}
items = {x["id"] for x in json.load(open(os.path.join(ddir, "items.json"), encoding="utf-8"))}
out = {}
for q, rew in rec.items():
    x = quests.get(q)
    if not x or not x.get("name"): continue
    for it, c in rew:
        if it in items and 0 < c < 1000000:
            L = out.setdefault(str(it), [])
            if not any(r[0] == x["name"] for r in L):
                L.append([x["name"], x.get("giver") or "", c])
json.dump(out, open(os.path.join(root, "tools", "quest-rewards.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"quests: {len(rec)} quest records, rewards for {len(out)} items")
