// Xiaobai Level 1: hold to run, watch the shadows, dodge the bottles.
import { Game, WORLD } from "./logic.js";
import { drawScene } from "./art.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const frame = document.getElementById("frame");
const stage = document.getElementById("stage");
const overlay = document.getElementById("overlay");
const cardEmoji = document.getElementById("card-emoji");
const cardTitle = document.getElementById("card-title");
const cardHint = document.getElementById("card-hint");
const cardBtn = document.getElementById("card-btn");
const tryEl = document.getElementById("try");
const soundBtn = document.getElementById("btn-sound");
const btnLeft = document.getElementById("btn-left");
const btnRight = document.getElementById("btn-right");

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const game = new Game({ seed: 20270101 });
const input = { left: false, right: false };
const view = {
  t: 0, input, particles: [], decals: [], tosses: [],
  shakeX: 0, shakeY: 0, cameraX: 0, viewW: WORLD.w,
};
let shake = 0;
let overlayTimer = null;
let stepSide = 1;
let lastRunPhase = 0;
let sweatTimer = 0;
let leafTimer = 0;

/* ---------- sizing: fit 16:9 into the stage, crisp on retina ---------- */
function resize() {
  const r = stage.getBoundingClientRect();
  // Portrait / narrow screens: crop to a following camera so Xiaobai
  // stays big and readable instead of a tiny letterbox.
  view.viewW = r.width / Math.max(1, r.height) < 1.25 ? 720 : WORLD.w;
  const scale = Math.min(r.width / view.viewW, r.height / WORLD.h);
  const w = Math.max(280, Math.floor(view.viewW * scale));
  const h = Math.floor(w * WORLD.h / view.viewW);
  frame.style.width = w + "px";
  frame.style.height = h + "px";
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(view.viewW * dpr);
  canvas.height = Math.round(WORLD.h * dpr);
  view.dpr = dpr;
}
new ResizeObserver(resize).observe(stage);
resize();

/* ---------- audio: all synthesized, no files ---------- */
let audio = null;
let muted = localStorage.getItem("xiaobai.muted") === "1";
soundBtn.textContent = muted ? "🔇" : "🔊";
soundBtn.addEventListener("click", () => {
  muted = !muted;
  localStorage.setItem("xiaobai.muted", muted ? "1" : "0");
  soundBtn.textContent = muted ? "🔇" : "🔊";
  if (!muted) ensureAudio();
});

function ensureAudio() {
  if (!audio) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audio = { ctx: new AC(), master: null, whistles: new Map() };
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.5;
    audio.master.connect(audio.ctx.destination);
  }
  if (audio.ctx.state === "suspended") audio.ctx.resume();
  return audio;
}

function tone(freq0, freq1, dur, type = "sine", vol = 0.2, when = 0) {
  if (muted || !ensureAudio()) return;
  const c = audio.ctx, t0 = c.currentTime + when;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq0, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(30, freq1), t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g).connect(audio.master);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function noise(dur, filterFreq, vol, type = "highpass", when = 0) {
  if (muted || !ensureAudio()) return;
  const c = audio.ctx, t0 = c.currentTime + when;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = type; f.frequency.value = filterFreq;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(f).connect(g).connect(audio.master);
  src.start(t0);
}

const sfx = {
  whistle(bottle) {
    if (muted || !ensureAudio()) return;
    const c = audio.ctx;
    const o = c.createOscillator(), g = c.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(820, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(2100, c.currentTime + 0.78);
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.045, c.currentTime + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.82);
    o.connect(g).connect(audio.master);
    o.start(); o.stop(c.currentTime + 0.85);
    audio.whistles.set(bottle.id, o);
  },
  stopWhistle(id) {
    const o = audio && audio.whistles.get(id);
    if (o) { try { o.stop(); } catch { /* already stopped */ } audio.whistles.delete(id); }
  },
  shatter(near) {
    noise(0.16, 3200, near ? 0.30 : 0.16);
    tone(3400, 2900, 0.09, "triangle", 0.10);
    tone(4700, 3900, 0.07, "triangle", 0.07, 0.02);
    tone(2600, 2100, 0.11, "triangle", 0.06, 0.045);
  },
  bonk() {
    tone(240, 62, 0.28, "sine", 0.5);
    noise(0.1, 900, 0.22, "lowpass");
    tone(880, 1320, 0.16, "triangle", 0.12, 0.05);
    tone(1174, 1568, 0.2, "triangle", 0.10, 0.16);
  },
  whoosh() { noise(0.18, 700, 0.13, "bandpass"); },
  step() { noise(0.05, 500, 0.05, "lowpass"); },
  skid() { noise(0.22, 1400, 0.08, "bandpass"); },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.22, "triangle", 0.2, i * 0.11));
    tone(1318, 1318, 0.4, "triangle", 0.16, 0.46);
  },
  pop() { tone(520, 880, 0.09, "triangle", 0.14); },
};

/* ---------- particles ---------- */
function addParticle(pt) {
  view.particles.push({ life: pt.maxLife, rot: 0, vr: 0, vx: 0, vy: 0, ...pt });
}
function burstShatter(x, kind, big = false) {
  const color = kind === "green" ? "#3fae6a" : "#d98a34";
  const n = big ? 22 : 15;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI - Math.PI;
    const sp = 90 + Math.random() * 300;
    addParticle({
      type: "shard", x, y: WORLD.groundY - 4,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 130,
      size: 4 + Math.random() * 7, color,
      rot: Math.random() * 6, vr: (Math.random() - 0.5) * 18,
      maxLife: 0.55 + Math.random() * 0.4,
    });
  }
  for (let i = 0; i < 13; i++) {
    addParticle({
      type: "foam", x: x + (Math.random() - 0.5) * 46, y: WORLD.groundY - 6,
      vx: (Math.random() - 0.5) * 240, vy: -60 - Math.random() * 210,
      size: 3.4 + Math.random() * 6.4,
      maxLife: 0.4 + Math.random() * 0.45,
    });
  }
  view.decals.push({
    x, kind, size: 26 + Math.random() * 20,
    life: 3.4, maxLife: 3.4, seed: Math.floor(Math.random() * 1e6),
  });
  if (view.decals.length > 14) view.decals.shift();
}
function dust(x, n = 3, spread = 1) {
  for (let i = 0; i < n; i++) {
    addParticle({
      type: "dust", x: x + (Math.random() - 0.5) * 22, y: WORLD.groundY + 4,
      vx: (Math.random() - 0.5) * 90 * spread, vy: -14 - Math.random() * 34,
      size: 6 + Math.random() * 8, maxLife: 0.45 + Math.random() * 0.35,
    });
  }
}
function confetti(x) {
  const colors = ["#ff7d6b", "#ffcf4d", "#2bb3a3", "#7ec8e3", "#ff7d9c"];
  for (let i = 0; i < 70; i++) {
    addParticle({
      type: "confetti", x: x + (Math.random() - 0.5) * 130,
      y: WORLD.groundY - 210 + (Math.random() - 0.5) * 50,
      vx: (Math.random() - 0.5) * 260, vy: -120 - Math.random() * 260,
      size: 8 + Math.random() * 8, color: colors[i % colors.length],
      rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14,
      maxLife: 1.5 + Math.random() * 0.9,
    });
  }
}

function stepParticles(dt) {
  for (const pt of view.particles) {
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.rot += pt.vr * dt;
    if (pt.type === "shard" || pt.type === "foam" || pt.type === "confetti") {
      pt.vy += (pt.type === "confetti" ? 330 : 950) * dt;
      if (pt.type === "confetti") pt.vx *= (1 - dt * 1.4);
      if (pt.y > WORLD.groundY + 8 && pt.vy > 0) {
        pt.y = WORLD.groundY + 8;
        pt.vy *= -0.32;
        pt.vx *= 0.6;
      }
    } else if (pt.type === "leaf") {
      pt.vy = 34 + Math.sin(view.t * 3 + pt.rot) * 16;
      pt.vx = Math.sin(view.t * 2.2 + pt.rot * 3) * 36;
      pt.vr = 1.6;
    } else if (pt.type === "dust") {
      pt.vx *= (1 - dt * 3);
      pt.vy *= (1 - dt * 3);
    }
  }
  view.particles = view.particles.filter((pt) => pt.life > 0);
  for (const d of view.decals) d.life -= dt;
  view.decals = view.decals.filter((d) => d.life > 0);
  for (const toss of view.tosses) toss.age += dt;
  view.tosses = view.tosses.filter((toss) => toss.age < 0.95);
}

/* ---------- overlay / flow ---------- */
function showCard(emoji, title, hint, btn) {
  cardEmoji.textContent = emoji;
  cardTitle.textContent = title;
  cardHint.textContent = hint;
  cardBtn.textContent = btn;
  overlay.classList.remove("hidden");
}
function hideCard() {
  overlay.classList.add("hidden");
  if (overlayTimer) { clearTimeout(overlayTimer); overlayTimer = null; }
}
function startGame() {
  ensureAudio();
  sfx.pop();
  view.particles = [];
  view.tosses = [];
  game.start();
  tryEl.textContent = "Try " + game.attempt;
  hideCard();
}
cardBtn.addEventListener("click", startGame);
showCard("🍺", "Run!", "Hold ▶", "Start");

function onEvent(ev) {
  if (ev.type === "spawn") {
    view.tosses.push({ x: ev.bottle.x, age: 0 });
    sfx.whistle(ev.bottle);
  } else if (ev.type === "shatter") {
    sfx.stopWhistle(ev.bottle.id);
    const near = Math.abs(ev.x - game.player.x) < 190;
    sfx.shatter(near);
    burstShatter(ev.x, ev.bottle.kind);
    if (near && !reduced) shake = Math.max(shake, 3.2);
    // leaves shaken loose if it lands by the tree
    if (Math.abs(ev.x - 640) < 190) {
      for (let i = 0; i < 6; i++) {
        addParticle({
          type: "leaf", x: 640 + (Math.random() - 0.5) * 220,
          y: WORLD.groundY - 300 + Math.random() * 50,
          size: 7 + Math.random() * 5,
          color: i % 2 ? "#5fae57" : "#4e9a51",
          rot: Math.random() * 6, maxLife: 2.6,
        });
      }
    }
  } else if (ev.type === "nearmiss") {
    sfx.whoosh();
    for (let i = 0; i < 3; i++) {
      addParticle({
        type: "sweat", x: game.player.x + 16 + i * 9,
        y: WORLD.groundY - 196 + i * 5,
        vx: 50 + i * 36, vy: -60 - i * 22,
        size: 6.4, maxLife: 0.55,
      });
    }
  } else if (ev.type === "hit") {
    sfx.stopWhistle(ev.bottle.id);
    sfx.bonk();
    if (!reduced) shake = 9;
    burstShatter(game.player.x, ev.bottle.kind, true);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      addParticle({
        type: "star", x: game.player.x + 10, y: WORLD.groundY - 202,
        vx: Math.cos(a) * 190, vy: Math.sin(a) * 150 - 90,
        size: 10 + Math.random() * 6, rot: Math.random() * 6,
        vr: (Math.random() - 0.5) * 10, maxLife: 0.7,
      });
    }
    dust(game.player.x, 8, 1.8);
    overlayTimer = setTimeout(
      () => showCard("💫", "Ouch!", "Try " + game.attempt, "Retry"), 1050);
  } else if (ev.type === "win") {
    sfx.win();
    confetti(game.player.x);
    overlayTimer = setTimeout(
      () => showCard("🎉", "You made it!", ev.time.toFixed(1) + "s · Try " + ev.attempt, "Again"),
      750);
  }
}

/* ---------- input ---------- */
const keys = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", Space: "right" };
window.addEventListener("keydown", (e) => {
  if (e.code in keys) {
    input[keys[e.code]] = true;
    syncButtons();
    e.preventDefault();
  } else if (e.code === "Enter" && game.phase !== "playing") {
    startGame();
  } else if (e.code === "KeyM") {
    soundBtn.click();
  }
});
window.addEventListener("keyup", (e) => {
  if (e.code in keys) {
    input[keys[e.code]] = false;
    syncButtons();
    e.preventDefault();
  }
});
window.addEventListener("blur", () => {
  input.left = input.right = false;
  syncButtons();
});

function bindHold(btn, side) {
  const on = (e) => {
    e.preventDefault();
    ensureAudio();
    input[side] = true;
    btn.classList.add("held");
    try {
      if (e.pointerId !== undefined) btn.setPointerCapture(e.pointerId);
    } catch { /* synthetic pointer in tests */ }
  };
  const off = (e) => {
    e.preventDefault();
    input[side] = false;
    btn.classList.remove("held");
  };
  btn.addEventListener("pointerdown", on);
  btn.addEventListener("pointerup", off);
  btn.addEventListener("pointercancel", off);
  btn.addEventListener("contextmenu", (e) => e.preventDefault());
}
bindHold(btnLeft, "left");
bindHold(btnRight, "right");
function syncButtons() {
  btnLeft.classList.toggle("held", input.left);
  btnRight.classList.toggle("held", input.right);
}

/* ---------- main loop ---------- */
let last = performance.now();
let skidCooldown = 0;
function frameLoop(now) {
  requestAnimationFrame(frameLoop);
  let dt = (now - last) / 1000;
  last = now;
  if (document.hidden) return;
  dt = Math.min(dt, 1 / 30);
  view.t += dt;

  // fixed-step logic at 240Hz substeps for stable collision
  const steps = Math.max(1, Math.round(dt / (1 / 240)));
  const sdt = dt / steps;
  for (let i = 0; i < steps; i++) game.step(input, sdt);
  for (const ev of game.drainEvents()) onEvent(ev);

  const p = game.player;
  // footsteps + dust puffs at footfalls
  if (game.phase === "playing" && Math.abs(p.vx) > 60) {
    const cyc = Math.floor(p.runPhase / Math.PI);
    if (cyc !== Math.floor(lastRunPhase / Math.PI)) {
      stepSide *= -1;
      sfx.step();
      dust(p.x - p.dir * 8, 2);
    }
  }
  lastRunPhase = p.runPhase;
  // skid dust + sound
  skidCooldown -= dt;
  const skidding = game.phase === "playing" && Math.abs(p.vx) > 170 &&
    ((input.left && p.vx > 0) || (input.right && p.vx < 0));
  if (skidding) {
    dust(p.x + p.dir * 30, 2, 1.6);
    if (skidCooldown <= 0) { sfx.skid(); skidCooldown = 0.4; }
  }
  // nervous sweat while a bottle falls close overhead and she waits
  sweatTimer -= dt;
  if (game.phase === "playing" && Math.abs(p.vx) < 40 && sweatTimer <= 0) {
    const close = game.bottles.some(
      (b) => Math.abs(b.x - p.x) < 120 && b.y > WORLD.groundY - 330);
    if (close) {
      addParticle({
        type: "sweat", x: p.x + 24, y: WORLD.groundY - 198,
        vx: 44, vy: -46, size: 5.6, maxLife: 0.55,
      });
      sweatTimer = 0.5;
    }
  }
  // ambient drifting leaves
  leafTimer -= dt;
  if (leafTimer <= 0) {
    leafTimer = 1.6 + Math.random() * 2;
    addParticle({
      type: "leaf", x: 640 + (Math.random() - 0.5) * 260,
      y: WORLD.groundY - 320 + Math.random() * 60,
      size: 6.4 + Math.random() * 4.6,
      color: Math.random() < 0.5 ? "#5fae57" : "#6fbc63",
      rot: Math.random() * 6, maxLife: 3.4,
    });
  }

  stepParticles(dt);
  if (shake > 0.1) {
    view.shakeX = (Math.random() - 0.5) * 2 * shake;
    view.shakeY = (Math.random() - 0.5) * 2 * shake;
    shake *= Math.pow(0.0018, dt); // fast decay
  } else {
    view.shakeX = view.shakeY = 0;
    shake = 0;
  }
  const camTarget = Math.max(0, Math.min(WORLD.w - view.viewW,
    game.player.x + 110 - view.viewW / 2));
  view.cameraX += (camTarget - view.cameraX) * Math.min(1, dt * 5);
  if (view.viewW >= WORLD.w) view.cameraX = 0;
  ctx.setTransform(view.dpr || 1, 0, 0, view.dpr || 1,
    -view.cameraX * (view.dpr || 1), 0);
  drawScene(ctx, game, view);
}
requestAnimationFrame(frameLoop);

// Test / playtest hook (same pattern as tetris).
window.__xiaobai = {
  game,
  input,
  start: startGame,
  snapshot: () => game.snapshot(),
};
