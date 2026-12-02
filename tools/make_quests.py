"""Builds tools/quest-rewards.json from the game's quest.dbss plus the extractor's quests.json and items.json.
  python3 tools/make_quests.py <path to quest.dbss> <extractor data dir>
Each quest record starts with a header: u16 group, u16 index, 2 flag bytes, u32 1, 10 bytes, then 0x04 or 0x07
and a u32. Its reward slots follow (0x0f, u32 0, u32 item, u32 count) up to the record's first condition text,
and the record ends where the next header starts. Checked against BDOCodex: the reward lists match.
"""
import json, os, re, struct, sys, bisect
src, ddir = sys.argv[1], sys.argv[2]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = open(src, "rb").read()
quests = {x["id"]: x for x in json.load(open(os.path.join(ddir, "quests.json"), encoding="utf-8"))}
items = {x["id"] for x in json.load(open(os.path.join(ddir, "items.json"), encoding="utf-8"))}
H = []
for m in re.finditer(rb"(?s)(....)..\x01\x00\x00\x00.{10}[\x04\x07].\x00\x00\x00", d):
    g, k = struct.unpack_from("<HH", d, m.start())
    if f"{g}-{k}" in quests:
        H.append((m.start(), f"{g}-{k}"))
# condition texts (UTF-16): the reward slots end where the first one starts
texts = []
for s in {x["conditions"].get(c) for x in quests.values() for c in ("acceptDsl", "completeDsl")}:
    if s and len(s) >= 4:
        b = s.encode("utf-16le"); i = d.find(b)
        while i >= 0:
            texts.append(i); i = d.find(b, i + 1)
texts.sort()
slots = [m.start() for m in re.finditer(rb"\x0f\x00\x00\x00\x00", d)]
out = {}
for n, (p, q) in enumerate(H):
    end = H[n + 1][0] if n + 1 < len(H) else len(d)
    j = bisect.bisect_left(texts, p)
    if j < len(texts) and texts[j] < end:
        end = texts[j]
    x = quests[q]
    if not x.get("name"):
        continue
    for i in slots[bisect.bisect_left(slots, p):bisect.bisect_left(slots, end)]:
        it, c = struct.unpack_from("<II", d, i + 5)
        if it in items and 0 < c < 1000000:
            L = out.setdefault(str(it), [])
            if not any(r[0] == x["name"] for r in L):
                L.append([x["name"], x.get("giver") or "", c])
json.dump(out, open(os.path.join(root, "tools", "quest-rewards.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"quests: {len(H)} quest records, rewards for {len(out)} items")
