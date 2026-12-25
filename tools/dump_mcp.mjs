// Writes public/mcp-data/*: the data the Claude connector (worker/mcp.js, https://bdocraft.com/mcp) answers from.
// Cut in small files, because a free Worker has ~10 ms of CPU per request. The app itself builds the item data, so both say the same.
//   node tests/server.mjs &   then   node tools/dump_mcp.mjs        (run again after new game data or a new boss schedule)
import fs from "fs";
const { chromium } = await import(process.env.PW || "/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright/index.mjs");
const b = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome" });
const p = await b.newPage();
await p.goto("http://localhost:8766/");
await p.waitForFunction(() => window.__T && Object.keys(window.__T.DB).length > 5000 && window.__T.GG);
await p.waitForTimeout(1500);
const out = await p.evaluate(async () => {
  const T = window.__T, D = T.DB, text = await (await fetch("item-text.json")).json(), nm = (k) => (D[k] ? D[k].n : k);
  const slugs = Object.keys(D), GRADE = ["white", "green", "blue", "yellow", "orange"];
  const npc = (k) => { const g = D[k].gm || {}; return g.v && g.bp ? Math.round(g.bp) : 0; };
  const base = (k) => ({ id: k, n: nm(k), g: D[k].gid || 0, v: npc(k) });
  // every drop: which grindspots, per hour without buffs
  const drops = {}, spots = T.GG.spots.map((s) => { const a = T.gBs(s) || {};
    for (const d of s.d) if (d.id && !d[2]) (drops[d.id] ??= []).push([s.n, d[1]]);
    return { n: s.n, r: s.r, ap: a.ap || 0, cap: a.apl || 0, dp: a.dp || 0, mob: a.mt || "", d: s.d.map((d) => [d.id ? nm(d.id) : (T.GG.names[d[0]] || [])[0] || "Item " + d[0], d.id && D[d.id] ? D[d.id].gid || 0 : 0, d[1], d[2] ? 1 : 0, d[3] || (d.id && D[d.id] && D[d.id].gm && D[d.id].gm.sv) || 0]) }; });
  const rec = (r) => ({ sk: r.sk, pt: r.pt || "", lv: r.lv || "", exp: r.exp || 0, out: +T.outPer(r).toFixed(3), m: r.i.filter((x) => D[x[0]]).map((x) => ({ ...base(x[0]), q: x[1], c: (D[x[0]].r || []).some((y) => !y.self) ? 1 : 0, alt: (x[2] || []).filter((a) => D[a]).slice(0, 12).map(nm) })) });
  const items = {}, crafts = { Cooking: [], Alchemy: [], Processing: [] }, fx = [];
  for (const k of slugs) {
    const it = D[k], g = it.gm || {}, R = (it.r || []).filter((r) => !r.self), d = text[it.gid] || "", used = T.usedIn(k).map(nm);
    items[k] = { ...base(k), gr: GRADE[it.gr || 0], c: it.c || "", wt: g.wt || 0, sv: g.sv || 0, r: R.slice(0, 4).map(rec), used: [...new Set(used)].sort().slice(0, 60), usedN: new Set(used).size,
      ob: (it.ob || []).filter((o) => !/^(…and|Drops while|Fishing —|Barter —)/.test(o)).slice(0, 8), dr: (drops[k] || []).sort((a, b) => b[1] - a[1]).slice(0, 12),
      t: d.replace(/\n{2,}/g, "\n").slice(0, 1400), npc: Object.entries((it.vd || []).map((v) => T.VNPC[v]).filter(Boolean).reduce((o, v) => { (o[v[4] || "?"] ??= new Set()).add(v[0]); return o; }, {})).slice(0, 25).map(([a, s]) => a + ": " + [...s].slice(0, 3).join(", ")),
      nd: it.nodes && it.nodes.length ? T.rankNodes(it.nodes).slice(0, 10).map((x) => ({ n: x.n.n, cp: x.cp, town: x.town ? x.town.t.n : "" })) : [],
      fish: it.fish && it.fish.length ? [...new Set(it.fish.map((q) => T.nearTown(q[0], q[1])).filter(Boolean))].slice(0, 12) : [], bt: it.bt ? 1 : 0 };
    const r = R[0]; if (r && crafts[r.sk] && !r.pt.startsWith("Imperial") && !/^\[/.test(it.n) && r.exp >= 0) crafts[r.sk].push([k, it.n, it.gid || 0, r.lv || "", r.exp || 0, +T.outPer(r).toFixed(3), r.i.map((x) => [D[x[0]] ? D[x[0]].gid || 0 : 0, x[1], D[x[0]] ? npc(x[0]) : 0])]);
    const m = /(?:^|\n)-?\s*Effects?:\s*\n([\s\S]*?)(?:\n\s*\n|$)/.exec(d); if (m && g.mc === "Consumables" && !/^\[|season|\bevent\b/i.test(it.n)) fx.push([k, it.n, it.gid || 0, /Food/.test(g.ms || "") ? "food" : /Draught/.test(it.n) ? "draught" : /Perfume/.test(it.n) ? "perfume" : "elixir", m[1].split("\n").map((s) => s.trim()).filter(Boolean), ((/Duration:\s*([^\n]+)/.exec(d) || [])[1] || "").trim(), R.length ? 1 : 0]);
  }
  const N = Object.values(T.NODES).filter((n) => n.main).map((n) => { const kids = Object.values(T.NODES).filter((x) => !x.main && (x.l || []).includes(n.k)); return { n: n.n, cp: n.cp || 0, all: (n.cp || 0) + kids.reduce((a, x) => a + (x.cp || 0), 0), it: [...new Set([n, ...kids].flatMap((x) => T.NODE_ITEMS[x.k] || []))].map(nm).slice(0, 15), to: (n.l || []).map((k) => T.NODES[k]).filter((x) => x && x.main).map((x) => x.n) }; });
  const boss = T.BOSS.map((b) => ({ n: b.n, at: b.at, s: b.day ? [] : b.s, ...(b.day ? { day: b.day, from: b.from, to: b.to } : {}) }));
  return { index: slugs.map((k) => [k, D[k].n, D[k].gid || 0, D[k].c || "", (D[k].r || []).some((r) => !r.self) ? 1 : 0]), items, crafts, fx, spots, N, boss, gg: [T.GG.from, T.GG.to] };
});
await b.close();
const dir = new URL("../public/mcp-data/", import.meta.url); fs.mkdirSync(dir, { recursive: true });
const put = (n, d) => { const s = typeof d === "string" ? d : JSON.stringify(d); fs.writeFileSync(new URL(n, dir), s); return s.length; };
export const shard = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h % 200; };
const slug = (n) => n.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); // the same rule as worker/mcp.js
const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const S = Array.from({ length: 200 }, () => ({})); for (const [k, v] of Object.entries(out.items)) S[shard(k)][k] = v;
const big = S.map((s, i) => put(`i${i}.json`, s));
console.log("items", out.index.length, "largest shard", Math.max(...big), "total", big.reduce((a, x) => a + x, 0));
console.log("index", put("index.txt", "\n" + out.index.map(([k, n, g, c, r]) => [norm(n), n, k === slug(n) ? "" : k, g, c, r || ""].join("\t")).join("\n") + "\n"), "words", put("words.txt", [...new Set(out.index.flatMap((x) => norm(x[1]).split(" ")).filter((w) => w.length > 2))].sort().join(" ")), "spots", put("spots.json", { period: out.gg, spots: out.spots }), "nodes", put("nodes.json", out.N), "boss", put("boss.json", out.boss), "fx", put("effects.json", out.fx),
  Object.entries(out.crafts).map(([k, v]) => k + " " + v.length + " " + put(`craft-${k.toLowerCase()}.json`, v)).join(" · "));
