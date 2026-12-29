// Reading of event buffs (worker/buffs.js) on the layouts of real event pages: node tests/buffs.mjs
import { read, endOf, lines } from "../worker/buffs.js";
let bad = 0; const ok = (n, x, i) => { if (!x) bad++; console.log((x ? "ok    " : "FAIL  ") + n + (x ? "" : " " + JSON.stringify(i))); };
const item = ["Grim Reaper's Loot Week 1", "Tracking Period: Dec 27, 2026 (Sun) 00:00 (UTC) - Jan 9, 2027 (Sat) 23:59 (UTC)", "+[Event] Grim Reaper's Respite (Life)Effects ▾", "- -", "[Event] Grim Reaper's Respite (Life) Effects", "Duration: 1 hr · Cooldown: 1 hr", "Life Skill Mastery+50", "Life EXP+50%", "Weight Limit+200 LT", "Energy Recovery+5", "Movement Speed+5", "* Notes", "Life EXP+999%"];
let r = read(item, item[0]); ok("item box", r.out.length === 1 && r.out[0].min === 60 && JSON.stringify(r.out[0].e) === '{"m":50,"exp":50,"lt":200}' && r.miss.length === 1, r);
ok("end with a time", endOf(item) === Date.UTC(2027, 0, 9, 23, 59));
const hot = ["BOOST UP! Calpheon Ball Hot Time", "Dec 17, 2026 (Thu) after maintenance - Dec 31, 2026 (Thu) before maintenance", "Combat EXP", "+300%", "Skill EXP", "+300%", "+100%", "Life EXP (Excl. Trading)", "+50%", "Mount EXP", "+100%", "Item Drop Rate", "✦ The ongoing", "* Notes"];
r = read(hot, hot[0]); ok("hot time", r.out.length === 1 && r.out[0].e.exp === 100 && r.out[0].e.nt === 1 && r.out[0].hot, r); ok("end before maintenance", endOf(hot) === Date.UTC(2026, 11, 31, 6));
r = read(hot.filter((_l, i) => i !== 4), hot[0]); ok("hot time with a name missing is not guessed", !r.out.length && r.miss.length === 1, r);
r = read(["[Event] Odd Tea Effects", "Life EXP +50%", "[Event] Big Tea Effects", "Duration: 30 min", "Life EXP +5000%"], "x"); ok("no duration or absurd amounts: left out", !r.out.length, r);
ok("lines", JSON.stringify(lines("<script>x</script><p>a &amp; b<br>c</p><td><b>Life</b> EXP</td>")) === '["a & b","c","Life EXP"]');
console.log(bad ? bad + " failed" : "buffs: all good"); process.exit(bad ? 1 : 0);
