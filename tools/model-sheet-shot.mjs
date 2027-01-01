// Screenshot the dev model sheet. Usage: node tools/model-sheet-shot.mjs <url> <out.png>
import { createRequire } from "node:module";
const url = process.argv[2], out = process.argv[3];
if (!url || !out) { console.error("usage: model-sheet-shot.mjs <url> <out.png>"); process.exit(2); }
let chromium;
try { ({ chromium } = await import("playwright-core")); } catch {
  const require = createRequire(process.env.PLAYWRIGHT_CORE_PATH ||
    process.env.HOME + "/workspace/playwright-test/package.json");
  ({ chromium } = require("playwright-core"));
}
const browser = await chromium.launch({
  args: ["--no-sandbox"],
  executablePath: process.env.CHROME_PATH || process.env.HOME +
    "/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell",
});
const page = await browser.newPage({ viewport: { width: 1680, height: 1050 } });
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
await page.waitForFunction(() => window.__sheetReady === true, null, { timeout: 15000 });
await page.waitForTimeout(350);
await page.screenshot({ path: out });
console.log("saved", out, "errors:", errors.length ? errors : "none");
await browser.close();
process.exit(errors.length ? 1 : 0);
