// Life skill buffs of the events going on now, read from the official event pages (/api/buffs, kept for 4 hours).
// Each page is asked for once a day at most, with our own name. A page the site doesn't want to give is left alone.
import { news, recall, keep } from "./news.js";
const UA = { "user-agent": "bdo-crafting-table (+https://bdocraft.com)", accept: "text/html" };
const KEY = "https://cache.bdoct/buffs-v5";
const unent = (s) => String(s).replace(/&#x([0-9a-f]+);/gi, (_m, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(+n))
  .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&rsquo;|&lsquo;/g, "'").replace(/&amp;/g, "&");
// the page as short lines: one per paragraph, list item, table cell or line break
export const lines = (html) => unent(String(html).replace(/<(script|style|header|footer|nav)[\s\S]*?<\/\1>/gi, " ").replace(/<\/?(p|div|li|tr|td|th|h\d|br|ul|ol|table|section)\b[^>]*>/gi, "\n").replace(/<[^>]*>/g, ""))
  .split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
const SK = ["cooking", "alchemy", "processing", "gathering", "fishing", "training", "sailing", "trading", "farming", "hunting", "barter"];
// one effect line → [key, amount]; anything else about the game → 0; not an effect → null. The amounts have to be believable
function effect(l) {
  let m = l.match(/^weight limit\s*\+\s*([\d,]+)\s*LT$/i); if (m) { const n = +m[1].replace(/,/g, ""); return n > 0 && n <= 1000 ? ["lt", n] : 0; }
  m = l.match(/^(?:all )?life(?: skill)? (exp|mastery)\s*\+\s*(\d+)\s*(%?)$/i); if (m) { const x = /exp/i.test(m[1]), n = +m[2]; return n > 0 && n <= 500 && x === !!m[3] ? [x ? "exp" : "m", n] : 0; }
  m = l.match(/^([a-z]+) exp\s*\+\s*(\d+)\s*%$/i); if (m && SK.includes(m[1].toLowerCase())) { const n = +m[2]; return n > 0 && n <= 500 ? [m[1].toLowerCase(), n] : 0; }
  return /\+\s*[\d,.]+\s*(%|LT|seconds?|sec)?$/i.test(l) && l.length < 90 ? 0 : null;
}
const nameKey = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
// "Dec 17, 2026 (Thu) after maintenance - Jan 14, 2027 (Thu) before maintenance" → the end. Maintenance is taken as 06:00 UTC
export function endOf(L) {
  let end = 0; for (const l of L.slice(0, 80)) { const m = l.match(/[A-Z][a-z]{2} \d{1,2}, \d{4}[^-–~]{0,40}[-–~]\s*([A-Z][a-z]{2} \d{1,2}, \d{4})(.*)$/); if (!m || l.length > 200) continue;
    const h = m[2].match(/(\d{1,2}:\d{2})/); end = Date.parse(`${m[1]} ${/before maint/i.test(m[2]) ? "06:00" : h ? h[1] : "23:59"} UTC`) || 0; if (end) break; }
  return end;
}
/* the buffs of one page. Only two layouts are trusted:
   an item's own box — "[Event] Name Effects", "Duration: 1 hr…", then one effect per line;
   a Hot Time — in a page called so, as many names (Combat EXP, Life EXP…) as amounts, in the same order.
   miss: lines about life skills that fit neither, for us to look at (/api/buffs?why=1) */
export function read(L, title) {
  const out = [], used = new Set(), names = new Set();
  L.forEach((l, i) => {
    const m = l.match(/^(\[Event\] .{3,80}?) Effects$/), d = m && (L[i + 1] || "").match(/^Duration:?\s*(\d+)\s*(hrs?|hours?|min(?:utes?)?)\b/i); if (!d) return;
    const e = {}; let j = i + 2; for (; j < L.length && j < i + 25; j++) { const x = effect(L[j]); if (x === null) break; if (x) { e[x[0]] = x[1]; used.add(L[j]); } }
    if (Object.keys(e).length && !names.has(nameKey(m[1]))) { names.add(nameKey(m[1])); out.push({ name: m[1], e, min: +d[1] * (/^h/i.test(d[2]) ? 60 : 1) }); }
  });
  if (/hot ?time/i.test(title)) {
    const from = L.findIndex((l) => /^(combat|skill|life)( skill)? exp/i.test(l)), N = [], V = [];
    if (from >= 0) for (const l of L.slice(from, from + 30)) { if (/^[✦*※-]/.test(l)) break; const one = l.match(/^(.{4,40}?)\s*(\+\d+%)$/); if (one) { N.push(one[1]); V.push(one[2]); } else if (/^\+\d+%$/.test(l)) V.push(l); else if (/(exp|rate|\))$/i.test(l) && l.length < 45) N.push(l); else break; }
    const k = N.findIndex((n) => /^life( skill)? exp/i.test(n)), v = k >= 0 && N.length === V.length ? +V[k].match(/\d+/)[0] : 0;
    if (v > 0 && v <= 500) { used.add(N[k]); out.push({ hot: 1, name: title, e: { exp: v, ...(/excl[^)]*trading/i.test(N[k]) ? { nt: 1 } : {}) }, min: 0 }); }
  }
  return { out, miss: L.filter((l) => /^(all )?life( skill)? (exp|mastery)/i.test(l) && l.length < 60 && !used.has(l)).slice(0, 5) };
}
// The official site is asked as little as possible: each event page once in 3 days for the whole world (kept in one place, see keep in news.js),
// one new page every half hour, and nothing at all for a day after it refuses one.
async function page(P, no, url, title, may) {
  const c = P[no], now = Date.now(); if (c && now - c.t < 3 * 864e5) return c;
  if (!may()) return c || null;
  P.at = now;
  const r = await fetch(url, { headers: UA }), L = lines(await r.text()); if (!r.ok || L.length < 40) { P.stop = now; P.new = 1; return c || null; }
  P.new = 1; return P[no] = { t: now, end: endOf(L), ...read(L, title) };
}
export async function buffs(why) {
  const key = new Request(KEY + (why ? "-why" : "")), hit = await caches.default.match(key); if (hit) return hit;
  const N = await (await news()).json(), E = ((N.official && N.official.events) || []).slice(0, 40), now = Date.now(), by = new Map(), seen = [], P = (await recall("evpages")) || {}; let left = 1, wait = 0;
  const may = () => !(N.official.saved || now - (P.stop || 0) < 24 * 36e5 || now - (P.at || 0) < 18e5) && left-- > 0;
  for (const e of E) { let p; try { p = await page(P, e.no, e.url, e.title, may); } catch (x) { seen.push({ no: e.no, err: String(x.message || x) }); continue; } if (!p) { wait++; continue; }
    const end = p.end || (e.days != null ? now + e.days * 864e5 : 0); seen.push({ no: e.no, title: e.title, end, got: p.out.length, miss: p.miss });
    if (end <= now) continue; // no end date: it could stay here forever
    for (const b of p.out) { const k = b.hot ? "hot" + e.no : nameKey(b.name), o = by.get(k); if (!o || end > o.end) by.set(k, { ...b, end, no: e.no, title: e.title }); } }
  // a page that couldn't be read now: what it said last time stays until the buff ends
  const off = !E.length, L = [...by.values()], old = (await recall("buffs")) || [];
  for (const b of old) if (b.end > now && (off || wait) && !L.some((x) => (x.hot ? x.no === b.no : nameKey(x.name) === nameKey(b.name)))) L.push(b);
  if (!wait && !off && JSON.stringify(L) !== JSON.stringify(old)) await keep("buffs", L);
  if (P.new) { delete P.new; for (const k in P) if (k !== "stop" && k !== "at" && !E.some((e) => String(e.no) === k)) delete P[k]; await keep("evpages", P); }
  const body = { at: now, wait: wait || (off ? 1 : 0), L, ...(why ? { off: N.official && N.official.error, seen } : {}) };
  const res = new Response(JSON.stringify(body), { headers: { "content-type": "application/json", "cache-control": `public, max-age=${wait || off ? 900 : 3600}` } });
  await caches.default.put(key, res.clone()); return res;
}
