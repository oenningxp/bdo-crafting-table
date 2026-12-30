// BDO Crafting Table connector for Claude: an MCP server at https://bdocraft.com/mcp (Streamable HTTP, stateless, no login).
// Read-only and public: it answers from public/mcp-data (tools/dump_mcp.mjs), the EU market prices and the news the site already shows.
// Nothing about who asks is stored. Speaks the 2026-07-28 revision (no handshake) and the earlier ones that start with "initialize".
const MODERN = ["2026-07-28"], LEGACY = ["2025-11-25", "2025-06-18", "2025-03-26"], SITE = "https://bdocraft.com/";
const INFO = { name: "bdo-crafting-table", title: "BDO Crafting Table", version: "1.0.0", websiteUrl: SITE, icons: [{ src: SITE + "icon-192.png", mimeType: "image/png", sizes: ["192x192"] }] };
const HELP = `BDO Crafting Table: data for the PC game Black Desert Online (NA/EU client, EU Central Market prices).
Use these tools for anything about recipes, materials, prices, craft profit, grindspots, drops, bosses, worker nodes, food and elixir effects, events and coupons, instead of answering from memory: the game changes every week.
Item names are the game's English names, whatever language the player writes in; if a name is not found, use search_items and pick the closest one. Answer in the player's language and keep item names in English.
Silver figures: selling on the Central Market keeps 84.5% of the price with a Value Pack and 65% without one. If a tool has no data for something, say so instead of guessing. Items carry a url: link the ones you mention most.`;
const RO = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const S = (d, x = {}) => ({ type: "string", description: d, ...x }), I = (d, a, b) => ({ type: "integer", description: d, minimum: a, maximum: b });
const tool = (name, title, description, properties, required = []) => ({ name, title, description, inputSchema: { type: "object", properties, required, additionalProperties: false }, annotations: { title, ...RO } });
export const TOOLS = [
  tool("search_items", "Search items", "Finds Black Desert Online items by (part of) their English name; tolerates small typos. Returns exact names with category, whether they can be crafted, and the EU market price.", { query: S("Item name or part of it, in English"), limit: I("How many results (default 10)", 1, 30) }, ["query"]),
  tool("get_item", "Item details", "Everything known about one item: recipes with materials and prices, market price and stock, NPC vendors, effects and duration (food, elixirs), where it drops and how often, worker nodes, fishing spots, what it is used in.", { item: S("Exact or approximate English item name") }, ["item"]),
  tool("craft_plan", "Materials, cost and profit", "For a quantity of one craftable item: materials needed, number of crafts, cost at current EU prices and net profit. Works out one crafting step; materials marked craftable can be planned with another call.", { item: S("English item name"), quantity: I("How many to make (default 1)", 1, 10000000), value_pack: { type: "boolean", description: "Whether the player has a Value Pack (default true)" } }, ["item"]),
  tool("most_profitable", "Most profitable crafts", "Ranks what gives the most profit or EXP right now for Cooking, Alchemy or Processing, at current EU prices, buying the direct materials.", { skill: S("Life skill", { enum: ["Cooking", "Alchemy", "Processing"] }), sort: S("Rank by profit per craft or by EXP per craft (default profit)", { enum: ["profit", "exp"] }), max_level: S("Highest recipe level the player can make, e.g. 'Skilled 5' or 'Master 1' (optional)"), value_pack: { type: "boolean", description: "Default true" }, limit: I("Default 10", 1, 30) }, ["skill"]),
  tool("find_grindspots", "Find grindspots", "Lists grindspots by silver per hour (community averages with the usual +100% drop buffs, at current prices). Filter by the player's AP, region, or an item to farm (then sorted by how many drop per hour).", { ap: I("Player's AP: only spots whose recommended AP is at or below it", 0, 5000), region: S("Region, e.g. Valencia, Kamasylvia, Outer Edania"), drops_item: S("English name of an item to farm"), limit: I("Default 8", 1, 30) }),
  tool("get_grindspot", "Grindspot details", "One grindspot: recommended AP and DP, AP cap, silver per hour and every drop with its amount per hour.", { name: S("Grindspot name, e.g. 'Gavinya Coastal Cliff' or '[Dehkia] Ash Forest'") }, ["name"]),
  tool("boss_schedule", "World boss schedule", "Next world boss spawns on the EU servers, including event bosses. Also gives the in-game time and the next daily and weekly resets.", { boss: S("Only this boss (optional)"), hours: I("How far ahead to look (default 24)", 1, 168), time_zone: S("IANA time zone for the times, e.g. America/Sao_Paulo (default Europe/Berlin)") }),
  tool("best_consumables", "Best food, elixirs, draughts", "Ranks food, elixirs, draughts or perfumes by one effect, e.g. AP, accuracy, damage reduction, life EXP, movement speed, weight limit.", { effect: S("Words from the effect, e.g. 'AP', 'Accuracy', 'Life EXP', 'Weight Limit', 'Fishing Speed'"), kind: S("Only this kind (optional)", { enum: ["food", "elixir", "draught", "perfume"] }), amount: I("Only items whose effect has exactly this number, e.g. 15 for 'recovers 15 HP'", 1, 100000), limit: I("Default 8", 1, 20) }, ["effect"]),
  tool("find_nodes", "Worker nodes", "Worker nodes that produce an item (cheapest and closest first), or what one node or town gives, costs in contribution points and connects to.", { item: S("English item name"), node: S("Node or town name") }),
  tool("events_and_coupons", "Events, coupons, patch notes", "Events running now on NA/EU with their end, active coupon codes with rewards, and the latest patch notes and Pearl Shop update.", {}),
];

// ---- data files (kept in memory while this Worker instance lives)
const MEM = new Map();
export const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
export const slug = (n) => n.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const shard = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h % 200; };
async function file(C, name, text) {
  if (MEM.has(name)) return MEM.get(name);
  const get = () => C.env.ASSETS.fetch(new Request(new URL("/mcp-data/" + name, C.url)));
  let r = await get().catch(() => null); if (!r || !r.ok) { await new Promise((z) => setTimeout(z, 150)); r = await get(); } // a read can fail once, e.g. right after a deploy
  if (!r.ok) throw new Error("data file missing: " + name);
  const d = text ? await r.text() : await r.json();
  if (MEM.size > 60) MEM.delete([...MEM.keys()].find((k) => k[0] === "i" && k !== "index.txt"));
  MEM.set(name, d); return d;
}
let PR = null, PRt = 0;
async function prices(C) { if (PR && Date.now() - PRt < 300000) return PR; try { const d = await (await C.prices()).json(); PR = d.p || {}; PRt = Date.now(); } catch { PR ||= {}; } return PR; }
function lev(a, b, max) { if (Math.abs(a.length - b.length) > max) return 9; let d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; }
const nearWord = (y, words) => { const mx = y.length > 5 ? 2 : 1; let b = null, bd = 9; for (const t of words) { if (t[0] !== y[0] || Math.abs(t.length - y.length) > mx) continue; const d = lev(y, t, mx); if (d < bd) { bd = d; b = t; } } return bd <= mx ? b : null; };
function rank(L, query, key) { // a short list: exact, starts with, contains, all words
  const q = norm(query), w = q.split(" "), out = []; if (!q) return [];
  for (const x of L) { const n = key(x); let s = n === q ? 100 : n.startsWith(q) ? 80 : n.includes(q) ? 65 : 0; if (!s && w.every((y) => n.includes(y))) s = 50; if (s) out.push([x, s - n.length / 100]); }
  if (!out.length) { const words = [...new Set(L.flatMap((x) => key(x).split(" ")))], f = w.map((y) => (words.includes(y) ? y : nearWord(y, words))); if (f.every(Boolean) && f.join(" ") !== q) return rank(L, f.join(" "), key); }
  return out.sort((a, b) => b[1] - a[1]).map((x) => x[0]);
}
/* the item index is searched as one text, line by line only where something matches: splitting 9000 lines would use up the CPU time of a free Worker.
   line = normalized name, name, page (blank when it is the name's slug), game id, category, craftable */
async function items(C, query, max = 40) {
  const T = await file(C, "index.txt", true), q = norm(query); if (!q) return [];
  const line = (at) => { const a = T.lastIndexOf("\n", at) + 1, [n, name, k, g, c, r] = T.slice(a, T.indexOf("\n", at)).split("\t"); return { a, q: n, n: name, k: k || slug(name), g: +g, c, r: !!r }; };
  const look = (q) => { const w = q.split(" ").map((x) => (x.length > 3 ? x.replace(/s$/, "") : x)), long = w.reduce((a, b) => (b.length > a.length ? b : a)), seen = new Map();
    for (let i = T.indexOf(long), n = 0; i >= 0 && n < 4000; i = T.indexOf(long, i + 1), n++) { const a = T.lastIndexOf("\n", i) + 1; if (seen.has(a)) continue; const e = T.indexOf("\t", a); if (i >= e) { seen.set(a, 0); continue; } const n0 = T.slice(a, e); if (!w.every((y) => n0.includes(y))) { seen.set(a, 0); continue; }
      seen.set(a, (n0 === q ? 100 : n0.startsWith(q) ? 80 : n0.includes(q) ? 65 : 50) - n0.length / 100); }
    return [...seen].filter((x) => x[1]).sort((x, y) => y[1] - x[1]).slice(0, max).map((x) => line(x[0])); };
  let L = look(q); if (L.length) return L;
  const words = (await file(C, "words.txt", true)).split(" "), has = new Set(words), f = q.split(" ").map((y) => (has.has(y) || y.length < 3 ? y : nearWord(y, words)));
  L = f.every(Boolean) && f.join(" ") !== q ? look(f.join(" ")) : []; return L;
}
class Miss extends Error {}
async function findItem(C, q, want) {
  const L = await items(C, q), x = (want && norm(L[0]?.n || "") !== norm(q) && L.find(want)) || L[0];
  if (!x) throw new Miss(`No item called "${q}". Names are in English; try search_items with one or two words.`);
  const it = (await file(C, `i${shard(x.k)}.json`))[x.k]; if (!it) throw new Miss(`No data for "${x.n}".`);
  return { it, others: norm(x.n) === norm(q) ? [] : L.filter((y) => y !== x).slice(0, 4).map((y) => y.n) };
}
const url = (k) => SITE + "#" + k, R0 = (n) => Math.round(n);
const market = (P, g) => { const x = P[g]; return x && x[0] ? { price: x[0], stock: x[1] } : null; };
const cheap = (P, m) => { const x = market(P, m.g), a = [x && x.price, m.v].filter(Boolean); return a.length ? Math.min(...a) : null; };
const recipe = (P, r) => ({ skill: r.sk, method: r.pt || undefined, level: r.lv || undefined, exp_per_craft: r.exp || undefined, average_output_per_craft: r.out, materials: r.m.map((m) => ({ item: m.n, quantity: m.q, unit_price: cheap(P, m), sold_by_npc_for: m.v || undefined, craftable: m.c ? true : undefined, can_be_replaced_by: m.alt.length ? m.alt : undefined })) });
const LV = ["beginner", "apprentice", "skilled", "professional", "artisan", "master", "guru"];
const lvl = (s) => { const m = /([a-z]+)\s*(\d+)?/i.exec(s || ""), i = m ? LV.indexOf(m[1].toLowerCase()) : -1; return i < 0 ? 0 : i * 10 + (+m[2] || 1); };
const BUFF = 2; // +100% Item Drop Rate and +100% drop amount, what the site counts by default
const silver = (P, s) => BUFF * s.d.reduce((a, d) => a + d[2] * ((!d[3] && P[d[1]] && P[d[1]][0]) || d[4]), 0);

// ---- times (EU: minutes from Monday 00:00, Berlin time)
const FMT = new Map(), fmt = (tz, k, o) => { const id = k + tz; if (!FMT.has(id)) { if (FMT.size > 40) FMT.clear(); FMT.set(id, new Intl.DateTimeFormat("en-GB", { timeZone: tz, hourCycle: "h23", ...o })); } return FMT.get(id); }; // formatters are slow to make
const tzParts = (t, tz) => Object.fromEntries(fmt(tz, "p", { year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(new Date(t)).map((x) => [x.type, +x.value]));
const offset = (t) => { const p = tzParts(t, "Europe/Berlin"); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - t; };
const when = (t, tz) => fmt(tz, "w", { weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(t));
const left = (ms) => { const m = Math.max(0, Math.round(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return (d ? d + "d " : "") + (h ? h + "h " : "") + (m % 60) + "m"; };

// → [[time, [bosses]]…] in order, between two moments (also used by push.js)
export function spawns(B, from, end) {
  const p = tzParts(from, "Europe/Berlin"), by = new Map();
  for (let o = -1; o <= Math.min(9, Math.ceil((end - from) / 864e5) + 1); o++) { const D0 = Date.UTC(p.year, p.month - 1, p.day + o), o1 = offset(D0 - 36e5), o2 = offset(D0 + 6 * 36e5), wd = (new Date(D0).getUTCDay() + 6) % 7;
    for (const b of B) for (const m of b.day || b.s.filter((x) => Math.floor(x / 1440) === wd).map((x) => x % 1440)) { const t = D0 + m * 6e4 - (m < 180 ? o1 : o2); if (t < from || t > end || (b.to && (t >= b.to || t < b.from))) continue; by.has(t) ? by.get(t).push(b) : by.set(t, [b]); } }
  return [...by].sort((x, y) => x[0] - y[0]);
}

const RUN = {
  async search_items(C, a) { const L = (await items(C, a.query)).slice(0, a.limit || 10), P = await prices(C); return { results: L.map((x) => ({ name: x.n, category: x.c || undefined, craftable: x.r || undefined, market_price: market(P, x.g)?.price, url: url(x.k) })), note: L.length ? undefined : "Nothing found. Names are in English, as in the game." }; },
  async get_item(C, a) {
    const { it, others } = await findItem(C, a.item), P = await prices(C), up = [];
    // upgrades: what this item turns into that keeps its name (Vell's Heart → Resplendent Vell's Heart)
    for (const n of it.used.filter((n) => n !== it.n && n.endsWith(it.n)).slice(0, 5)) { const u = await findItem(C, n).then((x) => x.it, () => null), r = u && u.n === n && u.r[0]; if (r) up.push({ name: n, url: url(u.id), craft: [r.sk, r.pt].filter(Boolean).join(", "), materials: r.m.map((x) => `${x.q}x ${x.n}`), effects: (/Effects:\n((?:(?![-※])[^\n]+\n?)+)/.exec(u.t || "") || [])[1]?.trim().split("\n") }); }
    return { name: it.n, upgrades_into: up.length ? up : undefined, grade: it.gr, category: it.c || undefined, url: url(it.id), market_eu: market(P, it.g) || "not sold on the Central Market, or no price right now", npc_sells_for: it.v || undefined, npc_buys_for: it.sv || undefined, npc_vendors: it.npc.length ? it.npc : undefined, recipes: it.r.length ? it.r.map((r) => recipe(P, r)) : undefined,
      game_text: it.t || undefined, how_to_get: it.ob.length ? it.ob : undefined, drops_per_hour_with_100pct_drop_rate_buff: it.dr.length ? it.dr.map(([n, r]) => ({ grindspot: n, per_hour: +(r * BUFF).toPrecision(3) })) : undefined, worker_nodes: it.nd.length ? it.nd.map((n) => ({ node: n.n, contribution_points: n.cp, nearest_town: n.town })) : undefined, fishing_near: it.fish.length ? it.fish : undefined, barter: it.bt ? true : undefined,
      used_in: it.usedN ? { total: it.usedN, items: it.used } : undefined, other_matches: others.length ? others : undefined };
  },
  async craft_plan(C, a) {
    const { it, others } = await findItem(C, a.item, (x) => x.r), P = await prices(C), r = it.r[0], n = a.quantity || 1; if (!r) throw new Miss(`${it.n} has no recipe. Use get_item to see how to get it.`);
    const crafts = Math.ceil(n / r.out - 1e-9), keep = a.value_pack === false ? .65 : .845, m = r.m.map((x) => { const u = cheap(P, x); return { item: x.n, quantity: x.q * crafts, unit_price: u, total: u == null ? null : u * x.q * crafts, craftable: x.c ? true : undefined, can_be_replaced_by: x.alt.length ? x.alt : undefined }; });
    const miss = m.filter((x) => x.total == null).map((x) => x.item), cost = m.reduce((s, x) => s + (x.total || 0), 0), mk = market(P, it.g), made = R0(crafts * r.out), net = mk ? R0(mk.price * keep * made) : null;
    return { item: it.n, url: url(it.id), skill: r.sk, level: r.lv || undefined, crafts, makes_about: made, average_output_per_craft: r.out, materials: m, material_cost: cost, materials_without_price: miss.length ? miss : undefined, market_price: mk || undefined, net_sale_after_tax: net ?? undefined, profit: net != null && !miss.length ? net - cost : undefined, value_pack: keep === .845, exp: r.exp ? r.exp * crafts : undefined, note: "Average output is the base one, without life skill mastery. Buying every direct material; crafting some of them can be cheaper.", other_matches: others.length ? others : undefined };
  },
  async most_profitable(C, a) {
    const L = await file(C, `craft-${a.skill.toLowerCase()}.json`), P = await prices(C), keep = a.value_pack === false ? .65 : .845, top = a.max_level ? lvl(a.max_level) : 0, out = [];
    for (const [k, n, g, lv, exp, o, mats] of L) { if (top && lvl(lv) > top) continue; const mk = P[g]; let cost = 0, ok = true; for (const [mg, q, v] of mats) { const pr = P[mg] && P[mg][0], u = pr && v ? Math.min(pr, v) : pr || v; if (!u) { ok = false; break; } cost += u * q; }
      if (!ok || !mk || !mk[0] || (a.sort !== "exp" && mk[1] < 5)) continue; const pf = mk[0] * keep * o - cost; out.push({ item: n, level: lv || undefined, profit_per_craft: R0(pf), profit_per_item: R0(pf / o), exp_per_craft: exp || undefined, market_price: mk[0], stock: mk[1], url: url(k) }); }
    const key = a.sort === "exp" ? "exp_per_craft" : "profit_per_craft"; out.sort((x, y) => (y[key] || 0) - (x[key] || 0));
    return { skill: a.skill, value_pack: keep === .845, results: out.slice(0, a.limit || 10), note: "Base output without mastery, buying the direct materials. High stock means it sells slowly." };
  },
  async find_grindspots(C, a) {
    const { period, spots } = await file(C, "spots.json"), P = await prices(C); let L = spots, item = null;
    if (a.ap) L = L.filter((s) => s.ap && s.ap <= a.ap); if (a.region) { const q = norm(a.region); L = L.filter((s) => norm(s.r).includes(q)); }
    if (a.drops_item) { item = (await items(C, a.drops_item))[0]; if (!item) throw new Miss(`No item called "${a.drops_item}".`); L = L.map((s) => ({ s, h: s.d.filter((d) => d[0] === item.n).reduce((t, d) => t + d[2], 0) })).filter((x) => x.h > 0).sort((x, y) => y.h - x.h); } else L = L.map((s) => ({ s, h: 0, v: silver(P, s) })).sort((x, y) => y.v - x.v);
    return { farming: item ? item.n : undefined, results: L.slice(0, a.limit || 8).map(({ s, h }) => ({ name: s.n, region: s.r, recommended_ap: s.ap || undefined, ap_cap: s.cap || undefined, recommended_dp: s.dp || undefined, silver_per_hour: R0(silver(P, s)), item_per_hour: item ? +(h * BUFF).toPrecision(3) : undefined })), matches: L.length, note: `Community averages (${period.join(" to ")}) with +100% Item Drop Rate and +100% drop amount from buffs, the same default as the site. Without buffs, halve them.${L.length ? "" : " Nothing matches these filters."}` };
  },
  async get_grindspot(C, a) {
    const { spots } = await file(C, "spots.json"), P = await prices(C), L = rank(spots, a.name, (x) => norm(x.n)), s = L[0]; if (!s) throw new Miss(`No grindspot called "${a.name}".`);
    return { name: s.n, region: s.r, recommended_ap: s.ap || undefined, ap_cap: s.cap || undefined, recommended_dp: s.dp || undefined, silver_per_hour: R0(silver(P, s)), drops: s.d.map((d) => { const v = (!d[3] && P[d[1]] && P[d[1]][0]) || d[4]; return { item: d[0], per_hour: +(d[2] * BUFF).toPrecision(4), unit_value: v || undefined, trash_loot: d[3] ? true : undefined }; }), note: "Per hour, community averages with +100% Item Drop Rate and +100% drop amount from buffs, the same default as the site. Without buffs, halve them.", other_matches: L.length > 1 ? L.slice(1, 5).map((x) => x.n) : undefined };
  },
  async boss_schedule(C, a) {
    const tz = a.time_zone || "Europe/Berlin"; try { when(0, tz); } catch { throw new Miss(`Unknown time zone "${tz}". Use an IANA name such as America/Sao_Paulo.`); }
    let B = await file(C, "boss.json"); const now = Date.now(), end = now + (a.hours || (a.boss ? 168 : 24)) * 36e5;
    if (a.boss) { const q = norm(a.boss); B = B.filter((b) => norm(b.n).includes(q)); if (!B.length) throw new Miss(`No boss called "${a.boss}".`); }
    const g = (((now / 6e4 - 20) % 240) + 240) % 240, day = g < 200, gm = Math.floor(day ? 420 + g * 4.5 : 1320 + (g - 200) * 13.5) % 1440, reset = (w) => { let t = Math.floor(now / 864e5) * 864e5 + 864e5; while (w != null && new Date(t).getUTCDay() !== w) t += 864e5; return { at: when(t, tz), in: left(t - now) }; };
    return { server: "EU", time_zone: tz, now: when(now, tz), spawns: spawns(B, now - 15 * 6e4, end).slice(0, 60).map(([t, L]) => ({ at: when(t, tz), in: t <= now ? "up now" : left(t - now), bosses: L.map((b) => b.n), where: a.boss ? L[0].at : undefined })), game_time: { clock: String(Math.floor(gm / 60)).padStart(2, "0") + ":" + String(gm % 60).padStart(2, "0"), is: day ? "day" : "night", [day ? "night_in" : "day_in"]: left(((day ? 200 : 240) - g) * 6e4) }, resets: { daily: reset(), weekly: reset(4) } };
  },
  async best_consumables(C, a) {
    const L = await file(C, "effects.json"), P = await prices(C), w = norm(a.effect).split(" "), out = [], ap = w.length === 1 && w[0] === "ap";
    for (const [k, n, g, kind, fx, dur, made] of L) { if (!made && !market(P, g)) continue; if (a.kind && a.kind !== kind) continue; const hit = fx.filter((f) => { const t = norm(f).split(" "); return ap ? /^(All AP|AP|Extra AP Against (Monsters|All Species))/.test(f) : w.every((y) => t.some((z) => z.startsWith(y))); }); if (!hit.length || (a.amount && !hit.some((f) => new RegExp(`(^|[^\\d.])${a.amount}(?![\\d.])`).test(f)))) continue;
      const v = hit.reduce((s, f) => s + Math.abs(parseFloat((/([+-]?\s*\d[\d.]*)/.exec(f) || [0, "0"])[1].replace(/\s/g, ""))), 0); out.push({ v, item: n, kind, matching_effects: hit, all_effects: fx, duration: dur || undefined, market_price: market(P, g)?.price, url: url(k) }); }
    out.sort((x, y) => y.v - x.v); return { effect: a.effect, results: out.slice(0, a.limit || 8).map(({ v, ...x }) => x), note: out.length ? "From the game's own item text. Food of the same type, elixirs and draughts do not all stack: check game_text with get_item." : "No food or elixir has that effect. Try fewer words, e.g. 'Speed' or 'EXP'." };
  },
  async find_nodes(C, a) {
    if (a.node) { const L = rank(await file(C, "nodes.json"), a.node, (x) => norm(x.n)), n = L[0]; if (n) return { node: n.n, contribution_points: n.cp, with_all_production_nodes: n.all, workers_bring: n.it, connects_to: n.to, other_matches: L.length > 1 ? L.slice(1, 5).map((x) => x.n) : undefined }; if (!a.item) throw new Miss(`No node called "${a.node}".`); }
    if (!a.item) throw new Miss("Give an item or a node.");
    const { it } = await findItem(C, a.item); return { item: it.n, url: url(it.id), nodes: it.nd.map((n) => ({ node: n.n, contribution_points: n.cp, nearest_town: n.town })), note: it.nd.length ? "Contribution points include the connection node." : "No worker node produces this item." };
  },
  async events_and_coupons(C) {
    const d = await (await C.news()).json(), now = Date.now(), o = d.official || {}, E = (o.events || []).filter((e) => !e.end || e.end > now);
    return { events: E.slice(0, 30).map((e) => ({ title: e.title, ends_in: e.end ? left(e.end - now) : e.days ? `about ${e.days} days` : undefined, url: e.url })), coupons: (d.coupons || []).filter((c) => !c.exp || c.exp > now).map((c) => ({ code: c.code, rewards: (c.items || []).map((x) => `${x[1]}x ${x[2]}`), expires_in: c.exp ? left(c.exp - now) : undefined })), how_to_redeem: "In game: ESC > Adventurer Support > Redeem Coupon Code, or on the official website.", latest_updates: [o.patch, o.shop].filter(Boolean).map((x) => ({ title: x.title, about: x.desc || undefined, url: x.url })) };
  },
};

// ---- the protocol
const HEAD = { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff" };
const CORS = { "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type, accept, authorization, mcp-protocol-version, mcp-method, mcp-name, mcp-session-id", "access-control-max-age": "86400" };
const originOk = (o) => { if (!o) return true; try { const u = new URL(o), h = u.hostname; return h === "localhost" || h === "127.0.0.1" || (u.protocol === "https:" && /(^|\.)(claude\.ai|claude\.com|anthropic\.com|bdocraft\.com)$/.test(h)); } catch { return false; } };
const dec = (v) => { const m = /^=\?base64\?(.*)\?=$/.exec(v || ""); if (!m) return v; try { return new TextDecoder().decode(Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0))); } catch { return null; } };
function check(t, a) { // the arguments against the tool's schema (only what these schemas use)
  if (a == null) a = {}; if (typeof a !== "object" || Array.isArray(a)) return "arguments must be an object";
  const s = t.inputSchema; for (const k of s.required) if (a[k] == null || a[k] === "") return `missing argument: ${k}`;
  for (const [k, v] of Object.entries(a)) { const p = s.properties[k]; if (!p) return `unknown argument: ${k}`; if (v == null) continue;
    if (p.type === "string" && (typeof v !== "string" || v.length > 200)) return `${k} must be a short text`; if (p.type === "boolean" && typeof v !== "boolean") return `${k} must be true or false`;
    if (p.type === "integer" && (!Number.isInteger(v) || v < p.minimum || v > p.maximum)) return `${k} must be a whole number from ${p.minimum} to ${p.maximum}`; if (p.enum && !p.enum.includes(v)) return `${k} must be one of: ${p.enum.join(", ")}`; }
  return null;
}
/* also used by chat.js → {text, isError} */
export async function runTool(C, name, args) {
  const t = TOOLS.find((x) => x.name === name); if (!t) return { text: "unknown tool", isError: true };
  const bad = check(t, args); if (bad) return { text: bad, isError: true };
  try { return { text: JSON.stringify(await RUN[name](C, args || {})) }; } catch (e) { return { text: e instanceof Miss ? e.message : "The data could not be read right now. Try again in a moment.", isError: true }; }
}
export async function mcp(request, C) {
  const o = request.headers.get("origin"), ac = o && originOk(o) ? { "access-control-allow-origin": o, vary: "Origin", ...CORS } : {};
  const send = (status, body) => new Response(body == null ? null : JSON.stringify(body), { status, headers: { ...(body == null ? {} : HEAD), ...ac } });
  if (!originOk(o)) return send(403, { jsonrpc: "2.0", error: { code: -32000, message: "Origin not allowed" } });
  if (request.method === "OPTIONS") return send(204, null);
  if (request.method !== "POST") { // a person opening the address in a browser gets the explanation
    if (request.method === "GET" && (request.headers.get("accept") || "").includes("text/html")) return Response.redirect(SITE + "claude", 302);
    return new Response(null, { status: 405, headers: { allow: "POST, OPTIONS", ...ac } });
  }
  if (+(request.headers.get("content-length") || 0) > 65536) return send(413, { jsonrpc: "2.0", error: { code: -32600, message: "Request too large" } });
  let m; try { m = await request.json(); } catch { return send(400, { jsonrpc: "2.0", error: { code: -32700, message: "Parse error" } }); }
  if (!m || Array.isArray(m) || m.jsonrpc !== "2.0" || typeof m.method !== "string") return send(400, { jsonrpc: "2.0", error: { code: -32600, message: "Invalid request" } });
  if (m.id === undefined) return send(202, null); // a notification
  const p = m.params || {}, meta = p._meta || {}, hv = request.headers.get("mcp-protocol-version"), bv = meta["io.modelcontextprotocol/protocolVersion"];
  const fail = (status, code, message, data) => send(status, { jsonrpc: "2.0", id: m.id, error: { code, message, ...(data ? { data } : {}) } });
  const modern = !!bv || (hv && !LEGACY.includes(hv) && m.method !== "initialize");
  if (modern) {
    const v = bv || hv; if (!MODERN.includes(v)) return fail(400, -32022, "Unsupported protocol version", { supported: [...MODERN, ...LEGACY], requested: v });
    if (hv !== v) return fail(400, -32020, "Header mismatch: MCP-Protocol-Version"); if (request.headers.get("mcp-method") !== m.method) return fail(400, -32020, "Header mismatch: Mcp-Method");
    if (m.method === "tools/call" && dec(request.headers.get("mcp-name")) !== p.name) return fail(400, -32020, "Header mismatch: Mcp-Name");
  }
  const ok = (r, cache) => send(200, { jsonrpc: "2.0", id: m.id, result: modern ? { resultType: "complete", ...r, ...(cache ? { ttlMs: 3600000, cacheScope: "public" } : {}), _meta: { "io.modelcontextprotocol/serverInfo": INFO } } : r });
  const caps = { tools: {} };
  switch (m.method) {
    case "server/discover": return ok({ supportedVersions: [...MODERN, ...LEGACY], capabilities: caps, instructions: HELP }, true);
    case "initialize": return ok({ protocolVersion: LEGACY.includes(p.protocolVersion) ? p.protocolVersion : LEGACY[0], capabilities: caps, serverInfo: INFO, instructions: HELP });
    case "ping": if (!modern) return ok({}); break;
    case "tools/list": return ok({ tools: TOOLS }, true);
    case "tools/call": {
      const t = TOOLS.find((x) => x.name === p.name); if (!t) return fail(modern ? 400 : 200, -32602, "Unknown tool: " + String(p.name).slice(0, 60));
      const say = (text, isError) => ok({ content: [{ type: "text", text }], ...(isError ? { isError: true } : {}) });
      const r = await runTool(C, t.name, p.arguments); return say(r.text, r.isError);
    }
  }
  return fail(modern ? 404 : 200, -32601, "Method not found");
}
