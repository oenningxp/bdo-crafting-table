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
  claude: { // Claudinho, with the player's own API key (kept in the main process, see claude.js)
    has: () => ipcRenderer.invoke("claude-has"),
    setKey: (k) => ipcRenderer.invoke("claude-key", k), // → {ok, saved, status}
    clear: () => ipcRenderer.invoke("claude-clear"),
    send: (id, body, beta) => ipcRenderer.invoke("claude-send", id, body, beta), // → {status, error} when the answer is over
    stop: (id) => ipcRenderer.invoke("claude-stop", id),
    on: (fn) => ipcRenderer.on("claude-ev", (_e, id, text) => fn(id, text)),
  },
  onNotice: (fn) => ipcRenderer.on("app-notice", (_e, kind, msg) => fn(kind, msg)),
});
