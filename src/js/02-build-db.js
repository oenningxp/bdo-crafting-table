/* ================= BUILD DATABASE ================= */
const GID2={}; /* game item id → page id */
const slug=s=>String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/['’]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"item";
const BASE={};
function addItem(n){const id=slug(n);if(!BASE[id])BASE[id]={n,c:"Material",s:"g",ob:[]};return id}
const SK_ALC="Alchemy",SK_PRO="Processing",SK_COOK="Cooking",SK_CRAFT="Craft House";
function parse(txt,sk,proc){
  txt.trim().split("\n").forEach(line=>{
    if(!line.trim())return;
    const [name,cat,lv,exp,ing,out]=line.split("|").map(s=>s.trim());
    const id=addItem(name);const it=BASE[id];it.c=cat;it.s="v";
    const inputs=ing.split(";").map(p=>{p=p.trim();const m=p.match(/^(\d+)\s+(.+)$/);const names=m[2].split("/").map(s=>{s=s.trim();return sk===SK_COOK&&GENERIC[s]?GENERIC[s]:s});const ids=names.map(addItem);return ids.length>1?[ids[0],+m[1],ids.slice(1)]:[ids[0],+m[1]]});
    const craft=sk===SK_CRAFT;
    const t=proc?"Processing — "+lv:craft?"Craft House — "+lv:sk===SK_COOK?"Cooking (Cooking Utensil in a residence)":"Alchemy (Alchemy Tool in a residence)";
    (it.r??=[]).push({sk:proc?SK_PRO:sk,t,lv:proc||craft?"":lv,pt:proc||craft?lv:"",exp:exp?+exp:0,i:inputs,o:out?+out:1});
  });
}
parse(RECIPES,SK_ALC,false);parse(EXTRA,SK_ALC,true);parse(COOKING,SK_COOK,false);parse(PROCESSING,SK_PRO,true);parse(CRAFT,SK_CRAFT,false);
for(const [n,inf] of Object.entries(INFO)){const id=addItem(n);const it=BASE[id];
  if(inf.fx)it.fx=inf.fx;if(inf.note)it.note=inf.note;if(inf.ed)it.ed=1;if(inf.a)it.a=inf.a;if(inf.ob)it.ob=inf.ob;if(inf.s)it.s=inf.s;
  if(inf.by&&it.r)it.r.forEach(r=>{if(r.sk!==SK_PRO)r.by=inf.by.map(addItem)})}
const CAT_FIX={"Trace of Nature":"Essence","Fruit of Nature":"Crop","Great Ocean Oil":"Oil","Bloody Tree Knot":"Wood","Old Tree Bark":"Wood","Red Tree Lump":"Wood","Monk's Branch":"Wood","Dead Tree Essence":"Sap","Caphras Essence":"Essence","Rusalka's Coral":"Gem","Coral Crystal":"Gem","Shining Powder":"Powder","Black Stone Powder":"Powder","Delotia Powder":"Powder","Blue Whale Tendon":"Meat & Animal","Fugitive Khalk's Skin":"Meat & Animal","Spellbound Catalyst":"Reagent","Ibellab's Essence":"Essence","Magical Shard":"Ore & Shard","Sharp Black Crystal Shard":"Ore & Shard","Black Gem Fragment":"Ore & Shard","Bottle of River Water":"Water","Salt":"Vendor Ingredient","Sugar":"Vendor Ingredient","Delotia":"Crop","Vitality Tonic":"Potion","Gemstones":"Ingredient Group"};
for(const [n,c] of Object.entries(CAT_FIX)){const id=slug(n);if(BASE[id]&&!BASE[id].r)BASE[id].c=c}
for(const id in BASE){const it=BASE[id];if(!it.r&&it.c==="Material"&&/(Crystal|Shard|Fragment|Stone)$/.test(it.n)&&!/^Magic/.test(it.n))it.c=/Shard|Fragment/.test(it.n)?"Ore & Shard":"Crystal"}
for(const [n,txt] of Object.entries(GEN_INFO)){const id=slug(n);if(BASE[id]){BASE[id].ob=[txt];BASE[id].c="Ingredient Group";BASE[id].s="v"}}
const HERBS=["Silver Azalea","Sunrise Herb","Fire Flake Flower","Dry Mane Grass","Silk Honey Grass","Wild Grass","Spirit's Leaf","Everlasting Herb","Violet Flower","Sky Blue Flower"];
const GEMS=["Ruby","Topaz","Emerald","Sapphire","Diamond","Polished Opal"];
const CROPS=["Wheat","Barley","Corn","Potato","Sweet Potato","Rice","Teff","Freekeh","Sorghum","Paprika","Pumpkin","Tomato","Onion","Garlic","Cabbage","Napa Cabbage","Radish","Hot Pepper","Olive","Strawberry","Grape","Apple","Banana","Pineapple","Cherry","Pear","Citron","Fig","Date Palm","Coconut","Pistachio","Nutmeg","Cinnamon","Star Anise","Aloe","Mesima","Red Bean","Soybean","Mungbean","Buckwheat","Ginkgo","Jujube","Perilla","Bracken","Goosefoot Leaf","Chanterelle","Bean Sprouts","Special Carrot","High-Quality Carrot","Delotia","Rainbow Button Mushroom"];
const VENDOR=["Salt","Sugar","Base Sauce","Cooking Wine","Deep Frying Oil","Leavening Agent","Olive Oil","Pepper","Mineral Water","Spring Water","Cooking Honey","Raw Sugar","Lump of Raw Sugar","Corn Oil","Perilla Oil","Soy Sauce","Red Pepper Powder","Matsul","Vinegar"];
const ANIMAL=["Pork","Chicken Meat","Lion Meat","Llama Meat","Yak Meat","Marmot Meat","Snake Meat","Scorpion Meat","Gazelle Hind Leg","Blue Whale Meat","Egg","Milk","Ground Bird Meat","Fragrant Jerky"];
const SEA=["Lobster","Oyster","Shrimp","Dried Pearl Oyster Flesh"];
function rule(n){
  if(/Blood$/.test(n))return[["Hunting + Butchering animals","Central Market"],"Gathering"];
  if(/Timber$|^Log$/.test(n))return[["Lumbering (Axe)","Lumbering worker nodes","Central Market"],"Gathering"];
  if(/ Ore$|^Coal$|^Rough Stone$|^Mythril$/.test(n))return[["Mining (Pickaxe)","Mining worker nodes","Central Market"],"Gathering"];
  if(/^Rough /.test(n))return[["Mining","Worker nodes","Central Market"],"Gathering"];
  if(/(Hide|Skin)$/.test(n))return[["Tanning (Tanning Knife) on hunted animals","Central Market"],"Gathering"];
  if(/(Plume|Feather)$/.test(n))return[["Tanning birds (Tanning Knife)","Central Market"],"Gathering"];
  if(/^(Bottle of|Bag of) /.test(n))return[["Fill an Empty Bottle / bag at the matching water source"],"Gathering"];
  if(/ Meat$|^Pork$|^Beef$/.test(n))return[["Butchering (Butcher Knife) on hunted animals","Worker nodes","Central Market"],"Gathering"];
  if(["Flax","Cotton","Fleece","Silkworm Cocoon","Wild Beehive","Raw Sugar"].includes(n))return[["Gathering","Worker nodes","Central Market"],"Gathering"];
  if(/Sap$/.test(n))return[["Fluid Collecting with a Tap on the matching tree","Worker nodes","Central Market"],"Gathering"];
  if(/Mushroom$|Amanita$|Dictyophora$/.test(n))return[["Gathering","Worker nodes","Central Market"],"Gathering"];
  if(HERBS.includes(n))return[["Gathering herbs","Farming","Central Market"],"Gathering"];
  if(/^Melted .+ Shard$/.test(n))return[["Heating the matching ore (Processing)","Central Market"],"Processing"];
  if(/^(Mud|Translucent|Black|Blue|Violet|Red|Green) Crystal$/.test(n))return[["Mining","Central Market"],"Gathering"];
  if(GEMS.includes(n))return[["Mining / worker nodes","Central Market"],"Gathering"];
  if(/^Magic Crystal of /.test(n))return[["Monster drops","Central Market"],null];
  if(/Potion \((Small|Medium)\)$/.test(n))return[["General store / Central Market"],null];
  if(CROPS.includes(n))return[["Farming","Worker nodes (farms)","Vendors / Central Market"],"Nodes"];
  if(VENDOR.includes(n))return[["Cooking ingredient vendor","Central Market"],null];
  if(ANIMAL.includes(n))return[["Butchering / Chicken & Cow farms (worker nodes)","Central Market"],"Gathering"];
  if(SEA.includes(n))return[["Fishing / sea gathering","Central Market"],"Fishing"];
  return null;
}
for(const id in BASE){const it=BASE[id];
  if(!it.r&&!it.ob.length){const r=rule(it.n);if(r){it.ob=r[0];it.rule=true;if(r[1])it.tab=r[1]}}
  if(!it.r&&it.c==="Material"){const n=it.n;it.c=/Blood$/.test(n)?"Blood":/Sap$/.test(n)?"Sap":/Mushroom$|Amanita$|Dictyophora$/.test(n)?"Mushroom":HERBS.includes(n)?"Herb":/Shard$/.test(n)?"Ore & Shard":/Timber$|^Log$/.test(n)?"Wood":/ Ore$|^Coal$|^Rough Stone$|^Mythril$|^Rough /.test(n)?"Ore":/(Hide|Skin)$/.test(n)?"Hide & Leather":/(Plume|Feather)$/.test(n)?"Feather":/ Meat$|^Pork$|^Beef$/.test(n)?"Meat & Animal":/^(Bottle of|Bag of) /.test(n)?"Water":/Crystal$/.test(n)&&!/^Magic/.test(n)?"Crystal":GEMS.includes(n)?"Gem":/^Magic Crystal/.test(n)?"Magic Crystal (base)":/^Powder of/.test(n)?"Powder":/Water$/.test(n)?"Water":CROPS.includes(n)?"Crop":VENDOR.includes(n)?"Vendor Ingredient":ANIMAL.includes(n)?"Meat & Animal":SEA.includes(n)?"Seafood":"Material"}
  setTabs(it);
}
function setTabs(it){
  it.tabs=new Set((it.r||[]).map(r=>r.sk));
  if(it.tab)it.tabs.add(it.tab);
  const x=it.gm;
  if(x){if(x.gf&&x.gf.length)it.tabs.add("Gathering");if(it.nodes&&it.nodes.length)it.tabs.add("Nodes");if(x.c==="Fish"||it.fish||/^Fish/.test(x.ms||""))it.tabs.add("Fishing")}
  if(it.vd&&it.vd.length)it.tabs.add("Vendors");
  if(/^(Thin Harpoon|Thick Harpoon|Ash Tree Float|Maple Float|Manos Fisher's Clothes|Manos Fishing Chair|Silver Embroidered Fisher's Clothes|Ship License: (Fishing Boat|Srulk's Humble Fishing Boat))$/.test(it.n))it.tabs.add("Fishing"); /* fishing gear that other skills make */
  if(it.bt||it.bg)it.tabs.add("Barter");
  if(!x)(it.ob||[]).forEach(o=>{if(/Gathering|Lumbering|Fluid Collecting|Mining|Butchering|Excavation/i.test(o))it.tabs.add("Gathering");if(/node/i.test(o))it.tabs.add("Nodes");if(/Fishing/i.test(o))it.tabs.add("Fishing");if(/Heating|Filtering|Processing/i.test(o))it.tabs.add("Processing")});
}
/* estimated grade from required level (border colour) */
const LVG={Beginner:0,Apprentice:1,Skilled:2,Professional:3,Artisan:4,Master:4,Guru:4};
for(const id in BASE){const it=BASE[id];const rs=(it.r||[]).filter(r=>r.lv);if(rs.length){it.gr=Math.min(...rs.map(r=>LVG[r.lv.split(" ")[0]]??0))}else it.gr=0}
const GR_FIX={"Strong Elixir of Edania":2,"Perfume of Envy":3,"Perfume of Tenacity":3,"Immortal: Perfume of Envy":3,"Immortal: Perfume of Tenacity":3,"Prime Perfume of Courage":3,"Shining Powder":1,"Trace of Nature":1,"Great Ocean Oil":2,"Fruit of Nature":1,"Essence of Nature":2,"Caphras Essence":2,"Rusalka's Coral":2,"[Party] Harmony Draught - Edania":3,"Harmony Draught":2};
for(const [n,g] of Object.entries(GR_FIX)){const id=slug(n);if(BASE[id])BASE[id].gr=g}

