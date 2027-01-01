// Notifications with the site closed (Web Push). One object keeps the devices that asked for them and a copy of what their account
// wants to know (bosses, stock alerts, coupons), and wakes itself up by an alarm only when something is due.
//   subs  — a device: the address its browser gave, with the keys only that browser can read messages with
//   rules — per account: b = boss ids, w = { page: { n: wanted stock, g: game id, t: name } }, c = coupons on/off
//   q     — messages still to send: a free Worker makes at most 50 outgoing requests per call, so 30 go at a time
import { spawns } from "./mcp.js";
import { news, useEnv } from "./news.js";
const te = new TextEncoder(), EC = { name: "ECDSA", namedCurve: "P-256" }, DH = { name: "ECDH", namedCurve: "P-256" };
const b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const un64 = (s) => Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const join = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const hkdf = async (salt, ikm, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), n * 8));
// the message, readable only by the device (RFC 8291, aes128gcm)
export async function seal(p256, auth, text) {
  const ua = un64(p256), me = await crypto.subtle.generateKey(DH, true, ["deriveBits"]), pub = new Uint8Array(await crypto.subtle.exportKey("raw", me.publicKey)), salt = crypto.getRandomValues(new Uint8Array(16));
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", ua, DH, false, []) }, me.privateKey, 256));
  const ikm = await hkdf(un64(auth), secret, join(te.encode("WebPush: info\0"), ua, pub), 32);
  const key = await crypto.subtle.importKey("raw", await hkdf(salt, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["encrypt"]);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: await hkdf(salt, ikm, te.encode("Content-Encoding: nonce\0"), 12) }, key, join(te.encode(text), new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0, pub.length]), pub, body);
}
// only the browsers' own message services: nobody can make this server call another address
const OKHOST = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com|web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com)$/;
export function cleanSub(s) {
  try { const u = new URL(s.endpoint), k = s.keys || {}; if (u.protocol !== "https:" || u.port || !OKHOST.test(u.hostname) || s.endpoint.length > 1000) return null;
    return un64(k.p256dh).length === 65 && un64(k.auth).length === 16 ? { ep: u.href, p256: k.p256dh, auth: k.auth } : null; } catch { return null; }
}
// what an account wants to know, out of its saved settings
export function rulesOf(prefs) {
  const d = (prefs && prefs.d) || {}, v = (k) => d[k] && d[k].v, w = {};
  for (const [k, x] of Object.entries(v("watch") || {}).slice(0, 60)) if (x && x.g > 0) w[k] = { n: Math.max(1, Math.floor(+x.n) || 1), g: Math.floor(+x.g), t: String(x.t || "An item you follow"), f: x.f ? 1 : 0 };
  return { b: (Array.isArray(v("bossbell")) ? v("bossbell") : []).filter((x) => /^[a-z0-9-]{1,40}$/.test(x)).slice(0, 40), w, c: v("cpn-notify") === 1 ? 1 : 0 };
}
const MIN = 6e4, STOCK = 30 * MIN, COUP = 60 * MIN;
const list = (L) => (L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " and " + L.at(-1));

export const PushBase = (Base) => class extends Base {
  constructor(ctx, env) {
    super(ctx, env); useEnv(env); this.st = ctx.storage; this.sql = ctx.storage.sql; this.vapid = null; this.jwt = new Map();
    for (const q of ["kv(k TEXT PRIMARY KEY, v TEXT)", "subs(ep TEXT PRIMARY KEY, uid TEXT, p256 TEXT, auth TEXT, made INTEGER)", "rules(uid TEXT PRIMARY KEY, b TEXT, w TEXT, c INTEGER)", "fired(uid TEXT, k TEXT, f INTEGER, PRIMARY KEY(uid,k))", "q(id INTEGER PRIMARY KEY AUTOINCREMENT, ep TEXT, body TEXT, until INTEGER)"]) this.sql.exec("CREATE TABLE IF NOT EXISTS " + q);
    this.sql.exec("CREATE INDEX IF NOT EXISTS subs_uid ON subs(uid)");
  }
  all(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  get(k) { const r = this.all("SELECT v FROM kv WHERE k=?", k)[0]; return r ? JSON.parse(r.v) : null; }
  set(k, v) { this.sql.exec("INSERT OR REPLACE INTO kv(k,v) VALUES(?,?)", k, JSON.stringify(v)); }
  // the pair of keys that says a message is ours: made here the first time, never leaves this object
  async keys() {
    if (this.vapid) return this.vapid; let j = this.get("vapid");
    if (!j) { const p = await crypto.subtle.generateKey(EC, true, ["sign", "verify"]), n = { prv: await crypto.subtle.exportKey("jwk", p.privateKey), pub: b64(await crypto.subtle.exportKey("raw", p.publicKey)) }; j = this.get("vapid"); if (!j) this.set("vapid", j = n); }
    return this.vapid = { pub: j.pub, prv: await crypto.subtle.importKey("jwk", j.prv, EC, false, ["sign"]) };
  }
  async auth(origin) {
    const c = this.jwt.get(origin); if (c && c.exp > Date.now() + 36e5) return c.h; const K = await this.keys(), exp = Date.now() + 12 * 36e5;
    const t = b64(te.encode('{"typ":"JWT","alg":"ES256"}')) + "." + b64(te.encode(JSON.stringify({ aud: origin, exp: Math.floor(exp / 1000), sub: "https://bdocraft.com" })));
    const h = `vapid t=${t}.${b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, K.prv, te.encode(t)))}, k=${K.pub}`; this.jwt.set(origin, { h, exp }); return h;
  }
  /* ---- called by the accounts object, which knows who is asking */
  async key() { return (await this.keys()).pub; }
  async add(uid, sub, rules) {
    const s = cleanSub(sub); if (!s) return false; const now = Date.now(), nu = !this.all("SELECT 1 AS x FROM subs WHERE ep=? AND uid=?", s.ep, uid).length;
    this.sql.exec("INSERT OR REPLACE INTO subs(ep,uid,p256,auth,made) VALUES(?,?,?,?,?)", s.ep, uid, s.p256, s.auth, now);
    this.sql.exec("DELETE FROM subs WHERE uid=? AND ep NOT IN (SELECT ep FROM subs WHERE uid=? ORDER BY made DESC LIMIT 6)", uid, uid);
    this.save(uid, rules);
    const nb = rules.b.length, nw = Object.keys(rules.w).length, said = list([nb && `${nb} boss${nb > 1 ? "es" : ""}`, nw && `${nw} item${nw > 1 ? "s" : ""} in stock`, rules.c && "new coupons"].filter(Boolean));
    if (nu) this.put([s.ep], { t: "Notifications are on", b: said ? `You will hear about ${said}, even with the site closed.` : "Now choose what to hear about: bosses in Boss Timer, items with Stock alert, or new coupons.", g: "bdoct-on", u: "/" }, 10 * MIN);
    await this.plan(); return true;
  }
  async drop(uid, ep) { if (ep) this.sql.exec("DELETE FROM subs WHERE uid=? AND ep=?", uid, String(ep)); else this.sql.exec("DELETE FROM subs WHERE uid=?", uid); this.sweep(uid); await this.plan(); }
  async rules(uid, R) { if (!this.all("SELECT 1 AS x FROM subs WHERE uid=? LIMIT 1", uid).length) return; this.save(uid, R); await this.plan(); }
  sweep(uid) { if (!this.all("SELECT 1 AS x FROM subs WHERE uid=? LIMIT 1", uid).length) { this.sql.exec("DELETE FROM rules WHERE uid=?", uid); this.sql.exec("DELETE FROM fired WHERE uid=?", uid); } }
  save(uid, R) {
    const old = this.all("SELECT b, w, c FROM rules WHERE uid=?", uid)[0], w0 = old ? JSON.parse(old.w) : {}, w = {};
    for (const k in R.w) { const x = R.w[k]; w[k] = { n: x.n, g: x.g, t: x.t }; if (!w0[k] || w0[k].n !== x.n) this.sql.exec("INSERT OR REPLACE INTO fired(uid,k,f) VALUES(?,?,?)", uid, k, x.f); }
    for (const k in w0) if (!w[k]) this.sql.exec("DELETE FROM fired WHERE uid=? AND k=?", uid, k);
    const b = JSON.stringify(R.b), ws = JSON.stringify(w); if (!old || old.b !== b || old.w !== ws || old.c !== R.c) this.sql.exec("INSERT OR REPLACE INTO rules(uid,b,w,c) VALUES(?,?,?,?)", uid, b, ws, R.c);
  }
  /* a small shelf for the last good reading of pages that sometimes refuse (news.js, buffs.js) */
  async recall(k) { return this.get("keep:" + k); }
  async keep(k, v) { this.set("keep:" + k, v); }
  /* ---- when to wake up, and what to do then */
  put(eps, m, ttl) { const body = JSON.stringify(m), until = Date.now() + ttl; for (const ep of eps) this.sql.exec("INSERT INTO q(ep,body,until) VALUES(?,?,?)", ep, body, until); }
  tell(uid, m, ttl) { this.put(this.all("SELECT ep FROM subs WHERE uid=?", uid).map((x) => x.ep), m, ttl); }
  users() { return this.all("SELECT uid, b, w, c FROM rules").map((r) => ({ uid: r.uid, b: JSON.parse(r.b), w: JSON.parse(r.w), c: r.c })); }
  async bosses() { return this.bs ||= await (await this.env.ASSETS.fetch(new Request("https://bdocraft.com/mcp-data/boss.json"))).json(); }
  async plan() {
    const now = Date.now(); if (this.all("SELECT 1 AS x FROM q LIMIT 1").length) return this.st.setAlarm(now + 1000);
    const U = this.users(), T = []; if (!U.length) return this.st.deleteAlarm();
    const want = new Set(U.flatMap((u) => u.b));
    if (want.size) { try { const next = spawns(await this.bosses(), now - 1, now + 8 * 864e5).filter(([, L]) => L.some((b) => want.has(b.id))).flatMap(([t]) => [t - 15 * MIN, t]).filter((t) => t > Math.max(now, this.get("boss") || 0)); if (next.length) T.push(Math.min(...next)); else T.push(now + 864e5); } catch { T.push(now + 5 * MIN); } }
    if (U.some((u) => Object.keys(u.w).length)) T.push((this.get("stock") || 0) + STOCK);
    if (U.some((u) => u.c)) T.push((this.get("coupons") || 0) + COUP);
    if (T.length) return this.st.setAlarm(Math.max(now + 1000, Math.min(...T))); return this.st.deleteAlarm();
  }
  async alarm() {
    try { if (this.all("SELECT 1 AS x FROM q LIMIT 1").length) await this.send(); else { const U = this.users(); await this.doBosses(U); if (!(await this.doStock(U))) await this.doCoupons(U); } }
    catch (e) { console.error("push:", e && e.message); }
    await this.plan();
  }
  async doBosses(U) {
    const now = Date.now(), from = Math.max(this.get("boss") || now - 2 * MIN, now - 10 * MIN); if (!U.some((u) => u.b.length)) return;
    const S = spawns(await this.bosses(), from - MIN, now + 16 * MIN); this.set("boss", now);
    for (const [t, L] of S) for (const lead of [15 * MIN, 0]) { const at = t - lead; if (at <= from || at > now) continue;
      for (const u of U) { const M = L.filter((b) => u.b.includes(b.id)); if (!M.length) continue; const n = list(M.map((b) => b.n)), one = M.length === 1;
        this.tell(u.uid, { t: lead ? `${n} spawn${one ? "s" : ""} in 15 minutes` : `${n} ha${one ? "s" : "ve"} spawned!`, b: M.map((b) => b.at).join(" · "), g: "boss-" + t, u: one ? "/#boss-" + M[0].id : "/#tab/Boss%20Timer" }, 15 * MIN); } }
  }
  /* the whole market, for the AFK Planner's button: read at most once every 15 minutes for the whole site. In between, the same copy and the
     time left. A reading that failed doesn't start the wait */
  async market(ids) {
    const old = this.get("market"), left = (t) => Math.max(0, t + 15 * MIN - Date.now());
    if (old && left(old.t)) return { now: 0, wait: left(old.t), t: old.t, p: old.p };
    if (this.mkBusy) { const d = await this.mkBusy; return d && { now: 0, wait: left(d.t), t: d.t, p: d.p }; }
    const read = async () => {
      const p = {}, C = []; let bad = 0; for (let i = 0; i < ids.length && C.length < 48; i += 120) C.push(ids.slice(i, i + 120));
      await Promise.all(C.map(async (c) => { try {
        const d = await (await fetch("https://eu-trade.naeu.playblackdesert.com/Trademarket/GetWorldMarketSearchList", { method: "POST", headers: { "content-type": "application/json", "user-agent": "BlackDesert" }, body: JSON.stringify({ searchResult: c.join(",") }) })).json();
        if (d.resultCode !== 0) { bad++; return; }
        for (const row of String(d.resultMsg || "").split("|")) { const f = row.split("-").map(Number); if (f.length >= 4 && f[0]) p[f[0]] = [f[2], f[1], f[3]]; } } catch { bad++; } }));
      if (bad) return null; const d = { t: Date.now(), p }; this.set("market", d); return d;
    };
    this.mkBusy = read(); try { const d = await this.mkBusy; return d && { now: 1, wait: left(d.t), t: d.t, p: d.p }; } finally { this.mkBusy = null; }
  }
  async doStock(U) {
    const now = Date.now(); if ((this.get("stock") || 0) + STOCK > now + 5000) return false; const ids = [...new Set(U.flatMap((u) => Object.values(u.w).map((x) => x.g)))]; if (!ids.length) return false;
    this.set("stock", now); const S = {};
    for (let i = 0; i < ids.length && i < 4800; i += 120) { try { const d = await (await fetch("https://eu-trade.naeu.playblackdesert.com/Trademarket/GetWorldMarketSearchList", { method: "POST", headers: { "content-type": "application/json", "user-agent": "BlackDesert" }, body: JSON.stringify({ searchResult: ids.slice(i, i + 120).join(",") }) })).json();
      if (d.resultCode === 0) for (const row of String(d.resultMsg || "").split("|")) { const f = row.split("-").map(Number); if (f.length >= 4 && f[0]) S[f[0]] = [f[2], f[1]]; } } catch { /* next time */ } }
    for (const u of U) { const hit = [], F = Object.fromEntries(this.all("SELECT k, f FROM fired WHERE uid=?", u.uid).map((x) => [x.k, x.f]));
      for (const k in u.w) { const x = u.w[k], m = S[x.g]; if (!m) continue; const on = m[1] >= x.n ? 1 : 0; if (on && !F[k]) hit.push(`${x.t}: ${m[1].toLocaleString("en-US")} at ${m[0].toLocaleString("en-US")}`); if (on !== (F[k] || 0)) this.sql.exec("INSERT OR REPLACE INTO fired(uid,k,f) VALUES(?,?,?)", u.uid, k, on); }
      if (hit.length) this.tell(u.uid, { t: hit.length > 1 ? `${hit.length} items are for sale again` : `${hit[0].split(": ")[0]} is for sale`, b: hit.slice(0, 5).join("\n"), g: "bdoct-stock", u: "/#afk" }, 30 * MIN); }
    return true;
  }
  async doCoupons(U) {
    const now = Date.now(), W = U.filter((u) => u.c); if (!W.length || (this.get("coupons") || 0) + COUP > now + 5000) return; this.set("coupons", now);
    const N = await (await news()).json(), codes = (N.coupons || []).filter((c) => !c.exp || c.exp > now).map((c) => c.code); if (!codes.length) return;
    const seen = this.get("codes"), fresh = seen ? codes.filter((c) => !seen.includes(c)) : []; if (!seen || fresh.length) this.set("codes", [...new Set([...(seen || []), ...codes])].slice(-200));
    if (fresh.length) for (const u of W) this.tell(u.uid, { t: fresh.length > 1 ? `${fresh.length} new BDO coupons` : "New BDO coupon", b: fresh.slice(0, 6).join(" · "), g: "bdoct-cpn", u: "/#tab/Coupons" }, 864e5);
  }
  async send() {
    this.sql.exec("DELETE FROM q WHERE until<?", Date.now());
    const L = this.all("SELECT q.id, q.ep, q.body, q.until, s.uid, s.p256, s.auth FROM q LEFT JOIN subs s ON s.ep=q.ep ORDER BY q.id LIMIT 30");
    await Promise.all(L.map(async (m) => { this.sql.exec("DELETE FROM q WHERE id=?", m.id); if (!m.uid) return;
      try { const r = await fetch(m.ep, { method: "POST", headers: { authorization: await this.auth(new URL(m.ep).origin), "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: String(Math.max(60, Math.round((m.until - Date.now()) / 1000))), urgency: "high" }, body: await seal(m.p256, m.auth, m.body) });
        if (r.status === 404 || r.status === 410) { this.sql.exec("DELETE FROM subs WHERE ep=?", m.ep); this.sweep(m.uid); } else if (!r.ok) console.error("push:", r.status, new URL(m.ep).hostname); }
      catch (e) { console.error("push:", e && e.message); } }));
  }
};
