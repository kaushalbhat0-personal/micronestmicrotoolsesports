import https from "node:https";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const key = process.env.STITCH_API_KEY;

const assets = [
  {
    name: "projects/288037310388152669/files/7606910378a148d29c5ee629073b28c4",
    out: path.join(root, "evidence/desktop-truth.png"),
    kind: "image",
  },
  {
    name: "projects/288037310388152669/files/1d016dbc1f6545d785dbcaf56a5dbdb3",
    out: path.join(root, "stitch/desktop-truth.html"),
    kind: "html",
  },
  {
    name: "projects/288037310388152669/files/6cc99220d9d74af5a57e9a1ec4731f9b",
    out: path.join(root, "evidence/mobile-truth.png"),
    kind: "image",
  },
  {
    name: "projects/288037310388152669/files/636c12328a3045f1a3aec7712fff5caf",
    out: path.join(root, "stitch/mobile-truth.html"),
    kind: "html",
  },
  {
    name: "projects/288037310388152669/files/b98570fec88840c2a768950b4f842f5a",
    out: path.join(root, "evidence/component-states.png"),
    kind: "image",
  },
  {
    name: "projects/288037310388152669/files/e4313f47133b41f097a2986a36f178c7",
    out: path.join(root, "stitch/component-states.html"),
    kind: "html",
  },
];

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
        res.on("end", () => resolve(d));
      },
    );
    req.on("error", reject);
    req.write(body);
    req.end();
  });
}

for (const asset of assets) {
  const raw = await rpc("tools/call", {
    name: "download_file",
    arguments: { name: asset.name },
  });
  const parsed = JSON.parse(raw);
  const text = parsed?.result?.content?.[0]?.text;
  const payload = JSON.parse(text);
  fs.mkdirSync(path.dirname(asset.out), { recursive: true });
  if (asset.kind === "image") {
    fs.writeFileSync(asset.out, Buffer.from(payload.image, "base64"));
  } else {
    fs.writeFileSync(asset.out, payload.html, "utf8");
  }
  console.log("OK", asset.out, fs.statSync(asset.out).size);
}
