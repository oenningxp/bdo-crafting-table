// Notifications with the site closed (worker/push.js), from the account to the device: node tests/push.mjs
import crypto from "node:crypto"; import { DatabaseSync } from "node:sqlite"; import { loadWorker, assets } from "./local-worker.mjs";
const RealDate = Date.now; let NOW = Date.UTC(2027, 0, 11, 12, 1); Date.now = () => NOW; console.error = () => {};
let stock = 0, codes = ["AAAA-1111"], gone = false; const SENT = [], cache = new Map();
globalThis.caches = { default: { match: async (r) => { const c = cache.get(r.url || r); return c ? new Response(c) : undefined; }, put: async () => {} } };
globalThis.fetch = async (u, o) => { u = String(u.url || u); if (/Trademarket/.test(u)) return new Response(JSON.stringify({ resultCode: 0, resultMsg: JSON.parse(o.body).searchResult.split(",").map((i) => `${i}-${stock}-1000-9`).join("|") }));
  if (/push/.test(u) || /fcm/.test(u)) { SENT.push({ u, h: o.headers, b: Buffer.from(o.body) }); return new Response("", { status: gone ? 410 : 201 }); } return new Response("{}", { status: 503 }); };
const news = () => cache.set("https://cache.bdoct/news-v6", JSON.stringify({ coupons: codes.map((code) => ({ code, exp: 0 })) })); news();
const M = await loadWorker(), mk = () => { const db = new DatabaseSync(":memory:"); return { db, sql: { exec: (q, ...a) => { const s = db.prepare(q); if (/^\s*SELECT/i.test(q)) { const r = s.all(...a); return { toArray: () => r }; } s.run(...a); return { toArray: () => [] }; } } }; };
let bad = 0; const ok = (n, x, i) => { if (!x) bad++; console.log((x ? "ok    " : "FAIL  ") + n + (x ? "" : " " + JSON.stringify(i))); };
const st = mk(); let ALARM = 0; const P = new M.Push({ storage: { sql: st.sql, setAlarm: async (t) => { ALARM = t; }, deleteAlarm: async () => { ALARM = 0; } } }, { ASSETS: assets });
const env = { ASSETS: assets, PUSH: { idFromName: () => 1, get: () => P } }, acc = mk(), A = new M.Accounts({ storage: { sql: acc.sql } }, env); env.ACCOUNTS = { idFromName: () => 1, get: () => ({ fetch: (r) => A.fetch(r) }) };
const ask = async (p, body, cookie) => { const r = await M.default.fetch(new Request("https://bdocraft.com/api/" + p, { method: body ? "POST" : "GET", headers: { "CF-Connecting-IP": "1.1.1.1", ...(body ? { "content-type": "application/json" } : {}), ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined }), env, { waitUntil: (x) => x }); return { s: r.status, d: await r.json().catch(() => null) }; };
// a logged-in account, written straight into the database
acc.sql.exec("INSERT INTO users(id,name,nick,active,created) VALUES('ana','ana','Ana',1,1)"); acc.sql.exec("INSERT INTO sessions(token,uid,expires) VALUES(?,?,?)", crypto.createHash("sha256").update("tok").digest("hex"), "ana", NOW * 2); const C = "bdoct_s=tok";
// a device
const ua = crypto.createECDH("prime256v1"); ua.generateKeys(); const auth = crypto.randomBytes(16), sub = (ep) => ({ endpoint: ep, keys: { p256dh: ua.getPublicKey().toString("base64url"), auth: auth.toString("base64url") } });
const open = (b) => { const salt = b.subarray(0, 16), n = b[20], pub = b.subarray(21, 21 + n), H = (s, k, i, l) => Buffer.from(crypto.hkdfSync("sha256", k, s, i, l)), ikm = H(auth, ua.computeSecret(pub), Buffer.concat([Buffer.from("WebPush: info\0"), ua.getPublicKey(), pub]), 32), d = crypto.createDecipheriv("aes-128-gcm", H(salt, ikm, Buffer.from("Content-Encoding: aes128gcm\0"), 16), H(salt, ikm, Buffer.from("Content-Encoding: nonce\0"), 12)), x = b.subarray(21 + n); d.setAuthTag(x.subarray(-16)); const t = Buffer.concat([d.update(x.subarray(0, -16)), d.final()]); return JSON.parse(t.subarray(0, t.lastIndexOf(2)).toString()); };
const run = async (until, max = 400) => { const from = SENT.length; while (ALARM && ALARM <= until && max--) { NOW = Math.max(NOW, ALARM); ALARM = 0; await P.alarm(); } NOW = until; return SENT.slice(from).map((x) => open(x.b)); };
ok("needs a login", (await ask("push")).s === 401);
const key = (await ask("push", null, C)).d.key; ok("public key", Buffer.from(key, "base64url").length === 65);
ok("other addresses refused", (await ask("push", { sub: sub("https://evil.example/x") }, C)).s === 400 && (await ask("push", { sub: sub("https://127.0.0.1/x") }, C)).s === 400);
await ask("prefs", { prefs: { d: { bossbell: { v: ["kzarka"], m: 1 }, watch: { v: { beer: { n: 5, f: 0, g: 9213, t: "Beer" } }, m: 1 }, "cpn-notify": { v: 1, m: 1 } } } }, C); ok("nothing kept without a device", ALARM === 0);
ok("device on", (await ask("push", { sub: sub("https://fcm.googleapis.com/fcm/send/abc") }, C)).s === 200);
let L = await run(NOW + 5000); ok("welcome message, readable by the device", L.length === 1 && L[0].t === "Notifications are on", L);
{ const h = SENT[0].h.authorization, [, t, k] = /^vapid t=(\S+), k=(\S+)$/.exec(h), [a, b, s] = t.split("."); const raw = Buffer.from(k, "base64url"), jwk = crypto.createPublicKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: raw.subarray(1, 33).toString("base64url"), y: raw.subarray(33).toString("base64url") } });
  ok("signed by us", k === key && crypto.verify("sha256", Buffer.from(a + "." + b), { key: jwk, dsaEncoding: "ieee-p1363" }, Buffer.from(s, "base64url")) && JSON.parse(Buffer.from(b, "base64url")).aud === "https://fcm.googleapis.com"); }
L = await run(NOW + 24 * 36e5); const kz = L.filter((x) => /Kzarka/.test(x.t)); ok("a day of Kzarka: 15 minutes before and at the spawn, nothing else", kz.length >= 2 && kz.length === L.length && kz.filter((x) => /15 minutes/.test(x.t)).length === kz.length / 2, L);
stock = 9; codes.push("BBBB-2222"); news(); L = await run(NOW + 61 * 6e4); ok("stock and coupon, once each", L.filter((x) => x.t === "Beer is for sale").length === 1 && L.filter((x) => /BBBB-2222/.test(x.b)).length === 1, L);
L = (await run(NOW + 3 * 36e5)).filter((x) => /Beer|coupon/.test(x.t)); ok("not again while it stays", !L.length, L);
await ask("prefs", { prefs: { d: { bossbell: { v: [], m: NOW }, watch: { v: {}, m: NOW }, "cpn-notify": { v: 0, m: NOW } } } }, C); ok("alerts off: the object sleeps", ALARM === 0, ALARM);
await ask("prefs", { prefs: { d: { bossbell: { v: ["kzarka", "karanda"], m: NOW + 1 } } } }, C); for (let i = 0; i < 9; i++) await ask("push", { sub: sub("https://fcm.googleapis.com/fcm/send/d" + i) }, C); ok("at most 6 devices", st.db.prepare("SELECT COUNT(*) n FROM subs").get().n === 6);
gone = true; await run(NOW + 48 * 36e5); ok("devices that no longer exist are forgotten", st.db.prepare("SELECT (SELECT COUNT(*) FROM subs)+(SELECT COUNT(*) FROM rules)+(SELECT COUNT(*) FROM q) n").get().n === 0 && ALARM === 0, ALARM);
gone = false; await ask("push", { sub: sub("https://web.push.apple.com/abc") }, C); await ask("push", { off: "https://web.push.apple.com/abc" }, C); ok("turned off", st.db.prepare("SELECT COUNT(*) n FROM subs").get().n === 0);
// the AFK Planner's button: the whole market, once every 15 minutes for the whole site
{ let n = 0, down = false; const F = globalThis.fetch; globalThis.fetch = async (u, o) => { if (/Trademarket/.test(String(u))) { n++; if (down) return new Response("busy", { status: 503 }); } return F(u, o); };
  const go = async (ip) => { const r = await M.default.fetch(new Request("https://bdocraft.com/api/market-update", { method: "POST", headers: { "CF-Connecting-IP": ip } }), env, {}); return { s: r.status, d: await r.json() }; };
  down = true; ok("market down: an error, and no wait", (await go("1.1.1.1")).s === 502); down = false; n = 0;
  const [a, b] = await Promise.all([go("1.1.1.1"), go("2.2.2.2")]), one = n; ok("two at once: one reading", a.d.now + b.d.now === 1 && one <= 48 && one > 30, [a.s, b.s, one]); ok("15 min to wait", a.d.wait === 9e5, a.d.wait);
  NOW += 14 * 60000; const c = await go("3.3.3.3"); ok("someone else 14 min later: the same copy, 1 min left", c.d.now === 0 && c.d.wait === 60000 && c.d.t === a.d.t && n === one && Object.keys(c.d.p).length > 5000, [c.d.wait, n]);
  NOW += 61000; ok("after 15 min it reads again", (await go("3.3.3.3")).d.now === 1 && n === 2 * one, n); }
Date.now = RealDate; console.log(bad ? bad + " failed" : "push: all good"); process.exit(bad ? 1 : 0);
