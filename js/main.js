// Xiaobai — Phaser 3 entry. Scenes: Boot (textures) -> Game.
// DOM overlay (card, hold buttons) stays in index.html for crisp touch UI;
// the game world, rig, hazards and particles live in Phaser.
// Architecture: levels.js (data) + logic.js (pure sim) + rig.js (character)
// + art/* (painted textures) + sound.js + input.js. See ARCHITECTURE.md.

import { Game } from "./logic.js";
import { LEVEL1 } from "./levels.js";
import { XiaobaiRig, loadPartTextures } from "./rig.js";
import { paintBackground } from "./art/background.js";
import { SoundBank } from "./sound.js";
import { Input } from "./input.js";

const level = LEVEL1;
const sound = new SoundBank();
const $ = (id) => document.getElementById(id);
const els = {
  frame: $("frame"), overlay: $("overlay"), cardEmoji: $("card-emoji"),
  cardTitle: $("card-title"), cardHint: $("card-hint"), cardBtn: $("card-btn"),
  tryEl: $("try"), soundBtn: $("btn-sound"),
};
els.soundBtn.textContent = sound.muted ? "🔇" : "🔊";
els.soundBtn.addEventListener("click", () => {
  els.soundBtn.textContent = sound.toggle() ? "🔇" : "🔊";
});
const input = new Input({
  leftBtn: $("btn-left"), rightBtn: $("btn-right"),
  onFirstTouch: () => { if (!sound.muted) sound.ensure(); },
});

function layoutFrame() {
  const stage = $("stage").getBoundingClientRect();
  const wide = stage.width / stage.height >= 1.35;
  let w, h;
  if (wide) {
    w = Math.min(stage.width - 12, (stage.height - 8) * 16 / 9);
    h = w * 9 / 16;
  } else {
    w = stage.width - 8; h = stage.height - 8;
  }
  els.frame.style.width = w + "px";
  els.frame.style.height = h + "px";
}
layoutFrame();
window.addEventListener("resize", layoutFrame);

function makeEffectTextures(scene) {
  const paint = (key, w, h, fn) => {
    if (scene.textures.exists(key)) return;
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    fn(cv.getContext("2d"), w, h);
    scene.textures.addCanvas(key, cv);
  };
  paint("shadow", 128, 36, (c) => {
    const g = c.createRadialGradient(64, 18, 4, 64, 18, 62);
    g.addColorStop(0, "rgba(30,16,20,0.72)");
    g.addColorStop(1, "rgba(30,16,20,0)");
    c.fillStyle = g;
    c.save(); c.translate(64, 18); c.scale(1, 0.28); c.translate(-64, -18);
    c.beginPath(); c.arc(64, 18, 62, 0, 7); c.fill(); c.restore();
  });
  paint("shard", 36, 36, (c) => {
    c.fillStyle = "rgba(190,235,205,0.92)";
    c.beginPath();
    c.moveTo(4, 28); c.lineTo(16, 4); c.lineTo(24, 18); c.lineTo(33, 12);
    c.lineTo(28, 30); c.lineTo(14, 33); c.closePath(); c.fill();
    c.fillStyle = "rgba(255,255,255,0.75)";
    c.beginPath(); c.moveTo(14, 26); c.lineTo(18, 10); c.lineTo(23, 19); c.closePath(); c.fill();
  });
  paint("foam", 40, 40, (c) => {
    c.fillStyle = "rgba(255,250,238,0.95)";
    for (const [x, y, r] of [[14, 24, 10], [26, 20, 12], [20, 13, 8], [31, 29, 7]]) {
      c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    }
  });
  paint("dust", 48, 36, (c) => {
    c.fillStyle = "rgba(216,196,168,0.55)";
    for (const [x, y, r] of [[14, 24, 10], [28, 20, 13], [38, 26, 8]]) {
      c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    }
  });
  paint("star", 44, 44, (c) => {
    c.fillStyle = "#ffd23e"; c.strokeStyle = "#332016"; c.lineWidth = 2.6;
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 8 : 19;
      const x = 22 + Math.cos(a) * r, y = 22 + Math.sin(a) * r;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.closePath(); c.fill(); c.stroke();
  });
  paint("sweat", 30, 42, (c) => {
    c.fillStyle = "rgba(150,210,240,0.95)";
    c.beginPath();
    c.moveTo(15, 2); c.quadraticCurveTo(28, 22, 24, 32);
    c.quadraticCurveTo(20, 41, 13, 40); c.quadraticCurveTo(4, 38, 6, 28);
    c.quadraticCurveTo(8, 18, 15, 2); c.fill();
    c.fillStyle = "rgba(255,255,255,0.85)";
    c.beginPath(); c.arc(11, 28, 3.4, 0, 7); c.fill();
  });
  paint("confetti", 22, 14, (c) => { c.fillStyle = "#ffffff"; c.fillRect(1, 1, 20, 12); });
  paint("bump", 64, 44, (c) => {
    const g = c.createRadialGradient(32, 30, 4, 32, 30, 30);
    g.addColorStop(0, "#ffb0a0"); g.addColorStop(1, "#e2707a");
    c.fillStyle = g;
    c.beginPath(); c.ellipse(32, 34, 27, 19, 0, Math.PI, 0); c.fill();
    c.strokeStyle = "rgba(51,32,22,0.8)"; c.lineWidth = 3; c.stroke();
  });
}

class BootScene extends Phaser.Scene {
  constructor() { super("boot"); }
  preload() { loadPartTextures(this); }
  create() {
    if (!this.textures.exists("bg"))
      this.textures.addCanvas("bg", paintBackground(level));
    makeEffectTextures(this);
    this.scene.start("game");
  }
}

class GameScene extends Phaser.Scene {
  constructor() { super("game"); }

  create() {
    this.game_ = new Game({ seed: (Math.random() * 1e9) | 0, level });
    this.acc = 0;
    this.time_ = 0;
    this.gaspT = 0;
    this.skidT = 0;
    this.cardTimer = null;
    this.lastStepPhase = 0;

    const bg = this.add.image(0, 0, "bg").setOrigin(0, 0);
    bg.setScale(1280 / bg.width, 720 / bg.height);
    bg.setDepth(0);

    this.neighbors = level.throwers.map(({ x }, i) => {
      const n = this.add.image(x + 6, 196, "neighbor");
      n.setScale(i ? -0.27 : 0.31, i ? 0.27 : 0.31); // varied size, mirrored
      if (i) n.setTint(0xd8c2e8);
      n.setDepth(2);
      n.setOrigin(0.5, 0.62);
      n.userData = { baseY: 196, shake: 0, x };
      return n;
    });

    this.playerShadow = this.add.image(level.startX, level.world.groundY + 8, "shadow");
    this.playerShadow.setDepth(3); this.playerShadow.setScale(1.55, 1.25);

    this.rig = new XiaobaiRig(this, level.startX, level.world.groundY);
    this.rig.groundY = level.world.groundY;
    this.rig.root.setDepth(6);

    this.bottleSprites = new Map();
    this.particles = [];
    this.stars = [0, 1, 2].map(() => {
      const s = this.add.image(0, 0, "star").setDepth(9).setVisible(false);
      s.setScale(0.85);
      return s;
    });
    this.bump = this.add.image(0, 0, "bump").setDepth(8).setVisible(false);

    this.cameras.main.setBounds(0, 0, level.world.w, level.world.h);
    this.fitCamera();
    this.scale.on("resize", () => this.fitCamera());

    els.cardBtn.onclick = () => this.startRun();
    this.showCard("🍺", "Run!", "Hold ▶", "Start");
    window.__xiaobai = {
      snapshot: () => this.game_.snapshot(),
      scene: this,
    };
  }

  fitCamera() {
    const cam = this.cameras.main;
    cam.setZoom(this.scale.height / level.world.h);
  }

  showCard(emoji, title, hint, btn) {
    els.cardEmoji.textContent = emoji;
    els.cardTitle.textContent = title;
    els.cardHint.innerHTML = hint;
    els.cardBtn.textContent = btn;
    els.overlay.classList.remove("hidden");
    // restart pop animation
    const card = $("card");
    card.style.animation = "none"; void card.offsetWidth; card.style.animation = "";
  }
  hideCard() { els.overlay.classList.add("hidden"); }

  startRun() {
    if (!sound.muted) sound.ensure();
    sound.pop();
    this.game_.start();
    els.tryEl.textContent = "Try " + this.game_.attempt;
    this.hideCard();
    this.bump.setVisible(false);
    this.stars.forEach((s) => s.setVisible(false));
    for (const [, spr] of this.bottleSprites) { spr.img.destroy(); spr.shadow.destroy(); spr.ghosts?.forEach((g) => g.destroy()); }
    this.bottleSprites.clear();
  }

  burst(x, y, key, n, opts = {}) {
    for (let i = 0; i < n; i++) {
      const im = this.add.image(x, y, key).setDepth(opts.depth ?? 8);
      const a = Math.random() * Math.PI * 2;
      const sp = (opts.speed ?? 190) * (0.35 + Math.random() * 0.85);
      this.particles.push({
        im,
        vx: Math.cos(a) * sp + (opts.vx ?? 0),
        vy: Math.sin(a) * sp * 0.7 - (opts.up ?? 130),
        vr: (Math.random() - 0.5) * 14,
        life: 0, maxLife: (opts.life ?? 0.75) * (0.6 + Math.random() * 0.7),
        grav: opts.grav ?? 760,
        scale: (opts.scale ?? 0.8) * (0.6 + Math.random() * 0.8),
        tint: opts.tints ? Phaser.Utils.Array.GetRandom(opts.tints) : null,
      });
      const p = this.particles[this.particles.length - 1];
      im.setScale(p.scale);
      if (p.tint) im.setTint(p.tint);
      im.setRotation(Math.random() * 6.28);
    }
  }

  onEvent(ev) {
    const g = this.game_;
    if (ev.type === "spawn") {
      const b = ev.bottle;
      const img = this.add.image(b.x, b.y, b.kind === "green" ? "bottleGreen" : "bottleAmber");
      img.setScale(0.37); img.setDepth(7); // ~62px tall bottle, readable threat
      const shadow = this.add.image(b.x, level.world.groundY + 6, "shadow");
      shadow.setDepth(3);
      const ghosts = [0.16, 0.08].map((a) => {
        const gh = this.add.image(b.x, b.y - 30, img.texture.key);
        gh.setScale(0.37); gh.setDepth(6); gh.setAlpha(a);
        return gh;
      });
      this.bottleSprites.set(b.id, { img, shadow, ghosts });
      sound.whistle(b.id);
      const nb = this.neighbors.reduce((best, n) =>
        Math.abs(n.userData.x - b.x) < Math.abs(best.userData.x - b.x) ? n : best);
      nb.userData.shake = 0.45;
    } else if (ev.type === "shatter") {
      const b = ev.bottle;
      sound.stopWhistle(b.id);
      const near = Math.abs(b.x - g.player.x) < 190;
      sound.shatter(near);
      this.burst(b.x, level.world.groundY - 8, "shard", 11, { speed: 230, up: 190, scale: 0.75 });
      this.burst(b.x, level.world.groundY - 12, "foam", 8, { speed: 130, up: 170, scale: 0.8, grav: 560 });
      if (near) this.cameras.main.shake(90, 0.0022);
      const spr = this.bottleSprites.get(b.id);
      if (spr) { spr.img.destroy(); spr.shadow.destroy(); spr.ghosts?.forEach((g) => g.destroy()); this.bottleSprites.delete(b.id); }
    } else if (ev.type === "nearmiss") {
      sound.whoosh();
      this.gaspT = 0.55;
      this.burst(g.player.x + 26, level.world.groundY - 252, "sweat", 3,
                 { speed: 90, up: 60, scale: 0.8, grav: 420, life: 0.55 });
    } else if (ev.type === "hit") {
      sound.stopWhistle(ev.bottle.id);
      sound.bonk();
      this.cameras.main.shake(240, 0.006);
      this.burst(ev.x, level.world.groundY - 258, "star", 7,
                 { speed: 210, up: 150, scale: 0.9, life: 0.9 });
      const spr = this.bottleSprites.get(ev.bottle.id);
      if (spr) { spr.img.destroy(); spr.shadow.destroy(); spr.ghosts?.forEach((g) => g.destroy()); this.bottleSprites.delete(ev.bottle.id); }
      this.cardTimer = this.time.delayedCall(1050, () =>
        this.showCard("💫", "Ouch!", "Watch the shadows", "Retry"));
    } else if (ev.type === "win") {
      sound.win();
      this.burst(g.player.x, level.world.groundY - 240, "confetti", 46, {
        speed: 280, up: 260, scale: 0.9, grav: 520, life: 1.5,
        tints: [0xe4573d, 0xf4c95d, 0x2bb3a3, 0xe4578a, 0x7fb2c9],
      });
      this.cardTimer = this.time.delayedCall(850, () =>
        this.showCard("🎉", "You made it!", "Try " + g.attempt, "Again"));
    }
  }

  update(_time, deltaMs) {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.time_ += dt;
    const g = this.game_;
    const inp = input.read();

    // Skid detection: releasing / reversing at speed.
    if (g.phase === "playing") {
      const want = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      if (Math.abs(g.player.vx) > 185 && want !== Math.sign(g.player.vx) && this.skidT <= 0) {
        this.skidT = 0.3;
        sound.skid();
        this.burst(g.player.x, level.world.groundY - 4, "dust", 6,
                   { speed: 110, up: 36, scale: 0.9, grav: 130, life: 0.6 });
      }
    }
    this.skidT = Math.max(0, this.skidT - dt);
    this.gaspT = Math.max(0, this.gaspT - dt);

    this.acc += dt;
    const step = 1 / 240;
    while (this.acc >= step) {
      g.step(inp, step);
      this.acc -= step;
    }
    for (const ev of g.drainEvents()) this.onEvent(ev);

    const p = g.player;
    // Footsteps: dust + soft tap each stride crossing.
    if (g.phase === "playing" && p.moving) {
      const stride = Math.floor(p.runPhase * 2);
      if (stride !== this.lastStepPhase) {
        this.lastStepPhase = stride;
        sound.step();
        this.burst(p.x - p.dir * 18, level.world.groundY - 3, "dust", 1,
                   { speed: 55, up: 22, scale: 0.75, grav: 110, life: 0.5, depth: 4 });
      }
    }

    // Bottle sprites + telegraph shadows.
    let bottleClose = false;
    for (const b of g.bottles) {
      const spr = this.bottleSprites.get(b.id);
      if (!spr) continue;
      spr.img.setPosition(b.x, b.y);
      spr.img.setRotation(b.rot);
      spr.ghosts?.forEach((gh, gi) => {
        gh.setPosition(b.x, b.y - 34 * (gi + 1) - b.vy * 0.012 * (gi + 1));
        gh.setRotation(b.rot - b.vr * 0.05 * (gi + 1));
      });
      const hK = Phaser.Math.Clamp(
        (b.y - level.hazard.spawnY) / (level.world.groundY - level.hazard.spawnY), 0, 1);
      spr.shadow.setPosition(b.x, level.world.groundY + 6);
      spr.shadow.setScale(0.25 + hK * 0.85, 0.5 + hK * 0.6);
      spr.shadow.setAlpha(0.35 + hK * 0.65);
      if (Math.abs(b.x - p.x) < 105 && b.y < level.world.groundY - 190) bottleClose = true;
    }
    if (bottleClose && g.phase === "playing") this.gaspT = Math.max(this.gaspT, 0.18);

    // Neighbors bob + shake fist after a throw.
    for (const n of this.neighbors) {
      n.userData.shake = Math.max(0, n.userData.shake - dt);
      const sh = n.userData.shake > 0 ? Math.sin(this.time_ * 42) * 4 : 0;
      n.setPosition(n.userData.x + 6 + sh,
                    n.userData.baseY + Math.sin(this.time_ * 2.2 + n.userData.x) * 3);
      n.setRotation(sh * 0.012);
    }

    // Rig state.
    let state = "idle";
    if (g.phase === "hit") state = "hit";
    else if (g.phase === "win") state = "win";
    else if (this.skidT > 0 && Math.abs(p.vx) > 60) state = "skid";
    else if (p.moving) state = "run";
    this.rig.root.x = p.x;
    this.rig.update({
      state, t: this.time_, phaseTime: g.phaseTime, runPhase: p.runPhase,
      vx: p.vx, dir: p.dir, gasp: this.gaspT > 0,
    }, dt);
    this.playerShadow.setPosition(
      state === "hit" ? p.x - 95 : p.x, level.world.groundY + 8);
    this.playerShadow.setScale(state === "hit" ? 2.3 : 1.55, 1.25);
    this.playerShadow.setAlpha(state === "win" ? 0.75 : 1);

    // Dizzy stars + bump once she is down. Fall head centre is design
    // (-236,-58) x rig SCALE 0.46 = (-109,-27) game px from player origin.
    if (g.phase === "hit" && g.phaseTime > 0.55) {
      const hx = p.x - 109, hy = level.world.groundY - 27;
      this.bump.setVisible(true).setPosition(hx + 10, hy - 30).setScale(0.9);
      this.stars.forEach((s, i) => {
        const a = this.time_ * 3.4 + i * (Math.PI * 2 / 3);
        s.setVisible(true)
         .setPosition(hx + Math.cos(a) * 52, hy - 38 + Math.sin(a) * 15)
         .setRotation(a);
      });
    }

    // Particles.
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      pt.vy += pt.grav * dt;
      pt.im.x += pt.vx * dt;
      pt.im.y += pt.vy * dt;
      pt.im.rotation += pt.vr * dt;
      pt.im.setAlpha(Math.max(0, 1 - pt.life / pt.maxLife));
      if (pt.life >= pt.maxLife) { pt.im.destroy(); this.particles.splice(i, 1); }
    }

    // Camera: full scene when wide, follow-crop when narrow/portrait.
    const cam = this.cameras.main;
    const viewW = this.scale.width / cam.zoom;
    if (viewW >= level.world.w - 4) {
      cam.scrollX = (level.world.w - viewW) / 2;
    } else {
      const target = Phaser.Math.Clamp(p.x - viewW * 0.42, 0, level.world.w - viewW);
      cam.scrollX += (target - cam.scrollX) * Math.min(1, dt * 6);
    }
    cam.scrollY = 0;
  }
}

new Phaser.Game({
  type: Phaser.CANVAS,
  parent: "game",
  backgroundColor: "#f7b267",
  scale: { mode: Phaser.Scale.RESIZE, width: "100%", height: "100%" },
  render: { antialias: true, roundPixels: false },
  scene: [BootScene, GameScene],
});
