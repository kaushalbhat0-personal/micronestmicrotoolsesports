import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.argv[2] ?? "http://127.0.0.1:3017";
const widths = [320, 375, 390, 430, 768, 1024, 1280, 1440];
const routes = ["/", "/players", "/teams", "/tournaments", "/news", "/tools", "/login", "/about"];

const out = { base: BASE, checkedAt: new Date().toISOString(), routes: [] };
const browser = await chromium.launch({ headless: true });

for (const route of routes) {
  const page = await browser.newPage();
  const entry = { route, widths: [] };
  for (const width of widths) {
    await page.setViewportSize({ width, height: width < 768 ? 812 : 900 });
    const res = await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.waitForTimeout(250);
    const metrics = await page.evaluate(() => {
      const doc = document.documentElement;
      return {
        scrollWidth: doc.scrollWidth,
        clientWidth: doc.clientWidth,
        overflow: doc.scrollWidth > doc.clientWidth + 1,
      };
    });
    const file = path.join(
      __dirname,
      `${route === "/" ? "home" : route.replace(/\//g, "_").replace(/^_/, "")}-${width}.png`,
    );
    await page.screenshot({ path: file, fullPage: true });
    entry.widths.push({ width, status: res?.status() ?? null, ...metrics, shot: path.basename(file) });
  }
  out.routes.push(entry);
  await page.close();
}

fs.writeFileSync(path.join(__dirname, "overflow-report.json"), JSON.stringify(out, null, 2));
console.warn(JSON.stringify({ routes: out.routes.length, widths: widths.length }, null, 2));
await browser.close();
