// Pure game logic for Xiaobai Level 1. Runs in the browser and in Node
// (tests + bot playtest). No DOM, no canvas, no audio here.
//
// Scene (logical pixels, 1280x720):
//   x < 245          home porch, safe under the awning (start)
//   280 .. 560       danger zone A, bottles from the balconies above
//   575 .. 705       big tree canopy, safe midway stop
//   720 .. 1010      danger zone B
//   x > 1025         cafe awning, safe (goal at 1065)
// Bottles fall on a repeating rhythm with a readable quiet gap, so the
// player watches, waits, and dashes. Small per-cycle jitter keeps the
// rhythm learnable without being pixel-memorisable.

export const WORLD = { w: 1280, h: 720, groundY: 612 };
export const START_X = 165;
export const GOAL_X = 1065;
export const MIN_X = 118;
export const MAX_X = 1135;
export const SAFE_ZONES = [
  { x0: 0, x1: 245, name: "porch" },
  { x0: 575, x1: 705, name: "tree" },
  { x0: 1025, x1: 1280, name: "cafe" },
];

export const PLAYER = {
  height: 212, // head top = groundY - height
  maxSpeed: 362,
  accel: 1650,
  decel: 2100,
  hitHalfWidth: 34,
};

export const BOTTLE = {
  spawnY: 188, // balcony rail height
  gravity: 1280,
  // A bottle reaches head height ~0.57s after it appears and the ground
  // at ~0.81s: the growing shadow is a fair warning, never a surprise.
};

// One rhythm cycle. Times in seconds, x under a balcony.
export const PATTERN_PERIOD = 6.2;
export const PATTERN = [
  { t: 0.2, x: 430, kind: "green" },
  { t: 0.7, x: 850, kind: "amber" },
  { t: 1.2, x: 348, kind: "amber" },
  { t: 1.7, x: 952, kind: "green" },
  { t: 2.2, x: 520, kind: "amber" },
  { t: 2.7, x: 762, kind: "green" },
  { t: 3.2, x: 402, kind: "green" },
  { t: 3.7, x: 902, kind: "amber" },
  { t: 4.2, x: 482, kind: "amber" },
  // 4.2 .. 6.4 quiet: the dash window. An immediate blind dash meets
  // the first bottle head-on; waiting for the quiet (or stopping under
  // the tree) is the way through.
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function inSafeZone(x) {
  return SAFE_ZONES.some((z) => x >= z.x0 && x <= z.x1);
}

// Fall time from spawn to a given y, for tests and tuning.
export function fallTimeTo(y) {
  return Math.sqrt((2 * Math.max(0, y - BOTTLE.spawnY)) / BOTTLE.gravity);
}

export class Game {
  constructor({ seed = 1, jitter = true } = {}) {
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
      x: START_X, vx: 0, dir: 1, runPhase: 0, moving: false,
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
    if (!this.jitter) return PATTERN.map(() => ({ dt: 0, dx: 0 }));
    return PATTERN.map(() => ({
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
    if (this.phase === "playing" && this.player.x >= GOAL_X) {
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
      p.vx += want * PLAYER.accel * dt;
      p.vx = Math.max(-PLAYER.maxSpeed, Math.min(PLAYER.maxSpeed, p.vx));
      p.dir = want;
    } else if (p.vx !== 0) {
      const s = Math.sign(p.vx);
      p.vx -= s * PLAYER.decel * dt;
      if (Math.sign(p.vx) !== s) p.vx = 0;
    }
    p.x += p.vx * dt;
    if (p.x < MIN_X) { p.x = MIN_X; p.vx = Math.max(0, p.vx); }
    if (p.x > MAX_X) { p.x = MAX_X; p.vx = Math.min(0, p.vx); }
    p.moving = Math.abs(p.vx) > 24;
    if (p.moving) {
      // Stride frequency follows speed so feet do not slide.
      p.runPhase += dt * (4.2 + Math.abs(p.vx) / PLAYER.maxSpeed * 5.4);
    }
  }

  stepSpawner() {
    for (;;) {
      const item = PATTERN[this.spawnIdx];
      const j = this.cycleJitter[this.spawnIdx];
      const at = this.cycle * PATTERN_PERIOD + item.t + j.dt;
      if (this.time < at) return;
      const x = item.x + j.dx;
      const bottle = {
        id: ++this.bottleSeq,
        x, y: BOTTLE.spawnY, vy: 0,
        rot: (this.rng() - 0.5) * 1.2,
        vr: (this.rng() - 0.5) * 9,
        kind: item.kind,
        nearMissed: false,
      };
      this.bottles.push(bottle);
      this.events.push({ type: "spawn", bottle });
      this.spawnIdx += 1;
      if (this.spawnIdx >= PATTERN.length) {
        this.spawnIdx = 0;
        this.cycle += 1;
        this.cycleJitter = this.makeJitter();
      }
    }
  }

  stepBottles(dt, canHit) {
    const headTop = WORLD.groundY - PLAYER.height;
    const p = this.player;
    for (const b of this.bottles) {
      b.vy += BOTTLE.gravity * dt;
      b.y += b.vy * dt;
      b.rot += b.vr * dt;
      if (canHit && this.phase === "playing") {
        const dx = Math.abs(b.x - p.x);
        if (dx < PLAYER.hitHalfWidth && b.y >= headTop - 6 && b.y <= WORLD.groundY - 26) {
          this.phase = "hit";
          this.phaseTime = 0;
          this.events.push({ type: "hit", bottle: b, x: p.x });
          b.y = headTop + 4;
          b.vy = 0;
          b.dead = true;
          continue;
        }
        if (!b.nearMissed && dx < 86 && b.y >= headTop - 30 && b.y <= WORLD.groundY - 26) {
          b.nearMissed = true;
          this.nearMisses += 1;
          this.events.push({ type: "nearmiss", bottle: b });
        }
      }
      if (b.y >= WORLD.groundY - 4) {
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
