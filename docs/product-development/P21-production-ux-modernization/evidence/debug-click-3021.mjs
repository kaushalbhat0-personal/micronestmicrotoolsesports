import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await context.newPage();
await page.goto("http://127.0.0.1:3021/players", { waitUntil: "networkidle" });
await page.waitForTimeout(2000);

const before = await page.evaluate(() => {
  const btn = [...document.querySelectorAll("button")].find((b) =>
    /Show filters|Hide filters/i.test(b.textContent || ""),
  );
  const rect = btn?.getBoundingClientRect();
  return {
    text: btn?.textContent,
    expanded: btn?.getAttribute("aria-expanded"),
    rect,
    overlay: btn
      ? document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)?.outerHTML?.slice(0, 200)
      : null,
  };
});
console.warn("before", JSON.stringify(before, null, 2));

await page.getByRole("button", { name: /Show filters/ }).click({ force: true });
await page.waitForTimeout(500);

const after = await page.evaluate(() => {
  const btn = [...document.querySelectorAll("button")].find((b) =>
    /Show filters|Hide filters/i.test(b.textContent || ""),
  );
  return {
    text: btn?.textContent,
    expanded: btn?.getAttribute("aria-expanded"),
    panelClass: document.getElementById(btn?.getAttribute("aria-controls") || "")?.className,
  };
});
console.warn("after", JSON.stringify(after, null, 2));
await browser.close();
