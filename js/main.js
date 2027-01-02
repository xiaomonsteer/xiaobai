// Xiaobai — Phaser 3 entry. Scenes: Boot (textures) -> Game.
// DOM overlay (card, hold buttons) stays in index.html for crisp touch UI;
// the game world, rig, hazards and particles live in Phaser.
// Architecture: levels.js (data) + logic.js (pure sim) + rig.js (character)
// + art/* (painted textures) + sound.js + input.js. See ARCHITECTURE.md.

import { Game } from "./logic.js";
import { LEVEL1 } from "./levels.js";
import { XiaobaiRig, loadPartTextures } from "./rig.js";
import { paintBackground } from "./art/background.js";
import { paintAirship, paintPropeller, paintPoop, paintSplat, paintFly } from "./art/airship.js";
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
    if (!this.textures.exists("airship")) {
      this.textures.addCanvas("airship", paintAirship());
      this.textures.addCanvas("propeller", paintPropeller());
      this.textures.addCanvas("poop", paintPoop());
      this.textures.addCanvas("splat", paintSplat());
      this.textures.addCanvas("fly", paintFly());
    }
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
    bg.setScale(level.world.w / bg.width, 720 / bg.height);
    bg.setDepth(0);

    this.neighbors = level.throwers.map(({ x }, i) => {
      const n = this.add.image(x + 6, 196, "neighbor");
      const sc = [0.31, 0.27, 0.29][i % 3];
      n.setScale(i % 2 ? -sc : sc, sc); // varied size, mirrored
      if (i === 1) n.setTint(0xd8c2e8);
      if (i === 2) n.setTint(0xbfe0d8);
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
    this.decals = [];
    this.stinkT = 0;
    // Airship (envelope+gondola+pilot texture, spinning propeller behind).
    this.shipProp = this.add.image(-182, 4, "propeller").setScale(0.8);
    this.shipImg = this.add.image(0, 0, "airship").setScale(0.8);
    this.ship = this.add.container(-9999, level.hazard.airship.y,
                                   [this.shipProp, this.shipImg]);
    this.ship.setDepth(5);
    // Poop-on-head tableau pieces (shown on a poop hit).
    this.poopHead = this.add.image(0, 0, "poop").setDepth(9).setVisible(false);
    this.poopHead.setScale(0.95);
    this.headFlies = [0, 1, 2].map(() =>
      this.add.image(0, 0, "fly").setDepth(10).setVisible(false));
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
    // Retry after a hit resumes at the last safe spot (checkpoint);
    // Start / Again is a full restart from home.
    if (this.game_.phase === "hit") this.game_.retry();
    else this.game_.start();
    els.tryEl.textContent = "Try " + this.game_.attempt;
    this.hideCard();
    this.bump.setVisible(false);
    this.poopHead.setVisible(false);
    this.headFlies.forEach((f) => f.setVisible(false));
    this.stars.forEach((s) => s.setVisible(false));
    for (const [, spr] of this.bottleSprites) this.destroyHazardSprite(spr);
    this.bottleSprites.clear();
    for (const d of this.decals) d.im.destroy();
    this.decals = [];
  }

  destroyHazardSprite(spr) {
    spr.img.destroy(); spr.shadow.destroy();
    spr.ghosts?.forEach((g) => g.destroy());
    spr.flies?.forEach((f) => f.destroy());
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
      const isPoop = b.kind === "poop";
      const img = this.add.image(b.x, b.y,
        isPoop ? "poop" : b.kind === "green" ? "bottleGreen" : "bottleAmber");
      img.setScale(isPoop ? 0.78 : 0.37); img.setDepth(7);
      const shadow = this.add.image(b.x, level.world.groundY + 6, "shadow");
      shadow.setDepth(3);
      const ghosts = isPoop ? [] : [0.16, 0.08].map((a) => {
        const gh = this.add.image(b.x, b.y - 30, img.texture.key);
        gh.setScale(0.37); gh.setDepth(6); gh.setAlpha(a);
        return gh;
      });
      const flies = isPoop
        ? [0, 1].map(() => this.add.image(b.x, b.y, "fly").setDepth(8).setScale(0.9))
        : [];
      this.bottleSprites.set(b.id, { img, shadow, ghosts, flies });
      if (isPoop) {
        sound.poopWhistle(b.id);
      } else {
        sound.whistle(b.id);
        const nb = this.neighbors.reduce((best, n) =>
          Math.abs(n.userData.x - b.x) < Math.abs(best.userData.x - b.x) ? n : best);
        nb.userData.shake = 0.45;
      }
    } else if (ev.type === "splat") {
      const b = ev.bottle;
      sound.stopWhistle(b.id);
      const near = Math.abs(b.x - g.player.x) < 200;
      sound.splat(near);
      const decal = this.add.image(b.x, level.world.groundY + 4, "splat");
      decal.setDepth(3); decal.setScale(0.95);
      this.decals.push({ im: decal, life: 0, maxLife: 5 });
      this.burst(b.x, level.world.groundY - 10, "dust", 9,
                 { speed: 170, up: 150, scale: 0.85, grav: 620,
                   tints: [0x8a5a30, 0x7a4a26, 0xa5764a] });
      // smell wisps rising off the splat
      this.burst(b.x, level.world.groundY - 26, "dust", 4,
                 { speed: 26, up: 66, scale: 0.8, grav: -60, life: 1.4,
                   tints: [0x9fc46a, 0xb8d488] });
      if (near) this.cameras.main.shake(90, 0.0024);
      const spr = this.bottleSprites.get(b.id);
      if (spr) { this.destroyHazardSprite(spr); this.bottleSprites.delete(b.id); }
    } else if (ev.type === "checkpoint") {
      sound.pop();
      this.burst(ev.x, level.world.groundY - 150, "confetti", 12, {
        speed: 150, up: 170, scale: 0.7, grav: 460, life: 0.9,
        tints: [0xf4c95d, 0x2bb3a3, 0xe4578a],
      });
    } else if (ev.type === "shatter") {
      const b = ev.bottle;
      sound.stopWhistle(b.id);
      const near = Math.abs(b.x - g.player.x) < 190;
      sound.shatter(near);
      this.burst(b.x, level.world.groundY - 8, "shard", 11, { speed: 230, up: 190, scale: 0.75 });
      this.burst(b.x, level.world.groundY - 12, "foam", 8, { speed: 130, up: 170, scale: 0.8, grav: 560 });
      if (near) this.cameras.main.shake(90, 0.0022);
      const spr = this.bottleSprites.get(b.id);
      if (spr) { this.destroyHazardSprite(spr); this.bottleSprites.delete(b.id); }
    } else if (ev.type === "nearmiss") {
      sound.whoosh();
      this.gaspT = 0.55;
      this.burst(g.player.x + 26, level.world.groundY - 252, "sweat", 3,
                 { speed: 90, up: 60, scale: 0.8, grav: 420, life: 0.55 });
    } else if (ev.type === "hit") {
      sound.stopWhistle(ev.bottle.id);
      const isPoop = ev.kind === "poop";
      if (isPoop) { sound.splat(true); sound.bonk(); } else sound.bonk();
      this.cameras.main.shake(240, 0.006);
      this.burst(ev.x, level.world.groundY - 258, "star", 7,
                 { speed: 210, up: 150, scale: 0.9, life: 0.9 });
      if (isPoop)
        this.burst(ev.x, level.world.groundY - 250, "dust", 10,
                   { speed: 190, up: 170, scale: 0.85, grav: 640,
                     tints: [0x8a5a30, 0x7a4a26, 0x9fc46a] });
      const spr = this.bottleSprites.get(ev.bottle.id);
      if (spr) { this.destroyHazardSprite(spr); this.bottleSprites.delete(ev.bottle.id); }
      const cp = g.checkpoint;
      this.cardTimer = this.time.delayedCall(1150, () =>
        this.showCard(isPoop ? "💩" : "💫", isPoop ? "Eww!" : "Ouch!",
                      cp.name === "porch" ? "Watch the shadows" : "Back to the " + cp.name,
                      "Retry"));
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
      const spawnY = b.kind === "poop" ? level.hazard.airship.dropY
                                       : level.hazard.bottles.spawnY;
      const hK = Phaser.Math.Clamp(
        (b.y - spawnY) / (level.world.groundY - spawnY), 0, 1);
      // Poop shadow leads the drift so the landing spot reads clearly.
      const landX = b.x + (b.vx || 0) * Math.max(0,
        (level.world.groundY - b.y) / Math.max(60, b.vy + 240));
      spr.shadow.setPosition(b.kind === "poop" ? landX : b.x, level.world.groundY + 6);
      const shScale = b.kind === "poop" ? 1.25 : 1;
      spr.shadow.setScale((0.25 + hK * 0.85) * shScale, (0.5 + hK * 0.6) * shScale);
      spr.shadow.setAlpha(0.35 + hK * 0.65);
      spr.flies?.forEach((f, fi) => {
        const a = this.time_ * 9 + fi * Math.PI + b.id;
        f.setPosition(b.x + Math.cos(a) * 34, b.y - 16 + Math.sin(a * 1.7) * 10);
        f.setFlipX(Math.cos(a) < 0);
      });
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
      if (g.hitKind === "poop") {
        this.poopHead.setVisible(true)
          .setPosition(hx + 6, hy - 34).setRotation(-0.18);
        this.headFlies.forEach((f, i) => {
          const a = this.time_ * 6.5 + i * (Math.PI * 2 / 3);
          f.setVisible(true)
           .setPosition(hx + Math.cos(a) * 56, hy - 52 + Math.sin(a * 1.6) * 13)
           .setFlipX(Math.cos(a) < 0);
        });
        this.stinkT -= dt;
        if (this.stinkT <= 0) {
          this.stinkT = 0.34;
          this.burst(hx + 6, hy - 58, "dust", 2,
                     { speed: 20, up: 58, scale: 0.75, grav: -70, life: 1.3,
                       tints: [0x9fc46a, 0xb8d488] });
        }
      } else {
        this.bump.setVisible(true).setPosition(hx + 10, hy - 30).setScale(0.9);
      }
      this.stars.forEach((s, i) => {
        const a = this.time_ * 3.4 + i * (Math.PI * 2 / 3);
        s.setVisible(true)
         .setPosition(hx + Math.cos(a) * 52, hy - 38 + Math.sin(a) * 15)
         .setRotation(a);
      });
    }

    // Airship: bob, tilt, propeller, engine putter by proximity.
    {
      const ship = g.airship;
      if (ship.active) {
        this.ship.setVisible(true);
        this.ship.x = ship.x;
        this.ship.y = ship.y + Math.sin(this.time_ * 1.7) * 7;
        this.ship.rotation = Math.sin(this.time_ * 1.3) * 0.022;
        this.shipProp.rotation += dt * 34;
        const camCx = this.cameras.main.scrollX +
          this.scale.width / this.cameras.main.zoom / 2;
        const prox = Phaser.Math.Clamp(1 - Math.abs(ship.x - camCx) / 1150, 0, 1);
        sound.airship(g.phase === "playing" || g.phase === "hit" ? prox : prox * 0.4);
      } else {
        this.ship.setVisible(false);
        sound.airship(0);
      }
    }

    // Splat decals fade out.
    for (let i = this.decals.length - 1; i >= 0; i--) {
      const d = this.decals[i];
      d.life += dt;
      if (d.life > d.maxLife - 1.2)
        d.im.setAlpha(Math.max(0, (d.maxLife - d.life) / 1.2));
      if (d.life >= d.maxLife) { d.im.destroy(); this.decals.splice(i, 1); }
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
