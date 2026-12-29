"""The written guides. Tables come from the same data as the recipe pages, so they stay right after a patch."""


def GUIDES(m):
    I, G, esc, num, link, tl, nm, join, lvkey, is_page = (m[k] for k in ("I", "GROUPS", "esc", "num", "link", "text_link", "nm", "join", "lvkey", "is_page"))

    def table(head, rows, right=()):
        th = "".join(f'<th{" class=n" if i in right else ""}>{h}</th>' for i, h in enumerate(head))
        return f'<div class="tw"><table><thead><tr>{th}</tr></thead><tbody>' + "".join("<tr>" + "".join(f'<td{" class=n" if i in right else ""}>{c}</td>' for i, c in enumerate(r)) + "</tr>" for r in rows) + "</tbody></table></div>"

    def recs(sk, *lv):
        L = []
        for k, x in I.items():
            if not is_page(k): continue
            r = next((r for r in x["r"] if r["sk"] == sk and not r["pt"]), None)
            if r and r["lv"] and r["lv"].split()[0] in lv: L.append((k, r))
        return sorted(L, key=lambda t: (lvkey(t[1]["lv"]), -t[1]["exp"], nm(t[0])))

    ing = lambda r: ", ".join(f'{num(q["q"])} {tl(q["id"])}' for q in r["i"])
    npc_n = lambda r: sum(1 for q in r["i"] if I[q["id"]]["npc"] and I[q["id"]]["npc"] <= 100)
    rows = lambda L: [(link(k), r["lv"], num(r["exp"]), ing(r)) for k, r in L]
    easy = lambda sk, lv, n: sorted([t for t in recs(sk, lv) if t[1]["exp"]], key=lambda t: (-npc_n(t[1]), -t[1]["exp"], nm(t[0])))[:n]
    pct = lambda x: f"{x * 100:.1f}%"
    cook_m = [(0, 0), (500, .058564), (1000, .178084), (1500, .362404)]
    alch_m = [(0, 0), (300, .121104), (600, .219024), (900, .345744), (1200, .5), (1500, .5625), (1800, .625)]
    mast = lambda T: table(["Mastery", "Chance of the maximum", "Average per craft", "From 1,000 crafts"], [(num(a), pct(c), f"{2.5 + 1.5 * c:.2f}", num(round(1000 * (2.5 + 1.5 * c)))) for a, c in T], (1, 2, 3))

    def uses(names):
        S = set(names); return sum(1 for x in I.values() if x.get("page") and any(r["sk"] in ("Cooking", "Alchemy") and any(nm(q["id"]) in S for q in r["i"]) for r in x["r"]))

    def used_most(sk):
        c = {}
        for x in I.values():
            if not x.get("page"): continue
            for r in x["r"][:1]:
                if r["sk"] == sk:
                    for q in r["i"]: c[q["id"]] = c.get(q["id"], 0) + 1
        return sorted(c.items(), key=lambda t: -t[1])

    beer = next(r for r in I["beer"]["r"] if r["sk"] == "Cooking")
    top_c, top_a = used_most("Cooking"), used_most("Alchemy")
    out = []

    # ---------------------------------------------------------------- cooking
    out.append(dict(id="cooking", title="Black Desert Cooking guide", hero="cooking", desc="How Cooking works in Black Desert: what you need, which dishes to start with, what mastery changes and how to avoid wasting ingredients.",
        lead="Cooking turns cheap vendor goods and farm crops into food for your workers, buffs and silver. This is how it works, and what to cook first.", html=f"""
<h2>What you need</h2><p>Cooking happens at a Cooking Utensil placed in one of your residences. Put the ingredients in, choose how many times to repeat, and the character keeps going until the materials, your free weight or the utensil runs out. Utensils wear down with every craft, so keep spares in storage before a long session.</p>
<p>Every recipe has fixed amounts. If you put in the wrong item or the wrong number, the attempt fails and gives you a failed dish instead, so check the amounts on the recipe page before you start a batch of a thousand.</p>
<h2>What to cook first</h2><p>{tl("beer")} is the usual starting point, and for good reason: one craft takes {ing(beer)}. All but the grain are sold by NPC vendors, and the grain can come from your own workers. The result restores the stamina of those same workers, so nothing is wasted even if you never sell a bottle.</p>
<p>These are the beginner dishes with the most ingredients from ordinary vendors. The EXP is the base value for one craft, before any bonus from clothes, food or events.</p>{table(["Dish", "Level", "EXP", "Ingredients for one craft"], rows(easy("Cooking", "Beginner", 10)), (2,))}
<h2>Moving up</h2><p>At Apprentice the EXP per craft rises from 400 to 700 and more on many dishes, so a higher recipe pays off even if it costs a little more to make. Pick two or three that share ingredients: it keeps your storage simple and lets you buy in bulk.</p>{table(["Dish", "Level", "EXP", "Ingredients for one craft"], rows(easy("Cooking", "Apprentice", 10)), (2,))}
<h2>Swap ingredients to save silver</h2><p>Some dishes take any item of a group. When the recipe page shows a swap button on Wheat, you can put in Barley, Corn, Potato or Sweet Potato in the same amount. Other dishes need exactly what they list. Before a big batch, compare the market price of each option. The full list is in the <a href="/guide/ingredient-substitutions">substitution guide</a>.</p>
<h2>How many dishes you get</h2><p>A craft gives between 1 and 4 dishes, about 2.5 on average. Cooking mastery raises the chance of getting the maximum. This table shows what that means over a session:</p>{mast(cook_m)}
<p>Mastery also raises the chance of the better version of the dish, such as Cold Draft Beer from Beer. Those come on top of the normal output and use the same ingredients. That is why the same recipe can lose silver for a new cook and make a profit for an experienced one.</p>
<h2>Ingredients worth stocking</h2><p>These appear in the most Cooking recipes, so you rarely regret having a few thousand in storage:</p>{table(["Ingredient", "Recipes", "NPC price"], [(link(k), n, num(I[k]["npc"]) + " silver" if I[k]["npc"] and I[k]["npc"] <= 100 else "—") for k, n in top_c[:12]], (1, 2))}
<h2>Common mistakes</h2><ul><li><b>Buying everything on the market.</b> Salt, sugar, mineral water and leavening agent cost 20 to 30 silver at a cooking vendor. See <a href="/guide/vendor-ingredients">what vendors sell</a>.</li><li><b>Forgetting weight.</b> The recipe pages show how much the materials for 100 crafts weigh.</li><li><b>Selling only by price.</b> A dish with a high price but little trade can sit on the market for days. The calculator shows how many are in stock.</li></ul>
<p><a href="/recipes#cooking">See all Cooking recipes</a></p>"""))

    # ---------------------------------------------------------------- alchemy
    bl = [(k, v) for k, v in G.items() if k.startswith("blood-group")]
    out.append(dict(id="alchemy", title="Black Desert Alchemy guide", hero="alchemy", desc="How Alchemy works in Black Desert: reagents, blood groups, the first elixirs to make, and what Alchemy mastery changes.",
        lead="Alchemy makes elixirs, reagents, oils and magic crystals. It costs more to start than Cooking, but most of it is built on two simple reagents.", html=f"""
<h2>What you need</h2><p>You craft at an Alchemy Tool in a residence, in the same way as Cooking: add the ingredients, set the number of repeats and let it run. Tools wear out, so bring more than one for long sessions.</p>
<h2>Start with the two reagents</h2><p>{tl("clear-liquid-reagent")} and {tl("pure-powder-reagent")} go into a large share of the elixirs, bloods and crystals. Both can be made from Beginner 1, use herbs and cheap goods, and give 400 base EXP per craft. Making a few thousand of them is the simplest way to level up while building the stock you will need later.</p>
<ul><li><b>Clear Liquid Reagent:</b> {ing(I["clear-liquid-reagent"]["r"][0])}</li><li><b>Pure Powder Reagent:</b> {ing(I["pure-powder-reagent"]["r"][0])}</li></ul>
<h2>Blood comes in groups</h2><p>Elixirs ask for blood, but the game only looks at the group. If a recipe lists Fox Blood, Weasel Blood works just as well. That matters because the price inside one group can differ a lot from day to day.</p>
{table(["Group", "Any of these work", "Recipes"], [(k[-1], esc(join(v[1])), uses(v[1])) for k, v in bl], (2,))}
<p>You get blood by hunting the animal and using a Fluid Collector on it. If you don't want to gather, the Central Market usually has it.</p>
<h2>First elixirs</h2><p>The Beginner elixirs follow one pattern: a reagent, a herb or two and a blood. Once you know it, the recipes are easy to remember.</p>{table(["Item", "Level", "EXP", "Ingredients for one craft"], rows([t for t in recs("Alchemy", "Beginner") if t[1]["exp"]][:12]), (2,))}
<h2>Better bloods and essences</h2><p>From Apprentice you can turn ordinary blood into {tl("sinners-blood")}, {tl("tyrants-blood")}, {tl("clowns-blood")}, {tl("wise-mans-blood")} and {tl("legendary-beasts-blood")}. They are parts of stronger elixirs and of the crystals, and give 800 base EXP per craft. Compare the price of the finished blood with the price of its ingredients: some days buying it is cheaper than making it. The <a href="/">calculator</a> does that comparison for every part of a recipe.</p>
<h2>What mastery changes</h2><p>Like Cooking, each craft gives 1 to 4 items, about 2.5 on average. Alchemy mastery raises the chance of the maximum:</p>{mast(alch_m)}
<p>In our data the chance stops growing at 1,800 mastery, so more than that doesn't make the average go up.</p>
<h2>Ingredients worth stocking</h2>{table(["Ingredient", "Alchemy recipes"], [(link(k), n) for k, n in top_a[:12]], (1,))}
<p><a href="/recipes#alchemy">See all Alchemy recipes</a></p>"""))

    # ---------------------------------------------------------------- processing
    PT = {"Heating": "Melts ore into shards and shards into ingots. Also melts down some gear for materials.", "Chopping": "Turns logs into planks and planks into plywood.", "Drying": "Dries fish for the recipes that ask for dried fish, and prepares hides, and turns milk into cheese.",
          "Grinding": "Makes flour from grain, powder from stones and gems, and fabric from yarn.", "Shaking": "Mixes materials: dough from flour and water, treated hides and several powders.", "Filtering": "Purifies water. It needs wind, so move to another spot if it doesn't start.", "Manufacture": "Combines finished parts into advanced materials."}
    ptn = {}
    for x in I.values():
        if x.get("page"):
            for r in x["r"][:1]:
                if r["sk"] == "Processing": ptn.setdefault(r["pt"], []).append(x)
    def chain(k, depth=0):
        x = I[k]; r = next((r for r in x["r"] if r["sk"] == "Processing"), None)
        if not r or depth > 3: return []
        return chain(r["i"][0]["id"], depth + 1) + [(link(k), r["pt"], ing(r))]
    ex = [k for k in ("iron-ingot", "steel", "maple-plywood", "ash-plywood", "wheat-dough", "brass-ingot") if is_page(k)]
    chains = "".join(f"<h3>{esc(nm(k))}</h3>" + table(["Makes", "Method", "From"], chain(k)) for k in ex[:4])
    out.append(dict(id="processing", title="Black Desert Processing guide", hero="processing", desc="The Processing methods in Black Desert, what each one makes, how much raw material a finished plank or ingot really takes, and when to buy instead.",
        lead="Processing turns raw materials into the planks, ingots, flour and reagents that everything else is built from. You can do it anywhere, with no tool to place.", html=f"""
<h2>The methods</h2>{table(["Method", "What it does", "Example"], [(k, v, link(max(ptn[k], key=lambda x: len(x.get("used") or []))and next(q for q in I if I[q] is max(ptn[k], key=lambda x: len(x.get("used") or []))))) for k, v in PT.items() if k in ptn])}
<p>Open the Processing window, choose the method, add the materials from your inventory and start. The character repeats until the materials or your weight run out. You can leave the game window alone meanwhile, which makes Processing a good companion for a work call or a film.</p>
<h2>How much you get</h2><p>A successful attempt gives 1 to 4 items, about 2.5 on average. That number decides how much raw material you need. If a recipe takes 5 of something and returns 2.5 on average, every finished item has used up 2 of the material before it.</p>
<p>It adds up over several steps. Two steps like that mean 4 raw materials for each finished item, and three steps mean 8. When you plan something big, such as a ship, count from the end back to the raw material, not the other way round. The <a href="/">calculator</a> does it for you with any amount.</p>
<h2>Typical chains</h2><p>Each table reads from top to bottom, from the raw material to the finished part.</p>{chains}
<h2>Process it yourself or buy it?</h2><ul><li><b>Compare prices per step.</b> When the finished part costs less on the market than the materials for it, buy it and spend your time on something else.</li><li><b>Think about weight.</b> Raw ore and timber are heavy. Processing on the spot where you gather saves trips to storage.</li><li><b>Use your workers.</b> Worker nodes bring in ore, timber and grain all day. Turning them into planks and flour is where the silver is. See <a href="/guide/worker-nodes">worker nodes for crafters</a>.</li></ul>
<h2>Byproducts</h2><p>Some methods have a small chance of an extra item. Heating shards can give an ingot directly, for example. Don't plan around them, but don't forget to sell them either.</p>
<p><a href="/recipes#processing">See the Processing recipes</a></p>"""))

    # ---------------------------------------------------------------- substitutions
    show = [("cereals-any", "Grain"), ("flour-any", "Flour"), ("dough-any", "Dough"), ("vegetables-any", "Vegetables"), ("fruits-any", "Fruit"), ("meat-any", "Red meat"), ("bird-meat-any", "Bird meat"), ("reptile-meat-any", "Reptile meat"), ("seafood-any", "Seafood")]
    out.append(dict(id="ingredient-substitutions", title="Ingredient substitutions for Cooking and Alchemy", hero="gathering", desc="Which ingredients can replace each other in Black Desert Cooking and Alchemy: grain, flour, dough, meat, fruit, vegetables, seafood and blood groups.",
        lead="Some recipes take any item of a group, others only the exact one. These are the groups, and how to tell the difference.", html=f"""
<h2>How it works</h2><p>Many Cooking and Alchemy recipes don't check for one exact item. They check for a member of a group, and any member works, in the same amount. But not every recipe does: the same ingredient can be free to swap in one dish and fixed in another, so look at the recipe's page before you buy.</p>
<p>So you can cook with whatever is cheapest today, use up what your workers brought in, or keep going when one ingredient is sold out.</p>
<h2>Cooking groups</h2>{table(["Group", "Any of these work", "Recipes"], [(f"<b>{t}</b>", esc(join(G[k][1])), uses(G[k][1])) for k, t in show if k in G], (2,))}
<p><b>Fresh fish</b> is a group too, with too many members to list: {len(G["fish-any"][1])} in our data, all of green grade.</p>
<p><b>Never part of a group:</b> Rice, Teff and Freekeh (with their flour and dough), Napa Cabbage, Radish, Citron, Fig, Date Palm, Coconut and Pistachio. A recipe that lists one of them needs exactly that.</p>
<h2>Alchemy: blood groups</h2>{table(["Group", "Any of these work", "Recipes"], [(f"<b>Group {k[-1]}</b>", esc(join(v[1])), uses(v[1])) for k, v in bl], (2,))}
<h2>An example with Beer</h2><p>{tl("beer")} takes {ing(beer)}. The first slot is grain, so for 100 crafts you need 500 of any one of these: {esc(join(G["cereals-any"][1], "or"))}. If wheat costs 1,000 silver more than potato on the day you cook, that single choice saves half a million silver on a batch of 100. The numbers change daily; the way to work it out doesn't.</p>
<p>The same recipe also accepts different water: 6 Mineral Water or 3 Purified Water, according to the item's own description. That is the exception to remember, because the amount changes with the item.</p>
<h2>Things to watch</h2><ul><li><b>Don't mix groups.</b> Bird meat is not red meat, and reptile meat is its own group.</li><li><b>Flour is not grain.</b> Each step of the chain is a separate group.</li><li><b>Test one craft first.</b> With an ingredient you haven't used before, make one before starting hundreds.</li><li><b>Some recipes need the exact item.</b> The recipe pages have a section called "What you can swap". If it isn't there, there is nothing to swap.</li></ul>
<p>In the calculator, the group picks the cheapest member at current prices for you. You can also choose one yourself with the swap button.</p>"""))

    # ---------------------------------------------------------------- profit
    out.append(dict(id="crafting-profit", title="How to work out crafting profit", hero="barter", desc="The maths behind crafting profit in Black Desert: Central Market tax, Value Pack, average output, buy or craft, and a worked example.",
        lead="A recipe is worth making when what you receive after tax is more than what the materials cost. The hard part is getting both numbers right.", html=f"""
<h2>What you receive after tax</h2><p>The Central Market keeps 35% of every sale, so you receive 65% of the price. A Value Pack gives back 30% of what you receive, which brings it to 84.5%.</p>{table(["Sale price", "Without Value Pack (65%)", "With Value Pack (84.5%)"], [(num(p), num(p * .65), num(p * .845)) for p in (10000, 100000, 1000000, 10000000)], (0, 1, 2))}
<p>The difference is large. A recipe that loses silver at 65% can be a good one at 84.5%. If you craft to sell, work out whether the Value Pack pays for itself before anything else.</p>
<h2>What one craft makes</h2><p>Cooking, Alchemy and Processing give 1 to 4 items per craft, about 2.5 on average. Always calculate with the average, never with a lucky run. For Cooking and Alchemy, use the average for your own mastery: the tables are in the <a href="/guide/cooking">Cooking</a> and <a href="/guide/alchemy">Alchemy</a> guides. Craft House production is different and makes a fixed amount.</p>
<h2>The formula</h2><p><b>Profit per craft = (sale price × average output × 0.845) − cost of the ingredients</b></p><p>Use 0.65 instead of 0.845 without a Value Pack.</p>
<h2>A worked example</h2><p>The prices here are invented to show the steps. Say a dish sells for 5,000 silver, one craft makes 2.5 on average and the ingredients cost 9,000.</p>{table(["", "With Value Pack", "Without"], [("Received: 5,000 × 2.5 × rate", num(10562.5), num(8125)), ("Ingredients", "9,000", "9,000"), ("<b>Profit per craft</b>", "<b>1,562.5</b>", "<b>−875</b>")], (1, 2))}
<p>Same dish, same ingredients: one player earns silver and the other loses it. With the pack, 1,000 crafts bring in about 1.56 million.</p>
<h2>The lowest price you can accept</h2><p>Turn the formula around to find the break-even price: <b>ingredient cost ÷ (average output × 0.845)</b>. In the example that is 9,000 ÷ 2.1125, or about 4,260 silver. If the market falls below it, stop cooking that dish and make something else.</p>
<h2>Buy or craft each part</h2><p>Long recipes have parts that are recipes themselves. For each one, compare the market price with what it costs you to make. The answer is often mixed: buy the flour, make the dough. Two things are easy to forget:</p><ul><li><b>Your own materials aren't free.</b> Wheat from your workers could have been sold. Count it at the price you would receive for it.</li><li><b>Time has a price.</b> A part that saves 200 silver but takes an hour more isn't a saving if you could be doing something better.</li></ul>
<h2>Check that it sells</h2><p>Look at the stock and at how many were traded before you make thousands of something. A dish with 200,000 in stock sells slowly at the listed price, and the price may be lower by the time your turn comes.</p>
<h2>Let the calculator do it</h2><p>Open any item in the <a href="/">calculator</a> and set the amount. It uses the EU Central Market prices from the last half hour, picks buy or craft for every part, applies your mastery and shows cost, net sale and profit. You can type your own price for anything.</p>"""))

    # ---------------------------------------------------------------- worker nodes
    seen, wr = set(), []
    for k, n in top_c + top_a:
        x = I[k]
        L = list(dict.fromkeys(q.split(" · ")[0] for q in x["nodes"]))
        if k in seen or not L: continue
        seen.add(k); wr.append((k, n, L))
    wr = sorted(wr, key=lambda t: -t[1])[:30]
    out.append(dict(id="worker-nodes", title="Worker nodes for cooks and alchemists", hero="nodes", desc="Which worker nodes in Black Desert produce the ingredients used in the most Cooking and Alchemy recipes, and how to choose between them.",
        lead="Workers can bring you grain, eggs, honey, herbs and ore all day. These are the nodes that supply the most recipes.", html=f"""
<h2>How a production node works</h2><p>Spend Contribution Points to connect a node to one of your towns, then invest in the production site next to it. Send a worker from that town and they bring back materials to the town's storage. Each trip uses worker stamina, which you restore with food. {tl("beer")} gives back 2 stamina and is the usual choice.</p>
<h2>Nodes by ingredient</h2><p>Sorted by the number of recipes on this site that use the ingredient.</p>{table(["Ingredient", "Recipes", "Nodes"], [(link(k), n, esc(", ".join(L[:5])) + (f" and {len(L) - 5} more" if len(L) > 5 else "")) for k, n, L in wr], (1,))}
<h2>How to choose</h2><ul><li><b>Start with what you cook.</b> If you make Beer, one or two grain nodes cover your most expensive ingredient. Remember that any grain works, so take the nearest farm.</li><li><b>Keep them near one town.</b> Materials go to the storage of the worker's home town. If your kitchen is in the same town, you never have to move anything.</li><li><b>Count the connection.</b> A good node far away can cost more Contribution Points on the way there than it does by itself.</li><li><b>Short trips suit slow players.</b> Close nodes finish quickly but use stamina faster. If you can feed your workers only twice a day, a more distant node may bring in as much with less attention.</li></ul>
<h2>What workers can't bring</h2><p>Salt, sugar, water and other basics come from <a href="/guide/vendor-ingredients">cooking vendors</a> for a few silver each. Meat and blood mostly come from hunting or from the Central Market.</p>
<p>In the calculator, the page of a material shows its nodes on the map, with the connections between them.</p>"""))

    # ---------------------------------------------------------------- vendors
    vr = sorted([(k, n) for k, n in {**dict(top_a), **dict(top_c)}.items() if I[k]["npc"] and I[k]["npc"] <= 1000], key=lambda t: -t[1])[:28]
    allc = [t for t in recs("Cooking", "Beginner", "Apprentice", "Skilled", "Professional", "Artisan") if all(I[q["id"]]["npc"] and I[q["id"]]["npc"] <= 1000 for q in t[1]["i"])]
    out.append(dict(id="vendor-ingredients", title="Ingredients you can buy from NPC vendors", hero="vendors", desc="Cooking and Alchemy ingredients sold by NPC vendors in Black Desert, with the price of each one and the towns that sell it.",
        lead="NPC vendors never run out and never raise their prices. Buy these from them instead of the Central Market.", html=f"""
<h2>Price list</h2><p>The price is for one item, before any discount. The towns are examples; many of these are sold in more places.</p>{table(["Ingredient", "Price", "Recipes", "Sold in"], [(link(k), num(I[k]["npc"]), n, esc(", ".join(I[k]["towns"][:4])) or "—") for k, n in vr], (1, 2))}
<h2>Why it matters</h2><p>These items cost very little, but recipes use a lot of them. Beer needs 6 Mineral Water, 2 Leavening Agent and 1 Sugar per craft: {num(sum(q["q"] * I[q["id"]]["npc"] for q in beer["i"] if I[q["id"]]["npc"]))} silver from a vendor. For 1,000 crafts that is {num(1000 * sum(q["q"] * I[q["id"]]["npc"] for q in beer["i"] if I[q["id"]]["npc"]))} silver. Vendor goods are the part of the cost you can always count on, so the profit of a dish depends on its other ingredients.</p>
<h2>How to shop</h2><ul><li><b>Buy for the whole session.</b> Work out the number of crafts first, then buy everything at once and put it in the storage of the town where you cook.</li><li><b>Mind your weight.</b> Most vendor basics weigh only 0.01 LT each, but grain, meat and herbs weigh ten times that or more. The recipe pages show the weight for 100 crafts.</li><li><b>Cook near a vendor.</b> A residence in a town with a cooking vendor and a storage keeper saves more time than any other choice you make.</li></ul>""" + (f"""<h2>Recipes made only from vendor goods</h2><p>No market and no workers needed for these:</p>{table(["Dish", "Level", "EXP", "Ingredients for one craft"], rows(allc[:14]), (2,))}""" if len(allc) > 2 else "") + """<p>For the rest of your shopping list, see <a href="/guide/worker-nodes">worker nodes</a> and <a href="/guide/ingredient-substitutions">substitutions</a>.</p>"""))

    # ---------------------------------------------------------------- clock & bosses
    import re
    src = (m["ROOT"] / "src/js/13-boss-timer.js").read_text(encoding="utf-8")
    sch = m["json"].loads(re.search(r"const BSCH=(\{.*?\});", src).group(1))
    days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    at = {}
    for b, T in sch.items():
        for t in T: at.setdefault((t // 1440, t % 1440), []).append(b)
    drow = [(f"<b>{d}</b>", "<br>".join(f"{t // 60:02d}:{t % 60:02d} {esc(', '.join(sorted(at[(i, t)])))}" for i2, t in sorted(at) if i2 == i)) for i, d in enumerate(days)]
    nights = [f"{(220 + i * 240) // 60 % 24:02d}:{(220 + i * 240) % 60:02d}–{(260 + i * 240) // 60 % 24:02d}:{(260 + i * 240) % 60:02d}" for i in range(6)]
    out.append(dict(id="in-game-time-and-bosses", title="In-game time, resets and EU boss schedule", hero="boss-timer", desc="How the day and night cycle works in Black Desert, when the daily and weekly resets happen, and the EU world boss times for each day.",
        lead="When night falls, when your dailies come back and when each world boss appears on the EU servers.", html=f"""
<h2>Day and night</h2><p>A full in-game day lasts 4 real hours, but day and night are not the same length. The part from 07:00 to 22:00 takes 3 hours and 20 minutes. The night, from 22:00 to 07:00, passes in only 40 minutes.</p>
<p>That means one in-game hour is about 13 minutes by day and under 5 minutes at night. The cycle is tied to UTC and repeats six times a day, so night always falls at the same real times:</p>{table(["Night (UTC)", "Night (Central European Time, winter)"], [(a, "–".join(f"{(int(p[:2]) + 1) % 24:02d}{p[2:]}" for p in a.split("–"))) for a in nights])}
<h2>Resets</h2><ul><li><b>Daily reset:</b> 00:00 UTC. That is 01:00 in Central Europe in winter and 02:00 in summer.</li><li><b>Weekly reset:</b> Thursday at 00:00 UTC.</li><li><b>Black Shrine:</b> Sunday at 00:00 UTC.</li></ul>
<h2>World bosses on EU</h2><p>Times are in Central European Time and stay the same all year, because the schedule follows summer time. Bosses on the same line appear together.</p>{table(["Day", "Bosses"], drow)}
<h2>How to use it</h2><ul><li><b>Be there early.</b> Travel takes longer than you think, and a busy boss can fall within a few minutes.</li><li><b>Hit it enough.</b> Your reward depends on how much you took part, so a short visit gives less.</li><li><b>Plan crafting around it.</b> Cooking and Processing run by themselves. Start a long batch, stop it for the boss and go back.</li></ul>
<p>The <a href="/#">boss timer</a> in the calculator shows these times in your own time zone, with a countdown and notifications. The schedule changes after some patches; this one is from December 2026.</p>"""))
    return out
