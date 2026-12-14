import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const shotDir = path.join(
  process.env.APPDATA || "",
  "Cursor",
  "browser-screenshots",
);
const outDir = __dirname;

const name = process.argv[2];
if (!name) {
  console.error("Usage: save-shots.mjs <label>");
  process.exit(1);
}

const files = fs
  .readdirSync(shotDir)
  .filter((f) => f.endsWith(".png"))
  .map((f) => ({
    f,
    t: fs.statSync(path.join(shotDir, f)).mtimeMs,
  }))
  .sort((a, b) => b.t - a.t);

if (files.length === 0) {
  console.error("No screenshots found");
  process.exit(1);
}

const src = path.join(shotDir, files[0].f);
const dest = path.join(outDir, `${name}.png`);
fs.copyFileSync(src, dest);
console.log("SAVED", dest, fs.statSync(dest).size);
