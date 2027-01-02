// Pure game logic. Runs in the browser and in Node (tests + bot playtest).
// No DOM, no canvas, no audio, no Phaser here. Level geometry/rhythm come
// from levels.js data; Game takes a level so future levels reuse this engine.
//
// Hazards: falling bottles (pattern waves) + airship poop drops (lane grid
// on a synced period) in Level 1; rolling food + acid puddles in Level 2.
// Falling hazards live in `bottles` (kind: green|amber|poop) so rendering/
// collision share one path. Safe zones are checkpoints: retry() resumes at
// the last one reached, at a hazard-clock offset with a fair window
// opening; start() is a full restart of the current level; loadLevel()
// swaps the level data (the swallow cutscene hands over to Level 2).
import { LEVEL1, LEVEL2, LEVEL3, LEVEL4 } from "./levels.js";
export { LEVEL2, LEVEL3, LEVEL4 };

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

  // Swap level data (Level 1 -> Level 2 after the swallow). Attempt count
  // carries over; checkpoint resets to the new level's first safe zone.
  loadLevel(level) {
    this.level = level;
    this.checkpoint = level.safeZones[0];
    this.phase = "ready";
    this.resetRun(level.startX, 0);
  }

  resetRun(spawnX, timeOffset) {
    const hz = this.level.hazard.bottles;
    this.time = timeOffset;
    this.phaseTime = 0;
    this.player = {
      x: spawnX, vx: 0, dir: 1, runPhase: 0, moving: false,
      yOff: 0, vy: 0, grounded: true, crouchT: 0, jumpBuffer: 0,
      prevJump: false, landT: 0, crouching: false, crouchK: 0,
    };
    this.bottles = []; // all falling hazards (bottles + poop)
    this.rollers = []; // rolling food (Level 2) + rats (Level 3)
    this.bats = []; // swooping bats (Level 3)
    this.fish = []; // monster fish (Level 4)
    this.events = [];
    this.bottleSeq = 0;
    this.rng = mulberry32(this.seed + this.attempt * 7919);
    this.cycleJitter = hz ? this.makeJitter() : [];
    if (hz) {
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
    }
    // Roller gates: first spawn at offset, then every period.
    this.gates = [...(this.level.hazard.rollers || []),
                  ...(this.level.hazard.rats || [])].map((g) => {
      let nextAt = g.offset;
      while (nextAt <= timeOffset) nextAt += g.period;
      return { ...g, nextAt, kindIdx: 0 };
    });
    this.batGates = (this.level.hazard.bats || []).map((g) => {
      let nextAt = g.offset;
      while (nextAt <= timeOffset) nextAt += g.period;
      return { ...g, nextAt };
    });
    this.fishGates = (this.level.hazard.fish || []).map((g) => {
      let nextAt = g.offset;
      while (nextAt <= timeOffset) nextAt += g.period;
      return { ...g, nextAt };
    });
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
        this.stepRollers(dt, false);
        this.stepBats(dt, false);
        this.stepFish(dt, false);
      }
      return;
    }
    this.time += dt;
    this.phaseTime += dt;
    this.stepPlayer(input, dt);
    this.stepCheckpoint();
    if (this.level.hazard.bottles) this.stepSpawner();
    this.stepAirship(true);
    this.stepHazards(dt, true);
    this.stepRollers(dt, true);
    this.stepBats(dt, true);
    this.stepFish(dt, true);
    this.stepAcid();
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
    // Crouch (Level 3): hold to duck under bats. Only on the ground;
    // crouchK eases 0..1 so the head drops smoothly (collision uses it).
    // She can shuffle-crouch at reduced speed; jumping cancels crouch.
    const wantCrouch = !!input.crouch && p.grounded && p.crouchT <= 0;
    p.crouching = wantCrouch;
    p.crouchK = Math.max(0, Math.min(1,
      p.crouchK + (wantCrouch ? dt * 5.2 : -dt * 6.5)));
    if (!p.grounded) p.crouchK = Math.max(0, p.crouchK - dt * 8);
    const speedCap = this.level.player.maxSpeed *
      (p.crouchK > 0.25 ? (this.level.player.crouchSpeedK ?? 0.42) : 1);
    const want = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (want !== 0) {
      p.vx += want * this.level.player.accel * dt;
      p.vx = Math.max(-speedCap, Math.min(speedCap, p.vx));
      p.dir = want;
    } else if (p.vx !== 0) {
      const s = Math.sign(p.vx);
      p.vx -= s * this.level.player.decel * dt;
      if (Math.sign(p.vx) !== s) p.vx = 0;
    }
    p.x += p.vx * dt;
    if (p.x < this.level.minX) { p.x = this.level.minX; p.vx = Math.max(0, p.vx); }
    if (p.x > this.level.maxX) { p.x = this.level.maxX; p.vx = Math.min(0, p.vx); }
    p.moving = Math.abs(p.vx) > 24 && p.grounded;
    if (p.moving) {
      // Stride frequency follows speed so feet do not slide.
      p.runPhase += dt * (4.2 + Math.abs(p.vx) / this.level.player.maxSpeed * 5.4);
    }
    this.stepJump(input, dt);
  }

  // Jump: tap to hop. A short crouch anticipation (crouchTime) then launch;
  // input buffering + the crouch make timing forgiving. Apex ~187px,
  // airtime ~0.92s at full run: clears rollers and acid with room.
  stepJump(input, dt) {
    const p = this.player;
    const P = this.level.player;
    p.landT = Math.max(0, p.landT - dt);
    if (input.jump && !p.prevJump) p.jumpBuffer = 0.14;
    else p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    p.prevJump = !!input.jump;
    if (p.grounded && p.jumpBuffer > 0 && p.crouchT <= 0) {
      p.crouching = false;
      p.crouchT = P.crouchTime ?? 0.06;
      p.jumpBuffer = 0;
    }
    if (p.crouchT > 0) {
      p.crouchT -= dt;
      if (p.crouchT <= 0 && p.grounded) {
        p.grounded = false;
        p.vy = P.jumpVel ?? 815;
        p.yOff = Math.max(p.yOff, 0.01);
        this.events.push({ type: "jump", x: p.x });
      }
    }
    if (!p.grounded) {
      p.vy -= (P.jumpGravity ?? 1780) * dt;
      p.yOff += p.vy * dt;
      if (p.yOff <= 0) {
        p.yOff = 0;
        p.grounded = true;
        p.landT = 0.16;
        this.events.push({ type: "land", x: p.x, vy: p.vy });
        p.vy = 0;
      }
    }
  }

  // Rolling food gates (Level 2). A roller spawns at the gate, trundles
  // left across its stretch, despawns before the left safe zone. Spawning
  // is delayed if she is standing at the gate (no pop-in on her head) and
  // skipped once she is past the gate into the next safe zone.
  stepRollers(dt, canHit) {
    const p = this.player;
    const groundY = this.level.world.groundY;
    if (canHit) {
      for (const gate of this.gates) {
        while (this.time >= gate.nextAt) {
          if (p.x > gate.gateX + 70) { gate.nextAt += gate.period; continue; }
          if (Math.abs(p.x - gate.gateX) < 175) { gate.nextAt = this.time + 0.4; break; }
          const kind = gate.kinds[gate.kindIdx % gate.kinds.length];
          gate.kindIdx += 1;
          const r = kind === "meatball" ? 47 : kind === "corn" ? 41 : kind === "rat" ? 33 : 35;
          const roller = {
            id: ++this.bottleSeq, kind, r,
            x: gate.gateX, y: groundY - r, vx: -gate.speed,
            rot: 0, minX: gate.minX, nearMissed: false,
          };
          this.rollers.push(roller);
          this.events.push({ type: "spawnRoller", roller });
          gate.nextAt += gate.period;
        }
      }
    }
    for (const r of this.rollers) {
      r.x += r.vx * dt;
      r.rot += (r.vx / r.r) * dt;
      if (canHit && this.phase === "playing") {
        const dx = Math.abs(r.x - p.x);
        if (dx < r.r + 16 && p.yOff < r.r * 0.95) {
          p.yOff = 0; p.vy = 0; p.grounded = true;
          this.phase = "hit";
          this.phaseTime = 0;
          this.hitKind = r.kind;
          this.events.push({ type: "hit", bottle: r, roller: r, x: p.x, kind: r.kind });
          continue;
        }
        if (!r.nearMissed && r.x < p.x - 10 && p.yOff > r.r) {
          r.nearMissed = true;
          this.nearMisses += 1;
          this.events.push({ type: "nearmiss", bottle: r, roller: r });
        }
      }
      if (r.x <= r.minX) {
        r.dead = true;
        this.events.push({ type: "rollerGone", roller: r, x: r.x });
      }
    }
    this.rollers = this.rollers.filter((r) => !r.dead);
  }

  // Effective head height: crouching lowers her under the bat swoop.
  playerHeight() {
    const P = this.level.player;
    const crouchH = P.crouchHeight ?? P.height;
    return P.height + (crouchH - P.height) * this.player.crouchK;
  }

  // Bats (Level 3): swoop left at head height on a sine. Standing or
  // jumping into one fails; a full crouch (head below the lowest swoop)
  // passes safely under. Spawn/despawn geometry mirrors roller gates:
  // delayed if she is at the gate, skipped once she is past it, despawn
  // before the left safe zone so checkpoints are truly safe.
  stepBats(dt, canHit) {
    const p = this.player;
    const groundY = this.level.world.groundY;
    if (canHit) {
      for (const gate of this.batGates) {
        while (this.time >= gate.nextAt) {
          if (p.x > gate.gateX + 70) { gate.nextAt += gate.period; continue; }
          if (Math.abs(p.x - gate.gateX) < 175) { gate.nextAt = this.time + 0.4; break; }
          const bat = {
            id: ++this.bottleSeq, kind: "bat",
            x: gate.gateX, baseY: groundY - gate.baseY,
            y: groundY - gate.baseY, vx: -gate.speed,
            amp: gate.amp, freq: gate.freq, t: 0,
            minX: gate.minX, nearMissed: false, warned: false,
          };
          this.bats.push(bat);
          this.events.push({ type: "spawnBat", bat });
          gate.nextAt += gate.period;
        }
      }
    }
    for (const b of this.bats) {
      b.t += dt;
      b.x += b.vx * dt;
      b.y = b.baseY + Math.sin(b.t * b.freq) * b.amp;
      if (canHit && this.phase === "playing") {
        const dx = Math.abs(b.x - p.x);
        const headTop = groundY - this.playerHeight() - p.yOff;
        const feetY = groundY - p.yOff;
        // Bat body half-height ~34; hit if her head/body band overlaps.
        if (dx < 52 && headTop < b.y + 34 && feetY > b.y - 30) {
          p.yOff = 0; p.vy = 0; p.grounded = true;
          this.phase = "hit";
          this.phaseTime = 0;
          this.hitKind = "bat";
          this.events.push({ type: "hit", bottle: b, bat: b, x: p.x, kind: "bat" });
          continue;
        }
        if (!b.nearMissed && b.x < p.x - 14 && p.crouchK > 0.65) {
          b.nearMissed = true;
          this.nearMisses += 1;
          this.events.push({ type: "nearmiss", bottle: b, bat: b });
        }
      }
      if (b.x <= b.minX) {
        b.dead = true;
        this.events.push({ type: "batGone", bat: b, x: b.x });
      }
    }
    this.bats = this.bats.filter((b) => !b.dead);
  }

  // Monster fish (Level 4): swim left at the surface, fin + shadow
  // telegraph, chomp band at the waterline. In the water or low in the
  // leap (yOff < 78) fails; a full dolphin leap clears the jaws.
  // Spawn/despawn mirrors the other gates (buoys stay safe).
  stepFish(dt, canHit) {
    const p = this.player;
    const groundY = this.level.world.groundY;
    if (canHit) {
      for (const gate of this.fishGates) {
        while (this.time >= gate.nextAt) {
          if (p.x > gate.gateX + 70) { gate.nextAt += gate.period; continue; }
          if (Math.abs(p.x - gate.gateX) < 190) { gate.nextAt = this.time + 0.4; break; }
          const fish = {
            id: ++this.bottleSeq, kind: "fish",
            x: gate.gateX, y: groundY + 30, vx: -gate.speed,
            t: 0, minX: gate.minX, nearMissed: false, warned: false,
          };
          this.fish.push(fish);
          this.events.push({ type: "spawnFish", fish });
          gate.nextAt += gate.period;
        }
      }
    }
    for (const f of this.fish) {
      f.t += dt;
      f.x += f.vx * dt;
      f.y = groundY + 30 + Math.sin(f.t * 3.1) * 7;
      if (canHit && this.phase === "playing") {
        const dx = Math.abs(f.x - p.x);
        if (dx < 62 && p.yOff < 78) {
          p.yOff = 0; p.vy = 0; p.grounded = true;
          this.phase = "hit";
          this.phaseTime = 0;
          this.hitKind = "fish";
          this.events.push({ type: "hit", bottle: f, fish: f, x: p.x, kind: "fish" });
          continue;
        }
        if (!f.nearMissed && f.x < p.x - 20 && p.yOff >= 78) {
          f.nearMissed = true;
          this.nearMisses += 1;
          this.events.push({ type: "nearmiss", bottle: f, fish: f });
        }
      }
      if (f.x <= f.minX) {
        f.dead = true;
        this.events.push({ type: "fishGone", fish: f, x: f.x });
      }
    }
    this.fish = this.fish.filter((f) => !f.dead);
  }

  // Acid puddles: feet in the goo while low = dizzy fail.
  stepAcid() {
    if (this.phase !== "playing") return;
    const p = this.player;
    for (const pool of this.level.hazard.acid || []) {
      if (p.x > pool.x0 + 12 && p.x < pool.x1 - 12 && p.yOff < 24) {
        p.yOff = 0; p.vy = 0; p.grounded = true;
        this.phase = "hit";
        this.phaseTime = 0;
        this.hitKind = "acid";
        this.events.push({ type: "hit", bottle: { id: -1, kind: "acid" },
                           x: p.x, kind: "acid", pool });
        return;
      }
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
    if (!air) { this.airship = airshipAt(this.time, null); return; }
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
    const headTop = this.level.world.groundY - this.playerHeight()
      - this.player.yOff;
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
      level: this.level.id,
      phase: this.phase,
      time: Math.round(this.time * 100) / 100,
      attempt: this.attempt,
      x: Math.round(this.player.x),
      vx: Math.round(this.player.vx),
      bottles: this.bottles.length,
      rollers: this.rollers.length,
      bats: this.bats.length,
      fish: this.fish.length,
      crouching: this.player.crouching,
      crouchK: Math.round(this.player.crouchK * 100) / 100,
      yOff: Math.round(this.player.yOff),
      grounded: this.player.grounded,
      nearMisses: this.nearMisses,
      checkpoint: this.checkpoint.name,
      checkpointX: this.checkpoint.respawnX,
      hitKind: this.hitKind,
      airship: this.airship.active ? Math.round(this.airship.x) : null,
    };
  }
}
