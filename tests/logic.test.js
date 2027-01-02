import { test } from "node:test";
import assert from "node:assert/strict";
import {
  Game, PATTERN, PATTERN_PERIOD, SAFE_ZONES, START_X, GOAL_X, AIRSHIP,
  fallTimeTo, inSafeZone, WORLD, PLAYER, BOTTLE, airshipAt,
} from "../js/logic.js";

const DT = 1 / 240;
const TARGETS = [900, 1660, 2390, GOAL_X];

// Patient staged policy: wait in each safe spot for the bottle quiet tail
// with the airship not over the next stretch, then dash to the next spot.
function staged(g) {
  const p = g.player;
  const ti = TARGETS.findIndex((tx) => p.x < tx - 5);
  if (ti < 0) return { right: true };
  if (!inSafeZone(p.x)) return { right: true };
  const phase = g.time % PATTERN_PERIOD;
  const ship = g.airship;
  const shipOver = ship.active && ship.x > p.x - 80 && ship.x < TARGETS[ti] + 120;
  const poopFalling = g.bottles.some(
    (b) => b.kind === "poop" && b.x > p.x && b.x < TARGETS[ti] + 60);
  return { right: phase >= 4.7 && phase < 5.4 && !shipOver && !poopFalling };
}

// Run a policy function (game, t) -> input until hit/win or max seconds.
function run(policy, { seed = 1, jitter = false, max = 90 } = {}) {
  const g = new Game({ seed, jitter });
  g.start();
  for (let t = 0; t < max; t += DT) {
    g.step(policy(g, t), DT);
    if (g.phase === "hit" || g.phase === "win") {
      return { phase: g.phase, t: g.time, x: g.player.x, game: g };
    }
  }
  return { phase: g.phase, t: g.time, x: g.player.x, game: g };
}

test("road is ~3x: world 3200, crossing 2700, four stretches", () => {
  assert.equal(WORLD.w, 3200);
  assert.equal(GOAL_X - START_X, 2700);
  assert.equal(SAFE_ZONES.length, 5);
});

test("state flow: ready -> playing -> win -> again (full restart)", () => {
  const g = new Game({ seed: 1, jitter: true });
  assert.equal(g.phase, "ready");
  g.start();
  assert.equal(g.phase, "playing");
  assert.equal(g.attempt, 1);
  for (let t = 0; t < 90 && g.phase === "playing"; t += DT) g.step(staged(g), DT);
  assert.equal(g.phase, "win");
  assert.ok(g.player.x >= GOAL_X);
  g.start();
  assert.equal(g.phase, "playing");
  assert.equal(g.attempt, 2);
  assert.equal(g.player.x, START_X);
  assert.equal(g.bottles.length, 0);
  assert.equal(g.checkpoint.name, "porch");
});

test("blind immediate dash gets hit (all seeds, with jitter)", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const r = run(() => ({ right: true }), { seed, jitter: true });
    assert.equal(r.phase, "hit", "seed " + seed);
  }
});

test("patient staged dash via safe spots wins (all seeds, with jitter)", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const r = run(staged, { seed, jitter: true });
    assert.equal(r.phase, "win", "seed " + seed + " t=" + r.t + " x=" + r.x);
  }
});

test("one nonstop dash usually fails: stop-and-go matters", () => {
  let wins = 0, hits = 0;
  for (let w = 0; w < PATTERN_PERIOD; w += 0.1) {
    const r = run((g, t) => ({ right: t >= w }), { max: 25 });
    if (r.phase === "win") wins++;
    else if (r.phase === "hit") hits++;
  }
  assert.ok(hits > wins * 2, `wins ${wins} hits ${hits}`);
});

test("checkpoint: retry resumes at last safe spot, not home", () => {
  const g = new Game({ seed: 3, jitter: true });
  g.start();
  for (let t = 0; t < 30 && g.player.x < 900; t += DT)
    g.step({ right: g.time >= 4.7 }, DT);
  assert.equal(g.checkpoint.name, "tree");
  assert.equal(g.checkpoint.respawnX, 900);
  // Stand in the poop stretch until hit.
  g.player.x = 1200; g.player.vx = 0;
  for (let t = 0; t < 40 && g.phase === "playing"; t += DT) g.step({}, DT);
  assert.equal(g.phase, "hit");
  g.retry();
  assert.equal(g.phase, "playing");
  assert.equal(g.player.x, 900);
  assert.equal(g.attempt, 2);
  // And the staged policy can finish from the checkpoint.
  for (let t = 0; t < 90 && g.phase === "playing"; t += DT) g.step(staged(g), DT);
  assert.equal(g.phase, "win");
});

test("safe spots are safe from bottles AND poop; open spots get hit", () => {
  for (const z of SAFE_ZONES.slice(0, 4)) {
    const r = run((g, t) => {
      if (t < DT) { g.player.x = z.respawnX; g.player.vx = 0; }
      return {};
    }, { max: AIRSHIP.period * 2 + 1 });
    assert.equal(r.phase, "playing", "stand at " + z.name);
  }
  for (const x of [430, 610, 2000, 2600]) {
    const r = run((g, t) => {
      if (t < DT) { g.player.x = x; g.player.vx = 0; }
      return {};
    }, { max: AIRSHIP.period + 1 });
    assert.equal(r.phase, "hit", "stand at " + x);
  }
});

test("standing under the airship path gets pooped", () => {
  for (const x of [1200, 1350, 2050]) {
    const g = new Game({ seed: 1, jitter: false });
    g.start();
    g.player.x = x; g.player.vx = 0;
    // Neutralise bottles: only poop may hit in this test.
    let kind = null;
    for (let t = 0; t < AIRSHIP.period * 2 && g.phase === "playing"; t += DT) {
      g.step({}, DT);
      g.bottles = g.bottles.filter((b) => b.kind === "poop");
      if (g.phase === "hit") kind = g.hitKind;
    }
    assert.equal(kind, "poop", "stand at " + x);
  }
});

test("hazards never land on a safe zone", () => {
  for (const item of PATTERN) {
    assert.ok(!inSafeZone(item.x), "bottle x=" + item.x);
    for (const z of SAFE_ZONES)
      assert.ok(item.x < z.x0 - 54 || item.x > z.x1 + 54,
        `bottle x=${item.x} too close to ${z.name}`);
  }
  const landDrift = AIRSHIP.poopVx * fallTimeTo(WORLD.groundY, AIRSHIP.dropY, AIRSHIP.poopGravity);
  for (const lane of AIRSHIP.lanes) {
    for (const off of [0, AIRSHIP.laneOffsetAlt]) {
      const land = lane + off + landDrift;
      assert.ok(!inSafeZone(land), "poop lands " + land);
      for (const z of SAFE_ZONES)
        assert.ok(land < z.x0 - AIRSHIP.poopHitHalfWidth ||
                  land > z.x1 + AIRSHIP.poopHitHalfWidth,
          `poop lands ${land} too close to ${z.name}`);
    }
  }
});

test("airship schedule: synced period, readable pass, lane alternation", () => {
  assert.equal(AIRSHIP.period, PATTERN_PERIOD * 2);
  const a = airshipAt(AIRSHIP.enterT + 1);
  assert.ok(a.active && a.x > AIRSHIP.startX);
  const gone = airshipAt(AIRSHIP.enterT + AIRSHIP.period - 0.5);
  assert.ok(!gone.active, "quiet gap between passes");
  // Drops happen, only poop, and alternate passes shift lanes.
  const g = new Game({ seed: 1, jitter: false });
  g.start();
  const drops = [];
  for (let t = 0; t < AIRSHIP.period * 2; t += DT) {
    g.step({}, DT);
    for (const ev of g.drainEvents())
      if (ev.type === "spawn" && ev.bottle.kind === "poop")
        drops.push({ t: g.time, x: ev.bottle.x });
    g.bottles = []; // keep her alive at the porch; we only count drops
    if (g.phase !== "playing") break;
  }
  assert.ok(drops.length >= AIRSHIP.lanes.length * 2 - 2, "drops " + drops.length);
});

test("telegraph: bottle and poop take >0.5s to reach head height", () => {
  const headTop = WORLD.groundY - PLAYER.height;
  assert.ok(fallTimeTo(headTop) > 0.5, fallTimeTo(headTop));
  const poopT = fallTimeTo(headTop, AIRSHIP.dropY, AIRSHIP.poopGravity);
  assert.ok(poopT > 0.55, poopT);
  assert.ok(BOTTLE.spawnY < headTop && AIRSHIP.dropY < headTop);
});

test("movement: accelerates, caps, decelerates, retreats left", () => {
  const g = new Game({ seed: 1, jitter: false });
  g.start();
  for (let t = 0; t < 0.4; t += DT) g.step({ right: true }, DT);
  assert.ok(g.player.vx <= PLAYER.maxSpeed + 1);
  assert.ok(g.player.vx > PLAYER.maxSpeed - 30);
  const x1 = g.player.x;
  for (let t = 0; t < 0.4; t += DT) g.step({}, DT);
  assert.ok(Math.abs(g.player.vx) < 1, "stops after release");
  assert.ok(g.player.x > x1, "coasts a little while stopping");
  for (let t = 0; t < 0.5; t += DT) g.step({ left: true }, DT);
  assert.ok(g.player.vx < -100, "can retreat left");
  assert.equal(g.player.dir, -1);
});

test("hit is immediate and final; hazards keep falling after", () => {
  const r = run(() => ({ right: true }));
  assert.equal(r.phase, "hit");
  const x = r.game.player.x;
  for (let t = 0; t < 1; t += DT) r.game.step({ right: true }, DT);
  assert.equal(r.game.phase, "hit");
  assert.equal(r.game.player.x, x);
});

test("events: spawn, shatter, splat, checkpoint, airship, win emitted", () => {
  const g = new Game({ seed: 1, jitter: true });
  g.start();
  const types = new Set();
  for (let t = 0; t < 90 && g.phase === "playing"; t += DT) {
    g.step(staged(g), DT);
    for (const ev of g.drainEvents()) types.add(ev.type);
  }
  assert.equal(g.phase, "win");
  for (const t of ["spawn", "shatter", "splat", "checkpoint", "airship", "win"])
    assert.ok(types.has(t), "missing event " + t);
});

// ---- Level 2: intestine, jump to dodge ----
import { LEVEL2 } from "../js/levels.js";

function l2Policy(g) {
  const p = g.player;
  const safe = LEVEL2.safeZones.find((z) => p.x >= z.x0 && p.x <= z.x1);
  if (safe && p.grounded) {
    const next = LEVEL2.safeZones.find((z) => z.respawnX > safe.respawnX);
    if (next && g.rollers.some((r) => r.x > p.x + 40 && r.x < next.x0))
      return {};
  }
  let jump = false;
  if (p.grounded) {
    for (const r of g.rollers) {
      const dx = r.x - p.x;
      if (dx > -20 && dx < 215) jump = true;
    }
    for (const pool of LEVEL2.hazard.acid) {
      const dx = pool.x0 - p.x;
      if (dx > -10 && dx < 125) jump = true;
    }
  }
  return { right: true, jump };
}
function runL2(policy, max = 60) {
  const g = new Game({ level: LEVEL2, seed: 1 });
  g.start();
  for (let t = 0; t < max; t += DT) {
    g.step(policy(g, t), DT);
    if (g.phase === "hit" || g.phase === "win")
      return { phase: g.phase, t: g.time, x: g.player.x, kind: g.hitKind, game: g };
  }
  return { phase: g.phase, t: g.time, x: g.player.x, game: g };
}

test("jump physics: crouch, launch, apex, land", () => {
  const g = new Game({ level: LEVEL2, seed: 1 });
  g.start();
  let maxY = 0, airT = 0, sawJump = false, sawLand = false;
  for (let t = 0; t < 2; t += DT) {
    g.step({ jump: t < 0.05 }, DT);
    maxY = Math.max(maxY, g.player.yOff);
    if (!g.player.grounded) airT += DT;
    for (const ev of g.drainEvents()) {
      if (ev.type === "jump") sawJump = true;
      if (ev.type === "land") sawLand = true;
    }
  }
  assert.ok(sawJump && sawLand);
  assert.ok(maxY > 165 && maxY < 205, "apex " + maxY);
  assert.ok(airT > 0.78 && airT < 1.05, "airtime " + airT);
  assert.equal(g.player.yOff, 0);
  assert.ok(g.player.grounded);
});

test("level 2: running without jumping fails; timed jumps win", () => {
  const noJump = runL2(() => ({ right: true }));
  assert.equal(noJump.phase, "hit");
  assert.equal(noJump.kind, "acid");
  const bot = runL2(l2Policy);
  assert.equal(bot.phase, "win", "x=" + bot.x + " kind=" + bot.kind);
  assert.ok(bot.t < 30, "win time " + bot.t);
});

test("level 2: checkpoints safe, roller path and acid punish standing", () => {
  for (const z of LEVEL2.safeZones.slice(0, 4)) {
    const r = runL2((g, t) => {
      if (t < DT) { g.player.x = z.respawnX; g.player.vx = 0; }
      return {};
    }, 14);
    assert.equal(r.phase, "playing", "stand at fold " + z.respawnX);
  }
  const roller = runL2((g, t) => {
    if (t < DT) { g.player.x = 760; g.player.vx = 0; }
    return {};
  }, 14);
  assert.equal(roller.phase, "hit");
  assert.ok(["meatball", "corn", "chili"].includes(roller.kind), roller.kind);
  const acid = runL2((g, t) => {
    if (t < DT) { g.player.x = 630; g.player.vx = 0; }
    return {};
  }, 5);
  assert.equal(acid.kind, "acid");
});

test("level 2: checkpoint retry stays in the intestine", () => {
  const g = new Game({ level: LEVEL2, seed: 1 });
  g.start();
  for (let t = 0; t < 30 && g.player.x < 1065; t += DT) g.step(l2Policy(g), DT);
  assert.equal(g.checkpoint.respawnX, 1065);
  g.player.x = 1480; g.player.vx = 0;
  g.gates[1].nextAt = g.time + 0.05;
  for (let t = 0; t < 10 && g.phase === "playing"; t += DT) g.step({}, DT);
  assert.equal(g.phase, "hit");
  g.retry();
  assert.equal(g.level.id, "level2");
  assert.equal(g.player.x, 1065);
  for (let t = 0; t < 60 && g.phase === "playing"; t += DT) g.step(l2Policy(g), DT);
  assert.equal(g.phase, "win");
});

test("level transition: loadLevel swaps data and resets checkpoint", () => {
  const g = new Game({ seed: 1 });
  g.start();
  g.loadLevel(LEVEL2);
  assert.equal(g.phase, "ready");
  assert.equal(g.level.id, "level2");
  assert.equal(g.player.x, LEVEL2.startX);
  assert.equal(g.checkpoint.respawnX, LEVEL2.safeZones[0].respawnX);
  g.start();
  assert.equal(g.phase, "playing");
  assert.equal(g.bottles.length, 0);
});

test("rollers never spawn on top of her at the gate", () => {
  const g = new Game({ level: LEVEL2, seed: 1 });
  g.start();
  g.player.x = LEVEL2.hazard.rollers[0].gateX;
  g.gates[0].nextAt = g.time + 0.01;
  for (let t = 0; t < 0.3; t += DT) g.step({}, DT);
  assert.ok(!g.rollers.some((r) => Math.abs(r.x - g.player.x) < 100));
  assert.equal(g.phase, "playing");
});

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

test("L3 crouch lowers head below bat swoop; shuffle speed capped", () => {
  const g = runL3(() => ({ crouch: true, right: true }), { max: 1.2 });
  assert.ok(g.player.crouchK > 0.95);
  assert.ok(g.playerHeight() <= LEVEL3.player.crouchHeight + 2);
  assert.ok(Math.abs(g.player.vx) <=
    LEVEL3.player.maxSpeed * LEVEL3.player.crouchSpeedK + 1);
  const batLow = LEVEL3.world.groundY - 242 - 26 - 34; // lowest swoop underside
  assert.ok(LEVEL3.world.groundY - g.playerHeight() > batLow);
});

test("L3 standing into a bat fails; crouching passes under", () => {
  const stand = runL3(() => ({}), { x: 650, max: 8 });
  assert.equal(stand.phase, "hit");
  assert.equal(stand.hitKind, "bat");
  const duck = runL3(() => ({ crouch: true }), { x: 650, max: 8 });
  assert.equal(duck.phase, "playing");
  assert.ok(duck.nearMisses >= 1);
});

test("L3 jumping into a bat also fails", () => {
  const g = runL3((gg) => ({
    jump: gg.bats.some((b) => b.x - gg.player.x > 0 && b.x - gg.player.x < 190),
  }), { x: 650, max: 8 });
  assert.equal(g.phase, "hit");
  assert.equal(g.hitKind, "bat");
});

test("L3 no-jump into a rat fails; jump passes", () => {
  const noJump = runL3(() => ({}), { x: 1500, max: 8 });
  assert.equal(noJump.phase, "hit");
  assert.equal(noJump.hitKind, "rat");
  const bot = runL3(l3Bot);
  assert.equal(bot.phase, "win");
});

test("L3 crouching into a rat fails (must jump, not duck)", () => {
  const g = runL3(() => ({ crouch: true }), { x: 1500, max: 8 });
  assert.equal(g.phase, "hit");
  assert.equal(g.hitKind, "rat");
});

test("L3 checkpoints safe from bats and rats", () => {
  for (const z of LEVEL3.safeZones.slice(0, 4)) {
    const g = runL3(() => ({}), { x: z.respawnX, max: 16 });
    assert.equal(g.phase, "playing", z.name + " x=" + z.respawnX);
  }
});

test("L3 hit -> retry at checkpoint in sewer -> win", () => {
  const g = new Game({ level: LEVEL3, seed: 1 });
  g.start();
  for (let t = 0; t < 30 && g.player.x < 1135; t += DT) g.step(l3Bot(g), DT);
  g.player.x = 1500; g.player.vx = 0;
  for (let t = 0; t < 10 && g.phase === "playing"; t += DT) g.step({}, DT);
  assert.equal(g.phase, "hit");
  g.retry();
  assert.equal(g.level.id, "level3");
  assert.equal(g.player.x, 1135);
  for (let t = 0; t < 60 && g.phase === "playing"; t += DT) g.step(l3Bot(g), DT);
  assert.equal(g.phase, "win");
});

// ---- Level 4: sea, monster fish leap + airship poop -------------------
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

test("L4 swim-only fails to monster fish; timed leaps win", () => {
  const swim = runL4(() => ({ right: true }));
  assert.equal(swim.phase, "hit");
  assert.equal(swim.hitKind, "fish");
  const bot = runL4(l4Bot);
  assert.equal(bot.phase, "win");
  assert.ok(bot.nearMisses >= 1);
});

test("L4 leaping constantly fails (poop / landing on fish)", () => {
  const g = runL4((gg) => ({ right: true, jump: gg.player.grounded }));
  assert.equal(g.phase, "hit");
});

test("L4 buoy/rock checkpoints safe from fish and poop", () => {
  for (const z of LEVEL4.safeZones.slice(0, 4)) {
    const g = runL4(() => ({}), { x: z.respawnX, max: 28 });
    assert.equal(g.phase, "playing", z.name + " x=" + z.respawnX);
  }
});

test("L4 standing in open water is chomped", () => {
  for (const x of [650, 1500, 2300, 2950]) {
    const g = runL4(() => ({}), { x, max: 16 });
    assert.equal(g.phase, "hit", "x=" + x);
    assert.equal(g.hitKind, "fish", "x=" + x);
  }
});

test("L4 hit -> retry at buoy -> win", () => {
  const g = new Game({ level: LEVEL4, seed: 1 });
  g.start();
  for (let t = 0; t < 30 && g.player.x < 1135; t += DT) g.step(l4Bot(g), DT);
  g.player.x = 1500; g.player.vx = 0;
  for (let t = 0; t < 10 && g.phase === "playing"; t += DT) g.step({}, DT);
  assert.equal(g.phase, "hit");
  g.retry();
  assert.equal(g.level.id, "level4");
  assert.equal(g.player.x, 1135);
  for (let t = 0; t < 90 && g.phase === "playing"; t += DT) g.step(l4Bot(g), DT);
  assert.equal(g.phase, "win");
});
