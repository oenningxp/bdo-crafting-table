// BDO Crafting Table — Cloudflare Worker.
// Static files come from ./public; /api/* goes to one SQLite Durable Object that keeps
// accounts (username + password + mandatory TOTP 2FA), sessions and suggestions.
import { DurableObject } from "cloudflare:workers";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/prices") return prices(request, env, url);
    if (url.pathname === "/api/grind-rates") return grindRates();
    if (url.pathname.startsWith("/api/")) {
      const stub = env.ACCOUNTS.get(env.ACCOUNTS.idFromName("main"));
      return stub.fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
};

// ---------------------------------------------------------------- grind drop rates
// garmoth.com Grind Tracker community averages (items/hour per spot, no buffs). garmoth resets a
// spot's window after patches that change it. Refreshed at most once a day per edge location;
// the site falls back to the copy bundled in game.json if this fails.
async function grindRates() {
  const cache = caches.default;
  const key = new Request("https://cache.bdoct/grind-rates-v1");
  const hit = await cache.match(key);
  if (hit) return new Response(await hit.text(), { headers: { "content-type": "application/json", "cache-control": "public, max-age=3600" } });
  let body = "{}", ok = false;
  try {
    const r = await fetch("https://api.garmoth.com/api/grind-tracker/collective/all", {
      headers: { accept: "application/json", "user-agent": "bdo-crafting-table (+https://bdo-crafting-table.8rc845p6gg.workers.dev)" },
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
// One upstream sweep per region every 15 minutes, shared by every visitor through the edge cache.
// the site uses the EU Central Market only
const REGIONS = { eu: "eu-trade.naeu.playblackdesert.com" };
async function prices(request, env, url) {
  const region = REGIONS[url.searchParams.get("region")] ? url.searchParams.get("region") : "eu";
  const cache = caches.default;
  const key = new Request(`https://cache.bdoct/prices-${region}-v3`);
  const hit = await cache.match(key);
  if (hit) return new Response(await hit.text(), { headers: { "content-type": "application/json", "cache-control": "public, max-age=60" } });
  const g = await (await env.ASSETS.fetch(new Request(new URL("/game.json", url)))).json();
  const ids = Object.entries(g.items).filter(([, v]) => v.mc).map(([k]) => k).sort((a, b) => a - b);
  const out = {};
  const parse = (msg) => {
    for (const row of String(msg || "").split("|")) {
      const f = row.split("-").map(Number);
      if (f.length >= 4 && f[0]) out[f[0]] = [f[2], f[1], f[3]]; // [price, stock, total trades]
    }
  };
  // the market answers "too many results" above ~100-150 ids per search, and a free Worker
  // may make at most 50 outgoing requests, so: 100 ids per request, at most 45 requests.
  const chunks = [];
  for (let i = 0; i < ids.length && chunks.length < 45; i += 100) chunks.push(ids.slice(i, i + 100));
  const failed = [];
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
  const diag = { requests: chunks.length, failed: failed.length, skipped: Math.max(0, ids.length - chunks.length * 100), sample: failed.slice(0, 3) };
  const res = new Response(JSON.stringify({ region, t: Date.now(), n: Object.keys(out).length, diag, p: out }), {
    headers: { "content-type": "application/json", // a partial sweep is retried sooner
    "cache-control": `public, max-age=${!Object.keys(out).length ? 30 : failed.length ? 120 : 900}` },
  });
  await cache.put(key, res.clone());
  // browsers keep it only a minute; the edge copy above is what saves the market from load
  const body = await res.text();
  return new Response(body, { headers: { "content-type": "application/json", "cache-control": "public, max-age=60" } });
}

const enc = new TextEncoder();
const ISSUER = "BDO Crafting Table";
const SESSION_DAYS = 30;
const LOCK_AFTER = 8, LOCK_MIN = 15;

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
const CLASSES = ["warrior","ranger","sorceress","berserker","tamer","musa","maehwa","valkyrie","kunoichi","ninja","wizard","witch","dark knight","striker","mystic","lahn","archer","shai","guardian","hashashin","nova","sage","corsair","drakania","woosa","maegu","scholar","dosa","deadeye","wukong","seraph","agent"];
// life skills: { cooking: 1..180, ... } (Beginner 1 = 1 … Guru 100 = 180)
const LIFESKILLS = ["gathering","fishing","hunting","cooking","alchemy","processing","training","trading","farming","sailing","barter"];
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
function parseGear(t) { try { const o = JSON.parse(t || "{}"), n = v => Math.max(0, Math.min(9999, Math.round(+v || 0))); return { ap: n(o.ap), dp: n(o.dp) }; } catch { return { ap: 0, dp: 0 }; } }
// nickname: what other people see; never the login name
const cleanNick = (n) => String(n || "").replace(/\s+/g, " ").trim();
const validNick = (n) => /^[\p{L}\p{N}_\- ]{3,24}$/u.test(n);
const validPass = (p) => typeof p === "string" && p.length >= 10 && p.length <= 200;

export class Accounts extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS users(
      id TEXT PRIMARY KEY, name TEXT, salt TEXT, hash TEXT, totp TEXT, last_step INTEGER DEFAULT 0,
      active INTEGER DEFAULT 0, admin INTEGER DEFAULT 0, created INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid TEXT, expires INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS fails(k TEXT PRIMARY KEY, n INTEGER, until INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS suggestions(
      id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT, name TEXT, item TEXT, text TEXT, status TEXT DEFAULT 'new', created INTEGER)`);
    try { this.sql.exec("ALTER TABLE users ADD COLUMN nick TEXT"); } catch { /* already there */ }
    try { this.sql.exec("ALTER TABLE suggestions ADD COLUMN guest INTEGER DEFAULT 0"); } catch { /* already there */ }
    try { this.sql.exec("ALTER TABLE suggestions ADD COLUMN iph TEXT"); } catch { /* already there */ }
    try { this.sql.exec("ALTER TABLE users ADD COLUMN skills TEXT"); } catch { /* already there */ }
    try { this.sql.exec("ALTER TABLE users ADD COLUMN cls TEXT"); } catch { /* already there */ }
    try { this.sql.exec("ALTER TABLE users ADD COLUMN gear TEXT"); } catch { /* already there */ }
  }
  one(q, ...a) { const r = this.sql.exec(q, ...a).toArray(); return r[0] || null; }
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
    const s = this.one("SELECT uid, expires FROM sessions WHERE token=?", await sha256(m[1]));
    if (!s || s.expires < Date.now()) return null;
    const u = this.one("SELECT id, name, nick, skills, cls, gear FROM users WHERE id=? AND active=1", s.uid);
    if (u) u.admin = ADMINS.includes(u.id) ? 1 : 0;
    return u;
  }
  nickProblem(nick, uid) {
    if (!validNick(nick)) return "Nickname: 3–24 letters, numbers, spaces, _ or -.";
    const low = nick.toLowerCase();
    if (low === uid) return "Pick a nickname that is different from your login name.";
    const fresh = Date.now() - 30 * 60000;
    if (this.one("SELECT id FROM users WHERE lower(nick)=? AND id<>? AND (active=1 OR created>?)", low, uid, fresh) || this.one("SELECT id FROM users WHERE id=? AND id<>? AND active=1", low, uid))
      return "That nickname is taken.";
    return "";
  }
  async fetch(request) {
    try { return await this.route(request); }
    catch (e) { console.error("accounts:", e && e.stack || e); return json({ error: "Server error." }, 500); }
  }
  async route(request) {
    const url = new URL(request.url), path = url.pathname, method = request.method;
    const ip = request.headers.get("CF-Connecting-IP") || "?";
    let body = {};
    if (method === "POST") {
      if (!(request.headers.get("content-type") || "").includes("application/json")) return json({ error: "Expected JSON." }, 415);
      try { body = await request.json(); } catch { return json({ error: "Bad JSON." }, 400); }
    }
    const me = await this.user(request);

    if (path === "/api/me" && method === "GET")
      return json({ user: me ? { nick: me.nick || "", admin: !!me.admin, skills: parseSkills(me.skills), cls: me.cls || "", gear: parseGear(me.gear) } : null });

    if (path === "/api/skills" && method === "POST") {
      if (!me) return json({ error: "Log in first." }, 401);
      const sk = cleanSkills(body.skills);
      this.sql.exec("UPDATE users SET skills=? WHERE id=?", JSON.stringify(sk), me.id);
      return json({ skills: sk });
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

    if (path === "/api/nickname" && method === "POST") {
      if (!me) return json({ error: "Log in first." }, 401);
      const nick = cleanNick(body.nickname), bad = this.nickProblem(nick, me.id);
      if (bad) return json({ error: bad }, 400);
      this.sql.exec("UPDATE users SET nick=? WHERE id=?", nick, me.id);
      return json({ user: { nick, admin: !!me.admin, skills: parseSkills(me.skills), cls: me.cls || "", gear: parseGear(me.gear) } });
    }

    if (path === "/api/register" && method === "POST") {
      const { username, password } = body, nick = cleanNick(body.nickname);
      if (!validName(username)) return json({ error: "Username: 3–20 letters, numbers or _." }, 400);
      const badNick = this.nickProblem(nick, username.toLowerCase());
      if (badNick) return json({ error: badNick }, 400);
      if (!validPass(password)) return json({ error: "Password: at least 10 characters." }, 400);
      if (this.locked("reg:" + ip)) return json({ error: "Too many sign-ups from here. Try again later." }, 429);
      const id = username.toLowerCase();
      const ex = this.one("SELECT active, created FROM users WHERE id=?", id);
      if (ex && (ex.active || ex.created > Date.now() - 30 * 60000)) return json({ error: "That username is taken." }, 409);
      this.fail("reg:" + ip); // counts sign-ups per IP (locks after a burst)
      this.sql.exec("DELETE FROM users WHERE active=0 AND created<?", Date.now() - 864e5);
      this.sql.exec("DELETE FROM fails WHERE until>0 AND until<?", Date.now());
      const { salt, hash } = await hashPassword(password);
      const secret = base32(rand(20));
      this.sql.exec("INSERT OR REPLACE INTO users(id,name,nick,salt,hash,totp,last_step,active,admin,created) VALUES(?,?,?,?,?,?,0,0,0,?)",
        id, username, nick, salt, hash, secret, Date.now());
      const label = encodeURIComponent(ISSUER) + ":" + encodeURIComponent(username);
      const uri = `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(ISSUER)}&algorithm=SHA1&digits=6&period=30`;
      return json({ secret, uri });
    }

    if ((path === "/api/register/confirm" || path === "/api/login") && method === "POST") {
      const { username, password, code } = body;
      if (!validName(username) || typeof password !== "string") return json({ error: "Wrong username, password or code." }, 400);
      const id = username.toLowerCase();
      if (this.locked("u:" + id) || this.locked("ip:" + ip)) return json({ error: `Too many attempts. Wait ${LOCK_MIN} minutes.` }, 429);
      const u = this.one("SELECT * FROM users WHERE id=?", id);
      const confirming = path === "/api/register/confirm";
      const ph = (await hashPassword(password, u ? u.salt : "00".repeat(16))).hash;
      const ok = u && (confirming ? !u.active : u.active) && same(ph, u.hash);
      const step = ok ? await checkTotp(u.totp, String(code || ""), u.last_step) : 0;
      if (!step) { this.fail("u:" + id); this.fail("ip:" + ip); return json({ error: "Wrong username, password or code." }, 401); }
      this.clear("u:" + id);
      const admin = ADMINS.includes(id) ? 1 : 0;
      this.sql.exec("UPDATE users SET last_step=?, active=1, admin=? WHERE id=?", step, admin, id);
      this.sql.exec("DELETE FROM sessions WHERE expires<?", Date.now());
      return json({ user: { nick: u.nick || "", admin: !!admin, skills: parseSkills(u.skills), cls: u.cls || "", gear: parseGear(u.gear) } }, 200, { "set-cookie": await this.session(id) });
    }

    if (path === "/api/logout" && method === "POST") {
      const m = (request.headers.get("cookie") || "").match(/(?:^|;\s*)bdoct_s=([A-Za-z0-9_-]+)/);
      if (m) this.sql.exec("DELETE FROM sessions WHERE token=?", await sha256(m[1]));
      return json({ ok: true }, 200, { "set-cookie": "bdoct_s=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0" });
    }

    if (path === "/api/suggestions" && method === "POST" && !me) {
      // guests: a name, no account; limited per connection (IP kept only as a hash)
      if (body.website) return json({ ok: true }); // bot trap field
      const name = cleanNick(body.name);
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
      const q = "SELECT s.id, COALESCE(NULLIF(u.nick,''), NULLIF(s.name,''), 'Adventurer') AS name, s.guest, s.item, s.text, s.status, s.created FROM suggestions s LEFT JOIN users u ON u.id=s.uid";
      const rows = me.admin
        ? this.sql.exec(q + " ORDER BY s.id DESC LIMIT 300").toArray()
        : this.sql.exec(q + " WHERE s.uid=? ORDER BY s.id DESC LIMIT 100", me.id).toArray();
      return json({ list: rows, admin: !!me.admin });
    }
    const st = path.match(/^\/api\/suggestions\/(\d+)$/);
    if (st && method === "POST") {
      if (!me || !me.admin) return json({ error: "Not allowed." }, 403);
      // done or rejected: the suggestion is handled, so it is removed
      if (["done", "rejected"].includes(body.status)) this.sql.exec("DELETE FROM suggestions WHERE id=?", +st[1]);
      return json({ ok: true });
    }
    return json({ error: "Not found." }, 404);
  }
}
