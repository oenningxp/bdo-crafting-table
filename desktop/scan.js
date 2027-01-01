// Journal import: reads the game's Adventure Log from the screen and draws green checks over the game while it does.
// Two windows of ours: a hidden one that looks at the screen (scan.html + the reader the site brings, public/scan-<hash>.js) and a
// see-through one over the game for the checks. It only looks: nothing is sent to the game, saved or uploaded. Windows only.
const os = require("os");
const fs = require("fs");
const { spawn } = require("child_process");
module.exports = ({ app, BrowserWindow, screen, desktopCapturer, ipcMain, path, getWin, getOverlay, log }) => {
  const WIN = process.platform === "win32", build = +(os.release().split(".")[2] || 0);
  const HIDES = WIN && build >= 19041; // older Windows can't leave a window out of the screen picture: no checks over the game there
  let eye = null, over = null, ps = null, owner = null, rect = null, cfg = null, shownAt = "", dispId = 0, seq = 0;
  const alive = (w) => w && !w.isDestroyed();
  const tell = (m) => { if (owner && !owner.isDestroyed()) owner.send("scan", m); };
  const page = (url, extra) => {
    const w = new BrowserWindow({ show: false, frame: false, skipTaskbar: true, focusable: false, title: "BDO Crafting Table — Import", ...extra,
      webPreferences: { preload: path.join(__dirname, "scan-preload.js"), contextIsolation: true, sandbox: true, backgroundThrottling: false } });
    w.webContents.setWindowOpenHandler(() => ({ action: "deny" })); w.webContents.on("will-navigate", (e) => e.preventDefault()); w.loadURL("app://bdoct/" + url); return w;
  };
  function stop(why) {
    if (!cfg && !eye) return; cfg = null; rect = null; shownAt = ""; seq++;
    if (ps) { try { ps.kill(); } catch { /* gone */ } ps = null; }
    for (const w of [eye, over]) if (alive(w)) w.destroy();
    eye = over = null; log("scan stopped", why || ""); tell({ t: "stopped", why: why || "" }); owner = null;
  }
  const bad = (msg) => { log("scan error", msg); tell({ t: "error", why: "screen", msg }); if (alive(over)) over.webContents.send("scan-marks", [{ t: "tip", s: "Import: couldn't see the screen (" + msg + ")" }]); };
  // Windows doesn't always say which picture belongs to which monitor: then the order decides
  const pick = (L, d) => L.find((x) => x.display_id && String(x.display_id) === String(d.id)) || (L.length === 1 ? L[0] : null) || L[screen.getAllDisplays().findIndex((x) => x.id === d.id)] || L[0] || null;
  async function aim() { // the screen the game is on, and where the game is in it
    if (!cfg || !alive(eye) || !rect) return;
    const mine = seq, r = { x: rect[0], y: rect[1], width: rect[2], height: rect[3] }, d = screen.getDisplayMatching(screen.screenToDipRect(null, r)), full = screen.dipToScreenRect(null, d.bounds);
    if (alive(over)) over.setBounds(screen.screenToDipRect(null, r));
    let id = null;
    if (d.id !== dispId) {
      const L = await desktopCapturer.getSources({ types: ["screen"], thumbnailSize: { width: 0, height: 0 } });
      const s = pick(L, d);
      if (mine !== seq || !alive(eye)) return;
      log("scan screens", JSON.stringify(L.map((x) => [x.id, x.display_id])), "displays", JSON.stringify(screen.getAllDisplays().map((x) => [x.id, x.bounds, x.scaleFactor])), "game", rect.join(","));
      if (!s) throw new Error("no screen to look at");
      dispId = d.id; id = s.id;
    }
    eye.webContents.send("scan-aim", { id, screen: [full.width, full.height], game: [r.x - full.x, r.y - full.y, r.width, r.height] });
  }
  function placed(line) {
    if (!cfg) return;
    if (line === "none" || line === "min") {
      if (line !== shownAt) { shownAt = line; if (alive(over)) over.hide(); if (alive(eye)) eye.webContents.send("scan-aim", null); tell({ t: line === "min" ? "minimized" : "nogame" }); }
      return;
    }
    const n = line.split(",").map(Number); if (n.length !== 4 || n.some((x) => !Number.isFinite(x)) || n[2] < 600 || n[3] < 400) return;
    if (line === shownAt) return;
    shownAt = line; rect = n; tell({ t: "game" });
    if (alive(over) && !over.isVisible()) { over.showInactive(); over.setContentProtection(true); over.setAlwaysOnTop(true, "screen-saver"); }
    aim().catch((e) => { bad("aim: " + (e && e.message)); setTimeout(() => { shownAt = ""; }, 2500); });
  }
  function start(sender, c) {
    stop("restart"); owner = sender; cfg = c; dispId = 0; shownAt = "";
    eye = page("__scan", { width: 300, height: 200 });
    // Windows slows hidden windows down, more so while the game keeps the processor busy: the reader gets a normal turn while it works, and only it
    const mine = eye, wake = () => { if (!alive(mine)) { clearInterval(tick); return; } try { const p = mine.webContents.getOSProcessId(); if (p) os.setPriority(p, os.constants.priority.PRIORITY_ABOVE_NORMAL); } catch { /* not allowed: slower, still works */ } }, tick = setInterval(wake, 4000);
    eye.webContents.once("did-finish-load", wake);
    eye.webContents.on("render-process-gone", (_e, d) => { log("scan reader gone", JSON.stringify(d)); stop("crash"); });
    if (HIDES) {
      over = page("__scan-over", { width: 400, height: 300, transparent: true, hasShadow: false, resizable: false, alwaysOnTop: true });
      over.setContentProtection(true); // the checks never appear in the picture the reader looks at
      over.setIgnoreMouseEvents(true); over.setAlwaysOnTop(true, "screen-saver"); over.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    }
    const my = seq;
    const ps1 = path.join(app.getPath("userData"), "scan-window.ps1"); // PowerShell can't read inside the app's package
    fs.writeFileSync(ps1, fs.readFileSync(path.join(__dirname, "scan-window.ps1")));
    ps = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", ps1], { stdio: ["ignore", "pipe", "ignore"], windowsHide: true });
    ps.on("error", (e) => { log("scan powershell", e.message); if (my === seq) { tell({ t: "error", why: "window" }); stop("window"); } });
    ps.on("exit", () => { if (my === seq && cfg) { tell({ t: "error", why: "window" }); stop("window"); } });
    let buf = ""; ps.stdout.on("data", (d) => { buf += d; const L = buf.split(/\r?\n/); buf = L.pop(); for (const l of L) if (l.trim() && my === seq) placed(l.trim()); });
    owner.once("destroyed", () => stop("closed"));
    log("scan started, checks over the game:", HIDES);
  }
  const fromPage = (e) => [getWin(), getOverlay()].some((x) => alive(x) && e.sender === x.webContents);
  ipcMain.handle("scan-start", (e, c) => {
    if (!WIN) return { ok: false, why: "windows" };
    if (!fromPage(e) || !c || !/^scan-[a-f0-9]{8}\.js$/.test(c.js) || !/^journal\/[a-f0-9]{8}\/$/.test(c.lib) || !Array.isArray(c.done)) return { ok: false, why: "bad" };
    start(e.sender, { js: c.js, lib: c.lib, done: c.done.filter((x) => typeof x === "string" && x.length < 14).slice(0, 5000) });
    return { ok: true, checks: HIDES };
  });
  ipcMain.handle("scan-stop", (e) => { if (fromPage(e)) stop("user"); });
  ipcMain.on("scan-ready", (e) => { // the hidden window loaded: it gets what to do
    if (alive(eye) && e.sender === eye.webContents && cfg) { eye.webContents.send("scan-cfg", cfg); dispId = 0; aim().catch(() => { /* told by the next move */ }); }
  });
  ipcMain.on("scan-msg", (e, m) => {
    if (!alive(eye) || e.sender !== eye.webContents || !m || typeof m !== "object") return;
    if (m.t === "log") { log("scan", String(m.msg).slice(0, 300)); return; }
    if (m.t === "error" && m.why === "screen") { bad(String(m.msg).slice(0, 160)); return; }
    if (m.t === "error") log("scan error", m.why, m.msg);
    if (m.t === "seeing") { const ov = getOverlay(); if (alive(ov) && owner === ov.webContents && ov.isVisible()) ov.hide(); } // the app's own overlay would cover the game
    tell(m);
  });
  // plan B when Windows refuses the live picture: one still picture of the screen at a time
  ipcMain.handle("scan-snap", async (e) => {
    if (!alive(eye) || e.sender !== eye.webContents || !cfg || !rect) return null;
    const d = screen.getDisplayMatching(screen.screenToDipRect(null, { x: rect[0], y: rect[1], width: rect[2], height: rect[3] })), full = screen.dipToScreenRect(null, d.bounds);
    const s = pick(await desktopCapturer.getSources({ types: ["screen"], thumbnailSize: { width: full.width, height: full.height } }), d);
    return s && !s.thumbnail.isEmpty() ? s.thumbnail.toJPEG(95) : null;
  });
  ipcMain.on("scan-marks", (e, m) => { if (alive(eye) && e.sender === eye.webContents && alive(over)) over.webContents.send("scan-marks", m); });
  return { stop };
};
