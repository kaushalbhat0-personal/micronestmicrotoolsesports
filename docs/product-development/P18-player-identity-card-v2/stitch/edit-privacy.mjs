import path from "node:path";
import { fileURLToPath } from "node:url";
import { callTool, writeJson, extractStructured } from "./mcp.mjs";
import { PROJECT_ID } from "./prompts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const screenId = process.argv[2];
const label = process.argv[3] || "edit";
if (!screenId) {
  console.error("Usage: edit-privacy.mjs <screenId> [label]");
  process.exit(1);
}

const prompt = `PRIVACY + PRODUCT CONSTRAINT LOCK — keep composition, colors, typography, and layout.

REMOVE / REPLACE all invented verification or trust language:
- Delete chips/labels like "PUBLIC IDENTITY", "VERIFIED PUBLIC ATTRIBUTES", "VERIFIED CARD", "AUTH LVL", "AUTHENTICATED", ownership status, trust badges.
- Replace section eyebrow "VERIFIED PUBLIC ATTRIBUTES" with "PLAYER DETAILS" or "PUBLIC PROFILE".
- Keep only public fields: display name, handle, BGMI, IGN, primary role, region, play modes.
- Keep disclaimer exactly: "FRAGIX player identity card. Sharing does not require ownership review. Not official BGMI endorsement."
- Never show BGMI Player ID, evidence, ranks, stats, achievements, tournament logos.
- Keep illustrative portrait labeling (ILLUSTRATIVE PORTRAIT is OK — it clarifies the image is not a real photo claim).
- Remove fake dossier reference numbers that imply security clearance (DOSSIER REF / AUTH LVL). Simple layout codes like CARD • C03 are fine if decorative only.
- Ensure canvas remains a square collectible card feel with FRAGIX crimson/charcoal language.
- Do not invent new personal data beyond the provided sample fields.`;

console.log(`Editing ${label} screen ${screenId}...`);
const result = await callTool(
  "edit_screens",
  {
    projectId: PROJECT_ID,
    selectedScreenIds: [screenId],
    deviceType: "AGNOSTIC",
    modelId: "GEMINI_3_8_FLASH",
    prompt,
  },
  600000,
);
writeJson(path.join(__dirname, `edit-${label}.json`), result.raw);
console.log("STATUS=" + result.status);
console.log(JSON.stringify(extractStructured(result.parsed) ?? { preview: result.raw.slice(0, 3500) }, null, 2).slice(0, 4500));
