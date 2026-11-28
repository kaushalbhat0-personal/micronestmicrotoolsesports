/**
 * Generate 1080×1080 PNG evidence via Chromium + bundled Share Kit renderer.
 * Requires: node docs/.../bundle-renderer.mjs first (or this script runs it).
 */
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, "png");
const bundlePath = path.join(__dirname, "render-bundle.js");

spawnSync(process.execPath, [path.join(__dirname, "bundle-renderer.mjs")], {
  stdio: "inherit",
});

fs.mkdirSync(outDir, { recursive: true });

const cases = [
  {
    file: "01-long-name-avatar.png",
    input: {
      display_name: "Kaushal G Bhat Competitive Alias Extra Long",
      ign: "DaZzL3R.fTw",
      handle: "kaushal1701",
      avatar_url: "https://picsum.photos/seed/fragix-p18a/512/512",
      game_name: "BGMI",
      primary_role: "Assaulter",
      region_code: "india",
      country_code: "IN",
      play_modes: ["squad", "solo"],
      availability: [],
      profileUrl: "https://fragix.gg/players/kaushal1701",
    },
  },
  {
    file: "02-short-name-avatar.png",
    input: {
      display_name: "Nova",
      ign: "NovaIGN",
      handle: "nova",
      avatar_url: "https://picsum.photos/seed/fragix-p18b/400/600",
      game_name: "BGMI",
      primary_role: "IGL",
      region_code: "india",
      country_code: "IN",
      play_modes: ["squad"],
      availability: [],
      profileUrl: "https://example.test/players/nova",
    },
  },
  {
    file: "03-no-avatar-monogram.png",
    input: {
      display_name: "Kaushal G Bhat",
      ign: "DaZzL3R.fTw",
      handle: "kaushal1701",
      avatar_url: null,
      game_name: "BGMI",
      primary_role: "Assaulter",
      region_code: "india",
      country_code: "IN",
      play_modes: ["squad", "solo"],
      availability: [],
      profileUrl: "https://fragix.gg/players/kaushal1701",
    },
  },
  {
    file: "04-broken-avatar-url.png",
    input: {
      display_name: "Kaushal G Bhat",
      ign: "DaZzL3R.fTw",
      handle: "kaushal1701",
      avatar_url: "https://cdn.example.invalid/does-not-exist.png",
      game_name: "BGMI",
      primary_role: "Assaulter",
      region_code: "india",
      country_code: "IN",
      play_modes: ["squad", "solo"],
      availability: [],
      profileUrl: "https://fragix.gg/players/kaushal1701",
    },
  },
  {
    file: "05-missing-region-modes.png",
    input: {
      display_name: "Kaushal G Bhat",
      ign: "DaZzL3R.fTw",
      handle: "kaushal1701",
      avatar_url: null,
      game_name: "BGMI",
      primary_role: "Assaulter",
      region_code: null,
      country_code: null,
      play_modes: [],
      availability: [],
      profileUrl: "https://fragix.gg/players/kaushal1701",
    },
  },
  {
    file: "06-long-ign.png",
    input: {
      display_name: "Kaushal G Bhat",
      ign: "VeryLongInGameName_DaZzL3R_Competitive_001",
      handle: "kaushal1701",
      avatar_url: null,
      game_name: "BGMI",
      primary_role: "Assaulter",
      region_code: "india",
      country_code: "IN",
      play_modes: ["squad"],
      availability: [],
      profileUrl: "https://fragix.gg/players/kaushal1701",
    },
  },
  {
    file: "07-long-handle.png",
    input: {
      display_name: "Kaushal G Bhat",
      ign: "DaZzL3R.fTw",
      handle: "kaushal_very_long_handle_1701_esports",
      avatar_url: null,
      game_name: "BGMI",
      primary_role: "Assaulter",
      region_code: "india",
      country_code: "IN",
      play_modes: ["squad", "solo"],
      availability: [],
      profileUrl: "https://fragix.gg/players/kaushal_very_long_handle_1701_esports",
    },
  },
  {
    file: "08-all-optional-fields.png",
    input: {
      display_name: "Kaushal G Bhat",
      ign: "DaZzL3R.fTw",
      handle: "kaushal1701",
      avatar_url: "https://picsum.photos/seed/fragix-p18c/640/480",
      game_name: "BGMI",
      primary_role: "Assaulter",
      region_code: "india",
      country_code: "IN",
      play_modes: ["squad", "solo", "tpp"],
      availability: ["weeknights", "weekends"],
      profileUrl: "https://fragix.gg/players/kaushal1701",
    },
  },
  {
    file: "09-portrait-aspect-wide.png",
    input: {
      display_name: "Kaushal G Bhat",
      ign: "DaZzL3R.fTw",
      handle: "kaushal1701",
      avatar_url: "https://picsum.photos/seed/fragix-p18d/800/300",
      game_name: "BGMI",
      primary_role: "Assaulter",
      region_code: "india",
      country_code: "IN",
      play_modes: ["squad"],
      availability: [],
      profileUrl: "https://fragix.gg/players/kaushal1701",
    },
  },
];

const toolSpec = {
  tone: "tool",
  eyebrow: "Prize Pool",
  title: "Tournament Split",
  subtitle: "INR planning breakdown",
  rows: [
    { label: "Total", value: "₹1,00,000" },
    { label: "1st", value: "₹50,000" },
  ],
  blocks: ["1st — ₹50,000", "2nd — ₹30,000"],
  disclaimer: "Planning aid only — not a payment.",
  destinationLabel: "example.test/tools",
  filenameBase: "prize-pool-demo",
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 1200 } });
const html = `<!DOCTYPE html><html><head>
<link href="https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Geist:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>:root{--font-display:Oswald,sans-serif;--font-sans:Geist,system-ui,sans-serif;}body{margin:0;background:#05070a;}</style>
</head><body></body></html>`;
await page.setContent(html, { waitUntil: "networkidle" });
await page.addScriptTag({ path: bundlePath });
await page.waitForFunction(() => typeof window.P18Share !== "undefined");
await page.waitForTimeout(500);

for (const c of cases) {
  const bytes = await page.evaluate(async (input) => {
    return await window.P18Share.renderPlayerPng(input);
  }, c.input);
  const out = path.join(outDir, c.file);
  fs.writeFileSync(out, Buffer.from(bytes));
  console.log("WROTE", c.file, bytes.length);
}

{
  const bytes = await page.evaluate(async (spec) => {
    return await window.P18Share.renderToolPng(spec);
  }, toolSpec);
  const out = path.join(outDir, "10-tool-card-unchanged.png");
  fs.writeFileSync(out, Buffer.from(bytes));
  console.log("WROTE 10-tool-card-unchanged.png", bytes.length);
}

await browser.close();
console.log("DONE", outDir);
