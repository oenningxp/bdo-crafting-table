// Windows keeps its own copy of app icons (taskbar, desktop, Start menu) and goes on showing the old one after an
// update. Once per app version, on the first start: point our own shortcuts at a new icon file (a new path is never
// in Windows' copy), then ask Windows to read all icons again. Nothing else on the computer is touched.
const fs = require("fs"), path = require("path"), { execFile } = require("child_process");

module.exports = function iconRefresh({ app, shell, log, platform = process.platform, env = process.env, exe = process.execPath, run = execFile }) {
  if (platform !== "win32" || !app.isPackaged) return;
  const data = app.getPath("userData"), mark = path.join(data, "icon-version"), ver = app.getVersion();
  try { if (fs.readFileSync(mark, "utf8") === ver) return; } catch { /* first time */ }
  let changed = 0;
  try {
    const ico = path.join(data, `icon-${ver}.ico`);
    fs.writeFileSync(ico, fs.readFileSync(path.join(__dirname, "build", "icon.ico")));
    const roam = env.APPDATA || app.getPath("appData"), links = [];
    const dirs = [app.getPath("desktop"), path.join(roam, "Microsoft", "Windows", "Start Menu", "Programs"),
      path.join(roam, "Microsoft", "Internet Explorer", "Quick Launch", "User Pinned", "TaskBar")];
    for (const d of dirs) { try { for (const f of fs.readdirSync(d)) if (/\.lnk$/i.test(f)) links.push(path.join(d, f)); } catch { /* no such folder */ } }
    let failed = 0;
    for (const l of links) {
      let s; try { s = shell.readShortcutLink(l); } catch { continue; }
      if (!s.target || path.win32.normalize(s.target).toLowerCase() !== path.win32.normalize(exe).toLowerCase()) continue; // only this app's shortcuts
      if (shell.writeShortcutLink(l, "update", { target: s.target, icon: ico, iconIndex: 0 })) changed++; else failed++;
    }
    if (!failed) for (const f of fs.readdirSync(data)) if (/^icon-[\d.]+\.ico$/.test(f) && f !== path.basename(ico)) { try { fs.rmSync(path.join(data, f)); } catch { /* in use */ } }
    fs.writeFileSync(mark, ver);
  } catch (e) { log("icon refresh", e.message); }
  const sys = path.join(env.SystemRoot || "C:\\Windows", "System32");
  const o = { windowsHide: true, timeout: 20000 };
  run(path.join(sys, "ie4uinit.exe"), ["-show"], o, (e) => {
    // SHCNE_ASSOCCHANGED: Explorer drops its icons and draws them again, without restarting
    const ps = "Add-Type -Namespace W -Name S -MemberDefinition '[DllImport(\"shell32.dll\")] public static extern void SHChangeNotify(int e, uint f, IntPtr a, IntPtr b);'; [W.S]::SHChangeNotify(0x08000000, 0x1000, [IntPtr]::Zero, [IntPtr]::Zero)";
    run(path.join(sys, "WindowsPowerShell", "v1.0", "powershell.exe"), ["-NoProfile", "-NonInteractive", "-Command", ps], o, (e2) => log("icons refreshed", ver, "shortcuts", changed, e ? e.message : "ok", e2 ? e2.message : "ok"));
  });
};
