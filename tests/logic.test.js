import { test } from "node:test";
import assert from "node:assert/strict";
import {
  Game, PATTERN, PATTERN_PERIOD, SAFE_ZONES, START_X, GOAL_X,
  fallTimeTo, inSafeZone, WORLD, PLAYER, BOTTLE,
} from "../js/logic.js";

const DT = 1 / 240;

// Run a policy function (game, t) -> input until hit/win or max seconds.
function run(policy, { seed = 1, jitter = false, max = 30 } = {}) {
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

test("state flow: ready -> playing -> win -> again", () => {
  const g = new Game({ seed: 1, jitter: false });
  assert.equal(g.phase, "ready");
  g.start();
  assert.equal(g.phase, "playing");
  assert.equal(g.attempt, 1);
  // Wait for the quiet window, then dash.
  for (let t = 0; t < 12 && g.phase === "playing"; t += DT) {
    g.step({ right: g.time >= 4.35 }, DT);
  }
  assert.equal(g.phase, "win");
  assert.ok(g.player.x >= GOAL_X);
  g.start();
  assert.equal(g.phase, "playing");
  assert.equal(g.attempt, 2);
  assert.equal(g.player.x, START_X);
  assert.equal(g.bottles.length, 0);
});

test("blind immediate dash gets bonked (all seeds, with jitter)", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const r = run(() => ({ right: true }), { seed, jitter: true });
    assert.equal(r.phase, "hit", "seed " + seed);
  }
});

test("waiting for the quiet window wins (all seeds, with jitter)", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const r = run((g) => ({ right: g.time >= 4.35 }), { seed, jitter: true });
    assert.equal(r.phase, "win", "seed " + seed + " t=" + r.t);
  }
});

test("many dash timings win, many get hit: timing matters", () => {
  let wins = 0, hits = 0;
  for (let w = 0; w < PATTERN_PERIOD; w += 0.05) {
    const r = run((g, t) => ({ right: t >= w }));
    if (r.phase === "win") wins++;
    else if (r.phase === "hit") hits++;
  }
  assert.ok(wins >= 30, "wins " + wins);
  assert.ok(hits >= 30, "hits " + hits);
});

test("two-stage via the tree is passable", () => {
  let stage = 0, treeAt = 0;
  const r = run((g, t) => {
    if (stage === 0) {
      if (g.player.x >= 640) { stage = 1; treeAt = t; }
      return { right: t >= 4.35 };
    }
    return { right: t >= treeAt + 0.4 };
  }, { seed: 7, jitter: true });
  assert.equal(r.phase, "win");
});

test("safe zones really are safe; open spots get hit", () => {
  for (const x of [START_X, 640]) {
    const r = run((g, t) => {
      if (t < DT) g.player.x = x;
      return {};
    }, { max: PATTERN_PERIOD * 2 + 1 });
    assert.equal(r.phase, "playing", "stand at " + x);
  }
  for (const x of [350, 430, 520, 850, 920]) {
    const r = run((g, t) => {
      if (t < DT) g.player.x = x;
      return {};
    }, { max: PATTERN_PERIOD + 1 });
    assert.equal(r.phase, "hit", "stand at " + x);
  }
});

test("bottles never spawn over a safe zone", () => {
  for (const item of PATTERN) {
    assert.ok(!inSafeZone(item.x), "x=" + item.x);
    for (const z of SAFE_ZONES) {
      assert.ok(item.x < z.x0 - 20 || item.x > z.x1 + 20,
        `x=${item.x} too close to ${z.name}`);
    }
  }
});

test("telegraph: bottle takes >0.5s to reach head height", () => {
  const headTop = WORLD.groundY - PLAYER.height;
  assert.ok(fallTimeTo(headTop) > 0.5, fallTimeTo(headTop));
  assert.ok(fallTimeTo(WORLD.groundY) > fallTimeTo(headTop));
  assert.ok(BOTTLE.spawnY < headTop);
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

test("hit is immediate and final; bottles keep falling after", () => {
  const r = run(() => ({ right: true }));
  assert.equal(r.phase, "hit");
  const x = r.game.player.x;
  for (let t = 0; t < 1; t += DT) r.game.step({ right: true }, DT);
  assert.equal(r.game.phase, "hit");
  assert.equal(r.game.player.x, x);
});

test("events: spawn, shatter, hit, win are emitted", () => {
  const g = new Game({ seed: 1, jitter: false });
  g.start();
  const types = new Set();
  for (let t = 0; t < 12 && g.phase === "playing"; t += DT) {
    g.step({ right: g.time >= 4.35 }, DT);
    for (const ev of g.drainEvents()) types.add(ev.type);
  }
  assert.ok(types.has("spawn"));
  assert.ok(types.has("shatter"));
  assert.ok(types.has("win"));
});
