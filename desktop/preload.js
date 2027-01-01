// Gives the page a small, safe bridge to the app (window.BDOCT_APP).
const { contextBridge, ipcRenderer } = require("electron");
const info = ipcRenderer.sendSync("app-info");
contextBridge.exposeInMainWorld("BDOCT_APP", {
  version: info.version,
  platform: info.platform || "windows",
  engine: "electron",
  server: info.server,
  open: (url) => ipcRenderer.invoke("open-external", url),
  win: (cmd) => ipcRenderer.invoke("win", cmd), // min | max | close | state | restart-update → resolves to "is maximized"
  onState: (fn) => ipcRenderer.on("win-state", (_e, max) => fn(max)),
  onUpdate: (fn) => ipcRenderer.on("update-ready", (_e, v) => fn(v)),
  onUpdateInfo: (fn) => ipcRenderer.on("update-info", (_e, info) => fn(info)), // {version, notes:[lines]} as soon as a new version is found
  checkUpdate: () => ipcRenderer.invoke("check-update"), // → {state: latest|downloading|ready|error, version}
  onProgress: (fn) => ipcRenderer.on("update-progress", (_e, pct) => fn(pct)),
  overlay: info.overlay || location.search.includes("overlay=1"),
  getSettings: () => ipcRenderer.invoke("get-settings"),
  gameRunning: () => ipcRenderer.invoke("game-running"), // → true while Black Desert is open
  notify: (title, body, tab) => ipcRenderer.invoke("notify", title, body, tab), // native notification → {ok, why}
  onOpenTab: (fn) => ipcRenderer.on("open-tab", (_e, t) => fn(t)),
  setSettings: (s) => ipcRenderer.invoke("set-settings", s), // → {settings, ok:{overlay:true,...}}
  onSiteUpdate: (fn) => ipcRenderer.on("site-update", (_e, t) => fn(t)),
  applySite: () => ipcRenderer.invoke("site-apply"), // downloads the newer site (if any) and reloads
  checkSite: () => ipcRenderer.invoke("site-check"),
  onOverlayShown: (fn) => ipcRenderer.on("overlay-shown", () => fn()),
  reader: { // official pages in a floating window over the app (reader.js)
    overlay: true, // works in the overlay too (1.15.1+)
    open: (url, rect, code) => ipcRenderer.invoke("reader-open", url, rect, code), // code: typed in the coupon page's box, never sent; → false when the address isn't an official page
    place: (rect) => ipcRenderer.invoke("reader-place", rect),
    do: (cmd) => ipcRenderer.invoke("reader-do", cmd), // back | reload | forget | browser | close
    on: (fn) => ipcRenderer.on("reader", (_e, m) => fn(m)),
  },
  pin: { // a recipe kept over the game in a small click-through window (pin.js)
    set: (d) => ipcRenderer.invoke("pin-set", d), // {k, q, html, css} or null → the state
    get: () => ipcRenderer.invoke("pin-get"), // → {k, q, shown} or null
    on: (fn) => ipcRenderer.on("pin-state", (_e, s) => fn(s)),
  },
  scan: { // journal import: reads the Adventure Log from the screen (scan.js, 1.16+, Windows)
    ok: info.platform === "windows",
    start: (c) => ipcRenderer.invoke("scan-start", c), // {js, lib, done:[ids]} → {ok, why, checks}
    stop: () => ipcRenderer.invoke("scan-stop"),
    on: (fn) => ipcRenderer.on("scan", (_e, m) => fn(m)),
  },
  track: { // dots over the game's minimap (track.js, 1.17+, Windows)
    ok: info.platform === "windows",
    get: () => ipcRenderer.invoke("track-get"), // → {on, items:[{k,n,c}], st, hidden, game:[w,h]}
    set: (c) => ipcRenderer.invoke("track-set", c), // {js, game, items:[{k,n,c,f:[file]}], boxes:{"1920x1080":[x,y,r]}} → {ok, why}; no items = stop
    hide: () => ipcRenderer.invoke("track-hide"), // shows or hides the dots
    shot: () => ipcRenderer.invoke("track-shot"), // waits for the game to be in front → {png, game} or null
    shotOff: () => ipcRenderer.invoke("track-shot-off"),
    on: (fn) => ipcRenderer.on("track-state", (_e, s) => fn(s)),
  },
  onNotice: (fn) => ipcRenderer.on("app-notice", (_e, kind, msg) => fn(kind, msg)),
});
