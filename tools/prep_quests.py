"""Quest rewards: tools/quest-rewards.json ({itemId: [[quest, giver, count], ...]}) → game.json items[*].qr.
quest-rewards.json comes from the game's quest.dbss (reward slots: 0x0f, u32 0, u32 item, u32 count after each
quest's complete condition) joined with the extractor's quests.json for names and quest givers.
"""
import json, os, re
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
gp = os.path.join(root, "public", "game.json")
R = json.load(open(os.path.join(root, "tools", "quest-rewards.json"), encoding="utf-8"))
# where a quest giver stands — only for NPCs that the game places in one area (tools/npc-places.json)
PL = json.load(open(os.path.join(root, "tools", "npc-places.json"), encoding="utf-8"))
# who starts the quest and where (tools/make_quest_start.py) — "quest name|turn-in NPC": [start NPC, area]
QS = json.load(open(os.path.join(root, "tools", "quest-start.json"), encoding="utf-8"))
def label(name, turnin):
    st = QS.get(name + "|" + turnin)
    if st:
        return "from " + st[0] + (f" ({st[1]})" if st[1] else "")
    if not turnin or turnin == "Item":
        return ""
    return "hand in to " + turnin + (f" ({PL[turnin]})" if PL.get(turnin) else "")
g = json.load(open(gp, encoding="utf-8"))
n = 0
for e in g["items"].values():
    e.pop("qr", None)
for k, L in R.items():
    if k in g["items"]:
        seen, out = set(), []
        for q in L:
            nm = re.sub(r"<PA[^>]*>", "", q[0]).strip()
            q = [nm, label(q[0].strip(), q[1]) or label(nm, q[1]), q[2]]
            if q[0] not in seen:
                seen.add(q[0]); out.append(q)
        g["items"][k]["qr"] = out[:25] + ([["", "", len(out) - 25]] if len(out) > 25 else [])
        n += 1
json.dump(g, open(gp, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
print(f"quests: rewards for {n} items")
