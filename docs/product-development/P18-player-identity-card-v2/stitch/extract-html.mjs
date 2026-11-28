import fs from "node:fs";
import path from "node:path";
import { callTool } from "./mcp.mjs";

const name = process.argv[2];
const outRel = process.argv[3];
if (!name || !outRel) {
  console.error("Usage: extract-html.mjs <file-resource> <out.html>");
  process.exit(1);
}
const r = await callTool("download_file", { name }, 180000);
const text = r.parsed?.result?.content?.[0]?.text;
const payload = JSON.parse(text);
const out = path.isAbsolute(outRel) ? outRel : path.join(process.cwd(), outRel);
fs.mkdirSync(path.dirname(out), { recursive: true });
if (payload.html) {
  fs.writeFileSync(out, payload.html, "utf8");
  console.log("WROTE_HTML", out, fs.statSync(out).size);
} else {
  fs.writeFileSync(out + ".json", JSON.stringify(payload, null, 2));
  console.log("KEYS", Object.keys(payload));
}
