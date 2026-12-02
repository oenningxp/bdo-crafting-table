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
NODEPOS = {}
def label(name, turnin):
    """(text, place) — place is the area named in the text, for the map pin"""
    st = QS.get(name + "|" + turnin)
    if st:
        return "from " + st[0] + (f" ({st[1]})" if st[1] else ""), st[1]
    if not turnin or turnin == "Item":
        return "", ""
    return "hand in to " + turnin + (f" ({PL[turnin]})" if PL.get(turnin) else ""), PL.get(turnin, "")
# Edania "Vestige of <realm> I–V": 5 one-time quests, 1 Twilight of the End each. They open at the zone's
# minimum displayed AP and are taken from the Vestige NPC that also sells the zone's Marni scroll
# (blackdesertfoundry.com Edania monster zones guide; bdocodex quests 9317/9318).
VEST = {"Aphrodon": ("Vestige of Goldroot", "Aphrodon Temple", 398), "Hermesia": ("Vestige of Ebonmere", "Hermesia Inner Castle", 403),
        "Magaia": ("Vestige of Everlight", "Magaia Temple", 408), "Aresion": ("Vestige of Crimsonflare", "Aresion Temple", 413),
        "Voidekaia": ("Vestige of Voidreach", "Event Horizon", 418)}
def vestiges(out):
    res, done = [], set()
    for q in out:
        m = re.match(r"Vestige of (\w+) (I|II|III|IV|V)$", q[0])
        if not m or m.group(1) not in VEST:
            res.append(q); continue
        r = m.group(1)
        if r in done:
            continue
        done.add(r); npc, zone, ap = VEST[r]
        n = sum(1 for x in out if re.match(rf"Vestige of {r} (I|II|III|IV|V)$", x[0]))
        pick = " (pick 1 of the 4 Twilight pieces)" if r == "Voidekaia" else ""
        res.append([f"Vestige of {r} I–V{pick}", f"1 each, {n} in total · from {npc} ({zone}), the NPC that sells the zone's scroll · opens at {ap}+ AP (displayed AP, not total)", 1]
                   + ([NODEPOS[zone.lower()] + [zone]] if zone.lower() in NODEPOS else []))
    return res
g = json.load(open(gp, encoding="utf-8"))
NODEPOS.update({n[1].lower(): [n[4], n[5]] for n in g["nodes"]})
n = 0
for e in g["items"].values():
    e.pop("qr", None)
for k, L in R.items():
    if k in g["items"]:
        seen, out = set(), []
        for q in L:
            nm = re.sub(r"<PA[^>]*>", "", q[0]).strip()
            t, pl = label(q[0].strip(), q[1])
            if not t:
                t, pl = label(nm, q[1])
            q = [nm, t, q[2]] + ([NODEPOS[pl.lower()] + [pl]] if pl and pl.lower() in NODEPOS else [])
            if q[0] not in seen:
                seen.add(q[0]); out.append(q)
        out = vestiges(out)
        g["items"][k]["qr"] = out[:25] + ([["", "", len(out) - 25]] if len(out) > 25 else [])
        n += 1
json.dump(g, open(gp, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
print(f"quests: rewards for {n} items")
