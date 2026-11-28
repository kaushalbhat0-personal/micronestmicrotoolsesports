import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const failed = [];
page.on("response", (res) => {
  if (res.status() >= 400 && (res.url().includes("/_next/") || res.url().includes(".js"))) {
    failed.push(`${res.status()} ${res.url()}`);
  }
});
page.on("pageerror", (e) => failed.push(`err:${e.message}`));
await page.goto("http://127.0.0.1:3017/players", { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
const hydrated = await page.evaluate(() => {
  const btn = [...document.querySelectorAll("button")].find((b) =>
    /Show filters/i.test(b.textContent || ""),
  );
  return {
    hasBtn: Boolean(btn),
    reactProps: btn ? Object.keys(btn).filter((k) => k.startsWith("__react")).slice(0, 8) : [],
    scripts: [...document.querySelectorAll("script[src]")].map((s) => s.getAttribute("src")).slice(0, 12),
  };
});
console.warn(JSON.stringify({ failed: failed.slice(0, 30), hydrated }, null, 2));
await browser.close();
