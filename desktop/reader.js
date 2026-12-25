// The floating reader: the official Black Desert pages (events, patch notes, Central Market, coupons, profile) open inside the app window.
// The page draws the frame (src/js/13e-reader.js) and says where the content goes; the site itself runs here in its own view,
// with its own cookies, no access to the app and no permissions. The app never reads what is typed there; the frame shows the
// real address. Links that leave the official site and its login open in the normal browser.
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

module.exports = function reader({ ipcMain, WebContentsView, shell, session, getWin, log }) {
  let view = null, rect = null;
  const outside = (u) => { if (/^https?:\/\//.test(u)) shell.openExternal(u); };
  const send = (m) => { const w = getWin(); if (w && !w.isDestroyed()) w.webContents.send("reader", m); };
  const place = () => { const w = getWin(); if (!view || !w || !rect) return; const z = w.webContents.getZoomFactor(); view.setBounds({ x: Math.round(rect.x * z), y: Math.round(rect.y * z), width: Math.round(rect.w * z), height: Math.round(rect.h * z) }); };
  const close = () => { if (!view) return; const v = view, w = getWin(); view = null; try { if (w && !w.isDestroyed()) w.contentView.removeChildView(v); v.webContents.close(); } catch (e) { log("reader close", e.message); } };
  const state = (more) => { if (!view) return; const c = view.webContents; send({ url: c.getURL(), title: c.getTitle(), loading: c.isLoadingMainFrame(), back: c.navigationHistory.canGoBack(), ...more }); };
  let ses = null;
  const getSes = () => {
    if (ses) return ses; ses = session.fromPartition("persist:reader");
    ses.setUserAgent(ses.getUserAgent().replace(/ (Electron|bdo[\w-]*|BDO[\w -]*)\/\S+/g, ""));
    ses.setPermissionRequestHandler((_c, _p, cb) => cb(false)); ses.setPermissionCheckHandler(() => false);
    ses.on("will-download", (e, item) => { e.preventDefault(); outside(item.getURL()); });
    return ses;
  };
  const mine = (e) => { const w = getWin(); return w && e.sender === w.webContents; };

  ipcMain.handle("reader-open", (e, url, r, code) => {
    if (!mine(e) || !START(url)) return false;
    close(); rect = r; let fill = /^[\w-]{4,40}$/.test(code || "") ? code : "";
    view = new WebContentsView({ webPreferences: { session: getSes(), sandbox: true, contextIsolation: true, nodeIntegration: false } });
    const v = view, c = v.webContents;
    v.setBackgroundColor("#ffffff"); v.setVisible(false); getWin().contentView.addChildView(v); place();
    c.setWindowOpenHandler(({ url: u }) => { if (OK(u)) c.loadURL(u); else outside(u); return { action: "deny" }; });
    const guard = (ev, u) => { if (!OK(u)) { ev.preventDefault(); outside(u); } };
    c.on("will-navigate", guard); c.on("will-redirect", (ev, u, _in, main) => { if (main) guard(ev, u); });
    c.on("before-input-event", (ev, i) => { if (i.type !== "keyDown") return; if (i.key === "Escape") { ev.preventDefault(); send({ close: true }); } else if (i.alt && i.key === "ArrowLeft") { ev.preventDefault(); if (c.navigationHistory.canGoBack()) c.navigationHistory.goBack(); } });
    c.on("dom-ready", () => { if (view === v) { v.setVisible(true); c.focus(); state(); } });
    // the coupon to redeem goes in the box of the coupon page (after the login, when there is one); the player presses "Use"
    // as soon as the box exists: the page keeps loading other things for a long time, and its own scripts may empty the box while they start.
    // (mainFrame: webContents.executeJavaScript waits for the whole page to stop loading)
    c.on("dom-ready", () => { if (fill && COUPON(c.getURL())) c.mainFrame.executeJavaScript(`(${FILL})(${JSON.stringify(fill)})`).then((ok) => { if (ok) fill = ""; }, () => { /* the page changed (login): next time */ }); });
    c.on("did-start-loading", () => view === v && state()); c.on("did-stop-loading", () => view === v && state()); c.on("page-title-updated", () => view === v && state()); c.on("did-navigate-in-page", () => view === v && state());
    c.on("did-fail-load", (_e, code, desc, _u, main) => { if (main && code !== -3 && view === v) { v.setVisible(false); state({ error: desc || String(code), loading: false }); } });
    c.loadURL(url).catch(() => { /* told by did-fail-load */ });
    return true;
  });
  ipcMain.handle("reader-place", (e, r) => { if (mine(e)) { rect = r; place(); } });
  ipcMain.handle("reader-do", async (e, cmd) => {
    if (!mine(e)) return; if (cmd === "close") return close(); if (!view) return; const c = view.webContents;
    if (cmd === "back" && c.navigationHistory.canGoBack()) c.navigationHistory.goBack(); else if (cmd === "reload") c.reload(); else if (cmd === "forget") { await getSes().clearStorageData(); if (view && view.webContents === c) c.reload(); } else if (cmd === "browser") { outside(c.getURL()); }
  });
  return { close };
};
