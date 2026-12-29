// A recipe pinned over the game: a small window that never takes the keyboard, and takes the mouse only while the overlay is open (its ×).
// The page that pins it (main window or overlay) sends the content; this file only places the window.
const POS = ["tl", "t", "tr", "l", "r", "bl", "b", "br"], GAP = 12;
module.exports = ({ BrowserWindow, screen, ipcMain, path, getWin, getOverlay, getPos, log }) => {
  let w = null, ready = false, cur = null, shown = false, size = [210, 250], displayId = 0;
  const state = () => (cur ? { k: cur.k, q: cur.q, shown } : null);
  const tell = () => { for (const x of [getWin(), getOverlay()]) if (x && !x.isDestroyed()) x.webContents.send("pin-state", state()); };
  const area = () => (screen.getAllDisplays().find((d) => d.id === displayId) || screen.getPrimaryDisplay()).workArea;
  function place() {
    if (!w || w.isDestroyed()) return;
    const a = area(), p = POS.includes(getPos()) ? getPos() : "r", [W, H] = size;
    const x = p.includes("l") ? a.x + GAP : p.includes("r") ? a.x + a.width - W - GAP : a.x + Math.round((a.width - W) / 2);
    const y = p[0] === "t" ? a.y + GAP : p[0] === "b" ? a.y + a.height - H - GAP : a.y + Math.round((a.height - H) / 2);
    w.setBounds({ x, y, width: W, height: H });
  }
  // overlay open: the × shows and can be clicked; closed: clicks go straight to the game
  const canEdit = () => { const o = getOverlay(); return !!(o && !o.isDestroyed() && o.isVisible()); };
  function edit() { if (!w || w.isDestroyed()) return; const on = canEdit(); w.setIgnoreMouseEvents(!on); if (ready) w.webContents.send("pin-edit", on, area().height - GAP * 2); }
  const push = () => { if (w && cur && ready) w.webContents.send("pin-data", cur, area().height - GAP * 2); };
  function make() {
    ready = false;
    w = new BrowserWindow({
      width: size[0], height: size[1], frame: false, show: false, skipTaskbar: true, resizable: false, focusable: false, hasShadow: false, alwaysOnTop: true,
      backgroundColor: "#15181f", title: "BDO Crafting Table — Pinned recipe",
      webPreferences: { preload: path.join(__dirname, "pin-preload.js"), contextIsolation: true, sandbox: true },
    });
    w.setAlwaysOnTop(true, "screen-saver");
    w.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    w.setIgnoreMouseEvents(true); // clicks go straight to the game
    w.setOpacity(0.92);
    w.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    w.webContents.on("will-navigate", (e) => e.preventDefault());
    w.webContents.on("did-finish-load", () => { ready = true; push(); edit(); });
    w.on("closed", () => { w = null; if (cur) { cur = null; shown = false; tell(); } });
    w.loadURL("app://bdoct/__pin");
  }
  function clear() { cur = null; shown = false; const x = w; w = null; if (x && !x.isDestroyed()) x.destroy(); tell(); }
  function toggle() { if (!cur || !w) return; shown = !shown; if (shown) { place(); w.showInactive(); edit(); } else w.hide(); tell(); }
  const from = (e) => [getWin(), getOverlay()].some((x) => x && !x.isDestroyed() && e.sender === x.webContents);
  ipcMain.handle("pin-get", state);
  ipcMain.handle("pin-set", (e, d) => {
    if (!from(e)) return null;
    if (!d) { clear(); return null; }
    if (typeof d.html !== "string" || typeof d.css !== "string" || d.html.length + d.css.length > 200000) return state();
    if (!cur || cur.k !== String(d.k)) { // on the screen where the player pinned it
      const ov = getOverlay(); displayId = ov && e.sender === ov.webContents ? screen.getDisplayMatching(ov.getBounds()).id : screen.getPrimaryDisplay().id;
      shown = true;
    }
    cur = { k: String(d.k), q: +d.q || 1, html: d.html, css: d.css };
    if (!w) make(); else push();
    tell(); return state();
  });
  ipcMain.on("pin-size", (e, W, H) => {
    if (!w || e.sender !== w.webContents || !(W > 0 && H > 0)) return;
    size = [Math.min(W, 1200), Math.min(H, area().height)]; place();
    if (shown && !w.isVisible()) { w.showInactive(); place(); }
  });
  ipcMain.on("pin-close", (e) => { if (w && e.sender === w.webContents) clear(); });
  const watch = () => { push(); place(); };
  screen.on("display-metrics-changed", watch); screen.on("display-removed", watch);
  log("pin ready");
  return { POS, place, toggle, clear, edit };
};
