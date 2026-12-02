"""tools/quest-start.json: who starts a quest and where, keyed "quest name|turn-in NPC" (quests.json's
"giver" is the NPC the quest is handed in to). Sources, best first:
  tools/quest-start-sheet.txt  community sailing/barter sheets: start NPC|area|quest title
  /tmp-style inputs: bdolytics quest -> accept NPC id, BDOCodex NPC id -> name and area
  python3 tools/make_quest_start.py <quests.json> <qn.json> <titles.json> <npcplace.json>
"""
import json, os, re, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
Q = json.load(open(sys.argv[1], encoding="utf-8"))
QN, TT, NP = (json.load(open(p, encoding="utf-8")) for p in sys.argv[2:5])
AREA = {"OE": "Oquilla's Eye", "PE": "Port Epheria", "Velia": "Velia", "Iliya": "Iliya Island", "Kuit": "Kuit Islands", "Cheongsa": "Cheongsa"}
clean = lambda s: re.sub(r"<PA[^>]*>", "", s or "").strip()
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower().replace("[barter]", "").replace("[daily]", "").replace("[weekly]", ""))
byid = {x["id"]: x for x in Q}
out = {}
for q, (a, c) in QN.items():
    x = byid.get(q)
    if x and a and TT.get(a):
        out[clean(x.get("name")) + "|" + (x.get("giver") or "")] = [TT[a], NP.get(a, "")]
bynorm = {}
for x in Q:
    bynorm.setdefault(norm(clean(x.get("name"))), []).append(x)
miss = []
for line in open(os.path.join(root, "tools", "quest-start-sheet.txt"), encoding="utf-8"):
    if not line.strip():
        continue
    who, area, title = line.rstrip("\n").split("|")
    hits = bynorm.get(norm(title)) or [x for k, L in bynorm.items() if norm(title) in k for x in L]
    if not hits:
        miss.append(title)
    for x in hits:
        out[clean(x.get("name")) + "|" + (x.get("giver") or "")] = [who, AREA.get(area, area)]
json.dump(out, open(os.path.join(root, "tools", "quest-start.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(f"quest starts: {len(out)}; sheet titles not found: {miss}")
