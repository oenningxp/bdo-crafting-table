"""Skill add-ons of each class, as recommended by the players of bdoclasshub.com (imported 01/01/2027 at the owner's request, credited and linked on
the page). Only which skill and which effects: names, pictures and texts of the skills are ours, from the game files.
  python3 tools/make_class_addons.py <extraction folder with class_skills.json>   reads tools/class-addons.txt, writes src/js/12c2-addons-data.js
class-addons.txt: class/spec=skillNo:effect+effect … (numbers of E below), "|" between two sets; after #pvp: class/spec@use=…; after #players pve or #players pvp: class/spec@nickname=…, sets of our own players"""
import json, re, sys, collections
from pathlib import Path
R = Path(__file__).resolve().parent.parent
BA, CD, CR, AS, DT, DR, MV = "Back Attack Damage +5% for %d sec", "Critical Hit Damage +5% for %d sec", "Critical Hit Rate +30% for %d sec", "Attack/Casting Speed +10% for %d sec", "All Damage Reduction -20 for %d sec to target", "All Damage Reduction +20 for %d sec", "Movement Speed +10% for %d sec"
f = lambda t, n: t.replace("%d", str(n)); nod = lambda t: re.sub(r" for %d sec", "", t)
# same order as the numbers; one wording for each effect. The source cut the duration of 40-43 off, so they have none (11: 12 sec is the only one the game has that starts with 1)
E = [f(BA,5), f(CD,5), f(CR,12), f(AS,12), f(DT,7), f(DR,15), f(MV,12), f(BA,7), f(CD,7), f(DT,10), f(AS,7), f(AS,12), "Recovers 35 HP per target hit", f(DR,10), "Recovers 35 HP per target hit", "Down Attack Damage +5% for 5 sec", f(MV,20), f(CR,7), "All Evasion +20 for 15 sec", "All DP -20 for 10 sec to target", "All Evasion -20 for 10 sec to target", "All Accuracy +20 for 12 sec", "All DP +20 for 15 sec", f(DT,12), "Down Attack Damage +5% for 7 sec", "All Accuracy Rate +5% for 10 sec", "All Evasion Rate -5% for 10 sec to target", f(CR,20), f(AS,20), "15% chance to Down Smash target", f(DR,25), "All Accuracy +20 for 7 sec", "All Evasion -20 for 7 sec to target", "Bleeding: 100 damage every 3 sec for 15 sec", "Down Attack Damage +5% for 7 sec", "All Accuracy +20 for 20 sec", "Attack/Casting Speed -5% for 4 sec to target", "Movement Speed -5% for 4 sec to target", f(CD,10), "All Evasion -20 for 12 sec to target", nod(DT), nod(DR), nod(AS), nod(DT), f(MV,7), "Bleeding: 100 damage every 3 sec for 9 sec", "Recovers 20 MP/WP/SP per target hit", "Down Attack Damage +5% for 5 sec", "All Evasion +20 for 10 sec", "Bleeding: 100 damage every 3 sec for 15 sec", f(BA,10), f(DT,7), "All DP -20 for 7 sec to target", "All DP +20 for 10 sec", "Air Attack Damage +5% for 7 sec", "All DP -20 for 10 sec to target", f(CD,5), f(DT,15), f(MV,10), f(DT,15), f(BA,7), f(DT,10)]
U = list(dict.fromkeys(E))
names = {}
for g in json.load(open(Path(sys.argv[1]) / "class_skills.json"))["groups"]:
    for r in g["ranks"]: names[r["skillNo"]] = re.sub(r"<[^>]*>", "", r.get("name") or "").strip()
LIB = sorted((R / "public/lib").glob("*/skills.json"))[-1].parent
out, own, pvp, skip, miss = {}, {}, 0, set(), []
for l in (R / "tools/class-addons.txt").read_text().splitlines():
    if l == "#pvp": pvp = 1; continue
    if l.startswith("#players"): pvp = 2; mode = l.endswith("pvp"); continue
    k, v = l.split("=", 1); k, _, use = k.partition("@"); c, _, sp = k.partition("/")
    F = LIB / f"skills-{c}.json"
    if not F.exists(): skip.add(c); continue
    S = json.load(open(F)); at = {r[0]: (i, j) for i, s in enumerate(S) for j, r in enumerate(s[3])}; at.update({s[0]: (i, 0) for i, s in enumerate(S) if s[0] not in at})
    for n, b in enumerate(v.split("|")):
        L = []
        for x in b.split():
            no, e = x.split(":"); nm = names[int(no)]
            if nm not in at: miss.append((k, no, nm)); continue
            L.append([S[at[nm][0]][0], at[nm][1]] + [U.index(E[int(i)]) for i in e.split("+")])
        t = use or ({0: "Tower spots", 1: "Pack to pack"}[n] if "|" in v else "")
        if pvp == 2: own.setdefault(c, {}).setdefault(sp, [[], []])[mode].append([use, L]); continue
        out.setdefault(c, {}).setdefault(sp, [[], []])[pvp].append([t, L])
(R / "src/js/12c2-addons-data.js").write_text("/* made by tools/make_class_addons.py: {e: effects, c: {class: {spec: [pve, pvp]}}, p: {class: {spec: [pve, pvp]}} of our own players}, a set = [use, [[skill, rank, effect, effect]…]] */\nconst CADD=" + json.dumps({"e": U, "c": out, "p": own}, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("classes", len(out), "left out", skip, "missing", miss)
