// BDO Crafting Table — Cloudflare Worker.
// Static files come from ./public; /api/* goes to one SQLite Durable Object that keeps
// accounts (username + password, optional TOTP 2FA, e-mail codes), sessions, suggestions, stats and donations.
import { DurableObject } from "cloudflare:workers";
import { SCHEMA } from "./schema.js"; // generated from shared/schema.json by build.py
import { news, NEWS_KEY, useEnv, keepOfficial } from "./news.js";
import { buffs } from "./buffs.js";
import { PushBase, rulesOf } from "./push.js";
import { mcp } from "./mcp.js"; // the connector for Claude (https://bdocraft.com/mcp)
import { chat, quotaErr, MODELS } from "./chat.js"; // the free AI of Ancient Adventurer

/* the account object only gets addresses it answers: anything else ends here, without spending its daily requests */
const ACCOUNT_API = /^\/api\/(me|hit|ai-log|ai-logs|ai-share|stats|skills|favs|journals|codex|prefs|push|news-keep|gear|class|donate|nickname|register|register\/confirm|login|logout|reset\/start|reset\/finish|email|email\/confirm|2fa\/off|2fa\/on|account\/delete|suggestions|suggestions\/\d{1,9})$/;
const hasSession = (request) => /(?:^|;\s*)bdoct_s=/.test(request.headers.get("cookie") || "");
/* who is asking, for the limits: the IPv4 address, or the first half of an IPv6 one (one connection owns all the rest) */
const clientIp = (request) => {
  const ip = request.headers.get("CF-Connecting-IP") || "?"; if (!ip.includes(":")) return ip;
  const [a, b] = ip.toLowerCase().split("::"), h = a ? a.split(":") : [], t = b ? b.split(":") : [];
  return (b === undefined ? h : [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t]).slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":") + "::";
};

/* Cloudflare's rate limiting rule can ask "are you human?" only on a page, never inside a request of the page. The site opens this address
   when that happens (src/js/06c-check.js): the visitor answers there, then this says so and closes. */
const CHECKED = `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>BDO Crafting Table</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f1116;color:#e6eaf2;font:18px system-ui,sans-serif;text-align:center}</style><p>All good, thank you. You can close this tab.</p><script>try{new BroadcastChannel("bdoct-check").postMessage(1)}catch(e){}setTimeout(function(){close()},1200)</script></html>`;
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url); useEnv(env);
    if (url.pathname === "/mcp") return mcp(request, { env, url, news, prices: () => prices(request, env, new URL("/api/prices", url)) });
    if (url.pathname === "/api/ai-chat" && request.method === "POST") return secure(await env.BRAIN.get(env.BRAIN.idFromName("main")).fetch(request));
    if (url.pathname === "/api/prices") return prices(request, env, url);
    if (url.pathname === "/api/stock") return stock(url);
    if (url.pathname === "/api/market-update" && request.method === "POST") return marketUpdate(env, url);
    if (url.pathname === "/api/grind-rates") return grindRates();
    if (url.pathname === "/api/news") return news();
    if (url.pathname === "/api/check") return new Response(CHECKED, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-frame-options": "DENY", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'sha256-12pffFq9CEd1flAyRQHrqVORE5uBNjL1WOnKhEb+Zv4='" } });
    if (url.pathname === "/api/buffs") return buffs(url.searchParams.get("why") === "1");
    if (url.pathname === "/api/stripe-webhook" && request.method === "POST") return stripeWebhook(request, env);
    // no session cookie: not logged in — answered here, without waking the accounts object
    if (url.pathname === "/api/me" && request.method === "GET" && !hasSession(request)) return secure(json({ user: null }));
    if (url.pathname === "/api/start" && (request.method === "GET" || request.method === "POST")) {
      if (request.method === "POST") { // the visit count comes along (body as in /api/hit), so opening the site is one request, not two
        const body = +(request.headers.get("content-length") || 0) <= 4096 ? await request.text() : "", h = new Headers(request.headers);
        if (request.cf && request.cf.country) h.set("cf-ipcountry", request.cf.country);
        if (body && body.length <= 4096) ctx.waitUntil(env.ACCOUNTS.get(env.ACCOUNTS.idFromName("main")).fetch(new Request(new URL("/api/hit", url), { method: "POST", headers: h, body })).catch(() => {}));
      }
      return secure(await start(request, env, url));
    }
    if (url.pathname.startsWith("/api/")) {
      if (!ACCOUNT_API.test(url.pathname)) return secure(json({ error: "Not found." }, 404));
      const stub = env.ACCOUNTS.get(env.ACCOUNTS.idFromName("main"));
      return secure(await stub.fetch(request));
    }
    return env.ASSETS.fetch(request);
  },
};

/* everything a page needs when it opens, in one request (a free Worker has 100,000 requests a day):
   /api/start?w=png → {"in":0|1,"p":prices,"n":news,"g":grind rates}. "in": the browser has a session cookie, so it should ask /api/me.
   Each part is the text its own address answers. A price sweep uses nearly all of the 50 outgoing requests one call may make,
   so when that happens the other parts are left out and the page asks for them on their own. */
async function start(request, env, url) {
  const w = url.searchParams.get("w") || "", out = [`"in":${hasSession(request) ? 1 : 0}`];
  const cached = async (k) => { try { const r = await caches.default.match(new Request(k)); return r ? r.text() : null; } catch { return null; } };
  let swept = false;
  const add = async (l, key, get) => {
    if (swept || !w.includes(l)) return;
    let t = await cached(key); const before = sweeps;
    if (l === "n") t = null; // news() uses the same copy, with the newest coupons in it
    if (!t) { try { const r = await get(); if (r.ok) t = await r.text(); } catch { /* asked again on its own */ } if (l === "p" && sweeps !== before) swept = true; }
    if (t) out.push(`"${l}":${t}`);
  };
  await add("p", PRICES_KEY("eu"), () => prices(request, env, new URL("/api/prices", url)));
  await add("n", NEWS_KEY, news);
  await add("g", RATES_KEY, grindRates);
  return new Response(`{${out.join(",")}}`, { headers: { "content-type": "application/json", "cache-control": "no-store" } });
}
const RATES_KEY = "https://cache.bdoct/grind-rates-v1", PRICES_KEY = (region) => `https://cache.bdoct/prices-${region}-v3`;

// API answers get the same safety headers as the static files (public/_headers)
function secure(res) {
  const r = new Response(res.body, res);
  r.headers.set("X-Content-Type-Options", "nosniff");
  r.headers.set("X-Frame-Options", "DENY");
  r.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  r.headers.set("Cache-Control", r.headers.get("Cache-Control") || "no-store");
  return r;
}

// ---------------------------------------------------------------- donations (Stripe)
// Secrets set in Cloudflare (Worker → Settings → Variables and Secrets): STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET.
// Stripe calls /api/stripe-webhook when a payment finishes; the signature proves it came from Stripe,
// then the donor's account (sent to Stripe as client_reference_id) is marked as a donor: no ads, "Donator" tag.
async function stripeWebhook(request, env) {
  const raw = await request.text(), sig = request.headers.get("stripe-signature") || "";
  if (!env.STRIPE_WEBHOOK_SECRET) return new Response("not set up", { status: 503 });
  const parts = Object.fromEntries(sig.split(",").map((x) => x.split("=")).filter((x) => x.length === 2 && x[0] === "t"));
  const v1 = sig.split(",").filter((x) => x.startsWith("v1=")).map((x) => x.slice(3));
  const t = +parts.t;
  if (!t || !v1.length || Math.abs(Date.now() / 1000 - t) > 600) return new Response("bad signature", { status: 400 });
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.STRIPE_WEBHOOK_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = [...new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(t + "." + raw)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (!v1.some((x) => same(x, mac))) return new Response("bad signature", { status: 400 });
  let ev; try { ev = JSON.parse(raw); } catch { return new Response("bad json", { status: 400 }); }
  const o = ev && ev.data && ev.data.object;
  if (o && (ev.type === "checkout.session.completed" || ev.type === "checkout.session.async_payment_succeeded") && o.payment_status === "paid") {
    const uid = String((o.metadata && o.metadata.uid) || o.client_reference_id || "").toLowerCase();
    const stub = env.ACCOUNTS.get(env.ACCOUNTS.idFromName("main"));
    await stub.recordDonation(String(o.id), uid, Math.round(+o.amount_total || 0), String(o.currency || ""));
  }
  return new Response("ok");
}

// ---------------------------------------------------------------- grind drop rates
// garmoth.com Grind Tracker community averages (items/hour per spot, no buffs). garmoth resets a
// spot's window after patches that change it. Refreshed at most once a day per edge location;
// the site falls back to the copy bundled in game.json if this fails.
async function grindRates() {
  const cache = caches.default;
  const key = new Request(RATES_KEY);
  const hit = await cache.match(key);
  if (hit) return new Response(await hit.text(), { headers: { "content-type": "application/json", "cache-control": "public, max-age=3600" } });
  let body = "{}", ok = false;
  try {
    const r = await fetch("https://api.garmoth.com/api/grind-tracker/collective/all", {
      headers: { accept: "application/json", "user-agent": "bdo-crafting-table (+https://bdocraft.com)" },
    });
    const d = await r.json();
    const out = {};
    for (const x of d.data || []) {
      const drops = (x.drops || []).filter((y) => y.hourly_rate > 0)
        .map((y) => [y.main_key, +Number(y.hourly_rate).toPrecision(4), y.is_trash ? 1 : 0]);
      if (drops.length) out[x.grindspot_id] = [x.start_date, x.end_date, Math.round((x.total_minutes || 0) / 60), x.total_sessions || 0, drops];
    }
    if (Object.keys(out).length > 20) { body = JSON.stringify({ at: Date.now(), spots: out }); ok = true; }
  } catch { /* keep the bundled copy */ }
  const res = new Response(body, { headers: { "content-type": "application/json", "cache-control": `public, max-age=${ok ? 86400 : 600}` } });
  await cache.put(key, res.clone());
  return new Response(body, { headers: { "content-type": "application/json", "cache-control": "public, max-age=3600" } });
}

// ---------------------------------------------------------------- Central Market prices
// One upstream sweep per region every 30 minutes, shared by every visitor through the edge cache.
// the site uses the EU Central Market only
const REGIONS = { eu: "eu-trade.naeu.playblackdesert.com" };
// several visitors arriving together after the cache expires share one sweep (per Worker instance)
let sweeps = 0, pricesBusy = null, pricesMem = null; // pricesMem: this instance's own copy, for addresses without an edge cache (*.workers.dev)
async function prices(request, env, url) {
  if (pricesBusy) { const body = await pricesBusy.catch(() => null); if (body) return new Response(body, { headers: { "content-type": "application/json", "cache-control": "public, max-age=60" } }); }
  const run = pricesSweep(request, env, url);
  pricesBusy = run.then((r) => r.clone().text());
  try { return await run; } finally { setTimeout(() => { pricesBusy = null; }, 0); }
}
async function pricesSweep(request, env, url) {
  const region = REGIONS[url.searchParams.get("region")] ? url.searchParams.get("region") : "eu";
  const cache = caches.default;
  const key = new Request(PRICES_KEY(region));
  const hit = await cache.match(key);
  if (hit) return new Response(await hit.text(), { headers: { "content-type": "application/json", "cache-control": "public, max-age=60" } });
  if (pricesMem && pricesMem.end > Date.now()) { // this instance swept a moment ago, for a place whose cache is empty
    await cache.put(key, new Response(pricesMem.body, { headers: { "content-type": "application/json", "cache-control": "public, max-age=600" } }));
    return new Response(pricesMem.body, { headers: { "content-type": "application/json", "cache-control": "public, max-age=60" } });
  }
  // market-ids.json is written by build.py: just the ids sold on the market (game.json is 3 MB)
  let ids;
  try { ids = (await (await env.ASSETS.fetch(new Request(new URL("/market-ids.json", url)))).json()).map(String); }
  catch { const g = await (await env.ASSETS.fetch(new Request(new URL("/game.json", url)))).json(); ids = Object.entries(g.items).filter(([, v]) => v.mc).map(([k]) => k).sort((a, b) => a - b); }
  const out = {};
  const parse = (msg) => {
    for (const row of String(msg || "").split("|")) {
      const f = row.split("-").map(Number);
      if (f.length >= 4 && f[0]) out[f[0]] = [f[2], f[1], f[3]]; // [price, stock, total trades]
    }
  };
  // the market answers "too many results" above ~100-150 ids per search, and a free Worker
  // may make at most 50 outgoing requests, and the cache and the id list use three, so: 120 ids per request, at most 46 requests.
  const chunks = [];
  for (let i = 0; i < ids.length && chunks.length < 46; i += 120) chunks.push(ids.slice(i, i + 120));
  const failed = []; sweeps++;
  await Promise.all(chunks.map(async (c) => {
    try {
      const r = await fetch(`https://${REGIONS[region]}/Trademarket/GetWorldMarketSearchList`, {
        method: "POST", headers: { "content-type": "application/json", "user-agent": "BlackDesert" },
        body: JSON.stringify({ searchResult: c.join(",") }),
      });
      const txt = await r.text();
      let d = {};
      try { d = JSON.parse(txt); } catch { /* not JSON */ }
      if (d.resultCode === 0) { parse(d.resultMsg); return; }
      failed.push(`${r.status} code=${d.resultCode} ${String(d.resultMsg || txt).slice(0, 80)}`);
    } catch (e) { failed.push("error " + e.message); }
  }));
  const diag = { requests: chunks.length, failed: failed.length, skipped: Math.max(0, ids.length - chunks.length * 120), sample: failed.slice(0, 3) };
  const res = new Response(JSON.stringify({ region, t: Date.now(), n: Object.keys(out).length, diag, p: out }), {
    headers: { "content-type": "application/json", // a partial sweep is retried sooner
    "cache-control": `public, max-age=${!Object.keys(out).length ? 30 : failed.length ? 120 : 1800}` },
  });
  await cache.put(key, res.clone());
  // browsers keep it only a minute; the edge copy above is what saves the market from load
  const body = await res.text();
  if (Object.keys(out).length && !failed.length) pricesMem = { body, end: Date.now() + 10 * 60000 };
  return new Response(body, { headers: { "content-type": "application/json", "cache-control": "public, max-age=60" } });
}

/* /api/stock?ids=9064,9065: price and stock of up to 120 items, for the button of a recipe or of the shopping list.
   An answer is kept 2 minutes: that is the button's wait, and who opens the same recipe meanwhile gets the same copy. At most 200 reads a minute per Worker instance. */
let stockWin = 0, stockN = 0;
async function stock(url) {
  const ids = [...new Set((url.searchParams.get("ids") || "").split(","))].filter((x) => /^[1-9]\d{0,7}$/.test(x)).sort((a, b) => a - b);
  const head = { "content-type": "application/json", "cache-control": "no-store" };
  const no = (error, status) => new Response(JSON.stringify({ error }), { status, headers: head });
  if (!ids.length || ids.length > 120) return no("1 to 120 ids", 400);
  const key = new Request(`https://cache.bdoct/stock-v1?${ids.join(",")}`), hit = await caches.default.match(key);
  if (hit) return new Response(await hit.text(), { headers: head });
  const m = Math.floor(Date.now() / 60000); if (m !== stockWin) { stockWin = m; stockN = 0; }
  if (++stockN > 200) return no("busy", 429);
  let d = null;
  try {
    const r = await fetch(`https://${REGIONS.eu}/Trademarket/GetWorldMarketSearchList`, { method: "POST", headers: { "content-type": "application/json", "user-agent": "BlackDesert" }, body: JSON.stringify({ searchResult: ids.join(",") }) });
    d = JSON.parse(await r.text());
  } catch { /* down, or not JSON */ }
  if (!d || d.resultCode !== 0) return no("the market didn't answer", 502);
  const p = {};
  for (const row of String(d.resultMsg || "").split("|")) { const f = row.split("-").map(Number); if (f.length >= 4 && f[0]) p[f[0]] = [f[2], f[1], f[3]]; }
  const body = JSON.stringify({ t: Date.now(), p });
  await caches.default.put(key, new Response(body, { headers: { "content-type": "application/json", "cache-control": "public, max-age=120" } }));
  return new Response(body, { headers: head });
}

/* POST /api/market-update: the AFK Planner's button. The whole market is read again and everybody gets it; then nobody can for 15 minutes.
   The Push object is a single one for the whole site, so the wait holds everywhere. */
async function marketUpdate(env, url) {
  const head = { "content-type": "application/json", "cache-control": "no-store" };
  if (!env.PUSH) return new Response('{"error":"Not available here."}', { status: 503, headers: head });
  const ids = await (await env.ASSETS.fetch(new Request(new URL("/market-ids.json", url)))).json();
  const r = await env.PUSH.get(env.PUSH.idFromName("main")).market(ids.map(String));
  if (!r) return new Response('{"error":"the market didn\'t answer"}', { status: 502, headers: head });
  // the copy every visitor gets, when this one is newer
  const key = new Request(PRICES_KEY("eu")), hit = await caches.default.match(key), had = hit ? +(/"t":(\d+)/.exec(await hit.text()) || [])[1] || 0 : 0;
  const left = Math.floor((r.t + 1800000 - Date.now()) / 1000);
  if (r.t > had && left > 0) { const b = JSON.stringify({ region: "eu", t: r.t, n: Object.keys(r.p).length, p: r.p }); pricesMem = { body: b, end: Date.now() + Math.min(left, 600) * 1000 };
    await caches.default.put(key, new Response(b, { headers: { "content-type": "application/json", "cache-control": `public, max-age=${left}` } })); }
  return new Response(JSON.stringify(r), { headers: head });
}

const enc = new TextEncoder();
const ISSUER = "BDO Crafting Table";
const SESSION_DAYS = 30;
const LOCK_AFTER = 8, LOCK_MIN = 15;
const STAT_ROWS = 45000; // rows a day the visit counter may write: the free plan has 100,000 for everything, and accounts must keep saving
const SAVES = new Set(["/api/skills", "/api/favs", "/api/journals", "/api/codex", "/api/prefs", "/api/push", "/api/news-keep", "/api/gear", "/api/class", "/api/nickname"]);

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const rand = (n) => crypto.getRandomValues(new Uint8Array(n));
const b64url = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const sha256 = async (s) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
function same(a, b) { // constant-time string compare
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function hashPassword(password, saltHex) {
  const salt = saltHex ? Uint8Array.from(saltHex.match(/../g).map((h) => parseInt(h, 16))) : rand(16);
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, key, 256);
  return { salt: hex(salt), hash: hex(bits) };
}
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function base32(u8) {
  let bits = 0, val = 0, out = "";
  for (const b of u8) { val = (val << 8) | b; bits += 8; while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  return out;
}
function unbase32(s) {
  let bits = 0, val = 0; const out = [];
  for (const ch of s.replace(/=+$/, "")) { val = (val << 5) | B32.indexOf(ch); bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
  return new Uint8Array(out);
}
async function hotp(secret, counter) {
  const key = await crypto.subtle.importKey("raw", unbase32(secret), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const msg = new ArrayBuffer(8); const dv = new DataView(msg);
  dv.setUint32(0, Math.floor(counter / 2 ** 32)); dv.setUint32(4, counter >>> 0);
  const h = new Uint8Array(await crypto.subtle.sign("HMAC", key, msg));
  const o = h[19] & 15;
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1e6).padStart(6, "0");
}
// returns the matched time step, or 0 when the code is wrong or already used
async function checkTotp(secret, code, lastStep) {
  if (!/^\d{6}$/.test(code || "")) return 0;
  const now = Math.floor(Date.now() / 30000);
  for (const w of [0, -1, 1]) {
    const step = now + w;
    if (step <= lastStep) continue;
    if (same(await hotp(secret, step), code)) return step;
  }
  return 0;
}
// site owner — the only administrator (sees and manages every suggestion)
const ADMINS = ["oenningxp"];
const validName = (u) => typeof u === "string" && /^[A-Za-z0-9_]{3,20}$/.test(u);
// main class shown on the profile button
const CLASSES = SCHEMA.classes.map((c) => c.toLowerCase());
// life skills: { cooking: 1..180, ... } (Beginner 1 = 1 … Guru 100 = 180)
const LIFESKILLS = SCHEMA.lifeSkills.map((c) => c.toLowerCase());
function cleanSkills(o) {
  const r = {};
  if (o && typeof o === "object") for (const k of LIFESKILLS) {
    const v = Math.floor(Number(o[k]));
    if (v >= 1 && v <= 180) r[k] = v;
  }
  return r;
}
function parseSkills(t) { try { return cleanSkills(JSON.parse(t || "{}")); } catch { return {}; } }
/* total AP / DP from the gear window */
const GEAR_SLOTS = SCHEMA.gearSlots;
// gear: manual AP/DP totals + equipment slots {slot: [item id, enhancement 0–25]}
function parseGear(t) {
  try {
    const o = JSON.parse(t || "{}"), n = v => Math.max(0, Math.min(9999, Math.round(+v || 0))), eq = {};
    for (const k of GEAR_SLOTS) { const e = o.eq && o.eq[k]; if (Array.isArray(e) && Number.isInteger(+e[0]) && +e[0] > 0 && +e[0] < 1e8) { eq[k] = [+e[0], Math.max(0, Math.min(25, Math.round(+e[1] || 0)))]; const c = Math.max(0, Math.min(20, Math.round(+e[2] || 0))); if (c) eq[k].push(c); } }
    const jr = Array.isArray(o.jr) ? [...new Set(o.jr.filter(x => typeof x === "string" && /^[a-z0-9-]{1,20}$/.test(x)))].slice(0, 40) : [];
    const id = x => { x = Math.round(+x || 0); return x > 0 && x < 1e10 ? x : 0; };
    const crs = {}; for (const n of [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,30,31,32,33,34,35]) { const v = id(o.crs && o.crs[n]); if (v) crs[n] = v; }
    const gcr = {}; for (const k of ["helmet", "armor", "gloves", "shoes", "main", "awak", "sub"]) { const a = o.gcr && Array.isArray(o.gcr[k]) ? o.gcr[k].slice(0, 5).map(id) : []; if (a.some(Boolean)) gcr[k] = a; }
    const gp = {}; for (const k of ["dr", "hp", "hap", "hev", "acc"]) { const v = Math.max(0, Math.min(5, Math.round(+(o.gp && o.gp[k]) || 0))); if (v) gp[k] = v; }
    const gf = Math.max(0, Math.min(1e7, Math.round(+o.gf || 0)));
    const pas = {}; if (o.pas && typeof o.pas === "object") for (const [k, v] of Object.entries(o.pas).slice(0, 80)) { const n = Math.max(0, Math.min(40, Math.round(+v || 0))); if (/^\d{1,7}$/.test(k) && n) pas[k] = n; }
    const cons = Array.isArray(o.cons) ? [...new Set(o.cons.map(id).filter(Boolean))].slice(0, 40) : [];
    const ls = {}; for (const k of ["art1", "art2"]) { const a = o.ls && Array.isArray(o.ls[k]) ? o.ls[k] : []; ls[k] = [id(a[0]), id(a[1])]; }
    const lv = Math.max(0, Math.min(80, Math.round(+o.lv || 0)));
    const sap = {}; if (o.sap && typeof o.sap === "object") for (const k of ["monster", "kama", "demi", "human", "edania", "normal", "adventure"]) sap[k] = n(o.sap[k]);
    // life skill gear & buffs: {pct:{skill:%}, eq:{slot:[id,level]}, cr:[ids], ls:[4 ids], cons:[ids], gb:[guild skill keys]}
    const L = o.life && typeof o.life === "object" ? o.life : {}, life = { pct: {}, eq: {}, cr: [], ls: [0, 0, 0, 0], cons: [], gb: [] };
    if (L.pct && typeof L.pct === "object") for (const k of LIFESKILLS) { const v = +L.pct[k]; if (v > 0 && v < 100) life.pct[k] = Math.round(v * 1000) / 1000; }
    // slots: cl_<skill> clothes, tl_<skill> life tools, g100–g105 gathering tools, plus the shared ones
    if (L.eq && typeof L.eq === "object") for (const [k, e] of Object.entries(L.eq).slice(0, 60)) {
      if (!/^(cl_[a-z]{4,12}|tl_[a-z]{4,12}|g10[0-5]|rod|neck|ear1|ear2|ring1|ring2|belt|alch|art1|art2|book|knot|orb|carrier|armor|tool|gtool)$/.test(k)) continue;
      if (Array.isArray(e) && id(e[0])) life.eq[k] = [id(e[0]), Math.max(0, Math.min(25, Math.round(+e[1] || 0)))];
    }
    if (Array.isArray(L.cr)) life.cr = L.cr.map(id).filter(Boolean).slice(0, 24);
    if (Array.isArray(L.ls)) life.ls = [0, 1, 2, 3].map(i => id(L.ls[i]));
    // one gear board per life skill: sets[skill] = {eq:{slot:[id,level]}, cr:[ids], ls:[4 ids]}
    if (L.sets && typeof L.sets === "object") {
      life.sets = {};
      for (const sk of LIFESKILLS) {
        const S = L.sets[sk]; if (!S || typeof S !== "object") continue;
        const o2 = { eq: {}, cr: [], ls: [0, 0, 0, 0] };
        if (S.eq && typeof S.eq === "object") for (const [k, e] of Object.entries(S.eq).slice(0, 30)) {
          if (!/^(armor|main|awak|sub|helmet|gloves|shoes|neck|ear1|ear2|ring1|ring2|belt|alch|art1|art2|book|knot|orb|carrier)$/.test(k)) continue;
          if (Array.isArray(e) && id(e[0])) o2.eq[k] = [id(e[0]), Math.max(0, Math.min(25, Math.round(+e[1] || 0)))];
        }
        if (Array.isArray(S.cr)) o2.cr = S.cr.map(id).filter(Boolean).slice(0, 24);
        if (Array.isArray(S.ls)) o2.ls = [0, 1, 2, 3].map(i => id(S.ls[i]));
        if (Array.isArray(S.cons)) o2.cons = [...new Set(S.cons.map(id).filter(Boolean))].slice(0, 40);
        if (Array.isArray(S.gb)) o2.gb = [...new Set(S.gb.filter(x => typeof x === "string" && /^[a-z]{1,12}$/.test(x)))].slice(0, 10);
        life.sets[sk] = o2;
      }
      if (LIFESKILLS.includes(L.act)) life.act = L.act;
    }
    if (Array.isArray(L.cons)) life.cons = [...new Set(L.cons.map(id).filter(Boolean))].slice(0, 40);
    if (Array.isArray(L.gb)) life.gb = [...new Set(L.gb.filter(x => typeof x === "string" && /^[a-z]{1,12}$/.test(x)))].slice(0, 10);
    // gv: which gear data file the AP/DP/sap totals were counted with (the site recounts when it changes)
    const gv = /^gear-[0-9a-f]{8}\.json$/.test(o.gv || "") ? o.gv : "";
    return { ap: n(o.ap), dp: n(o.dp), eq, jr, crs, gcr, gp, gf, pas, cons, cof: o.cof ? 1 : 0, ls, lv, sap, spec: o.spec === "succ" ? "succ" : "awak", life, gv };
  } catch { return { ap: 0, dp: 0, eq: {}, jr: [], crs: {}, gcr: {}, gp: {}, gf: 0, pas: {}, cons: [], ls: { art1: [0, 0], art2: [0, 0] }, lv: 0, sap: {} }; }
}
// nickname: what other people see; never the login name
const cleanNick = (n) => String(n || "").replace(/\s+/g, " ").trim();
const validNick = (n) => /^[\p{L}\p{N}_\- ]{3,24}$/u.test(n);
const validPass = (p) => typeof p === "string" && p.length >= 10 && p.length <= 200;
const cleanEmail = (e) => String(e || "").trim().toLowerCase();
const validEmail = (e) => e.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
// what the browser gets about its own account (never the 2FA secret or the login name)
// key: a short fingerprint of the login name, so the site can tell accounts apart without seeing the name
const ukey = (id) => { let h = 2166136261; for (const c of String(id || "")) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const parseFavs = (t) => { try { const a = JSON.parse(t || "[]"); return Array.isArray(a) ? [...new Set(a.filter((x) => typeof x === "string" && /^[a-z0-9-]{1,120}$/.test(x)))].slice(0, 300) : []; } catch { return []; } };
// Treasure Codex: {t:{treasure:{o:{piece:n},c:{material:n},d:"2026-12-27",m:time}}}; anything else is dropped
const parseCodex = (t) => {
  const out = { t: {} }; let a; try { a = JSON.parse(t || "{}"); } catch { return out; }
  const map = (o) => { const r = {}; if (o && typeof o === "object") for (const [k, v] of Object.entries(o).slice(0, 40)) if (/^[a-z0-9]{1,10}$/.test(k) && v > 0 && v <= 99999) r[k] = Math.floor(v); return r; };
  if (a && a.t && typeof a.t === "object") for (const [k, x] of Object.entries(a.t).slice(0, 20)) {
    if (!/^[a-z-]{3,40}$/.test(k) || !x || typeof x !== "object") continue;
    const e = out.t[k] = { o: map(x.o), c: map(x.c), m: Math.max(0, Math.min(Date.now() + 864e5, Math.floor(+x.m) || 0)) };
    if (/^20\d\d-\d\d-\d\d$/.test(x.d)) e.d = x.d;
  }
  return out;
};
// Journals: {d:{questGroup:[page numbers]}, m:time}
const parseJournal = (t) => {
  const out = { d: {}, m: 0 }; let a; try { a = JSON.parse(t || "{}"); } catch { return out; }
  if (!a || typeof a !== "object" || !a.d || typeof a.d !== "object") return out;
  for (const [g, l] of Object.entries(a.d).slice(0, 600)) if (/^\d{1,5}$/.test(g) && Array.isArray(l)) {
    const n = [...new Set(l.filter((x) => Number.isInteger(x) && x > 0 && x < 10000))].slice(0, 300); if (n.length) out.d[g] = n;
  }
  out.m = Math.max(0, Math.min(Date.now() + 864e5, Math.floor(+a.m) || 0));
  return out;
};
// Buffs and shopping list: {b:{goal,off,on,pick,calc,m}, l:{i:{item:amount},town,m}}; anything else is dropped
const parsePrefs = (t) => {
  let a; try { a = JSON.parse(t || "{}"); } catch { return {}; } if (!a || typeof a !== "object") return {};
  const out = {}, tm = (x) => Math.max(0, Math.min(Date.now() + 864e5, Math.floor(+x) || 0)), B = a.b, L = a.l;
  const flags = (o) => { const r = {}; if (o && typeof o === "object") for (const [k, v] of Object.entries(o).slice(0, 40)) if (/^[a-z0-9]{1,10}$/.test(k) && v) r[k] = 1; return r; };
  if (B && typeof B === "object") {
    const pick = {}; if (B.pick && typeof B.pick === "object") for (const [k, o] of Object.entries(B.pick).slice(0, 24)) if (/^(lt|exp)[a-z]{3,12}$/.test(k) && o && typeof o === "object") {
      const r = {}; for (const [s, n] of Object.entries(o).slice(0, 30)) if (/^[a-z0-9]{1,10}$/.test(s) && typeof n === "string" && n.length <= 80) r[s] = n; pick[k] = r; }
    out.b = { goal: B.goal === "exp" ? "exp" : "lt", off: flags(B.off), on: flags(B.on), pick, calc: B.calc ? 1 : 0, m: tm(B.m) };
  }
  if (L && typeof L === "object") {
    const i = {}; if (L.i && typeof L.i === "object") for (const [k, v] of Object.entries(L.i).slice(0, 100)) if (/^[a-z0-9-]{1,120}$/.test(k) && v >= 1 && v <= 1e8) i[k] = Math.floor(v);
    out.l = { i, town: typeof L.town === "string" ? L.town.slice(0, 40) : "", m: tm(L.m) };
  }
  // every other setting: only known keys, only plain values, no text that could carry HTML
  const txt = (x) => x.length <= 120 && !/[<>"`]/.test(x), plain = (x, deep) => {
    if (typeof x === "boolean" || (typeof x === "number" && Number.isFinite(x)) || (typeof x === "string" && txt(x))) return x;
    if (!x || typeof x !== "object" || deep > 2) return undefined;
    if (Array.isArray(x)) return x.slice(0, 500).map((y) => plain(y, deep + 1)).filter((y) => y !== undefined);
    const r = {}; for (const [k, y] of Object.entries(x).slice(0, 1500)) { const z = txt(k) && k !== "__proto__" ? plain(y, deep + 1) : undefined; if (z !== undefined) r[k] = z; } return r; };
  if (a.d && typeof a.d === "object") { const d = {};
    for (const k of SCHEMA.sync) { const e = Object.hasOwn(a.d, k) ? a.d[k] : null, v = e && typeof e === "object" ? plain(e.v, 0) : undefined; if (v !== undefined && JSON.stringify(v).length <= 40000) d[k] = { v, m: tm(e.m) }; }
    if (Object.keys(d).length) out.d = d; }
  return out;
};
// of each part the newest one stays, so a device that was left open can't bring old settings back
const joinPrefs = (old, neu) => { const r = { ...old }, d = { ...old.d }, newer = (a, b) => !a || (b.m || 0) >= (a.m || 0);
  for (const k of ["b", "l"]) if (neu[k] && newer(old[k], neu[k])) r[k] = neu[k];
  for (const k in neu.d || {}) if (newer(d[k], neu.d[k])) d[k] = neu.d[k];
  if (Object.keys(d).length) r.d = d; return r; };
const pubUser = (u, admin) => ({ key: ukey(u.id), nick: u.nick || "", admin: !!admin, skills: parseSkills(u.skills), cls: u.cls || "", gear: parseGear(u.gear), favs: parseFavs(u.favs), codex: parseCodex(u.codex), journals: parseJournal(u.journals), prefs: parsePrefs(u.prefs),
  donor: (u.donated || 0) > 0, email: u.email || "", emailOk: !!u.email_ok, twofa: !!u.totp });

// ---------------------------------------------------------------- database schema
// append new changes at the end; never edit or reorder the ones already shipped
const MIGRATIONS = [
  `CREATE TABLE IF NOT EXISTS users(
      id TEXT PRIMARY KEY, name TEXT, salt TEXT, hash TEXT, totp TEXT, last_step INTEGER DEFAULT 0,
      active INTEGER DEFAULT 0, admin INTEGER DEFAULT 0, created INTEGER)`,
  `CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid TEXT, expires INTEGER)`,
  `CREATE TABLE IF NOT EXISTS fails(k TEXT PRIMARY KEY, n INTEGER, until INTEGER)`,
  `CREATE TABLE IF NOT EXISTS suggestions(
      id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT, name TEXT, item TEXT, text TEXT, status TEXT DEFAULT 'new', created INTEGER)`,
  "ALTER TABLE users ADD COLUMN nick TEXT",
  "ALTER TABLE suggestions ADD COLUMN guest INTEGER DEFAULT 0",
  "ALTER TABLE suggestions ADD COLUMN iph TEXT",
  "ALTER TABLE users ADD COLUMN skills TEXT",
  "ALTER TABLE users ADD COLUMN cls TEXT",
  "ALTER TABLE users ADD COLUMN gear TEXT",
  `CREATE TABLE IF NOT EXISTS st_day(day TEXT, src TEXT, views INTEGER, PRIMARY KEY(day,src))`,
  `CREATE TABLE IF NOT EXISTS st_vis(day TEXT, vid TEXT, src TEXT, cc TEXT, dev TEXT, uid TEXT, views INTEGER, PRIMARY KEY(day,vid))`,
  `CREATE TABLE IF NOT EXISTS st_page(day TEXT, page TEXT, views INTEGER, PRIMARY KEY(day,page))`,
  "ALTER TABLE users ADD COLUMN last_seen INTEGER",
  "ALTER TABLE users ADD COLUMN donated INTEGER DEFAULT 0",
  `CREATE TABLE IF NOT EXISTS donations(session TEXT PRIMARY KEY, uid TEXT, cents INTEGER, currency TEXT, created INTEGER)`,
  "ALTER TABLE users ADD COLUMN email TEXT",
  "ALTER TABLE users ADD COLUMN email_ok INTEGER DEFAULT 0",
  `CREATE TABLE IF NOT EXISTS codes(k TEXT PRIMARY KEY, hash TEXT, data TEXT, expires INTEGER, tries INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS rl(k TEXT PRIMARY KEY, n INTEGER, start INTEGER, until INTEGER)`,
  "ALTER TABLE users ADD COLUMN favs TEXT",
  // questions Ancient Adventurer (the app's local AI) couldn't answer, sent by users with "Send log"
  `CREATE TABLE IF NOT EXISTS ai_logs(id INTEGER PRIMARY KEY AUTOINCREMENT, created INTEGER, q TEXT, lang TEXT, tools TEXT, why TEXT, ver TEXT, model TEXT, iph TEXT)`,
  // questions shared by players who said yes (src/js/20b3-ai-share.js): no account, no IP, only the day
  `CREATE TABLE IF NOT EXISTS ai_shared(id TEXT PRIMARY KEY, day TEXT, q TEXT, lang TEXT, src TEXT, kind TEXT, ent TEXT, tools TEXT, vote INTEGER DEFAULT 0, ver TEXT)`,
  "ALTER TABLE users ADD COLUMN codex TEXT",
  "ALTER TABLE users ADD COLUMN journals TEXT",
  // look-ups that would otherwise read the whole table (the free plan counts every row read)
  "CREATE INDEX IF NOT EXISTS sessions_expires ON sessions(expires)",
  "CREATE INDEX IF NOT EXISTS sessions_uid ON sessions(uid)",
  "CREATE INDEX IF NOT EXISTS users_email ON users(email)",
  "CREATE INDEX IF NOT EXISTS users_nick ON users(lower(nick))",
  "CREATE INDEX IF NOT EXISTS users_pending ON users(created) WHERE active=0",
  "CREATE INDEX IF NOT EXISTS vis_uid ON st_vis(uid) WHERE uid IS NOT NULL",
  "CREATE INDEX IF NOT EXISTS sug_uid ON suggestions(uid)",
  "CREATE INDEX IF NOT EXISTS sug_iph ON suggestions(iph) WHERE iph IS NOT NULL",
  "ALTER TABLE users ADD COLUMN prefs TEXT",
];

export class Accounts extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    // schema changes run once each, in order; schema_version remembers how many already ran
    this.sql.exec("CREATE TABLE IF NOT EXISTS schema_version(v INTEGER)");
    const row = this.sql.exec("SELECT v FROM schema_version").toArray()[0];
    let v = row ? row.v : 0;
    for (; v < MIGRATIONS.length; v++) { try { this.sql.exec(MIGRATIONS[v]); } catch { /* an old database already has it */ } }
    if (!row) this.sql.exec("INSERT INTO schema_version(v) VALUES(?)", v); else if (row.v !== v) this.sql.exec("UPDATE schema_version SET v=?", v);
  }
  /* true when key k may be used again: at most max uses per win ms, otherwise blocked for lock ms */
  gate(k, max, win, lock) {
    const now = Date.now(), r = this.one("SELECT n, start, until FROM rl WHERE k=?", k);
    if (r && r.until > now) return false;
    let n = r && now - r.start < win ? r.n : 0, start = r && now - r.start < win ? r.start : now;
    n++;
    const until = n > max ? now + lock : 0;
    this.sql.exec("INSERT OR REPLACE INTO rl(k,n,start,until) VALUES(?,?,?,?)", k, until ? 0 : n, until ? now : start, until);
    if (Math.random() < 0.02) this.sql.exec("DELETE FROM rl WHERE until<? AND start<?", now, now - 864e5);
    return !until;
  }
  /* before an e-mail with a code: 1 minute between e-mails from one IP; more than 3 in an hour from the IP
     (or to the same address) blocks it for 1 hour. Returns an error message, or "" when the e-mail may go. */
  mailGate(ip, addr) {
    const H = 3600000, now = Date.now(), until = (k) => { const r = this.one("SELECT until FROM rl WHERE k=?", k); return r && r.until > now; };
    if (until("mh:" + ip) || until("ma:" + addr)) return "Too many e-mails. Try again later.";
    const last = this.one("SELECT start FROM rl WHERE k=?", "mc:" + ip);
    if (last && now - last.start < 60000) return "Wait a minute before asking for a new code.";
    this.sql.exec("INSERT OR REPLACE INTO rl(k,n,start,until) VALUES(?,1,?,0)", "mc:" + ip, now);
    if (!this.gate("mh:" + ip, 3, H, H) || !this.gate("ma:" + addr, 3, H, H)) return "Too many e-mails. Try again later.";
    return "";
  }
  async sendMail(to, subject, text) {
    const key = this.env && this.env.RESEND_API_KEY;
    if (!key) return false;
    const r = await fetch("https://api.resend.com/emails", { method: "POST",
      headers: { authorization: "Bearer " + key, "content-type": "application/json" },
      body: JSON.stringify({ from: (this.env.MAIL_FROM || "BDO Crafting Table <no-reply@bdocraft.com>"), to: [to], subject, text }) });
    if (!r.ok) console.error("mail:", r.status, (await r.text()).slice(0, 300));
    return r.ok;
  }
  /* 6-digit code by e-mail, valid 15 minutes, 5 tries */
  async mailCode(k, to, data, why) {
    if (!this.daily("mail", 90)) return false; // the e-mail service sends 100 a day for free; only e-mails really sent count
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, "0");
    this.sql.exec("DELETE FROM codes WHERE expires<?", Date.now());
    this.sql.exec("INSERT OR REPLACE INTO codes(k,hash,data,expires,tries) VALUES(?,?,?,?,0)", k, await sha256(k + ":" + code), data || "", Date.now() + 15 * 60000);
    return this.sendMail(to, "Your BDO Crafting Table code: " + code,
      `Your code is ${code}\n\nUse it to ${why}. It expires in 15 minutes.\n\nIf you didn't ask for this, ignore this e-mail.\n\n— BDO Crafting Table · https://bdocraft.com`);
  }
  async takeCode(k, code) {
    const r = this.one("SELECT hash, data, expires, tries FROM codes WHERE k=?", k);
    if (!r || r.expires < Date.now() || r.tries >= 5 || !/^\d{6}$/.test(String(code || ""))) return null;
    if (!same(await sha256(k + ":" + code), r.hash)) { this.sql.exec("UPDATE codes SET tries=tries+1 WHERE k=?", k); return null; }
    this.sql.exec("DELETE FROM codes WHERE k=?", k);
    return r.data === undefined ? "" : r.data;
  }
  emailTaken(email, uid) {
    return !!this.one("SELECT id FROM users WHERE email=? AND email_ok=1 AND active=1 AND id<>?", email, uid);
  }
  /* called by the Stripe webhook (worker side, after the signature check) */
  recordDonation(session, uid, cents, currency) {
    if (!session || this.one("SELECT session FROM donations WHERE session=?", session)) return false;
    this.sql.exec("INSERT INTO donations(session,uid,cents,currency,created) VALUES(?,?,?,?,?)", session, uid, cents, currency, Date.now());
    if (uid) this.sql.exec("UPDATE users SET donated=COALESCE(donated,0)+? WHERE id=?", Math.max(1, cents), uid);
    return true;
  }
  /* visit stats are added up in memory for 15 seconds and then written to SQLite in one go, so a busy moment costs a few rows
     per page and visitor instead of 4 rows per page view. It has to be a timer: Cloudflare unloads an object that is idle for
     about 10 seconds, memory included, unless a timer is pending. (An alarm a minute later, as it was until 26 Dec 2026, woke up
     a new object with nothing to write, and the counts were lost whenever the site was quiet.) */
  hit(body, request, me) {
    const vid = String(body.v || "").replace(/[^a-z0-9]/gi, "").slice(0, 24);
    if (vid.length < 8) return;
    const ua = request.headers.get("user-agent") || "";
    if (/bot|crawl|spider|headless|preview|fetch/i.test(ua)) return;
    const day = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10); // Brasília day
    const src = body.app || request.headers.get("x-bdoct-app") ? "app" : "site", dev = /Mobi|Android|iPhone|iPad/i.test(ua) ? "mobile" : "desktop";
    const cc = String((request.cf && request.cf.country) || request.headers.get("cf-ipcountry") || "??").slice(0, 2);
    const pages = (Array.isArray(body.ps) ? body.ps : [body.p]).slice(0, 50)
      .map((p) => String(p || "home").replace(/[^\w\-:.]/g, "").slice(0, 80) || "home");
    const B = this.hb || (this.hb = { day: new Map(), page: new Map(), vis: new Map(), seen: new Map() });
    const vk = day + "|" + vid;
    let v = B.vis.get(vk);
    if (!v) { const r = this.one("SELECT views FROM st_vis WHERE day=? AND vid=?", day, vid); v = { day, vid, src, cc, dev, uid: null, views: 0, before: r ? r.views : 0 }; B.vis.set(vk, v); }
    const n = Math.min(pages.length, Math.max(0, 1500 - v.before - v.views)); // one visitor can't flood the counts
    if (!n) return;
    v.views += n; v.src = src; if (me) v.uid = me.id;
    B.day.set(day + "|" + src, (B.day.get(day + "|" + src) || 0) + n);
    for (const pg of pages.slice(0, n)) B.page.set(day + "|" + pg, (B.page.get(day + "|" + pg) || 0) + 1);
    if (me) B.seen.set(me.id, Date.now());
    if (!this.hbTimer) this.hbTimer = setTimeout(() => { this.hbTimer = null; try { this.flushHits(); } catch (e) { console.error("hits:", e && e.message); } }, 15000);
  }
  async alarm() { this.flushHits(); } // alarms set by the old version
  flushHits() {
    const B = this.hb; this.hb = null;
    if (!B || !this.daily("statrows", STAT_ROWS, B.day.size + B.page.size * 2 + B.vis.size * 2)) return;
    for (const [k, n] of B.day) { const [day, src] = k.split("|"); this.sql.exec("INSERT INTO st_day(day,src,views) VALUES(?,?,?) ON CONFLICT(day,src) DO UPDATE SET views=views+excluded.views", day, src, n); }
    for (const [k, n] of B.page) { const i = k.indexOf("|"); this.sql.exec("INSERT INTO st_page(day,page,views) VALUES(?,?,?) ON CONFLICT(day,page) DO UPDATE SET views=views+excluded.views", k.slice(0, i), k.slice(i + 1), n); }
    for (const v of B.vis.values()) this.sql.exec(`INSERT INTO st_vis(day,vid,src,cc,dev,uid,views) VALUES(?,?,?,?,?,?,?)
      ON CONFLICT(day,vid) DO UPDATE SET views=views+excluded.views, uid=COALESCE(excluded.uid,uid), src=excluded.src`, v.day, v.vid, v.src, v.cc, v.dev, v.uid, v.views);
    for (const [uid, t] of B.seen) this.sql.exec("UPDATE users SET last_seen=? WHERE id=?", t, uid);
    if (Math.random() < 0.05) { // keep about 13 months
      const old = new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10);
      for (const t of ["st_day", "st_vis", "st_page"]) this.sql.exec(`DELETE FROM ${t} WHERE day<?`, old);
    }
  }
  /* limits kept in memory, so refusing costs no database row: at most max uses of a name per win ms (counted in fixed slots) */
  quick(name, max, win, n = 1) {
    const Q = this.qk || (this.qk = new Map()), now = Date.now(); let q = Q.get(name);
    if (!q || q.end <= now) { if (Q.size > 20000) for (const [k, v] of Q) if (v.end <= now) Q.delete(k); Q.set(name, (q = { n: 0, end: now + win })); }
    q.n += n; return q.n <= max;
  }
  /* a day's budget for the whole site, kept in the database: it holds even when Cloudflare unloads this object (days start at 00:00 UTC, like the free plan's) */
  daily(name, max, n = 1) {
    const day = Math.floor(Date.now() / 864e5), r = this.one("SELECT n, start FROM rl WHERE k=?", "day:" + name), had = r && r.start === day * 864e5 ? r.n : 0;
    if (had + n > max) return false;
    this.sql.exec("INSERT OR REPLACE INTO rl(k,n,start,until) VALUES(?,?,?,0)", "day:" + name, had + n, day * 864e5); return true;
  }
  /* 20 batches a minute and 600 pages an hour from one address is far more than a browser sends */
  hitOk(ip, pages) { return this.quick("hit:" + ip, 20, 60000) && this.quick("pages:" + ip, 600, 3600e3, pages); }
  stats(days) {
    this.flushHits(); // include the counts still in memory
    const from = new Date(Date.now() - 3 * 36e5 - (days - 1) * 864e5).toISOString().slice(0, 10);
    const A = (q, ...a) => this.sql.exec(q, ...a).toArray();
    return {
      from, days,
      daily: A(`SELECT day, SUM(views) AS views, COUNT(*) AS visitors, SUM(src='app') AS app, SUM(dev='mobile') AS mobile, SUM(uid IS NOT NULL) AS members
        FROM st_vis WHERE day>=? GROUP BY day ORDER BY day`, from),
      total: this.one(`SELECT COUNT(DISTINCT vid) AS visitors, SUM(views) AS views, COUNT(DISTINCT uid) AS members FROM st_vis WHERE day>=?`, from),
      src: A("SELECT src, COUNT(DISTINCT vid) AS visitors, SUM(views) AS views FROM st_vis WHERE day>=? GROUP BY src", from),
      dev: A("SELECT dev, COUNT(DISTINCT vid) AS visitors FROM st_vis WHERE day>=? GROUP BY dev", from),
      countries: A("SELECT cc, COUNT(DISTINCT vid) AS visitors, SUM(views) AS views FROM st_vis WHERE day>=? GROUP BY cc ORDER BY visitors DESC LIMIT 30", from),
      pages: A("SELECT page, SUM(views) AS views FROM st_page WHERE day>=? GROUP BY page ORDER BY views DESC LIMIT 60", from),
      returning: this.one(`SELECT COUNT(*) AS n FROM (SELECT vid FROM st_vis WHERE day>=? GROUP BY vid HAVING COUNT(*)>1)`, from).n,
      donations: this.one("SELECT COUNT(*) AS n, COALESCE(SUM(cents),0) AS cents FROM donations"),
      users: A(`SELECT COALESCE(NULLIF(u.nick,''), u.id) AS name, u.created, u.last_seen, u.active, COALESCE(u.donated,0) AS donated,
        COALESCE(v.days,0) AS days, v.views
        FROM users u LEFT JOIN (SELECT uid, COUNT(*) AS days, SUM(views) AS views FROM st_vis WHERE uid IS NOT NULL AND day>=? GROUP BY uid) v ON v.uid=u.id
        ORDER BY COALESCE(u.last_seen,0) DESC, u.created DESC LIMIT 500`, from),
    };
  }
  push() { return this.env.PUSH.get(this.env.PUSH.idFromName("main")); }
  one(q, ...a) { const r = this.sql.exec(q, ...a).toArray(); return r[0] || null; }
  /* wrong tries that add up in a time window and are never forgiven by a right one: a login on another account can't start the count again */
  blocked(k) { const r = this.one("SELECT until FROM rl WHERE k=?", k); return !!(r && r.until > Date.now()); }
  miss(k, max) { this.gate(k, max - 1, LOCK_MIN * 60000, LOCK_MIN * 60000); }
  locked(k) { const r = this.one("SELECT n, until FROM fails WHERE k=?", k); return r && r.until > Date.now(); }
  fail(k) {
    const r = this.one("SELECT n FROM fails WHERE k=?", k), n = (r ? r.n : 0) + 1;
    const until = n >= LOCK_AFTER ? Date.now() + LOCK_MIN * 60000 : 0;
    this.sql.exec("INSERT OR REPLACE INTO fails(k,n,until) VALUES(?,?,?)", k, until ? 0 : n, until);
  }
  clear(k) { this.sql.exec("DELETE FROM fails WHERE k=?", k); }
  async session(uid) {
    const token = b64url(rand(32));
    this.sql.exec("INSERT INTO sessions(token,uid,expires) VALUES(?,?,?)", await sha256(token), uid, Date.now() + SESSION_DAYS * 864e5);
    return `bdoct_s=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}`;
  }
  async user(request) {
    const m = (request.headers.get("cookie") || "").match(/(?:^|;\s*)bdoct_s=([A-Za-z0-9_-]+)/);
    if (!m) return null;
    const token = await sha256(m[1]), s = this.one("SELECT uid, expires FROM sessions WHERE token=?", token);
    if (!s || s.expires < Date.now()) return null;
    const u = this.one("SELECT id, name, nick, skills, cls, gear, favs, codex, journals, prefs, donated, email, email_ok, totp, salt, hash, last_step FROM users WHERE id=? AND active=1", s.uid);
    if (u) { u.admin = ADMINS.includes(u.id) ? 1 : 0; u.token = token; }
    return u;
  }
  onlyThisDevice(me) { this.sql.exec("DELETE FROM sessions WHERE uid=? AND token<>?", me.id, me.token); }
  nickProblem(nick, uid) {
    if (!validNick(nick)) return "Nickname: 3–24 letters, numbers, spaces, _ or -.";
    const low = nick.toLowerCase();
    if (low === uid) return "Pick a nickname that is different from your login name.";
    const fresh = Date.now() - 30 * 60000;
    if (this.one("SELECT id FROM users WHERE lower(nick)=? AND id<>? AND (active=1 OR created>?)", low, uid, fresh))
      return "That nickname is taken.";
    return "";
  }
  async fetch(request) {
    try { return await this.route(request); }
    catch (e) { console.error("accounts:", e && e.stack || e); return json({ error: "Server error." }, 500); }
  }
  async route(request) {
    const url = new URL(request.url), path = url.pathname, method = request.method;
    const ip = clientIp(request);
    let body = {};
    if (method === "POST") {
      if (!(request.headers.get("content-type") || "").includes("application/json")) return json({ error: "Expected JSON." }, 415);
      const max = path === "/api/hit" ? 4096 : 262144; // nothing the site sends is bigger
      if (+(request.headers.get("content-length") || 0) > max) return json({ error: "Too big." }, 413);
      const raw = await request.text();
      if (raw.length > max) return json({ error: "Too big." }, 413);
      try { body = JSON.parse(raw); } catch { return json({ error: "Bad JSON." }, 400); }
    }
    const me = await this.user(request);
    // saving the profile, gear, favourites, treasures or journals: far more than a person clicks, far less than a script could
    if (me && method === "POST" && SAVES.has(path) && !(this.quick("save:" + me.id, 40, 60000) && this.quick("save-day:" + me.id, 1500, 864e5)))
      return json({ error: "Too many changes at once. Wait a minute." }, 429);

    if (path === "/api/hit" && method === "POST") { if (this.hitOk(ip, Array.isArray(body.ps) ? Math.min(50, body.ps.length) : 1)) this.hit(body, request, me); return new Response(null, { status: 204 }); }
    if (path === "/api/ai-log" && method === "POST") {
      // anonymous: the question, which tools the AI tried, app/model version — no account, IP only as a hash for the limit
      if (!this.quick("ail:" + ip, 30, 3600e3) || !this.daily("ai-log", 1500)) return json({ error: "Too many logs. Try again later." }, 429);
      const q = String(body.q || "").trim().slice(0, 500);
      if (q.length < 2) return json({ error: "Empty question." }, 400);
      const tools = JSON.stringify(Array.isArray(body.tools) ? body.tools.slice(0, 12).map((t) => ({ name: String((t && t.name) || "").slice(0, 40), args: JSON.stringify((t && t.args) || {}).slice(0, 200) })) : []);
      this.sql.exec("INSERT INTO ai_logs(created,q,lang,tools,why,ver,model,iph) VALUES(?,?,?,?,?,?,?,?)", Date.now(), q,
        String(body.lang || "").slice(0, 4), tools, String(body.why || "").slice(0, 20), String(body.ver || "").slice(0, 20), String(body.model || "").slice(0, 40), await sha256("bdoct:" + ip));
      this.sql.exec("DELETE FROM ai_logs WHERE id <= (SELECT MAX(id) - 5000 FROM ai_logs)"); // keep the latest 5000
      return json({ ok: true });
    }
    if (path === "/api/ai-share") {
      const okId = (x) => /^[a-f0-9]{24}$/.test(String(x || ""));
      if (method === "GET") { // the owner: totals and the newest, or everything as a file (one JSON per line)
        if (!me || !me.admin) return json({ error: "Not allowed." }, 403);
        const C = "id,day,q,lang,src,kind,ent,tools,vote,ver";
        if (url.searchParams.get("all")) return new Response(this.sql.exec(`SELECT ${C} FROM ai_shared ORDER BY rowid`).toArray().map(({ id, ...x }) => JSON.stringify({ ...x, tools: JSON.parse(x.tools || "[]") })).join("\n"), { headers: { "content-type": "application/x-ndjson; charset=utf-8" } });
        return json({ total: this.one("SELECT COUNT(*) AS n, SUM(src='rules') AS rules, SUM(src='ai') AS ai, SUM(src='none') AS none, SUM(vote=1) AS up, SUM(vote=-1) AS down FROM ai_shared"), rows: this.sql.exec(`SELECT ${C} FROM ai_shared ORDER BY rowid DESC LIMIT 100`).toArray() });
      }
      // in memory, like the visit counter: nothing about the sender is written
      if (!this.quick("share:" + ip, 30, 60000) || !this.quick("share-day:" + ip, 400, 864e5) || !this.daily("ai-share", 6000)) return json({ error: "Too many." }, 429);
      if (method === "DELETE") { let b = {}; if (+(request.headers.get("content-length") || 1e9) > 8192) return json({ error: "Too big." }, 413); try { b = JSON.parse(await request.text()); } catch { /* nothing to delete */ } for (const id of (Array.isArray(b.ids) ? b.ids : []).slice(0, 200)) if (okId(id)) this.sql.exec("DELETE FROM ai_shared WHERE id=?", id); return json({ ok: true }); }
      if (method === "POST") {
        if (!okId(body.id)) return json({ error: "Bad id." }, 400);
        if (body.vote !== undefined) { this.sql.exec("UPDATE ai_shared SET vote=? WHERE id=?", body.vote === 1 ? 1 : body.vote === -1 ? -1 : 0, body.id); return json({ ok: true }); }
        const q = String(body.q || "").replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[e-mail]").trim().slice(0, 300), S = (x, n) => String(x == null ? "" : x).slice(0, n); if (q.length < 2) return json({ error: "Empty question." }, 400);
        const tools = JSON.stringify((Array.isArray(body.tools) ? body.tools : []).slice(0, 8).map((t) => ({ name: S(t && t.name, 40), args: JSON.parse(S(JSON.stringify((t && t.args) || {}), 300).replace(/^(?!.*\}$).*$/s, "{}")) })));
        this.sql.exec("INSERT OR IGNORE INTO ai_shared(id,day,q,lang,src,kind,ent,tools,ver) VALUES(?,?,?,?,?,?,?,?,?)", body.id, new Date().toISOString().slice(0, 10), q, body.lang === "pt" ? "pt" : "en", ["rules", "ai"].includes(body.src) ? body.src : "none", S(body.kind, 30), S(body.ent, 120), tools, S(body.ver, 20));
        if (Math.random() < 0.02) { this.sql.exec("DELETE FROM ai_shared WHERE day<?", new Date(Date.now() - 730 * 864e5).toISOString().slice(0, 10)); this.sql.exec("DELETE FROM ai_shared WHERE rowid <= (SELECT MAX(rowid) - 100000 FROM ai_shared)"); }
        return json({ ok: true });
      }
      return json({ error: "Not found." }, 404);
    }
    if (path === "/api/ai-logs") {
      if (!me || !me.admin) return json({ error: "Not allowed." }, 403);
      if (method === "DELETE") { const id = +url.searchParams.get("id") || 0; if (id) this.sql.exec("DELETE FROM ai_logs WHERE id=?", id); else this.sql.exec("DELETE FROM ai_logs"); return json({ ok: true }); }
      const rows = [...this.sql.exec("SELECT id,created,q,lang,tools,why,ver,model FROM ai_logs ORDER BY id DESC LIMIT 500")];
      return json({ rows });
    }
    if (path === "/api/stats" && method === "GET") {
      if (!me || !me.admin) return json({ error: "Not allowed." }, 403);
      return json(this.stats(Math.max(1, Math.min(365, +url.searchParams.get("days") || 30))));
    }
    if (path === "/api/me" && method === "GET")
      return json({ user: me ? pubUser(me, me.admin) : null });

    if (path === "/api/skills" && method === "POST") {
      if (!me) return json({ error: "Log in first." }, 401);
      const sk = cleanSkills(body.skills);
      this.sql.exec("UPDATE users SET skills=? WHERE id=?", JSON.stringify(sk), me.id);
      return json({ skills: sk });
    }

    if (path === "/api/favs" && method === "POST") { // My recipes (★)
      if (!me) return json({ error: "Log in first." }, 401);
      const f = parseFavs(JSON.stringify(body.favs || []));
      this.sql.exec("UPDATE users SET favs=? WHERE id=?", JSON.stringify(f), me.id);
      return json({ favs: f });
    }

    if (path === "/api/journals" && method === "POST") { // Journals
      if (!me) return json({ error: "Log in first." }, 401);
      const j = parseJournal(JSON.stringify(body.journals || {}));
      this.sql.exec("UPDATE users SET journals=? WHERE id=?", JSON.stringify(j), me.id);
      return json({ ok: true });
    }

    if (path === "/api/codex" && method === "POST") { // Treasure Codex
      if (!me) return json({ error: "Log in first." }, 401);
      const c = parseCodex(JSON.stringify(body.codex || {}));
      this.sql.exec("UPDATE users SET codex=? WHERE id=?", JSON.stringify(c), me.id);
      return json({ codex: c });
    }

    if (path === "/api/news-keep" && method === "POST") { // the owner's browser still has the official list and the server was refused
      if (!me || !me.admin) return json({ error: "Not allowed." }, 403);
      useEnv(this.env); return json({ ok: await keepOfficial(body) });
    }
    if (path === "/api/push") { // notifications with the site closed (push.js): GET → our public key; POST {sub} this device on, {off: its address} off
      if (!me) return json({ error: "Log in first." }, 401);
      if (!this.env.PUSH) return json({ error: "Not available here." }, 503);
      if (method === "GET") return json({ key: await this.push().key() });
      if (method === "POST" && body.off) { await this.push().drop(me.id, String(body.off).slice(0, 1000)); return json({ ok: true }); }
      if (method === "POST") return (await this.push().add(me.id, body.sub, rulesOf(parsePrefs(me.prefs)))) ? json({ ok: true }) : json({ error: "This browser's notifications aren't supported." }, 400);
    }

    if (path === "/api/prefs" && method === "POST") { // everything the player sets on the site
      if (!me) return json({ error: "Log in first." }, 401);
      const P = joinPrefs(parsePrefs(me.prefs), parsePrefs(JSON.stringify(body.prefs || {}))); this.sql.exec("UPDATE users SET prefs=? WHERE id=?", JSON.stringify(P), me.id);
      if (this.env.PUSH && ["bossbell", "watch", "cpn-notify"].some((k) => body.prefs && body.prefs.d && body.prefs.d[k])) await this.push().rules(me.id, rulesOf(P)).catch((e) => console.error("push:", e && e.message));
      return json({ ok: true });
    }

    if (path === "/api/gear" && method === "POST") {
      if (!me) return json({ error: "Log in first." }, 401);
      const g = parseGear(JSON.stringify(body.gear || {}));
      this.sql.exec("UPDATE users SET gear=? WHERE id=?", JSON.stringify(g), me.id);
      return json({ gear: g });
    }

    if (path === "/api/class" && method === "POST") {
      if (!me) return json({ error: "Log in first." }, 401);
      const c = String(body.cls || "").toLowerCase();
      if (c && !CLASSES.includes(c)) return json({ error: "Unknown class." }, 400);
      this.sql.exec("UPDATE users SET cls=? WHERE id=?", c, me.id);
      return json({ cls: c });
    }

    if (path === "/api/donate" && method === "POST") {
      if (!me) return json({ error: "Log in first, so the donation is linked to your account." }, 401);
      const key = this.env && this.env.STRIPE_SECRET_KEY;
      if (!key) return json({ error: "Donations are not open yet." }, 503);
      const cents = Math.round(Number(body.amount) * 100);
      if (!(cents >= 100 && cents <= 100000)) return json({ error: "Choose an amount from $1 to $1,000." }, 400);
      const origin = url.origin.includes("workers.dev") ? "https://bdocraft.com" : url.origin;
      const f = new URLSearchParams({
        mode: "payment", submit_type: "donate", client_reference_id: me.id, "metadata[uid]": me.id,
        "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": "usd", "line_items[0][price_data][unit_amount]": String(cents),
        "line_items[0][price_data][product_data][name]": "Donation to BDO Crafting Table",
        "line_items[0][price_data][product_data][description]": "Thank you! Your account gets the Donator tag and no ads, for good.",
        success_url: origin + "/#donate-thanks", cancel_url: origin + "/#donate",
      });
      const r = await fetch("https://api.stripe.com/v1/checkout/sessions", { method: "POST", body: f,
        headers: { authorization: "Bearer " + key, "content-type": "application/x-www-form-urlencoded" } });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.url) { console.error("stripe:", r.status, JSON.stringify(d).slice(0, 300)); return json({ error: "Couldn't open the payment page. Try again later." }, 502); }
      return json({ url: d.url });
    }
    if (path === "/api/nickname" && method === "POST") {
      if (!me) return json({ error: "Log in first." }, 401);
      const nick = cleanNick(body.nickname), bad = this.nickProblem(nick, me.id);
      if (bad) return json({ error: bad }, 400);
      this.sql.exec("UPDATE users SET nick=? WHERE id=?", nick, me.id);
      return json({ user: pubUser({ ...me, nick }, me.admin) });
    }

    if (path === "/api/register" && method === "POST") {
      if (!this.quick("reg-try:" + ip, 30, 600000)) return json({ error: "Too many tries. Wait 10 minutes." }, 429); // before anything that says whether a name exists
      const { username, password } = body, nick = cleanNick(body.nickname), email = cleanEmail(body.email);
      if (!validName(username)) return json({ error: "Username: 3–20 letters, numbers or _." }, 400);
      const badNick = this.nickProblem(nick, username.toLowerCase());
      if (badNick) return json({ error: badNick }, 400);
      if (!validPass(password)) return json({ error: "Password: at least 10 characters." }, 400);
      if (email && !validEmail(email)) return json({ error: "That e-mail doesn't look right." }, 400);
      const id = username.toLowerCase();
      const ex = this.one("SELECT active, created FROM users WHERE id=?", id);
      if (ADMINS.includes(id) || (ex && (ex.active || ex.created > Date.now() - 30 * 60000))) return json({ error: "That username is taken." }, 409);
      if (email && this.emailTaken(email, id)) return json({ error: "That e-mail is already used by another account." }, 409);
      if (!this.gate("reg:" + ip, 5, 3600e3, 3600e3)) return json({ error: "Too many sign-ups from here. Try again later." }, 429); // 5 an hour, then an hour's wait
      this.sql.exec("DELETE FROM users WHERE active=0 AND created<?", Date.now() - 864e5);
      this.sql.exec("DELETE FROM fails WHERE until>0 AND until<?", Date.now());
      if (email) { const wait = this.mailGate(ip, email); if (wait) return json({ error: wait }, 429); }
      const twofa = !email || body.twofa !== false; // no e-mail → 2FA is required
      const { salt, hash } = await hashPassword(password);
      const secret = twofa ? base32(rand(20)) : "";
      this.sql.exec("INSERT OR REPLACE INTO users(id,name,nick,salt,hash,totp,last_step,active,admin,created,email,email_ok) VALUES(?,?,?,?,?,?,0,0,0,?,?,0)",
        id, username, nick, salt, hash, secret, Date.now(), email);
      if (email && !(await this.mailCode("reg:" + id, email, email, "finish creating your account"))) {
        this.sql.exec("DELETE FROM users WHERE id=? AND active=0", id);
        return json({ error: "We couldn't send the e-mail right now. Try again later, or leave the e-mail empty and use 2FA." }, 503);
      }
      const label = encodeURIComponent(ISSUER) + ":" + encodeURIComponent(username);
      const uri = secret ? `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(ISSUER)}&algorithm=SHA1&digits=6&period=30` : "";
      return json({ secret, uri, email: !!email });
    }

    if ((path === "/api/register/confirm" || path === "/api/login") && method === "POST") {
      const { username, password, code } = body;
      if (!validName(username) || typeof password !== "string") return json({ error: "Wrong username, password or code." }, 400);
      const id = username.toLowerCase();
      // by address, so nobody can lock someone else's account; wrong 2FA codes with the right password also count per account
      if (this.blocked("ip:" + ip) || !this.quick("login:" + ip, 40, 600000)) return json({ error: `Too many attempts. Wait ${LOCK_MIN} minutes.` }, 429);
      const u = this.one("SELECT * FROM users WHERE id=?", id);
      const confirming = path === "/api/register/confirm";
      const ph = (await hashPassword(password, u ? u.salt : "00".repeat(16))).hash;
      const ok = u && (confirming ? !u.active : u.active) && same(ph, u.hash);
      if (ok && !confirming && u.totp && !code) return json({ need2fa: true, error: "Enter the 6-digit code from your authenticator app." }, 401);
      if (ok && u.totp && this.blocked("code:" + id)) return json({ error: `Too many wrong codes. Wait ${LOCK_MIN} minutes.` }, 429);
      let step = ok ? (u.totp ? await checkTotp(u.totp, String(code || ""), u.last_step) : u.last_step || 1) : 0;
      if (step && confirming && u.email) {
        const got = await this.takeCode("reg:" + id, String(body.ecode || ""));
        if (got === null) step = 0;
        else if (this.emailTaken(u.email, id)) return json({ error: "That e-mail is already used by another account." }, 409);
      }
      if (!step) { this.miss("ip:" + ip, LOCK_AFTER); if (ok && u.totp) this.miss("code:" + id, LOCK_AFTER); return json({ error: confirming && u && u.email ? "Wrong code — check the e-mail" + (u.totp ? " and your authenticator app." : ".") : "Wrong username, password or code." }, 401); }
      const admin = ADMINS.includes(id) ? 1 : 0;
      this.sql.exec("UPDATE users SET last_step=?, active=1, admin=?" + (confirming && u.email ? ", email_ok=1" : "") + " WHERE id=?", step, admin, id);
      u.email_ok = confirming && u.email ? 1 : u.email_ok;
      this.sql.exec("DELETE FROM sessions WHERE expires<?", Date.now());
      this.sql.exec("DELETE FROM sessions WHERE uid=? AND token NOT IN (SELECT token FROM sessions WHERE uid=? ORDER BY expires DESC LIMIT 14)", id, id); // at most 15 devices
      return json({ user: pubUser(u, admin) }, 200, { "set-cookie": await this.session(id) });
    }

    // forgot password: a code goes to the confirmed e-mail; the answer never says whether the e-mail exists
    if (path === "/api/reset/start" && method === "POST") {
      const email = cleanEmail(body.email);
      if (!validEmail(email)) return json({ error: "Type the e-mail of your account." }, 400);
      const wait = this.mailGate(ip, email);
      if (wait) return json({ error: wait }, 429);
      const u = this.one("SELECT id FROM users WHERE email=? AND email_ok=1 AND active=1", email);
      if (u && !this.locked("mailu:" + u.id)) { this.fail("mailu:" + u.id); await this.mailCode("reset:" + email, email, u.id, "set a new password"); }
      return json({ ok: true });
    }
    if (path === "/api/reset/finish" && method === "POST") {
      const email = cleanEmail(body.email);
      if (this.blocked("ip:" + ip)) return json({ error: `Too many attempts. Wait ${LOCK_MIN} minutes.` }, 429);
      if (!validPass(body.password)) return json({ error: "Password: at least 10 characters." }, 400);
      const uid = await this.takeCode("reset:" + email, String(body.code || ""));
      if (!uid) { this.miss("ip:" + ip, LOCK_AFTER); return json({ error: "Wrong or expired code." }, 401); }
      const { salt, hash } = await hashPassword(body.password);
      this.sql.exec("UPDATE users SET salt=?, hash=? WHERE id=?", salt, hash, uid);
      this.sql.exec("DELETE FROM sessions WHERE uid=?", uid);
      this.clear("u:" + uid);
      const u = this.one("SELECT name, totp FROM users WHERE id=?", uid);
      return json({ ok: true, username: u ? u.name : "", twofa: !!(u && u.totp) });
    }
    // profile: add or change the e-mail (needs the password), then confirm it with the code
    if (path === "/api/email" && method === "POST") {
      if (!me) return json({ error: "Log in first." }, 401);
      const email = cleanEmail(body.email);
      if (!validEmail(email)) return json({ error: "That e-mail doesn't look right." }, 400);
      if (this.locked("u:" + me.id)) return json({ error: `Too many attempts. Wait ${LOCK_MIN} minutes.` }, 429);
      if (!same((await hashPassword(String(body.password || ""), me.salt)).hash, me.hash)) { this.fail("u:" + me.id); return json({ error: "Wrong password." }, 401); }
      if (this.emailTaken(email, me.id)) return json({ error: "That e-mail is already used by another account." }, 409);
      if (this.locked("mailu:" + me.id)) return json({ error: "Too many e-mails. Try again later." }, 429);
      const wait = this.mailGate(ip, email);
      if (wait) return json({ error: wait }, 429);
      this.fail("mailu:" + me.id);
      if (!(await this.mailCode("email:" + me.id, email, email, "confirm your e-mail"))) return json({ error: "We couldn't send the e-mail right now. Try again later." }, 503);
      return json({ ok: true });
    }
    if (path === "/api/email/confirm" && method === "POST") {
      if (!me) return json({ error: "Log in first." }, 401);
      const email = await this.takeCode("email:" + me.id, String(body.code || ""));
      if (!email) { this.fail("u:" + me.id); return json({ error: "Wrong or expired code." }, 401); }
      if (this.emailTaken(email, me.id)) return json({ error: "That e-mail is already used by another account." }, 409);
      this.sql.exec("UPDATE users SET email=?, email_ok=1 WHERE id=?", email, me.id);
      return json({ user: pubUser({ ...me, email, email_ok: 1 }, me.admin) });
    }
    // 2FA off: only with a confirmed e-mail, and the current authenticator code
    if (path === "/api/2fa/off" && method === "POST") {
      if (!me) return json({ error: "Log in first." }, 401);
      if (!me.email_ok) return json({ error: "Add and confirm an e-mail first — without it, 2FA is required." }, 400);
      if (this.locked("u:" + me.id)) return json({ error: `Too many attempts. Wait ${LOCK_MIN} minutes.` }, 429);
      const step = me.totp ? await checkTotp(me.totp, String(body.code || ""), me.last_step) : 1;
      if (!step) { this.fail("u:" + me.id); return json({ error: "Wrong code." }, 401); }
      this.sql.exec("UPDATE users SET totp='', last_step=? WHERE id=?", step, me.id); this.onlyThisDevice(me);
      return json({ user: pubUser({ ...me, totp: "" }, me.admin) });
    }
    // 2FA on: a new secret waits until the first code from the app proves it was scanned
    if (path === "/api/2fa/on" && method === "POST") {
      if (!me) return json({ error: "Log in first." }, 401);
      const k = "2fa:" + me.id;
      if (me.totp) { // replacing 2FA: prove it's you
        if (this.locked("u:" + me.id)) return json({ error: `Too many attempts. Wait ${LOCK_MIN} minutes.` }, 429);
        if (!same((await hashPassword(String(body.password || ""), me.salt)).hash, me.hash)) { this.fail("u:" + me.id); return json({ error: "Wrong password." }, 401); }
      }
      if (!body.code) {
        const secret = base32(rand(20));
        this.sql.exec("INSERT OR REPLACE INTO codes(k,hash,data,expires,tries) VALUES(?,?,?,?,0)", k, "", secret, Date.now() + 30 * 60000);
        const label = encodeURIComponent(ISSUER) + ":" + encodeURIComponent(me.name);
        return json({ secret, uri: `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(ISSUER)}&algorithm=SHA1&digits=6&period=30` });
      }
      const r = this.one("SELECT data, expires FROM codes WHERE k=?", k);
      const step = r && r.expires > Date.now() ? await checkTotp(r.data, String(body.code), 0) : 0;
      if (!step) { this.fail("u:" + me.id); return json({ error: "Wrong code — scan the QR again or wait for the next code." }, 401); }
      this.sql.exec("DELETE FROM codes WHERE k=?", k);
      this.sql.exec("UPDATE users SET totp=?, last_step=? WHERE id=?", r.data, step, me.id); this.onlyThisDevice(me);
      return json({ user: pubUser({ ...me, totp: r.data }, me.admin) });
    }

    // delete the account for good: needs the password (and the 2FA code when 2FA is on)
    if (path === "/api/account/delete" && method === "POST") {
      if (!me) return json({ error: "Log in first." }, 401);
      if (ADMINS.includes(me.id)) return json({ error: "The admin account can't be deleted here." }, 400);
      if (this.locked("u:" + me.id)) return json({ error: `Too many attempts. Wait ${LOCK_MIN} minutes.` }, 429);
      const okPass = same((await hashPassword(String(body.password || ""), me.salt)).hash, me.hash);
      const okCode = !me.totp || (okPass && await checkTotp(me.totp, String(body.code || ""), me.last_step));
      if (!okPass || !okCode) { this.fail("u:" + me.id); return json({ error: me.totp ? "Wrong password or code." : "Wrong password." }, 401); }
      this.sql.exec("DELETE FROM sessions WHERE uid=?", me.id);
      this.sql.exec("DELETE FROM codes WHERE k IN (?,?,?) OR data=?", "reg:" + me.id, "email:" + me.id, "2fa:" + me.id, me.id);
      this.sql.exec("UPDATE suggestions SET uid=NULL, name='Deleted account' WHERE uid=?", me.id);
      this.flushHits(); // counts still in memory carry this account too
      this.sql.exec("UPDATE st_vis SET uid=NULL WHERE uid=?", me.id);
      this.sql.exec("UPDATE donations SET uid='' WHERE uid=?", me.id); // the payment record stays for accounting, without the account
      this.sql.exec("DELETE FROM users WHERE id=?", me.id);
      if (this.env.PUSH) await this.push().drop(me.id).catch(() => {});
      return json({ ok: true }, 200, { "set-cookie": "bdoct_s=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0" });
    }
    if (path === "/api/logout" && method === "POST") {
      const m = (request.headers.get("cookie") || "").match(/(?:^|;\s*)bdoct_s=([A-Za-z0-9_-]+)/);
      if (m) this.sql.exec("DELETE FROM sessions WHERE token=?", await sha256(m[1]));
      return json({ ok: true }, 200, { "set-cookie": "bdoct_s=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0" });
    }

    if (path === "/api/suggestions" && method === "POST" && !me) {
      // guests: a name, no account; limited per connection (IP kept only as a hash)
      if (body.website) return json({ ok: true }); // bot trap field
      const name = body.kind === "recipe" && !body.name ? "Guest" : cleanNick(body.name); // "This recipe failed" asks for no name
      if (!validNick(name)) return json({ error: "Your name: 3–24 letters, numbers, spaces, _ or -." }, 400);
      const text = String(body.text || "").trim().slice(0, 2000), item = String(body.item || "").slice(0, 120);
      if (text.length < 3) return json({ error: "Write a few words." }, 400);
      const iph = await sha256("bdoct:" + ip);
      const day = this.one("SELECT COUNT(*) AS n FROM suggestions WHERE iph=? AND created>?", iph, Date.now() - 864e5);
      if (day.n >= 5) return json({ error: "That's 5 today from here — thanks! Log in to send more." }, 429);
      this.sql.exec("INSERT INTO suggestions(uid,name,item,text,created,guest,iph) VALUES(NULL,?,?,?,?,1,?)", name, item, text, Date.now(), iph);
      return json({ ok: true });
    }

    if (path === "/api/suggestions") {
      if (!me) return json({ error: "Log in first." }, 401);
      if (method === "POST") {
        const text = String(body.text || "").trim().slice(0, 2000), item = String(body.item || "").slice(0, 120);
        if (text.length < 3) return json({ error: "Write a few words." }, 400);
        const day = this.one("SELECT COUNT(*) AS n FROM suggestions WHERE uid=? AND created>?", me.id, Date.now() - 864e5);
        if (day.n >= 20) return json({ error: "That's 20 today — thanks! Try again tomorrow." }, 429);
        this.sql.exec("INSERT INTO suggestions(uid,name,item,text,created) VALUES(?,?,?,?,?)", me.id, me.nick || "", item, text, Date.now());
        return json({ ok: true });
      }
      // shown by nickname only — login names never leave the server
      const q = "SELECT s.id, COALESCE(NULLIF(u.nick,''), NULLIF(s.name,''), 'Adventurer') AS name, COALESCE(u.donated,0)>0 AS donor, s.guest, s.item, s.text, s.status, s.created, s.uid=? AS mine FROM suggestions s LEFT JOIN users u ON u.id=s.uid";
      const rows = me.admin
        ? this.sql.exec(q + " ORDER BY s.id DESC LIMIT 300", me.id).toArray()
        : this.sql.exec(q + " WHERE s.uid=? ORDER BY s.id DESC LIMIT 100", me.id, me.id).toArray();
      return json({ list: rows, admin: !!me.admin });
    }
    const st = path.match(/^\/api\/suggestions\/(\d+)$/);
    if (st && method === "POST") {
      if (!me) return json({ error: "Log in first." }, 401);
      const s = this.one("SELECT uid, status FROM suggestions WHERE id=?", +st[1]);
      if (!s) return json({ error: "Not found." }, 404);
      // the author can fix or delete their own suggestion until it is handled
      if (s.uid === me.id && (body.text !== undefined || body.delete)) {
        if (body.delete) { this.sql.exec("DELETE FROM suggestions WHERE id=?", +st[1]); return json({ ok: true }); }
        const text = String(body.text || "").trim().slice(0, 2000);
        if (text.length < 3) return json({ error: "Write a few words." }, 400);
        this.sql.exec("UPDATE suggestions SET text=? WHERE id=?", text, +st[1]);
        return json({ ok: true });
      }
      if (!me.admin) return json({ error: "Not allowed." }, 403);
      // done or rejected: the suggestion is handled, so it is removed
      if (["done", "rejected"].includes(body.status)) this.sql.exec("DELETE FROM suggestions WHERE id=?", +st[1]);
      return json({ ok: true });
    }
    return json({ error: "Not found." }, 404);
  }
}

// ---------------------------------------------------------------- the free AI (chat.js)
// its own object: the look-ups need more CPU time than a free Worker gets, and it keeps the day's count of what was used
const AI_DAY = 8500, AI_IP_DAY = 40, AI_IP_MIN = 6, AI_HOLD = 80; // neurons a day (Cloudflare gives 10,000 for the whole account), questions per address a day and a minute
export class Brain extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); useEnv(env); this.sql = ctx.storage.sql; this.last = new Map();
    this.sql.exec("CREATE TABLE IF NOT EXISTS used(day TEXT, k TEXT, n REAL, PRIMARY KEY(day,k))");
  }
  used(k) { const r = this.sql.exec("SELECT n FROM used WHERE day=? AND k=?", this.day, k).toArray()[0]; return r ? r.n : 0; }
  add(k, n) { this.sql.exec("INSERT INTO used(day,k,n) VALUES(?,?,?) ON CONFLICT(day,k) DO UPDATE SET n=n+excluded.n", this.day, k, n); }
  async fetch(request) {
    const day = new Date().toISOString().slice(0, 10), now = Date.now(); // the quota starts again at 00:00 UTC
    if (this.day !== day) { this.day = day; this.sql.exec("DELETE FROM used WHERE day<>?", day); this.last.clear(); }
    if (!(request.headers.get("content-type") || "").includes("application/json")) return json({ error: "Expected JSON." }, 415);
    const raw = await request.text(); if (raw.length > 20000) return json({ error: "Too big." }, 413);
    let b; try { b = JSON.parse(raw); } catch { return json({ error: "Bad JSON." }, 400); }
    const M = (Array.isArray(b.messages) ? b.messages : []).slice(-7).filter((m) => m && typeof m.content === "string" && m.content.trim()).map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content.trim().slice(0, 600) }));
    while (M.length && M[0].role !== "user") M.shift();
    if (!M.length || M[M.length - 1].role !== "user") return json({ error: "Empty question." }, 400);
    let tz = "Europe/Berlin"; try { if (typeof b.tz === "string" && b.tz.length < 50) { new Intl.DateTimeFormat("en", { timeZone: b.tz }); tz = b.tz; } } catch { /* unknown zone */ }
    const who = "ip:" + (await sha256("bdoct:" + day + clientIp(request))).slice(0, 16);
    const t = (this.last.get(who) || []).filter((x) => now - x < 60000);
    if (t.length >= AI_IP_MIN) return json({ error: "slow", why: "slow" }, 429);
    if (this.used(who) >= AI_IP_DAY) return json({ error: "limit", why: "you" }, 429);
    if (this.used("neurons") >= AI_DAY) return json({ error: "limit", why: "day" }, 429);
    this.last.set(who, [...t, now]); this.add(who, 1);
    this.add("neurons", AI_HOLD); // held until the answer is counted, so many people asking at once can't pass the day's limit together
    const url = new URL(request.url), env = this.env;
    try {
      const r = await chat({ env, url, news, prices: () => prices(new Request(new URL("/api/prices", url)), env, new URL("/api/prices", url)) }, M, tz, Object.hasOwn(MODELS, b.model) ? b.model : null);
      this.add("neurons", r.neurons - AI_HOLD); this.add("answers", 1);
      return json({ text: r.text, tools: r.tools, model: r.model, neurons: Math.round(r.neurons), left: Math.max(0, AI_IP_DAY - this.used(who)) });
    } catch (e) {
      this.add("neurons", (quotaErr(e) ? AI_DAY : e.neurons || 0) - AI_HOLD);
      return json({ error: "ai", why: quotaErr(e) ? "day" : "ai" }, quotaErr(e) ? 429 : 502);
    }
  }
}

// ---------------------------------------------------------------- notifications with the site closed (push.js)
export class Push extends PushBase(DurableObject) {}
