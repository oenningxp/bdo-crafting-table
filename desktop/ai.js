// Ancient Adventurer — the local AI of the desktop app.
// Nothing ships with the app: on the user's OK it downloads, from the site's server (bdocraft.com/ai/…),
//   - a llama.cpp server for this system (GPU build "vulkan", with a plain CPU build as the fallback)
//   - the language model (one .gguf file, ~2.5 GB)
// listed in /ai/manifest.json (written by the "AI files" GitHub workflow), into <userData>/ai.
// It then runs the server on 127.0.0.1 only and passes the page's chat requests to it. The page does the
// thinking around it (tools that read the app's own data, the check that nothing was made up).
const fs = require("fs");
const fsp = fs.promises;
const path = require("path");
const crypto = require("crypto");
const net = require("net");
const { spawn } = require("child_process");

module.exports = function setupAI({ app, ipcMain, getWin, SERVER, log }) {
  const DIR = path.join(app.getPath("userData"), "ai");
  const PLAT = process.platform === "win32" ? "win" : process.platform === "linux" ? "linux" : null;
  const STATE = path.join(DIR, "state.json");
  let manifest = null, manifestAt = 0, job = null, srv = null, port = 0, starting = null, idleT = null, variant = null;

  const send = (ch, x) => { const w = getWin(); if (w && !w.isDestroyed()) w.webContents.send(ch, x); };
  const readState = () => { try { return JSON.parse(fs.readFileSync(STATE, "utf8")); } catch { return {}; } };
  const writeState = (s) => { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(STATE, JSON.stringify(s)); };
  const abs = (u) => (/^https:\/\//.test(u) ? u : SERVER + (u.startsWith("/") ? u : "/" + u));
  const safeRel = (p) => { const n = path.normalize(p); if (n.startsWith("..") || path.isAbsolute(n)) throw new Error("bad path"); return n; };

  async function getManifest(force) {
    if (manifest && !force && Date.now() - manifestAt < 10 * 60e3) return manifest;
    try {
      const r = await fetch(SERVER + "/ai/manifest.json?t=" + Date.now(), { cache: "no-store" });
      if (r.ok) { manifest = await r.json(); manifestAt = Date.now(); }
    } catch (e) { log("ai manifest", e && e.message); }
    // offline: the copy saved with the last download keeps the assistant working
    if (!manifest) { const st = readState(); if (st.manifest) manifest = st.manifest; }
    return manifest;
  }
  // the files this system needs: the model + one runtime build
  function plan(m, v) {
    const rt = m && m.runtime && m.runtime[PLAT] && m.runtime[PLAT][v];
    if (!m || !m.model || !rt) return null;
    return { exe: rt.exe, files: [{ path: "model.gguf", ...m.model }, ...rt.files.map((f) => ({ ...f, path: path.join("rt-" + v, safeRel(f.path)) }))] };
  }
  const sizeOf = (p) => { try { return fs.statSync(p).size; } catch { return -1; } };
  function installed(m, v) {
    const st = readState(), pl = plan(m, v);
    if (!pl) return false;
    return pl.files.every((f) => st.ok && st.ok[f.path] === f.sha256 && sizeOf(path.join(DIR, f.path)) === f.size);
  }
  async function status() {
    const m = await getManifest();
    const st = readState();
    const v = st.variant || "vulkan";
    const have = m ? installed(m, v) || installed(m, "cpu") : !!st.model;
    const need = m && plan(m, "vulkan");
    return {
      platform: PLAT, available: !!(m && need), installed: !!have,
      size: need ? need.files.reduce((s, f) => s + f.size, 0) : 0,
      model: m && m.name, version: m && m.version, installedVersion: st.version || null,
      update: !!(m && st.version && st.version !== m.version),
      downloading: job ? { done: job.done, total: job.total } : null, running: !!srv,
    };
  }

  // ---- download (resumable: a ".part" file continues with a Range request; every file is checked by SHA-256)
  async function hashFile(p, h) {
    await new Promise((res, rej) => fs.createReadStream(p).on("data", (b) => h.update(b)).on("end", res).on("error", rej));
  }
  async function fetchFile(f, onBytes, signal) {
    const dest = path.join(DIR, f.path), part = dest + ".part";
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    if (sizeOf(dest) === f.size) {
      const h = crypto.createHash("sha256"); await hashFile(dest, h);
      if (h.digest("hex") === f.sha256) { onBytes(f.size); return; }
      await fsp.rm(dest, { force: true });
    }
    let have = Math.max(0, sizeOf(part));
    if (have > f.size) { await fsp.rm(part, { force: true }); have = 0; }
    let h = crypto.createHash("sha256");
    if (have) await hashFile(part, h);
    onBytes(have);
    if (have < f.size) {
      const r = await fetch(abs(f.url), { headers: have ? { range: `bytes=${have}-` } : {}, signal });
      if (!(r.ok || r.status === 206)) throw new Error("download failed (" + r.status + ")");
      if (have && r.status !== 206) { have = 0; h = crypto.createHash("sha256"); onBytes(0); } // server ignored the range: start over
      const out = fs.createWriteStream(part, { flags: have ? "a" : "w" });
      try {
        const rd = r.body.getReader();
        for (;;) {
          const { done, value } = await rd.read();
          if (done) break;
          h.update(value);
          if (!out.write(value)) await new Promise((res) => out.once("drain", res));
          onBytes(value.length, true);
        }
      } finally { await new Promise((res) => out.end(res)); }
    }
    if (sizeOf(part) !== f.size) throw new Error("incomplete download");
    if (h.digest("hex") !== f.sha256) { await fsp.rm(part, { force: true }); throw new Error("the file arrived damaged — try again"); }
    await fsp.rename(part, dest);
    if (PLAT === "linux" && /(^|\/)llama-server$/.test(f.path)) await fsp.chmod(dest, 0o755);
  }
  async function download(v) {
    if (job) return { ok: false, error: "already downloading" };
    const m = await getManifest(true), pl = plan(m, v);
    if (!pl) return { ok: false, error: "The assistant isn't available for this system yet." };
    const ac = new AbortController();
    job = { done: 0, total: pl.files.reduce((s, f) => s + f.size, 0), ac, t0: Date.now(), base: 0 };
    let last = 0;
    const tick = (n, add) => {
      if (add) job.done += n; else { job.done = job.base + n; }
      const now = Date.now();
      if (now - last > 250) { last = now; send("ai-progress", { done: job.done, total: job.total, bps: job.done / Math.max(1, (now - job.t0) / 1000) }); }
    };
    try {
      for (const f of pl.files) {
        job.base = job.done;
        await fetchFile(f, (n, add) => tick(n, add), ac.signal);
        job.done = job.base + f.size;
        const st = readState(); st.ok = st.ok || {}; st.ok[f.path] = f.sha256; writeState(st);
      }
      const st = readState(); st.variant = v; st.version = m.version; st.model = m.name; st.manifest = m; writeState(st);
      send("ai-progress", { done: job.total, total: job.total, finished: true });
      return { ok: true };
    } catch (e) {
      const cancelled = ac.signal.aborted;
      send("ai-progress", { error: cancelled ? "cancelled" : (e && e.message) || "download failed" });
      return { ok: false, error: cancelled ? "cancelled" : (e && e.message) };
    } finally { job = null; }
  }

  // ---- the server: 127.0.0.1 only, a free port, stopped after 15 idle minutes and when the app quits
  const freePort = () => new Promise((res, rej) => { const s = net.createServer(); s.unref(); s.on("error", rej); s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => res(p)); }); });
  function stop() { if (srv) { try { srv.kill(); } catch { /* gone */ } srv = null; } }
  function touch() { clearTimeout(idleT); idleT = setTimeout(stop, 15 * 60e3); }
  async function launch(v) {
    const m = await getManifest(), pl = plan(m, v);
    if (!pl || !installed(m, v)) throw new Error("not installed");
    const dir = path.join(DIR, "rt-" + v), exe = path.join(dir, pl.exe);
    port = await freePort();
    const env = { ...process.env };
    if (PLAT === "linux") env.LD_LIBRARY_PATH = dir + (env.LD_LIBRARY_PATH ? ":" + env.LD_LIBRARY_PATH : "");
    const args = ["-m", path.join(DIR, "model.gguf"), "--host", "127.0.0.1", "--port", String(port), "--jinja",
      "-c", String((m && m.ctx) || 8192), "-ngl", v === "cpu" ? "0" : "99", "--no-webui"];
    log("ai start", v, port);
    const p = spawn(exe, args, { cwd: dir, env, windowsHide: true, stdio: ["ignore", "ignore", "pipe"] });
    let errTail = "";
    p.stderr.on("data", (b) => { errTail = (errTail + b).slice(-2000); });
    let dead = false;
    p.on("exit", (c) => { dead = true; if (srv === p) srv = null; log("ai exit", c, errTail.slice(-300)); });
    srv = p;
    for (let i = 0; i < 240; i++) { // up to 2 minutes for the model to load
      if (dead) throw new Error("server stopped");
      try { const r = await fetch(`http://127.0.0.1:${port}/health`); if (r.ok) { variant = v; return; } } catch { /* still loading */ }
      await new Promise((res) => setTimeout(res, 500));
    }
    stop(); throw new Error("the model took too long to start");
  }
  async function ensure() {
    if (srv) { touch(); return; }
    if (starting) return starting;
    starting = (async () => {
      const m = await getManifest(), st = readState();
      const first = installed(m, st.variant || "vulkan") ? st.variant || "vulkan" : "cpu";
      try { await launch(first); }
      catch (e) {
        if (first !== "vulkan") throw e;
        // no usable GPU driver: get the small CPU build and run on the processor
        log("ai vulkan failed, trying cpu", e && e.message);
        send("ai-progress", { note: "cpu" });
        if (!installed(m, "cpu")) { const r = await download("cpu"); if (!r.ok) throw new Error(r.error); }
        await launch("cpu");
        const s2 = readState(); s2.variant = "cpu"; writeState(s2);
      }
      touch();
    })().finally(() => { starting = null; });
    return starting;
  }
  async function chat(body) {
    await ensure();
    touch();
    const r = await fetch(`http://127.0.0.1:${port}/v1/chat/completions`, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...body, stream: false }) });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j) throw new Error((j && j.error && (j.error.message || j.error)) || "the assistant failed (" + r.status + ")");
    return j;
  }

  ipcMain.handle("ai-status", () => status());
  ipcMain.handle("ai-download", async () => { const st = readState(); return download(st.variant === "cpu" ? "cpu" : "vulkan"); });
  ipcMain.handle("ai-cancel", () => { if (job) job.ac.abort(); return true; });
  ipcMain.handle("ai-remove", async () => { stop(); if (job) job.ac.abort(); await fsp.rm(DIR, { recursive: true, force: true }); return status(); });
  ipcMain.handle("ai-chat", async (_e, body) => { try { return { ok: true, data: await chat(body) }; } catch (e) { return { ok: false, error: (e && e.message) || String(e) }; } });
  app.on("will-quit", stop);
};
