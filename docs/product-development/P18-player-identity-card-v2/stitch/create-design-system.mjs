import path from "node:path";
import { fileURLToPath } from "node:url";
import { callTool, writeJson, extractStructured } from "./mcp.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ID = "12216102534568566342";

const designMd = `# FRAGIX — Player Identity Card V2 (DESIGN.md)

> Square 1080×1080 collectible share-card language. Public fields only.

## Brand lock
- Product: FRAGIX
- Tagline: Where Competition Connects
- Category: Global Esports Network
- Initial game: BGMI
- Personality: competitive, confident, gaming-native, premium

## Colors
| Token | Hex | Role |
|---|---|---|
| arena-950 | #0A0E14 | Card background |
| arena-900 | #11161F | Panels / modules |
| arena-800 | #1C2534 | Elevated frames |
| arena-line | rgba(255,255,255,0.14) | 1px borders |
| paper | #FFFFFF | Primary text |
| steel-100 | #F1F5F9 | Secondary text |
| slate-light | #94A3B8 | Labels |
| accent-600 | #C8102E | Keylines / mark bar (≤5%) |
| accent-300 | #FF8A96 | Accent text on dark (AA) |

## Typography
- Display: Oswald condensed uppercase
- Body / labels: Geist
- Never invent stats, ranks, badges, verification, or BGMI Player ID

## Geometry
- Sharp, deliberate, minimal. 4px max radius. No neon, purple, glow, glass, emoji.
`;

const created = await callTool("create_design_system", {
  projectId: PROJECT_ID,
  designSystem: {
    displayName: "Competitive Arena — Identity Card V2",
    theme: {
      colorMode: "DARK",
      colorVariant: "FIDELITY",
      customColor: "#C8102E",
      bodyFont: "GEIST",
      headlineFont: "OSWALD",
      roundness: "ROUND_FOUR",
      designMd,
      overridePrimaryColor: "#0A0E14",
      overrideSecondaryColor: "#C8102E",
      overrideNeutralColor: "#11161F",
    },
  },
});
writeJson(path.join(__dirname, "create-design-system.json"), created.raw);
const structured = extractStructured(created.parsed);
console.log("CREATE_STATUS=" + created.status);
console.log(JSON.stringify(structured, null, 2).slice(0, 2000));

const assetName = structured?.name;
if (!assetName) {
  console.error("No design system asset name");
  process.exit(1);
}

const applied = await callTool("update_design_system", {
  projectId: PROJECT_ID,
  name: assetName,
  designSystem: structured.designSystem,
});
writeJson(path.join(__dirname, "apply-design-system.json"), applied.raw);
console.log("APPLY_STATUS=" + applied.status);
console.log("DS=" + assetName);
