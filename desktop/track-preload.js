// The see-through window over the minimap: only what it needs to talk to track.js.
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("TRACK", {
  on: (k, fn) => { if (["cfg", "frame", "away", "back"].includes(k)) ipcRenderer.on("track-" + k, (_e, d) => fn(d)); },
  ready: () => ipcRenderer.send("track-ready"),
  msg: (m) => ipcRenderer.send("track-msg", m),
});
