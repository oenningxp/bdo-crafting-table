// Writes tools/pages.json: what the stand-alone recipe pages (tools/make_pages.py) are made from.
// The app itself builds the item data, so the pages always say the same as the app.
//   node tests/server.mjs &   then   node tools/dump_pages.mjs        (run again after new game data)
import fs from "fs";
const PW = process.env.PW || "/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright/index.mjs";
const { chromium } = await import(PW);
const b = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome" });
const p = await b.newPage();
await p.goto("http://localhost:8766/");
await p.waitForFunction(() => window.__T && Object.keys(window.__T.DB).length > 5000);
await p.waitForTimeout(1500);
const out = await p.evaluate(async () => {
  const T = window.__T, D = T.DB, text = await (await fetch("item-text.json")).json();
  const real = (r) => r.pt !== "Imperial Cooking Box" && r.pt !== "Imperial Alchemy Box";
  const pick = Object.keys(D).filter((k) => {
    const it = D[k], R = it.r || [];
    if (/^(\[|event )/i.test(it.n) || it.noic) return false;
    if (R.some((r) => /^(Cooking|Alchemy)$/.test(r.sk) && !r.pt)) return true;
    return R.some((r) => r.sk === "Processing" && !r.self) && T.usedIn(k).length >= 3;
  });
  const need = new Set(pick), items = {};
  const rec = (r) => ({ sk: r.sk, pt: r.pt || "", lv: r.lv || "", exp: r.exp || 0, o: r.o || 1, fx: r.fx ? 1 : 0, ...(r.av ? { av: r.av } : {}), by: r.by || [],
    i: r.i.map((x) => ({ id: x[0], q: x[1], en: x.en || 0, grp: x.grp ? ((T.GMEM || {})[x.grp] || {}).label || "" : "", alt: x[2] || [] })) });
  // every ingredient down the chain is described too
  const todo = [...pick];
  while (todo.length) { const k = todo.pop(); for (const r of ((D[k] || {}).r || []).filter((r) => !r.self && real(r) && r.sk !== "Exchange").slice(0, 3)) for (const x of r.i) for (const a of [x[0], ...(x[2] || []).slice(0, 40)]) if (D[a] && !need.has(a)) { need.add(a); if (a === x[0]) todo.push(a); } }
  for (const k of need) {
    const it = D[k], g = it.gm || {}; T.usedIn(k).forEach(() => 0);
    items[k] = { n: it.n, gid: it.gid || 0, gr: it.gr || 0, c: it.c || "", ic: it.noic ? 0 : 1, wt: g.wt || 0, npc: g.v && g.bp ? Math.round(g.bp) : 0,
      gf: g.gf || [], ob: (it.ob || []).filter((o) => !/^(Quest reward|…and|Barter|Drops while|Fishing —|Sold by|Gathered from)/.test(o)).slice(0, 4),
      quest: (it.ob || []).some((o) => /^Quest reward/.test(o)) ? 1 : 0, barter: it.bt ? 1 : 0, fish: it.fish ? it.fish.length : 0,
      grind: (it.grind || []).slice(0, 4).map((s) => s.n),
      towns: [...new Set((it.vd || []).map((v) => (T.VNPC[v] || [])[4]).filter(Boolean))].slice(0, 6),
      nodes: (it.nodes || []).map((n) => (T.NODES[n] || {}).n).filter(Boolean).slice(0, 8),
      r: (it.r || []).filter((r) => !r.self && real(r) && r.sk !== "Exchange").slice(0, 3).map(rec) };
    if (pick.includes(k)) { items[k].page = 1; items[k].d = text[it.gid] || ""; items[k].used = T.usedIn(k).map((u) => [u, D[u].n, D[u].noic ? 0 : D[u].gid]).sort((a, b) => a[1].localeCompare(b[1])); }
  }
  const box = (pt) => Object.keys(D).flatMap((k) => (D[k].r || []).filter((r) => r.pt === pt).map((r) => [D[k].n, ...r.i.map((x) => [D[x[0]] ? D[x[0]].n : x[0], x[1], x[0]])]));
  return { names: Object.fromEntries(Object.values(items).flatMap((x) => x.r).flatMap((r) => r.by).map((b) => [b, D[b] ? D[b].n : b])), items, groups: Object.fromEntries(Object.entries(T.GMEM || {}).map(([k, g]) => [k, [g.label, g.mem.map((m) => D[m].n)]])), boxes: { cook: box("Imperial Cooking Box"), alch: box("Imperial Alchemy Box") } };
});
await b.close();
fs.writeFileSync(new URL("pages.json", import.meta.url), JSON.stringify(out));
const I = Object.values(out.items);
console.log("pages", I.filter((x) => x.page).length, "items", I.length);
