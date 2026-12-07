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
const GEN_INFO={"Meat (any)":"Any meat of the matching group (e.g. Pork, Beef, Chicken)","Fish (any)":"Any fresh fish","Dried Fish (any)":"Any dried fish (1 fresh = 2 dried)","Seafood (any)":"Any seafood (Clam, Starfish, Hermit Crab…)","Fruits (any)":"Any fruit (Strawberry is the cheapest)","Vegetables (any)":"Any vegetable (Paprika works for all)","Cereals (any)":"Any grain (Wheat, Barley, Corn, Potato, Sweet Potato)","Bird Meat (any)":"Any bird meat","Reptile Meat (any)":"Any reptile meat","Mushrooms (any)":"Any edible mushroom","Plants (any)":"Any herb/plant","Flour (any)":"Any flour (Wheat, Barley, Corn, Potato, Sweet Potato)","Dough (any)":"Any dough","Plywood (any)":"Any plywood (Ash, Pine, Maple…)","Coral (any)":"Any coral (Red, Blue, Golden, Green, White)"};

/* real items behind each "any …" ingredient; the first one found is the default pick */
const GROUPS={"Cereals (any)":["any grain",["Wheat","Barley","Corn","Potato","Sweet Potato","Rice","Teff","Freekeh"]],
  "Flour (any)":["any flour",["Wheat Flour","Barley Flour","Corn Flour","Potato Flour","Sweet Potato Flour","Rice Flour","Teff Flour","Freekeh Flour"]],
  "Dough (any)":["any dough",["Wheat Dough","Barley Dough","Corn Dough","Potato Dough","Sweet Potato Dough","Rice Dough","Teff Flour Dough","Freekeh Flour Dough"]],
  "Vegetables (any)":["any vegetable",["Paprika","Pumpkin","Cabbage","Olive","Tomato","Napa Cabbage","Radish"]],
  "Fruits (any)":["any fruit",["Strawberry","Grape","Apple","Citron","Wild Berry","Persimmon","Fig","Date Palm","Pistachio","Coconut"]],
  "Meat (any)":["any meat",["Pork","Beef","Lamb Meat","Deer Meat","Fox Meat","Raccoon Meat","Weasel Meat","Bear Meat","Wolf Meat","Cheetah Dragon Meat","Gazelle Meat","Yak Meat","Marmot Meat","Llama Meat","Lion Meat","Tiger Meat"]],
  "Bird Meat (any)":["any bird meat",["Chicken Meat","Flamingo Meat","Kuku Bird Meat","Waragon Meat","Bird Meat","Ground Bird Meat"]],
  "Reptile Meat (any)":["any reptile meat",["Lizard Meat","Rhino Meat","Worm Meat","Snake Meat","Scorpion Meat","Crocodile Meat","Dinosaur Meat"]],
  "Seafood (any)":["any seafood",["Starfish","Oyster","Shrimp","Clam","Hermit Crab","Sea Urchin","Sea Cucumber"]],
  /* alchemy bloods: the game treats each group as one ingredient (grumpygreen.cricket alchemy substitutions, bdocodex item groups) */
  "Blood Group 1":["any blood of group 1",["Wolf Blood","Flamingo Blood","Rhino Blood","Cheetah Dragon Blood"]],
  "Blood Group 2":["any blood of group 2",["Deer Blood","Sheep Blood","Pig Blood","Waragon Blood","Ox Blood","Llama Blood","Goat Blood"]],
  "Blood Group 3":["any blood of group 3",["Weasel Blood","Fox Blood","Raccoon Blood","Scorpion Blood","Marmot Blood"]],
  "Blood Group 4":["any blood of group 4",["Troll Blood","Bear Blood","Ogre Blood","Dinosaur Blood","Yak Blood","Lion Blood"]],
  "Blood Group 5":["any blood of group 5",["Worm Blood","Lizard Blood","Bat Blood","Kuku Bird Blood","Cobra Blood"]],
  "Dried Fish (any)":["any dried fish",null],"Fish (any)":["any fresh fish",null]};
let GROUP_PICK={};
function applyGroups(){const G=window.GMEM||{};for(const id in BASE)(BASE[id].r||[]).forEach(r=>r.i.forEach(x=>{if(!x.grp)return;
  const all=[x.def,...G[x.grp].mem.filter(m=>m!==x.def)],pick=GROUP_PICK[x.grp];const cur=pick&&all.includes(pick)?pick:x.def;x[0]=cur;x[2]=all.filter(m=>m!==cur)}))}
