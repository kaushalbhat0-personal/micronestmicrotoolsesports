import path from "node:path";
import { fileURLToPath } from "node:url";
import { callTool, writeJson, extractStructured } from "./mcp.mjs";
import { PROJECT_ID, DIRECTIONS } from "./prompts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DS = "assets/7819971845070705485";
const mode = (process.argv[2] || "A").toUpperCase();
const dir = DIRECTIONS[mode];
if (!dir) {
  console.error("Usage: generate-cards.mjs A|B|C");
  process.exit(1);
}

console.log(`Generating ${dir.title}...`);
const result = await callTool(
  "generate_screen_from_text",
  {
    projectId: PROJECT_ID,
    deviceType: "AGNOSTIC",
    designSystem: DS,
    prompt: dir.prompt,
    modelId: "GEMINI_3_8_FLASH",
  },
  600000,
);
writeJson(path.join(__dirname, dir.file), result.raw);
console.log("STATUS=" + result.status);
const structured = extractStructured(result.parsed);
console.log(JSON.stringify(structured ?? { preview: result.raw.slice(0, 3000) }, null, 2).slice(0, 5000));
console.log("LEN=" + result.raw.length);
