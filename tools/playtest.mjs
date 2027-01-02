// Bot playtest: proves the 3x level is passable with timing, punishes a
// blind dash, safe spots are safe from bottles+poop, standing under the
// airship gets pooped, and checkpoint retry resumes mid-road.
// Run: node tools/playtest.mjs
import { Game, AIRSHIP, inSafeZone, GOAL_X } from "../js/logic.js";

const DT = 1 / 240;
const TARGETS = [900, 1660, 2390, GOAL_X];
function run(policy, { seed = 1, jitter = true, max = 90 } = {}) {
  const g = new Game({ seed, jitter });
  g.start();
  for (let t = 0; t < max; t += DT) {
    g.step(policy(g, t), DT);
    if (g.phase === "hit" || g.phase === "win")
      return { phase: g.phase, t: g.time, x: g.player.x, kind: g.hitKind, game: g };
  }
  return { phase: g.phase, t: g.time, x: g.player.x, game: g };
}

let failures = 0;
const check = (name, ok, extra = "") => {
  console.log((ok ? "ok  " : "FAIL") + " " + name + (extra ? " — " + extra : ""));
  if (!ok) failures++;
};

// Blind dash: should (almost) always be hit.
let blindWins = 0;
for (let seed = 1; seed <= 60; seed++)
  if (run(() => ({ right: true }), { seed }).phase === "win") blindWins++;
check("blind immediate dash is punished", blindWins === 0, blindWins + "/60 wins");

// Patient staged dash (quiet tail + no airship overhead): always passes.
function staged(g) {
  const p = g.player;
  const ti = TARGETS.findIndex((tx) => p.x < tx - 5);
  if (ti < 0) return { right: true };
  if (!inSafeZone(p.x)) return { right: true };
  const phase = g.time % 7.4;
  const ship = g.airship;
  const shipOver = ship.active && ship.x > p.x - 80 && ship.x < TARGETS[ti] + 120;
  const poopFalling = g.bottles.some(
    (b) => b.kind === "poop" && b.x > p.x && b.x < TARGETS[ti] + 60);
  return { right: phase >= 4.7 && phase < 5.4 && !shipOver && !poopFalling };
}
let patientWins = 0, patientTime = 0;
for (let seed = 1; seed <= 60; seed++) {
  const r = run(staged, { seed });
  if (r.phase === "win") { patientWins++; patientTime += r.t; }
}
check("patient staged dash passes", patientWins === 60,
  patientWins + "/60 wins, avg " + (patientTime / Math.max(1, patientWins)).toFixed(1) + "s");

// Reactive bot, no pattern knowledge: run right, dodge away from any
// hazard about to land on her, pause before a shadow just ahead.
function reactive(g) {
  const p = g.player;
  for (const b of g.bottles) {
    const tLand = Math.sqrt(Math.max(0, 2 * (612 - b.y)) / b.gravity);
    const dx = b.x + (b.vx || 0) * tLand - p.x;
    if (b.y > 330 && Math.abs(dx) < 55) return dx >= 0 ? { left: true } : { right: true };
    if (b.y > 210 && dx > 18 && dx < 118) return {};
  }
  return { right: true };
}
let reactiveWins = 0;
for (let seed = 1; seed <= 60; seed++)
  if (run(reactive, { seed }).phase === "win") reactiveWins++;
check("reactive stop-and-go bot passes", reactiveWins >= 45, reactiveWins + "/60 wins");

// One nonstop dash at the best timing still usually fails.
let dashWins = 0;
for (let w = 0; w < 7.4; w += 0.1)
  if (run((g, t) => ({ right: t >= w }), { jitter: false, max: 25 }).phase === "win")
    dashWins++;
check("single nonstop dash usually fails", dashWins <= 25, dashWins + "/74 timings win");

// Standing in the open gets hit (poop stretch included); safe spots safe.
for (const [x, want] of [[165, "playing"], [900, "playing"], [1660, "playing"],
                         [2390, "playing"], [430, "hit"], [1200, "hit"], [2600, "hit"]]) {
  const r = run((g, t) => {
    if (t < DT) { g.player.x = x; g.player.vx = 0; }
    return {};
  }, { jitter: false, max: AIRSHIP.period * 2 });
  check("standing at x=" + x, r.phase === want, r.phase + (r.kind ? " by " + r.kind : ""));
}

// Checkpoint retry resumes at the tree and can finish.
{
  const g = new Game({ seed: 3, jitter: true });
  g.start();
  for (let t = 0; t < 30 && g.player.x < 900; t += DT)
    g.step({ right: g.time >= 4.7 }, DT);
  g.player.x = 1200; g.player.vx = 0;
  for (let t = 0; t < 40 && g.phase === "playing"; t += DT) g.step({}, DT);
  const hitKind = g.hitKind;
  g.retry();
  const resumed = g.player.x;
  for (let t = 0; t < 90 && g.phase === "playing"; t += DT) g.step(staged(g), DT);
  check("checkpoint retry resumes at tree and finishes",
    resumed === 900 && g.phase === "win", "hit by " + hitKind + ", resumed x=" + resumed);
}

// ---- Level 2: jump to dodge inside the intestine ----
import { LEVEL2 } from "../js/levels.js";
function l2Bot(g) {
  const p = g.player;
  const safe = LEVEL2.safeZones.find((z) => p.x >= z.x0 && p.x <= z.x1);
  if (safe && p.grounded) {
    const next = LEVEL2.safeZones.find((z) => z.respawnX > safe.respawnX);
    if (next && g.rollers.some((r) => r.x > p.x + 40 && r.x < next.x0)) return {};
  }
  let jump = false;
  if (p.grounded) {
    for (const r of g.rollers) if (r.x - p.x > -20 && r.x - p.x < 215) jump = true;
    for (const pool of LEVEL2.hazard.acid)
      if (pool.x0 - p.x > -10 && pool.x0 - p.x < 125) jump = true;
  }
  return { right: true, jump };
}
function runL2(policy, { x = null, max = 60 } = {}) {
  const g = new Game({ level: LEVEL2, seed: 1 });
  g.start();
  if (x != null) { g.player.x = x; g.player.vx = 0; }
  for (let t = 0; t < max; t += DT) {
    g.step(policy(g, t), DT);
    if (g.phase !== "playing") break;
  }
  return g;
}
{
  const noJump = runL2(() => ({ right: true }));
  check("L2 running without jumping fails (acid)",
        noJump.phase === "hit" && noJump.hitKind === "acid",
        `x=${Math.round(noJump.player.x)} kind=${noJump.hitKind}`);
  const bot = runL2(l2Bot);
  check("L2 timed-jump bot wins", bot.phase === "win",
        `time=${bot.time.toFixed(1)}s nearMisses=${bot.nearMisses}`);
  // jump timing tolerance: early and late triggers also pass
  for (const [label, dist] of [["early", 290], ["late", 150]]) {
    const g = runL2((gg) => {
      const p = gg.player;
      const safe = LEVEL2.safeZones.find((z) => p.x >= z.x0 && p.x <= z.x1);
      if (safe && p.grounded) {
        const next = LEVEL2.safeZones.find((z) => z.respawnX > safe.respawnX);
        if (next && gg.rollers.some((r) => r.x > p.x + 40 && r.x < next.x0)) return {};
      }
      let jump = false;
      if (p.grounded) {
        for (const r of gg.rollers) if (r.x - p.x > -20 && r.x - p.x < dist) jump = true;
        for (const pool of LEVEL2.hazard.acid)
          if (pool.x0 - p.x > -10 && pool.x0 - p.x < 125) jump = true;
      }
      return { right: true, jump };
    });
    check(`L2 ${label}-jump bot wins`, g.phase === "win",
          `x=${Math.round(g.player.x)} kind=${g.hitKind}`);
  }
  const stand = runL2(() => ({}), { x: 760, max: 14 });
  check("L2 standing in roller path fails", stand.phase === "hit",
        `kind=${stand.hitKind}`);
  let foldsSafe = true;
  for (const z of LEVEL2.safeZones.slice(0, 4)) {
    const g = runL2(() => ({}), { x: z.respawnX, max: 14 });
    if (g.phase !== "playing") foldsSafe = false;
  }
  check("L2 fold checkpoints safe for 14s", foldsSafe);
  // checkpoint retry inside level 2, then win
  const g = new Game({ level: LEVEL2, seed: 1 });
  g.start();
  for (let t = 0; t < 30 && g.player.x < 1065; t += DT) g.step(l2Bot(g), DT);
  g.player.x = 1480; g.player.vx = 0; g.gates[1].nextAt = g.time + 0.05;
  for (let t = 0; t < 10 && g.phase === "playing"; t += DT) g.step({}, DT);
  const hitOk = g.phase === "hit";
  g.retry();
  const retryOk = g.level.id === "level2" && g.player.x === 1065;
  for (let t = 0; t < 60 && g.phase === "playing"; t += DT) g.step(l2Bot(g), DT);
  check("L2 hit -> retry at fold -> win", hitOk && retryOk && g.phase === "win",
        `hit=${hitOk} retry=${retryOk} phase=${g.phase}`);
}

// ---- Level 3: sewer, crouch under bats, jump rats ----
import { LEVEL3 } from "../js/levels.js";
function l3Bot(g) {
  const p = g.player;
  const bat = g.bats.find((b) => b.x - p.x > -70 && b.x - p.x < 300);
  const rat = g.rollers.find((r) => r.x - p.x > 0 && r.x - p.x < 215);
  return { right: !bat, crouch: !!bat && !rat, jump: !!rat };
}
function runL3(policy, { x = null, max = 60 } = {}) {
  const g = new Game({ level: LEVEL3, seed: 1 });
  g.start();
  if (x != null) { g.player.x = x; g.player.vx = 0; }
  for (let t = 0; t < max; t += DT) {
    g.step(policy(g, t), DT);
    if (g.phase !== "playing") break;
  }
  return g;
}
{
  const bot = runL3(l3Bot);
  check("L3 crouch/jump bot wins", bot.phase === "win",
        `time=${bot.time.toFixed(1)}s nearMisses=${bot.nearMisses}`);
  const shuffle = runL3((g) => {
    const p = g.player;
    const bat = g.bats.find((b) => b.x - p.x > -70 && b.x - p.x < 340);
    const rat = g.rollers.find((r) => r.x - p.x > 0 && r.x - p.x < 215);
    return { right: true, crouch: !!bat && !rat, jump: !!rat };
  });
  check("L3 crouch-shuffle bot wins", shuffle.phase === "win",
        `x=${Math.round(shuffle.player.x)} kind=${shuffle.hitKind}`);
  const noCrouch = runL3((g) => ({
    right: true,
    jump: g.rollers.some((r) => r.x - g.player.x > 0 && r.x - g.player.x < 215),
  }));
  check("L3 never crouching fails (bat)",
        noCrouch.phase === "hit" && noCrouch.hitKind === "bat",
        `x=${Math.round(noCrouch.player.x)}`);
  const noJump = runL3((g) => {
    const bat = g.bats.find((b) => b.x - g.player.x > -70 && b.x - g.player.x < 300);
    return { right: !bat, crouch: !!bat };
  });
  check("L3 never jumping fails (rat)",
        noJump.phase === "hit" && noJump.hitKind === "rat",
        `x=${Math.round(noJump.player.x)}`);
  let safeOk = true;
  for (const z of LEVEL3.safeZones.slice(0, 4)) {
    const g = runL3(() => ({}), { x: z.respawnX, max: 16 });
    if (g.phase !== "playing") safeOk = false;
  }
  check("L3 checkpoints safe for 16s", safeOk);
  for (const [x, kind] of [[650, "bat"], [1500, "rat"], [2300, "bat"], [2950, "bat"]]) {
    const g = runL3(() => ({}), { x, max: 16 });
    check(`L3 standing open x=${x} hit by ${kind}`,
          g.phase === "hit" && g.hitKind === kind, `kind=${g.hitKind}`);
  }
  const g = new Game({ level: LEVEL3, seed: 1 });
  g.start();
  for (let t = 0; t < 30 && g.player.x < 1135; t += DT) g.step(l3Bot(g), DT);
  g.player.x = 1500; g.player.vx = 0;
  for (let t = 0; t < 10 && g.phase === "playing"; t += DT) g.step({}, DT);
  const hitOk = g.phase === "hit" && g.hitKind === "rat";
  g.retry();
  const retryOk = g.level.id === "level3" && g.player.x === 1135;
  for (let t = 0; t < 60 && g.phase === "playing"; t += DT) g.step(l3Bot(g), DT);
  check("L3 hit -> retry at grate -> win",
        hitOk && retryOk && g.phase === "win",
        `hit=${hitOk} retry=${retryOk} phase=${g.phase}`);
}

import { LEVEL4 } from "../js/levels.js";
function l4Bot(g) {
  const p = g.player;
  const fish = g.fish.some((f) => f.x - p.x > 0 && f.x - p.x < 235);
  const safe = g.level.safeZones.find((z) => p.x >= z.x0 && p.x <= z.x1);
  if (safe && p.grounded) {
    const next = g.level.safeZones.find((z) => z.respawnX > safe.respawnX);
    const ship = g.airship;
    if (next && ship.active && ship.x > p.x - 60 && ship.x < next.x0 + 340)
      return {};
    if (next && g.bottles.some(
      (b) => b.kind === "poop" && b.x > p.x - 40 && b.x < next.x0 + 60))
      return {};
  }
  let right = true, left = false;
  for (const poop of g.bottles) {
    if (poop.kind !== "poop" || !p.grounded || fish) continue;
    const tLand = Math.sqrt(Math.max(0, 2 * (560 - poop.y)) / poop.gravity);
    const land = poop.x + poop.vx * tLand;
    if (Math.abs(land - p.x) < 100) {
      if (land >= p.x) left = true;
      if (Math.abs(land - p.x) < 55) right = false;
    }
  }
  return { right: right && !left, left, jump: fish && p.grounded };
}
function runL4(policy, { x = null, max = 90 } = {}) {
  const g = new Game({ level: LEVEL4, seed: 1 });
  g.start();
  if (x != null) { g.player.x = x; g.player.vx = 0; }
  for (let t = 0; t < max; t += DT) {
    g.step(policy(g, t), DT);
    if (g.phase !== "playing") break;
  }
  return g;
}
{
  const bot = runL4(l4Bot);
  check("L4 leap/poop-dodge bot wins", bot.phase === "win",
        `time=${bot.time.toFixed(1)}s nearMisses=${bot.nearMisses}`);
  const swim = runL4(() => ({ right: true }));
  check("L4 swim-only fails (fish)",
        swim.phase === "hit" && swim.hitKind === "fish",
        `x=${Math.round(swim.player.x)}`);
  const leap = runL4((g) => ({ right: true, jump: g.player.grounded }));
  check("L4 leaping constantly fails", leap.phase === "hit",
        `kind=${leap.hitKind} x=${Math.round(leap.player.x)}`);
  let safeOk = true;
  for (const z of LEVEL4.safeZones.slice(0, 4)) {
    const g = runL4(() => ({}), { x: z.respawnX, max: 28 });
    if (g.phase !== "playing") safeOk = false;
  }
  check("L4 buoy/rock checkpoints safe for 28s", safeOk);
  for (const x of [650, 1500, 2300, 2950]) {
    const g = runL4(() => ({}), { x, max: 16 });
    check(`L4 standing open x=${x} chomped`,
          g.phase === "hit" && g.hitKind === "fish", `kind=${g.hitKind}`);
  }
  const g = new Game({ level: LEVEL4, seed: 1 });
  g.start();
  for (let t = 0; t < 30 && g.player.x < 1135; t += DT) g.step(l4Bot(g), DT);
  g.player.x = 1500; g.player.vx = 0;
  for (let t = 0; t < 10 && g.phase === "playing"; t += DT) g.step({}, DT);
  const hitOk = g.phase === "hit" && g.hitKind === "fish";
  g.retry();
  const retryOk = g.level.id === "level4" && g.player.x === 1135;
  for (let t = 0; t < 90 && g.phase === "playing"; t += DT) g.step(l4Bot(g), DT);
  check("L4 hit -> retry at buoy -> win",
        hitOk && retryOk && g.phase === "win",
        `hit=${hitOk} retry=${retryOk} phase=${g.phase}`);
}

console.log(failures ? "PLAYTEST FAILED" : "PLAYTEST OK");
process.exit(failures ? 1 : 0);
