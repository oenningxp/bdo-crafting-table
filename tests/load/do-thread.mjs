// Runs the real Accounts Durable Object on its own thread: one thread = one DO (single-threaded, like Cloudflare).
import { parentPort } from "node:worker_threads"; import fs from "node:fs"; import path from "node:path"; import { DatabaseSync } from "node:sqlite";
const here = path.dirname(new URL(import.meta.url).pathname), repo = path.resolve(here, "../..");
const tmp = path.join(here, ".worker.mjs");
fs.writeFileSync(tmp, fs.readFileSync(process.env.WORKER_SRC || path.join(repo, "worker/index.js"), "utf8").replace(/import \{ DurableObject \} from "cloudflare:workers";/, "class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}").replace('"./schema.js"', '"../../worker/schema.js"').replace('"./news.js"', '"../../worker/news.js"'));
const { Accounts } = await import(tmp + "?" + Date.now());
Accounts.prototype.sendMail = async () => true;
const db = new DatabaseSync(path.join(here, ".load.sqlite")); db.exec("PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL");
let rowsW = 0, rowsR = 0; const cache = new Map();
const sql = { exec: (q, ...a) => { let st = cache.get(q); if (!st) { st = db.prepare(q); cache.set(q, st); }
  if (/^\s*SELECT/i.test(q)) { const r = st.all(...a); rowsR += r.length; return { toArray: () => r, [Symbol.iterator]: () => r[Symbol.iterator]() }; }
  const x = st.run(...a); rowsW += Number(x.changes || 0); return { toArray: () => [] }; } };
const A = new Accounts({ storage: { sql, setAlarm: (t) => setTimeout(() => A.alarm(), Math.max(0, t - Date.now())) } }, {});
// strictly one request at a time (worst case of the DO input gate: no interleaving)
let busy = 0, cpu = 0, done = 0; const q = [];
async function pump() { if (busy) return; busy = 1;
  while (q.length) { const m = q.shift(); const t0 = performance.now();
    const r = await A.fetch(new Request(m.url, { method: m.method, headers: m.headers, body: m.body || undefined }));
    const body = await r.text(); cpu += performance.now() - t0; done++;
    parentPort.postMessage({ id: m.id, status: r.status, body, queued: m.qlen }); }
  busy = 0; }
parentPort.on("message", (m) => { if (m.flush) { if (A.flushHits) A.flushHits(); parentPort.postMessage({ stats: { rowsW, rowsR, cpu, done, qlen: q.length } }); return; } if (m.stats) { parentPort.postMessage({ stats: { rowsW, rowsR, cpu, done, qlen: q.length } }); return; } if (m.reset) { rowsW = rowsR = cpu = done = 0; return; } m.qlen = q.length; q.push(m); pump(); });
