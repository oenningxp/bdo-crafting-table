// Every icon of the site and the desktop app, from assets-src/icon/*.svg:  python3 tools/make_icons.py && node tools/make_icons.mjs
import fs from "fs"; import { execFileSync } from "child_process"; import { fileURLToPath } from "url";
const R = fileURLToPath(new URL("..", import.meta.url)), T = "/tmp/icons-build"; fs.rmSync(T, { recursive: true, force: true }); fs.mkdirSync(T);
const { chromium } = await import(process.env.PW || "/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright/index.mjs");
const b = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome" });
const svg = (n) => fs.readFileSync(`${R}assets-src/icon/${n}.svg`, "utf8"), font = fs.readFileSync(`${R}public/fonts/FiraSans-SemiBold.woff`).toString("base64");
const FF = `@font-face{font-family:F;src:url(data:font/woff;base64,${font})}`;
async function shot(html, w, h, out, clear) { const p = await b.newPage({ viewport: { width: w, height: h } }); await p.setContent(`<style>${FF}body{margin:0;overflow:hidden}svg{display:block}</style>${html}`); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: out, omitBackground: !!clear }); await p.close(); }
const icon = (n, s, out) => shot(svg(n).replace("<svg ", `<svg width="${s}" height="${s}" `), s, s, out, true);
for (const s of [16, 20, 24, 32, 40, 48, 64, 128, 256]) await icon(s <= 40 ? "icon-small" : "icon", s, `${T}/${s}.png`);
await icon("icon", 512, `${R}desktop/build/icon.png`); await icon("icon", 128, `${R}public/logo-mark.png`); await icon("icon", 64, `${R}public/favicon-64.png`);
for (const [s, f] of [[180, "apple-touch-icon"], [192, "icon-192"], [512, "icon-512"]]) await icon("icon-tile", s, `${R}public/${f}.png`);
const im = (s) => svg("icon").replace("<svg ", `<svg width="${s}" height="${s}" `);
await shot(`<div style="width:164px;height:314px;box-sizing:border-box;background:radial-gradient(200px 190px at 50% 28%,#2b303b,#12141a);border:1px solid #6d5a34;font-family:F;text-align:center;color:#e9ecf2"><div style="margin:34px auto 0;width:116px">${im(116)}</div><div style="font-size:24px;color:#e8c983;margin-top:16px;line-height:1.1">BDO</div><div style="font-size:17px;color:#e8c983">Crafting Table</div><div style="font-size:11px;line-height:1.6;color:#99a2b3;margin-top:14px">Recipes · Calculator<br>Gear · Life skills · Map</div><div style="font-size:11px;color:#d2ad5e;margin-top:16px">bdocraft.com</div></div>`, 164, 314, `${T}/side.png`);
await shot(`<div style="width:150px;height:57px;background:#fff;font-family:F;display:flex;align-items:center;justify-content:space-between;padding:0 6px;box-sizing:border-box;color:#6d4b1e;font-size:13px;line-height:1.2"><div>BDO<br>Crafting Table</div>${im(49)}</div>`, 150, 57, `${T}/head.png`);
// "Updating…" picture: the start-up window, 26 frames of 100 ms that loop without a jump
const c = await b.newContext({ viewport: { width: 420, height: 280 }, bypassCSP: true }), p = await c.newPage();
await p.goto(`file://${R}desktop/splash.html?mode=update&flat=1`); await p.addStyleTag({ content: `${FF}.box{font-family:F!important}.bar i{animation-duration:1.3s!important}` }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
for (let i = 0; i < 26; i++) { await p.evaluate((t) => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = t; }), i * 100); await p.screenshot({ path: `${T}/u${String(i).padStart(2, "0")}.png` }); }
await b.close();
execFileSync("python3", ["-c", `
from PIL import Image
T,R="${T}","${R}"
def ico(sizes,out):
    I=[Image.open(f"{T}/{s}.png").convert("RGBA") for s in sizes];I[-1].save(out,format="ICO",sizes=[(s,s) for s in sizes],append_images=I[:-1])
ico([16,20,24,32,40,48,64,128,256],R+"desktop/build/icon.ico");ico([16,32,48,64],R+"public/favicon.ico")
Image.open(T+"/side.png").convert("RGB").save(R+"desktop/build/installerSidebar.bmp");Image.open(T+"/head.png").convert("RGB").save(R+"desktop/build/installerHeader.bmp")
F=[Image.open(f"{T}/u{i:02d}.png").convert("RGB") for i in range(26)];S=Image.new("RGB",(1200,480));S.paste(F[0],(0,0));S.paste(F[8],(0,200));S.paste(Image.open(T+"/256.png").convert("RGB").resize((480,480)),(500,0))
P=S.quantize(250,dither=0)
F=[f.quantize(palette=P,dither=0) for f in F];F[0].save(R+"desktop/build/updating.gif",save_all=True,append_images=F[1:],duration=100,loop=0,optimize=True)
`]);
console.log("icons written");
