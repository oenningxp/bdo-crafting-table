"""Guides to the treasures of the Treasure Codex: /guide/<treasure>. Data: shared/treasures.json.
Chances per kill: bdolytics (Dec 27, 2026). Averages per hour: garmoth's grind tracker, normalised to no drop bonus. Lamp: the official guide."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
T = json.loads((ROOT / "shared/treasures.json").read_text(encoding="utf-8"))
N = T["names"]


def TREASURE_GUIDES(m):
    esc, link, shell, SITE, PATCH, num = (m[k] for k in ("esc", "link", "shell", "SITE", "PATCH", "num"))

    def pic(i, label=None, size=40):
        """An item of the codex: picture and name."""
        src = f"/icons/{i}.webp" if isinstance(i, int) else f"/codex/{i}.webp"
        return f'<span class="it"><img src="{src}" alt="" width="{size}" height="{size}" loading="lazy"><span class="c3">{esc(label or N.get(str(i), i))}</span></span>'

    def table(head, rows, right=()):
        th = "".join(f'<th{" class=n" if i in right else ""}>{h}</th>' for i, h in enumerate(head))
        return f'<div class="tw"><table class="tg"><thead><tr>{th}</tr></thead><tbody>' + "".join("<tr>" + "".join(f'<td{" class=n" if i in right else ""} data-l="{head[i]}">{f"<div>{c}</div>" if c != "" else ""}</td>' for i, c in enumerate(r)) + "</tr>" for r in rows) + "</tbody></table></div>"

    def ch(p):
        """0.003 (percent) -> 0.003% (1 in 33,333)"""
        t = f"{p:.5f}".rstrip("0").rstrip(".")
        return f'{t}% <small>1 in {num(round(100 / p))}</small>'

    def calc(rows, note=""):
        d = esc(json.dumps(rows, ensure_ascii=False, separators=(",", ":")))
        return f'''<h2 id="calculator">Drop chance calculator</h2><p>Pick a piece, add your Item Drop Rate bonus and see how long it takes. {note}</p><div class="tcalc" data-tcalc="{d}"></div>
<p class="note">Drops are pure luck and the game doesn't count your misses: after 100 dry hours the next hour has the same chance as the first. "50%" means half of all players would have the piece by then.</p>'''

    KILLS = "Count only the monster that drops the piece, not everything you kill."

    def grid(t):
        w = max(len(r) for r in t["grid"])
        cells = "".join(f'<i></i>' if not c else f'<img src="/icons/{c}.webp" alt="{esc(N[str(c)])}" title="{esc(N[str(c)])}" width="44" height="44" loading="lazy">' for r in t["grid"] for c in r)
        return f'<div class="yaz" style="--c:{w}">{cells}</div>'

    def combine(t, extra=""):
        return f'''<h2>Combining the pieces</h2><p>Open your inventory, uncheck <b>Auto Arrange</b> and place everything in Yaz's Combinables Pouch in this exact shape:</p>{grid(t)}{extra}'''

    def master(t, title):
        return f'''<h2>The furniture and the title</h2><p>Keep {esc(t["n"])} in your inventory and talk to Patrigio at Crow's Nest. He gives you <b>The Treasure's True Owner: {esc(t["n"])}</b>, which you hand in to Lavala at the Hall of Heroes. The reward is a Masterpiece, a special piece of furniture{title}.</p><p>Patrigio only talks about it after the questline that takes you to Crow's Nest for the first time (<b>[The Great Expedition]</b>, in the Suggested tab of the quest window).</p>'''

    def landscape(zones, what="these pieces"):
        return f'''<h2>Hunting it somewhere else: Allan Serbin's Landscape</h2><p>You don't have to live in the same zone for months. Monsters in the zones above also drop a <b>Paint</b> of that zone. Use it to charge the matching landscape and {what} can drop while you grind any solo zone with 300 AP or more.</p>
<ul><li><b>Landscapes for this treasure:</b> {zones}.</li><li>One Paint gives 10,000 points and each kill uses 3, so it lasts about 3,333 kills.</li><li>You can keep several landscapes active, but not two that drop the same piece.</li><li>It doesn't work in a party, in party zones, or in the zone the Paint came from.</li><li><b>Item Drop Rate buffs do nothing for these drops.</b> Save your scrolls for the normal loot.</li><li>An Empty Picture Frame in your loot shows that it is working.</li></ul>
<p class="note">Pearl Abyss says the chances differ from the original zones but doesn't publish them, so the calculator on this page only covers the original zones.</p>'''

    def make(k, title, desc, lead, facts, body, hero):
        t = next(x for x in T["list"] if x["k"] == k)
        f = "".join(f"<dt>{a}</dt><dd>{b}</dd>" for a, b in facts)
        others = "".join(f'<li><a class="it" href="/guide/{x["k"]}"><img src="/icons/{x["g"]}.webp" alt="" width="32" height="32" loading="lazy"><span>{esc(x["n"])}</span></a></li>' for x in T["list"] if x["k"] != k)
        page = f'''<div class="hero"><div class="wrap"><div class="crumb"><a href="/guides">Guides</a> › <a href="/guides#treasures">Treasures</a></div>
<div class="ttl c3"><img src="/icons/{t["g"]}.webp" alt="" width="72" height="72"><h1>{esc(t["n"])}</h1></div><p class="lead">{lead}</p></div></div>
<div class="wrap cols"><article>{body}
<h2>Other treasures</h2><ul class="lst">{others}</ul>
<p class="note">Sources: the {PATCH} game client, drop chances from bdolytics, hourly averages from garmoth's grind tracker, and the players of the <b>BDO Rare Treasures</b> Discord, whose years of notes made this guide possible. Found a mistake? <a href="/contact">Tell us</a>.</p></article>
<aside class="side"><img class="tart" src="/codex/{k}.webp" alt="{esc(t["n"])}" width="940" height="660"><dl>{f}</dl><a class="btn" href="/#codex/{k}">Track it in the Treasure Codex</a><p>Mark the pieces you own and follow your progress on every device.</p></aside></div>'''
        ld = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Guides", "item": SITE + "/guides"}, {"@type": "ListItem", "position": 2, "name": t["n"], "item": f"{SITE}/guide/{k}"}]}
        return dict(id=k, title=title, desc=desc, page=shell(f"/guide/{k}", title + " | BDO Crafting Table", desc, page, hero, ld=ld))

    by = {t["k"]: t for t in T["list"]}
    out = []

    # ------------------------------------------------------------ map
    t = by["archaeologists-map"]
    out.append(make("archaeologists-map", "Archaeologist's Map guide: pieces, drop chances and recipe",
        "Where the four Archaeologist's Map pieces drop in Black Desert, the chance per kill, how long it takes and how to combine them.",
        "Teleport to a town and back to where you were. Four pieces from two Valencia zones, plus four gems from the Central Market.",
        [("Pieces", "4"), ("Zones", "Roud Sulfur Mine, Pila Ku Jail"), ("Cooldown", "6 hours")], f'''
<h2>What it does</h2><p>The map takes you to a town you have already visited, as long as it is within range. Within 30 minutes you can use it again from a safe zone to return to the spot you left. It has a 6 hour cooldown and doesn't work in node or conquest wars, in the Red Battlefield or in jail.</p>
<h2>Where each piece drops</h2>{table(["Piece", "Zone", "Monster", "Chance per kill"], [
    (pic(44273, "Map Piece 1"), "Roud Sulfur Mine", "Lava Tukar", ch(.003)), (pic(44275, "Map Piece 3"), "Roud Sulfur Mine", "Lava Devourer", ch(.002)),
    (pic(44274, "Map Piece 2"), "Pila Ku Jail", "Iron Fist Warder", ch(.0025)), (pic(44276, "Map Piece 4"), "Pila Ku Jail", "Sordid Deportee, Gabel", ch(.005))])}
<ul><li>All four are called "Archaeologist's Map Piece", so go by the picture. They used to need appraising at Caphras' Journal; since 2026 they drop already identified.</li><li>Both zones have a Dehkia's Lantern version that drops the same pieces from tougher monsters.</li><li>The <b>Afuaru</b> that sometimes appears in each zone can drop the same pieces with the same chance, so always kill it.</li></ul>
<h2>Which zone first?</h2><p>Every zone gives two different pieces and you can get the same one twice, so nobody finishes them in order. Piece 3 is the rarest: at the same number of kills it takes two and a half times longer than piece 4. If you want the longest part behind you, start in Roud Sulfur Mine.</p><p>Pick a route that passes the most Lava Devourers or Iron Fist Warders, not the one with the most monsters. Everything else is only there for silver.</p>
{calc([["Piece 1: Lava Tukar", 3e-5, "k", 300], ["Piece 2: Iron Fist Warder", 2.5e-5, "k", 300], ["Piece 3: Lava Devourer", 2e-5, "k", 300], ["Piece 4: Sordid Deportee", 5e-5, "k", 300]], KILLS)}
{landscape("Roud Sulfur Mine and Pila Ku Jail")}
<h2>The four gems</h2><p>You also need one each of {link("blood-ruby")}, {link("ocean-sapphire")}, {link("gold-topaz")} and {link("forest-emerald")}. They are normally in stock on the Central Market. To make one yourself, shake 7 of the Resplendent gem of that colour with 3 Gem Polishers.</p>
{combine(t)}{master(t, " and the Archaeologist title")}''', "r-valencia"))

    # ------------------------------------------------------------ ring
    t = by["rich-merchants-ring"]
    out.append(make("rich-merchants-ring", "Rich Merchant's Ring guide: all five pieces and their drop chances",
        "Where to get the five Al Yurad's Ring Pieces in Black Desert: monsters, chests, sea monsters, drop chances and the crafting recipe.",
        "Collect 5% more silver on every Central Market sale, for the whole family and forever. Five pieces from five different places.",
        [("Pieces", "5"), ("Effect", "Market Silver Collection +5%"), ("Applies to", "Your family")], f'''
<h2>What it does</h2><p>Using the ring gives your family 5% more silver when you collect a sale from the Central Market. The effect is permanent and shows in the market window. It doesn't count for Pearl items. You use it from the inventory; it isn't a ring you wear.</p>
<h2>Where each piece drops</h2>{table(["Piece", "Zone", "Monster", "Chance per kill"], [
    (pic(44268, "Ring Piece 1"), "Ash Forest, also Dehkia I and II", "Volkras<br>Desert Trader", ch(.001) + "<br>" + ch(.0004)),
    (pic(44269, "Ring Piece 2"), "Padix Island", "Drunk Treasure Hunter", ch(.0005)),
    (pic(44270, "Ring Piece 3"), "Sycraia Ruins, Lower Zone<br>Sycraia Ruins, Upper Zone", "Elmermol, Lykina<br>not published", ch(.0002) + "<br>see the averages"),
    (pic(44271, "Ring Piece 4"), "Crypt of Resting Thoughts", "Ahib Dark Mage", ch(.01)),
    (pic(44272, "Ring Piece 5"), "Olun's Valley, also Dehkia I and II<br>Gavinya Coastal Cliff", "Olun's Golem<br>not confirmed", ch(.0005) + "<br>unknown")])}
<p>The pieces drop already identified, each with its own picture. Only old "Rich Merchant's Ring Pieces" from before the change still need Shakatu, in Shakatu, Valencia, to swap them.</p>
<h2>Other ways to get a piece</h2>{table(["Piece", "Source", "Chance"], [
    (pic(44269, "Ring Piece 2"), "Gathering a Blue Whale or a Whale Carcass", ch(.003)),
    (pic(44270, "Ring Piece 3"), "Dark Rift bosses", ch(.001)),
    (pic(44271, "Ring Piece 4"), "Sea monsters: Candidum, Black Rust, Nineshark, Lekrashan, Saltwater Crocodile", ch(.0005)),
    ("Ring Pieces 2, 3 and 4", "Reward chests of Atoraxxion: Sycrakea", ch(.003)),
    (pic(44272, "Ring Piece 5"), "Reward chests of Atoraxxion: Yolunakea and Orzekea", "not published")])}
<h2>What players actually get</h2><p>These averages come from thousands of hours logged by the community, brought down to <b>no drop bonus at all</b>. With +100% Item Drop Rate, halve them.</p>{table(["Piece", "Zone", "One every"], [
    (pic(44271, "Ring Piece 4"), "Crypt of Resting Thoughts", "about 67 hours"), (pic(44268, "Ring Piece 1"), "Ash Forest (Dehkia's Lantern)", "about 91 hours"),
    (pic(44270, "Ring Piece 3"), "Sycraia Ruins, Upper Zone", "about 130 hours"), (pic(44269, "Ring Piece 2"), "Padix Island", "about 500 hours")], (2,))}
<p>Two things stand out. Sycraia's <b>Upper</b> Zone is much better for piece 3 than the Lower one, even though it pays less silver, and Item Drop Rate has worked there since February 2026. And piece 2 is the wall: this is where the landscape below helps most, because Padix Island pays little for the time it asks.</p>
<p>Crypt of Resting Thoughts and Olun's Valley also drop materials for the La Orzeca outfit, so you hunt two things at once.</p>
{calc([["Piece 1: Volkras (per kill)", 1e-5, "k", 300], ["Piece 1: Ash Forest Dehkia (average)", .01101, "h"], ["Piece 2: Drunk Treasure Hunter (per kill)", 5e-6, "k", 300], ["Piece 2: Padix Island (average)", .001984, "h"], ["Piece 3: Sycraia Upper Zone (average)", .007684, "h"], ["Piece 4: Ahib Dark Mage (per kill)", 1e-4, "k", 100], ["Piece 4: Crypt of Resting Thoughts (average)", .01488, "h"], ["Piece 5: Olun's Golem (per kill)", 5e-6, "k", 300]], KILLS + ' The options marked "average" already include it.')}
{landscape("Ash Forest, Padix Island, Sycraia Underwater Ruins, Crypt of Resting Thoughts, Olun's Valley and Gavinya Coastal Cliff")}
<h2>The other materials</h2><p>Buy one each of {", ".join(link(x) for x in ("red-coral", "blue-coral", "rough-ruby", "ruby", "resplendent-ruby", "rough-sapphire", "sapphire", "resplendent-sapphire"))} and {link("resplendent-topaz")}. All of them are ordinary Central Market goods.</p>
<p>Old guides mention selling trade items to a Trade Manager for a chance at the pieces. That stopped working when trading was reworked, so ignore it.</p>
{combine(t)}{master(t, " and the Plutocrat title")}''', "r-o-dyllita"))

    # ------------------------------------------------------------ compass
    t = by["upgraded-compass"]
    out.append(make("upgraded-compass", "Lafi Bedmountain's Upgraded Compass guide: parts and drop chances",
        "Where the three Upgraded Compass Parts drop in Black Desert, their chance per kill, how many hours they take and how to combine them.",
        "See your position in the desert and the Great Ocean, and call your party to you. Three parts from Hystria Ruins and Aakman Temple.",
        [("Parts", "3"), ("Zones", "Hystria Ruins, Aakman Temple"), ("Hardest part", "Elten, 1 in 200,000")], f'''
<h2>What it does</h2><p>The map keeps showing where you are in the desert and on the Great Ocean. You can also send a party assembly call: members on the same server have 10 minutes to accept and teleport to you. It doesn't work in a platoon, in wars, in the Red Battlefield, in jail, or if anyone involved carries trade items.</p>
<h2>Where each part drops</h2>{table(["Part", "Zone", "Monster", "Chance per kill"], [
    (pic(44277, "Compass Part 1"), "Hystria Ruins", "Vodkhan, Afuaru", ch(.005)),
    (pic(44278, "Compass Part 2"), "Aakman Temple", "Aakman Elite Guardian, Afuaru", ch(.005)),
    (pic(44279, "Compass Part 3"), "Hystria Ruins", "Elten<br>Tukar Balten<br>Afuaru", ch(.0005) + "<br>" + ch(.0004) + "<br>" + ch(.0003))])}
<ul><li>Parts drop already identified since 2026. Ain Greid at Ancient Fissure is no longer needed.</li><li>The Dehkia's Lantern versions of both zones drop the same parts.</li><li>You reach both temples through portals in the Valencia desert, so bring Purified Water and Star Anise Tea for the walk.</li></ul>
<h2>The Elten problem</h2><p>Parts 1 and 2 are ordinary treasure drops. Part 3 is ten times rarer, and it decides how long the compass takes. The good news is that you farm it in the same zone as part 1, so you will almost certainly have spare copies of part 1 by the end. <b>Don't throw them away:</b> three of them buy a part of the <a href="/guide/upgraded-telescope">Upgraded Telescope</a>.</p>
<h2>From Atoraxxion chests</h2><p>The reward chests of Atoraxxion: Vahmalkea can hold part 1 ({ch(.02)}) and part 3 ({ch(.01)}). Per chest, that is twenty times the chance of an Elten kill for part 3, so open them if you run it anyway.</p>
{calc([["Part 1: Vodkhan", 5e-5, "k", 250], ["Part 2: Aakman Elite Guardian", 5e-5, "k", 300], ["Part 3: Elten", 5e-6, "k", 200]], KILLS + " The starting values are the ones players of this treasure use in their own spreadsheets.")}
{landscape("Hystria Ruins and Aakman Temple", "these parts")}
<h2>The three gems</h2><p>One each of {link("blood-ruby")}, {link("ocean-sapphire")} and {link("gold-topaz")}, from the Central Market or made with 7 Resplendent gems and 3 Gem Polishers.</p>
{combine(t)}{master(t, " and the Polaris title")}''', "r-valencia"))

    # ------------------------------------------------------------ telescope
    t = by["upgraded-telescope"]
    out.append(make("upgraded-telescope", "Lafi Bedmountain's Upgraded Telescope guide: parts, averages and Ulubala",
        "How to get the three Upgraded Telescope Parts in Black Desert: Tungrad Ruins, City of the Dead, Darkseekers' Retreat and the exchange with Ulubala.",
        "Teleport to any friend. Three parts from Ulukita, and one of them can be traded for spare compass parts.",
        [("Parts", "3"), ("Region", "Ulukita"), ("Shortcut", "Ulubala, Sezec Mercenary Camp")], f'''
<h2>What it does</h2><p>The telescope takes you to a party, platoon or guild member who is online on your server. You can be on a horse, camel or donkey, but no other mount. It doesn't work in wars, in the Red Battlefield, in jail, or if you or your mount carry trade goods.</p>
<h2>Where each part drops</h2><p>No source publishes the chance per kill for Ulukita. These are community averages per hour with <b>no drop bonus</b>. With +100% Item Drop Rate, halve the hours.</p>{table(["Part", "Zone", "One every"], [
    (pic(65327, "Telescope Part 1"), "Tungrad Ruins", "about 150 hours"),
    (pic(65331, "Telescope Part 2"), "City of the Dead<br>Darkseekers' Retreat", "about 260 hours<br>about 560 hours"),
    (pic(65332, "Telescope Part 3"), "Tungrad Ruins<br>Darkseekers' Retreat<br>City of the Dead", "about 305 hours<br>about 620 hours<br>about 1,300 hours")], (2,))}
<h2>Skip part 3 with Ulubala</h2><p>Ulubala, at the <b>Sezec Mercenary Camp</b> in Ulukita, collects parts of the Upgraded Compass. Bring him <b>three</b> of this one and he gives you Telescope Part 3:</p><p>{pic(44277, "Compass Part 1, from Vodkhans in Hystria Ruins")}</p><p>The quest is called "Lafi Bedmountain's Telescope Parts". It has to be this part, not a mix of the three. If you are hunting the <a href="/guide/upgraded-compass">compass</a>, your spare copies pay for it.</p>
<h2>A sensible order</h2><ol><li>Save spare Compass Part 1 for Ulubala. Most compass hunters end up with several.</li><li>Grind <b>Tungrad Ruins</b> for part 1. Part 3 can drop there as well.</li><li>Finish with <b>City of the Dead</b> for part 2. It has the best rate for that part and asks for less gear than the other two.</li></ol>
{calc([["Part 1: Tungrad Ruins", .006599, "h"], ["Part 2: City of the Dead", .00384, "h"], ["Part 2: Darkseekers' Retreat", .001786, "h"], ["Part 3: Tungrad Ruins", .003271, "h"], ["Part 3: Darkseekers' Retreat", .001607, "h"]], "It uses the averages above, so a faster or slower class changes the result.")}
{landscape("Tungrad Ruins, City of the Dead and Darkseekers' Retreat", "these parts")}
<h2>The gems</h2><p>One {link("star-diamond")} and one {link("gold-topaz")}, both from the Central Market.</p>
{combine(t)}{master(t, "")}''', "r-ulukita"))

    # ------------------------------------------------------------ nol
    t = by["ebenruths-nol"]
    out.append(make("ebenruths-nol", "Ebenruth's Nol guide: Crow Coins or crafting it yourself",
        "Two ways to get Ebenruth's Nol in Black Desert: 2,000,000 Crow Coins, or Ebenruth plus the Symbol-Engraved Nol from a sailor's treasure chest.",
        "A second BreezySail for your Carrack or Panokseon. You can buy it, or craft it with some luck and a lot of coral.",
        [("Pieces", "2"), ("Buy it for", "2,000,000 Crow Coins"), ("For", "Epheria Carrack, Panokseon")], f'''
<h2>What it does</h2><p>Installed on an Epheria Carrack or a Panokseon, it lets you use BreezySail once more right after the first one, without spending stamina, and makes BreezySail 50% longer.</p>
<h2>Way 1: buy it</h2><p>Ravinia at Crow's Nest sells the finished Nol for <b>2,000,000 Crow Coins</b>. Rebinia at Lema Island and Livenia at Oquilla's Eye have it too. No luck involved, only barter.</p>
<h2>Way 2: craft it</h2><p>You need two pieces. The first is guaranteed, the second is not.</p>
<h3>{pic(59324)}</h3><p>Simple Alchemy with <b>1,000 Oquilla's Flower and 1 Oquilla's Tear</b>. The Tear costs 100,000 Crow Coins. Flowers come from:</p><ul><li>Crow Coin shops, 1,000 Crow Coins each</li><li>Bartering level 3 to 5 sea trade goods</li><li>Bave Ricksa's quests at Oquilla's Eye, 100 flowers each, with a voucher from Special Barter</li><li>Treasure Chests of a Sailor and exploring with sailors</li></ul>
<p>Buying everything costs 1,100,000 Crow Coins, so crafting only saves coins if you get the second piece early or collect flowers along the way.</p>
<h3>{pic(59320)}</h3><ol><li><b>Moss-Covered Map.</b> Saltwater Crocodiles drop it (0.6% per kill). It expires after a day.</li><li><b>Clean it.</b> Simple Alchemy with a Ravinia's Moss Remover (100 Crow Coins) gives one of nine Torn Treasure Map Pieces, or a finished map if you are lucky.</li><li><b>Put the nine pieces together</b> in this order:
<div class="yaz" style="--c:3">{"".join(f'<img src="/icons/{i}.webp" alt="Torn Treasure Map Piece {j}" width="44" height="44" loading="lazy">' for j, i in enumerate((59356, 59357, 59358, 59359, 59360, 59361, 59362, 59363, 59364), 1))}</div>The middle piece has four versions, one for each place the treasure can be.</li><li><b>Talk to Tretter</b> at Oquilla's Eye with the Treasure Map of a Sailor. This map also expires after a day, so only finish it when you have time to sail.</li><li><b>Find the chest:</b> Ivero Cliff, Kuit Islands, the corner of the underwater cave at Port Ratt, or Oquilla's Eye.</li><li><b>Open it.</b> The Symbol-Engraved Nol is inside 0.5% to 1% of the time, depending on the chest.</li></ol>
<p>Even without the Nol, the chests hold ship upgrade materials, Oquilla's Flowers and Crow Coin Bundles, so treat this as a bonus while you hunt crocodiles for your ship.</p>
<h2>Which way is better?</h2><p>If you barter regularly, buy it. At 0.5% to 1% per chest you would open 70 to 140 chests for an even chance, and every chest takes nine map pieces. Craft it only if the Symbol-Engraved Nol falls into your lap.</p>
{combine(t)}{master(t, "")}''', "barter"))

    # ------------------------------------------------------------ krogdalo
    t = by["krogdalos-sanctuary"]
    out.append(make("krogdalos-sanctuary", "Krogdalo's Sanctuary guide: three Mythical Horses and the questline",
        "How to get Krogdalo's Sanctuary in Black Desert: awaken the three Mythical Horses, then finish the questline from Merindora to Krogdalo's Trace.",
        "Carry your Mythical Horses in your inventory and change between them anywhere. No drops: only horses and a short questline.",
        [("You need", "3 Mythical Horses"), ("Awakening chance", "3%, +0.2% per failure"), ("Title", "Celestial Pathfinder")], f'''
<h2>What it does</h2><p>The Sanctuary is a stable in your pocket. Right-click the horse icon at the top left to take out one horse, put it back or swap it for another. Since January 2026 it holds up to five horses, Krogdalo included, and it can move to another character while a horse is out: the horse returns by itself if it is in range of your flute.</p>
<p>It doesn't work in the Red Battlefield or the Battle Arena. Horses can no longer carry trade items or treasures in their inventory.</p>
<h2>The questline</h2><p>Accept and hand in the horse quests <b>while riding the horse</b>. This is where most people get stuck.</p>{table(["Quest", "What to do"], [
    ("Krogdalo's Seeds", "Visit <b>Merindora</b> in Grána on any Mythical Horse, then go to Krogdalo's Trace"),
    (pic("arduanatt", "The First, Wind"), "Talk to Krogdalo's Trace on your Mythical Arduanatt"),
    (pic("dine", "The Second, Earth"), "Talk to Krogdalo's Trace on your Mythical Diné"),
    (pic("doom", "The Third, Flame"), "Talk to Krogdalo's Trace on your Mythical Doom"),
    ("Krogdalo's Gift", "Talk to Krogdalo's Trace once more and right-click the Krogdalo's Cloud you receive")])}
<p>The three horse quests can be done in any order, and the game remembers each one. You can finish Wind this month and Flame next year. That is also how the in-game codex counts: by finished quest, not by owned horse.</p>
<h2>Getting a Mythical Horse</h2><p>A Mythical (tier 10) horse is born from two Dream Horses. For each attempt you need:</p><ul><li>Two tier 9 horses of the <b>same type</b>, one male and one female, both level 30 or higher</li><li>One <b>Mythical Censer</b></li><li>The stable at Stonetail Horse Ranch or Grána</li></ul>
<p>The first attempt succeeds 3% of the time. Each failure adds 0.2%, for your whole family and all three types. A failure uses up the censer, but <b>your two horses are safe</b>. A success joins them into one Mythical Horse, so the full set takes six Dream Horses.</p>
{table(["Attempts", "Chance to have succeeded"], [(n, f"{(1 - __import__('math').prod(1 - (3 + .2 * i) / 100 for i in range(n))) * 100:.0f}%") for n in (1, 5, 10, 15, 20, 30)], (1,))}
<h2>The Mythical Censer</h2><p>Manufacture one from:</p><ul><li>1 Old Moon Censer</li><li>10 Mythical Powder</li><li>10 Mythical Feather</li><li>10 Fire Horn</li><li>10 Powder of Flame</li></ul>
<p><b>Old Moon Censer:</b> buy the mold from an Old Moon Manager, then manufacture it with 100 each of Pure Platinum Crystal, Pure Copper Crystal, Pure Tin Crystal and Moonlight Opal. Two other recipes use Magical Lightstone Crystals instead.</p>
<p><b>Mythical Powder:</b> grind 10 each of Flower of Oblivion, Royal Fern Root, Everlasting Herb, {link("fruit-of-nature", False)} and Black Stone Powder. The flower comes from Imperial Horse Delivery, the fern root from Wapra's quests at Stonetail Horse Ranch.</p>
<p><b>Mythical Feather:</b> weekly quests, exchanges, gathering lakiaro and delivering Imperial Steeds. It is usually the slowest part, so start collecting early.</p>
<p>The deliveries you make for flowers can also drop the pieces of <a href="/guide/lumaloft-lamp">Remitaronsom's Lumaloft Lamp</a>.</p>
{master(t, "")}''', "r-kamasylvia"))

    # ------------------------------------------------------------ lamp
    t = by["lumaloft-lamp"]
    out.append(make("lumaloft-lamp", "Remitaronsom's Lumaloft Lamp guide: Imperial Horse Delivery chances",
        "How to get Faelight Fragments and the Lumentrace for Remitaronsom's Lumaloft Lamp in Black Desert, with the official chance for each horse tier.",
        "Your Peridot Forest Path Wagon never runs down again. The pieces come only from Imperial Horse Delivery.",
        [("Pieces", "4 + 1"), ("Source", "Imperial Horse Delivery"), ("For", "Peridot Forest Path Wagon")], f'''
<h2>What it does</h2><p>Attached to a Peridot Forest Path Wagon, the lamp keeps it going without end, so you don't have to look after its condition any more. It is useless without that wagon, so build the wagon first.</p>
<h2>The two pieces</h2><p>Train a horse to level 15 or higher, check it in at a stable and choose <b>Imperial Horse Delivery</b>. These chances are from the official guide:</p>{table(["Piece", "You deliver", "Chance", "On average"], [
    (pic(53804, "Faelight Fragment (you need 4)"), "Tier 6 horse", "0.1%", "1 in 1,000"), ("", "Tier 7 horse", "0.25%", "1 in 400"), ("", "Tier 8 horse", "0.5%", "1 in 200"), ("", "Dream or Mythical Horse", "20%", "1 in 5"),
    (pic(53805, "Lumentrace (you need 1)"), "Imperial Steed", "5%", "1 in 20")], (2, 3))}
<h2>How to go about it</h2><ul><li><b>Fragments:</b> tier 8 horses are the steady way. Four fragments take about 800 tier 8 deliveries on average, or about 20 Dream Horses. Think of them as a gift while you deliver horses for Flowers of Oblivion.</li><li><b>Lumentrace:</b> only Imperial Steeds give it. They come from breeding, reach level 15 at most and can't learn skills, so deliver them as soon as they are ready. About 14 steeds give you an even chance.</li><li>Extra copies happen. Once you have four fragments, more of them have no use for the lamp.</li></ul>
{table(["Imperial Steeds delivered", "Chance to have the Lumentrace"], [(n, f"{(1 - .95 ** n) * 100:.0f}%") for n in (5, 10, 14, 20, 30, 45)], (1,))}
<p>The same deliveries feed the <a href="/guide/krogdalos-sanctuary">Krogdalo's Sanctuary</a> hunt: tier 6 to 8 horses give the Flower of Oblivion you need for Mythical Censers.</p>
{combine(t, "<p>The Lumentrace goes in the middle, with a Faelight Fragment on each side.</p>")}{master(t, "")}''', "r-kamasylvia"))

    # ------------------------------------------------------------ star
    t = by["star-of-nostos"]
    raw = [("Hoe Gathering", 821350, 821325), ("Lumbering", 821348, 821323), ("Fluid Collecting", 821349, 821324), ("Mining", 821353, 821328), ("Butchering", 821351, 821326), ("Tanning", 821352, 821327)]
    out.append(make("star-of-nostos", "Star of Nostos guide: gathering 6,000 materials",
        "How to make the Star of Nostos in Black Desert: the six gathering materials, processing, the pouch recipe, useful buffs and what it does at your campsite.",
        "Go home from your campsite and come back to it. A treasure for gatherers: no lucky drop, only steady work or silver.",
        [("Materials", "6 × 1,000"), ("Essence of Nature", "600"), ("Cooldown", "30 minutes")], f'''
<h2>What it does</h2><p>Set up your campsite, equip the Star in it and choose one of your residences or manors to teleport there. When you walk out of the door, you are back at your campsite. It is made for emptying a full inventory or renewing furniture buffs in the middle of a session.</p>
<ul><li>30 minute cooldown for each character. It keeps running while you are offline.</li><li>You have to be near the campsite. A mount stays behind.</li><li>If you log out or change character inside the house, you wake up at the campsite's place.</li><li>It doesn't work with an expired manor or during wars.</li></ul>
<h2>The six materials</h2><p>Each way of gathering has its own material. You need <b>1,000 of each</b>.</p>{table(["Gathering", "Material", "Becomes"], [(a, pic(b), pic(c)) for a, b, c in raw])}
<p>Turn each stack into its final piece with Simple Alchemy: <b>1,000 of the material and 100 Essence of Nature</b>. For all six, that is 6,000 materials and 600 Essence of Nature.</p>
<h2>Gather or buy?</h2><p>All six materials can be traded on the Central Market, for up to 3 million silver each, and vendors pay 1 million. So the sensible plan is to gather the types you are geared for, sell what you have too much of and buy the rest. The market can't cost you more than 3 billion for one full type.</p>
<h2>How long it takes</h2><p>There is no published chance per gather. Players report anything from about 35 hours without a break, right after release, to 80–150 hours. It depends on your Gathering mastery, your energy and which types you do.</p>
<h2>What helps</h2><ul><li><b>Gathering mastery.</b> Its bonus for rare resources raises both the chance and the amount of these materials.</li><li><b>A hedgehog</b> or another pet that gathers more.</li><li><b>Green Artisan.</b> The gathering minigame can give a large stack at once.</li><li><b>Item drop rate for gathering.</b> Fig Pie and Sweet Fig Pie give 3%, Elixir of Rough Labor 5%. Event foods can add more.</li><li><b>Energy.</b> A focused session empties it quickly. Energy potions and energy recovery furniture let you keep going.</li></ul>
<p>Put your counts for each material into the <a href="/#codex/star-of-nostos">Treasure Codex</a> and it shows how far you are.</p>
{combine(t)}<h2>Title</h2><p>With the Star in your inventory, talk to Valentine, the chief of Florin. His quest <b>Back Home Again</b> gives you the title of the same name.</p>{master(t, "")}''', "gathering"))

    # ------------------------------------------------------------ bowl
    t = by["ataniss-shining-bowl"]
    out.append(make("ataniss-shining-bowl", "Atanis's Shining Bowl guide: endless pet feed from Cooking and Alchemy",
        "How to get Atanis's Shining Bowl in Black Desert: Crystals of Flavor, Traces of Blessing, the Jar of Plenty recipe and Obi Bellen's quest.",
        "Your pets are never hungry again. Cook and brew as usual, collect two rare byproducts and finish one quest.",
        [("Crystal of Flavor", "1,000"), ("Trace of Blessing", "1,000"), ("Quest", "Obi Bellen, Old Wisdom Tree")], f'''
<h2>What it does</h2><p>Use the bowl and your pets stay full. No more feed to cook, carry or remember. It arrived with the December 10, 2026 patch.</p>
<h2>What you need</h2>{table(["Material", "Where it comes from", "Amount"], [(pic(821475), "A byproduct of Cooking", "1,000"), (pic(821477), "A byproduct of Alchemy", "1,000"), (pic(821474, "Jar of Plenty"), "Simple Cooking", "1")], (2,))}
<p>Neither byproduct can be sold on the Central Market, so nobody can buy their way to this one. A vendor pays 1 million silver for each, which helps with the ones left over. Life skill mastery raises your chance of getting them.</p>
<h2>Which recipes give the byproducts</h2><p>Almost any real recipe counts, from Skilled Cooking and Apprentice Alchemy upwards. Over 150 dishes give Crystals of Flavor and over 90 elixirs, bloods, oils and reagents give Traces of Blessing. That makes the choice easy: <b>craft what you would craft anyway</b>.</p>
<ul><li>For Cooking, {link("beer", False)} counts from Professional 1. Good Feed (Skilled 9) and Organic Feed (Professional 3) count too, and you need one of them for the jar.</li><li>For Alchemy, {link("essence-of-nature", False) if "essence-of-nature" in m["I"] else "Essence of Nature"} counts, and you need it for the <a href="/guide/star-of-nostos">Star of Nostos</a> as well.</li><li>If your level is below the one a recipe asks for, you can still make the dish, but the byproduct needs the level. Check it on the <a href="/recipes">recipe pages</a>.</li></ul>
<h2>The Jar of Plenty</h2><p>Open the Processing window, choose Simple Cooking and use one of these:</p>{table(["", "Recipe 1", "Recipe 2"], [("Feed", "5,000 Organic Feed", "8,000 Good Feed"), ("Everlasting Herb", "100", "100"), ("Fruit of Nature", "100", "100"), ("Purified Water", "50", "50"), ("Essence of Liquor", "30", "30")])}
<h2>The quest</h2><ol><li>Take 1,000 Crystals of Flavor, 1,000 Traces of Blessing and the Jar of Plenty to <b>Obi Bellen</b> at the Old Wisdom Tree in Kamasylvia. The quest only shows up when you carry the first two.</li><li>Accept <b>[Atanis's Shining Bowl] Little Guests of the Forest</b> and hand everything over. You can do it once per family.</li><li>You receive {pic(821478)} and {pic(821476)}, plus the title "Who's Hungry?".</li></ol>
{combine(t)}{master(t, "")}''', "cooking"))

    # ------------------------------------------------------------ infinite potions
    def potion(k, hp):
        t = by[k]; nm_ = t["n"]
        if hp:
            zones = [(40764, "Sherekhan Necropolis", "Garud, Belcadas, Lateh, Nybrica, Federik and Sherekhan Guardian Spirit at night<br>only Garud and Belcadas by day, at 0.001%", ch(.003), "190 AP / 230 DP, 210 AP at night"), (40767, "Forest Ronaros Area", "Forest Ronaros Guardian, Catcher", ch(.001), "190 AP / 270 DP"), (40768, "Blood Wolf Settlement", "Kagtum Guard", ch(.005), "180 AP / 210 DP"), (40768, "Blood Wolf Settlement", "Kagtum Executioner", ch(.001), "180 AP / 210 DP")]
            pity = [(40762, 40763, 40764, ch(.0222) + "<br>night monsters: " + ch(.666), "Camira, Sherekhan Necropolis", "1,000 monsters in Sherekhan Necropolis", "1.4 an hour at night, 0.8 by day"), (40758, 40759, 40767, ch(.0277), "Navir, Acher Western Camp", "1,000 monsters in Forest Ronaros", "1.0 an hour"), (40760, 40761, 40768, ch(.0222), "Rao, Blood Wolf Settlement", "1,500 monsters in Blood Wolf Settlement", "1.1 an hour")]
            stones = [(40714, 44295, 300, "Moyamo, node manager of Okiara River"), (40716, 9768, 30, "Camira, node manager of Sherekhan Necropolis")]
            calcs = [["Sherekhan's Panacea: night monsters (per kill)", 3e-5, "k", 200], ["Ron's Tintinnabulum: Guardian, Catcher (per kill)", 1e-5, "k", 1500], ["Ash Halfmoon Kagtunak: Kagtum Guard (per kill)", 5e-5, "k", 500], ["Ash Halfmoon Kagtunak: Kagtum Executioner (per kill)", 1e-5, "k", 1000]]
            lead = "A potion that heals 550 HP every 2 seconds and never runs out. Three rare drops, or 100 pity pieces for each, plus two stones you trade for."
            what = "<p>Every use recovers <b>550 HP</b> with a 2 second cooldown, and the item stays in your inventory. It weighs 50 LT, which replaces the hundreds of potions you would carry. You can put it in the Family Inventory so every character uses the same one, and a fairy with Miraculous Cheer uses it for you.</p>"
            extra = f'''<h2>Use it before it is finished</h2><p>You don't have to wait for the third piece. Merindora also gives you <b>Everlasting Water</b>, and Yaz's pouch turns what you have into a weaker version that is also endless:</p>
{table(["Version", "Made with", "Recovers"], [(pic(40772), "1 piece + Everlasting Water, side by side", "250 HP"), (pic(40775), "Blessed Spirit Essence + a second piece, side by side", "400 HP"), (pic(40770), "all five pieces", "550 HP")])}
<p>Nothing is lost: Simple Alchemy on a Blessed Spirit Essence gives the piece back.</p>'''
            fam = f'''<h2>Sell it or keep it?</h2><p>The potion you combine is tied to your family. Processing it with one {link("fire-horn")} in Simple Alchemy makes the version you can register on the Central Market, and that can't be undone. The market price goes up to 20 billion silver.</p>'''
        else:
            zones = [(40765, "Navarn Steppe", "Ferrica, Ferrina, Belladonna Elephant and Baby Elephant, also by tanning them", ch(.003) + "<br><small>published only for the Afuaru</small>", "190 AP / 260 DP"), (40769, "Tshira Ruins", "Leaf, Vine and Grove Keepers", ch(.001), "140 AP / 160 DP"), (40766, "Manshaum Forest", "Manshaum Shaman, and Great Warrior with an unpublished chance", ch(.0015), "190 AP / 260 DP")]
            pity = [(40754, 40755, 40765, "not published", "Enro, Navarn Steppe", "250 monsters in Navarn Steppe and 250 Soft Ferri Feathers", "no average yet"), (40752, 40753, 40769, ch(.0222), "Leon, Tshira Ruins", "1,500 monsters in Tshira Ruins", "1.4 an hour"), (40756, 40757, 40766, ch(.0277), "Viverza, Manshaum Forest", "1,000 monsters in Manshaum Forest", "1.1 an hour")]
            stones = [(40715, 44364, 100, "the Ominous Altar in Garmoth's Nest"), (40717, 50803, 100, "Krogdalo's Trace, at the node of the same name")]
            calcs = [["Markthanan's Gland: Keepers (per kill)", 1e-5, "k", 2000], ["Narc's Crimson Tear: Manshaum Shaman (per kill)", 1.5e-5, "k", 900]]
            lead = "A potion that recovers 375 MP, WP or SP every 5 seconds and never runs out. Three rare drops, or 100 pity pieces for each, plus two stones you trade for."
            what = "<p>Every use recovers <b>375 MP, WP or SP</b> with a 5 second cooldown, and the item stays in your inventory. It weighs 50 LT. You can put it in the Family Inventory so every character uses the same one, and a fairy with Miraculous Cheer uses it for you.</p>"
            extra = "<p>Unlike the HP potion, this one has no weaker version to use along the way: you need all five pieces.</p>"
            fam = ""
        out.append(make(k, f"{nm_} guide: how to get the infinite {'HP' if hp else 'MP'} potion",
            f"How to make {nm_}, the infinite {'HP' if hp else 'MP/WP/SP'} potion of Black Desert: where the pieces drop, chances, pity pieces, weekly quests and the recipe.", lead,
            [("Pieces", "5"), ("Effect", "550 HP every 2 sec" if hp else "375 MP/WP/SP every 5 sec"), ("Pity", "100 pieces per part"), ("Zones", ", ".join(dict.fromkeys(z[1] for z in zones)))], f'''
<h2>What it does</h2>{what}
<h2>First, talk to Merindora</h2><p>Merindora in Grána starts the quests for both potions. Go there with your first piece: she has to see the three dropped pieces before the owners of the two stones will trade with you.</p>
<h2>Where the three pieces drop</h2>{table(["Piece", "Zone", "Monster", "Chance per kill", "Recommended"], [(pic(a), z, mm, c, r) for a, z, mm, c, r in zones])}
<p class="note">The chances come from bdolytics, which lists them under the old "Ancient" names of the same pieces. If you still own Ancient pieces, Merindora exchanges them.</p>
<h2>Pity pieces: nobody stays empty-handed</h2><p>While you hunt, the same monsters drop a common piece. Collect 100 of one kind and Merindora gives you the matching partner. Simple Alchemy turns the two into the real piece.</p>
{table(["100 of", "plus 1", "makes", "Chance per kill", "Average"], [(pic(a), pic(b), pic(c), p, av) for a, b, c, p, _, _, av in pity])}
<ul><li>Averages are with <b>no drop bonus</b>. With +100% Item Drop Rate you get twice as many.</li><li>An <b>Afuaru</b> in these zones has a 10% chance of dropping one, so always kill it.</li><li>{pic(752530)} counts as any of them: exchange it 1 for 1 in the Manage Currency window. It drops in Polly's Forest, Traitor's Graveyard, Desert Naga Temple, Titium Valley, Mirumok Ruins, Bashim Base, Cadry Ruins, Crescent Shrine, Fadus Habitat and Protty Cave.</li></ul>
<h2>Weekly quests</h2><p>Each quest gives <b>5 pity pieces</b> and you can do all of them every week. They reset on Thursday at 00:00 UTC. With the quests alone a part takes 20 weeks.</p>
{table(["Pity piece", "Quest from", "Task"], [(pic(a), q, g) for a, _, _, _, q, g, _ in pity])}
<h2>The two stones</h2>{table(["Stone", "Trade", "With"], [(pic(a), pic(b, f"{N[str(b)]} ×{n}"), w) for a, b, n, w in stones])}
{calc(calcs, "This covers the whole piece as a drop; your pity pieces make the real wait shorter.")}
{combine(t)}{extra}{fam}''', "r-kamasylvia" if hp else "r-drieghan"))
    potion("ornettes-spirit-essence", True)
    potion("odores-spirit-essence", False)

    # ------------------------------------------------------------ La Orzeca
    out.append(make("la-orzeca", "La Orzeca outfit guide: Quturan's Lungs, leaves and quests",
        "How to get the La Orzeca outfit in Black Desert: where Quturan's Left and Right Lung drop, their chances, the 100 leaves and moving it to another class.",
        "The outfit of the Ancient Kingdom of Orzeca, one of the few you can only earn in game. One lung for the helmet and one for the armor.",
        [("Parts", "2"), ("Pity", "100 leaves per part"), ("Zones", "O'dyllita"), ("Best average", "Tunkuta (Dehkia), 45 hours")], f'''
<h2>What you need</h2><p>The helmet comes from {pic(45013)} and the armor from {pic(45014)}. Each lung drops whole, or you make it from 100 leaves with Simple Alchemy: {pic(45017)} for the left one and {pic(45018)} for the right one.</p>
<h2>Where the lungs drop</h2>{table(["Lung", "Zone", "Monster", "Chance per kill"], [
    (pic(45013), "Crypt of Resting Thoughts", "Ahib Beast Trainer, Dark Chaser, Condemner, Dark Champion, Dark Mage", ch(.0005)),
    (pic(45013), "Ash Forest", "Volkras, Barnas, Gairas", ch(.0004)), (pic(45013), "Thornwood Forest", "Ahib monsters", ch(.0001)),
    (pic(45014), "Olun's Valley", "Olun's Golem", ch(.005)), (pic(45014), "Olun's Valley", "Boulder, Rock and Indomitable Golem", ch(.0008)),
    (pic(45014), "Crypt of Resting Thoughts", "the same Ahib monsters", ch(.0005)), (pic(45014), "Tunkuta", "Turo Scout, Pike Warrior, Berserker", ch(.0001))])}
<h2>Where the leaves drop</h2>{table(["Leaf", "Zone", "Chance per kill"], [
    (pic(45017), "Crypt of Resting Thoughts<br>Ash Forest<br>Thornwood Forest", ch(.0665) + "<br>" + ch(.05) + "<br>" + ch(.0092)),
    (pic(45018), "Olun's Golem<br>other golems of Olun's Valley<br>Crypt of Resting Thoughts<br>Tunkuta", ch(.624) + "<br>" + ch(.104) + "<br>" + ch(.0665) + "<br>" + ch(.0126))])}
<p>An <b>Afuaru</b> drops a leaf 10% to 20% of the time, so it is always worth the detour.</p>
<h2>What players actually get</h2><p>Community averages with <b>no drop bonus</b>. With +100% Item Drop Rate, halve the hours and double the leaves.</p>
{table(["Zone", "Lung", "One lung every", "Leaves per hour"], [
    ("Tunkuta (Dehkia's Lantern)", "Right", "about 45 hours", "0.5"), ("Olun's Valley (Dehkia II)", "Right", "about 137 hours", "1.2"), ("Olun's Valley (Dehkia I)", "Right", "about 168 hours", "1.3"), ("Olun's Valley", "Right", "about 330 hours", "0.9"),
    ("Crypt of Resting Thoughts", "Left<br>Right", "about 149 hours<br>about 217 hours", "1.1 black<br>1.0 ashen"), ("Ash Forest (Dehkia I)", "Left", "about 149 hours", "1.1"), ("Thornwood Forest (Dehkia)", "Left", "about 239 hours", "0.3"), ("Ash Forest", "Left", "about 318 hours", "0.7")], (2, 3))}
<p>Counting both roads, the leaves usually get there first: at 1.1 an hour, 100 leaves take about 90 hours, or 45 with +100%. <b>Crypt of Resting Thoughts</b> is the only zone that works on both parts at once, and it also drops a <a href="/guide/rich-merchants-ring">Rich Merchant's Ring</a> piece.</p>
{calc([["Left Lung: Crypt of Resting Thoughts (average)", .006707, "h"], ["Left Lung: Ash Forest Dehkia (average)", .006732, "h"], ["Left Lung: Thornwood Dehkia (average)", .004188, "h"], ["Right Lung: Tunkuta Dehkia (average)", .02241, "h"], ["Right Lung: Olun's Valley Dehkia II (average)", .007278, "h"], ["Right Lung: Crypt of Resting Thoughts (average)", .004599, "h"], ["Right Lung: Olun's Golem (per kill)", 5e-5, "k", 100]], "It counts the whole lung only, not the leaves.")}
<h2>From the lung to the outfit</h2><ol><li>With a lung in your bag, talk to <b>Azure Mantis</b> of the Thornwood Watch.</li><li>Left Lung: hand it to <b>Salanar</b>. Right Lung: hand it to <b>Delmira</b>.</li><li>Helmet: <b>Limitte</b>, the blacksmith of O'draxxia, gives you the La Orzeca Helmet Box. Armor: <b>Burt Bedmountain</b> gives you the La Orzeca Armor Box.</li><li>Open each box on the class that will wear it.</li></ol>
{landscape("La Orzeca. Its Paint drops in Thornwood Forest, Crypt of Resting Thoughts, Olun's Valley, Ash Forest and Tunkuta", "both lungs and both leaves")}
<h2>Moving it to another class</h2><p>Limitte (helmet) and Burt Bedmountain (armor) put the part back in its box through the daily quest <b>[Daily] Primeval Form</b>. Each part costs 2 {pic(65596)}, sold by Francia in O'draxxia for 500 million silver each. A crystal socket you added to the part is lost.</p>
<h2>The second look</h2><p>Limitte's daily quest also gives {pic(65755)}. Manufacture it with the helmet or the armor of a female class to change how it looks. Shai can only change the helmet, and there is no way back.</p>''', "r-o-dyllita"))

    # ------------------------------------------------------------ Nouverikant
    out.append(make("nouverikant", "Nouverikant outfit guide: Bloodstorm Nouver, materials and cost",
        "How to craft the Nouverikant outfit in Black Desert: Bloodstorm Nouver's drops, 420 Bloodstorm Black Stones, Cantarnia's Crystals, total cost and the Nouvermon pet.",
        "The dragon's armor. No luck in the enhancing, only a long list of materials and about 30 billion silver in crystals, plus a tier 4 pet at the end.",
        [("Parts", "2"), ("Enhancing", "100% success"), ("Crystals", "30 billion silver"), ("Bonus", "Nouvermon, a tier 4 pet")], f'''
<h2>Bloodstorm Nouver</h2><p>When Nouver is due, the stronger <b>Bloodstorm Nouver</b> can show up in its place. You need to deal at least 0.01% of its HP to get loot, and your damage decides which bundle you receive. The <a href="/#tab/Boss%20Timer">Boss Timer</a> tells you when Nouver comes.</p>
{table(["Drop", "Best bundle", "Middle bundle", "Basic bundle"], [
    (pic(757220), ch(6.6666), ch(5.5555), ch(4.6296)), (pic(757221), ch(6.6666), ch(5.5555), ch(4.6296)), (pic(757223), "22 to 32", "17 to 25", "12 to 22")])}
<h2>Step 1: the Dormant pieces</h2><p>Bring the horn and the wing to the <b>Guest from Everfrost</b>. She wanders around the palace of Manmehan Nesser in Valencia City, so the quest has no navigation. The horn becomes the {pic(757225)} and the wing becomes the {pic(757226)}. No luck with a drop? 30 Bloodlit Eyes of the Desert buy one, and a spare horn or wing gives you 30 Eyes.</p>
<h2>Step 2: enhance both to PEN (V)</h2><p>Each level always succeeds and uses as many {pic(757224)} as the number of the level: 1 for +1, 2 for +2, up to 20 for PEN (V). That is <b>210 per part, 420 for the outfit</b>. One stone is made by Heating:</p>
{table(["For", "Bloodlit Eye", "Black Stone"], [("1 Bloodstorm Black Stone", "1", "100"), ("One part (210)", "210", "21,000"), ("The outfit (420)", "420", "42,000")], (1, 2))}
<p>At 22 to 32 Eyes a fight, 420 Eyes are about 16 fights in the best bundle, or 25 in the basic one.</p>
<h2>Step 3: seal it</h2><p>Manufacture each PEN (V) Dormant part with:</p><ul><li>30 {pic(65596)}: 500 million silver each from Francia in O'draxxia, so <b>15 billion per part</b>.</li><li>3 {pic(757222)}: Heating 1 {pic(752014)} with 10 {pic(42435)}. The Boss's Aura comes from heating unenhanced boss gear.</li></ul>
<p>The results are the {pic(45143)} and the {pic(45144)}. Open them on the class that will wear them.</p>
<h2>The whole bill</h2>{table(["Material", "One part", "Both"], [(pic(757223), "210", "420"), ("Black Stone", "21,000", "42,000"), (pic(65596), "30", "60"), (pic(752014), "3", "6"), (pic(42435), "30", "60")], (1, 2))}
<h2>Nouvermon and the title</h2><p>Wear both parts and talk to the Guest from Everfrost again. She gives you <b>Nouvermon</b>, a tier 4 pet, and you earn the title Nouverikant.</p>
<h2>Moving it to another class</h2><p>Burt Bedmountain puts a part back in its sealed form for 2 Cantarnia's Crystals, which is 1 billion silver per part. A crystal socket you added is lost.</p>''', "r-valencia"))
    return out
