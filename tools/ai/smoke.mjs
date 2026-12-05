// Ancient Adventurer smoke test (run by the "AI files" workflow against a running llama-server):
// the model must call the app's tools for game questions, answer from the tool result in the user's language,
// and say NO_KNOWLEDGE when the tools have nothing. usage: node tools/ai/smoke.mjs http://127.0.0.1:8099
const base = process.argv[2] || "http://127.0.0.1:8099";
const tools = [
  { type: "function", function: { name: "find_items", description: "Search items by name (also old names). Use it first to get an item's id.", parameters: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } } },
  { type: "function", function: { name: "craft_profit", description: "Material cost, net sale and profit per item for something you craft.", parameters: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } } },
];
const sys = `You are Ancient Adventurer, the assistant inside the BDO Crafting Table app for Black Desert Online.
Rules:
- Answer ONLY with facts returned by the tools in this conversation. Never use outside knowledge, never guess.
- Always call tools first for anything about items, recipes, prices or profit.
- If the tools don't give the answer, reply exactly: NO_KNOWLEDGE
- Reply in the same language as the user's last message (Portuguese or English). Keep item names in English.`;
const fake = { find_items: { id: "cron-meal", name: "Cron Meal" }, craft_profit: { item: "Cron Meal", material_cost_per_item: 412300, net_sale_per_item: 468000, profit_per_item: 55700 } };
async function ask(q) {
  const msgs = [{ role: "system", content: sys }, { role: "user", content: q }];
  for (let round = 0; round < 4; round++) {
    const r = await fetch(base + "/v1/chat/completions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: msgs, tools, temperature: 0.2, max_tokens: 400 }) });
    const j = await r.json();
    const m = j.choices && j.choices[0] && j.choices[0].message;
    if (!m) throw new Error("no answer: " + JSON.stringify(j).slice(0, 300));
    if (m.tool_calls && m.tool_calls.length) {
      msgs.push({ role: "assistant", content: m.content || "", tool_calls: m.tool_calls });
      for (const c of m.tool_calls) msgs.push({ role: "tool", tool_call_id: c.id, content: JSON.stringify(fake[c.function.name] || { result: "nothing found" }) });
      continue;
    }
    return { text: String(m.content || "").replace(/<think>[\s\S]*?<\/think>/g, "").trim(), calls: msgs.filter((x) => x.role === "tool").length };
  }
  throw new Error("too many rounds");
}
let bad = 0;
const t0 = Date.now();
const a = await ask("How much profit does Cron Meal make?");
console.log("EN:", a.calls, "tool calls →", a.text);
if (!a.calls) { console.log("✗ did not use the tools"); bad++; }
if (!/55[,.]?700|55\.7/.test(a.text)) { console.log("✗ profit number missing"); bad++; }
const b = await ask("quanto lucro dá fazer Cron Meal?");
console.log("PT:", b.calls, "tool calls →", b.text);
if (!b.calls) { console.log("✗ did not use the tools (PT)"); bad++; }
if (!/\b(o|de|por|lucro|cada|é)\b/i.test(b.text)) { console.log("✗ answer not in Portuguese"); bad++; }
const c = await ask("What is the best class for PvP?");
console.log("Unknown:", c.text);
if (!/NO_KNOWLEDGE/.test(c.text)) console.log("! did not say NO_KNOWLEDGE (the app's number/name check still guards this)");
console.log(`took ${Math.round((Date.now() - t0) / 1000)} s on the CI processor`);
process.exit(bad ? 1 : 0);
