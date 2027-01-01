// Local dev server: serves public/ and runs the worker's Accounts object on an in-memory SQLite.
//   node tests/server.mjs        (http://localhost:8766)
// E-mails are kept in memory: GET /test/mail returns the last one. Prices come from tests/fixtures/prices.json.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { DatabaseSync } from "node:sqlite";
const here = path.dirname(new URL(import.meta.url).pathname), repo = path.resolve(here, ".."), root = path.join(repo, "public");
const tmp = path.join(here, ".worker.mjs");
fs.writeFileSync(tmp, fs.readFileSync(path.join(repo, "worker/index.js"), "utf8").replace(/import \{ DurableObject \} from "cloudflare:workers";/, "class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}").replace('"./chat.js"', '"../worker/chat.js"').replace('"./schema.js"', '"../worker/schema.js"').replace('"./news.js"', '"../worker/news.js"').replace('"./push.js"', '"../worker/push.js"').replace('"./buffs.js"', '"../worker/buffs.js"').replace('"./mcp.js"', '"../worker/mcp.js"'));
const { mcp } = await import("../worker/mcp.js");
const { Accounts, Brain } = await import(tmp + "?" + Date.now());
const MAILS = []; Accounts.prototype.sendMail = async function (to, subject, text) { MAILS.push({ to, subject, text }); return true; };
const db = new DatabaseSync(":memory:");
const sql = { exec: (q, ...a) => { const st = db.prepare(q); if (/^\s*SELECT/i.test(q)) return { toArray: () => st.all(...a) }; st.run(...a); return { toArray: () => [] }; } };
const A = new Accounts({ storage: { sql, setAlarm: (t) => setTimeout(() => A.alarm(), Math.max(0, t - Date.now())) } }, {});
// the free AI with a pretend model: looks up the item named after "price of", then writes what the tool said
const db2 = new DatabaseSync(":memory:"), sql2 = { exec: (q, ...a) => { const st = db2.prepare(q); if (/^\s*SELECT/i.test(q)) return { toArray: () => st.all(...a) }; st.run(...a); return { toArray: () => [] }; } };
const fakeAI = { run: async (model, i) => { const m = i.messages.at(-1), usage = { prompt_tokens: 2500, completion_tokens: 120 };
  if (/quota/.test(m.content)) throw new Error("4006: you have used up your daily free allocation of 10,000 neurons"); if (/broken/.test(m.content)) throw new Error("model down");
  if (m.role === "user") return { choices: [{ message: { content: null, tool_calls: [{ id: "a", type: "function", function: { name: "get_item", arguments: JSON.stringify({ item: "Beer", extra: "" }) } }] } }], usage };
  const d = JSON.parse(m.content); return { choices: [{ message: { content: `**${d.name}** sells for ${d.market_eu.price} silver.\n\n- [open it](${d.url})` } }], usage }; } };
globalThis.caches ||= { default: { match: async () => new Response(fs.readFileSync(path.join(here, "fixtures/prices.json"))), put: async () => {} } };
const BR = new Brain({ storage: { sql: sql2 } }, { AI: fakeAI, ASSETS: { fetch: async (q) => { const f = path.join(root, new URL(q.url).pathname); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response("", { status: 404 }); } } });
const types = { ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".js": "text/javascript", ".css": "text/css", ".xml": "application/xml", ".txt": "text/plain", ".ico": "image/x-icon" };
http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://localhost:8766");
  if (u.pathname === "/test/mail") { res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify(MAILS.at(-1) || {})); return; }
  if (u.pathname === "/api/news") { res.writeHead(200, { "content-type": "application/json" }); res.end(fs.readFileSync(path.join(here, "fixtures/news.json"))); return; }
  if (u.pathname === "/api/buffs") { res.writeHead(200, { "content-type": "application/json" }); res.end('{"at":0,"wait":0,"L":[]}'); return; }
  if (u.pathname === "/api/prices") { const d = JSON.parse(fs.readFileSync(path.join(here, "fixtures/prices.json"))); d.region = "eu"; d.t = Date.now(); res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify(d)); return; }
  if (u.pathname === "/api/stock") { const P = JSON.parse(fs.readFileSync(path.join(here, "fixtures/prices.json"))).p, p = {}; for (const k of (u.searchParams.get("ids") || "").split(",")) if (P[k]) p[k] = process.env.STOCK0 ? [P[k][0], 0, P[k][2]] : P[k]; res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ t: Date.now(), p })); return; }
  if (u.pathname === "/api/market-update") { const P = JSON.parse(fs.readFileSync(path.join(here, "fixtures/prices.json"))).p, had = globalThis.MKU && Date.now() - MKU < 9e5; if (!had) globalThis.MKU = Date.now(); res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ now: had ? 0 : 1, wait: 9e5 - (Date.now() - MKU), t: MKU, p: P })); return; }
  if (u.pathname === "/api/start") { for await (const c of req) void c; // as start() in worker/index.js, from the fixtures
    const w = u.searchParams.get("w") || "", fx = (f) => JSON.parse(fs.readFileSync(path.join(here, "fixtures", f))), d = { in: /(?:^|;\s*)bdoct_s=/.test(req.headers.cookie || "") ? 1 : 0 };
    if (w.includes("p")) d.p = { ...fx("prices.json"), region: "eu", t: Date.now() }; if (w.includes("n")) d.n = fx("news.json");
    res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify(d)); return;
  }
  if (u.pathname === "/mcp") { // the connector for Claude, on the same files and fixtures
    let body = ""; for await (const c of req) body += c; const js = (d) => new Response(JSON.stringify(d));
    const r = await mcp(new Request(u, { method: req.method, headers: req.headers, body: req.method === "POST" ? body : undefined }), { url: u,
      env: { ASSETS: { fetch: async (q) => { const f = path.join(root, new URL(q.url).pathname); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response("", { status: 404 }); } } },
      prices: async () => js(JSON.parse(fs.readFileSync(path.join(here, "fixtures/prices.json")))), news: async () => js(JSON.parse(fs.readFileSync(path.join(here, "fixtures/news.json")))) });
    const h = {}; r.headers.forEach((v, k) => (h[k] = v)); res.writeHead(r.status, h); res.end(await r.text()); return;
  }
  if (u.pathname === "/api/ai-chat") {
    let body = ""; for await (const c of req) body += c; const r = await BR.fetch(new Request(u, { method: req.method, headers: req.headers, body }));
    res.writeHead(r.status, { "content-type": "application/json" }); res.end(await r.text()); return;
  }
  if (u.pathname.startsWith("/api/")) {
    let body = ""; for await (const c of req) body += c;
    const r = await A.fetch(new Request(u, { method: req.method, headers: req.headers, body: req.method === "POST" ? body : undefined }));
    const h = {}; r.headers.forEach((v, k) => (h[k] = v)); res.writeHead(r.status, h); res.end(await r.text()); return;
  }
  let f; try { f = path.join(root, decodeURIComponent(u.pathname)); } catch { res.writeHead(400); res.end(); return; } if (!path.extname(f) && fs.existsSync(f + ".html")) f += ".html"; if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(root, "index.html");
  const h = { "content-type": types[path.extname(f)] || "application/octet-stream" };
  if (f.endsWith(".html")) { // same security policy as the live site (public/_headers)
    const csp = (fs.readFileSync(path.join(root, "_headers"), "utf8").match(/Content-Security-Policy: (.*)/) || [])[1];
    if (csp) h["content-security-policy"] = csp;
  }
  res.writeHead(200, h); fs.createReadStream(f).pipe(res);
}).listen(8766, () => console.log("http://localhost:8766"));
