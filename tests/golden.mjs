// Golden snapshot of the app's numbers and views, to prove a refactor changed nothing.
//   node tests/golden.mjs save     -> writes tests/golden.json
//   node tests/golden.mjs          -> compares with tests/golden.json and lists differences
// Needs the local dev server (http://localhost:8766) serving public/ and the worker.
import fs from "fs";
import crypto from "crypto";
const PW = process.env.PW || "/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright/index.mjs";
const { chromium } = await import(PW);
const URL = process.env.URL || "http://localhost:8766/";
const here = new URL_(import.meta.url);
function URL_(u) { return new globalThis.URL(".", u); }
const builds = JSON.parse(fs.readFileSync(new globalThis.URL("fixtures/garmoth-builds.json", here), "utf8"));

const b = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome" });
const p = await b.newPage({ viewport: { width: 1366, height: 900 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto(URL);
await p.waitForFunction(() => window.__T && Object.keys(window.__T.DB).length > 5000, null, { timeout: 30000 });
await p.waitForTimeout(1500);

const snap = await p.evaluate(async (builds) => {
  const T = window.__T, out = {}, h = (s) => s;
  T.setSkills({ cooking: 95, alchemy: 90, processing: 80, gathering: 60, fishing: 70, hunting: 40, training: 50, trading: 60, farming: 40, sailing: 30, barter: 20 });
  const ids = Object.keys(T.DB).filter((k) => T.DB[k].r && T.DB[k].r.length).sort();
  const sample = ids.filter((_, i) => i % 13 === 0).slice(0, 420);
  out.items = {};
  for (const id of sample) {
    const r = T.DB[id].r[0], n = T.calc(id, 100, new Set());
    out.items[id] = { cost: Math.round(T.craftCost(id, new Set([id])) || 0), buy: !!T.isBuy(id), per: T.outPer(r), proc: JSON.stringify(T.procOf(r)), exp: JSON.stringify(T.chainExp(n, {})), kids: (n.kids || []).length };
  }
  out.search = {};
  for (const q of ["elixir", "chowder", "black stone", "manos", "beer", "xp", "magic crystal", "pure", "oil", "vell"]) out.search[q] = T.search(q).slice(0, 12).map((x) => x.id || x);
  await T.loadGear();
  out.gear = builds.map((bd) => {
    const MAP = { main_weapon: "main", sub_weapon: "sub", awakening_weapon: "awak", helmet: "helmet", armor: "armor", gloves: "gloves", shoes: "shoes", ring1: "ring1", ring2: "ring2", necklace: "neck", belt: "belt", earring1: "ear1", earring2: "ear2", alchemy_stone: "alch", book: "book", artifact1: "art1", artifact2: "art2" };
    const eq = {}, ls = {};
    for (const [k, [id, enh, cap, cr]] of Object.entries(bd.gear)) { const m = MAP[k]; if (!m) continue; eq[m] = [id, enh, cap]; if (m === "art1" || m === "art2") ls[m] = cr; }
    const r = T.calcGear({ eq, ls, jr: ["igor2", "igor3", "papu", "mother"], lv: 66, cls: 21 });
    return [r.ap, r.aap, r.dp, r.combo || ""];
  });
  await T.loadLife();
  out.life = {};
  for (const sk of ["gathering", "fishing", "hunting", "cooking", "alchemy", "processing", "training", "trading", "farming", "sailing", "barter"]) {
    const x = T.lifeSkill(sk); out.life[sk] = [x.lv, x.mast, x.exp, JSON.stringify(T.lifeProgress(sk, 5e6))];
  }
  return out;
}, builds);

// rendered views (text only), hashed
const views = {};
for (const hsh of ["#chowder", "#beer", "#black-stone-weapon", "#essence-of-dawn-black-spirits-rage", "#shining-powder", "#melody-of-the-stars", "#steaming-hot-grilled-bird-meat", "#grind-37", "#boss-quint", "#download"]) {
  await p.evaluate((x) => (location.hash = x), hsh); await p.waitForTimeout(500);
  let t = await p.evaluate(() => (document.querySelector("#buffBox")?.remove(), document.querySelector("#view").innerText).replace(/\d+[smh] ago|\d{1,2}:\d{2}/g, "T"));
  if (hsh.startsWith("#boss-")) t = t.replace(/\d+/g, "N"); // countdowns
  views[hsh] = crypto.createHash("sha1").update(t).digest("hex").slice(0, 12);
}
const tabs = await p.$$eval("#tabs [data-tab]", (x) => x.map((e) => e.dataset.tab));
for (const t of tabs.filter((x) => !["Boss Timer", "Coupons", "Patch & Events"].includes(x)) /* these show time left: not stable */) { await p.evaluate((t) => document.querySelector(`#tabs [data-tab="${t}"]`).click(), t); await p.waitForTimeout(250); views["list:" + t] = crypto.createHash("sha1").update(await p.evaluate(() => document.querySelector("#list").innerText)).digest("hex").slice(0, 12); }
snap.views = views; snap.errors = errs;
await b.close();

const file = new globalThis.URL("golden.json", here);
if (process.argv[2] === "save") { fs.writeFileSync(file, JSON.stringify(snap, null, 1)); console.log("saved", Object.keys(snap.items).length, "items"); }
else {
  const old = JSON.parse(fs.readFileSync(file, "utf8")); let n = 0;
  const cmp = (a, c, path) => { if (JSON.stringify(a) === JSON.stringify(c)) return;
    if (path.startsWith(".items.") && (a === undefined || c === undefined)) return; /* the sample shifts when items gain or lose recipes */ if (a && c && typeof a === "object" && typeof c === "object") { for (const k of new Set([...Object.keys(a), ...Object.keys(c)])) cmp(a[k], c[k], path + "." + k); } else { n++; if (n <= 40) console.log("DIFF", path, JSON.stringify(a), "->", JSON.stringify(c)); } };
  cmp(old, snap, "");
  console.log(n ? `${n} differences` : "golden: identical");
  process.exit(n ? 1 : 0);
}
