// The two windows of the journal import: only what they need to talk to scan.js.
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("SCAN", {
  on: (k, fn) => { if (["cfg", "aim", "marks"].includes(k)) ipcRenderer.on("scan-" + k, (_e, d) => fn(d)); },
  snap: () => ipcRenderer.invoke("scan-snap"), // → a jpeg of the screen, or null
  ready: () => ipcRenderer.send("scan-ready"),
  msg: (m) => ipcRenderer.send("scan-msg", m),
  marks: (m) => ipcRenderer.send("scan-marks", m),
});
