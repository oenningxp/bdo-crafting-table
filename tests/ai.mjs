// Asks Ancient Adventurer every question in tests/ai/questions.json (made by tests/ai/make_questions.py) and checks
// what it answered about (kind + item/boss/place) and the reply language. Needs tests/server.mjs running.
// usage: node tests/ai.mjs [--fails]
import fs from "fs";
const { chromium } = await import(process.env.PW || "playwright");
const Q = JSON.parse(fs.readFileSync(new URL("./ai/questions.json", import.meta.url)));
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await b.newPage();
await p.addInitScript(() => { window.BDOCT_APP = { version: "test", platform: "linux", engine: "electron", server: "", open() {}, win: async () => false, onState() {}, onUpdate() {}, onUpdateInfo() {}, onProgress() {}, checkUpdate: async () => ({}), getSettings: async () => ({ shortcuts: {} }), setSettings: async () => ({}), onSiteUpdate() {}, applySite: async () => ({}), onNotice() {} }; });
await p.goto("http://localhost:8766/");
await p.waitForTimeout(6000);
await p.evaluate(() => aiNeedText()); // item texts (effects)
await p.evaluate(() => setTab("Grind"));
await p.waitForTimeout(1500);
const res = await p.evaluate((Q) => { const norm = (t) => String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim(); return Q.map((x) => { let h = null; let err = null; try { h = aiAnswer(x.q) } catch (e) { h = null; err = String(e.message) }
  const got = err ? { kind: "error", ent: err } : h == null ? { kind: "none", ent: null } : aiLast(); const lang = aiLang(x.q);
  const ok = got.kind === x.kind && (!x.ent || norm(got.ent || "") === norm(x.ent));
  return { ...x, got: got.kind, gotEnt: got.ent, gotLang: lang, ok, langOk: lang === x.lang } }) }, Q);
await b.close();
const by = {};
for (const r of res) { const k = r.kind; by[k] = by[k] || [0, 0]; by[k][1]++; if (r.ok) by[k][0]++; }
const ok = res.filter((r) => r.ok).length, lok = res.filter((r) => r.langOk).length;
console.log(`answers right: ${ok}/${res.length} (${Math.round(ok / res.length * 100)}%) · language right: ${lok}/${res.length}`);
console.log(Object.entries(by).map(([k, [a, n]]) => `${k} ${a}/${n}`).join(" · "));
if (process.argv.includes("--fails")) for (const r of res.filter((r) => !r.ok || !r.langOk)) console.log(`${r.ok ? "  " : "✗ "}${r.langOk ? "  " : "LANG "}${JSON.stringify(r.q)} → ${r.got}${r.gotEnt ? " (" + r.gotEnt + ")" : ""} · wanted ${r.kind}${r.ent ? " (" + r.ent + ")" : ""}`);
fs.writeFileSync(new URL("./ai/last-run.json", import.meta.url), JSON.stringify(res, null, 0));
