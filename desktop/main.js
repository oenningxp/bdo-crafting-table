// BDO Crafting Table — desktop app (Electron).
//
// The whole site (page, game data, icons, world map) is packed inside the app and served
// through the private app:// scheme, so it opens instantly and works offline.
// Live things — accounts, suggestions, Central Market prices — go to the server through
// the main process, which keeps the login cookie itself.
const { app, BrowserWindow, protocol, ipcMain, shell, Menu } = require("electron");
const path = require("path");
const fs = require("fs");

const SERVER = "https://bdo-crafting-table.8rc845p6gg.workers.dev";
const SITE = path.join(__dirname, "site");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp",
  ".png": "image/png", ".ico": "image/x-icon", ".svg": "image/svg+xml", ".css": "text/css" };

protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

if (!app.requestSingleInstanceLock()) app.quit();
let win = null;

// ---- login cookie kept by the app (the server sets it for its own domain)
const cookieFile = () => path.join(app.getPath("userData"), "session.json");
let session = "";
try { session = JSON.parse(fs.readFileSync(cookieFile(), "utf8")).s || ""; } catch { /* first run */ }
function keepCookie(res) {
  const set = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  for (const c of set) {
    const m = c.match(/^bdoct_s=([^;]*)/);
    if (!m) continue;
    session = /Max-Age=0/i.test(c) ? "" : m[1];
    try { fs.writeFileSync(cookieFile(), JSON.stringify({ s: session })); } catch { /* ignore */ }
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

function serveFile(url) {
  let rel = decodeURIComponent(url.pathname).replace(/^\/+/, "");
  let file = path.normalize(path.join(SITE, rel || "index.html"));
  if (!file.startsWith(SITE) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(SITE, "index.html");
  return new Response(fs.readFileSync(file), { headers: { "content-type": MIME[path.extname(file)] || "application/octet-stream" } });
}

// ---- auto-update from GitHub releases (downloads in the background, installs on restart)
let updateReady = "", updater = null;
const newer = (a, b) => { const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number);
  for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
function startUpdater() {
  let autoUpdater;
  try { ({ autoUpdater } = require("electron-updater")); } catch { return; }
  updater = autoUpdater;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on("download-progress", (p) => { if (win) win.webContents.send("update-progress", Math.round(p.percent || 0)); });
  autoUpdater.on("update-downloaded", (info) => {
    updateReady = info.version;
    if (win) win.webContents.send("update-ready", info.version);
  });
  autoUpdater.checkForUpdates().catch(() => {});
  setInterval(() => autoUpdater.checkForUpdates().catch(() => {}), 6 * 3600 * 1000);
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
ipcMain.on("app-info", (e) => { e.returnValue = { version: app.getVersion(), server: SERVER }; });
ipcMain.handle("open-external", (_e, url) => { if (/^https?:\/\//.test(url)) shell.openExternal(url); });
ipcMain.handle("win", (_e, cmd) => {
  if (!win) return false;
  if (cmd === "min") win.minimize();
  if (cmd === "max") win.isMaximized() ? win.unmaximize() : win.maximize();
  if (cmd === "close") win.close();
  if (cmd === "restart-update") { try { require("electron-updater").autoUpdater.quitAndInstall(); } catch { /* ignore */ } }
  return win.isMaximized();
});

function createWindow() {
  win = new BrowserWindow({
    width: 1600, height: 950, minWidth: 1000, minHeight: 640,
    frame: false, backgroundColor: "#141517", show: false,
    title: "BDO Crafting Table", icon: path.join(__dirname, "build", "icon.ico"),
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: false },
  });
  win.once("ready-to-show", () => { win.maximize(); win.show(); });
  const state = () => win.webContents.send("win-state", win.isMaximized());
  ["maximize", "unmaximize", "restore"].forEach((ev) => win.on(ev, state));
  // links to other sites open in the normal browser
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("app://")) { e.preventDefault(); shell.openExternal(url); } });
  win.webContents.on("did-finish-load", () => { if (updateReady) win.webContents.send("update-ready", updateReady); });
  win.loadURL("app://bdoct/");
}

app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  protocol.handle("app", (request) => {
    const url = new URL(request.url);
    return url.pathname.startsWith("/api/") ? apiProxy(request, url) : serveFile(url);
  });
  createWindow();
  if (app.isPackaged) startUpdater();
});
app.on("window-all-closed", () => app.quit());
