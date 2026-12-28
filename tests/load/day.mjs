// One whole day of visitors against the real worker, on a virtual clock: how much of the Cloudflare Free plan it uses.
//   node tests/load/day.mjs [visitors a day] [new|old] [members %]       WORKER=<other worker folder> for an older one
// "old": how the site asked before 28 Dec 2026 (four requests on opening, visit counts every 3 minutes, prices renewed in background tabs).
// Runs worker/index.js as it is (routing, edge cache per city, both Durable Objects on SQLite); only the outside sites are pretend.
// Counts Worker requests, object requests, rows read (from SQLite's own query plan: a scan counts the whole table) and rows written
// (indexes included), the busiest minute, and the time the accounts object needs per request.
import fs from "node:fs"; import path from "node:path"; import { DatabaseSync } from "node:sqlite"; import { loadWorker, assets } from "../local-worker.mjs";
const here = path.dirname(new URL(import.meta.url).pathname), repo = path.resolve(here, "../.."), W = path.resolve(process.env.WORKER || path.join(repo, "worker"));
const N = +process.argv[2] || 1000, MODE = process.argv[3] || "new", MEMBERS = (process.argv[4] === undefined ? 10 : +process.argv[4]) / 100, NEW = MODE === "new";
let seed = 7; const R = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }, pick = (a, b) => a + R() * (b - a);

// ---- virtual clock
const T0 = Date.UTC(2026, 11, 28, 3), realNow = Date.now.bind(Date); let NOW = T0; Date.now = () => NOW;
const Q = []; let sq = 0; // heap of [time, order, fn]
const less = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
const at = (t, f) => { const e = [t, sq++, f]; let i = Q.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (!less(e, Q[p])) break; Q[i] = Q[p]; i = p; } Q[i] = e; return e; };
const pop = () => { const top = Q[0], e = Q.pop(); if (Q.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= Q.length) break; if (c + 1 < Q.length && less(Q[c + 1], Q[c])) c++; if (!less(Q[c], e)) break; Q[i] = Q[c]; i = c; } Q[i] = e; } return top; };
const realTimeout = globalThis.setTimeout; globalThis.setTimeout = (f, ms = 0) => at(NOW + ms, f); globalThis.clearTimeout = (e) => { if (e) e[2] = () => {}; };

// ---- the outside: edge cache (one per city), market, news
const CITIES = 40, edge = Array.from({ length: CITIES }, () => new Map()); let city = 0;
globalThis.caches = { default: { match: async (r) => { const k = r.url || r, h = edge[city].get(k); if (/news|rates/.test(k)) { if (h) return new Response(NEWS); edge[city].set(k, 1); return undefined; } return h && h.end > NOW ? new Response(h.body) : undefined; }, put: async (r, res) => { if (/news|rates/.test(r.url || r)) return; const age = +(/max-age=(\d+)/.exec(res.headers.get("cache-control")) || [0, 0])[1]; edge[city].set(r.url || r, { body: await res.text(), end: NOW + age * 1000 }); } } };
// (news and grind rates: missing once per city, then always there)
const fx = (f) => fs.readFileSync(path.join(repo, "tests/fixtures", f), "utf8"), PRICES = JSON.parse(fx("prices.json")).p, NEWS = fx("news.json");
let sub = 0, subMax = 0;
globalThis.fetch = async (u, o) => { sub++; subMax = Math.max(subMax, sub); u = String(u.url || u); if (/Trademarket/.test(u)) { const ids = JSON.parse(o.body).searchResult.split(","); return new Response(JSON.stringify({ resultCode: 0, resultMsg: ids.map((i) => { const x = PRICES[i] || [1000, 1, 1]; return `${i}-${x[1]}-${x[0]}-${x[2]}`; }).join("|") })); } return new Response("{}", { status: 503 }); };
console.error = () => {};

// ---- SQLite with Cloudflare's way of counting
const C = { worker: 0, accounts: 0, brain: 0, read: 0, written: 0, ms: 0, by: {}, min: {}, top: {} };
function store() {
  const db = new DatabaseSync(":memory:"), st = new Map(), size = new Map(), idx = new Map();
  const count = (t) => { const s = size.get(t); if (s && s[1] > NOW - 6e5) return s[0]; const n = db.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n; size.set(t, [n, NOW]); return n; };
  const indexes = (t) => { if (!idx.has(t)) idx.set(t, db.prepare(`PRAGMA index_list(${t})`).all().length); return idx.get(t); };
  const exec = (q, ...a) => {
    let s = st.get(q);
    if (!s) { s = { p: db.prepare(q), sel: /^\s*SELECT/i.test(q), scan: [] }; if (/^\s*(SELECT|DELETE|UPDATE)/i.test(q)) for (const r of db.prepare("EXPLAIN QUERY PLAN " + q).all(...a.map(() => null))) { const m = /^SCAN (\w+)/.exec(r.detail); if (m && db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(m[1])) s.scan.push(m[1]); }
      const w = /(?:INTO|UPDATE|FROM)\s+(\w+)/i.exec(q); s.tab = w && w[1]; if (!/^\s*(CREATE|ALTER)/i.test(q)) st.set(q, s); else idx.clear(); }
    let read = s.scan.reduce((n, t) => n + count(t), 0), out;
    if (s.sel) { const r = s.p.all(...a); read += s.scan.length ? 0 : Math.max(1, r.length); out = r; }
    else { const x = s.p.run(...a), n = Number(x.changes || 0); if (n && s.tab && s.tab !== "sqlite_master" && /^\s*(INSERT|DELETE)/i.test(q)) C.written += n * (/ON CONFLICT/i.test(q) ? 1 : 1 + indexes(s.tab)); else C.written += n; read += s.scan.length ? 0 : 1; out = []; }
    C.read += read; const k = q.replace(/\s+/g, " ").slice(0, 70); C.top[k] = (C.top[k] || 0) + read; return { toArray: () => out, [Symbol.iterator]: () => out[Symbol.iterator]() };
  };
  return { sql: { exec }, setAlarm() {}, db };
}

// ---- the worker
const M = await loadWorker(W);
const SA = store(), acc = new M.Accounts({ storage: SA }, {});
const bind = (o, k) => ({ idFromName: () => 1, get: () => ({ fetch: async (r) => { C[k]++; const t = performance.now(), x = await o.fetch(r); C.ms += performance.now() - t; return x; } }) });
const env = { ACCOUNTS: bind(acc, "accounts"), ASSETS: assets };
// accounts that already exist, as many as a site this size would have, with 30 days of visits
const members = Math.round(N * MEMBERS), X = SA.db; X.exec("BEGIN");
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
{ const u = X.prepare("INSERT INTO users(id,name,nick,salt,hash,totp,active,created,email,email_ok) VALUES(?,?,?,'00','00','',1,?,?,1)"), s = X.prepare("INSERT INTO sessions(token,uid,expires) VALUES(?,?,?)"), v = X.prepare("INSERT INTO st_vis(day,vid,src,cc,dev,uid,views) VALUES(?,?,'site','BR','desktop',NULL,5)"), g = X.prepare("INSERT INTO st_page(day,page,views) VALUES(?,?,9)");
  for (let i = 0; i < members * 5; i++) { u.run("user" + i, "user" + i, "nick" + i, T0 - 1e9, `u${i}@x.com`); s.run(await sha("token" + i), "user" + i, T0 + 9e8); }
  for (let d = 1; d <= 30; d++) { const day = new Date(T0 - d * 864e5).toISOString().slice(0, 10); for (let i = 0; i < N; i++) v.run(day, "old" + d + "x" + i); for (let i = 0; i < Math.min(9000, N * 2); i++) g.run(day, "item-" + i); } }
X.exec("COMMIT"); C.read = C.written = 0; C.top = {};

async function ask(name, p, who, body) {
  C.worker++; C.by[name] = (C.by[name] || 0) + 1; const m = Math.floor((NOW - T0) / 60000); C.min[m] = (C.min[m] || 0) + 1; city = who.city; sub = 0;
  const r = await M.default.fetch(new Request("https://bdocraft.com" + p, { method: body ? "POST" : "GET", headers: { "CF-Connecting-IP": who.ip, "user-agent": "Mozilla/5.0 Chrome", ...(body ? { "content-type": "application/json" } : {}), ...(who.member != null ? { cookie: "bdoct_s=token" + who.member } : {}) }, body: body ? JSON.stringify(body) : undefined }), env, { waitUntil: (p) => p });
  const t = await r.text(); if (r.status >= 500) C.by["error " + name] = (C.by["error " + name] || 0) + 1; return t ? JSON.parse(t) : null;
}
// ---- one visitor: opens the site (or lands on a recipe page from Google), looks at some pages, hides the tab now and then, some leave it open
async function visitor(i) {
  const member = i < members ? i : null, back = R() < .3, who = { ip: `10.${i >> 16}.${(i >> 8) & 255}.${i & 255}`, city: Math.floor(R() * R() * CITIES), member }, vid = "visitor" + String(i).padStart(8, "0");
  let q = [], sent = back || member != null ? NOW - 864e5 : 0; const hit = async (max) => { while (q.length) { sent = NOW; await ask("hit", "/api/hit", who, { v: vid, ps: q.splice(0, 50) }); if (!max) break; } };
  const quiet = () => NOW - sent < 6e5;
  const ready = () => !quiet() && q.length >= 8; // flushHits() in src/js/18-accounts.js
  const show = (p) => q.push(p);
  const landed = R() < .25, app = !landed || R() < .5, pages = 2 + Math.floor(R() * R() * 24), left = R() < .15 ? pick(1, 8) * 36e5 : 0;
  if (landed) { show("page:recipe:item-" + Math.floor(R() * 600)); if (!NEW) { await ask("me", "/api/me", who); await hit(); } else if (!quiet()) await hit(); if (!app) return; }
  if (NEW) { if (member != null) await ask("me", "/api/me", who); const w = back ? "pg" : "png", d = await ask("start", "/api/start?w=" + w, who, { v: vid, ps: [...q.splice(0, 49), "tab:Home"] }); sent = NOW; for (const [l, p] of [["p", "prices"], ["n", "news"], ["g", "grind-rates"]]) if (w.includes(l) && !d[l]) await ask(p, "/api/" + p, who); }
  else { if (!back || member != null) await ask("me", "/api/me", who); for (const p of back ? ["prices", "grind-rates"] : ["prices", "news", "grind-rates", "popular"]) await ask(p, "/api/" + p, who); }
  let price = NOW, t = 0, last = NOW;
  const step = async (n) => {
    if (n >= pages) { if (NEW ? ready() : q.length) await hit(); if (left && !NEW) for (let h = 1; h * 18e5 < left; h++) at(NOW + h * 18e5, () => ask("prices", "/api/prices", who)); return; }
    show("item-" + Math.floor(R() * R() * 8000));
    if (member != null && R() < .3) await ask("save", "/api/favs", who, { favs: ["beer", "item-" + n] });
    if (NOW - last > (NEW ? 6e4 : 18e4)) { last = NOW; if (!NEW || ready()) await hit(); }
    if (R() < .25 && (!NEW || ready())) await hit(); // switched to the game: tab hidden
    if (NOW - price > 18e5) { price = NOW; await ask("prices", NEW ? "/api/prices" : "/api/prices", who); }
    at(NOW + pick(5, 110) * 1000, () => step(n + 1));
  };
  await step(0);
}
// ---- the day: most people come in the evening
for (let i = 0; i < N; i++) { const h = (12 + 8 * (R() + R() + R() - 1.5) * 1.6 + 24) % 24; at(T0 + h * 36e5, () => visitor(i)); }
const t0 = performance.now(); let n = 0;
while (Q.length && Q[0][0] < T0 + 864e5) { const e = pop(); NOW = e[0]; await e[2](); if (++n % 5000 === 0) await new Promise((r) => setImmediate(r)); }
const peak = Math.max(...Object.values(C.min)), pct = (v, lim) => `${v.toLocaleString("en-US")} (${(v / lim * 100).toFixed(1)}% of the free day)`;
console.log(`${N.toLocaleString("en-US")} visitors in a day, ${MODE} client, ${members} logged in`);
console.log("  Worker requests  ", pct(C.worker, 1e5), "·", (C.worker / N).toFixed(2), "per visitor");
console.log("  Object requests  ", pct(C.accounts, 1e5));
console.log("  Rows read        ", pct(C.read, 5e6)); console.log("  Rows written     ", pct(C.written, 1e5));
console.log("  Busiest minute   ", peak, "requests =", (peak / 60).toFixed(1), "a second · accounts object", (C.ms / Math.max(1, C.accounts)).toFixed(2), "ms each · most outgoing requests in one call", subMax);
console.log("  By address       ", Object.entries(C.by).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + " " + v).join(", "));
console.log("  Most rows read by", Object.entries(C.top).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${v} ${k}`).join(" | "));
console.log("  took", ((performance.now() - t0) / 1000).toFixed(1), "s"); process.exit(0);
