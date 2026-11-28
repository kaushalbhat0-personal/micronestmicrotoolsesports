import path from "node:path";
import { fileURLToPath } from "node:url";
import { callTool, writeJson, extractStructured } from "./mcp.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const result = await callTool("create_project", {
  title: "FRAGIX P18 — Player Identity Card V2",
});
writeJson(path.join(__dirname, "create-project.json"), result.raw);
console.log("STATUS=" + result.status);
const structured = extractStructured(result.parsed);
console.log(JSON.stringify(structured ?? result.parsed, null, 2).slice(0, 4000));
