"""Who sells what, and where each vendor stands: brings tools/vendors.json up to date with an extraction.
  python3 tools/make_vendors.py <folder with items.json and npcs.json>     then python3 tools/prep_vendors.py
Run after every extraction. vendors.json had stayed on an old one: the fruit, herb and mushroom vendors of Heidel, Velia, Altinova,
Valencia, Duvencrune and Grana were missing, and the shopping list sent a player to Calpheon for apples (01/01/2027)."""
import json, sys, os
src = sys.argv[1]; root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); J = lambda *p: json.load(open(os.path.join(*p), encoding="utf-8"))
I = J(src, "items.json"); I = I if isinstance(I, list) else list(I.values()); N = {n["id"]: n for n in J(src, "npcs.json")}
V = J(root, "tools", "vendors.json"); g = J(root, "public", "game.json")["items"]; SKIP = {"Battle Arena"}   # not in the open world
new, links, off = [], 0, 0
for x in I:
    k = str(x["id"])
    if k not in g: continue
    now = [int(u.split(":")[-1]) for u in (x.get("vendors") or {}).get("urns", [])]; old = V["items"].get(k, [])
    if not now: continue
    keep = [v for v in old if v in now or v not in N]; off += len(old) - len(keep)
    for v in now:
        if v in keep: continue
        sp = (N.get(v) or {}).get("spawns")
        if not sp or not sp[0].get("pos") or sp[0].get("regionName") in SKIP: continue
        if str(v) not in V["npcs"]:
            V["npcs"][str(v)] = [N[v]["name"], (N[v].get("title") or "").strip("<>"), round(sp[0]["pos"][0]), round(sp[0]["pos"][2]), sp[0].get("regionName") or ""]; new.append(N[v]["name"])
        keep.append(v); links += 1
    V["items"][k] = keep
json.dump(V, open(os.path.join(root, "tools", "vendors.json"), "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
print("new vendors:", len(new), ", ".join(new), "| sales added:", links, "| ended:", off)
