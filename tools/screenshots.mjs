// Takes the README and landing-page screenshots from a running local app that has demo data (npm run seed:demo).
//   npm run dev                          (in another terminal)
//   node tools/screenshots.mjs           (or: node tools/screenshots.mjs http://localhost:5173)
// Output: docs/screenshots/*.png. Copy the ones the landing page uses into client/public/screenshots/.
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/+$/, "");
const out = "docs/screenshots";
const EMAIL = "demo@apimonitor.dev"; // local seed data only: never create this user on the live site
const PASSWORD = "demo-password-123";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
);
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  reducedMotion: "reduce",
  colorScheme: "light",
});
const page = await context.newPage();

async function shot(name, { fullPage = false } = {}) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(700); // let the charts finish drawing
  await page.screenshot({ path: `${out}/${name}.png`, fullPage });
  console.log(`saved ${out}/${name}.png`);
}

// Signed out: the landing page
await page.goto(`${base}/`);
await shot("landing", { fullPage: true });

// Sign in
await page.goto(`${base}/login`);
await page.getByLabel("Email").fill(EMAIL);
await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
await page.getByRole("button", { name: "Sign in" }).click();
await page.waitForURL((url) => !url.pathname.startsWith("/login"));

await page.goto(`${base}/`);
await shot("dashboard");

await page.goto(`${base}/monitors`);
await shot("monitors");

// The first monitor that has a detail page
const monitorLink = page.locator('a[href^="/monitors/"]:not([href="/monitors/new"])').first();
const monitorHref = await monitorLink.getAttribute("href");
if (monitorHref) {
  await page.goto(`${base}${monitorHref}`);
  await shot("monitor-detail", { fullPage: true });
}

await page.goto(`${base}/incidents`);
await shot("incidents");

const incidentHref = await page
  .locator('a[href^="/incidents/"]')
  .first()
  .getAttribute("href")
  .catch(() => null);
if (incidentHref) {
  await page.goto(`${base}${incidentHref}`);
  await shot("incident-detail");
}

// Dark theme, dashboard only (the toggle's label names the theme it switches TO)
try {
  await page.goto(`${base}/`);
  await page.getByRole("button", { name: /Switch to dark theme/i }).click();
  await page.waitForTimeout(300);
  await shot("dashboard-dark");
} catch {
  console.log("dark theme shot skipped (toggle not found)");
}

await browser.close();
