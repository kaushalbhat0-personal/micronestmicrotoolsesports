import https from "node:https";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const key = process.env.STITCH_API_KEY;
if (!key) {
  console.error("STITCH_API_KEY missing");
  process.exit(1);
}

const name = process.argv[2];
const outRel = process.argv[3];
if (!name || !outRel) {
  console.error("Usage: download-file.mjs <projects/.../files/...> <out-path>");
  process.exit(1);
}

function rpc(method, params, id = 1) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ jsonrpc: "2.0", id, method, params });
    const req = https.request(
      {
        hostname: "stitch.googleapis.com",
        path: "/mcp",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          "X-Goog-Api-Key": key,
          "Content-Length": Buffer.byteLength(body),
        },
        timeout: 180000,
      },
      (res) => {
        let d = "";
        res.on("data", (c) => (d += c));
        res.on("end", () => resolve({ status: res.statusCode, body: d }));
      },
    );
    req.on("error", reject);
    req.write(body);
    req.end();
  });
}

const r = await rpc("tools/call", {
  name: "download_file",
  arguments: { name },
});
const parsed = JSON.parse(r.body);
const text = parsed?.result?.content?.[0]?.text;
if (!text) {
  console.error("No content", r.body.slice(0, 2000));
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

// download_file may return base64 inline or a signed URL.
if (payload.data || payload.contentBase64 || payload.bytesBase64) {
  const b64 = payload.data || payload.contentBase64 || payload.bytesBase64;
  fs.writeFileSync(outPath, Buffer.from(b64, "base64"));
  console.log("WROTE_B64 " + outPath + " bytes=" + fs.statSync(outPath).size);
} else if (payload.downloadUrl || payload.url) {
  const url = new URL(payload.downloadUrl || payload.url);
  await new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: url.hostname,
        path: url.pathname + url.search,
        method: "GET",
        headers: { "X-Goog-Api-Key": key },
      },
      (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          fs.writeFileSync(outPath, Buffer.concat(chunks));
          console.log("WROTE_URL " + outPath + " bytes=" + fs.statSync(outPath).size);
          resolve();
        });
      },
    );
    req.on("error", reject);
    req.end();
  });
} else if (typeof text === "string" && text.startsWith("<!")) {
  fs.writeFileSync(outPath, text, "utf8");
  console.log("WROTE_HTML_TEXT " + outPath);
} else {
  // Persist full payload for inspection; also try nested file fields.
  fs.writeFileSync(outPath + ".json", JSON.stringify(payload, null, 2));
  console.log("SAVED_JSON_KEYS=" + Object.keys(payload).join(","));
  console.log(JSON.stringify(payload).slice(0, 1500));
}
