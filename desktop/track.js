// Minimap tracker: dots over the game's minimap for the gathering items the player follows.
// track-grab.ps1 says where the game is and sends a grey picture of the minimap's square; the see-through window over it (track-over.html +
// the site's public/track-<hash>.js) works out where the player is and draws the dots. It only looks at the screen: nothing is sent to the
// game, saved or uploaded. Windows only. With nothing followed, no part of this runs; with the game behind another window, nothing is read.
const os = require("os");
const fs = require("fs");
const net = require("net");
const crypto = require("crypto");
const { spawn } = require("child_process");
module.exports = ({ app, BrowserWindow, screen, ipcMain, path, getWin, getOverlay, log }) => {
  const TEST = !app.isPackaged && process.env.BDOCT_GRAB, WIN = process.platform === "win32" || !!TEST, HIDES = !!TEST || (WIN && +(os.release().split(".")[2] || 0) >= 19041);
  const alive = (w) => w && !w.isDestroyed(), memFile = () => path.join(app.getPath("userData"), "track.json");
  let cfg = null, over = null, loaded = false, link = null, game = null, front = false, hidden = false, st = "", at = null, shotFor = null, seq = 0, tries = 0, box = null, saveT = 0;
  const state = () => ({ on: !!cfg, items: cfg ? cfg.items.map(({ k, n, c }) => ({ k, n, c })) : [], st, hidden, game: game ? [game[2], game[3]] : null });
  const tell = () => { for (const w of [getWin(), getOverlay()]) if (alive(w)) w.webContents.send("track-state", state()); };
  const set = (s) => { if (s !== st) { st = s; tell(); } };

  // ---- the helper: one private pipe, length + kind + content each way
  function connect() {
    if (link) return; const my = ++seq; let proc = null, server = null, sock = null, q = [];
    const say = (l) => { if (sock) sock.write(l + "\n"); else q.push(l); };
    const close = () => { if (link !== me) return; link = null; try { if (sock) { sock.write("quit\n"); sock.end(); } } catch { /* gone */ } if (server) server.close(); setTimeout(() => { try { proc.kill(); } catch { /* gone */ } }, 800); };
    const me = { say, close }; link = me;
    const gone = (why) => { if (link !== me) return; log("track helper gone", why); close(); game = null; front = false; place(); if (shotFor) { shotFor(null); shotFor = null; } if (cfg && ++tries < 4) setTimeout(() => { if (cfg && my === seq) connect(); }, 1500 * tries); else if (cfg) set("error"); };
    const feed = (r, w) => { sock = w; for (const l of q) sock.write(l + "\n"); q = []; let b = []; let have = 0;
      r.on("data", (d) => { b.push(d); have += d.length; for (;;) { if (have < 5) return; if (b.length > 1 && b[0].length < 5) b = [Buffer.concat(b)]; const n = b[0].readUInt32LE(0); if (n > 2e8) { gone("bad data"); return; } if (have < 5 + n) return; if (b.length > 1) b = [Buffer.concat(b)]; const t = String.fromCharCode(b[0][4]), m = b[0].subarray(5, 5 + n); b = [b[0].subarray(5 + n)]; have -= 5 + n; try { got(t, m); } catch (e) { log("track", e.message); } } });
      r.on("error", (e) => gone(e.message)); r.on("close", () => gone("closed")); w.on("error", () => { /* told by close */ }); };
    if (TEST) { const a = JSON.parse(process.env.BDOCT_GRAB); proc = spawn(a[0], a.slice(1), { stdio: ["pipe", "pipe", "ignore"] }); feed(proc.stdout, proc.stdin); return; }
    const name = "bdoct-" + crypto.randomBytes(12).toString("hex");
    server = net.createServer((s) => { if (sock) { s.destroy(); return; } server.close(); feed(s, s); }); server.on("error", (e) => gone(e.message));
    server.listen("\\\\.\\pipe\\" + name, () => {
      const ps1 = path.join(app.getPath("userData"), "track-grab.ps1"); fs.writeFileSync(ps1, fs.readFileSync(path.join(__dirname, "track-grab.ps1"))); // PowerShell can't read inside the app's package
      let err = ""; proc = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", ps1, "-pipe", name], { stdio: ["ignore", "ignore", "pipe"], windowsHide: true });
      proc.stderr.on("data", (d) => { if (err.length < 600) err += d; }); proc.on("error", (e) => gone(e.message)); proc.on("exit", (c) => gone("exit " + c + " " + err.replace(/\s+/g, " ").slice(0, 400)));
    });
  }
  function got(t, m) {
    if (t === "L") { log("track", m.toString("utf8").slice(0, 300)); return; }
    if (t === "S") { const s = m.toString("utf8"), n = s.split(",").map(Number); if (n.length === 5 && n.every(Number.isFinite) && n[2] >= 600 && n[3] >= 400) { game = n.slice(0, 4); front = !!n[4]; tries = 0; } else { game = null; front = false; set(s === "min" ? "min" : "nogame"); } place(); return; }
    if (t === "B") { if (shotFor) { shotFor(m.length ? Buffer.from(m) : null); shotFor = null; } return; }
    if (t === "F" && alive(over) && loaded && box) { const w = m.readInt32LE(0), h = m.readInt32LE(4); if (w * h === m.length - 8) over.webContents.send("track-frame", { w, h, px: box[0] - box[3], py: box[1] - box[4], d: new Uint8Array(m.subarray(8)) }); }
  }

  // ---- where the minimap is: what the player set for this size of the game, or the game's usual place
  const usual = (w, h) => { const k = h / 1080; return [w - 231 * k, 244 * k, 209 * k]; };
  function place() {
    if (!cfg || !alive(over)) return;
    if (!game || !front || hidden) { box = null; if (link) link.say("off"); if (over.isVisible()) over.hide(); if (loaded) over.webContents.send("track-away"); if (game && !front) set("behind"); return; }
    const b = cfg.boxes[game[2] + "x" + game[3]] || usual(game[2], game[3]), r = b[2], x = Math.round(Math.max(0, b[0] - r)), y = Math.round(Math.max(0, b[1] - r)), w = Math.round(Math.min(game[2], b[0] + r)) - x, h = Math.round(Math.min(game[3], b[1] + r)) - y;
    if (w < 60 || h < 60) return;
    const was = JSON.stringify(box); box = [b[0], b[1], r, x, y, w, h];
    over.setBounds(screen.screenToDipRect ? screen.screenToDipRect(null, { x: game[0] + x, y: game[1] + y, width: w, height: h }) : { x: game[0] + x, y: game[1] + y, width: w, height: h });
    if (!over.isVisible()) { over.showInactive(); if (HIDES) over.setContentProtection(true); over.setAlwaysOnTop(true, "screen-saver"); }
    if (link) link.say(`box ${x} ${y} ${w} ${h}`); if (was !== JSON.stringify(box) && loaded) over.webContents.send("track-back"); if (st === "behind" || st === "nogame" || st === "min" || !st) set("looking");
  }
  function make() {
    loaded = false;
    over = new BrowserWindow({ width: 300, height: 300, show: false, frame: false, transparent: true, hasShadow: false, resizable: false, skipTaskbar: true, focusable: false, alwaysOnTop: true, title: "BDO Crafting Table — Minimap",
      webPreferences: { preload: path.join(__dirname, "track-preload.js"), contextIsolation: true, sandbox: true, backgroundThrottling: false } });
    over.setContentProtection(true); // the dots never appear in the picture it reads
    over.setIgnoreMouseEvents(true); over.setAlwaysOnTop(true, "screen-saver"); over.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    over.webContents.setWindowOpenHandler(() => ({ action: "deny" })); over.webContents.on("will-navigate", (e) => e.preventDefault());
    over.webContents.on("render-process-gone", (_e, d) => { log("track window gone", JSON.stringify(d)); stop("error"); });
    over.loadURL("app://bdoct/__track-over");
  }
  const give = () => { if (alive(over) && loaded && cfg) { let mem = null; try { mem = JSON.parse(fs.readFileSync(memFile(), "utf8")); } catch { /* first time */ } over.webContents.send("track-cfg", { js: cfg.js, game: cfg.game, items: cfg.items, mem }); } };
  function keep() { if (at) try { fs.writeFileSync(memFile(), JSON.stringify(at)); } catch { /* next time */ } }
  function stop(why) {
    if (!cfg && !link) return; log("track stopped", why || ""); keep(); cfg = null; box = null; if (!shotFor && link) link.close(); if (alive(over)) over.destroy(); over = null; loaded = false; hidden = false; st = why === "error" ? "error" : ""; tell();
  }

  const fromPage = (e) => [getWin(), getOverlay()].some((x) => alive(x) && e.sender === x.webContents), fromOver = (e) => alive(over) && e.sender === over.webContents;
  const num = (x) => typeof x === "number" && Number.isFinite(x);
  function clean(c) { // what the page asks for, checked
    if (!c || !/^track-[a-f0-9]{8}\.js$/.test(c.js) || !/^game(-[a-f0-9]{8})?\.json(\?[\w.=-]{0,40})?$/.test(c.game) || !Array.isArray(c.items)) return null;
    const items = c.items.slice(0, 8).filter((i) => i && typeof i.n === "string" && /^#[0-9a-f]{6}$/i.test(i.c) && Array.isArray(i.f)).map((i) => ({ k: String(i.k).slice(0, 120), n: i.n.slice(0, 120), c: i.c, f: i.f.filter((f) => typeof f === "string" && /^[a-z0-9-]{1,80}$/.test(f)).slice(0, 24) })).filter((i) => i.f.length);
    const boxes = {}; for (const k of Object.keys(c.boxes || {}).slice(0, 20)) { const b = c.boxes[k]; if (/^\d{3,5}x\d{3,5}$/.test(k) && Array.isArray(b) && b.length === 3 && b.every(num) && b[2] > 30) boxes[k] = b; }
    return { js: c.js, game: c.game, items, boxes };
  }
  ipcMain.handle("track-get", () => state());
  ipcMain.handle("track-set", (e, c) => {
    if (!WIN) return { ok: false, why: "windows" }; if (!HIDES) return { ok: false, why: "old" }; if (!fromPage(e)) return { ok: false, why: "bad" };
    c = clean(c); if (!c) return { ok: false, why: "bad" }; if (!c.items.length) { stop("user"); return { ok: true }; }
    const fresh = !cfg; cfg = c; tries = 0; if (fresh) { st = ""; hidden = false; log("track started", c.items.map((i) => i.n).join(", ")); } if (!alive(over)) make(); else give(); connect(); place(); tell(); return { ok: true };
  });
  ipcMain.handle("track-hide", (e) => { if (fromPage(e)) toggle(); });
  // a picture of the game for "Adjust minimap": taken as soon as the player is back in the game, then our window comes to the front again
  ipcMain.handle("track-shot", async (e) => {
    if (!WIN || !fromPage(e)) return null; if (shotFor) { shotFor(null); shotFor = null; } const w = BrowserWindow.fromWebContents(e.sender), ov = getOverlay(), own = alive(ov) && ov === w; connect(); if (own) ov.hide();
    const pic = await new Promise((ok) => { shotFor = ok; link.say("shot"); setTimeout(() => { if (shotFor === ok) { shotFor = null; if (link) link.say("noshot"); ok(null); } }, 60000); });
    if (!cfg && link && !shotFor) link.close(); if (alive(w)) { if (w.isMinimized()) w.restore(); w.show(); w.focus(); } return pic ? { png: pic, game: game ? [game[2], game[3]] : null } : null;
  });
  ipcMain.handle("track-shot-off", (e) => { if (fromPage(e) && shotFor) { shotFor(null); shotFor = null; if (link) link.say("noshot"); } });
  ipcMain.on("track-ready", (e) => { if (fromOver(e)) { loaded = true; give(); place(); } });
  ipcMain.on("track-msg", (e, m) => {
    if (!fromOver(e) || !m || typeof m !== "object") return;
    if (m.t === "log") log("track", String(m.msg).slice(0, 300));
    else if (m.t === "at" && num(m.x) && num(m.y) && num(m.s)) { at = { x: m.x, y: m.y, s: m.s }; set("on"); if (Date.now() - saveT > 30000) { saveT = Date.now(); keep(); } }
    else if (m.t === "lost") set(front ? "lost" : st);
    else if (m.t === "pace" && link && num(m.ms)) link.say("pace " + Math.round(m.ms));
  });
  function toggle() { if (!cfg) return; hidden = !hidden; if (!hidden) st = ""; place(); if (hidden) set("hidden"); tell(); }
  return { stop, toggle, ok: WIN && HIDES };
};
