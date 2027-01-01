// Pure game logic. Runs in the browser and in Node (tests + bot playtest).
// No DOM, no canvas, no audio, no Phaser here. Level geometry/rhythm come
// from levels.js data; Game takes a level so future levels reuse this engine.
import { LEVEL1 } from "./levels.js";

export const WORLD = LEVEL1.world;
export const START_X = LEVEL1.startX;
export const GOAL_X = LEVEL1.goalX;
export const MIN_X = LEVEL1.minX;
export const MAX_X = LEVEL1.maxX;
export const SAFE_ZONES = LEVEL1.safeZones;
export const PLAYER = LEVEL1.player;
export const BOTTLE = { spawnY: LEVEL1.hazard.spawnY, gravity: LEVEL1.hazard.gravity };
export const PATTERN_PERIOD = LEVEL1.hazard.period;
export const PATTERN = LEVEL1.hazard.pattern;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function inSafeZone(x, zones = SAFE_ZONES) {
  return zones.some((z) => x >= z.x0 && x <= z.x1);
}

// Fall time from spawn to a given y, for tests and tuning.
export function fallTimeTo(y) {
  return Math.sqrt((2 * Math.max(0, y - BOTTLE.spawnY)) / BOTTLE.gravity);
}

export class Game {
  constructor({ seed = 1, jitter = true, level = LEVEL1 } = {}) {
    this.level = level;
    this.seed = seed;
    this.jitter = jitter;
    this.attempt = 0;
    this.phase = "ready"; // ready | playing | hit | win
    this.resetRun();
  }

  resetRun() {
    this.time = 0;
    this.phaseTime = 0;
    this.player = {
      x: this.level.startX, vx: 0, dir: 1, runPhase: 0, moving: false,
    };
    this.bottles = [];
    this.events = [];
    this.cycle = 0;
    this.spawnIdx = 0;
    this.bottleSeq = 0;
    this.rng = mulberry32(this.seed + this.attempt * 7919);
    this.cycleJitter = this.makeJitter();
    this.nearMisses = 0;
  }

  makeJitter() {
    if (!this.jitter) return this.level.hazard.pattern.map(() => ({ dt: 0, dx: 0 }));
    return this.level.hazard.pattern.map(() => ({
      dt: (this.rng() - 0.5) * 0.14,
      dx: (this.rng() - 0.5) * 52,
    }));
  }

  start() {
    if (this.phase === "playing") return;
    this.attempt += 1;
    this.resetRun();
    this.phase = "playing";
    this.events.push({ type: "start", attempt: this.attempt });
  }

  // input: { left, right } booleans (hold-to-run). dt in seconds.
  step(input, dt) {
    if (this.phase !== "playing") {
      this.phaseTime += dt;
      // Bottles already in the air finish falling for the hit/win tableau.
      if (this.phase === "hit" || this.phase === "win") this.stepBottles(dt, false);
      return;
    }
    this.time += dt;
    this.phaseTime += dt;
    this.stepPlayer(input, dt);
    this.stepSpawner();
    this.stepBottles(dt, true);
    if (this.phase === "playing" && this.player.x >= this.level.goalX) {
      this.phase = "win";
      this.phaseTime = 0;
      this.player.vx = 0;
      this.events.push({ type: "win", time: this.time, attempt: this.attempt });
    }
  }

  stepPlayer(input, dt) {
    const p = this.player;
    const want = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (want !== 0) {
      p.vx += want * this.level.player.accel * dt;
      p.vx = Math.max(-this.level.player.maxSpeed, Math.min(this.level.player.maxSpeed, p.vx));
      p.dir = want;
    } else if (p.vx !== 0) {
      const s = Math.sign(p.vx);
      p.vx -= s * this.level.player.decel * dt;
      if (Math.sign(p.vx) !== s) p.vx = 0;
    }
    p.x += p.vx * dt;
    if (p.x < this.level.minX) { p.x = this.level.minX; p.vx = Math.max(0, p.vx); }
    if (p.x > this.level.maxX) { p.x = this.level.maxX; p.vx = Math.min(0, p.vx); }
    p.moving = Math.abs(p.vx) > 24;
    if (p.moving) {
      // Stride frequency follows speed so feet do not slide.
      p.runPhase += dt * (4.2 + Math.abs(p.vx) / this.level.player.maxSpeed * 5.4);
    }
  }

  stepSpawner() {
    for (;;) {
      const item = this.level.hazard.pattern[this.spawnIdx];
      const j = this.cycleJitter[this.spawnIdx];
      const at = this.cycle * this.level.hazard.period + item.t + j.dt;
      if (this.time < at) return;
      const x = item.x + j.dx;
      const bottle = {
        id: ++this.bottleSeq,
        x, y: this.level.hazard.spawnY, vy: 0,
        rot: (this.rng() - 0.5) * 1.2,
        vr: (this.rng() - 0.5) * 9,
        kind: item.kind,
        nearMissed: false,
      };
      this.bottles.push(bottle);
      this.events.push({ type: "spawn", bottle });
      this.spawnIdx += 1;
      if (this.spawnIdx >= this.level.hazard.pattern.length) {
        this.spawnIdx = 0;
        this.cycle += 1;
        this.cycleJitter = this.makeJitter();
      }
    }
  }

  stepBottles(dt, canHit) {
    const headTop = this.level.world.groundY - this.level.player.height;
    const p = this.player;
    for (const b of this.bottles) {
      b.vy += this.level.hazard.gravity * dt;
      b.y += b.vy * dt;
      b.rot += b.vr * dt;
      if (canHit && this.phase === "playing") {
        const dx = Math.abs(b.x - p.x);
        if (dx < this.level.player.hitHalfWidth && b.y >= headTop - 6 && b.y <= this.level.world.groundY - 26) {
          this.phase = "hit";
          this.phaseTime = 0;
          this.events.push({ type: "hit", bottle: b, x: p.x });
          b.y = headTop + 4;
          b.vy = 0;
          b.dead = true;
          continue;
        }
        if (!b.nearMissed && dx < 86 && b.y >= headTop - 30 && b.y <= this.level.world.groundY - 26) {
          b.nearMissed = true;
          this.nearMisses += 1;
          this.events.push({ type: "nearmiss", bottle: b });
        }
      }
      if (b.y >= this.level.world.groundY - 4) {
        b.dead = true;
        this.events.push({ type: "shatter", bottle: b, x: b.x });
      }
    }
    this.bottles = this.bottles.filter((b) => !b.dead);
  }

  drainEvents() {
    const ev = this.events;
    this.events = [];
    return ev;
  }

  snapshot() {
    return {
      phase: this.phase,
      time: this.time,
      attempt: this.attempt,
      x: Math.round(this.player.x),
      vx: Math.round(this.player.vx),
      bottles: this.bottles.length,
      nearMisses: this.nearMisses,
    };
  }
}
