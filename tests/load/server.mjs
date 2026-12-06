// Load-test server: the worker's routing in front, the Accounts DO on its own thread, static files from public/.
//   node tests/load/server.mjs [port]
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { Worker } from "node:worker_threads";
const here = path.dirname(new URL(import.meta.url).pathname), repo = path.resolve(here, "../.."), root = path.join(repo, "public");
const port = +process.argv[2] || 8790;
try { fs.rmSync(path.join(here, ".load.sqlite")); fs.rmSync(path.join(here, ".load.sqlite-wal")); fs.rmSync(path.join(here, ".load.sqlite-shm")); } catch {}
const DO = new Worker(path.join(here, "do-thread.mjs")); let seq = 0; const wait = new Map(); let statsCb = null;
DO.on("message", (m) => { if (m.stats) { statsCb && statsCb(m.stats); return; } const w = wait.get(m.id); wait.delete(m.id); w(m); });
const toDO = (o) => new Promise((r) => { const id = ++seq; wait.set(id, r); DO.postMessage({ id, ...o }); });
// edge cache stand-in: /api/prices, /api/news, /api/grind-rates are answered from cache (as on Cloudflare after the first sweep)
const fx = (f) => fs.readFileSync(path.join(repo, "tests/fixtures", f), "utf8");
const CACHED = { "/api/prices": fx("prices.json"), "/api/news": fx("news.json"), "/api/grind-rates": JSON.stringify({ at: Date.now(), spots: {} }) };
const files = new Map(); const types = { ".html": "text/html", ".json": "application/json", ".js": "text/javascript", ".webp": "image/webp", ".png": "image/png" };
let n = 0, POP = null;
http.createServer({ keepAliveTimeout: 65000 }, async (req, res) => {
  const u = new URL(req.url, "http://x"); n++;
  if (u.pathname === "/_stats") { statsCb = (s) => { statsCb = null; res.end(JSON.stringify({ ...s, inflight: wait.size, front: n })); }; DO.postMessage({ stats: 1 }); return; }
  if (u.pathname === "/_reset") { DO.postMessage({ reset: 1 }); n = 0; POP = null; res.end("ok"); return; }
  if (!process.env.WORKER_SRC && u.pathname === "/api/me" && !/(?:^|;\s*)bdoct_s=/.test(req.headers.cookie || "")) { res.writeHead(200, { "content-type": "application/json" }); res.end('{"user":null}'); return; } // as worker/index.js does
  if (u.pathname === "/_flush") { statsCb = (s) => { statsCb = null; res.end(JSON.stringify(s)); }; DO.postMessage({ flush: 1 }); return; }
  if (!process.env.WORKER_SRC && u.pathname === "/api/popular" && POP) { res.writeHead(200, { "content-type": "application/json" }); res.end(POP); return; } // edge cache, as worker/index.js does
  if (CACHED[u.pathname]) { res.writeHead(200, { "content-type": "application/json" }); res.end(CACHED[u.pathname]); return; }
  if (u.pathname.startsWith("/api/")) {
    let body = ""; for await (const c of req) body += c;
    const h = { ...req.headers }; h["cf-connecting-ip"] = req.headers["x-test-ip"] || "1.1.1.1";
    const r = await toDO({ url: "https://bdocraft.com" + req.url, method: req.method, headers: h, body: req.method === "POST" ? body : "" });
    if (u.pathname === "/api/popular" && r.status === 200) POP = r.body;
    res.writeHead(r.status, { "content-type": "application/json", "x-do-queue": String(r.queued) }); res.end(r.body); return;
  }
  let f = path.join(root, decodeURIComponent(u.pathname)); if (u.pathname === "/") f = path.join(root, "index.html");
  let b = files.get(f); if (!b) { try { b = fs.readFileSync(f); } catch { res.writeHead(404); res.end(); return; } files.set(f, b); }
  res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); res.end(b);
}).listen(port, () => console.log("load server on", port));
