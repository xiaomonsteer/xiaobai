// Headless browser playtest: loads the page, checks console errors, plays
// Level 1 (blind dash -> bottle hit -> retry -> staged dash via safe
// spots -> poop near-miss/hit tableau -> checkpoint retry -> win ->
// celebrate -> big-mouth monster swallow cutscene -> Level 2 card), then
// Level 2 in the intestine (jump bot -> fold checkpoint -> roller hit ->
// checkpoint retry -> jump bot to exit -> Again back to Level 1), taps
// the hold + Jump buttons, screenshots desktop + phone.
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
let holdingLeft = false;
async function setHoldLeft(on) {
  if (on === holdingLeft) return;
  holdingLeft = on;
  if (on) await page.keyboard.down("ArrowLeft");
  else await page.keyboard.up("ArrowLeft");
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

// Level 2 jump bot (same policy as bot playtest), polled in-page.
async function driveJumpUntil(cond, timeout = 60000, onTick = null) {
  const t0 = Date.now();
  for (;;) {
    const st = await page.evaluate(() => {
      const g = window.__xiaobai.scene.game_;
      const p = g.player;
      const safe = g.level.safeZones.find((z) => p.x >= z.x0 && p.x <= z.x1);
      let want = true, jump = false, retreat = false;
      if (safe && p.grounded) {
        const next = g.level.safeZones.find((z) => z.respawnX > safe.respawnX);
        if (next && g.rollers.some((r) => r.x > p.x + 40 && r.x < next.x0)) {
          want = false;
          if (p.x > safe.respawnX + 26) retreat = true; // back to fold centre
        }
      }
      if (want && p.grounded) {
        for (const r of g.rollers)
          if (r.x - p.x > -20 && r.x - p.x < 265) jump = true;
        for (const pool of g.level.hazard.acid || [])
          if (pool.x0 - p.x > -10 && pool.x0 - p.x < 125) jump = true;
      }
      return { want, jump, retreat, snap: window.__xiaobai.snapshot() };
    });
    if (onTick) await onTick(st.snap);
    if (cond(st.snap)) { await setHold(false); await setHoldLeft(false); return st.snap; }
    if (st.snap.phase === "hit") { await setHold(false); await setHoldLeft(false); return st.snap; }
    await setHold(st.want);
    await setHoldLeft(st.retreat);
    if (st.jump) {
      await page.keyboard.down("ArrowUp");
      await page.waitForTimeout(80); // a real tap spans frames
      await page.keyboard.up("ArrowUp");
    }
    if (Date.now() - t0 > timeout) throw new Error("jump drive timeout " + JSON.stringify(st.snap));
    await page.waitForTimeout(45);
  }
}
async function slowShot(path) {
  await page.evaluate(() => { window.__xiaobai.scene.scene.pause(); });
  await page.screenshot({ path });
  await page.evaluate(() => { window.__xiaobai.scene.scene.resume(); });
}
async function waitUi(ui, timeout = 20000) {
  const t0 = Date.now();
  for (;;) {
    const s = await snap();
    if (s.ui === ui) return s;
    if (Date.now() - t0 > timeout) throw new Error("timeout waiting ui " + ui + " got " + JSON.stringify(s));
    await page.waitForTimeout(60);
  }
}
async function waitCut(cut, timeout = 20000) {
  const t0 = Date.now();
  for (;;) {
    const s = await snap();
    if (s.cut === cut) return s;
    if (Date.now() - t0 > timeout) throw new Error("timeout waiting cut " + cut + " got " + JSON.stringify(s));
    await page.waitForTimeout(50);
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

// 6) Celebration -> big-mouth monster swallow -> Level 2 card.
await waitCut("celebrate");
await page.waitForTimeout(650);
await page.screenshot({ path: prefix + "-celebrate.png" });
await waitCut("monster");
await page.waitForTimeout(480);
await page.screenshot({ path: prefix + "-monster.png" });
console.log("monster:", JSON.stringify(await snap()));
await page.waitForFunction(
  () => ["gulp", "burp"].includes(window.__xiaobai.snapshot().cut),
  null, { timeout: 20000 });
await page.waitForTimeout(150);
await page.screenshot({ path: prefix + "-gulp.png" });
const l2card = await waitUi("level2card");
console.log("level2 card:", JSON.stringify(l2card));
await page.waitForTimeout(350);
await page.screenshot({ path: prefix + "-level2.png" });

// 7) Level 2: jump bot to the first fold (jump + acid screenshots).
await page.click("#card-btn");
let jumpShot = false, acidShot = false;
const atFold = await driveJumpUntil((s) => s.x >= 1060, 60000, async (s) => {
  if (!jumpShot && !s.grounded && s.yOff > 110 && s.x > 380 && s.x < 900) {
    jumpShot = true;
    await slowShot(prefix + "-jump.png");
  }
  if (!acidShot && s.x > 400 && s.x < 500 && s.grounded) {
    acidShot = true;
    await slowShot(prefix + "-acid.png");
  }
});
console.log("level2 fold:", JSON.stringify(atFold));

// 8) Roller hit -> Retry resumes at the fold inside the intestine.
// Deterministic gate timing via hook (organic hits covered by bot playtest).
await page.evaluate(() => {
  const g = window.__xiaobai.scene.game_;
  g.player.x = 1480; g.player.vx = 0; g.player.yOff = 0; g.player.grounded = true;
  g.gates[1].nextAt = g.time + 0.05;
});
const l2hit = await waitPhase("hit");
console.log("level2 hit:", JSON.stringify(l2hit));
await page.waitForTimeout(850);
await page.screenshot({ path: prefix + "-l2hit.png" });
await page.waitForTimeout(500);
await page.click("#card-btn");
await page.waitForTimeout(250);
const l2resumed = await snap();
console.log("level2 retry:", JSON.stringify(l2resumed));

// 9) Jump bot to the glowing exit -> You made it -> Again = Level 1.
let l2win = null;
for (let attempt = 0; attempt < 4 && !l2win; attempt++) {
  const r = await driveJumpUntil((s) => s.phase === "win", 90000, async (s) => {
    if (s.x > 2880 && s.x < 3060 && !globalThis.__exitShot) {
      globalThis.__exitShot = true;
      await slowShot(prefix + "-exit.png");
    }
  });
  console.log("level2 win attempt", attempt + 1, JSON.stringify(r));
  if (r.phase === "win") l2win = r;
  else { await page.waitForTimeout(900); await page.click("#card-btn"); await page.waitForTimeout(250); }
}
if (!l2win) throw new Error("level2 win drive failed 4 attempts");
console.log("level2 win:", JSON.stringify(l2win));
await page.waitForTimeout(1400);
await page.screenshot({ path: prefix + "-l2win.png" });
await page.click("#card-btn");
await page.waitForTimeout(400);
const again = await snap();
console.log("again:", JSON.stringify(again));

// 10) Touch hold + Jump buttons; phone viewport fits without overflow.
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(500);
const before = await snap();
const btn = await page.locator("#btn-right").boundingBox();
await page.touchscreen.tap(btn.x + btn.width / 2, btn.y + btn.height / 2).catch(() => {});
await page.evaluate(() => {
  const b = document.getElementById("btn-right");
  b.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 7, bubbles: true }));
});
await page.waitForTimeout(350);
await page.evaluate(() => {
  const b = document.getElementById("btn-jump");
  b.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 8, bubbles: true }));
});
await page.waitForTimeout(120);
await page.evaluate(() => {
  const b = document.getElementById("btn-jump");
  b.dispatchEvent(new PointerEvent("pointerup", { pointerId: 8, bubbles: true }));
});
let maxYOff = 0;
for (let i = 0; i < 10; i++) {
  const s = await snap();
  maxYOff = Math.max(maxYOff, s.yOff);
  await page.waitForTimeout(60);
}
await page.evaluate(() => {
  const b = document.getElementById("btn-right");
  b.dispatchEvent(new PointerEvent("pointerup", { pointerId: 7, bubbles: true }));
});
const after = await snap();
console.log("touch hold moved:", before.x, "->", after.x, after.phase, "maxYOff", Math.round(maxYOff));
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
  l2card.level === "level2" && l2card.ui === "level2card" &&
  atFold.phase === "playing" && atFold.x >= 1060 &&
  ["meatball", "corn", "chili"].includes(l2hit.hitKind) &&
  l2resumed.level === "level2" && l2resumed.x === 1065 &&
  l2win.phase === "win" && again.level === "level1" && again.phase === "playing" &&
  after.x > before.x + 40 && maxYOff > 40 && errors.length === 0 &&
  overflow.sw <= overflow.iw + 1 && overflow.sh <= overflow.ih + 1;
console.log(ok ? "BROWSER TEST OK" : "BROWSER TEST FAILED");
process.exit(ok ? 0 : 1);
