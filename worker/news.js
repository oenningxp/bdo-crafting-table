// News for the "Coupons" (every hour) and "Patch & Events" tabs, gathered by the server every 4 hours (0h, 4h, 8h, 12h, 16h, 20h Brasília, UTC-3)
// (shared by every visitor through the edge cache):
//   coupons  — garmoth.com/coupons (the page's own data block), NA/EU and global codes
//   patches  — garmoth.com/patch-notes (date, title, first class change); the full notes are on the official site
//   events   — the weekly "events" posts Pearl Abyss puts on Steam (Black Desert, app 582660)
//   official — the public news lists of the NA/EU site: current events with their pictures, the latest
//              patch notes and Pearl Shop update. If the site refuses, the two sources above are shown
// Every source is optional: one failing leaves the others in place.

const UA = { "user-agent": "bdo-crafting-table (+https://bdocraft.com)" };
const OFFICIAL = "https://www.naeu.playblackdesert.com/en-US/News/Detail?groupContentNo=";

// next 4-hour slot: Brasília 0h/4h/8h/12h/16h/20h = 03/07/11/15/19/23 UTC
const SLOT = 4 * 36e5, OFF = 3 * 36e5;
const nextSlot = (t) => Math.floor((t - OFF) / SLOT) * SLOT + OFF + SLOT;

/* The official site refuses to be read now and then, and each Cloudflare city asks on its own: the last good reading of any of them is kept in one
   place (the Push object, push.js) and used meanwhile, so the pictures and the full event list don't vanish. useEnv is called on every request. */
let ENV = null; export const useEnv = (e) => { ENV = e; };
const box = () => ENV && ENV.PUSH && ENV.PUSH.get(ENV.PUSH.idFromName("main"));
export async function recall(k) { try { const b = box(); return b ? await b.recall(k) : null; } catch { return null; } }
export async function keep(k, v) { try { const b = box(); if (b) await b.keep(k, v); } catch (e) { console.error("keep:", e && e.message); } }
async function officialOrLast() {
  // refused a moment ago, in any city: nobody asks again for 20 minutes
  const stop = await recall("offstop"); if (stop && Date.now() - stop < 12e5) return (await lastOfficial()) || { error: "refused, waiting" };
  try { const o = await getOfficial(); if (o.patch && o.events.length) await keep("official", { t: Date.now(), o }); return o; }
  catch (e) { await keep("offstop", Date.now()); return (await lastOfficial()) || { error: String(e.message || e) }; }
}
async function lastOfficial() {
  const L = await recall("official"), gone = L ? Math.floor((Date.now() - L.t) / 864e5) : 99; if (gone > 6) return null;
  return { ...L.o, saved: L.t, events: L.o.events.map((x) => (x.days == null ? x : { ...x, days: x.days - gone })).filter((x) => x.days == null || x.days >= 0) };
}

/* a copy the owner's browser still had from a good reading (13b-news.js): only known fields, official addresses and plain text */
export async function keepOfficial(b) {
  const now = Date.now(), t = Math.min(now, Math.floor(+b.t || 0)), o = b.o || {}, S = (x, n) => String(x == null ? "" : x).replace(/[<>]/g, "").slice(0, n);
  const url = (u) => (/^https:\/\/www\.naeu\.playblackdesert\.com\/[^\s"'<>]{1,300}$/.test(u) ? u : ""), img = (u) => (/^https:\/\/[a-z0-9-]+\.pearlcdn\.com\/[^\s"'<>]{1,300}$/.test(u) ? u : "");
  const one = (x) => (x && x.no > 0 && url(x.url) ? { no: Math.floor(+x.no), url: x.url, title: S(x.title, 200), desc: S(x.desc, 200), img: img(x.img) } : null);
  const events = (Array.isArray(o.events) ? o.events : []).slice(0, 60).map((x) => { const e = one(x); if (!e) return null; delete e.desc; return { ...e, days: Number.isFinite(x.days) ? Math.floor(x.days) : null, tag: S(x.tag, 8) }; }).filter(Boolean);
  if (now - t > 6 * 864e5 || !events.length) return false; const L = await recall("official"); if (L && L.t >= t) return false;
  await keep("official", { t, o: { patch: one(o.patch), shop: one(o.shop), events } }); return true;
}

/* coupons don't wait for the 4-hour slot: read once an hour by whoever asks first, and kept in one place, so every city, the pages and the phone
   notices (push.js) show the same list. Each city asks that place at most every 5 minutes */
const CPN_KEY = "https://cache.bdoct/coupons-v1";
async function coupons() {
  const key = new Request(CPN_KEY), hit = await caches.default.match(key); if (hit) return hit.json();
  let S = await recall("cpn"); const now = Date.now();
  if (!S || now - S.t > 55 * 6e4) { try { S = { t: now, L: await getCoupons() }; await keep("cpn", S); } catch (e) { console.error("coupons:", e && e.message); } } // no answer: asked again in 5 minutes
  await caches.default.put(key, new Response(JSON.stringify(S), { headers: { "content-type": "application/json", "cache-control": "public, max-age=300" } }));
  return S;
}
async function withCoupons(t) { let S = null; try { S = await coupons(); } catch { /* the copy that came with the news stays */ } if (!S || !S.L || !S.L.length) return t; const j = JSON.parse(t); return j.at > S.t ? t : JSON.stringify({ ...j, coupons: S.L, cpAt: S.t }); }

export const NEWS_KEY = "https://cache.bdoct/news-v6";
export async function news() {
  const cache = caches.default;
  const key = new Request(NEWS_KEY);
  const hit = await cache.match(key);
  const head = { "content-type": "application/json", "cache-control": "public, max-age=600" };
  if (hit) {
    let t = await hit.text();
    // this city was refused, but another one may have read the site since then
    if (t.includes('"official":{"error"')) { const o = await lastOfficial(); if (o) { t = JSON.stringify({ ...JSON.parse(t), official: o }); await cache.put(key, new Response(t, { headers: { "content-type": "application/json", "cache-control": "public, max-age=3600" } })); } }
    return new Response(await withCoupons(t), { headers: head });
  }
  const [cpn, patches, events, official] = await Promise.all([coupons().then((S) => S && S.L).catch(() => null), getPatches().catch(() => null), getEvents().catch(() => null),
    officialOrLast()]);
  const ok = !!(cpn || patches || events);
  const body = JSON.stringify({ at: Date.now(), coupons: cpn || [], patches: patches || [], events: events || [], official });
  await cache.put(key, new Response(body, { headers: { "content-type": "application/json", "cache-control": `public, max-age=${cpn && events && official && !official.error && !official.saved ? Math.max(60, Math.round((nextSlot(Date.now()) - Date.now()) / 1000) + 60) : official.saved || official.error ? 3600 : 600}` } }));
  return new Response(body, { headers: head, status: ok ? 200 : 502 });
}

// ---- garmoth pages carry their data as a Nuxt "devalue" array: objects point at other entries by index
async function nuxtData(url) {
  const r = await fetch(url, { headers: { ...UA, accept: "text/html" } });
  if (!r.ok) throw new Error("http " + r.status);
  const html = await r.text();
  const m = html.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error("no data");
  const A = JSON.parse(m[1]);
  const memo = new Map();
  const W = new Set(["Reactive", "ShallowReactive", "Ref", "ShallowRef", "EmptyRef", "Set", "Map", "Date"]);
  const R = (i) => {
    if (typeof i !== "number") return i;
    if (i < 0) return undefined;
    if (memo.has(i)) return memo.get(i);
    const v = A[i];
    if (Array.isArray(v)) {
      if (typeof v[0] === "string" && W.has(v[0])) { const r = R(v[1]); memo.set(i, r); return r; }
      const out = []; memo.set(i, out); for (const x of v) out.push(R(x)); return out;
    }
    if (v && typeof v === "object") { const o = {}; memo.set(i, o); for (const k in v) o[k] = R(v[k]); return o; }
    return v;
  };
  return { A, R };
}

async function getCoupons() {
  const { A, R } = await nuxtData("https://garmoth.com/coupons");
  const out = [], seen = new Set(), old = Date.now() - 30 * 86400e3;
  A.forEach((v, i) => {
    if (!v || typeof v !== "object" || Array.isArray(v) || !("code" in v) || !("expire_at" in v)) return;
    const c = R(i);
    const code = String(c.code || "").trim();
    if (!/^[A-Z0-9-]{4,40}$/i.test(code) || seen.has(code)) return;
    let reg = c.regions;
    if (typeof reg === "string") { try { reg = JSON.parse(reg); } catch { reg = null; } }
    reg = Array.isArray(reg) ? reg.map((x) => String(x).toLowerCase()) : null;
    if (reg && !reg.includes("eu") && !reg.includes("na")) return; // other regions' codes don't work on NA/EU
    const exp = Date.parse(c.expire_at) || 0;
    if (exp && exp < old) return;
    seen.add(code);
    out.push({ code, regions: reg, created: Date.parse(c.created_at) || 0, exp,
      items: (c.items || []).map((x) => [x.main_key | 0, +x.amount || 1, String(x.name || ""), x.grade | 0,
        /^[\w/.-]+\.(webp|png)$/.test(String(x.img || "")) ? String(x.img) : ""]) });
  });
  if (!out.length) throw new Error("no coupons");
  return out.sort((a, b) => b.created - a.created).slice(0, 40);
}

async function getPatches() {
  const { A, R } = await nuxtData("https://garmoth.com/patch-notes");
  const out = [], seen = new Set();
  A.forEach((v, i) => {
    if (!v || typeof v !== "object" || Array.isArray(v) || !("patchNo" in v) || !("title" in v)) return;
    const p = R(i), no = +p.patchNo;
    if (!no || seen.has(no)) return;
    seen.add(no);
    out.push({ no, date: String(p.date || "").slice(0, 10), title: String(p.title || ""), line: String(p.line || "").slice(0, 300), url: OFFICIAL + no });
  });
  if (!out.length) throw new Error("no patches");
  return out.sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : b.no - a.no)).slice(0, 20);
}

// ---- Steam: weekly event posts (BBCode) turned into safe HTML, split into one section per event
async function getEvents() {
  const r = await fetch("https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=582660&count=10&feeds=steam_community_announcements", { headers: UA });
  const d = await r.json();
  const out = [];
  for (const n of (d.appnews && d.appnews.newsitems) || []) {
    const raw = String(n.contents || "").replace(/\{STEAM_CLAN_IMAGE\}/g, "https://clan.akamai.steamstatic.com/images");
    const off = raw.match(/\[url=(https:\/\/www\.naeu\.playblackdesert\.com\/[^\s\]]*groupContentNo=\d+)/);
    // one section per [h1] heading (each is one event)
    const parts = raw.split(/\[h1\]/i);
    const intro = parts.shift();
    const sections = parts.map((p) => {
      const t = p.indexOf("[/h1]");
      const title = plain(t >= 0 ? p.slice(0, t) : "").slice(0, 140);
      const rest = t >= 0 ? p.slice(t + 5) : p;
      const per = period(plain(rest));
      const more = rest.match(/\[url=(https:\/\/www\.naeu\.playblackdesert\.com\/[^\s\]]*groupContentNo=\d+)/);
      return { title, start: per[0], end: per[1], url: more ? more[1] : "", html: bb(rest) };
    }).filter((s) => s.title || s.html);
    out.push({ id: String(n.gid), date: (n.date | 0) * 1000, title: String(n.title || ""),
      url: off ? off[1] : String(n.url || ""), intro: bb(intro), sections });
  }
  if (!out.length) throw new Error("no events");
  return out;
}

// ---- official news lists (server-rendered HTML)
const LIST = "https://www.naeu.playblackdesert.com/en-US/News/Notice?boardType=";
async function getList(type) {
  const r = await fetch(LIST + type, { headers: { ...UA, accept: "text/html" } });
  if (!r.ok) throw new Error("http " + r.status);
  return r.text();
}
const unent = (s) => String(s).replace(/&#x([0-9a-f]+);/gi, (_m, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(+n))
  .replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const text = (s) => unent(String(s || "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
const LINK = /href="(https:\/\/www\.naeu\.playblackdesert\.com\/[^"\s]*groupContentNo=(\d+)[^"\s]*)"/;
const PIC = /<img[^>]*src="(https:\/\/[a-z0-9-]+\.pearlcdn\.com\/[^"\s]+\.(?:jpg|jpeg|png|webp|gif))"/i;
function parseEvents(html, now = Date.now()) {
  const out = [], seen = new Set();
  for (const li of html.split(/<li[\s>]/i).slice(1)) {
    const block = li.split(/<\/li>/i)[0];
    const a = block.match(LINK), img = block.match(PIC), t = block.match(/<strong class="title">[\s\S]*?<em>([\s\S]*?)<\/em>/i);
    if (!a || !img || !t || seen.has(a[2])) continue;
    seen.add(a[2]);
    const left = text(block).match(/(\d+)\s*days? left/i);
    out.push({ no: +a[2], title: text(t[1]).replace(/\s*\(Last Updated[^)]*\)/i, ""), url: unent(a[1]), img: img[1], days: left ? +left[1] : null,
      tag: text((block.match(/<i class="event_tag[^"]*">([\s\S]*?)<\/i>/i) || [])[1]).slice(0, 8) });
  }
  return out;
}
function parseUpdates(html) {
  const items = html.split(/<div class="news_item">/i).slice(1).map((block) => {
    const a = block.match(LINK), t = block.match(/<span class="title[^"]*">([\s\S]*?)<\/span>/i);
    if (!a || !t) return null;
    return { no: +a[2], url: unent(a[1]), title: text(t[1]), desc: text((block.match(/<span class="desc[^"]*">([\s\S]*?)<\/span>/i) || [])[1]).slice(0, 200), img: (block.match(PIC) || [])[1] || "" };
  }).filter(Boolean);
  const newest = (re) => items.filter((x) => re.test(x.title)).sort((a, b) => b.no - a.no)[0] || null;
  return { patch: newest(/^Patch Notes/i), shop: newest(/^Pearl Shop Update/i) };
}
async function getOfficial() {
  const [up, ev] = await Promise.all([getList(2), getList(3)]);
  const out = { ...parseUpdates(up), events: parseEvents(ev) };
  if (!out.patch && !out.events.length) throw new Error("page not readable (" + up.length + "/" + ev.length + ")");
  return out;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const plain = (s) => String(s).replace(/\[\/?[a-z0-9*]+(=[^\]]*)?[^\]]*\]/gi, " ").replace(/\{[^}]*\}/g, "").replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
// "Dec 4, 2026 (Fri) 00:00 (UTC) - Dec 17, 2026 (Thu) 23:59 (UTC)" → [start, end] in ms (0 when not found)
function period(t) {
  const D = "([A-Z][a-z]{2,8}\\.? \\d{1,2},? \\d{4})", T = "(?:[^\\n\\d]{0,20}(\\d{1,2}:\\d{2}))?";
  const m = t.match(new RegExp(D + T + "[^\\n]{0,40}?[-~–]\\s*" + D + T));
  if (!m) return [0, 0];
  const at = (d, h, dflt) => Date.parse(`${d.replace(".", "")} ${h || dflt} UTC`) || 0;
  return [at(m[1], m[2], "00:00"), at(m[3], m[4], "23:59")];
}
// BBCode → HTML with only a few safe tags (text is escaped first; links and pictures must be https)
function bb(s) {
  let h = esc(String(s || "").replace(/\r/g, ""));
  const url = (u) => { u = u.replace(/&amp;/g, "&"); return /^https:\/\/[^\s"'<>]+$/.test(u) ? esc(u) : ""; };
  h = h.replace(/\[img\]\s*([^[\s]+)\s*\[\/img\]/gi, (_m, u) => (url(u) ? `<img src="${url(u)}" alt="" loading="lazy">` : ""));
  h = h.replace(/\[url=([^\]\s]+)[^\]]*\]([\s\S]*?)\[\/url\]/gi, (_m, u, t) => (url(u) ? `<a href="${url(u)}" target="_blank" rel="noopener">${t}</a>` : t));
  h = h.replace(/\[url\]([^[]+)\[\/url\]/gi, (_m, u) => (url(u) ? `<a href="${url(u)}" target="_blank" rel="noopener">${u}</a>` : u));
  h = h.replace(/\[(th|td)[^\]]*?colspan=(?:&quot;)?(\d)(?:&quot;)?[^\]]*\]/gi, '<$1 colspan="$2">');
  const T = { h1: "h4", h2: "h5", h3: "h6", b: "b", i: "i", u: "u", list: "ul", olist: "ol", table: "table", tr: "tr", td: "td", th: "th", p: "p", quote: "blockquote" };
  h = h.replace(/\[(\/?)([a-z0-9]+)(?:[= ][^\]]*)?\]/gi, (m, sl, t) => { const x = T[t.toLowerCase()]; return x ? `<${sl}${x}>` : t === "*" ? m : t.toLowerCase() === "hr" && !sl ? "<hr>" : ""; });
  h = h.replace(/\[\*\]/g, "<li>");
  h = h.replace(/\s*\n\s*(?=<\/?(h\d|ul|ol|li|table|tr|td|th|p|hr|blockquote)\b)/g, "").replace(/(<\/?(h\d|ul|ol|table|tr|td|th|p|hr|blockquote)[^>]*>)\s*\n/g, "$1");
  h = h.replace(/\n{2,}/g, "<br><br>").replace(/\n/g, "<br>").replace(/^(\s|<br>)+|(\s|<br>)+$/g, "");
  return h.replace(/<table>/g, '<div class="evt"><table>').replace(/<\/table>/g, "</table></div>");
}

