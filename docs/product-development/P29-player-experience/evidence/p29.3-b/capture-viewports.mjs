import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = __dirname;
mkdirSync(outDir, { recursive: true });

const url = "http://localhost:4177/intent-ui-fixture.html";
const viewports = [
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "mobile-390", width: 390, height: 844 },
];

const browser = await chromium.launch();
for (const vp of viewports) {
  const page = await browser.newPage({
    viewport: { width: vp.width, height: vp.height },
  });
  await page.goto(url, { waitUntil: "networkidle" });
  const path = join(outDir, `intent-${vp.name}.png`);
  await page.screenshot({ path, fullPage: true });
  console.warn(`wrote ${path}`);
  await page.close();
}
await browser.close();
