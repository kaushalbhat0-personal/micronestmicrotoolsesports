import { chromium } from "playwright";

const base = process.argv[2] ?? "http://127.0.0.1:3017";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto(`${base}/settings/profile`, { waitUntil: "networkidle", timeout: 60_000 });

const gate = (await page.getByText(/Sign in to manage your player identity studio/i).count()) > 0;
const jumpNav = await page.locator('nav[aria-label="Identity studio sections"]').count();
const accordionTriggers = await page
  .getByRole("button", { name: /^(Identity|Game|Discovery|Trust|Account)$/ })
  .count();

const spacing = await page.evaluate(() => {
  const nav = document.querySelector('nav[aria-label="Identity studio sections"]');
  const identity = document.getElementById("studio-personal");
  let gapPx = null;
  if (identity) {
    const r1 = identity.getBoundingClientRect();
    const above = [...document.querySelectorAll("body *")]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.bottom > 0 && r.bottom <= r1.top + 1 && r.width > 80 && r.height > 20;
      })
      .sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom)[0];
    if (above) {
      gapPx = Math.round(r1.top - above.getBoundingClientRect().bottom);
    }
  }
  return { hasJumpNav: Boolean(nav), hasIdentity: Boolean(identity), gapPx };
});

console.warn(
  JSON.stringify(
    {
      base,
      url: page.url(),
      signedOutGate: gate,
      jumpNavCount: jumpNav,
      accordionTriggers,
      spacing,
    },
    null,
    2,
  ),
);

await browser.close();
