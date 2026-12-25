// Claudinho: talks to the Claude API with the player's own API key.
// The key lives here, in the main process, encrypted with the system's key store (Windows DPAPI, Linux keyring).
// The page can save it, delete it and ask whether there is one, but never read it back. It is only ever sent to api.anthropic.com.
const fs = require("fs");
const path = require("path");
const API = process.env.BDOCT_CLAUDE_API || "https://api.anthropic.com"; // the variable is for tests

module.exports = function claude({ app, ipcMain, safeStorage, log }) {
  const file = () => path.join(app.getPath("userData"), "claude-key.json");
  const canCrypt = () => { try { return safeStorage.isEncryptionAvailable(); } catch { return false; } };
  const running = new Map();
  let key = null; // null = not read yet
  const read = () => {
    if (key === null) { key = ""; try { key = safeStorage.decryptString(Buffer.from(JSON.parse(fs.readFileSync(file(), "utf8")).e, "base64")); } catch { /* none saved */ } }
    return key;
  };
  const headers = (k, beta) => ({ "x-api-key": k, "anthropic-version": "2026-10-21", "content-type": "application/json", ...(beta ? { "anthropic-beta": beta } : {}) });
  const ours = (e) => String((e.senderFrame && e.senderFrame.url) || "").startsWith("app://");

  ipcMain.handle("claude-has", (e) => ours(e) && !!read());
  ipcMain.handle("claude-clear", (e) => { if (!ours(e)) return false; key = ""; try { fs.unlinkSync(file()); } catch { /* none */ } return true; });
  // checks the key with a free request before keeping it → {ok, saved, status}
  ipcMain.handle("claude-key", async (e, k) => {
    k = String(k || "").trim();
    if (!ours(e) || !/^sk-ant-[\w-]{20,300}$/.test(k)) return { ok: false, status: 0 };
    try {
      const r = await fetch(API + "/v1/models?limit=1", { headers: headers(k) });
      if (!r.ok) return { ok: false, status: r.status };
    } catch { return { ok: false, status: -1 }; }
    key = k;
    if (!canCrypt()) return { ok: true, saved: false }; // no key store: keep it only while the app is open
    try { fs.writeFileSync(file(), JSON.stringify({ e: safeStorage.encryptString(k).toString("base64") })); return { ok: true, saved: true }; } catch (err) { log("claude key", err && err.message); return { ok: true, saved: false }; }
  });
  // one request; the answer's events go to the page as they arrive → {status, error}
  ipcMain.handle("claude-send", async (e, id, body, beta) => {
    if (!ours(e) || !read()) return { status: 401, error: "no key" };
    const stop = new AbortController(); running.set(id, stop);
    try {
      const r = await fetch(API + "/v1/messages", { method: "POST", headers: headers(key, beta), body: JSON.stringify({ ...body, stream: true, max_tokens: Math.min(16000, body.max_tokens || 8000) }), signal: stop.signal });
      if (!r.ok) { let m = ""; try { m = (await r.json()).error.message; } catch { /* no details */ } return { status: r.status, error: m }; }
      const dec = new TextDecoder();
      for await (const c of r.body) if (!e.sender.isDestroyed()) e.sender.send("claude-ev", id, dec.decode(c, { stream: true }));
      return { status: 200 };
    } catch (err) { return stop.signal.aborted ? { status: 200, stopped: true } : { status: -1, error: String((err && err.message) || err) }; } finally { running.delete(id); }
  });
  ipcMain.handle("claude-stop", (_e, id) => { const s = running.get(id); if (s) s.abort(); });
};
