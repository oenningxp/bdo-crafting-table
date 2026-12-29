/* ================= DATA ================= */
/* item descriptions live in item-text.json (a fifth of the data): fetched the first time an item page needs one */
let ITEXT=null;
function needText(it){if(ITEXT||!it||!it.gid)return "";lazyJson("item-text.json").then(t=>{ITEXT=t;for(const k in DB){const x=DB[k];if(x.gid&&!x.d&&t[x.gid])x.d=t[x.gid]}const id=location.hash.slice(1);if(DB[id]&&DB[id].d)renderItem(id)}).catch(()=>{});return ""}
/* JSON files fetched once and shared; a failed load is forgotten so the next call retries */
const JSONP=new Map();
function lazyJson(url){if(!JSONP.has(url))JSONP.set(url,fetch(url).then(r=>{if(!r.ok)throw new Error(url+" "+r.status);return r.json()}).catch(e=>{JSONP.delete(url);throw e}));return JSONP.get(url)}
%%DATA%%
const PROCESSING=`
%%PROCESSING%%
`;
const CRAFT=`
%%CRAFT%%
`;
const COOKING=`
%%COOKING%%
`;
/* Generic ingredient groups (any item of the group works) */
const GENERIC={"Meat":"Meat (any)","Fish":"Fish (any)","Dried Fish":"Dried Fish (any)","Seafood":"Seafood (any)","Fruits":"Fruits (any)","Vegetables":"Vegetables (any)","Cereals":"Cereals (any)","Bird Meat":"Bird Meat (any)","Reptile Meat":"Reptile Meat (any)","Mushrooms":"Mushrooms (any)","Plants":"Plants (any)","Flour":"Flour (any)","Dough":"Dough (any)"};
const GEN_INFO={"Meat (any)":"Any red meat (Pork, Beef, Lamb, Deer…). Bird and reptile meat don't work","Fish (any)":"Any green-grade fresh fish","Dried Fish (any)":"Dried fish","Seafood (any)":"Any seafood (Squid, Cuttlefish, Crab, Octopus…)","Fruits (any)":"Apple, Strawberry, Grape, Banana, Cherry, Pear or Pineapple","Vegetables (any)":"Cabbage, Paprika, Pumpkin, Olive or Tomato","Cereals (any)":"Wheat, Barley, Corn, Potato or Sweet Potato","Bird Meat (any)":"Any bird meat (Chicken, Flamingo, Kuku Bird)","Reptile Meat (any)":"Any reptile meat (Lizard, Worm, Dinosaur, Waragon, Cheetah Dragon)","Mushrooms (any)":"Any mushroom of the group","Plants (any)":"Rose, Sunflower or Tulip","Flour (any)":"Wheat, Barley, Corn, Potato or Sweet Potato Flour","Dough (any)":"Wheat, Barley, Corn, Potato or Sweet Potato Dough","Plywood (any)":"Any plywood (Ash, Pine, Maple…)","Coral (any)":"Any coral (Red, Blue, Golden, Green, White)"};

/* What can really replace what in Cooking and Alchemy. Every group is a BDO Codex item group; the first member is the one the game's own
   recipes name, the one that counts least, so the same amount of any other member works too. A member that counts less is left out
   (Lion Blood, white fish). A group is used only where our checked recipe list says "any …" AND the game names that first member
   (04-game-data.js): Meat Pie takes any of the five doughs, Citron Tea or Ghormeh Sabzi's Yak Meat take nothing else.
   Never in a group: Rice, Teff and Freekeh (grain, flour, dough), Napa Cabbage, Radish, Citron, Fig, Date Palm, Coconut, Pistachio. */
const GROUPS={"Cereals (any)":["any grain",["Wheat","Barley","Corn","Potato","Sweet Potato"]],
  "Flour (any)":["any flour",["Wheat Flour","Barley Flour","Corn Flour","Potato Flour","Sweet Potato Flour"]],
  "Dough (any)":["any dough",["Wheat Dough","Barley Dough","Corn Dough","Potato Dough","Sweet Potato Dough"]],
  "Vegetables (any)":["any vegetable",["Cabbage","Paprika","Pumpkin","Olive","Tomato"]],
  "Fruits (any)":["any fruit",["Apple","Strawberry","Grape","Banana","Cherry","Pear","Pineapple"]],
  "Plants (any)":["any flower",["Rose","Sunflower","Tulip"]],
  "Mushrooms (any)":["any mushroom",["Fortune Teller Mushroom","Arrow Mushroom","Tiger Mushroom","Dwarf Mushroom","Cloud Mushroom","Sky Mushroom","Ghost Mushroom","Fog Mushroom","Hump Mushroom","Bluffer Mushroom","Amanita Mushroom","Ancient Mushroom","Emperor Mushroom","Truffle Mushroom"]],
  "Meat (any)":["any red meat",["Pork","Beef","Lamb Meat","Deer Meat","Fox Meat","Raccoon Meat","Weasel Meat","Bear Meat","Wolf Meat","Gazelle Meat","Rhino Meat","Goat Meat","Rabbit Meat","Sea Lion Meat","Rock Elephant Meat"]],
  "Bird Meat (any)":["any bird meat",["Chicken Meat","Flamingo Meat","Kuku Bird Meat","Bird Meat"]],
  "Reptile Meat (any)":["any reptile meat",["Lizard Meat","Worm Meat","Dinosaur Meat","Waragon Meat","Cheetah Dragon Meat"]],
  "Seafood (any)":["any seafood",["Squid","Cuttlefish","Terrapin","Jellyfish","Crawfish","Crab","Octopus","Starfish","Shellfish","Seahorse"]],
  "Blood Group 1":["any blood of group 1",["Wolf Blood","Flamingo Blood","Rhino Blood","Cheetah Dragon Blood"]],
  "Blood Group 2":["any blood of group 2",["Pig Blood","Deer Blood","Sheep Blood","Waragon Blood","Ox Blood","Llama Blood","Goat Blood"]],
  "Blood Group 3":["any blood of group 3",["Fox Blood","Weasel Blood","Raccoon Blood","Scorpion Blood","Marmot Blood","Monkey Blood"]],
  "Blood Group 4":["any blood of group 4",["Bear Blood","Troll Blood","Ogre Blood","Dinosaur Blood","Yak Blood"]],
  "Blood Group 5":["any blood of group 5",["Lizard Blood","Worm Blood","Bat Blood","Kuku Bird Blood","Cobra Blood"]],
  "Fish (any)":["any green fresh fish",null]};
let GROUP_PICK={};
function applyGroups(){const G=window.GMEM||{};for(const id in BASE)(BASE[id].r||[]).forEach(r=>r.i.forEach(x=>{if(!x.grp)return;
  const all=[x.def,...G[x.grp].mem.filter(m=>m!==x.def)],pick=GROUP_PICK[x.grp];const cur=pick&&all.includes(pick)?pick:x.def;x[0]=cur;x[2]=all.filter(m=>m!==cur)}))}
