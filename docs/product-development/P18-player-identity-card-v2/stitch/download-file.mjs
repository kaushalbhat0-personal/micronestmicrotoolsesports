import https from "node:https";
import fs from "node:fs";
import path from "node:path";
import { callTool, requireKey } from "./mcp.mjs";

const name = process.argv[2];
const outRel = process.argv[3];
if (!name || !outRel) {
  console.error("Usage: download-file.mjs <projects/.../files/...> <out-path>");
  process.exit(1);
}

const key = requireKey();
const r = await callTool("download_file", { name }, 180000);
const text = r.parsed?.result?.content?.[0]?.text;
if (!text) {
  console.error("No content", r.raw.slice(0, 2000));
  process.exit(1);
}
let payload;
try {
  payload = JSON.parse(text);
} catch {
  payload = { raw: text };
}

const outPath = path.isAbsolute(outRel) ? outRel : path.join(process.cwd(), outRel);
fs.mkdirSync(path.dirname(outPath), { recursive: true });

function writeB64(b64) {
  fs.writeFileSync(outPath, Buffer.from(b64, "base64"));
  console.log("WROTE_B64 " + outPath + " bytes=" + fs.statSync(outPath).size);
}

const b64 =
  payload.data ||
  payload.contentBase64 ||
  payload.bytesBase64 ||
  payload.image ||
  payload.content ||
  null;

if (typeof b64 === "string" && /^[A-Za-z0-9+/=\r\n]+$/.test(b64.slice(0, 80)) && b64.length > 200) {
  writeB64(b64.replace(/\s+/g, ""));
} else if (payload.downloadUrl || payload.url) {
  const url = new URL(payload.downloadUrl || payload.url);
  await new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: url.hostname,
        path: url.pathname + url.search,
        method: "GET",
        headers: { "X-Goog-Api-Key": key },
        timeout: 180000,
      },
      (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          const buf = Buffer.concat(chunks);
          // Nested JSON with image base64?
          const asText = buf.slice(0, 40).toString("utf8");
          if (asText.trimStart().startsWith("{")) {
            try {
              const nested = JSON.parse(buf.toString("utf8"));
              const nestedB64 =
                nested.image || nested.data || nested.contentBase64 || nested.bytesBase64;
              if (nestedB64) {
                fs.writeFileSync(outPath, Buffer.from(nestedB64, "base64"));
                console.log("WROTE_NESTED_B64 " + outPath + " bytes=" + fs.statSync(outPath).size);
                resolve();
                return;
              }
            } catch {
              /* fall through */
            }
          }
          fs.writeFileSync(outPath, buf);
          console.log("WROTE_URL " + outPath + " bytes=" + fs.statSync(outPath).size);
          resolve();
        });
      },
    );
    req.on("error", reject);
    req.end();
  });
} else if (typeof payload.html === "string") {
  fs.writeFileSync(outPath, payload.html, "utf8");
  console.log("WROTE_HTML_FIELD " + outPath + " bytes=" + fs.statSync(outPath).size);
} else if (typeof text === "string" && text.trimStart().startsWith("<!")) {
  fs.writeFileSync(outPath, text, "utf8");
  console.log("WROTE_HTML_TEXT " + outPath);
} else if (typeof payload.raw === "string" && payload.raw.includes("<")) {
  fs.writeFileSync(outPath, payload.raw, "utf8");
  console.log("WROTE_HTML " + outPath);
} else {
  fs.writeFileSync(outPath + ".json", JSON.stringify(payload, null, 2));
  console.log("SAVED_JSON_KEYS=" + Object.keys(payload).join(","));
  console.log(JSON.stringify(payload).slice(0, 800));
}
