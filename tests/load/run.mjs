// Simulates N people using the site at the same time.
//   node tests/load/run.mjs <users> [seconds] [old|new] [port]
// old: how the site behaved before 2026-12-06 (me + popular + prices + news on open, 1 visit request per page)
// new: visits queued and sent every 3 min / when leaving, no /api/me for people who never logged in
// Each person opens the site, then a new page every 5–15 s until the end, then leaves.
import http from "node:http";
const N = +process.argv[2] || 10, SECS = +process.argv[3] || 60, MODE = process.argv[4] || "new", PORT = +process.argv[5] || 8790;
const agent = new http.Agent({ keepAlive: true, maxSockets: Infinity });
const lat = {}, err = {}, perSec = {}; const DOEP = new Set(["me", "popular", "hit"]); let sent = 0, T0 = 0;
function req(name, method, path, ip, body) {
  return new Promise((resolve) => {
    const t0 = performance.now(); sent++; if (DOEP.has(name)) { const k = Math.floor((Date.now() - T0) / 1000); perSec[k] = (perSec[k] || 0) + 1; }
    const data = body ? JSON.stringify(body) : null;
    const r = http.request({ host: "127.0.0.1", port: PORT, method, path, agent, timeout: 10000,
      headers: { "x-test-ip": ip, "user-agent": "Mozilla/5.0 (Windows NT 10.0) load-test-browser", ...(data ? { "content-type": "application/json", "content-length": Buffer.byteLength(data) } : {}) } }, (res) => {
      res.resume(); res.on("end", () => { const ms = performance.now() - t0;
        if (res.statusCode >= 500) err[name] = (err[name] || 0) + 1; else (lat[name] ||= []).push(ms); resolve(); }); });
    r.on("timeout", () => r.destroy(new Error("timeout")));
    r.on("error", (e) => { const k = name + " (" + (e.code || e.message) + ")"; err[k] = (err[k] || 0) + 1; resolve(); });
    if (data) r.write(data); r.end();
  });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let end = 0; const ramp = Math.min(10000, SECS * 250);
async function user(i) {
  const ip = `10.${(i >> 16) & 255}.${(i >> 8) & 255}.${i & 255}`, v = "loadtest" + i.toString(36).padStart(8, "0");
  await sleep(Math.random() * ramp);
  const open = MODE === "old" ? [req("me", "GET", "/api/me", ip), req("popular", "GET", "/api/popular", ip), req("prices", "GET", "/api/prices", ip), req("news", "GET", "/api/news", ip)]
    : [req("me (sem login)", "GET", "/api/me", ip), req("popular", "GET", "/api/popular", ip), req("prices", "GET", "/api/prices", ip), req("news", "GET", "/api/news", ip), req("grind-rates", "GET", "/api/grind-rates", ip)];
  await Promise.all(open);
  let page = 0, queue = [], last = Date.now();
  const flush = async () => { if (queue.length) await req("hit", "POST", "/api/hit", ip, { v, ps: queue.splice(0, 50) }); last = Date.now(); };
  while (Date.now() < end) {
    await sleep(1500);
    const p = "item" + ((i * 7 + page++) % 500);
    if (MODE === "old") await req("hit", "POST", "/api/hit", ip, { v, p });
    else { queue.push(p); if (queue.length >= 40 || Date.now() - last >= 180000) await flush(); }
    await sleep(5000 + Math.random() * 10000);
  }
  if (MODE !== "old") await flush(); // tab closed: the rest goes out
}
const get = (p) => new Promise((r) => http.get({ host: "127.0.0.1", port: PORT, path: p }, (res) => { let b = ""; res.on("data", (c) => (b += c)); res.on("end", () => r(b)); }));
await get("/_reset"); T0 = Date.now(); end = T0 + SECS * 1000;
await Promise.all(Array.from({ length: N }, (_, i) => user(i)));
const secs = (Date.now() - T0) / 1000, s = JSON.parse(await get("/_flush"));
const pct = (a, p) => a.length ? a.sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))] : NaN;
const rows = Object.keys({ ...lat, ...err }).sort().map((k) => { const a = lat[k] || []; return { endpoint: k, ok: a.length, erros: err[k] || 0, p50: +pct(a, .5).toFixed(1), p99: +pct(a, .99).toFixed(1) }; });
const userMin = N * Math.min(SECS, secs) / 60;
console.log(JSON.stringify({ mode: MODE, users: N, secs: +secs.toFixed(1), workerReqs: sent, doReqs: s.done, doPeakRps: Math.max(0, ...Object.values(perSec)),
  rowsWritten: s.rowsW, perUserMinute: { worker: +(sent / userMin).toFixed(2), durableObject: +(s.done / userMin).toFixed(2), rowsWritten: +(s.rowsW / userMin).toFixed(2) }, doCpuMsPerReq: +(s.cpu / Math.max(1, s.done)).toFixed(3), rows }));
process.exit(0);
