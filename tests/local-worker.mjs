// The worker's own code outside Cloudflare: every import resolved, with a plain class standing in for DurableObject.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
export const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
export async function loadWorker(dir = path.join(repo, "worker")) {
  const tmp = fs.mkdtempSync(path.join(repo, "tests/.run-"));
  for (const f of fs.readdirSync(dir)) fs.writeFileSync(path.join(tmp, f.replace(/\.js$/, ".mjs")), fs.readFileSync(path.join(dir, f), "utf8")
    .replace(/import \{ DurableObject \} from "cloudflare:workers";/, "class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}").replace(/from "\.\/(\w+)\.js"/g, 'from "./$1.mjs"'));
  try { return await import(pathToFileURL(path.join(tmp, "index.mjs")).href); } finally { fs.rmSync(tmp, { recursive: true }); }
}
export const assets = { fetch: async (r) => { const f = path.join(repo, "public", new URL(r.url).pathname); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response("", { status: 404 }); } };
