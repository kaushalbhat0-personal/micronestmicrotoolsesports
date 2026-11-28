/** Shared Stitch HTTPS MCP helpers for P18. */
import https from "node:https";
import fs from "node:fs";
import path from "node:path";

export function requireKey() {
  const key = process.env.STITCH_API_KEY;
  if (!key) {
    console.error("STITCH_API_KEY missing");
    process.exit(1);
  }
  return key;
}

export function rpc(method, params, id = 1, timeoutMs = 600000) {
  const key = requireKey();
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
        timeout: timeoutMs,
      },
      (res) => {
        let d = "";
        res.on("data", (c) => (d += c));
        res.on("end", () => resolve({ status: res.statusCode, body: d }));
      },
    );
    req.on("error", reject);
    req.on("timeout", () => {
      req.destroy();
      reject(new Error("timeout"));
    });
    req.write(body);
    req.end();
  });
}

export async function callTool(name, args, timeoutMs = 600000) {
  const r = await rpc("tools/call", { name, arguments: args }, 1, timeoutMs);
  let parsed;
  try {
    parsed = JSON.parse(r.body);
  } catch {
    parsed = { raw: r.body };
  }
  return { status: r.status, parsed, raw: r.body };
}

export function writeJson(filePath, raw) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, typeof raw === "string" ? raw : JSON.stringify(raw, null, 2));
}

export function extractStructured(parsed) {
  return (
    parsed?.result?.structuredContent ||
    (() => {
      const text = parsed?.result?.content?.[0]?.text;
      if (!text) return null;
      try {
        return JSON.parse(text);
      } catch {
        return { text };
      }
    })()
  );
}
