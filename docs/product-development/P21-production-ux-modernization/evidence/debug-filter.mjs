import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.on("console", (msg) => console.warn("CONSOLE", msg.type(), msg.text()));
page.on("pageerror", (err) => console.warn("PAGEERROR", err.message));
await page.goto("http://127.0.0.1:3017/players", { waitUntil: "networkidle" });
const toggle = page.getByRole("button", { name: /Show filters|Hide filters/ });
console.warn("before", await toggle.getAttribute("aria-expanded"), await toggle.textContent());
await toggle.click();
await page.waitForTimeout(500);
console.warn("after", await toggle.getAttribute("aria-expanded"), await toggle.textContent());
console.warn("search visible", await page.getByLabel("Search players").isVisible().catch(() => false));
await browser.close();
