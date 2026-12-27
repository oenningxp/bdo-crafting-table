// The floating reader: the official Black Desert pages (events, patch notes, Central Market, coupons, profile) open inside the app window or the overlay
// (each window has its own page; the login is the same).
// The page draws the frame (src/js/13e-reader.js) and says where the content goes; the site itself runs here in its own view,
// with its own cookies, no access to the app and no permissions. The app never reads what is typed there; the frame shows the
// real address. Links that leave the official site and its login open in the normal browser.
const fs = require("fs");
const path = require("path");
const host = (u) => { try { const x = new URL(u); return x.protocol === "https:" ? x : null; } catch { return null; } };
const START = (u) => { const x = host(u); return !!x && /(^|\.)playblackdesert\.com$/.test(x.hostname); };
// the Pearl Abyss login and the accounts it accepts
const LOGIN = (u) => { const x = host(u); return !!x && (x.hostname === "account.pearlabyss.com" || (x.hostname === "steamcommunity.com" && /^\/(openid|login)/.test(x.pathname)) || ["login.steampowered.com", "accounts.google.com", "login.live.com", "login.microsoftonline.com", "my.account.sony.com", "ca.account.sony.com"].includes(x.hostname)); };
const COUPON = (u) => { const x = host(u); return !!x && x.hostname === "payment.naeu.playblackdesert.com" && /\/shop\/coupon\/?$/i.test(x.pathname); };
// runs in the coupon page: types the code and keeps it there for a few seconds, until the player touches the box or the button
const FILL = `(code)=>new Promise((done)=>{let n=0,mine=false,seen=false;const stop=(e)=>{if(e.isTrusted)mine=true};addEventListener("keydown",stop,true);addEventListener("pointerdown",(e)=>{if(e.target.closest&&e.target.closest("#couponForm input,button,a"))stop(e)},true);
const t=setInterval(()=>{const i=document.querySelector("#couponCode,input[name=_couponCode]");if(mine||++n>40){clearInterval(t);done(seen||mine);return}
if(i&&!i.value){i.value=code;i.dispatchEvent(new Event("input",{bubbles:true}));i.dispatchEvent(new Event("change",{bubbles:true}));if(!seen){seen=true;i.scrollIntoView({block:"center"})}}},200)})`;
const OK = (u) => START(u) || LOGIN(u);

const KEEP = 30 * 864e5; // the official login is kept for 30 days without use
module.exports = function reader({ app, ipcMain, WebContentsView, shell, session, safeStorage, getWins, log }) {
  // The site's login cookies last "until the browser closes", so they would be gone every time the app closes. They are kept in a
  // file encrypted with the system's key store (never without one) and put back when the reader opens. "Forget login" deletes it.
  const keepFile = () => path.join(app.getPath("userData"), "reader-login.json");
  const canCrypt = () => { try { return safeStorage.isEncryptionAvailable(); } catch { return false; } };
  const login = new Map(); let saveT = null, ready = null;
  const ck = (c) => c.domain + "|" + c.path + "|" + c.name;
  const save = () => {
    clearTimeout(saveT); saveT = null;
    try {
      if (!login.size) return fs.rmSync(keepFile(), { force: true });
      if (canCrypt()) fs.writeFileSync(keepFile(), JSON.stringify({ t: Date.now(), e: safeStorage.encryptString(JSON.stringify([...login.values()])).toString("base64") }));
    } catch (e) { log("reader login", e.message); }
  };
  const restore = async () => {
    let L = []; try { const j = JSON.parse(fs.readFileSync(keepFile(), "utf8")); if (Date.now() - j.t < KEEP && canCrypt()) L = JSON.parse(safeStorage.decryptString(Buffer.from(j.e, "base64"))); else fs.rmSync(keepFile(), { force: true }); } catch { /* none saved */ }
    for (const c of L) await ses.cookies.set({ url: "https://" + c.domain.replace(/^\./, "") + (c.path || "/"), name: c.name, value: c.value, path: c.path, secure: c.secure, httpOnly: c.httpOnly, sameSite: c.sameSite, ...(c.hostOnly ? {} : { domain: c.domain }) }).catch(() => { /* one less */ });
  };
  app.on("before-quit", () => { if (saveT) save(); });
  const open = new Map(); // window → {w, view, rect}
  const outside = (u) => { if (/^https?:\/\//.test(u)) shell.openExternal(u); };
  const send = (o, m) => { if (!o.w.isDestroyed()) o.w.webContents.send("reader", m); };
  const place = ({ w, view, rect }) => { if (!rect || w.isDestroyed()) return; const z = w.webContents.getZoomFactor(); view.setBounds({ x: Math.round(rect.x * z), y: Math.round(rect.y * z), width: Math.round(rect.w * z), height: Math.round(rect.h * z) }); };
  const close = (w) => { const o = open.get(w); if (!o) return; open.delete(w); try { if (!w.isDestroyed()) w.contentView.removeChildView(o.view); o.view.webContents.close(); } catch (e) { log("reader close", e.message); } };
  const state = (o, more) => { if (open.get(o.w) !== o) return; const c = o.view.webContents; send(o, { url: c.getURL(), title: c.getTitle(), loading: c.isLoadingMainFrame(), back: c.navigationHistory.canGoBack(), ...more }); };
  let ses = null;
  const getSes = () => {
    if (ses) return ses; ses = session.fromPartition("persist:reader");
    ses.setUserAgent(ses.getUserAgent().replace(/ (Electron|bdo[\w-]*|BDO[\w -]*)\/\S+/g, ""));
    ses.setPermissionRequestHandler((_c, _p, cb) => cb(false)); ses.setPermissionCheckHandler(() => false);
    ses.cookies.on("changed", (_e, c, _why, removed) => {
      if (!/(^|\.)(playblackdesert|pearlabyss)\.com$/.test(c.domain)) return;
      if (removed || !c.session) { if (!login.delete(ck(c))) return; } else login.set(ck(c), { name: c.name, value: c.value, domain: c.domain, hostOnly: c.hostOnly, path: c.path, secure: c.secure, httpOnly: c.httpOnly, sameSite: c.sameSite });
      if (!saveT) saveT = setTimeout(save, 1000);
    });
    ready = restore();
    ses.on("will-download", (e, item) => { e.preventDefault(); outside(item.getURL()); });
    return ses;
  };
  const mine = (e) => getWins().find((w) => w && !w.isDestroyed() && e.sender === w.webContents);

  ipcMain.handle("reader-open", async (e, url, r, code) => {
    const w = mine(e); if (!w || !START(url)) return false;
    getSes(); await ready;
    close(w); let fill = /^[\w-]{4,40}$/.test(code || "") ? code : "";
    const v = new WebContentsView({ webPreferences: { session: getSes(), sandbox: true, contextIsolation: true, nodeIntegration: false } });
    const c = v.webContents, o = { w, view: v, rect: r }, on = () => open.get(w) === o; open.set(w, o);
    v.setBackgroundColor("#ffffff"); v.setVisible(false); w.contentView.addChildView(v); place(o);
    c.setWindowOpenHandler(({ url: u }) => { if (OK(u)) c.loadURL(u); else outside(u); return { action: "deny" }; });
    const guard = (ev, u) => { if (!OK(u)) { ev.preventDefault(); outside(u); } };
    c.on("will-navigate", guard); c.on("will-redirect", (ev, u, _in, main) => { if (main) guard(ev, u); });
    c.on("before-input-event", (ev, i) => { if (i.type !== "keyDown") return; if (i.key === "Escape") { ev.preventDefault(); send(o, { close: true }); } else if (i.alt && i.key === "ArrowLeft") { ev.preventDefault(); if (c.navigationHistory.canGoBack()) c.navigationHistory.goBack(); } });
    c.on("dom-ready", () => { if (on()) { v.setVisible(true); c.focus(); state(o); } });
    // the coupon to redeem goes in the box of the coupon page (after the login, when there is one); the player presses "Use"
    // as soon as the box exists: the page keeps loading other things for a long time, and its own scripts may empty the box while they start.
    // (mainFrame: webContents.executeJavaScript waits for the whole page to stop loading)
    c.on("dom-ready", () => { if (fill && COUPON(c.getURL())) c.mainFrame.executeJavaScript(`(${FILL})(${JSON.stringify(fill)})`).then((ok) => { if (ok) fill = ""; }, () => { /* the page changed (login): next time */ }); });
    c.on("did-start-loading", () => state(o)); c.on("did-stop-loading", () => state(o)); c.on("page-title-updated", () => state(o)); c.on("did-navigate-in-page", () => state(o));
    c.on("did-fail-load", (_e, code, desc, _u, main) => { if (main && code !== -3 && on()) { v.setVisible(false); state(o, { error: desc || String(code), loading: false }); } });
    c.loadURL(url).catch(() => { /* told by did-fail-load */ });
    return true;
  });
  ipcMain.handle("reader-place", (e, r) => { const o = open.get(mine(e)); if (o) { o.rect = r; place(o); } });
  ipcMain.handle("reader-do", async (e, cmd) => {
    const o = open.get(mine(e)); if (!o) return; if (cmd === "close") return close(o.w); const c = o.view.webContents;
    if (cmd === "back" && c.navigationHistory.canGoBack()) c.navigationHistory.goBack(); else if (cmd === "reload") c.reload(); else if (cmd === "forget") { await getSes().clearStorageData(); login.clear(); save(); if (open.get(o.w) === o) c.reload(); } else if (cmd === "browser") { outside(c.getURL()); }
  });
  return { close };
};
