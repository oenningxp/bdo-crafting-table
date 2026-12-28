// Copies the website (../public) into ./site so it is packed inside the app.
const fs = require("fs"), path = require("path");
const src = path.join(__dirname, "..", "public"), dst = path.join(__dirname, "site");
fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true, filter: (p) => !p.includes(`${path.sep}download`) });
// the text reader of the journal import (npm: tesseract.js, @tesseract.js-data/eng)
const nm = path.join(__dirname, "node_modules"), ocr = path.join(__dirname, "ocr");
fs.rmSync(ocr, { recursive: true, force: true }); fs.mkdirSync(ocr);
for (const f of ["tesseract.js/dist/tesseract.min.js", "tesseract.js/dist/worker.min.js", "tesseract.js-core/tesseract-core-simd-lstm.wasm.js", "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz"]) fs.copyFileSync(path.join(nm, f), path.join(ocr, path.basename(f)));
console.log("site and text reader copied");
