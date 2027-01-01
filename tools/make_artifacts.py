"""The artifacts and what each lightstone gives by itself, for the Artifacts & Lightstones tab (src/js/12b-lightstones.js, 12b2-artifacts.js).
Run after a new extraction or new gear data: python3 tools/make_artifacts.py
Writes src/js/12a-artifacts-data.js. Artifact numbers: tools/garmoth-stats.json, the same the profile uses; lightstones: their description in the game."""
import json, re, glob
from pathlib import Path
R = Path(__file__).resolve().parent.parent; J = lambda p: json.load(open(R / p, encoding="utf-8"))
S = J("tools/garmoth-stats.json"); S = S if "735201" in S else next(v for v in S.values() if isinstance(v, dict) and "735201" in v)
N = J("tools/item-names.json"); T = J("public/item-text.json"); G = J("public/game.json")["items"]
sk = dict(gat="Gathering", fis="Fishing", hun="Hunting", coo="Cooking", alc="Alchemy", pro="Processing", trai="Training", trad="Trading", far="Farming", sai="Sailing", bar="Bartering", mou="Mount", lifeall="Life")
L = {"exp" + k: (v + " EXP", "%") for k, v in sk.items()}
L |= {"mast" + k: (v + " Mastery", "") for k, v in dict(gath="Gathering", fish="Fishing", hunt="Hunting", cook="Cooking", alch="Alchemy", proc="Processing", trai="Training", sail="Sailing", all="Life Skill").items()}
L |= dict(gatidr=("Gathering Item Drop Rate", "%"), psr=("Processing Success Rate", "%"), mlap=("Melee AP", ""), rap=("Ranged AP", ""), map=("Magic AP", ""), hap=("All AP", ""),
  melacc=("Melee Accuracy", ""), ranacc=("Ranged Accuracy", ""), magacc=("Magic Accuracy", ""), eaam=("Extra AP Against Monsters", ""), mldr=("Melee Damage Reduction", ""), radr=("Ranged Damage Reduction", ""),
  madr=("Magic Damage Reduction", ""), meev=("Melee Evasion", ""), raev=("Ranged Evasion", ""), maev=("Magic Evasion", ""), dr=("All Damage Reduction", ""), hdr=("All Damage Reduction", ""), ev=("All Evasion", ""),
  hev=("All Evasion", ""), mdr=("Monster Damage Reduction", ""), hp=("Max HP", ""), stam=("Max Stamina", ""), bsr=("Max Black Spirit's Rage", "%"))
ORD = ["hap", "eaam", "hdr", "hev", "mdr", "hp", "stam", "mastall", "explifeall", "expmou", "gatidr", "psr"]
A = []
for i in sorted((k for k, v in S.items() if v.get("t") == 17), key=int):
    e = S[i]["e"][0]; n = N[i][0]; life = n.startswith("Sethra") or i == "933501"
    A.append([int(i), n.replace("Barter EXP", "Bartering EXP"), 3 if 735000 < int(i) < 736000 else 4 if int(i) < 930000 or i == "933501" else 5, {L[k][0]: e[k] for k in sorted(e, key=lambda k: ORD.index(k) if k in ORD else -1)}, int(life), (G.get(i) or {}).get("gs") or []])
P = sorted({x[0] for x in L.values() if x[1]})
ls = J(str(Path(glob.glob(str(R / "public/lib/*/lightstones.json"))[0]).relative_to(R)))["s"]; ST = {}
for g in sorted({g for s in ls for g in s[1]}):
    m = re.search(r"following effects?\s*\n(.*?)\n\s*\n", (T.get(str(g)) or "") + "\n\n", re.S)
    E = [x.strip(" -").replace("Barter EXP", "Bartering EXP") for x in re.split(r"\n|, (?=Extra)", m[1]) if re.search(r"[+-]\d", x)] if m else []
    if E: ST[g] = E
    print(g, (G.get(str(g)) or {}).get("n"), E)
(R / "src/js/12a-artifacts-data.js").write_text("/* made by tools/make_artifacts.py: [id, name, grade, {effect: number}, life, monster zones], the effects counted in %, and what each lightstone gives by itself */\nconst ARTS="
  + json.dumps(A, ensure_ascii=False, separators=(",", ":")) + ",ARTP=" + json.dumps(P, ensure_ascii=False) + ",LSTE=" + json.dumps(ST, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
print(len(A), "artifacts", len(ST), "lightstones")
