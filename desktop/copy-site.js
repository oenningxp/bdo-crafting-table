// Copies the website (../public) into ./site so it is packed inside the app.
const fs = require("fs"), path = require("path");
const src = path.join(__dirname, "..", "public"), dst = path.join(__dirname, "site");
fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true, filter: (p) => !p.includes(`${path.sep}download`) });
console.log("site copied");
