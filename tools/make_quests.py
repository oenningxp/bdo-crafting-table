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
from quest_table import rewards
rec = rewards(bdir)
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
