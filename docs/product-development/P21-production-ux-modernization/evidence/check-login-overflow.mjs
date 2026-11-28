import { chromium } from "playwright";

const base = process.argv[2] ?? "http://127.0.0.1:3021";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 320, height: 812 } });
await page.goto(`${base}/login`, { waitUntil: "networkidle" });
const metrics = await page.evaluate(() => {
  const doc = document.documentElement;
  return {
    scrollWidth: doc.scrollWidth,
    clientWidth: doc.clientWidth,
    overflow: doc.scrollWidth > doc.clientWidth + 1,
  };
});
console.warn(JSON.stringify({ base, ...metrics }, null, 2));
await browser.close();
