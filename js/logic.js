// Pure game logic. Runs in the browser and in Node (tests + bot playtest).
// No DOM, no canvas, no audio, no Phaser here. Level geometry/rhythm come
// from levels.js data; Game takes a level so future levels reuse this engine.
//
// Hazards: falling bottles (pattern waves) + airship poop drops (lane grid
// on a synced period). Both live in `bottles` (kind: green|amber|poop) so
// rendering/collision share one path. Safe zones are checkpoints: retry()
// resumes at the last one reached, at a hazard-clock offset with a fair
// window opening; start() is always a full restart from home.
import { LEVEL1 } from "./levels.js";

export const WORLD = LEVEL1.world;
export const START_X = LEVEL1.startX;
export const GOAL_X = LEVEL1.goalX;
export const MIN_X = LEVEL1.minX;
export const MAX_X = LEVEL1.maxX;
export const SAFE_ZONES = LEVEL1.safeZones;
export const PLAYER = LEVEL1.player;
export const BOTTLE = {
  spawnY: LEVEL1.hazard.bottles.spawnY,
  gravity: LEVEL1.hazard.bottles.gravity,
};
export const PATTERN_PERIOD = LEVEL1.hazard.bottles.period;
export const PATTERN = LEVEL1.hazard.bottles.pattern;
export const AIRSHIP = LEVEL1.hazard.airship;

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
export function fallTimeTo(y, spawnY = BOTTLE.spawnY, gravity = BOTTLE.gravity) {
  return Math.sqrt((2 * Math.max(0, y - spawnY)) / gravity);
}

// Airship position at hazard-clock time t. Passes repeat every
// airship.period; pass parity shifts the drop lanes.
export function airshipAt(t, air = AIRSHIP) {
  if (!air) return { active: false, x: -9999, y: 0, pass: -1 };
  const pass = Math.floor((t - air.enterT) / air.period);
  const local = t - air.enterT - pass * air.period;
  const x = air.startX + air.speed * local;
  const active = pass >= 0 && x <= air.endX;
  return { active, x: active ? x : -9999, y: air.y, pass };
}

export class Game {
  constructor({ seed = 1, jitter = true, level = LEVEL1 } = {}) {
    this.level = level;
    this.seed = seed;
    this.jitter = jitter;
    this.attempt = 0;
    this.phase = "ready"; // ready | playing | hit | win
    this.checkpoint = level.safeZones[0];
    this.hitKind = null;
    this.resetRun(level.startX, 0);
  }

  resetRun(spawnX, timeOffset) {
    const hz = this.level.hazard.bottles;
    this.time = timeOffset;
    this.phaseTime = 0;
    this.player = {
      x: spawnX, vx: 0, dir: 1, runPhase: 0, moving: false,
    };
    this.bottles = []; // all falling hazards (bottles + poop)
    this.events = [];
    this.bottleSeq = 0;
    this.rng = mulberry32(this.seed + this.attempt * 7919);
    this.cycleJitter = this.makeJitter();
    // Position the bottle spawner at the hazard-clock offset without
    // retro-spawning anything already past.
    this.cycle = Math.floor(timeOffset / hz.period);
    this.spawnIdx = 0;
    for (;;) {
      const item = hz.pattern[this.spawnIdx];
      const at = this.cycle * hz.period + item.t + this.cycleJitter[this.spawnIdx].dt;
      if (at > timeOffset) break;
      this.spawnIdx += 1;
      if (this.spawnIdx >= hz.pattern.length) {
        this.spawnIdx = 0;
        this.cycle += 1;
        this.cycleJitter = this.makeJitter();
      }
    }
    this.airship = airshipAt(timeOffset, this.level.hazard.airship);
    this.prevShipX = this.airship.x;
    this.prevShipPass = this.airship.pass;
    this.nearMisses = 0;
    this.hitKind = null;
  }

  makeJitter() {
    const pattern = this.level.hazard.bottles.pattern;
    if (!this.jitter) return pattern.map(() => ({ dt: 0, dx: 0 }));
    return pattern.map(() => ({
      dt: (this.rng() - 0.5) * 0.14,
      dx: (this.rng() - 0.5) * 52,
    }));
  }

  // Full restart from home (Start / Again).
  start() {
    if (this.phase === "playing") return;
    this.attempt += 1;
    this.checkpoint = this.level.safeZones[0];
    this.resetRun(this.level.startX, 0);
    this.phase = "playing";
    this.events.push({ type: "start", attempt: this.attempt, checkpoint: this.checkpoint.name });
  }

  // Retry from the last safe spot reached (checkpoint), clock offset to a
  // fair window. Falls back to a full start if not in hit phase.
  retry() {
    if (this.phase !== "hit") return this.start();
    this.attempt += 1;
    const cp = this.checkpoint;
    this.resetRun(cp.respawnX, cp.respawnOffset);
    this.phase = "playing";
    this.events.push({ type: "start", attempt: this.attempt, checkpoint: cp.name, retry: true });
  }

  // input: { left, right } booleans (hold-to-run). dt in seconds.
  step(input, dt) {
    if (this.phase !== "playing") {
      this.phaseTime += dt;
      // Hazards already in the air finish falling for the hit/win tableau;
      // the airship keeps flying past.
      if (this.phase === "hit" || this.phase === "win") {
        this.time += dt;
        this.stepAirship(false);
        this.stepHazards(dt, false);
      }
      return;
    }
    this.time += dt;
    this.phaseTime += dt;
    this.stepPlayer(input, dt);
    this.stepCheckpoint();
    this.stepSpawner();
    this.stepAirship(true);
    this.stepHazards(dt, true);
    if (this.phase === "playing" && this.player.x >= this.level.goalX) {
      this.phase = "win";
      this.phaseTime = 0;
      this.player.vx = 0;
      this.events.push({ type: "win", time: this.time, attempt: this.attempt });
    }
  }

  stepCheckpoint() {
    for (const z of this.level.safeZones) {
      if (this.player.x >= z.x0 && this.player.x <= z.x1 && z !== this.checkpoint) {
        // Only advance checkpoints (never move one backwards when she
        // retreats to an earlier safe spot).
        if (z.respawnX > this.checkpoint.respawnX) {
          this.checkpoint = z;
          this.events.push({ type: "checkpoint", name: z.name, x: z.respawnX });
        }
        break;
      }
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
    const hz = this.level.hazard.bottles;
    for (;;) {
      const item = hz.pattern[this.spawnIdx];
      const j = this.cycleJitter[this.spawnIdx];
      const at = this.cycle * hz.period + item.t + j.dt;
      if (this.time < at) return;
      const bottle = {
        id: ++this.bottleSeq,
        x: item.x + j.dx, y: hz.spawnY, vx: 0, vy: 0,
        rot: (this.rng() - 0.5) * 1.2,
        vr: (this.rng() - 0.5) * 9,
        kind: item.kind,
        gravity: hz.gravity,
        nearMissed: false,
      };
      this.bottles.push(bottle);
      this.events.push({ type: "spawn", bottle });
      this.spawnIdx += 1;
      if (this.spawnIdx >= hz.pattern.length) {
        this.spawnIdx = 0;
        this.cycle += 1;
        this.cycleJitter = this.makeJitter();
      }
    }
  }

  stepAirship(canDrop) {
    const air = this.level.hazard.airship;
    const ship = airshipAt(this.time, air);
    if (canDrop && ship.active && ship.pass === this.prevShipPass) {
      const off = ship.pass % 2 ? air.laneOffsetAlt : 0;
      for (const lane of air.lanes) {
        const lx = lane + off;
        if (this.prevShipX < lx && lx <= ship.x) {
          const poop = {
            id: ++this.bottleSeq,
            x: lx, y: air.dropY, vx: air.poopVx, vy: 0,
            rot: 0, vr: (this.rng() - 0.5) * 1.6,
            kind: "poop",
            gravity: air.poopGravity,
            nearMissed: false,
          };
          this.bottles.push(poop);
          this.events.push({ type: "spawn", bottle: poop });
        }
      }
    }
    if (ship.active && !this.airship.active)
      this.events.push({ type: "airship", pass: ship.pass });
    this.airship = ship;
    this.prevShipX = ship.x;
    this.prevShipPass = ship.pass;
  }

  stepHazards(dt, canHit) {
    const headTop = this.level.world.groundY - this.level.player.height;
    const p = this.player;
    for (const b of this.bottles) {
      b.vy += b.gravity * dt;
      b.y += b.vy * dt;
      b.x += (b.vx || 0) * dt;
      b.rot += b.vr * dt;
      if (canHit && this.phase === "playing") {
        const dx = Math.abs(b.x - p.x);
        const half = b.kind === "poop"
          ? this.level.hazard.airship.poopHitHalfWidth
          : this.level.player.hitHalfWidth;
        if (dx < half && b.y >= headTop - 6 && b.y <= this.level.world.groundY - 26) {
          this.phase = "hit";
          this.phaseTime = 0;
          this.hitKind = b.kind;
          this.events.push({ type: "hit", bottle: b, x: p.x, kind: b.kind });
          b.y = headTop + 4;
          b.vy = 0;
          b.dead = true;
          continue;
        }
        if (!b.nearMissed && dx < 92 && b.y >= headTop - 30 && b.y <= this.level.world.groundY - 26) {
          b.nearMissed = true;
          this.nearMisses += 1;
          this.events.push({ type: "nearmiss", bottle: b });
        }
      }
      if (b.y >= this.level.world.groundY - 4) {
        b.dead = true;
        this.events.push({
          type: b.kind === "poop" ? "splat" : "shatter",
          bottle: b, x: b.x,
        });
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
      time: Math.round(this.time * 100) / 100,
      attempt: this.attempt,
      x: Math.round(this.player.x),
      vx: Math.round(this.player.vx),
      bottles: this.bottles.length,
      nearMisses: this.nearMisses,
      checkpoint: this.checkpoint.name,
      checkpointX: this.checkpoint.respawnX,
      hitKind: this.hitKind,
      airship: this.airship.active ? Math.round(this.airship.x) : null,
    };
  }
}
