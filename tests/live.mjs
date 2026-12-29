// The published site, looked at from outside: node tests/live.mjs [https://bdocraft.com]. Reads only; writes nothing to accounts or visit counts.
const S = process.argv[2] || "https://bdocraft.com"; let bad = 0;
const ok = (n, x, i) => { if (!x) bad++; console.log((x ? "ok    " : "FAIL  ") + n + (i === undefined ? "" : " · " + JSON.stringify(i))); };
const get = async (p, o) => { const t = Date.now(), r = await fetch(S + p, { ...o, headers: { "user-agent": "bdo-crafting-table live check (bot)", ...(o && o.headers) } }), x = await r.text(); let d = null; try { d = JSON.parse(x); } catch { /* not JSON */ } return { s: r.status, d, x, h: r.headers, ms: Date.now() - t }; };
const home = await get("/"); ok("home page", home.s === 200 && home.x.includes("/api/start?w="), [home.s, home.ms + " ms"]);
ok("security headers", /default-src/.test(home.h.get("content-security-policy") || "") && home.h.get("x-frame-options") === "DENY");
let st = await get("/api/start?w=png"); if (st.d && !(st.d.n && st.d.g)) st = await get("/api/start?w=png"); // the first one after a quiet time only brings prices
ok("everything in one request", st.s === 200 && st.d && st.d.in === 0 && st.d.p && st.d.p.n > 3000, [st.s, st.d && Object.keys(st.d), st.d && st.d.p && st.d.p.n, st.d && st.d.p && st.d.p.diag, st.ms + " ms"]);
for (const p of ["/api/prices", "/api/news", "/api/grind-rates"]) { const r = await get(p); ok(p, r.s === 200 && r.d, [r.s, r.x.length, r.ms + " ms"]); if (p === "/api/news" && r.d) { const o = r.d.official || {}; console.log("info  official news:", o.error || `${(o.events || []).length} events, ${(o.events || []).filter((e) => e.img).length} with a picture`, o.saved ? "saved " + new Date(o.saved).toISOString() : "read now"); } }
{ let u = "no answer"; try { u = (await fetch("https://api.garmoth.com/api/grind-tracker/collective/all", { headers: { accept: "application/json" } })).status; } catch { /* said below */ } const r = await get("/api/grind-rates"); console.log("info  fresh grind averages:", r.d && r.d.spots ? Object.keys(r.d.spots).length + " spots" : "none, the site uses its own copy", "· garmoth answers", u); }
{ let r; for (let i = 0; i < 14; i++) { r = await get("/api/buffs?why=1"); if (!r.d || !r.d.wait) break; await new Promise((x) => setTimeout(x, 6000)); } ok("/api/buffs", r.s === 200 && r.d, r.d ? { wait: r.d.wait, off: r.d.off, L: r.d.L } : [r.s, r.x.slice(0, 200)]); for (const e of (r.d && r.d.seen) || []) if (e.err || e.got || (e.miss && e.miss.length) || e.n < 40) console.log("      " + JSON.stringify(e)); }
const me = await get("/api/me"); ok("nobody logged in", me.s === 200 && me.d && me.d.user === null, me.s);
const fake = await get("/api/me", { headers: { cookie: "bdoct_s=not-a-session" } }); ok("accounts object answers, false session refused", fake.s === 200 && fake.d && fake.d.user === null, [fake.s, fake.ms + " ms"]);
for (const p of ["/api/stats", "/api/ai-logs", "/api/ai-share"]) { const r = await get(p); ok(p + " is closed", r.s === 403, r.s); }
ok("alerts with the site closed", (await get("/api/push")).s === 401 && (await get("/sw.js")).x.includes("push") && (await get("/manifest.webmanifest")).s === 200);
ok("check page", (await get("/api/check")).x.includes("All good"));
ok("unknown address", (await get("/api/nope")).s === 404);
const lg = await get("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: "live_check", password: "not a password" }) }); ok("wrong login", lg.s === 401, lg.s);
const mc = await get("/mcp", { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_item", arguments: { item: "Beer" } } }) }); ok("connector", mc.s === 200 && /Beer/.test(mc.x), [mc.s, mc.ms + " ms"]);
for (const p of ["/recipe/beer", "/guide/la-orzeca", "/game.json", "/map/6/0/0.webp"]) ok(p, (await get(p)).s === 200);
console.log(bad ? bad + " failed" : "live: all good"); process.exit(bad ? 1 : 0);
