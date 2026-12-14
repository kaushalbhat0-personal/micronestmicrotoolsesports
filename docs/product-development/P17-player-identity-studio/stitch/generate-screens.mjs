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

const PROJECT_ID = "288037310388152669";
const DS = "assets/2097637075696646739";

const desktopPrompt = `FRAGIX Player Identity Studio — DESKTOP (1440 wide, tall scrollable page). Premium dark gaming-native redesign of existing profile settings. Product: FRAGIX — Where Competition Connects. Global Esports Network. BGMI first.

VISUAL: Deep charcoal near-black (#0A0E14 page, #11161F panels, #1C2534 elevated). Steel-white typography. Restrained crimson #C8102E accents at most 5 percent of the UI (CTA fills and keylines only). Oswald condensed uppercase for headings. Geist for body. Sharp geometry, 4px corners, 1px subtle borders rgba(255,255,255,0.14). Subtle atmospheric charcoal wash. NO neon, NO purple, NO glow, NO glassmorphism, NO emoji, NO cyberpunk clutter.

LAYOUT: Two columns. Left about 60 percent editor stack. Right about 40 percent sticky live FRAGIX player identity card preview.

1) IDENTITY HEADER: Oswald title YOUR PLAYER IDENTITY. Subcopy: Build your identity. Make your presence known. Large rounded-square avatar. Display name Aarav Mehta and handle @aarav_fragix. Identity completion indicator 7/8 complete with thin crimson progress bar. Save state chip: All changes saved.

2) LIVE PLAYER-CARD PREVIEW (prominent): Scaled square identity card showing avatar, display name, @handle, game BGMI, IGN AaravBGMI, primary role Assaulter, region India, FRAGIX wordmark. Label Live preview. Note that it updates as fields edit. Never show Player ID on the card.

3) PERSONAL IDENTITY module: Display name, short bio textarea, country code IN. Large avatar upload zone with preview and buttons Upload / Remove.

4) GAME IDENTITY — BGMI module (not a generic form): IGN field. Role as selectable chip cards: IGL, Assaulter (selected), Support, Scout. Region chips: India (selected), Asia, Europe, North America, and others. Play mode multi-select chips: squad, duo, solo, tpp, fpp. Availability chips: weeknights, weekends, evenings. Primary Save game profile CTA. Collapsed Private BGMI Player ID disclosure (not on public card).

5) PLAYER DISCOVERY: Calm opt-in panel. Explain that sharing profile URL and PNG card works without ownership verification. Public discovery needs complete profile plus explicit consent plus approved BGMI ownership. Opt-in toggle consented. Eligibility pills: Profile complete, Consent on, Ownership pending — informational, not alarm styling. Progressive disclosure for per-game visibility Show/Hide.

6) BGMI OWNERSHIP trust section: Status Pending review. Copy that verification is private and evidence never shows on the public card. Action: Withdraw submission.

7) ACCOUNT CONTROLS at bottom, visually separated: Handle change with cooldown note. Destructive delete zone for remove game / delete player profile — separated from identity modules.

Accessibility: 44px targets, visible labels, high contrast steel-white on charcoal, clear focus affordances. Do not invent stats, leaderboards, or new database fields. Realistic FRAGIX competitive identity studio — not a generic esports dashboard.`;

const mobilePrompt = `FRAGIX Player Identity Studio — MOBILE (390 wide, tall scrollable). Same brand and content architecture as the desktop Identity Studio, adapted to a single column.

Product: FRAGIX — Where Competition Connects. Dark charcoal surfaces (#0A0E14 / #11161F / #1C2534), steel-white type, restrained crimson #C8102E accents only on CTAs and keylines. Oswald uppercase headings, Geist body. 4px corners, 1px subtle borders. NO neon, NO purple, NO glow, NO emoji.

MOBILE STRUCTURE:
- Sticky top bar with FRAGIX mark and Save status chip.
- Identity header: YOUR PLAYER IDENTITY, supporting line, avatar, name, @handle, completion meter.
- Collapsible live player-card preview directly under header (same card fields: avatar, name, handle, BGMI, IGN, role, region, FRAGIX).
- Horizontal jump chips: Identity / Game / Discovery / Trust / Account.
- Personal identity fields + large avatar upload.
- BGMI game identity module with chip selectors for role, region, play modes, availability.
- Player discovery calm opt-in + eligibility pills.
- BGMI ownership pending status (private evidence note).
- Account controls: handle change then destructive delete, separated at bottom.
- Touch targets at least 44px. Progressive disclosure for private Player ID and game visibility.
Do not invent new product fields or stats.`;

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
        timeout: 600000,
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

async function call(name, args) {
  const r = await rpc("tools/call", { name, arguments: args });
  let parsed;
  try {
    parsed = JSON.parse(r.body);
  } catch {
    parsed = { raw: r.body };
  }
  return { status: r.status, parsed, raw: r.body };
}

const mode = process.argv[2] || "desktop";

const config =
  mode === "mobile"
    ? {
        file: "generate-mobile.json",
        deviceType: "MOBILE",
        prompt: mobilePrompt,
      }
    : {
        file: "generate-desktop.json",
        deviceType: "DESKTOP",
        prompt: desktopPrompt,
      };

console.log(`Generating ${mode} screen...`);
const result = await call("generate_screen_from_text", {
  projectId: PROJECT_ID,
  deviceType: config.deviceType,
  designSystem: DS,
  prompt: config.prompt,
  modelId: "GEMINI_3_8_FLASH",
});
fs.writeFileSync(path.join(__dirname, config.file), result.raw);
console.log("STATUS=" + result.status);
console.log(result.raw.slice(0, 4000));
console.log("LEN=" + result.raw.length);
