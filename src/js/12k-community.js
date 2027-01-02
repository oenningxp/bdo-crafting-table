/* ================= COMMUNITY WEBSITES (#community) =================
   The fan sites around the game, asked for on 01/01/2027. First the ones our own data leans on, then the others; 5 cards a row, room for 10.
   Each card wears the colours and the type of its site (.cw-<k> in app.css), as a homage, with the site's own logo, unchanged (public/community/, he asked for it on 01/01/2027; take one down if its owner asks).
   w: the logo already spells the name. GrumpyG has no logo here: its site uses a character from another company's game. *-sky, *-map, *-net: art of the sites' own pages behind the name.
   u: what we took from it. l: pages worth opening. s: where to support or meet them. Links checked 01/01/2027. */
const CWS=[
  {k:"gm",i:1,n:"Garmoth",d:"A toolbox for everything: market, gear planner and a grind tracker fed by thousands of players.",a:"https://garmoth.com/",u:"coupons, boss schedule, grind averages",
   l:[["Market","market"],["Gear","character/default"],["Grind spots","grind-tracker/best-grind-spots"],["Enhancing","enhancing-simulator"]],s:["Discord","https://discord.gg/zMnbhBV5rH"]},
  {k:"bl",i:1,n:"BDOLytics",d:"A fast database with drop chances, an interactive map, market history and a crafting calculator.",a:"https://bdolytics.com/en/",u:"drop chances, fishing zones, quest NPCs",
   l:[["Database","db/search"],["Market","market"],["Crafting","crafting"],["Map","map"]],s:["Discord","https://discord.gg/qg9kFkS35s"]},
  {k:"cx",w:1,n:"BDO Codex",d:"Every item, quest, NPC and skill, updated with each patch and in many languages. Players leave tips in the comments.",a:"https://bdocodex.com/us/",u:"fish of each zone, ingredient groups",
   l:[["Items","items/"],["World Map","worldmap/"],["Skills","skillbuilds/"],["Outfits","dressingroom/"]],s:["Contacts","https://bdocodex.com/us/contacts/"]},
  {k:"fd",w:1,n:"Black Desert Foundry",d:"Tansie's guides and news, going since 2015, from your first day to endgame.",a:"https://www.blackdesertfoundry.com/",u:"some recipe yields, Edania zones",
   l:[["New players","new-player-guide/"],["All guides","guide-list/"],["Map","map/"],["Recipes","all-recipes/"]],s:["Discord","https://discord.gg/pZfA7UJ"]},
  {k:"gg",n:"GrumpyG",d:"Deep life skill guides, full of tables and the small details that are easy to miss.",a:"https://grumpygreen.cricket/",u:"crafting clothes and life mastery numbers",
   l:[["Bartering","bdo-barter-sailing/"],["Workers","bdo-worker-guide-eminent/"],["Nodes","bdo-node-guide/"],["Cooking","category/black-desert-online/life-skills/cooking/"]],s:["Contact","https://grumpygreen.cricket/contact/"]},
  {k:"ch",i:1,n:"BDO Class Hub",d:"Combo guides for every class, written by players who main them, with PvE and PvP tier lists.",a:"https://bdoclasshub.com/",u:"the recommended add-ons in Classes",
   l:[["Experts","experts.html"],["PvE tiers","tierlist.html"],["PvP tiers","pvp-tierlist.html"],["Creators","creators.html"]]},
  {k:"fm",i:1,n:"BDO Fish Map",d:"The whole sea on one map: fishing zones, hotspots, harbors and barter islands, and tools to draw a route.",a:"https://bdofish.com/",u:"a reference for our fishing maps",
   l:[["Open the map",""],["Korean","kr.html"]],s:["Buy them a beer","https://www.buymeacoffee.com/bdofish"]},
  {k:"fw",n:"Fish Waypoints",d:"Flockenberger's open project that worked out where each fish lives from the game's fishing map.",a:"https://github.com/flockenberger/bdo-fish-waypoints",u:"the exact spots of each fish",
   l:[["How it was made","https://flockenberger.github.io/blog/black-desert-online-fishing-waypoints"]]},
  {k:"rt",i:1,n:"BDO Rare Treasures",d:"A Discord of treasure hunters. Years of shared notes on every piece, and company for the long grind.",a:"https://discord.gg/7rEUXta",b:"Join the Discord",u:"our treasure guides",
   t:["Infinite Potions","Compass","Map","La Orzeca"]},
  {k:"wm",i:1,n:"Workerman",d:"Plans your worker empire: which nodes pay the most silver for each contribution point, town by town.",a:"https://shrddr.github.io/workerman/",
   l:[["Plantzones","plantzones"],["Resources","resources"],["How to use","about"]],s:["Buy them a coffee","https://www.buymeacoffee.com/shrddr"]}];
function renderCom(){const A=(h,t,c)=>`<a${c?` class="${c}"`:""} href="${esc(h)}" target="_blank" rel="noopener">${esc(t)}</a>`;
  $("#view").innerHTML=`<div class="home"><h2>${CWB}</h2><p class="note lnote">Black Desert is kept alive by players who build things for other players. These are the sites we use and recommend, each in its own colors. Visit them and support their work.</p>
  <div class="cwg">${CWS.map(x=>`<article class="cwc cw-${x.k}"><h3><a href="${esc(x.a)}" target="_blank" rel="noopener"${x.w?` aria-label="${esc(x.n)}"`:""}>${x.i||x.w?`<img src="/community/${x.k}.webp" alt="" data-oe="none">`:""}${x.w?"":`<span>${esc(x.n)}</span>`}</a></h3><div class="cwb"><p>${esc(x.d)}</p><div class="cwl">${(x.l||[]).map(([t,h])=>A(/^http/.test(h)?h:x.a+h,t)).join("")}${(x.t||[]).map(t=>`<span>${esc(t)}</span>`).join("")}</div>${x.u?`<small>Helped us with: ${esc(x.u)}</small>`:""}<div class="cwf">${A(x.a,x.b||"Visit",  "cwv")}${x.s?A(x.s[1],x.s[0],"cws"):""}</div></div></article>`).join("")}</div>
  <p class="note">Fan sites, run by their own teams and not by us. Yours is missing? <a href="#suggest">Tell us about it</a>.</p></div>`}
