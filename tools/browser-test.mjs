// Headless browser playtest: loads the page, checks console errors,
// plays with keyboard (blind dash -> bonk -> retry -> patient dash -> win),
// taps the hold button, screenshots desktop + phone.
// Usage: node tools/browser-test.mjs <url> <shotPrefix>
import { createRequire } from "node:module";

const url = process.argv[2];
const prefix = process.argv[3] || "/tmp/xiaobai";
if (!url) { console.error("usage: browser-test.mjs <url> [shotPrefix]"); process.exit(2); }

let chromium;
try {
  ({ chromium } = await import("playwright-core"));
} catch {
  const require = createRequire(
    process.env.PLAYWRIGHT_CORE_PATH ||
    process.env.HOME + "/workspace/playwright-test/package.json");
  ({ chromium } = require("playwright-core"));
}

const browser = await chromium.launch({
  args: ["--no-sandbox"],
  executablePath: process.env.CHROME_PATH ||
    process.env.HOME +
      "/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell",
  proxy: (process.env.https_proxy && !/127\.0\.0\.1|localhost/.test(url))
    ? { server: process.env.https_proxy, bypass: "127.0.0.1,localhost" }
    : undefined,
});
const page = await browser.newPage({ viewport: { width: 1280, height: 860 }, hasTouch: true });
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));

const snap = () => page.evaluate(() => window.__xiaobai.snapshot());
async function waitPhase(phase, timeout = 9000) {
  const t0 = Date.now();
  for (;;) {
    const s = await snap();
    if (s.phase === phase) return s;
    if (Date.now() - t0 > timeout) throw new Error("timeout waiting " + phase + " got " + JSON.stringify(s));
    await page.waitForTimeout(60);
  }
}

await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
await page.waitForTimeout(900);
console.log("title:", await page.title());
console.log("hook:", await page.evaluate(() => typeof window.__xiaobai === "object"));
await page.screenshot({ path: prefix + "-start.png" });

// 1) Blind immediate dash -> bonked.
await page.click("#card-btn");
await page.keyboard.down("ArrowRight");
const hit = await waitPhase("hit");
await page.keyboard.up("ArrowRight");
console.log("blind dash:", JSON.stringify(hit));
await page.waitForTimeout(650);
await page.screenshot({ path: prefix + "-hit.png" });

// 2) Retry, wait for the quiet window, dash -> win.
await page.waitForTimeout(700);
await page.click("#card-btn");
await page.waitForFunction(() => window.__xiaobai.snapshot().time >= 4.35, null, { timeout: 9000 });
await page.keyboard.down("ArrowRight");
await page.waitForTimeout(1150);
await page.screenshot({ path: prefix + "-run.png" });
const win = await waitPhase("win");
await page.keyboard.up("ArrowRight");
console.log("patient dash:", JSON.stringify(win));
await page.waitForTimeout(500);
await page.screenshot({ path: prefix + "-win.png" });

// 3) Touch hold button moves her; phone viewport fits without overflow.
await page.waitForTimeout(500);
await page.click("#card-btn");
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(500);
const before = await snap();
const btn = await page.locator("#btn-right").boundingBox();
await page.touchscreen.tap(btn.x + btn.width / 2, btn.y + btn.height / 2).catch(() => {});
await page.evaluate(() => {
  const b = document.getElementById("btn-right");
  b.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 7, bubbles: true }));
});
await page.waitForTimeout(700);
await page.evaluate(() => {
  const b = document.getElementById("btn-right");
  b.dispatchEvent(new PointerEvent("pointerup", { pointerId: 7, bubbles: true }));
});
const after = await snap();
console.log("touch hold moved:", before.x, "->", after.x, after.phase);
await page.screenshot({ path: prefix + "-phone.png" });
const overflow = await page.evaluate(() => ({
  sw: document.documentElement.scrollWidth,
  iw: window.innerWidth,
  sh: document.documentElement.scrollHeight,
  ih: window.innerHeight,
}));
console.log("overflow check:", JSON.stringify(overflow));
console.log("console errors:", errors.length ? errors : "none");

await browser.close();
const ok = hit.phase === "hit" && win.phase === "win" &&
  after.x > before.x + 40 && errors.length === 0 &&
  overflow.sw <= overflow.iw + 1 && overflow.sh <= overflow.ih + 1;
console.log(ok ? "BROWSER TEST OK" : "BROWSER TEST FAILED");
process.exit(ok ? 0 : 1);
