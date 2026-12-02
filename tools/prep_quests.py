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
# where the quest is accepted, from bdolytics (quest's NPC) + BDOCodex (that NPC's spawn) — "quest name|giver": area
QP = json.load(open(os.path.join(root, "tools", "quest-places.json"), encoding="utf-8"))
g = json.load(open(gp, encoding="utf-8"))
n = 0
for k, L in R.items():
    if k in g["items"]:
        seen, out = set(), []
        for q in L:
            q = [re.sub(r"<PA[^>]*>", "", q[0]).strip()] + q[1:3]
            pl = QP.get(q[0] + "|" + q[1]) or PL.get(q[1])
            if pl:
                q.append(pl)
            if q[0] not in seen:
                seen.add(q[0]); out.append(q)
        g["items"][k]["qr"] = out[:25] + ([["", "", len(out) - 25]] if len(out) > 25 else [])
        n += 1
json.dump(g, open(gp, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
print(f"quests: rewards for {n} items")
