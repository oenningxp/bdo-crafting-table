"""Runs the data steps in the right order and checks the result.
    python3 tools/build_data.py            # every step after prep_game (game.json must exist)
    python3 tools/build_data.py --check    # only check public/game.json
With a new extraction: from_extraction.py, make_quests.py, then prep_game.py (needs the extractor pack), then this.
prep_game.py writes public/game.json from scratch; every step below adds to it,
and each can be run again safely. Then run build.py for the site.
"""
import json, os, subprocess, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STEPS = [
    "prep_grind.py",     # grind spots (bdolytics) -> grind, gs
    "prep_zones.py",     # official monster zones -> gz, needs prep_grind
    "prep_barter.py",    # barter trades
    "prep_vendors.py",   # NPC vendors
    "prep_outputs.py",   # fixed output counts
    "prep_sources.py",   # other sources (drops, boxes...)
    "prep_quests.py",    # quest rewards -> qr
    "prep_stats.py",     # gear.json (profile gear board)
    "prep_life.py",      # life.json (life gear, mastery, EXP)
    "prep_exchanges.py", # NPC exchanges as recipes (Divine Coin…)
    "prep_reforge.py",   # Reforge Stones and their recipes
    "prep_market.py",    # market items without a recipe, recipes written only in descriptions
    "prep_crystals.py",  # Magic Crystals of Infinity: amounts from the description
    "drop_gone.py",      # items that left the game
    "split_text.py",     # descriptions -> item-text.json (last)
]
def check():
    g = json.load(open(os.path.join(root, "public/game.json"), encoding="utf8"))
    size = lambda k: len((g.get(k) or {}).get("items" if k == "vendors" else "t", [])) if k in ("vendors", "barter") else len(g.get(k) or [])
    need = {"items": 8000, "recipes": 4000, "nodes": 500, "grind": 50, "gg": 1, "vendors": 100, "gsrc": 1, "gz": 1, "barter": 100}
    bad = [f"{k}: {size(k)} < {n}" for k, n in need.items() if size(k) < n]
    if any("d" in v for v in g["items"].values()): bad.append("descriptions not split (run split_text.py)")
    for f in ("public/item-text.json", "public/life.json", "public/gear.json", "public/market-ids.json"):
        if not os.path.exists(os.path.join(root, f)): bad.append("missing " + f)
    print("data check:", "OK" if not bad else "PROBLEMS\n  " + "\n  ".join(bad))
    return not bad
if __name__ == "__main__":
    if "--check" not in sys.argv:
        for s in STEPS:
            print(">>", s)
            subprocess.run([sys.executable, os.path.join(root, "tools", s)], check=True)
    sys.exit(0 if check() else 1)
