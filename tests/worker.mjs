// Unit tests for worker helpers (no Cloudflare runtime needed).
//   node tests/worker.mjs save   -> writes tests/worker-golden.json
//   node tests/worker.mjs        -> compares
import fs from "fs";
const src = fs.readFileSync(new URL("../worker/index.js", import.meta.url), "utf8")
  .replace(/import \{ DurableObject \} from "cloudflare:workers";/, "class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}")
  .replace(/import \{ SCHEMA \} from "\.\/schema\.js";/, "const SCHEMA = " + fs.readFileSync(new URL("../shared/schema.json", import.meta.url), "utf8") + ";")
  .replace(/import \{ news, NEWS_KEY, useEnv, keepOfficial \} from "\.\/news\.js";/, "const news = () => null, NEWS_KEY = \"\", useEnv = () => {}, keepOfficial = async () => false;")
  .replace(/import \{ mcp \} from "\.\/mcp\.js";[^\n]*/, "const mcp = () => null;")
  .replace(/import \{ PushBase[^\n]*/, "const PushBase = (B) => B, rulesOf = () => ({});")
  .replace(/import \{ buffs \}[^\n]*/, "const buffs = () => null;")
  .replace(/import \{ chat[^\n]*/, "const chat = null, quotaErr = () => false, MODELS = {};")
  .replace(/export default/, "const __default =").replace(/export class/g, "class");
const mod = new Function(src + "\nreturn { parseGear, cleanSkills, same, parseCodex, parseJournal };")();
const fx = [
  { spec: "awak", eq: { main: [10001, 20, 0], awak: [10002, 25, 1], helmet: [10003, 5], bogus: [1, 1] }, jr: ["igor2", "x"], crs: [1, 2], ls: [766001, 0], lv: 66, ap: 401, dp: 483, sap: { edania: [2135, 2207] } },
  { life: { act: "cooking", sets: { cooking: { eq: { armor: [100001509, 5], main: [5, 99] }, cr: [1, 2], ls: [1, 2, 3, 4, 5], cons: [9359, 9359], gb: ["guru", "BAD!"] }, nope: {} }, pct: { cooking: 28.5 } } },
  "not json", null, { eq: "x", ap: -5, dp: 1e9 },
];
const cx = { t: { "upgraded-compass": { o: { 44277: 1, dine: 2.9, "<b>": 1, 44278: -1 }, c: { 8010: 640 }, d: "2026-12-27", m: 5 }, "BAD KEY": { o: {} }, x: 1, "star-of-nostos": { d: "nope", m: "x" } } };
const jx = { d: { 748: [1, 2, 2, -1, "x"], bad: [1], 749: [] }, m: 7 };
const out = { journals: [mod.parseJournal(JSON.stringify(jx)), mod.parseJournal("no"), mod.parseJournal(null)], codex: [mod.parseCodex(JSON.stringify(cx)), mod.parseCodex("no json"), mod.parseCodex(null)], gear: fx.map((g) => mod.parseGear(typeof g === "string" ? g : JSON.stringify(g))), skills: mod.cleanSkills({ cooking: 95, alchemy: "x", fake: 3, fishing: 999 }), same: [mod.same("abc", "abc"), mod.same("abc", "abd")] };
const file = new URL("worker-golden.json", import.meta.url);
if (process.argv[2] === "save") { fs.writeFileSync(file, JSON.stringify(out, null, 1)); console.log("saved"); }
else { const old = fs.readFileSync(file, "utf8"); const now = JSON.stringify(out, null, 1); console.log(old === now ? "worker: identical" : "worker: DIFFERENT\n" + now); process.exit(old === now ? 0 : 1); }
