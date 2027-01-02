// Headless browser playtest: loads the page, checks console errors, plays
// Level 1 (blind dash -> bottle hit -> retry -> staged dash via safe
// spots -> poop near-miss/hit tableau -> checkpoint retry -> win ->
// celebrate -> big-mouth monster swallow cutscene -> Level 2 card), then
// Level 2 in the intestine (jump bot -> fold checkpoint -> roller hit ->
// checkpoint retry -> jump bot to exit -> drops out with the monster's
// poop -> Level 3 card), then Level 3 in the sewer (crouch under bats ->
// jump rats -> hit -> checkpoint retry -> outflow pipe -> fall into the
// sea -> Level 4 card), then Level 4 in the sea (swim -> leap monster
// fish -> airship poop -> fish hit -> buoy retry -> shore -> fierce
// boyfriend pulls her into the office building -> To be continued ->
// Again back to Level 1), taps hold/Jump/Crouch buttons,
// screenshots desktop + phone.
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
// Level 3 crouch/jump bot, polled in-page.
let holdingDown = false;
async function setHoldDown(on) {
  if (on === holdingDown) return;
  holdingDown = on;
  if (on) await page.keyboard.down("ArrowDown");
  else await page.keyboard.up("ArrowDown");
}
async function driveSewerUntil(cond, timeout = 60000, onTick = null) {
  const t0 = Date.now();
  for (;;) {
    const st = await page.evaluate(() => {
      const g = window.__xiaobai.scene.game_;
      const p = g.player;
      const bat = g.bats.find((b) => b.x - p.x > -70 && b.x - p.x < 300);
      const rat = g.rollers.find((r) => r.x - p.x > 0 && r.x - p.x < 215);
      return {
        want: !bat, crouch: !!bat && !rat, jump: !!rat,
        batDx: bat ? bat.x - p.x : null, ratDx: rat ? rat.x - p.x : null,
        snap: window.__xiaobai.snapshot(),
      };
    });
    if (onTick) await onTick(st);
    if (cond(st.snap)) { await setHold(false); await setHoldDown(false); return st.snap; }
    if (st.snap.phase === "hit") { await setHold(false); await setHoldDown(false); return st.snap; }
    await setHold(st.want);
    await setHoldDown(st.crouch);
    if (st.jump) {
      await setHoldDown(false);
      await setHold(true);
      await page.keyboard.down("ArrowUp");
      await page.waitForTimeout(70);
      await page.keyboard.up("ArrowUp");
    }
    if (Date.now() - t0 > timeout) throw new Error("sewer drive timeout " + JSON.stringify(st.snap));
    await page.waitForTimeout(45);
  }
}
// Level 4 swim/leap bot, polled in-page (leap fish, dodge poop shadows,
// wait at buoys while the airship is over the next stretch).
async function driveSeaUntil(cond, timeout = 90000, onTick = null) {
  const t0 = Date.now();
  for (;;) {
    const st = await page.evaluate(() => {
      const g = window.__xiaobai.scene.game_;
      const p = g.player;
      const fishDx = Math.min(...g.fish.map((f) => f.x - p.x).filter((d) => d > 0), 9999);
      const fish = fishDx < 235;
      const safe = g.level.safeZones.find((z) => p.x >= z.x0 && p.x <= z.x1);
      let want = true, left = false;
      if (safe && p.grounded) {
        const next = g.level.safeZones.find((z) => z.respawnX > safe.respawnX);
        const ship = g.airship;
        if (next && ship.active && ship.x > p.x - 60 && ship.x < next.x0 + 340)
          want = false;
        if (next && g.bottles.some(
          (b) => b.kind === "poop" && b.x > p.x - 40 && b.x < next.x0 + 60))
          want = false;
      }
      let poopNear = false;
      for (const poop of g.bottles) {
        if (poop.kind !== "poop" || !p.grounded || fish) continue;
        const tLand = Math.sqrt(Math.max(0, 2 * (560 - poop.y)) / poop.gravity);
        const land = poop.x + poop.vx * tLand;
        if (Math.abs(land - p.x) < 100) {
          poopNear = true;
          if (land >= p.x) left = true;
          if (Math.abs(land - p.x) < 55) want = false;
        }
      }
      return {
        want: want && !left, left, jump: fish && p.grounded,
        fishDx, poopNear,
        shipX: g.airship.active ? Math.round(g.airship.x) : null,
        snap: window.__xiaobai.snapshot(),
      };
    });
    if (onTick) await onTick(st);
    if (cond(st.snap)) { await setHold(false); await setHoldLeft(false); return st.snap; }
    if (st.snap.phase === "hit") { await setHold(false); await setHoldLeft(false); return st.snap; }
    await setHold(st.want);
    await setHoldLeft(st.left);
    if (st.jump) {
      await setHold(true);
      await page.keyboard.down("ArrowUp");
      await page.waitForTimeout(70);
      await page.keyboard.up("ArrowUp");
    }
    if (Date.now() - t0 > timeout) throw new Error("sea drive timeout " + JSON.stringify(st.snap));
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

// 9) Jump bot to the glowing exit -> drops out with the poop -> Level 3.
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
await page.waitForFunction(
  () => ["fall", "plop", "shake"].includes(window.__xiaobai.snapshot().cut),
  null, { timeout: 20000 });
await page.waitForTimeout(700);
await page.screenshot({ path: prefix + "-poop-drop.png" });
const l3card = await waitUi("level3card");
console.log("level3 card:", JSON.stringify(l3card));
await page.waitForTimeout(350);
await page.screenshot({ path: prefix + "-level3.png" });

// 10) Level 3: crouch under a bat, jump a rat, to the grate checkpoint.
await page.click("#card-btn");
let crouchShot = false, ratShot = false;
let atGrate = null;
for (let attempt = 0; attempt < 3 && !atGrate; attempt++) {
  const r = await driveSewerUntil((s) => s.x >= 1960, 60000, async (st) => {
  if (!crouchShot && st.crouch && st.batDx !== null && st.batDx < 150 && st.batDx > 20) {
    crouchShot = true;
    await page.waitForTimeout(130);
    await page.screenshot({ path: prefix + "-crouch-bat.png" });
  }
  if (!ratShot && st.jump && st.ratDx !== null && st.ratDx < 215) {
    ratShot = true;
    await page.waitForTimeout(170); // mid-jump, rat passing under
    await slowShot(prefix + "-jump-rat.png");
  }
  });
  if (r.phase === "playing" && r.x >= 1960) atGrate = r;
  else { await page.waitForTimeout(900); await page.click("#card-btn"); await page.waitForTimeout(250); }
}
if (!atGrate) throw new Error("level3 grate drive failed 3 attempts");
console.log("level3 grate:", JSON.stringify(atGrate),
            "crouchShot", crouchShot, "ratShot", ratShot);

// 11) Rat hit -> Retry resumes at the grate inside the sewer.
await page.evaluate(() => {
  const g = window.__xiaobai.scene.game_;
  g.player.x = 1500; g.player.vx = 0; g.player.yOff = 0; g.player.grounded = true;
});
const l3hit = await waitPhase("hit");
console.log("level3 hit:", JSON.stringify(l3hit));
await page.waitForTimeout(850);
await page.screenshot({ path: prefix + "-l3hit.png" });
await page.waitForTimeout(500);
await page.click("#card-btn");
await page.waitForTimeout(250);
const l3resumed = await snap();
console.log("level3 retry:", JSON.stringify(l3resumed));

// 12) Crouch/jump bot to the outflow pipe -> fall into the sea -> Again.
let l3win = null;
for (let attempt = 0; attempt < 4 && !l3win; attempt++) {
  const r = await driveSewerUntil((s) => s.phase === "win", 90000);
  console.log("level3 win attempt", attempt + 1, JSON.stringify(r));
  if (r.phase === "win") l3win = r;
  else { await page.waitForTimeout(900); await page.click("#card-btn"); await page.waitForTimeout(250); }
}
if (!l3win) throw new Error("level3 win drive failed 4 attempts");
await page.waitForTimeout(1250);
await page.screenshot({ path: prefix + "-sea-fall.png" });
const seaCard = await waitUi("level4card");
console.log("level4 card:", JSON.stringify(seaCard));
await page.waitForTimeout(350);
await page.screenshot({ path: prefix + "-level4.png" });

// 13) Level 4: swim, leap a monster fish, to the buoy checkpoint.
await page.click("#card-btn");
let swimShot = false, leapShot = false, poopSeaShot = false;
let atBuoy = null;
for (let attempt = 0; attempt < 3 && !atBuoy; attempt++) {
  const r = await driveSeaUntil((s) => s.x >= 1135, 60000, async (st) => {
  if (!swimShot && st.snap.x > 430 && st.snap.grounded) {
    swimShot = true;
    await page.screenshot({ path: prefix + "-swim.png" });
  }
  if (!leapShot && st.jump && st.fishDx < 235) {
    leapShot = true;
    await page.waitForTimeout(190); // mid-leap, fish chomping below
    await slowShot(prefix + "-leap-fish.png");
  }
  if (!poopSeaShot && st.shipX !== null && st.snap.x > 300) {
    poopSeaShot = true;
    await page.screenshot({ path: prefix + "-airship-sea.png" });
  }
  });
  if (r.phase === "playing" && r.x >= 1135) atBuoy = r;
  else { await page.waitForTimeout(900); await page.click("#card-btn"); await page.waitForTimeout(250); }
}
if (!atBuoy) throw new Error("level4 buoy drive failed 3 attempts");
console.log("level4 buoy:", JSON.stringify(atBuoy),
            "swimShot", swimShot, "leapShot", leapShot, "poopSeaShot", poopSeaShot);

// 14) Fish hit -> Retry resumes at the buoy in the sea.
await page.evaluate(() => {
  const g = window.__xiaobai.scene.game_;
  g.player.x = 1500; g.player.vx = 0; g.player.yOff = 0; g.player.grounded = true;
});
const l4hit = await waitPhase("hit");
console.log("level4 hit:", JSON.stringify(l4hit));
await page.waitForTimeout(850);
await page.screenshot({ path: prefix + "-l4hit.png" });
await page.waitForTimeout(500);
await page.click("#card-btn");
await page.waitForTimeout(250);
const l4resumed = await snap();
console.log("level4 retry:", JSON.stringify(l4resumed));

// 15) Swim/leap bot to shore -> boyfriend pulls her into the building ->
// "To be continued…" -> Again back to Level 1.
let l4win = null;
for (let attempt = 0; attempt < 4 && !l4win; attempt++) {
  const r = await driveSeaUntil((s) => s.phase === "win", 120000);
  console.log("level4 win attempt", attempt + 1, JSON.stringify(r));
  if (r.phase === "win") l4win = r;
  else { await page.waitForTimeout(900); await page.click("#card-btn"); await page.waitForTimeout(250); }
}
if (!l4win) throw new Error("level4 win drive failed 4 attempts");
await page.waitForFunction(
  () => ["grab", "pull"].includes(window.__xiaobai.snapshot().cut),
  null, { timeout: 20000 });
await page.waitForTimeout(650);
await page.screenshot({ path: prefix + "-boyfriend.png" });
const endCard = await waitUi("win4");
console.log("end card:", JSON.stringify(endCard));
await page.waitForTimeout(400);
await page.screenshot({ path: prefix + "-continued.png" });
await page.click("#card-btn");
await page.waitForTimeout(400);
const again = await snap();
console.log("again:", JSON.stringify(again));

// 16) Touch hold + Jump/Crouch buttons; phone viewport fits without overflow.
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
await page.evaluate(() => {
  const b = document.getElementById("btn-crouch");
  b.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 9, bubbles: true }));
});
await page.waitForTimeout(450);
const crouched = await snap();
await page.evaluate(() => {
  const b = document.getElementById("btn-crouch");
  b.dispatchEvent(new PointerEvent("pointerup", { pointerId: 9, bubbles: true }));
});
console.log("touch crouchK:", crouched.crouchK);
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
  l2win.phase === "win" && l3card.level === "level3" &&
  l3card.ui === "level3card" && atGrate.phase === "playing" &&
  atGrate.x >= 1960 && crouchShot && ratShot &&
  l3hit.hitKind === "rat" && l3resumed.level === "level3" &&
  l3resumed.x === 1965 && l3win.phase === "win" &&
  seaCard.level === "level4" && seaCard.ui === "level4card" &&
  atBuoy.phase === "playing" && atBuoy.x >= 1135 && swimShot && leapShot &&
  l4hit.hitKind === "fish" && l4resumed.level === "level4" &&
  l4resumed.x === 1135 && l4win.phase === "win" && endCard.ui === "win4" &&
  again.level === "level1" && again.phase === "playing" &&
  after.x > before.x + 40 && maxYOff > 40 && crouched.crouchK > 0.6 &&
  errors.length === 0 &&
  overflow.sw <= overflow.iw + 1 && overflow.sh <= overflow.ih + 1;
console.log(ok ? "BROWSER TEST OK" : "BROWSER TEST FAILED");
process.exit(ok ? 0 : 1);
