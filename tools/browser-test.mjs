// Headless browser playtest: loads the page, checks console errors, plays
// the 3x road (blind dash -> bottle hit -> retry -> staged dash via safe
// spots -> poop near-miss/hit tableau -> checkpoint retry -> win), taps
// the hold button, screenshots desktop + phone.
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
  proxy: process.env.CHROME_PROXY
    ? { server: process.env.CHROME_PROXY, bypass: "127.0.0.1,localhost" }
    : undefined,
});
const page = await browser.newPage({ viewport: { width: 1280, height: 860 }, hasTouch: true });
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));

const snap = () => page.evaluate(() => window.__xiaobai.snapshot());
async function waitPhase(phase, timeout = 15000) {
  const t0 = Date.now();
  for (;;) {
    const s = await snap();
    if (s.phase === phase) return s;
    if (Date.now() - t0 > timeout) throw new Error("timeout waiting " + phase + " got " + JSON.stringify(s));
    await page.waitForTimeout(60);
  }
}

// Staged policy (same as bot playtest), evaluated in-page each poll.
let holding = false;
async function setHold(on) {
  if (on === holding) return;
  holding = on;
  if (on) await page.keyboard.down("ArrowRight");
  else await page.keyboard.up("ArrowRight");
}
async function driveUntil(cond, timeout = 90000, onTick = null) {
  const t0 = Date.now();
  for (;;) {
    const st = await page.evaluate(() => {
      const g = window.__xiaobai.scene.game_;
      const targets = [900, 1660, 2390, 2865];
      const p = g.player;
      const ti = targets.findIndex((tx) => p.x < tx - 5);
      const safe = g.level.safeZones.some((z) => p.x >= z.x0 && p.x <= z.x1);
      let want = true;
      if (ti >= 0 && safe) {
        const phase = g.time % 7.4;
        const ship = g.airship;
        const shipOver = ship.active && ship.x > p.x - 80 && ship.x < targets[ti] + 120;
        const poopFalling = g.bottles.some(
          (b) => b.kind === "poop" && b.x > p.x && b.x < targets[ti] + 60);
        want = phase >= 4.7 && phase < 5.4 && !shipOver && !poopFalling;
      }
      return { want, snap: g.snapshot() };
    });
    if (onTick) await onTick(st.snap);
    if (cond(st.snap)) { await setHold(false); return st.snap; }
    if (st.snap.phase === "hit") { await setHold(false); return st.snap; }
    await setHold(st.want);
    if (Date.now() - t0 > timeout) throw new Error("drive timeout " + JSON.stringify(st.snap));
    await page.waitForTimeout(55);
  }
}

await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
await page.waitForTimeout(900);
console.log("title:", await page.title());
console.log("hook:", await page.evaluate(() => typeof window.__xiaobai === "object"));
await page.screenshot({ path: prefix + "-start.png" });

// 1) Blind immediate dash -> bottle hit.
await page.click("#card-btn");
await page.keyboard.down("ArrowRight");
const hit = await waitPhase("hit");
await page.keyboard.up("ArrowRight");
console.log("blind dash:", JSON.stringify(hit));
await page.waitForTimeout(800);
await page.screenshot({ path: prefix + "-bottle-hit.png" });

// 2) Retry (porch checkpoint), watch the airship come over dropping poop.
await page.waitForTimeout(600);
await page.click("#card-btn");
await page.waitForFunction(
  () => { const a = window.__xiaobai.snapshot().airship; return a && a > 900 && a < 1120; },
  null, { timeout: 30000 });
await page.waitForTimeout(500); // poop mid-fall with shadow + flies
await page.screenshot({ path: prefix + "-airship.png" });
console.log("airship shot:", JSON.stringify(await snap()));

// 3) Staged dash to the tree checkpoint, screenshot the mid-road.
const atTree = await driveUntil((s) => s.x >= 895);
console.log("at tree:", JSON.stringify(atTree));

// 4) Poop near-miss + splat, then poop-on-head hit. Deterministic setup
// via the scene hook (organic poop hits are covered by bot playtest):
// clock set just before a lane drop, Xiaobai standing by the landing spot.
async function poopSetup(playerX) {
  await page.evaluate((px) => {
    const g = window.__xiaobai.scene.game_;
    g.time = 2.0; g.cycle = 99; g.spawnIdx = 0; // no bottle spawns
    g.phase = "playing"; g.hitKind = null; g.phaseTime = 0;
    g.bottles = [];
    g.player.x = px; g.player.vx = 0;
    g.prevShipX = 650 + 330 * 1.4; g.prevShipPass = 0;
  }, playerX);
}
await poopSetup(1255); // poop lands ~1210: near miss + splat beside her
await page.waitForTimeout(1400);
await page.screenshot({ path: prefix + "-poop-nearmiss.png" });
console.log("poop near-miss:", JSON.stringify(await snap()));

await poopSetup(1210); // poop lands on her head
const poopHit = await waitPhase("hit");
console.log("poop hit:", JSON.stringify(poopHit));
await page.waitForTimeout(850);
await page.screenshot({ path: prefix + "-poop-hit.png" });

// 5) Retry must resume at the tree checkpoint (x=900), then staged to win.
await page.waitForTimeout(600);
await page.click("#card-btn");
await page.waitForTimeout(250);
const resumed = await snap();
console.log("checkpoint retry:", JSON.stringify(resumed));
let midShot = false;
const win = await driveUntil((s) => s.phase === "win", 120000, async (s) => {
  if (!midShot && s.x > 1580 && s.x < 1760) {
    midShot = true;
    await page.screenshot({ path: prefix + "-mid.png" });
  }
});
console.log("staged win:", JSON.stringify(win));
await page.waitForTimeout(600);
await page.screenshot({ path: prefix + "-win.png" });

// 6) Touch hold button moves her; phone viewport fits without overflow.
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
const ok = hit.phase === "hit" && poopHit.hitKind === "poop" &&
  resumed.x === 900 && win.phase === "win" &&
  after.x > before.x + 40 && errors.length === 0 &&
  overflow.sw <= overflow.iw + 1 && overflow.sh <= overflow.ih + 1;
console.log(ok ? "BROWSER TEST OK" : "BROWSER TEST FAILED");
process.exit(ok ? 0 : 1);
