// Life skill buffs of the events going on now, read from the official event pages (/api/buffs, kept for 4 hours).
// Each page is asked for once a day at most, with our own name. A page the site doesn't want to give is left alone.
import { news } from "./news.js";
const UA = { "user-agent": "bdo-crafting-table (+https://bdocraft.com)", accept: "text/html" };
const KEY = "https://cache.bdoct/buffs-v2", PAGE = "https://cache.bdoct/event-page-v1/";
const unent = (s) => String(s).replace(/&#x([0-9a-f]+);/gi, (_m, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(+n))
  .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&rsquo;|&lsquo;/g, "'").replace(/&amp;/g, "&");
// the page as short lines: one per paragraph, list item, table cell or line break
export const lines = (html) => unent(String(html).replace(/<(script|style|header|footer|nav)[\s\S]*?<\/\1>/gi, " ").replace(/<\/?(p|div|li|tr|td|th|h\d|br|ul|ol|table|section)\b[^>]*>/gi, "\n").replace(/<[^>]*>/g, ""))
  .split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
const HIT = /(life|cooking|alchemy|processing|gathering|fishing|training|sailing|barter\w*|farming|hunting|trading|all)\s*(skill)?\s*(exp|mastery)|weight limit|hot ?time/i;
// a free Worker has 10 ms of processing per call: a few new pages each time, the rest on the next calls
async function page(no, url, may) {
  const key = new Request(PAGE + no), hit = await caches.default.match(key); if (hit) return hit.json();
  if (!may()) return null;
  const r = await fetch(url, { headers: UA }), html = await r.text(), L = lines(html);
  const out = { s: r.status, n: L.length, L: L.length < 15 ? null : L.slice(0, 1500) };
  await caches.default.put(key, new Response(JSON.stringify(out), { headers: { "cache-control": `public, max-age=${out.L ? 86400 : 14400}` } }));
  return out;
}
export async function buffs(why) {
  const key = new Request(KEY + (why ? "-why" : "")), hit = await caches.default.match(key); if (hit) return hit;
  const N = await (await news()).json(), E = ((N.official && N.official.events) || []).slice(0, 30), seen = []; let left = 3, wait = 0;
  for (const e of E) { try { const p = await page(e.no, e.url, () => left-- > 0); if (!p) { wait++; continue; } const L = p.L || [];
    seen.push({ no: e.no, title: e.title, days: e.days, s: p.s, n: p.n, ...(e.no===10981?{all:L.slice(14,80)}:e.no===11015?{all:L.slice(14,120)}:{}), hits: L.flatMap((l, i) => (HIT.test(l) ? [L.slice(Math.max(0, i - 2), i + 3).map((x) => x.slice(0, 160))] : [])).slice(0, 6) }); } catch (x) { seen.push({ no: e.no, err: String(x.message || x) }); } }
  const res = new Response(JSON.stringify({ at: Date.now(), wait, off: N.official && N.official.error, L: [], ...(why ? { seen } : {}) }), { headers: { "content-type": "application/json", "cache-control": `public, max-age=${wait ? 5 : 600}` } });
  await caches.default.put(key, res.clone()); return res;
}
