// Life skill buffs of the events going on now, read from the official event pages (/api/buffs, kept for 4 hours).
// Each page is asked for once a day at most, with our own name. A page the site doesn't want to give is left alone.
import { news } from "./news.js";
const UA = { "user-agent": "bdo-crafting-table (+https://bdocraft.com)", accept: "text/html" };
const KEY = "https://cache.bdoct/buffs-v1", PAGE = "https://cache.bdoct/event-page-v1/";
const unent = (s) => String(s).replace(/&#x([0-9a-f]+);/gi, (_m, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(+n))
  .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&rsquo;|&lsquo;/g, "'").replace(/&amp;/g, "&");
// the page as short lines: one per paragraph, list item, table cell or line break
export const lines = (html) => unent(String(html).replace(/<(script|style|header|footer|nav)[\s\S]*?<\/\1>/gi, " ").replace(/<\/?(p|div|li|tr|td|th|h\d|br|ul|ol|table|section)\b[^>]*>/gi, "\n").replace(/<[^>]*>/g, ""))
  .split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
const HIT = /(life|cooking|alchemy|processing|gathering|fishing|training|sailing|barter\w*|farming|hunting|trading|all)\s*(skill)?\s*(exp|mastery)|weight limit|hot ?time/i;
async function page(no, url) {
  const key = new Request(PAGE + no), hit = await caches.default.match(key); if (hit) return hit.json();
  const r = await fetch(url, { headers: UA }), html = await r.text(), L = lines(html);
  const out = { s: r.status, n: L.length, L: L.length < 15 ? null : L.slice(0, 1500) };
  await caches.default.put(key, new Response(JSON.stringify(out), { headers: { "cache-control": `public, max-age=${out.L ? 86400 : 14400}` } }));
  return out;
}
export async function buffs(why) {
  const key = new Request(KEY + (why ? "-why" : "")), hit = await caches.default.match(key); if (hit) return hit;
  const N = await (await news()).json(), E = ((N.official && N.official.events) || []).slice(0, 30), seen = [];
  for (const e of E) { try { const p = await page(e.no, e.url); const L = p.L || [];
    seen.push({ no: e.no, title: e.title, days: e.days, s: p.s, n: p.n, hits: L.flatMap((l, i) => (HIT.test(l) ? [L.slice(Math.max(0, i - 2), i + 3).map((x) => x.slice(0, 160))] : [])).slice(0, 6) }); } catch (x) { seen.push({ no: e.no, err: String(x.message || x) }); } }
  const res = new Response(JSON.stringify({ at: Date.now(), off: N.official && N.official.error, L: [], ...(why ? { seen } : {}) }), { headers: { "content-type": "application/json", "cache-control": "public, max-age=600" } });
  await caches.default.put(key, res.clone()); return res;
}
