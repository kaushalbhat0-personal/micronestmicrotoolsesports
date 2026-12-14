import https from "node:https";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const key = process.env.STITCH_API_KEY;
const PROJECT_ID = "288037310388152669";
const mode = process.argv[2] || "desktop";

const screens = {
  desktop: {
    file: "edit-desktop.json",
    deviceType: "DESKTOP",
    ids: ["0d5d5abb5b0f4e7594efc5b1dd189910"],
  },
  mobile: {
    file: "edit-mobile.json",
    deviceType: "MOBILE",
    ids: ["822cc04823cb40b285d0b5812711dddb"],
  },
  states: {
    file: "generate-states.json",
    deviceType: "DESKTOP",
    ids: null,
  },
};

const truthPrompt = `Edit this FRAGIX Player Identity Studio screen for PRODUCT TRUTH. Keep the dark charcoal / steel-white / restrained crimson Competitive Arena visual language, layout architecture, and typography (Oswald headings, Geist body).

REMOVE or REPLACE invented product claims that do not exist in the real FRAGIX /settings/profile product:
- Remove nav items that are not real product IA if present: SCRIMS, LEADERBOARDS, CIRCUITS, SOCIAL hub — keep a simple FRAGIX mark + Identity Studio context only (or Arena / Players / Teams / Tournaments / Tools / News style if a top bar remains).
- Remove FRAGIX ID / FX-… / KN-… identifiers.
- Remove ESPORTS RANK, COMPETITOR tier, Tier 1, Validated competitor, tournament badges (BGIS, Nodwin, FairPlay), LFG/Looking for Scrims status, AVG K/D chips, LEVEL chips, secondary role if shown as editable, scouting bio fabrications beyond the short bio field.
- Player card preview may ONLY show: avatar, display name, @handle, game BGMI, IGN, primary role, region, FRAGIX branding. Optional COPY LINK / EXPORT PNG is OK (share kit exists). No unverified trust theater badges that imply official BGMI endorsement.
- Completeness is NOT verification — label it Profile completeness only.
- Discovery copy must say: sharing profile URL + PNG works without ownership verification; public discovery needs complete profile + explicit consent + approved BGMI ownership with matching Player ID.
- Ownership section statuses only: Not submitted / Draft / Pending review / Approved / Rejected / ID mismatch / Withdrawn. Evidence is private and never on the public card.
- Account controls: handle change with ~30 day cooldown; remove game profile; delete player profile (does not delete login). No UNLINK BGMI as a separate invented control unless mapped to remove game profile.
- Country field is ISO alpha-2 country code (e.g. IN), not “national circuit zones”.
- Bio max 280 characters (not 300/120 invented limits if wrong).
- Avatar formats PNG/JPEG/WebP with existing size limit copy; keep large upload affordance.
- Game chips: roles IGL/Assaulter/Support/Scout; play modes squad/duo/solo/tpp/fpp; regions india/asia/europe/north-america/south-america/middle-east/online; availability weeknights/weekends/mornings/afternoons/evenings/flexible as chips not dense checkbox walls.
- Keep two-column desktop (editor + sticky preview) or mobile single column with jump chips.
- Do not invent player statistics, new DB fields, or new verification rules.
- Preserve WCAG-minded contrast: steel-white on charcoal; crimson for CTAs/keylines only.`;

const statesPrompt = `FRAGIX Player Identity Studio — COMPONENT & INTERACTION STATES board (DESKTOP, dark Competitive Arena).

Create a design-system states sheet (not a full page) on charcoal #0A0E14 with steel-white type and crimson #C8102E accents ≤5%.

Show labeled rows:
1) Buttons: Primary crimson (default/hover/focus/pressed/disabled/loading Saving…), Secondary outline, Destructive.
2) Chips: Role single-select idle/selected/focus/disabled; Play-mode multi-select idle/selected.
3) Fields: Text input idle/focus/error/disabled with visible labels.
4) Avatar dropzone: empty / filled / uploading / error.
5) Completeness: Incomplete checklist vs Complete.
6) Ownership status pills: Not submitted, Draft, Pending review, Approved, Rejected, ID mismatch.
7) Discovery eligibility pills: Profile · Consent · Ownership (pass/pending) — calm, not alarm.
8) Save feedback: Saved success vs Error alert.
9) Mini player-card preview (truthful fields only: avatar, name, @handle, BGMI, IGN, role, region, FRAGIX).

Oswald labels, Geist body, 4px corners, 1px borders. No neon/purple/glow/emoji. No invented stats.`;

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

const cfg = screens[mode];
if (!cfg) {
  console.error("Unknown mode");
  process.exit(1);
}

let result;
if (mode === "states") {
  console.log("Generating states board...");
  const r = await rpc("tools/call", {
    name: "generate_screen_from_text",
    arguments: {
      projectId: PROJECT_ID,
      deviceType: "DESKTOP",
      designSystem: "assets/2097637075696646739",
      prompt: statesPrompt,
      modelId: "GEMINI_3_8_FLASH",
    },
  });
  result = r;
} else {
  console.log(`Editing ${mode} for product truth...`);
  const r = await rpc("tools/call", {
    name: "edit_screens",
    arguments: {
      projectId: PROJECT_ID,
      deviceType: cfg.deviceType,
      selectedScreenIds: cfg.ids,
      prompt: truthPrompt,
      modelId: "GEMINI_3_8_FLASH",
    },
  });
  result = r;
}

fs.writeFileSync(path.join(__dirname, cfg.file), result.body);
console.log("STATUS=" + result.status);
console.log(result.body.slice(0, 3500));
console.log("LEN=" + result.body.length);
