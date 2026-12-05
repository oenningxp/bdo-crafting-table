// Ancient Adventurer used to download a local AI model (app 1.8.0, ~2.6 GB in <userData>/ai).
// It now answers with rules over the app's data (src/js/20-ai.js) — nothing to download — so this only
// frees that disk space once on users who had downloaded the model.
const fs = require("fs");
const path = require("path");

module.exports = function cleanupOldAI({ app, log }) {
  const dir = path.join(app.getPath("userData"), "ai");
  if (!fs.existsSync(dir)) return;
  fs.promises.rm(dir, { recursive: true, force: true })
    .then(() => log("removed the old AI model folder"))
    .catch((e) => log("old AI folder", e && e.message));
};
