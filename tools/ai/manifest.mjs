// Writes the Ancient Adventurer manifest (public/ai/manifest.json) from the files the "AI files" workflow prepared:
//   model/model.gguf and rt/<win|linux>-<vulkan|cpu>/*  →  /ai/files/<version>/…
// usage: node tools/ai/manifest.mjs <version> "<model name>"
import fs from "fs";
import path from "path";
import crypto from "crypto";

const [ver, name] = process.argv.slice(2);
const sha = (p) => new Promise((res, rej) => { const h = crypto.createHash("sha256"); fs.createReadStream(p).on("data", (b) => h.update(b)).on("end", () => res(h.digest("hex"))).on("error", rej); });
const file = async (p, key) => ({ url: `/ai/files/${ver}/${key}`, size: fs.statSync(p).size, sha256: await sha(p) });
const out = { version: ver, name, ctx: 8192, model: await file("model/model.gguf", "model.gguf"), runtime: {} };
for (const plat of ["win", "linux"]) {
  out.runtime[plat] = {};
  for (const v of ["vulkan", "cpu"]) {
    const dir = `rt/${plat}-${v}`;
    const files = [];
    for (const f of fs.readdirSync(dir).sort()) files.push({ path: f, ...(await file(path.join(dir, f), `${plat}-${v}/${f}`)) });
    out.runtime[plat][v] = { exe: plat === "win" ? "llama-server.exe" : "llama-server", files };
  }
}
process.stdout.write(JSON.stringify(out, null, 1) + "\n");
