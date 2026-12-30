"""Builds tests/ai/questions.json: ~500 questions players may ask Ancient Adventurer (Portuguese and English,
with slang, missing accents, typos and abbreviations), each with what the answer must be about:
  {"q": ..., "lang": "pt"|"en", "kind": <answer kind>, "ent": <item / boss / region / grindspot name or null>}
kinds: hello thanks help coupons patch events boss me level tax top place spot grind profit usedin where recipe price item none
Run: python3 tests/ai/make_questions.py   (tests/ai.mjs then asks the assistant all of them)"""
import json, random
from pathlib import Path

random.seed(7)
OUT = Path(__file__).with_name("questions.json")
Q = []
def add(q, lang, kind, ent=None):
    Q.append({"q": q, "lang": lang, "kind": kind, "ent": ent})

COOK = ["Beer", "Simple Cron Meal", "Serendia Meal", "Mediah Meal", "Calpheon Meal", "Valencia Meal", "Milk Tea", "Fried Fish", "Steamed Fish",
        "King of Jungle Hamburg", "Grilled Sausage", "Cheese Gratin", "Cooking Wine", "Dalbeol Gukbap", "Wheat Dough"]
ALCH = ["Elixir of Frenzy", "Elixir of Wings", "Elixir of Energy", "Clear Liquid Reagent", "Pure Powder Reagent", "Oil of Tranquility", "Essence of Liquor"]
PROC = ["Iron Ingot", "Copper Ingot", "Bronze Ingot", "Titanium Ingot", "Vanadium Ingot", "Flax Thread", "Silk Thread"]
MATS = ["Black Stone", "Caphras Stone", "Memory Fragment", "Cron Stone", "Sharp Black Crystal Shard", "Hard Black Crystal Shard", "Concentrated Magical Black Stone",
        "Magical Shard", "Pure Iron Crystal", "Branch of Abundance", "Trace of Nature", "Chicken Meat", "Mineral Water", "Leavening Agent", "Coal",
        "Ancient Spirit Dust", "Wild Grass", "Perfume of Courage"]
CRAFT = COOK + ALCH + PROC
ANY = CRAFT + MATS
BOSSES = ["Kzarka", "Nouver", "Kutum", "Karanda", "Garmoth", "Offin", "Vell", "Quint", "Muraka", "Bulgasal", "Uturi", "Sangoon", "Golden Pig King"]
REGIONS = [("Valencia", "Valencia"), ("Kamasylvia", "Kamasylvia"), ("Calpheon", "Calpheon"), ("Mediah", "Mediah"), ("Serendia", "Serendia"), ("Balenos", "Balenos"),
           ("Drieghan", "Drieghan"), ("O'dyllita", "O'dyllita"), ("loml", "Land of the Morning Light"), ("moew", "Mountain of Eternal Winter"),
           ("edania", "Edania"), ("Ulukita", "Ulukita"), ("kama", "Kamasylvia")]
TOWNS = ["Velia", "Heidel", "Altinova", "Grana", "Duvencrune", "Olvia", "Tarif", "Keplan", "Trent"]
SPOTS = ["Aphrodon Temple", "Gavinya Coastal Cliff", "Orbita Castle", "Hexe Sanctuary", "Protty Cave", "Tungrad Ruins", "Star's End", "Zephyrus Castle", "Bloody Monastery", "Orc Camp"]
LOW = lambda s: s.lower()

def pick(L, n):
    return random.sample(L, min(n, len(L)))

# ---- greetings, thanks, help
for q in ["oi", "olá", "ola", "opa", "eai", "e ai", "salve", "bom dia", "boa tarde", "boa noite", "oii"]: add(q, "pt", "hello")
for q in ["hi", "hello", "hey", "yo", "good morning", "good evening", "hello!"]: add(q, "en", "hello")
for q in ["obrigado", "obrigada", "valeu", "vlw", "brigado", "valeu mano", "muito obrigado!"]: add(q, "pt", "thanks")
for q in ["thanks", "thank you", "thx", "ty", "thanks a lot"]: add(q, "en", "thanks")
for q in ["ajuda", "o que você sabe fazer?", "o que vc sabe", "como você funciona?", "comandos"]: add(q, "pt", "help")
for q in ["help", "what can you do?", "help me"]: add(q, "en", "help")

# ---- coupons, events, patch
for q in ["tem cupom?", "cupons ativos", "algum cupom novo?", "codigo de cupom", "tem codigo?", "quais os cupons", "cupom", "me passa os cupons"]: add(q, "pt", "coupons")
for q in ["any coupon codes?", "coupons", "coupon code", "active codes", "are there any codes?", "new coupon?"]: add(q, "en", "coupons")
for q in ["eventos ativos", "quais eventos tem agora?", "tem evento?", "eventos da semana", "que evento ta rolando"]: add(q, "pt", "events")
for q in ["current events", "what events are on?", "events", "any events now?", "active events"]: add(q, "en", "events")
for q in ["último patch", "ultimo patch", "o que mudou no patch?", "notas de atualização"]: add(q, "pt", "patch")
for q in ["latest patch notes", "patch notes", "what changed in the last patch?", "last patch"]: add(q, "en", "patch")

# ---- bosses
for q in ["próximo boss", "proximo boss", "qual o próximo boss?", "que boss nasce agora", "bosses de hoje", "boss hoje", "quando nasce o próximo chefe?"]: add(q, "pt", "boss")
for q in ["next boss", "when is the next world boss?", "boss timer", "bosses today", "which boss spawns next?"]: add(q, "en", "boss")
for b in BOSSES:
    add(random.choice([f"quando nasce {b}?", f"que horas nasce o {b}", f"horário do {b}", f"quando é o {LOW(b)}"]), "pt", "boss", b)
    add(random.choice([f"when is {b}?", f"when does {b} spawn?", f"{b} spawn time", f"next {LOW(b)}"]), "en", "boss", b)

# ---- profile, tax
for q in ["meu ap", "quanto de ap eu tenho", "qual meu dp?", "meu gear", "meu nivel de cooking", "minhas life skills", "meu perfil"]: add(q, "pt", "me")
for q in ["my ap", "how much AP i have now?", "how much ap do i have", "my dp", "my profile", "my life skills"]: add(q, "en", "me")
for q in ["taxa do mercado", "qual a taxa do mercado?", "imposto do central market", "quanto o mercado cobra de taxa"]: add(q, "pt", "tax")
for q in ["market tax", "what is the market tax?", "central market tax with value pack"]: add(q, "en", "tax")

# ---- most profitable
for q in ["o que dá mais lucro cozinhar?", "o que da mais lucro cozinhar", "mais lucrativo de cooking", "melhor coisa pra cozinhar", "o que é mais lucrativo na alquimia?",
          "mais lucrativo alquimia", "melhor receita pra processar", "o que dá mais lucro processar?", "comida mais lucrativa", "elixir mais lucrativo"]: add(q, "pt", "top")
for q in ["most profitable to cook", "most profitable alchemy", "best things to process", "what is the most profitable food?", "best profit cooking",
          "most profitable processing", "best recipes to cook for money"]: add(q, "en", "top")

# ---- recipes
for it in CRAFT:
    add(random.choice([f"como faço {it}?", f"como fazer {LOW(it)}", f"receita do {it}", f"receita de {LOW(it)}", f"ingredientes do {it}", f"o que precisa pra fazer {it}", f"materiais pra {LOW(it)}"]), "pt", "recipe", it)
    add(random.choice([f"how to make {it}?", f"how do i craft {LOW(it)}", f"{it} recipe", f"recipe for {LOW(it)}", f"ingredients for {it}", f"what do i need to make {LOW(it)}?", f"how to cook {it}"]), "en", "recipe", it)

# ---- profit
for it in pick(CRAFT, 18):
    add(random.choice([f"quanto lucro dá {it}?", f"lucro do {LOW(it)}", f"{it} dá lucro?", f"vale a pena fazer {it}?", f"compensa fazer {LOW(it)}?", f"{it} é lucrativo?"]), "pt", "profit", it)
    add(random.choice([f"is {it} profitable?", f"profit of {LOW(it)}", f"how much profit does {it} make?", f"is {LOW(it)} worth it?", f"{it} profit"]), "en", "profit", it)
for a, b in [("Elixir of Frenzy", "Elixir of Wings"), ("Beer", "Milk Tea"), ("Iron Ingot", "Copper Ingot"), ("Serendia Meal", "Calpheon Meal")]:
    add(f"lucro de {a} ou {b}", "pt", "profit", a)
    add(f"{a} vs {b} profit", "en", "profit", a)

# ---- prices
for it in pick(ANY, 26):
    add(random.choice([f"preço do {it}", f"quanto custa {LOW(it)}?", f"qual o valor do {it}?", f"quanto ta o {LOW(it)} no mercado", f"preço de {it}", f"qnt custa {LOW(it)}"]), "pt", "price", it)
    add(random.choice([f"price of {it}", f"how much is {LOW(it)}?", f"{it} price", f"how much does {it} cost?", f"what's the market price of {LOW(it)}?"]), "en", "price", it)
for n, it in [("1000", "Black Stone"), ("500", "Caphras Stone"), ("1k", "Memory Fragment"), ("200", "Cron Stone"), ("50", "Concentrated Magical Black Stone")]:
    add(f"preço de {n} {it}", "pt", "price", it)
    add(f"price of {n} {LOW(it)}", "en", "price", it)

# ---- where to get
for it in pick(MATS + PROC, 22):
    add(random.choice([f"onde consigo {it}?", f"onde dropa {LOW(it)}", f"como conseguir {it}", f"onde pego {LOW(it)}?", f"preciso de {it}", f"onde acho {it}", f"onde compro {LOW(it)}"]), "pt", "where", it)
    add(random.choice([f"where to get {it}?", f"where can i find {LOW(it)}", f"how to get {it}", f"where does {it} drop?", f"i need {LOW(it)}", f"where to buy {it}"]), "en", "where", it)

# ---- used in
for it in pick(MATS + PROC, 14):
    add(random.choice([f"pra que serve {it}?", f"para que serve {LOW(it)}", f"onde é usado {it}", f"{it} serve pra que?"]), "pt", "usedin", it)
    add(random.choice([f"what is {it} used for?", f"what uses {LOW(it)}?", f"uses of {it}", f"{it} used in"]), "en", "usedin", it)

# ---- grind
for q in ["melhor grind", "melhor grind pra 2000 ap", "grind pra 1800 ap", "onde farmar prata", "melhor spot pra 2500 de ap", "melhor lugar pra farmar com 1500 ap",
          "qual o melhor grindspot?", "grind com meu ap", "spots pra 1900 ap"]: add(q, "pt", "grind")
for q in ["best grindspot", "best grind for 2000 ap", "where to grind with 1800 ap", "best spot for silver", "best grindspot for my ap", "where is the best grindspot",
          "top grind spots", "farm silver 2100 ap"]: add(q, "en", "grind")
for reg, ent in pick(REGIONS[:8], 8):
    add(random.choice([f"grind em {reg}", f"melhor grind em {reg}", f"spots de {reg}"]), "pt", "grind", None)
    add(random.choice([f"grind in {reg}", f"best grindspot in {reg}", f"{reg} grindspots"]), "en", "grind", None)
for sp in SPOTS:
    add(random.choice([f"o que dropa em {sp}?", f"drops de {sp}", f"o que cai em {LOW(sp)}", f"quanto da {sp} por hora"]), "pt", "spot", sp)
    add(random.choice([f"what drops at {sp}?", f"{sp} drops", f"loot of {LOW(sp)}", f"what drops in {sp}"]), "en", "spot", sp)

# ---- places
for reg, ent in REGIONS:
    add(random.choice([f"onde fica {reg}?", f"onde é {reg}", f"cade {LOW(reg)}", f"mostra {reg} no mapa"]), "pt", "place", ent)
    add(random.choice([f"where is {reg}?", f"where's {LOW(reg)}", f"show {reg} on the map"]), "en", "place", ent)
for t in TOWNS:
    add(random.choice([f"onde fica {t}?", f"onde é {LOW(t)}"]), "pt", "place", t)
    add(random.choice([f"where is {t}?", f"where's {t}"]), "en", "place", t)
for b in pick(BOSSES, 5):
    add(f"onde fica o {b}?", "pt", "place", b)
    add(f"where is {b}?", "en", "place", b)

# ---- life skill levels
for it, a, b in [("Beer", "master 14", "guru 1"), ("Milk Tea", "artisan 1", "master 1"), ("Elixir of Frenzy", "master 30", "guru 10"), ("Iron Ingot", "professional 1", "artisan 1"),
                 ("Serendia Meal", "guru 1", "guru 20"), ("Clear Liquid Reagent", "skilled 1", "professional 5")]:
    add(f"quantas {it} de {a} pra {b}", "pt", "level", it)
    add(f"how many {it} from {a} to {b}?", "en", "level", it)
    add(f"how much {LOW(it)} i need to go {a} to {b}", "en", "level", it)

# ---- just an item name
for it in pick(ANY, 15):
    add(it, "en", "item", it)
    add(LOW(it), "en", "item", it)

# ---- typos / no accents / slang (same answers)
for q, lang, kind, ent in [
    ("como fasso beer", "pt", "recipe", "Beer"), ("recita do milk tea", "pt", "recipe", "Milk Tea"), ("qto custa caphras", "pt", "price", "Caphras Stone"),
    ("prco da black stone", "pt", "price", "Black Stone"), ("onde dropa memory fragmnt", "pt", "where", "Memory Fragment"), ("how to mak elixir of frenzy", "en", "recipe", "Elixir of Frenzy"),
    ("wher to get caphras", "en", "where", "Caphras Stone"), ("price of blackstone", "en", "price", "Black Stone"), ("proximo bos", "pt", "boss", None), ("cupon", "pt", "coupons", None),
    ("kzarka qnd nasce", "pt", "boss", "Kzarka"), ("valencia fica onde", "pt", "place", "Valencia"), ("lucro beer", "pt", "profit", "Beer"), ("beer lucro", "pt", "profit", "Beer"),
    ("preco caphras", "pt", "price", "Caphras Stone"), ("caphras preço", "pt", "price", "Caphras Stone"), ("milk tea receita", "pt", "recipe", "Milk Tea")]:
    add(q, lang, kind, ent)

# ---- not in the app's knowledge (must say "not unlocked")
for q in ["qual a melhor classe pra pvp?", "quem é o melhor jogador?", "quando sai a próxima classe?", "como faço pra upar rápido de 1 a 60?", "qual guild é a melhor?",
          "o que eu devo upar agora no gear?", "preciso alimentar meu cavalo"]: add(q, "pt", "none")
for q in ["what is the best class for pvp?", "who is the best player?", "when is the next class release?", 
          "what gear i up next?", "qwerty", "asdf", "how to recover my boat?"]: add(q, "en", "none")

# ---- enhancement (crons per level; only Ekleta accessories so far)
for q, lang, ent in [("how much cron i need to ekleta ring pen to hex", "en", "Ekleta"), ("crons ekleta earring tet to pen", "en", "Ekleta"),
    ("quantas crons pro ekleta belt hex", "pt", "Ekleta"), ("ekleta necklace crons", "en", "Ekleta"), ("crons do colar ekleta do pen pro hex", "pt", "Ekleta"),
    ("edana helmet crons tet to pen", "en", "Edana"), ("deboreka ring crons tri to tet", "en", "Deboreka"), ("blackstar crons tet to pen", "en", "Blackstar"),
    ("quantas crons pro kharazad necklace hex", "pt", "Kharazad"), ("crons sovereign", "en", "Sovereign"), ("tungrad earring crons", "en", "Tungrad"), ("how much cron i need to upgrade my cooking clothes?", "en", None), ("crons manos clothes", "en", "Manos clothes"), ("preonne ring crons", "en", "Preonne"), ("quantas crons pro preonne belt pen pra hex", "pt", "Preonne"), ("geranoa earring crons", "en", "Geranoa"), ("quantas crons pro heavensmite hex", "pt", "Edana"), ("crons edana armor", "en", "Edana"),
    ("how much crons i need to level up my helmet?", "en", None), ("quantas crons pra upar meu capacete", "pt", None),
    ("how much crons i need to my next earing?", "en", None), ("quantas crons pro meu próximo brinco?", "pt", None), ("how many cron stones to enhance my ring to pen", "en", None)]:
    add(q, lang, "enhance", ent)

# ---- second book (src/js/20b-ai-more.js): quantities, sums, AP check, drops, bosses by day, time, effects, nodes, vendors...
MORE = """pt|mats|Beer|quanto wheat preciso pra 500 beer
pt|mats|Beer|quantas beer eu faço com 1000 wheat
pt|mats|Simple Cron Meal|materiais pra 1000 simple cron meal
en|mats|Simple Cron Meal|how many simple cron meal can I make with 300 serendia meal
en|mats|Beer|2k beer
en|mats|Cheese Gratin|500 cheese gratin
en|mats|Iron Ingot|make 250 iron ingots
pt|mats|Iron Ingot|quantos iron ore pra 100 iron ingot
en|profit|Beer|how much does it cost to make 1000 beer
pt|profit|Serendia Meal|lucro de 500 serendia meal
pt|price|Simple Cron Meal|quanto ganho vendendo 200 Simple Cron Meal
pt|profit|Beer|qual a mais lucrativa: beer ou simple cron meal
pt|calc||quanto recebo vendendo 1b
en|calc||if I sell for 1.2b how much after tax
pt|calc||quanto é 25% de 3b
en|calc||2.5b * 0.845
pt|apcheck|Aresion Temple|qual o AP recomendado de Aresion Temple
pt|apcheck|Gavinya Coastal Cliff|quanto ap precisa pra gavinya
pt|apcheck|Orbita Castle|da pra eu ir em orbita castle com 1800 ap?
en|apcheck|Hystria Ruins|can I grind Hystria with 1500 AP
en|compare||aresion temple vs event horizon
pt|compare||qual melhor entre magaia temple e hermesia
pt|dropspots|Caphras Stone|qual spot dropa mais caphras
en|dropspots|Caphras Stone|where can I farm caphras
en|dropspots|Tungrad Ring|how long to get a tungrad ring at protty
pt|spot|Gavinya Coastal Cliff|o que dropa em gavinya
en|spot|Gavinya Coastal Cliff|gavinya
pt|bossday||quais bosses nascem amanhã
pt|bossday||bosses quinta a noite
en|bossday||what bosses spawn on sunday
pt|bossday|Vell|vell domingo
pt|bossday|Garmoth|qual boss nasce depois do garmoth
pt|boss|Holiday Gift Box|quando nasce a caixa de natal
pt|time||que horas são no jogo
pt|time||quando fica de noite
en|time||daily reset time
pt|time||que horas reseta a semana
pt|effect|Simple Cron Meal|o que simple cron meal faz
pt|effect|Elixir of Frenzy|efeito do elixir of frenzy
en|effect|Verdure Draught|what does verdure draught do
en|effect|Elixir of Wings|elixir of wings duration
pt|buff||qual comida pra AP
en|buff||best food for grinding
pt|buff||buff pra coleta
en|buff||recipe for the food that gives accuracy
en|versus|Seafood Cron Meal|seafood cron meal vs simple cron meal
en|node|Potato|which node gives potatoes
en|node|Iron Ore|which workers bring iron ore
pt|node|Finto Farm|quantos cp custa finto farm
pt|where|Leavening Agent|qual npc vende leavening agent
en|where|Mineral Water|who sells mineral water
pt|subs|Wheat|substituto de wheat
en|subs|Barley|what can I use instead of barley
pt|exp|Beer|quanto xp dá beer
en|exp||best alchemy exp
pt|fish||qual peixe vale mais
pt|where|Mudskipper|onde pesco mudskipper
en|barter||level 2 barter items
pt|top||o que processar pra lucrar
en|top||top processing profit
pt|howto||como salvar receita
en|howto||how do I use this app
pt|howto||como ativo notificação de boss
pt|chat||quem te criou
pt|chat||kkkkkkk
pt|chat||me conta uma piada
en|chat||tell me a joke
pt|place|Hakinza Sanctuary|onde fica hakinza
pt|place|Garmoth|garmoth onde fica
pt|enhance|Deboreka|chance de tet deboreka
pt|patch||o que mudou no patch
en|help||SOCORRO
en|hello||fala BB
pt|where|Simple Cron Meal|COMO EU CONSIGO CRON MEL?
pt|boss|Kutum|kutun quando
pt|price|Tungrad Ring|quanto vale tungard ring
pt|dropspots|Tungrad Ring|chance de dropar tungrad ring
en|recipe|Serendia Meal|what goes in serendia meal
pt|howto||como resgatar cupom
en|howto||hotspots
pt|calc||tira 35% de 2b
en|item|Vell's Heart|vell heart
en|list||carrack
pt|time||que horas são
pt|bossday|Quint|hoje tem quint?
pt|bowl|Atanis's Shining Bowl|quero fazer a bowl infinita nova dos pets. quero que me indique as receitas mais eficientes para se fazer isso.
pt|bowl|Atanis's Shining Bowl|quero fazer o novo item de comida infinita para os pets. quero que me indique a forma mais eficiente de fazer, seja gasto de silver/material ou lucro de venda no market.
en|bowl|Atanis's Shining Bowl|best recipes for crystal of flavor
en|bowl|Atanis's Shining Bowl|cheapest way to make the infinite pet feed bowl
pt|bowl|Atanis's Shining Bowl|o que cozinhar pra farmar crystal of flavor
pt|lightstone||melhor lightstone para cooking
pt|lightstone||quais lightstones usar pra mais drop
en|lightstone||best lightstone set for gathering
en|lightstone||best lightstones for AP
pt|speed||quero que analise o tick da frequência de craft dos itens de cooking e alchemy e me diga quais são os mais rápidos e que me darão mais craft/min
en|speed||how many cooking crafts per minute
pt|speed||qual o tempo de craft de alchemy
en|where|Crystal of Flavor|where do I get crystal of flavor
en|journal||which journal gives permanent agris fever?
en|journal||is the book of margahan in the permanent rewards tab?
en|journal||how do i finish page 1 of book of margahan?
en|journal||what does igor bartali's adventures give for AP?
en|journal||how much max HP does igor bartali give in total?
en|journal||does enhancement chance come from any journal?
en|journal||which journal raises max valks cry?
en|journal||which permanent journal gives inventory slots?
en|journal||which journals give weight limit?
en|journal||how much weight does deve's encyclopedia give?
en|journal||what does fughar's road to success give?
en|journal||does boss storybook calamity 2 give a permanent reward?
en|journal||what page unlocks the calamity 1 weight bonus and how?
en|journal||what are the event logs permanent rewards?
en|journal||what does herald's journal vol 2 give?
en|journal||does the junk loot bonus of book of margahan count as a percent?
en|journal||when i finish a permanent page does it leave the list?
en|journal||how do i import my adventure log from the game?
en|journal||can i undo a journal import?
en|lightstone||what does the clearing shadows lightstone set give?
en|lightstone||annihilating shadows lightstone effects?
en|lightstone||which lightstone set gives extra AP against demihumans?
en|lightstone||how many lightstone sets are in the app?
en|class||what does warrior's slash do?
en|class||what is warrior charging slash?
en|class||how many warrior class skills are listed?
en|codex||how do i mark a treasure material as owned in the codex?
en|codex|La Orzeca|what do i need for la orzeca?
en|codex|La Orzeca|la orzeca left lung drop rate in crypt of resting thoughts?
en|codex|Nouverikant|nouverikant horn drop chance best bundle?
en|bossday|Nouver|when does nouver spawn on the EU servers on monday?
en|bossday|Kutum|what time does kutum spawn on monday in eu?
en|boss||does the boss timer show times in my time zone?
en|time||how long is night in game?
en|price|Accuracy Enhancer|is accuracy enhancer on the market?
en|journal||does the daily agris fever from margahan stack?
en|journal||how many igor bartali pages give a permanent bonus?
en|codex||does the treasure codex have infinite potions?
pt|journal||qual livro da agris fever permanente?
pt|journal||o livro do igor da quanto de AP?
pt|journal||da pra importar meu diario do jogo?
pt|journal||como eu termino uma pagina do diario?
pt|journal||o diario do deve da o que de peso?
pt|journal||rulupee da enhancement chance permanente?
pt|journal||herald's journal da valks cry?
pt|journal||calamidade 2 do storybook da recompensa permanente?
pt|journal||o que da o livro do fughar?
pt|journal||qual o bonus do event log 10 anos?
pt|lightstone||quantos lightstone set tem no app
pt|lightstone||o que faz o clearing shadows?
pt|class||o slash do warrior faz oq?
pt|class||tem quantas skills do warrior?
pt|codex||como marco um item como tenho no codex de tesouros?
pt|codex|La Orzeca|o que preciso pro La Orzeca?
pt|codex|Nouverikant|nouverikant chance do chifre? o melhor pacote
pt|bossday|Nouver|nouver nasce que horas segunda na eu
pt|time||quanto dura a noite no jogo?
pt|price|Accuracy Enhancer|accuracy enhancer tem no mercado?
en|journal||igor vol 5 page 2
pt|journal||herald vol 4 pagina 3
en|journal||which adventure logs should i do first
pt|journal||quais journals dar prioridade
pt|journal||journal que da ap permanente
en|journal||permanent dp from journals
pt|journal||margahan pagina 7
en|codex|Ornette's Spirit Essence|how to get infinite hp potion
pt|codex|Odore's Spirit Essence|pocao de mana infinita
pt|journal||algum journal da dr permanente?
en|journal||does caphras's record journal give anything permanent
en|place|Olvia|where is olvia
pt|plan||cara eu tenho 3000LT, quero deixar fazendo alchemy aqui pra ir dormir. Quero fazer algo que eu consiga todos os ingredientes agora (se depender de purified water q vive em falta no market, isso eu tenho em abundancia).
pt|plan||tenho 2.500 lt, o que cozinhar afk?
en|plan||i have 3000 LT, what alchemy should i leave crafting overnight
en|plan||what should i cook while i sleep with 2000lt
pt|plan||o que deixar processando de noite com 4000 de peso
en|plan||best cooking for 1800 LT, i have plenty of wheat
en|plan|Beer|how many beers can i make with 2400 LT
pt|plan|Carrot Confit|quantos carrot confit cabem em 3000lt
pt|plan||quero deixar craftando alquimia afk
pt|buff||preciso de algo pra ganhar lt
pt|buff||me liste todos os buffs que dão LT
pt|buff||como aumentar meu peso máximo?
en|buff||how can i get more weight limit
en|buff||which buffs give LT
pt|subst||dá pra usar itens de grau maior do que as receitas para fazê-las? por exemplo, professional satisfying dinner meal exige meat pie, mas dá pra usar lean meat pie?
pt|subst||posso usar comida azul no lugar da normal na receita de seafood cron meal?
en|subst||can i use higher grade food instead of the normal one in recipes
en|subst||does a better quality elixir work as ingredient for verdure draught
pt|exact|Strong Resurrection Elixir|qual elixir recupera 15hp?
en|exact|Strong Resurrection Elixir|which elixir recovers 15 HP"""
for l in MORE.split("\n"):
    lang, kind, ent, q = l.split("|"); add(q, lang, kind, ent or None)

OUT.write_text(json.dumps(Q, ensure_ascii=False, indent=0))
from collections import Counter
print(len(Q), "questions", dict(Counter(x["kind"] for x in Q)))
