import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = "https://micronestmicrotoolsesports.vercel.app";

function pngSize(buf) {
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), bytes: buf.length };
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });

const settingsRes = await page.goto(`${BASE}/settings/profile`, {
  waitUntil: "networkidle",
  timeout: 60_000,
});
const settings = {
  status: settingsRes?.status() ?? null,
  gate: (await page.getByText(/Sign in to manage your player identity studio/i).count()) > 0,
  jumpNav: await page.locator('nav[aria-label="Identity studio sections"]').count(),
  accordionTriggers: await page
    .getByRole("button", { name: /^(Identity|Game|Discovery|Trust|Account)$/ })
    .count(),
};

await page.goto(`${BASE}/players/kaushal1701`, { waitUntil: "networkidle", timeout: 60_000 });
const html = await page.content();
const privacy = {
  game_user_id: html.includes("game_user_id"),
  bgmiPlayerId: /BGMI Player ID/i.test(html),
  evidencePath: /evidence\//i.test(html),
  privateEvidenceStorage: /ownership-evidence|storage\/v1\/object\/(?!public)/i.test(html),
  publicAvatar: /storage\/v1\/object\/public\/public-avatars/i.test(html),
  jumpNav: (html.match(/Identity studio sections/g) ?? []).length,
};

const [download] = await Promise.all([
  page.waitForEvent("download", { timeout: 60_000 }),
  page.getByRole("button", { name: /Download player profile PNG/i }).click(),
]);
const pngPath = path.join(__dirname, "p20.2-final-player.png");
await download.saveAs(pngPath);
const png = { file: "p20.2-final-player.png", ...pngSize(fs.readFileSync(pngPath)) };

console.warn(JSON.stringify({ settings, privacy, png, playerUrl: page.url() }, null, 2));
await browser.close();
