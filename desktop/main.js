// BDO Crafting Table — desktop app (Electron).
//
// The whole site (page, game data, icons, world map) is packed inside the app and served
// through the private app:// scheme, so it opens instantly and works offline.
// Live things — accounts, suggestions, Central Market prices — go to the server through
// the main process, which keeps the login cookie itself.
const { WebContentsView, app, BrowserWindow, protocol, ipcMain, shell, Menu, Tray, globalShortcut, screen, nativeImage, safeStorage, Notification, desktopCapturer } = require("electron");
const crypto = require("crypto");
const path = require("path");
const fs = require("fs");

const SERVER = "https://bdocraft.com"; // the old workers.dev address keeps working for older app versions
const SITE = path.join(__dirname, "site");
const MIME = { ".woff": "font/woff", ".html": "text/html", ".js": "text/javascript", ".glb": "model/gltf-binary", ".json": "application/json", ".webp": "image/webp",
  ".png": "image/png", ".ico": "image/x-icon", ".svg": "image/svg+xml", ".css": "text/css" };

protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

// ---- small log in the app's data folder (startup steps and crashes), kept short
const logFile = () => path.join(app.getPath("userData"), "main.log");
function log(...a) {
  try {
    const f = logFile();
    if (fs.existsSync(f) && fs.statSync(f).size > 200000) fs.renameSync(f, f + ".old");
    fs.appendFileSync(f, new Date().toISOString() + " [" + process.pid + "] " + a.map(String).join(" ") + "\n");
  } catch { /* ignore */ }
}
process.on("uncaughtException", (e) => { log("uncaught", e && e.stack || e); });
process.on("unhandledRejection", (e) => { log("unhandled", e && e.stack || e); });
log("start", app.getVersion(), JSON.stringify(process.argv.slice(1)));

// a second copy just brings the running one to the front (see "second-instance") and exits at once.
// A copy we restarted as administrator may find the old one still closing: it waits a little (in whenReady).
let gotLock = app.requestSingleInstanceLock();
const relaunched = process.argv.includes("--relaunched");
if (!gotLock && !relaunched) { log("second copy, exiting"); app.exit(0); }

// ---- administrator: Black Desert runs elevated, and Windows doesn't pass key presses made in an
// elevated window to a normal app's global shortcuts. Running the app elevated too fixes that.
const { execFileSync, execFile, spawn } = require("child_process");
// Windows shows (and lists under Settings › Notifications) only the notifications of an app with an id that matches its Start menu shortcut
if (process.platform === "win32") app.setAppUserModelId("com.bdocraftingtable.app");
// Windows 11 puts hidden windows in its power saving mode: the screen reader of the imports would crawl while the game runs
if (process.platform === "win32") app.commandLine.appendSwitch("disable-features", "UseEcoQoSForBackgroundProcess");
let elevated = false;
const WIN = process.platform === "win32";
if (WIN) try { execFileSync("net", ["session"], { stdio: "ignore", windowsHide: true }); elevated = true; } catch { /* not admin */ }
// Windows' own "Run this program as an administrator" (the Compatibility tab) for this exe, per user
const LAYERS = "HKCU\\Software\\Microsoft\\Windows NT\\CurrentVersion\\AppCompatFlags\\Layers";
function adminFlag(on) {
  if (!WIN) return false; // Windows only (Linux: no such flag)
  try {
    if (on) execFileSync("reg", ["add", LAYERS, "/v", process.execPath, "/t", "REG_SZ", "/d", "~ RUNASADMIN", "/f"], { stdio: "ignore", windowsHide: true });
    else execFileSync("reg", ["delete", LAYERS, "/v", process.execPath, "/f"], { stdio: "ignore", windowsHide: true });
    return true;
  } catch (e) { log("reg", on, e.message); return false; }
}
function hasAdminFlag() {
  if (!WIN) return false;
  try { return /RUNASADMIN/.test(execFileSync("reg", ["query", LAYERS, "/v", process.execPath], { encoding: "utf8", windowsHide: true })); } catch { return false; }
}
// start an elevated copy; this copy only quits once the new one has really taken over (it holds the lock)
let relaunching = false;
function relaunchAsAdmin() {
  if (!WIN) return false;
  if (relaunching) return true;
  relaunching = true;
  const quote = (a) => "'" + String(a).replace(/'/g, "''") + "'";
  const ps = `try { $p = Start-Process -FilePath ${quote(process.execPath)} -ArgumentList '--relaunched' -Verb RunAs -PassThru -ErrorAction Stop; "started " + $p.Id } catch { "failed: " + $_.Exception.Message; exit 2 }`;
  app.releaseSingleInstanceLock();
  let out = "";
  const done = (why) => {
    relaunching = false;
    if (app.requestSingleInstanceLock()) { log("elevated copy did not take over:", why, out.trim()); notify("admin-failed", why); return; }
    log("elevated copy took over"); quitting = true; app.exit(0);
  };
  try {
    const child = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", ps], { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    child.stdout.on("data", (d) => (out += d)); child.stderr.on("data", (d) => (out += d));
    child.on("error", (e) => { out += e.message; done("powershell error"); });
    child.on("exit", (code) => {
      log("powershell exit", code, out.trim());
      if (code !== 0) return done("refused or failed");
      // wait for the new copy to grab the lock (up to 20 s)
      let n = 0; const t = setInterval(() => {
        if (++n > 80) { clearInterval(t); return done("timeout"); }
        if (!app.requestSingleInstanceLock()) { clearInterval(t); log("elevated copy took over"); quitting = true; app.exit(0); }
        else app.releaseSingleInstanceLock();
      }, 250);
    });
    return true;
  } catch (e) { out += e.message; done("spawn failed"); return false; }
}
function notify(kind, msg) { for (const w of [win, overlay]) if (w) w.webContents.send("app-notice", kind, msg); }
let win = null;

// ---- login cookie kept by the app (the server sets it for its own domain)
const cookieFile = () => path.join(app.getPath("userData"), "session.json");
let session = "";
// the login cookie is kept encrypted with the system's key store when there is one (Windows DPAPI, Linux keyring)
const canCrypt = () => { try { return safeStorage.isEncryptionAvailable(); } catch { return false; } };
function readSession() {
  try {
    const j = JSON.parse(fs.readFileSync(cookieFile(), "utf8"));
    if (j.e && canCrypt()) return safeStorage.decryptString(Buffer.from(j.e, "base64"));
    return j.s || "";
  } catch { return ""; }
}
function writeSession() {
  try { fs.writeFileSync(cookieFile(), JSON.stringify(session && canCrypt() ? { e: safeStorage.encryptString(session).toString("base64") } : { s: session })); } catch { /* ignore */ }
}
app.whenReady().then(() => { session = readSession(); if (session && canCrypt()) writeSession(); });
function keepCookie(res) {
  const set = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  for (const c of set) {
    const m = c.match(/^bdoct_s=([^;]*)/);
    if (!m) continue;
    session = /Max-Age=0/i.test(c) ? "" : m[1];
    writeSession();
  }
}

async function apiProxy(request, url) {
  const headers = { "content-type": request.headers.get("content-type") || "application/json", "x-bdoct-app": app.getVersion() };
  if (session) headers.cookie = "bdoct_s=" + session;
  try {
    const body = ["GET", "HEAD"].includes(request.method) ? undefined : await request.text();
    const res = await fetch(SERVER + url.pathname + url.search, { method: request.method, headers, body });
    keepCookie(res);
    return new Response(await res.arrayBuffer(), { status: res.status, headers: { "content-type": res.headers.get("content-type") || "application/json" } });
  } catch {
    return new Response(JSON.stringify({ error: "No connection to the server — check your internet." }), { status: 502, headers: { "content-type": "application/json" } });
  }
}

// ---- site-only updates: newer site files are downloaded into a cache that wins over the packed copy
const CACHE = () => path.join(app.getPath("userData"), "site-cache");
// the stamps are read from disk once and remembered (every app:// request asks); applySite() forgets them
const STAMPS = new Map();
const stamp = (dir) => {
  if (STAMPS.has(dir)) return STAMPS.get(dir);
  let t = 0; try { t = JSON.parse(fs.readFileSync(path.join(dir, "site-version.json"), "utf8")).t || 0; } catch { /* none */ }
  STAMPS.set(dir, t); return t;
};
const useCache = () => stamp(CACHE()) > stamp(SITE);
let siteUpdate = null;
async function checkSite() {
  try {
    const r = await fetch(SERVER + "/site-version.json?ts=" + Date.now(), { signal: AbortSignal.timeout(6000) });
    const v = await r.json();
    const cur = Math.max(stamp(SITE), useCache() ? stamp(CACHE()) : 0);
    siteUpdate = v.t > cur ? v : null;
  } catch { /* offline */ }
  for (const w of [win, overlay]) if (w && siteUpdate) w.webContents.send("site-update", siteUpdate.t);
  return !!siteUpdate;
}
async function applySite(starting) { // starting: while the app opens, one quick try
  const dir = CACHE(), tmp = dir + "-new";
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });
  // right after a deploy the server can still hand out an older index.html for a moment: the version file
  // carries a fingerprint of index.html + game.json, so download until both match it (or give up and retry later)
  const FILES = ["site-version.json", "index.html", "game.json", "item-text.json", "market-ids.json", "app-version.json", "assets.json"];
  const signal = starting ? AbortSignal.timeout(20000) : null;
  for (let tries = 0; ; tries++) {
    const got = {};
    for (const f of FILES) {
      const r = await fetch(SERVER + "/" + f + "?ts=" + Date.now(), { cache: "no-store", ...(starting ? { signal } : {}) });
      if (!r.ok) throw new Error(f + " " + r.status);
      got[f] = Buffer.from(await r.arrayBuffer());
    }
    const want = JSON.parse(got["site-version.json"].toString("utf8")).h;
    const have = crypto.createHash("sha1").update(Buffer.concat([got["index.html"], got["game.json"]])).digest("hex").slice(0, 12);
    if (!want || want === have) { for (const f of FILES) fs.writeFileSync(path.join(tmp, f), got[f]); break; }
    log("site files not matching the version yet", want, have);
    if (starting || tries >= 3) { fs.rmSync(tmp, { recursive: true, force: true }); throw new Error("site update not ready yet"); }
    await new Promise((res) => setTimeout(res, 15000));
  }
  // keep icons/tiles already fetched on demand
  // keep pictures fetched on demand; data files (.json) are fetched again so they are never stale
  const dropJson = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) dropJson(p); else if (e.name.endsWith(".json")) fs.rmSync(p, { force: true }); } };
  dropChanged(dir, readJson(path.join(tmp, "assets.json")));
  if (fs.existsSync(dir)) for (const d of fs.readdirSync(dir)) if (!fs.existsSync(path.join(tmp, d))) { fs.renameSync(path.join(dir, d), path.join(tmp, d)); if (fs.statSync(path.join(tmp, d)).isDirectory()) dropJson(path.join(tmp, d)); }
  fs.rmSync(dir, { recursive: true, force: true });
  fs.renameSync(tmp, dir);
  STAMPS.clear();
  siteUpdate = null;
}
// ---- pictures that changed on the site: assets.json lists a fingerprint of every picture
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } };
const fp = (f) => crypto.createHash("sha1").update(fs.readFileSync(f)).digest("hex").slice(0, 10);
function dropChanged(dir, man) { // a kept picture whose fingerprint changed is fetched again
  if (!man || !fs.existsSync(dir)) return;
  for (const rel of Object.keys(man)) {
    const f = path.join(dir, rel);
    try { if (fs.existsSync(f) && fp(f) !== man[rel]) fs.rmSync(f); } catch { /* ignore */ }
  }
}
let siteMan, cacheMan, cacheManT = 0;
const siteFp = new Map();
function staleInSite(rel) { // the packed copy is older than the picture on the site
  if (!useCache()) return false;
  const st = stamp(CACHE());
  if (cacheManT !== st) { cacheMan = readJson(path.join(CACHE(), "assets.json")); cacheManT = st; }
  const want = cacheMan && cacheMan[rel];
  if (!want) return false;
  if (siteMan === undefined) siteMan = readJson(path.join(SITE, "assets.json"));
  let have = siteMan && siteMan[rel];
  if (!have) { if (!siteFp.has(rel)) { try { siteFp.set(rel, fp(path.join(SITE, rel))); } catch { siteFp.set(rel, ""); } } have = siteFp.get(rel); }
  return have !== want;
}
async function serveFile(url) {
  let rel;
  try { rel = decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html"; } catch { rel = "index.html"; }
  // never leave the site folders (e.g. %2e%2e/ in the path)
  const inside = (base, f) => f.startsWith(base + path.sep);
  const pick = (base) => { const f = path.normalize(path.join(base, rel)); if (!inside(base, f)) return null; try { return fs.statSync(f).isFile() ? f : null; } catch { return null; } };
  let file = (useCache() && pick(CACHE())) || (!(/\.(webp|png)$/.test(rel) && staleInSite(rel)) && pick(SITE)) || (rel !== "index.html" && pick(CACHE()));
  if (!file && /\.(webp|png|json|js|glb|woff)$/.test(rel) && inside(CACHE(), path.normalize(path.join(CACHE(), rel)))) { // a newer site may use files the packed copy doesn't have
    try {
      const r = await fetch(SERVER + "/" + rel);
      if (r.ok && !(r.headers.get("content-type") || "").includes("text/html")) {
        const buf = Buffer.from(await r.arrayBuffer()), out = path.join(CACHE(), rel);
        fs.promises.mkdir(path.dirname(out), { recursive: true }).then(() => fs.promises.writeFile(out, buf)).catch(() => {});
        return new Response(buf, { headers: { "content-type": MIME[path.extname(rel)] || "application/octet-stream" } });
      }
    } catch { /* offline */ }
  }
  if (!file) { // single-page app: unknown paths get the page
    const c = path.join(CACHE(), "index.html");
    file = useCache() && fs.existsSync(c) ? c : path.join(SITE, "index.html");
  }
  if (url.pathname === "/__pin") file = path.join(__dirname, "pin.html"); // the pinned recipe's own page
  // the journal import's windows and its text reader (Tesseract, packed in the app)
  if (url.pathname === "/__track-over") file = path.join(__dirname, "track-over.html"); // the dots over the minimap
  if (url.pathname === "/__scan" || url.pathname === "/__scan-over") file = path.join(__dirname, url.pathname.slice(3) + ".html");
  if (/^\/__ocr\/[\w.-]+$/.test(url.pathname) && !url.pathname.includes("..")) file = path.join(__dirname, "ocr", url.pathname.slice(7));
  let body = await fs.promises.readFile(file); // async: a big file doesn't freeze the app's windows
  // the app never shows ads: drop the AdSense script the website carries
  if (path.extname(file) === ".html") body = Buffer.from(body.toString("utf8").replace(/<script[^>]*adsbygoogle\.js[^>]*><\/script>\s*/g, ""));
  const headers = { "content-type": MIME[path.extname(file)] || "application/octet-stream" };
  // the site's pages may only run their own scripts, like on the web (public/_headers): text that slipped into a page can't act as code
  if (path.extname(file) === ".html" && !url.pathname.startsWith("/__")) headers["content-security-policy"] = pageCsp(file, body);
  return new Response(body, { headers });
}
const CSPS = new Map(); // file → [fingerprint, policy]: hashing the page's own script once is enough
function pageCsp(file, body) {
  const id = crypto.createHash("sha1").update(body).digest("hex"), had = CSPS.get(file); if (had && had[0] === id) return had[1];
  // a browser reads \r\n as \n before it checks the hash
  const own = [...body.toString("utf8").replace(/\r\n?/g, "\n").matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => "'sha256-" + crypto.createHash("sha256").update(m[1]).digest("base64") + "'");
  const csp = `script-src 'self' ${[...new Set(own)].join(" ")}; worker-src 'self' blob:; object-src 'none'; base-uri 'self'`;
  CSPS.set(file, [id, csp]); return csp;
}

// ---- auto-update from GitHub releases (downloads in the background, installs on restart)
let updateReady = "", updater = null, updateInfo = null, updatePct = -1, firstCheck = null;
// the GitHub release text ("what's new") arrives as HTML: turned into plain lines for the update card
function noteLines(n) {
  if (Array.isArray(n)) n = n.map((x) => x && x.note || "").join("\n");
  const ent = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " };
  return String(n || "").replace(/<li[^>]*>/gi, "\n• ").replace(/<\/(p|li|h\d|div)>|<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_m, k) => ent[k]).split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 12)
    .map((l) => l.replace(/^[-*]\s+/, "• ").slice(0, 160));
}
const newer = (a, b) => { const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number);
  for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
function startUpdater() {
  let autoUpdater;
  try { ({ autoUpdater } = require("electron-updater")); } catch { return; }
  updater = autoUpdater;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on("update-available", (info) => {
    updateInfo = { version: info.version, notes: noteLines(info.releaseNotes) };
    if (win) win.webContents.send("update-info", updateInfo);
  });
  autoUpdater.on("download-progress", (p) => { updatePct = Math.round(p.percent || 0); if (win) win.webContents.send("update-progress", Math.round(p.percent || 0)); });
  autoUpdater.on("update-downloaded", (info) => {
    updateReady = info.version;
    if (!updateInfo || updateInfo.version !== info.version) updateInfo = { version: info.version, notes: noteLines(info.releaseNotes) };
    if (win) { win.webContents.send("update-info", updateInfo); win.webContents.send("update-ready", info.version); }
  });
  firstCheck = autoUpdater.checkForUpdates().catch(() => null);
  setInterval(() => autoUpdater.checkForUpdates().catch(() => {}), 6 * 3600 * 1000);
}

// ---- starting: the splash looks for a new version, downloads and installs it before the app opens, so nobody has to restart.
// Offline, a slow download or an install that didn't work never keep the app from opening (the update then goes on in the background).
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// "installing" keeps the app open until the installer is called: while starting, the splash is the only window, and changing it for "Updating…"
// looked like the last window closing. The app then quit by itself, and the updater's install-on-quit doesn't open the app again (up to 1.16.5).
let installing = false;
function installUpdate() {
  quitting = installing = true; updatingSplash();
  setTimeout(() => {
    try { log("calling the installer, opens the app after"); require("electron-updater").autoUpdater.quitAndInstall(true, true); } catch (e) { log("install", e && e.message); }
    setTimeout(() => app.quit(), 8000); // the installer could not be called
  }, 1500);
}
async function bootUpdate() { // → true when the app is closing to install a new version
  try {
    splashSay("Checking for updates…");
    if (app.isPackaged) {
      startUpdater();
      const r = await Promise.race([firstCheck, sleep(8000)]), v = r && r.updateInfo && r.updateInfo.version;
      if (v && newer(v, app.getVersion()) && settings.bootTry !== v) {
        const t0 = Date.now(); let last = -1, moved = Date.now();
        while (!updateReady && Date.now() - moved < 20000 && Date.now() - t0 < 180000) {
          if (updatePct !== last) { last = updatePct; moved = Date.now(); }
          splashSay(`Downloading version ${v}…${updatePct > 0 ? " " + updatePct + "%" : ""}`, Math.max(0, updatePct)); await sleep(200);
        }
        if (updateReady) { settings.bootTry = updateReady; saveSettings(); log("installing at start", updateReady); installUpdate(); return true; }
        log("update still downloading, opening the app");
      } else if (v && !newer(v, app.getVersion()) && settings.bootTry) { delete settings.bootTry; saveSettings(); }
    }
    if (await checkSite()) { splashSay("Getting the latest data…"); await applySite(true); log("site updated at start"); }
  } catch (e) { log("start update", e && e.message); }
  splashSay("Opening…");
  return false;
}

// clicking the version number in the app checks for updates right away
ipcMain.handle("check-update", async () => {
  if (updateReady) return { state: "ready", version: updateReady };
  if (!updater) return { state: app.isPackaged ? "error" : "dev", msg: "Updater not available" };
  try {
    const r = await updater.checkForUpdates();
    const v = r && r.updateInfo && r.updateInfo.version;
    if (updateReady) return { state: "ready", version: updateReady };
    if (v && newer(v, app.getVersion())) return { state: "downloading", version: v };
    return { state: "latest", version: app.getVersion() };
  } catch (e) { return { state: "error", msg: String(e && e.message || e).slice(0, 120) }; }
});
// ---- app settings: shortcuts, close-to-tray
const settingsFile = () => path.join(app.getPath("userData"), "settings.json");
// Linux desktops often hide tray icons (GNOME), so the close button quits there unless the user turns it on
const DEFAULTS = { shortcuts: { overlay: "Alt+Q", show: "", pin: "", track: "" }, closeToTray: process.platform === "win32", admin: false, muteInGame: false, pinPos: "r" };
let settings = DEFAULTS;
function saveSettings() { try { fs.writeFileSync(settingsFile(), JSON.stringify(settings, null, 2)); } catch { /* ignore */ } }
function loadSettings() {
  try { const s = JSON.parse(fs.readFileSync(settingsFile(), "utf8")); settings = { ...DEFAULTS, ...s, shortcuts: { ...DEFAULTS.shortcuts, ...(s.shortcuts || {}) } }; }
  catch { settings = JSON.parse(JSON.stringify(DEFAULTS)); }
  // Linux: older versions saved "close to tray" on; switch it off once (the tray is often invisible there)
  if (!WIN && !settings.trayLinux) { settings.closeToTray = false; settings.trayLinux = 1; }
}
function registerShortcuts() {
  globalShortcut.unregisterAll();
  const ok = {};
  const actions = { overlay: toggleOverlay, show: showMain, pin: () => pin && pin.toggle(), track: () => track && track.toggle() };
  for (const [name, acc] of Object.entries(settings.shortcuts)) {
    if (!actions[name]) continue;
    if (!acc) { ok[name] = true; continue; }
    try { ok[name] = globalShortcut.register(acc, actions[name]); } catch { ok[name] = false; }
  }
  return ok;
}

// ---- tray: the close button hides the app here; Alt+F4 or "Quit" ends it
let tray = null, quitting = false;
function showMain() { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
function makeTray() {
  const img = path.join(__dirname, "build", WIN ? "icon.ico" : "icon.png");
  tray = new Tray(WIN ? img : nativeImage.createFromPath(img).resize({ width: 32, height: 32 }));
  tray.setToolTip("BDO Crafting Table");
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: "Open BDO Crafting Table", click: showMain },
    { label: "Overlay", click: toggleOverlay },
    { label: "Unpin recipe", click: () => pin && pin.clear() },
    { type: "separator" },
    { label: "Quit", click: () => { quitting = true; app.quit(); } },
  ]));
  tray.on("click", showMain);
}

// ---- overlay: a small always-on-top window to look up a recipe while playing
let overlay = null, pin = null, scan = null, track = null;
function createOverlay() {
  const { workArea } = screen.getPrimaryDisplay();
  const w = Math.min(1280, Math.round(workArea.width * 0.72)), h = Math.min(820, Math.round(workArea.height * 0.8));
  overlay = new BrowserWindow({
    width: w, height: h, x: workArea.x + Math.round((workArea.width - w) / 2), y: workArea.y + Math.round((workArea.height - h) / 2),
    frame: false, show: false, skipTaskbar: true, resizable: true, alwaysOnTop: true, backgroundColor: "#141517",
    title: "BDO Crafting Table — Overlay", icon: path.join(__dirname, "build", WIN ? "icon.ico" : "icon.png"),
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: true },
  });
  overlay.setAlwaysOnTop(true, "screen-saver");
  overlay.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  overlay.setOpacity(0.97);
  overlay.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: "deny" }; });
  overlay.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("app://")) { e.preventDefault(); if (/^https?:\/\//.test(url)) shell.openExternal(url); } });
  for (const ev of ["show", "hide"]) overlay.on(ev, () => pin && pin.edit());
  overlay.on("close", (e) => { if (!quitting) { e.preventDefault(); overlay.hide(); } });
  overlay.webContents.on("did-start-navigation", (_e, _u, inPage, main) => { if (main && !inPage) reader.close(overlay); });
  overlay.loadURL("app://bdoct/?overlay=1");
}
function toggleOverlay() {
  if (!overlay) createOverlay();
  if (overlay.isVisible() && overlay.isFocused()) { overlay.hide(); return; }
  const show = () => { overlay.show(); overlay.focus(); overlay.webContents.send("overlay-shown"); };
  if (overlay.webContents.isLoading()) overlay.webContents.once("did-finish-load", show); else show();
}

ipcMain.on("app-info", (e) => { e.returnValue = { version: app.getVersion(), server: SERVER, platform: process.platform === "win32" || (!app.isPackaged && process.env.BDOCT_GRAB) /* tests */ ? "windows" : process.platform, overlay: !!(overlay && e.sender === overlay.webContents) }; });
// frees the disk space of the old downloadable AI model (app 1.8.0) — see ai.js
app.whenReady().then(() => require("./ai.js")({ app, log }));
ipcMain.handle("open-external", (_e, url) => { if (/^https?:\/\//.test(url)) shell.openExternal(url); });
try { fs.unlinkSync(path.join(app.getPath("userData"), "claude-key.json")); } catch { /* 1.11.0 could keep a Claude API key; that feature is gone */ }
ipcMain.handle("get-settings", () => ({ ...settings, admin: hasAdminFlag() || (elevated && settings.admin), elevated, platform: process.platform }));
ipcMain.handle("site-check", () => checkSite());
ipcMain.handle("site-apply", async () => {
  if (siteUpdate || (await checkSite())) { try { await applySite(); } catch (e) { return { ok: false, msg: String(e.message || e) }; } }
  for (const w of [win, overlay]) if (w) w.webContents.reloadIgnoringCache();
  return { ok: true };
});
ipcMain.handle("set-settings", (_e, s) => {
  s = s && typeof s === "object" ? s : {};
  const sc = {};
  for (const k of ["overlay", "show", "pin", "track"]) if (s.shortcuts && typeof s.shortcuts[k] === "string") sc[k] = s.shortcuts[k].slice(0, 60);
  const next = { shortcuts: { ...settings.shortcuts, ...sc } };
  if (typeof s.closeToTray === "boolean") { next.closeToTray = s.closeToTray; next.trayLinux = 1; }
  if (typeof s.admin === "boolean" && WIN) next.admin = s.admin;
  if (typeof s.muteInGame === "boolean") next.muteInGame = s.muteInGame;
  if (pin && pin.POS.includes(s.pinPos)) next.pinPos = s.pinPos;
  settings = { ...settings, ...next };
  if (next.pinPos) pin.place();
  try { fs.writeFileSync(settingsFile(), JSON.stringify(settings, null, 2)); } catch { /* ignore */ }
  return { settings, ok: registerShortcuts() };
});
// native notifications from the main process (the page's own Notification is unreliable on Windows); a click brings the window back
ipcMain.handle("notify", (e, title, body, tab) => {
  if (!Notification.isSupported()) return { ok: false, why: "unsupported" };
  try {
    const n = new Notification({ title: String(title || "").slice(0, 120), body: String(body || "").slice(0, 400), icon: path.join(__dirname, "build", WIN ? "icon.ico" : "icon.png") });
    n.on("click", () => { const w = BrowserWindow.fromWebContents(e.sender); if (w) { if (w.isMinimized()) w.restore(); w.show(); w.focus(); if (tab) e.sender.send("open-tab", tab); } });
    n.on("failed", (_ev, err) => console.error("notification failed", err));
    n.show();
    return { ok: true };
  } catch (err) { return { ok: false, why: String(err && err.message || err) }; }
});
// is Black Desert running? (the notifications can stay quiet while you play) — checked at most every 20 s
let gameAt = 0, gameOn = false;
ipcMain.handle("game-running", () => new Promise((res) => {
  if (Date.now() - gameAt < 20000) return res(gameOn);
  const done = (on) => { gameAt = Date.now(); gameOn = on; res(on); };
  if (WIN) execFile("tasklist", ["/FI", "IMAGENAME eq BlackDesert64.exe", "/NH", "/FO", "CSV"], { windowsHide: true, timeout: 5000 }, (err, out) => done(!err && /blackdesert64\.exe/i.test(out || "")));
  else execFile("ps", ["-A", "-o", "comm="], { timeout: 5000 }, (err, out) => done(!err && /blackdesert/i.test(out || "")));
}));
ipcMain.handle("win", (e, cmd) => {
  if (overlay && e.sender === overlay.webContents) { // overlay: every window button just hides it
    if (cmd === "close" || cmd === "min") overlay.hide();
    if (cmd === "open-main") { overlay.hide(); showMain(); }
    return false;
  }
  if (!win) return false;
  if (cmd === "min") win.minimize();
  if (cmd === "max") win.isMaximized() ? win.unmaximize() : win.maximize();
  if (cmd === "close") { if (settings.closeToTray && tray) win.hide(); else { quitting = true; app.quit(); } }
  if (cmd === "relaunch") { log("relaunching as administrator"); return relaunchAsAdmin(); }
  if (cmd === "admin-off") { adminFlag(false); settings.admin = false; saveSettings(); return true; }
  if (cmd === "overlay") toggleOverlay();
  // silent install: no installer window, the app reopens by itself when it's done
  if (cmd === "restart-update") installUpdate();
  return win.isMaximized();
});

// ---- splash: a small window with the logo while the main window loads
let splash = null, splashAt = 0;
function showSplash(mode) {
  splashAt = Date.now();
  try {
    splash = new BrowserWindow({
      width: 420, height: 280, frame: false, transparent: WIN, backgroundColor: WIN ? "#00000000" : "#15171a", // Linux: transparency needs a compositor resizable: false, movable: true, show: false,
      skipTaskbar: false, alwaysOnTop: false, center: true, title: "BDO Crafting Table",
      icon: path.join(__dirname, "build", WIN ? "icon.ico" : "icon.png"),
      webPreferences: { contextIsolation: true, sandbox: true },
    });
    splash.once("ready-to-show", () => { if (splash) splash.show(); });
    splash.on("closed", () => { splash = null; });
    splash.loadFile(path.join(__dirname, "splash.html"), { query: mode === "update" ? { v: app.getVersion(), mode } : { v: app.getVersion() } });
  } catch (e) { log("splash", e && e.message); splash = null; }
}
// installing an update: the start-up window says "Updating…"; on Windows a small helper keeps showing it
// (build/updating.gif) while the installer runs with the app closed, until the updated app opens
function updatingSplash() {
  try {
    if (win && !win.isDestroyed()) win.hide();
    if (overlay && !overlay.isDestroyed()) overlay.hide();
    if (pin) pin.clear();
    if (scan) scan.stop("update");
    if (track) track.stop("update");
    closeSplash(); showSplash("update");
    if (!WIN) return;
    const os = require("os"), dir = fs.mkdtempSync(path.join(os.tmpdir(), "bdoct-upd-"));
    const gif = path.join(dir, "updating.gif"), ps1 = path.join(dir, "update-splash.ps1");
    fs.writeFileSync(gif, fs.readFileSync(path.join(__dirname, "build", "updating.gif")));
    fs.writeFileSync(ps1, fs.readFileSync(path.join(__dirname, "update-splash.ps1")));
    const exe = path.basename(process.execPath, ".exe");
    require("child_process").spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-File", ps1, "-gif", gif, "-exe", exe],
      { detached: true, stdio: "ignore", windowsHide: false }).unref();
  } catch (e) { log("update splash", e && e.message); }
}
// a line under the logo and, while downloading, how much is done
function splashSay(text, pct) { if (splash && !splash.isDestroyed()) splash.webContents.executeJavaScript(`say(${JSON.stringify(text)},${pct === undefined ? -1 : +pct})`).catch(() => { /* closing */ }); }
function closeSplash() { if (splash && !splash.isDestroyed()) splash.destroy(); splash = null; }

function createWindow() {
  win = new BrowserWindow({
    width: 1600, height: 950, minWidth: 1000, minHeight: 640,
    frame: false, backgroundColor: "#141517", show: false,
    title: "BDO Crafting Table", icon: path.join(__dirname, "build", WIN ? "icon.ico" : "icon.png"),
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: true },
  });
  setTimeout(closeSplash, 20000); // never let the splash hang around (this window failed to load, etc.)
  win.webContents.on("render-process-gone", (_e, d) => log("renderer gone", JSON.stringify(d)));
  win.once("ready-to-show", () => {
    log("window shown");
    // the splash stays at least 5 s (it is part of the look, not just a loading cover)
    const wait = Math.max(0, 5000 - (Date.now() - splashAt));
    setTimeout(() => { win.maximize(); win.show(); closeSplash(); }, wait);
  });
  const state = () => win.webContents.send("win-state", win.isMaximized());
  ["maximize", "unmaximize", "restore"].forEach((ev) => win.on(ev, state));
  // Alt+F4 (the system close) ends the app; the app's own X button hides it to the tray
  win.on("close", () => { quitting = true; app.quit(); });
  // links to other sites open in the normal browser
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("app://")) { e.preventDefault(); if (/^https?:\/\//.test(url)) shell.openExternal(url); } });
  win.webContents.on("did-finish-load", () => {
    if (updateInfo) win.webContents.send("update-info", updateInfo);
    if (updateReady) win.webContents.send("update-ready", updateReady);
    if (siteUpdate) win.webContents.send("site-update", siteUpdate.t);
  });
  win.webContents.on("did-start-navigation", (_e, _u, inPage, main) => { if (main && !inPage) reader.close(win); });
  win.loadURL("app://bdoct/");
}
const reader = require("./reader.js")({ app, safeStorage, ipcMain, WebContentsView, shell, session: require("electron").session, getWins: () => [win, overlay], log }); // official pages inside the app

app.on("second-instance", showMain);
app.on("before-quit", () => { quitting = true; });
app.on("will-quit", () => { globalShortcut.unregisterAll(); if (scan) scan.stop("quit"); if (track) track.stop("quit"); });
app.whenReady().then(async () => {
  for (let i = 0; !gotLock && i < 40; i++) { await new Promise((r) => setTimeout(r, 250)); gotLock = app.requestSingleInstanceLock(); }
  if (!gotLock) { log("no lock after waiting, exiting"); app.exit(0); return; }
  log("ready, elevated:", elevated);
  require("./icon-refresh.js")({ app, shell, log });
  Menu.setApplicationMenu(null);
  protocol.handle("app", (request) => {
    const url = new URL(request.url);
    return url.pathname.startsWith("/api/") ? apiProxy(request, url) : serveFile(url);
  });
  loadSettings();
  // "Run as administrator" is Windows' own per-exe flag: it is set only once an elevated copy really started
  delete settings.adminTry;
  if (elevated && relaunched && settings.admin) adminFlag(true);
  settings.admin = hasAdminFlag() || (elevated && relaunched && settings.admin);
  saveSettings();
  pin = require("./pin.js")({ BrowserWindow, screen, ipcMain, path, getWin: () => win, getOverlay: () => overlay, getPos: () => settings.pinPos, log });
  scan = require("./scan.js")({ app, BrowserWindow, screen, desktopCapturer, ipcMain, path, getWin: () => win, getOverlay: () => overlay, log });
  track = require("./track.js")({ app, BrowserWindow, screen, ipcMain, path, getWin: () => win, getOverlay: () => overlay, log });
  showSplash();
  if (await bootUpdate()) return;
  createWindow();
  try { makeTray(); } catch (e) { tray = null; log("tray", e && e.message); } // no tray on some Linux desktops: the app still runs
  registerShortcuts();
  setInterval(checkSite, 15 * 60 * 1000);
});
app.on("child-process-gone", (_e, d) => log("child gone", JSON.stringify(d)));
app.on("window-all-closed", () => { if (quitting && !installing) app.quit(); });
