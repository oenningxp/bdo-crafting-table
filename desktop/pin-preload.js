// The pinned recipe's window: shows what the app's page sends (its look comes from the site, src/js/13i-pin.js)
// and tells the main process how big it became, so nothing is ever cut.
const { ipcRenderer } = require("electron");
let last = "";
function fit(maxH) {
  const p = document.getElementById("pin"); if (!p) return;
  p.className = ""; p.style.zoom = "";
  if (p.offsetHeight > maxH) p.className = "two";                                 // long recipes: two columns…
  if (p.offsetHeight > maxH) p.style.zoom = Math.max(0.5, maxH / p.offsetHeight); // …then smaller
  const r = p.getBoundingClientRect();
  ipcRenderer.send("pin-size", Math.ceil(r.width), Math.ceil(r.height));
}
ipcRenderer.on("pin-data", (_e, d, maxH) => {
  document.getElementById("css").textContent = d.css;
  document.getElementById("pin").innerHTML = d.html;
  document.querySelectorAll("#pin img").forEach((i) => i.addEventListener("error", () => { i.style.visibility = "hidden"; }));
  last = maxH; fit(maxH);
  document.fonts.ready.then(() => fit(last));
});
ipcRenderer.on("pin-edit", (_e, on, maxH) => { document.body.className = on ? "edit" : ""; if (document.getElementById("pin").firstChild) fit(maxH); });
addEventListener("click", (e) => { if (e.target.closest && e.target.closest("[data-unpin]")) ipcRenderer.send("pin-close"); });
