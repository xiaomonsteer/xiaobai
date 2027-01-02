// Xiaobai — Phaser 3 entry. Scenes: Boot (textures) -> Game.
// DOM overlay (card, hold/jump buttons) stays in index.html for crisp
// touch UI; the game world, rig, hazards and particles live in Phaser.
// Architecture: levels.js (data) + logic.js (pure sim) + rig.js (character)
// + art/* (painted textures) + sound.js + input.js. See ARCHITECTURE.md.
//
// Flow: Level 1 (bottle street, stop-and-go) -> win celebration -> the
// big-mouth monster lunges in and swallows her (skippable cutscene) ->
// Level 2 card -> inside the intestines (jump the rolling food + acid)
// -> she drops out with the monster's poop into the sewer -> Level 3
// card -> crouch under bats, jump rats -> outflow pipe -> fall into the
// sea -> Again restarts the whole game at Level 1.

import { Game } from "./logic.js";
import { LEVEL1, LEVEL2, LEVEL3, LEVEL4 } from "./levels.js";
import { XiaobaiRig, loadPartTextures } from "./rig.js";
import { paintBackground } from "./art/background.js";
import { paintIntestine } from "./art/intestine.js";
import { paintAirship, paintPropeller, paintPoop, paintSplat, paintFly } from "./art/airship.js";
import {
  paintMonsterBody, paintMonsterHeadTop, paintMonsterJaw,
  paintGulpBulge, paintBurpBubble, MONSTER_HINGE,
} from "./art/monster.js";
import { paintMeatball, paintChili, paintCorn, paintAcid } from "./art/food.js";
import { paintSewer } from "./art/sewer.js";
import { paintSea } from "./art/sea.js";
import { paintBat, paintRat, paintSeagull, paintMonsterFish, paintBoyfriend } from "./art/critters.js";
import { SoundBank } from "./sound.js";
import { Input } from "./input.js";

const sound = new SoundBank();
const $ = (id) => document.getElementById(id);
const els = {
  frame: $("frame"), overlay: $("overlay"), cardEmoji: $("card-emoji"),
  cardTitle: $("card-title"), cardHint: $("card-hint"), cardBtn: $("card-btn"),
  tryEl: $("try"), soundBtn: $("btn-sound"), midHint: $("mid-hint"),
};
els.soundBtn.textContent = sound.muted ? "🔇" : "🔊";
els.soundBtn.addEventListener("click", () => {
  els.soundBtn.textContent = sound.toggle() ? "🔇" : "🔊";
});
const input = new Input({
  leftBtn: $("btn-left"), rightBtn: $("btn-right"), jumpBtn: $("btn-jump"),
  crouchBtn: $("btn-crouch"),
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
  paint("bubble", 36, 36, (c) => {
    c.beginPath(); c.arc(18, 18, 15, 0, 7);
    c.fillStyle = "rgba(255,225,225,0.35)"; c.fill();
    c.strokeStyle = "rgba(255,205,205,0.8)"; c.lineWidth = 2.2; c.stroke();
    c.fillStyle = "rgba(255,255,255,0.9)";
    c.beginPath(); c.arc(12, 12, 3.6, 0, 7); c.fill();
  });
}

class BootScene extends Phaser.Scene {
  constructor() { super("boot"); }
  preload() { loadPartTextures(this); }
  create() {
    const add = (key, cv) => {
      if (!this.textures.exists(key)) this.textures.addCanvas(key, cv);
    };
    add("bg1", paintBackground(LEVEL1));
    add("bg2", paintIntestine(LEVEL2));
    add("bg3", paintSewer(LEVEL3));
    add("bg4", paintSea(LEVEL4));
    add("airship", paintAirship());
    add("propeller", paintPropeller());
    add("poop", paintPoop());
    add("splat", paintSplat());
    add("fly", paintFly());
    add("monsterBody", paintMonsterBody());
    add("monsterHead", paintMonsterHeadTop());
    add("monsterJaw", paintMonsterJaw());
    add("gulp", paintGulpBulge());
    add("burp", paintBurpBubble());
    add("meatball", paintMeatball());
    add("chili", paintChili());
    add("corn", paintCorn());
    add("acid", paintAcid());
    add("batUp", paintBat(true));
    add("batDown", paintBat(false));
    add("rat0", paintRat(0));
    add("rat1", paintRat(1));
    add("gull", paintSeagull());
    add("fishOpen", paintMonsterFish(true));
    add("fishShut", paintMonsterFish(false));
    add("boyfriend", paintBoyfriend());
    makeEffectTextures(this);
    this.scene.start("game");
  }
}

const ROLLER_SCALE = { meatball: 0.64, chili: 0.52, corn: 0.56, rat: 0.68 };

class GameScene extends Phaser.Scene {
  constructor() { super("game"); }

  create() {
    this.level = LEVEL1;
    this.game_ = new Game({ seed: (Math.random() * 1e9) | 0, level: LEVEL1 });
    this.acc = 0;
    this.time_ = 0;
    this.gaspT = 0;
    this.skidT = 0;
    this.cardTimer = null;
    this.lastStepPhase = 0;
    this.uiState = "start"; // start|playing|cutscene|level2card|level3card|level4card|win4
    this.cut = null;
    this.acidBubbleT = 0;

    this.bg = this.add.image(0, 0, "bg1").setOrigin(0, 0).setDepth(0);
    this.peristalsis = this.add.graphics().setDepth(2);

    this.neighbors = LEVEL1.throwers.map(({ x }, i) => {
      const n = this.add.image(x + 6, 196, "neighbor");
      const sc = [0.31, 0.27, 0.29][i % 3];
      n.setScale(i % 2 ? -sc : sc, sc);
      if (i === 1) n.setTint(0xd8c2e8);
      if (i === 2) n.setTint(0xbfe0d8);
      n.setDepth(2);
      n.setOrigin(0.5, 0.62);
      n.userData = { baseY: 196, shake: 0, x };
      return n;
    });

    this.playerShadow = this.add.image(LEVEL1.startX, LEVEL1.world.groundY + 8, "shadow");
    this.playerShadow.setDepth(3); this.playerShadow.setScale(1.55, 1.25);

    this.rig = new XiaobaiRig(this, LEVEL1.startX, LEVEL1.world.groundY);
    this.rig.groundY = LEVEL1.world.groundY;
    this.rig.root.setDepth(6);

    this.bottleSprites = new Map();
    this.rollerSprites = new Map();
    this.batSprites = new Map();
    this.fishSprites = new Map();
    this.wakeT = 0;
    this.acidSprites = [];
    this.particles = [];
    this.decals = [];
    this.stinkT = 0;

    // Airship (Level 1).
    this.shipProp = this.add.image(-182, 4, "propeller").setScale(0.8);
    this.shipImg = this.add.image(0, 0, "airship").setScale(0.8);
    this.ship = this.add.container(-9999, LEVEL1.hazard.airship.y,
                                   [this.shipProp, this.shipImg]);
    this.ship.setDepth(5);

    // Big-mouth monster (swallow cutscene). Container origin: ground under
    // its centre; layers are 640x600 at scale 0.92, jaw pivots on the hinge.
    const MS = 0.92;
    this.monsterScale = MS;
    const layerY = -300 * MS;
    this.monsterBody = this.add.image(0, layerY, "monsterBody").setScale(MS);
    this.gulpBulge = this.add.image(0, 0, "gulp").setScale(0.9).setVisible(false);
    this.monsterJaw = this.add.image(
      (MONSTER_HINGE.x - 320) * MS, layerY + (MONSTER_HINGE.y - 300) * MS, "monsterJaw");
    this.monsterJaw.setOrigin(MONSTER_HINGE.x / 640, MONSTER_HINGE.y / 600);
    this.monsterJaw.setScale(MS);
    this.monsterHead = this.add.image(0, layerY, "monsterHead").setScale(MS);
    this.monster = this.add.container(-9999, LEVEL1.world.groundY,
      [this.monsterBody, this.gulpBulge, this.monsterJaw, this.monsterHead]);
    this.monster.setDepth(8).setVisible(false);
    this.burpBubble = this.add.image(0, 0, "burp").setDepth(10).setVisible(false);

    // Big poop that drops out with her into the sewer (cutscene).
    this.dropPoop = this.add.image(0, 0, "poop").setDepth(7).setVisible(false);
    this.dropPoop.setScale(1.65);
    this.gull = this.add.image(0, 0, "gull").setDepth(9).setVisible(false);
    this.gull.setScale(0.85);
    // Fierce boyfriend waiting at the office door (Level 4 ending).
    this.boyfriend = this.add.image(0, 0, "boyfriend").setDepth(8).setVisible(false);
    this.boyfriend.setScale(0.66);
    this.boyfriend.setOrigin(0.5, 0.97);
    this.seaOverlay = this.add.graphics().setDepth(7);
    this.dripT = 0;

    // Poop-on-head tableau pieces.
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

    // Fade-to-black for the swallow -> Level 2 handover.
    this.fade = this.add.rectangle(0, 0, 4000, 2000, 0x14060c)
      .setOrigin(0, 0).setScrollFactor(0).setDepth(50).setAlpha(0);

    this.cameras.main.setBounds(0, 0, LEVEL1.world.w, LEVEL1.world.h);
    this.fitCamera();
    this.scale.on("resize", () => this.fitCamera());

    els.cardBtn.onclick = () => this.startRun();
    // Skip the swallow cutscene on a fresh tap/key (not the held run key).
    const skip = () => { if (this.uiState === "cutscene" && this.cut && this.cut.t > 0.3) this.finishCutscene(); };
    window.addEventListener("keydown", (e) => { if (!e.repeat) skip(); });
    els.frame.addEventListener("pointerdown", skip);

    // Debug hooks (not in UI): ?level=2 starts at the Level 2 card.
    const params = new URLSearchParams(location.search);
    if (params.get("level") === "2") {
      this.setupLevel(LEVEL2);
      this.uiState = "level2card";
      this.showCard("🌀", "Level 2", "Jump!", "Go");
    } else if (params.get("level") === "3") {
      this.setupLevel(LEVEL3);
      this.uiState = "level3card";
      this.showCard("🦇", "Level 3", "Crouch! Jump!", "Go");
    } else if (params.get("level") === "4") {
      this.setupLevel(LEVEL4);
      this.uiState = "level4card";
      this.showCard("🌊", "Level 4", "Leap!", "Go");
    } else {
      this.setupLevel(LEVEL1);
      this.showCard("🍺", "Run!", "Hold ▶", "Start");
    }
    window.__xiaobai = {
      snapshot: () => ({
        ...this.game_.snapshot(),
        ui: this.uiState,
        cut: this.cut ? this.cut.stage : null,
        monsterX: this.monster.visible ? Math.round(this.monster.x) : null,
      }),
      scene: this,
      startLevel2: () => {
        this.cut = null;
        this.setupLevel(LEVEL2);
        this.uiState = "level2card";
        this.showCard("🌀", "Level 2", "Jump!", "Go");
      },
      startLevel3: () => {
        this.cut = null;
        this.setupLevel(LEVEL3);
        this.uiState = "level3card";
        this.showCard("🦇", "Level 3", "Crouch! Jump!", "Go");
      },
      startLevel4: () => {
        this.cut = null;
        this.setupLevel(LEVEL4);
        this.uiState = "level4card";
        this.showCard("🌊", "Level 4", "Leap!", "Go");
      },
      skipCutscene: () => { if (this.cut) this.finishCutscene(); },
    };
  }

  fitCamera() {
    const cam = this.cameras.main;
    cam.setZoom(this.scale.height / this.level.world.h);
  }

  // Swap the whole stage to a level: background, camera bounds, landmarks,
  // acid sprites, hints. Logic state resets via game.loadLevel.
  setupLevel(level) {
    this.level = level;
    this.game_.loadLevel(level);
    this.bg.setTexture(
      level.id === "level2" ? "bg2" : level.id === "level3" ? "bg3"
      : level.id === "level4" ? "bg4" : "bg1");
    this.bg.setScale(level.world.w / this.bg.width, 720 / this.bg.height);
    this.cameras.main.setBounds(0, 0, level.world.w, level.world.h);
    this.cameras.main.scrollX = 0;
    this.fitCamera();
    const isL1 = level.id === "level1";
    this.neighbors.forEach((n) => n.setVisible(isL1));
    this.ship.setVisible(false);
    this.monster.setVisible(false);
    this.burpBubble.setVisible(false);
    this.dropPoop.setVisible(false);
    this.gull.setVisible(false);
    this.boyfriend.setVisible(false);
    this.seaOverlay.clear();
    this.rig.root.setVisible(true);
    this.rig.root.setAlpha(1);
    this.rig.root.rotation = 0;
    this.rig.groundY = level.world.groundY;
    this.rig.root.x = level.startX;
    els.midHint.innerHTML = isL1 ? "◀&nbsp;hold&nbsp;▶"
      : level.id === "level2" ? "hold&nbsp;▶&nbsp;+&nbsp;Jump!"
      : level.id === "level3" ? "Crouch&nbsp;🦇&nbsp;Jump&nbsp;🐀"
      : "Leap&nbsp;🐟&nbsp;💩";
    // Acid puddle sprites (Level 2).
    for (const s of this.acidSprites) s.destroy();
    this.acidSprites = (level.hazard.acid || []).map((pool) => {
      const im = this.add.image((pool.x0 + pool.x1) / 2, level.world.groundY + 12, "acid");
      im.setScale((pool.x1 - pool.x0 + 64) / 240, 0.58);
      im.setDepth(3);
      return im;
    });
    this.clearHazards();
    this.hideTableau();
  }

  clearHazards() {
    for (const [, spr] of this.bottleSprites) this.destroyHazardSprite(spr);
    this.bottleSprites.clear();
    for (const [, spr] of this.rollerSprites) {
      spr.img.destroy(); spr.shadow.destroy();
    }
    this.rollerSprites.clear();
    for (const [, spr] of this.batSprites) {
      spr.img.destroy(); spr.shadow.destroy();
    }
    this.batSprites.clear();
    for (const [, spr] of this.fishSprites) {
      spr.img.destroy(); spr.shadow.destroy();
    }
    this.fishSprites.clear();
    for (const d of this.decals) d.im.destroy();
    this.decals = [];
  }

  hideTableau() {
    this.bump.setVisible(false);
    this.poopHead.setVisible(false);
    this.headFlies.forEach((f) => f.setVisible(false));
    this.stars.forEach((s) => s.setVisible(false));
  }

  showCard(emoji, title, hint, btn) {
    els.cardEmoji.textContent = emoji;
    els.cardTitle.textContent = title;
    els.cardHint.innerHTML = hint;
    els.cardBtn.textContent = btn;
    els.overlay.classList.remove("hidden");
    const card = $("card");
    card.style.animation = "none"; void card.offsetWidth; card.style.animation = "";
  }
  hideCard() { els.overlay.classList.add("hidden"); }

  startRun() {
    if (!sound.muted) sound.ensure();
    sound.pop();
    if (this.uiState === "win4") { this.cut = null; this.setupLevel(LEVEL1); } // Again: full game
    // Retry after a hit resumes at the last safe spot (checkpoint, same
    // level); Start / Go / Again is a full restart of the current level.
    if (this.game_.phase === "hit") this.game_.retry();
    else this.game_.start();
    this.uiState = "playing";
    els.tryEl.textContent = "Try " + this.game_.attempt;
    this.hideCard();
    this.hideTableau();
    this.clearHazards();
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

  confettiAt(x, y, n = 40) {
    this.burst(x, y, "confetti", n, {
      speed: 280, up: 260, scale: 0.9, grav: 520, life: 1.5,
      tints: [0xe4573d, 0xf4c95d, 0x2bb3a3, 0xe4578a, 0x7fb2c9],
    });
  }

  // ---- swallow cutscene -------------------------------------------------
  startCutscene() {
    this.uiState = "cutscene";
    this.cut = { kind: "swallow", t: 0, stage: "celebrate",
                 px: this.game_.player.x, flags: {} };
    sound.win();
    this.confettiAt(this.cut.px, this.level.world.groundY - 240, 46);
  }

  finishCutscene() {
    if (!this.cut) return;
    const kind = this.cut.kind;
    this.fade.setAlpha(0);
    if (kind === "poopdrop") {
      this.cut = null;
      this.dropPoop.setVisible(false);
      this.headFlies.forEach((f) => f.setVisible(false));
      this.rig.root.rotation = 0;
      this.uiState = "level3card";
      this.showCard("🦇", "Level 3", "Crouch! Jump!", "Go");
    } else if (kind === "sea") {
      // Splash -> surfaces swimming -> Level 4 in the sea.
      this.cut = null;
      this.setupLevel(LEVEL4);
      this.uiState = "level4card";
      this.showCard("🌊", "Level 4", "Leap!", "Go");
    } else if (kind === "shore") {
      // Keep the cut object so the closed door stays behind the card.
      this.cut.stage = "gone";
      this.uiState = "win4";
      this.showCard("🏢", "To be continued…", "Try " + this.game_.attempt, "Again");
    } else {
      this.cut = null;
      this.setupLevel(LEVEL2);
      this.uiState = "level2card";
      this.showCard("🌀", "Level 2", "Jump!", "Go");
    }
  }

  // Level 2 exit: she slides out of the intestine and drops into the
  // sewer together with the monster's big poop. Timeline: slide to the
  // exit glow, fade, fall from the drop pipe beside the poop, plop,
  // shake it off disgusted, Level 3 card.
  startPoopDrop() {
    this.uiState = "cutscene";
    this.cut = { kind: "poopdrop", t: 0, stage: "slide",
                 px: this.game_.player.x, flags: {} };
    sound.gulp();
  }

  updatePoopDrop(dt) {
    const cut = this.cut;
    cut.t += dt;
    const t = cut.t;
    const F = cut.flags;
    const once = (key, at, fn) => { if (t >= at && !F[key]) { F[key] = true; fn(); } };
    const gy = LEVEL3.world.groundY;
    once("fadeIn", 0.62, () => { cut.stage = "fade"; });
    if (t >= 0.62 && t < 1.02)
      this.fade.setAlpha(Math.min(1, (t - 0.62) / 0.4));
    once("sewer", 1.02, () => {
      cut.stage = "fall";
      this.setupLevel(LEVEL3); // cut object survives setupLevel
      this.dropPoop.setVisible(true).setScale(1.65).setRotation(0.12);
      sound.scream();
    });
    if (t >= 1.02 && t < 1.42)
      this.fade.setAlpha(Math.max(0, 1 - (t - 1.02) / 0.4));
    once("plop", 1.78, () => {
      cut.stage = "plop";
      sound.plop();
      sound.splat(true);
      this.cameras.main.shake(220, 0.005);
      this.burst(LEVEL3.startX + 40, gy - 14, "dust", 16,
                 { speed: 230, up: 190, scale: 0.95, grav: 640,
                   tints: [0x8a5a30, 0x7a4a26, 0x9fc46a, 0x5d8a96] });
      this.burst(LEVEL3.startX + 118, gy - 10, "dust", 12,
                 { speed: 200, up: 170, scale: 0.9, grav: 620,
                   tints: [0x8a5a30, 0x6e4526, 0x9fc46a] });
      const decal = this.add.image(LEVEL3.startX + 112, gy + 5, "splat");
      decal.setDepth(3); decal.setScale(1.7);
      this.decals.push({ im: decal, life: 0, maxLife: 30 });
    });
    once("eww", 2.05, () => { cut.stage = "shake"; sound.eww(); });
    if (t >= 1.78 && t < 2.9) { // stink wisps + flies round the poop
      this.stinkT -= dt;
      if (this.stinkT <= 0) {
        this.stinkT = 0.3;
        this.burst(LEVEL3.startX + 118, gy - 66, "dust", 2,
                   { speed: 18, up: 56, scale: 0.8, grav: -70, life: 1.3,
                     tints: [0x9fc46a, 0xb8d488] });
      }
      this.headFlies.forEach((f, i) => {
        const a = this.time_ * 6.5 + i * (Math.PI * 2 / 3);
        f.setVisible(true)
         .setPosition(LEVEL3.startX + 118 + Math.cos(a) * 58,
                      gy - 84 + Math.sin(a * 1.6) * 14)
         .setFlipX(Math.cos(a) < 0);
      });
    }
    if (t >= 3.05) this.finishCutscene();
  }

  // Level 3 finish: run out of the outflow pipe, fall into the sea,
  // splash, surface floating and spitting water, seagull overhead.
  startSeaFall() {
    this.uiState = "cutscene";
    this.cut = { kind: "sea", t: 0, stage: "runout",
                 px: this.game_.player.x, flags: {} };
  }

  updateSeaFall(dt) {
    const cut = this.cut;
    cut.t += dt;
    const t = cut.t;
    const F = cut.flags;
    const once = (key, at, fn) => { if (t >= at && !F[key]) { F[key] = true; fn(); } };
    once("scream", 0.68, () => { cut.stage = "fall"; sound.scream(); });
    once("splash", 1.72, () => {
      cut.stage = "splash";
      sound.splash(true);
      this.cameras.main.shake(180, 0.004);
      this.burst(3560, 646, "foam", 22,
                 { speed: 270, up: 330, scale: 1.05, grav: 780, life: 1.1,
                   tints: [0xffffff, 0xcfeef2, 0x9fd4dc] });
      this.burst(3560, 640, "bubble", 14,
                 { speed: 190, up: 260, scale: 0.95, grav: 520, life: 1.2 });
      this.gull.setVisible(true).setPosition(3260, 300).setFlipX(false);
      sound.gull();
    });
    once("spit", 2.25, () => {
      cut.stage = "float";
      sound.splash(false);
      this.burst(3536, 600, "bubble", 8,
                 { speed: 90, up: 130, scale: 0.8, grav: 560, life: 0.8 });
    });
    if (t >= 3.3 && this.uiState === "cutscene") this.finishCutscene();
  }

  // Level 4 finish: she climbs ashore dripping, the fierce boyfriend
  // grabs her hand and pulls her into the office building; revolving
  // door closes behind them. "To be continued…"
  startShore() {
    this.uiState = "cutscene";
    this.cut = { kind: "shore", t: 0, stage: "ashore",
                 px: this.game_.player.x, flags: {} };
    sound.splash(false);
  }

  updateShore(dt) {
    const cut = this.cut;
    cut.t += dt;
    const t = cut.t;
    const F = cut.flags;
    const gy = LEVEL4.world.groundY;
    const once = (key, at, fn) => { if (t >= at && !F[key]) { F[key] = true; fn(); } };
    once("drip", 0.85, () => {
      cut.stage = "drip";
      this.burst(3320, gy - 120, "bubble", 10,
                 { speed: 70, up: 30, scale: 0.75, grav: 640, life: 0.8 });
      sound.splash(false);
    });
    once("boyfriend", 1.35, () => {
      cut.stage = "grab";
      this.boyfriend.setVisible(true)
        .setPosition(LEVEL4.landmarks.doorX - 30, gy - 22)
        .setAlpha(1).setScale(0.66);
      sound.grumble();
    });
    once("grab", 2.15, () => { cut.stage = "pull"; sound.pop(); });
    once("door", 3.35, () => { cut.stage = "gone"; sound.doorWhoosh(); });
    if (t >= 3.95 && this.uiState === "cutscene") this.finishCutscene();
  }

  // Rig/drop-poop/gull transforms during cutscenes, applied after the
  // normal rig update (which would otherwise pin her to the player).
  applyCutsceneRig() {
    const cut = this.cut;
    if (!cut) return;
    const t = cut.t;
    if (cut.kind === "poopdrop") {
      const gy = LEVEL3.world.groundY;
      if (cut.stage === "slide" || cut.stage === "fade") {
        const k = Math.min(1, t / 0.62);
        this.rig.root.x = cut.px + k * 150;
      } else if (cut.stage === "fall") {
        const k = Math.min(1, (t - 1.02) / 0.76);
        const e = k * k;
        this.rig.root.x = LEVEL3.startX;
        this.rig.root.y = 268 + e * (gy - 268);
        this.rig.root.rotation = Math.sin(k * Math.PI) * 0.1;
        this.dropPoop.setPosition(LEVEL3.startX + 118,
                                  238 + e * (gy - 42 - 238));
        this.dropPoop.rotation = 0.12 + k * 0.5;
        this.playerShadow.setPosition(LEVEL3.startX + 40, gy + 8);
        this.playerShadow.setScale(0.6 + e * 1.3, 0.6 + e * 0.8);
      } else { // plop / shake: disgusted shake-off beside the poop
        const k = Math.min(1, (t - 1.78) / 0.5);
        this.rig.root.x = LEVEL3.startX;
        this.rig.root.y = gy;
        this.rig.root.rotation =
          Math.sin(Math.max(0, t - 1.95) * 26) * 0.045 *
          Math.max(0, 1 - Math.max(0, t - 1.95) / 0.85);
        this.dropPoop.setPosition(LEVEL3.startX + 118, gy - 42 + (1 - k) * 6);
        this.dropPoop.setScale(1.65 + k * 0.22, 1.65 - k * 0.34);
        this.dropPoop.rotation = 0.62 - k * 0.5;
        this.playerShadow.setPosition(LEVEL3.startX + 40, gy + 8);
        this.playerShadow.setScale(1.9, 1.3);
      }
    } else if (cut.kind === "sea") {
      const gy = LEVEL3.world.groundY;
      if (cut.stage === "runout") {
        const k = Math.min(1, t / 0.68);
        this.rig.root.x = cut.px + k * 205;
        this.rig.root.y = gy;
        this.playerShadow.setPosition(this.rig.root.x, gy + 8);
      } else if (cut.stage === "fall") {
        const k = Math.min(1, (t - 0.68) / 1.04);
        this.rig.root.x = cut.px + 205 + k * 175;
        this.rig.root.y = gy - Math.sin(k * Math.PI * 0.72) * 66 + k * k * 150;
        this.rig.root.rotation = k * 0.34;
        this.playerShadow.setVisible(false);
      } else { // splash / float: bobbing in the sea
        const bob = Math.sin(this.time_ * 2.3) * 7;
        this.rig.root.x = 3560;
        this.rig.root.y = 738 + bob;
        this.rig.root.rotation = Math.sin(this.time_ * 1.9) * 0.05;
        this.playerShadow.setVisible(false);
        if (this.gull.visible) {
          const gt = Math.max(0, t - 1.72);
          this.gull.setPosition(3260 + gt * 150,
                                300 - Math.sin(gt * 2.2) * 26 - gt * 12);
          this.gull.rotation = Math.sin(gt * 6) * 0.08;
          if (gt > 4.4) this.gull.setVisible(false);
        }
        // water band in front of her legs/dress hem
        const g = this.seaOverlay;
        g.clear();
        g.fillStyle(0x2e6b7d, 0.55);
        g.fillRect(3310, 656, 590, 64);
        g.lineStyle(3, 0xcfeef2, 0.5);
        for (let i = 0; i < 6; i++) {
          const y = 660 + i * 10;
          g.beginPath();
          for (let x = 3310; x <= 3900; x += 42) {
            const yy = y + Math.sin(this.time_ * 3 + x * 0.03 + i) * 2.6;
            if (x === 3310) g.moveTo(x, yy); else g.lineTo(x, yy);
          }
          g.strokePath();
        }
        g.lineStyle(5, 0xffffff, 0.85);
        g.beginPath();
        g.arc(3560, 658, 74 + Math.sin(this.time_ * 2.3) * 8, 0.15, Math.PI - 0.15);
        g.strokePath();
      }
    } else if (cut.kind === "shore") {
      const gy = LEVEL4.world.groundY;
      const doorX = LEVEL4.landmarks.doorX;
      this.playerShadow.setVisible(true);
      if (cut.stage === "ashore") {
        const k = Math.min(1, t / 0.85);
        this.rig.root.x = cut.px + k * 150;
        this.rig.root.y = gy + 16 - k * 38; // climbs from water to sand
        this.rig.root.rotation = (1 - k) * -0.12;
      } else if (cut.stage === "drip" || cut.stage === "grab") {
        this.rig.root.x = cut.px + 150;
        this.rig.root.y = gy - 22;
        this.rig.root.rotation = Math.sin(this.time_ * 22) * 0.02; // shaking off water
        if (cut.stage === "grab") {
          const k = Math.min(1, (t - 1.35) / 0.8);
          this.boyfriend.x = doorX - 30 - k * 118; // strides out to her
          this.boyfriend.y = gy - 22 - Math.abs(Math.sin(k * Math.PI * 3)) * 7;
        }
      } else if (cut.stage === "pull") {
        const k = Math.min(1, (t - 2.15) / 1.2);
        const e = k * k * (3 - 2 * k);
        this.boyfriend.x = doorX - 148 + e * 148;
        this.boyfriend.y = gy - 22 - Math.abs(Math.sin(k * Math.PI * 4)) * 6;
        this.rig.root.x = cut.px + 150 + e * (doorX - 66 - (cut.px + 150));
        this.rig.root.y = gy - 22 - Math.abs(Math.sin(k * Math.PI * 5)) * 9;
        this.rig.root.rotation = e * 0.14; // dragged, leaning back
        const fade = k > 0.78 ? 1 - (k - 0.78) / 0.22 : 1;
        this.boyfriend.setAlpha(fade);
        this.rig.root.setAlpha(fade);
      } else { // gone: door closed, both inside
        this.boyfriend.setVisible(false);
        this.rig.root.setVisible(false);
        this.playerShadow.setVisible(false);
      }
      if (cut.stage !== "gone")
        this.playerShadow.setPosition(this.rig.root.x, gy - 12);
    }
  }

  updateCutscene(dt) {
    if (!this.cut) return;
    if (this.cut.kind === "poopdrop") return this.updatePoopDrop(dt);
    if (this.cut.kind === "sea") return this.updateSeaFall(dt);
    if (this.cut.kind === "shore") return this.updateShore(dt);
    return this.updateSwallow(dt);
  }

  // Timeline (seconds): celebrate bounces, monster lunges in roaring,
  // chomp swallow, gulp bulge down the throat, belly pat + burp, fade.
  updateSwallow(dt) {
    const cut = this.cut;
    if (!cut) return;
    cut.t += dt;
    const t = cut.t;
    const gy = this.level.world.groundY;
    const px = cut.px;
    const F = cut.flags;
    const once = (key, at, fn) => { if (t >= at && !F[key]) { F[key] = true; fn(); } };

    once("conf2", 0.55, () => this.confettiAt(px, gy - 250, 30));
    once("conf3", 1.1, () => this.confettiAt(px, gy - 240, 30));

    // Monster entrance: slides in from the right, jaw opening, roaring.
    once("enter", 1.65, () => {
      cut.stage = "monster";
      this.monster.setVisible(true);
      this.monster.x = px + 700;
      this.monster.y = gy;
      sound.roar();
      this.cameras.main.shake(320, 0.004);
    });
    if (t >= 1.65 && t < 2.45) {
      const k = (t - 1.65) / 0.8;
      const e = 1 - Math.pow(1 - k, 3);
      this.monster.x = px + 700 - e * 230; // stops at px+470, looming
      this.monsterJaw.rotation = 0.34 - e * 0.72; // jaw drops open (front is left of hinge)
      this.monsterHead.rotation = -e * 0.05;
      this.gaspT = 0.3;
    }
    // Lunge + chomp: mouth engulfs her, jaw snaps shut.
    once("lunge", 2.45, () => { cut.stage = "lunge"; sound.roar(); });
    if (t >= 2.45 && t < 2.78) {
      const k = (t - 2.45) / 0.33;
      const e = k * k;
      this.monster.x = px + 470 - e * 392; // mouth centre lands on her
      this.monster.y = gy - Math.sin(k * Math.PI) * 26;
      this.monsterJaw.rotation = -0.38 - Math.sin(k * Math.PI) * 0.08;
    }
    once("chomp", 2.78, () => {
      cut.stage = "swallowed";
      this.monster.x = px + 78;
      this.monster.y = gy;
      this.monsterJaw.rotation = 0.34;
      this.rig.root.setVisible(false); // gulped whole
      this.playerShadow.setVisible(false);
      sound.chomp();
      this.cameras.main.shake(260, 0.007);
      this.burst(px, gy - 250, "sweat", 8,
                 { speed: 200, up: 120, scale: 0.9, grav: 500, life: 0.7 });
      this.burst(px - 30, gy - 190, "bubble", 6,
                 { speed: 120, up: 90, scale: 0.9, grav: 260, life: 0.8 });
    });
    // Gulp: bulge travels mouth -> throat -> belly.
    once("gulp", 3.05, () => {
      cut.stage = "gulp";
      sound.gulp();
      this.gulpBulge.setVisible(true);
    });
    if (t >= 3.05 && t < 3.95) {
      const k = (t - 3.05) / 0.9;
      const e = k * k * (3 - 2 * k);
      // container-local: mouth (-46,-258) -> belly (96,-168)
      this.gulpBulge.x = -46 + e * 142;
      this.gulpBulge.y = -258 + e * 90 + Math.sin(k * Math.PI) * 16;
      const s = 0.75 + Math.sin(k * Math.PI) * 0.45;
      this.gulpBulge.setScale(s, s * 0.92);
      this.monsterJaw.rotation = 0.34 + Math.sin(k * Math.PI * 2) * 0.035;
    }
    once("gulpDone", 3.95, () => this.gulpBulge.setVisible(false));
    // Belly pat (squash bounce) + burp bubble.
    if (t >= 3.95 && t < 4.55) {
      const k = (t - 3.95) / 0.6;
      const bounce = Math.sin(k * Math.PI * 2) * (1 - k);
      this.monster.setScale(1 + bounce * 0.045, 1 - bounce * 0.055);
      this.monsterHead.rotation = Math.sin(k * Math.PI) * 0.06;
    }
    once("burp", 4.25, () => {
      cut.stage = "burp";
      sound.burp();
      this.burpBubble.setVisible(true).setScale(0.4).setAlpha(0.95);
      this.burpBubble.setPosition(px - 60, gy - 300);
    });
    if (t >= 4.25 && t < 5.15) {
      const k = (t - 4.25) / 0.9;
      this.burpBubble.y -= dt * 96;
      this.burpBubble.x -= dt * 44;
      this.burpBubble.setScale(0.4 + k * 0.85);
      this.burpBubble.setAlpha(0.95 * (1 - k * 0.75));
    }
    // Fade to black, hand over to Level 2.
    if (t >= 4.75) {
      cut.stage = "fade";
      this.fade.setAlpha(Math.min(1, (t - 4.75) / 0.55));
    }
    if (t >= 5.35) this.finishCutscene();
  }

  onEvent(ev) {
    const g = this.game_;
    const gy = this.level.world.groundY;
    if (ev.type === "spawn") {
      const b = ev.bottle;
      const isPoop = b.kind === "poop";
      const img = this.add.image(b.x, b.y,
        isPoop ? "poop" : b.kind === "green" ? "bottleGreen" : "bottleAmber");
      img.setScale(isPoop ? 0.78 : 0.37); img.setDepth(7);
      const shadow = this.add.image(b.x, gy + 6, "shadow");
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
    } else if (ev.type === "spawnBat") {
      const b = ev.bat;
      const img = this.add.image(b.x, b.y, "batUp").setDepth(7);
      img.setScale(0.62);
      const shadow = this.add.image(b.x, gy + 6, "shadow").setDepth(3);
      shadow.setScale(1.15, 0.8); shadow.setAlpha(0.4);
      this.batSprites.set(b.id, { img, shadow, warned: false });
    } else if (ev.type === "batGone") {
      const spr = this.batSprites.get(ev.bat.id);
      if (spr) { spr.img.destroy(); spr.shadow.destroy(); this.batSprites.delete(ev.bat.id); }
    } else if (ev.type === "spawnFish") {
      const f = ev.fish;
      const img = this.add.image(f.x, f.y, "fishShut").setDepth(5);
      img.setScale(0.78);
      const shadow = this.add.image(f.x, gy + 34, "shadow").setDepth(3);
      shadow.setScale(2.6, 1.1); shadow.setAlpha(0.5);
      this.fishSprites.set(f.id, { img, shadow, warned: false, chomped: false });
    } else if (ev.type === "fishGone") {
      const spr = this.fishSprites.get(ev.fish.id);
      if (spr) { spr.img.destroy(); spr.shadow.destroy(); this.fishSprites.delete(ev.fish.id); }
      this.burst(ev.x, gy + 4, "foam", 6,
                 { speed: 90, up: 90, scale: 0.8, grav: 520, life: 0.7, depth: 4 });
    } else if (ev.type === "spawnRoller") {
      const r = ev.roller;
      const img = this.add.image(r.x, r.y, r.kind).setDepth(7);
      img.setScale(ROLLER_SCALE[r.kind] || 0.5);
      const shadow = this.add.image(r.x, gy + 8, "shadow").setDepth(3);
      shadow.setScale(1.15, 0.95); shadow.setAlpha(0.8);
      this.rollerSprites.set(r.id, { img, shadow });
    } else if (ev.type === "rollerGone") {
      const spr = this.rollerSprites.get(ev.roller.id);
      if (spr) { spr.img.destroy(); spr.shadow.destroy(); this.rollerSprites.delete(ev.roller.id); }
      this.burst(ev.x, gy - 16, "bubble", 5,
                 { speed: 80, up: 90, scale: 0.8, grav: -40, life: 0.8 });
    } else if (ev.type === "jump") {
      sound.jump();
      if (this.level.id === "level4") {
        sound.splash(false);
        this.burst(ev.x, gy + 2, "foam", 12,
                   { speed: 150, up: 190, scale: 0.9, grav: 640, life: 0.8, depth: 8 });
        this.burst(ev.x, gy, "bubble", 8,
                   { speed: 110, up: 240, scale: 0.8, grav: 700, life: 0.85, depth: 8 });
      } else {
        this.burst(ev.x, gy - 4, "dust", 5,
                   { speed: 90, up: 26, scale: 0.85, grav: 120, life: 0.55, depth: 4 });
      }
    } else if (ev.type === "land") {
      sound.land();
      if (this.level.id === "level4") {
        sound.splash(false);
        this.burst(ev.x, gy + 2, "foam", 14,
                   { speed: 190, up: 210, scale: 0.95, grav: 660, life: 0.85, depth: 8 });
        this.burst(ev.x, gy, "bubble", 9,
                   { speed: 130, up: 260, scale: 0.85, grav: 720, life: 0.9, depth: 8 });
      } else {
        this.burst(ev.x, gy - 4, "dust", 7,
                   { speed: 120, up: 34, scale: 0.9, grav: 140, life: 0.6, depth: 4 });
      }
    } else if (ev.type === "splat") {
      const b = ev.bottle;
      sound.stopWhistle(b.id);
      const near = Math.abs(b.x - g.player.x) < 200;
      sound.splat(near);
      const decal = this.add.image(b.x, gy + 4, "splat");
      decal.setDepth(3); decal.setScale(0.95);
      this.decals.push({ im: decal, life: 0, maxLife: 5 });
      this.burst(b.x, gy - 10, "dust", 9,
                 { speed: 170, up: 150, scale: 0.85, grav: 620,
                   tints: [0x8a5a30, 0x7a4a26, 0xa5764a] });
      this.burst(b.x, gy - 26, "dust", 4,
                 { speed: 26, up: 66, scale: 0.8, grav: -60, life: 1.4,
                   tints: [0x9fc46a, 0xb8d488] });
      if (near) this.cameras.main.shake(90, 0.0024);
      const spr = this.bottleSprites.get(b.id);
      if (spr) { this.destroyHazardSprite(spr); this.bottleSprites.delete(b.id); }
    } else if (ev.type === "checkpoint") {
      sound.pop();
      this.burst(ev.x, gy - 150, "confetti", 12, {
        speed: 150, up: 170, scale: 0.7, grav: 460, life: 0.9,
        tints: [0xf4c95d, 0x2bb3a3, 0xe4578a],
      });
    } else if (ev.type === "shatter") {
      const b = ev.bottle;
      sound.stopWhistle(b.id);
      const near = Math.abs(b.x - g.player.x) < 190;
      sound.shatter(near);
      this.burst(b.x, gy - 8, "shard", 11, { speed: 230, up: 190, scale: 0.75 });
      this.burst(b.x, gy - 12, "foam", 8, { speed: 130, up: 170, scale: 0.8, grav: 560 });
      if (near) this.cameras.main.shake(90, 0.0022);
      const spr = this.bottleSprites.get(b.id);
      if (spr) { this.destroyHazardSprite(spr); this.bottleSprites.delete(b.id); }
    } else if (ev.type === "nearmiss") {
      sound.whoosh();
      this.gaspT = 0.55;
      this.burst(g.player.x + 26, gy - 252 - g.player.yOff, "sweat", 3,
                 { speed: 90, up: 60, scale: 0.8, grav: 420, life: 0.55 });
    } else if (ev.type === "hit") {
      if (ev.bottle) sound.stopWhistle(ev.bottle.id);
      const kind = ev.kind;
      const isPoop = kind === "poop";
      const isAcid = kind === "acid";
      const isRoller = ["meatball", "chili", "corn"].includes(kind);
      const isBat = kind === "bat";
      const isRat = kind === "rat";
      const isFish = kind === "fish";
      if (isPoop) { sound.splat(true); sound.bonk(); }
      else if (isAcid) { sound.acidSizzle(); sound.bonk(); }
      else if (isBat) { sound.batSqueak(); sound.bonk(); }
      else if (isRat) { sound.ratSqueak(); sound.squish(); sound.bonk(); }
      else if (isFish) { sound.fishChomp(); sound.splash(true); sound.bonk(); }
      else if (isRoller) { sound.squish(); sound.bonk(); }
      else sound.bonk();
      this.cameras.main.shake(240, 0.006);
      this.burst(ev.x, gy - 258, "star", 7,
                 { speed: 210, up: 150, scale: 0.9, life: 0.9 });
      if (isPoop)
        this.burst(ev.x, gy - 250, "dust", 10,
                   { speed: 190, up: 170, scale: 0.85, grav: 640,
                     tints: [0x8a5a30, 0x7a4a26, 0x9fc46a] });
      if (isAcid)
        this.burst(ev.x, gy - 30, "bubble", 14,
                   { speed: 170, up: 210, scale: 0.95, grav: 420, life: 0.95,
                     tints: [0x7ec850, 0xb8e878, 0x5da83c] });
      if (isBat)
        this.burst(ev.x, gy - 240, "dust", 10,
                   { speed: 200, up: 120, scale: 0.9, grav: 520,
                     tints: [0x5d4a68, 0x3c2c48, 0x8a7096] });
      if (isRat)
        this.burst(ev.x, gy - 40, "dust", 10,
                   { speed: 200, up: 150, scale: 0.9, grav: 620,
                     tints: [0x7d6c62, 0x57463e, 0xe0a0a8] });
      if (isFish) {
        this.burst(ev.x, gy - 20, "foam", 16,
                   { speed: 230, up: 260, scale: 1, grav: 700, life: 0.95 });
        this.burst(ev.x, gy - 30, "bubble", 10,
                   { speed: 160, up: 300, scale: 0.9, grav: 760, life: 1 });
      }
      if (isRoller)
        this.burst(ev.x, gy - 70, "dust", 10,
                   { speed: 200, up: 170, scale: 0.9, grav: 620,
                     tints: [0xf4c95d, 0xe4573d, 0xa85a34] });
      const spr = ev.bottle && this.bottleSprites.get(ev.bottle.id);
      if (spr) { this.destroyHazardSprite(spr); this.bottleSprites.delete(ev.bottle.id); }
      const rspr = ev.roller && this.rollerSprites.get(ev.roller.id);
      if (rspr) { rspr.img.destroy(); rspr.shadow.destroy(); this.rollerSprites.delete(ev.roller.id); }
      const bspr = ev.bat && this.batSprites.get(ev.bat.id);
      if (bspr) { bspr.img.destroy(); bspr.shadow.destroy(); this.batSprites.delete(ev.bat.id); }
      const fspr = ev.fish && this.fishSprites.get(ev.fish.id);
      if (fspr) { fspr.img.destroy(); fspr.shadow.destroy(); this.fishSprites.delete(ev.fish.id); }
      const cp = g.checkpoint;
      const title = isPoop || isAcid ? "Eww!" : "Ouch!";
      const hint = cp.name === "porch" ? "Watch the shadows"
        : isBat ? "Crouch!"
        : isFish ? "Leap!"
        : isRat || isAcid ? "Jump!"
        : "Back to the " + cp.name;
      this.cardTimer = this.time.delayedCall(1150, () =>
        this.showCard(isPoop ? "💩" : isAcid ? "🧪" : isBat ? "🦇" : isRat ? "🐀" : isFish ? "🐟" : "💫",
                      title, hint, "Retry"));
    } else if (ev.type === "win") {
      if (this.level.id === "level1") {
        this.startCutscene();
      } else if (this.level.id === "level2") {
        this.startPoopDrop();
      } else if (this.level.id === "level3") {
        this.startSeaFall();
      } else {
        this.startShore();
      }
    }
  }

  update(_time, deltaMs) {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.time_ += dt;
    const g = this.game_;
    const level = this.level;
    const gy = level.world.groundY;
    const inp = input.read();

    if (g.phase === "playing") {
      const want = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      if (Math.abs(g.player.vx) > 185 && want !== Math.sign(g.player.vx) &&
          g.player.grounded && this.skidT <= 0) {
        this.skidT = 0.3;
        sound.skid();
        this.burst(g.player.x, gy - 4, "dust", 6,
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
    this.updateCutscene(dt);

    const p = g.player;
    if (g.phase === "playing" && p.moving) {
      const stride = Math.floor(p.runPhase * 2);
      if (stride !== this.lastStepPhase) {
        this.lastStepPhase = stride;
        sound.step();
        this.burst(p.x - p.dir * 18, gy - 3, "dust", 1,
                   { speed: 55, up: 22, scale: 0.75, grav: 110, life: 0.5, depth: 4 });
      }
    }

    // Falling hazard sprites + telegraph shadows.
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
      const hK = Phaser.Math.Clamp((b.y - spawnY) / (gy - spawnY), 0, 1);
      const landX = b.x + (b.vx || 0) * Math.max(0,
        (gy - b.y) / Math.max(60, b.vy + 240));
      spr.shadow.setPosition(b.kind === "poop" ? landX : b.x, gy + 6);
      const shScale = b.kind === "poop" ? 1.25 : 1;
      spr.shadow.setScale((0.25 + hK * 0.85) * shScale, (0.5 + hK * 0.6) * shScale);
      spr.shadow.setAlpha(0.35 + hK * 0.65);
      spr.flies?.forEach((f, fi) => {
        const a = this.time_ * 9 + fi * Math.PI + b.id;
        f.setPosition(b.x + Math.cos(a) * 34, b.y - 16 + Math.sin(a * 1.7) * 10);
        f.setFlipX(Math.cos(a) < 0);
      });
      if (Math.abs(b.x - p.x) < 105 && b.y < gy - 190) bottleClose = true;
    }
    if (bottleClose && g.phase === "playing") this.gaspT = Math.max(this.gaspT, 0.18);

    // Rolling food sprites.
    for (const r of g.rollers) {
      const spr = this.rollerSprites.get(r.id);
      if (!spr) continue;
      if (r.kind === "rat") {
        // scurry: leg frames + body bob, tail whip via slight rotation
        spr.img.setTexture(Math.sin(this.time_ * 19 + r.id * 2) > 0 ? "rat0" : "rat1");
        spr.img.setPosition(r.x, r.y + 14 + Math.abs(Math.sin(this.time_ * 19 + r.id * 2)) * -5);
        spr.img.setRotation(Math.sin(this.time_ * 19 + r.id * 2) * 0.035);
        if (!spr.warned && r.x - p.x < 520 && r.x > p.x && g.phase === "playing") {
          spr.warned = true;
          sound.ratSqueak();
        }
      } else {
        spr.img.setPosition(r.x, r.y);
        spr.img.setRotation(r.rot);
      }
      spr.shadow.setPosition(r.x, gy + 8);
      if (Math.abs(r.x - p.x) < 150 && g.phase === "playing")
        this.gaspT = Math.max(this.gaspT, 0.15);
    }

    // Bat sprites: flap frames, swoop tilt, squeak warning on approach.
    for (const b of g.bats) {
      const spr = this.batSprites.get(b.id);
      if (!spr) continue;
      spr.img.setPosition(b.x, b.y);
      spr.img.setTexture(Math.sin(b.t * 17) > 0 ? "batUp" : "batDown");
      spr.img.setRotation(Math.cos(b.t * b.freq) * 0.14);
      spr.shadow.setPosition(b.x, gy + 6);
      const hK = Phaser.Math.Clamp(1 - (gy - b.y) / 420, 0.35, 1);
      spr.shadow.setScale(1.25 * hK, 0.85 * hK);
      spr.shadow.setAlpha(0.28 + hK * 0.4);
      if (!spr.warned && b.x - p.x < 560 && b.x > p.x && g.phase === "playing") {
        spr.warned = true;
        sound.batSqueak();
      }
      if (Math.abs(b.x - p.x) < 260 && g.phase === "playing")
        this.gaspT = Math.max(this.gaspT, 0.15);
    }

    // Monster fish: fin + shadow telegraph, jaw opens as it lunges.
    for (const f of g.fish) {
      const spr = this.fishSprites.get(f.id);
      if (!spr) continue;
      const dx = f.x - p.x;
      const open = dx < 300 && dx > -90;
      spr.img.setTexture(open ? "fishOpen" : "fishShut");
      spr.img.setPosition(f.x, f.y + (open ? Math.sin(f.t * 9) * 4 - 6 : 0));
      spr.img.setRotation(Math.sin(f.t * 3.1) * 0.045);
      spr.shadow.setPosition(f.x - 10, gy + 36);
      if (!spr.warned && dx < 640 && dx > 0 && g.phase === "playing") {
        spr.warned = true;
        sound.fishChomp();
      }
      if (open && !spr.chomped && dx < 190 && g.phase === "playing") {
        spr.chomped = true;
        sound.fishChomp();
        this.burst(f.x - 62, gy + 2, "foam", 8,
                   { speed: 130, up: 150, scale: 0.85, grav: 600, life: 0.7, depth: 8 });
      }
      if (Math.abs(dx) < 320 && g.phase === "playing")
        this.gaspT = Math.max(this.gaspT, 0.15);
    }

    // Sea ambience (Level 4): surface sparkle, swim wake, water band in
    // front of her submerged dress/legs while swimming.
    if (level.id === "level4" && !(this.cut && this.cut.kind === "shore")) {
      const pg = this.peristalsis;
      pg.clear();
      const cam = this.cameras.main;
      const viewW = this.scale.width / cam.zoom;
      pg.lineStyle(3.2, 0xdff4f2, 0.55);
      for (let i = 0; i < 30; i++) {
        const speed = 60 + (i % 5) * 26;
        const span = viewW + 300;
        const x = cam.scrollX - 150 + ((i * 211 + this.time_ * speed) % span);
        if (x > 3230) continue;
        const y = gy + 8 + (i % 4) * 12 + Math.sin(this.time_ * 2.6 + i * 1.7) * 2.4;
        pg.beginPath(); pg.moveTo(x, y); pg.lineTo(x + 40 + (i % 3) * 24, y);
        pg.strokePath();
      }
      // translucent water in front of the swimmer (not while leaping high)
      const g2 = this.seaOverlay;
      g2.clear();
      if (!this.cut && p.yOff < 60) {
        g2.fillStyle(0x2e7d94, 0.34);
        g2.fillRect(p.x - 190, gy + 14, 380, 54);
        g2.lineStyle(3.4, 0xffffff, 0.55);
        g2.beginPath();
        g2.arc(p.x - 6, gy + 16, 72 + Math.sin(this.time_ * 3.2) * 6,
               0.2, Math.PI - 0.2);
        g2.strokePath();
      }
      // wake foam while swimming
      this.wakeT -= dt;
      if (g.phase === "playing" && p.grounded && Math.abs(p.vx) > 60 && this.wakeT <= 0) {
        this.wakeT = 0.14;
        this.burst(p.x - 92, gy + 8, "foam", 2,
                   { speed: 46, up: 34, scale: 0.75, grav: 260, life: 0.65, depth: 4 });
      }
    } else if (level.id === "level4") {
      this.seaOverlay.clear();
    }

    // Sewer ambience: flowing channel streaks + pipe drips (Level 3).
    if (level.id === "level3" && !(this.cut && this.cut.kind === "sea")) {
      const pg = this.peristalsis;
      pg.clear();
      const cam = this.cameras.main;
      const viewW = this.scale.width / cam.zoom;
      pg.lineStyle(3.4, 0xaee2dc, 0.5);
      for (let i = 0; i < 26; i++) {
        const speed = 130 + (i % 5) * 34;
        const span = viewW + 260;
        const x = cam.scrollX - 130 +
          ((i * 173 + this.time_ * speed) % span);
        const y = 680 + (i % 4) * 9;
        pg.beginPath(); pg.moveTo(x, y); pg.lineTo(x + 44 + (i % 3) * 22, y);
        pg.strokePath();
      }
      this.dripT -= dt;
      if (this.dripT <= 0) {
        this.dripT = 0.5 + Math.random() * 0.9;
        const dx = cam.scrollX + Math.random() * viewW;
        if (dx < 3260)
          this.burst(dx, 150, "bubble", 1,
                     { speed: 4, up: -30, scale: 0.55, grav: 900, life: 0.85,
                       depth: 4, tints: [0xaee2dc] });
      }
    }

    // Acid bubbles fizzing up (Level 2).
    if (level.id === "level2") {
      this.acidBubbleT -= dt;
      if (this.acidBubbleT <= 0) {
        this.acidBubbleT = 0.16;
        for (const pool of level.hazard.acid) {
          if (Math.abs((pool.x0 + pool.x1) / 2 - p.x) < 760)
            this.burst(pool.x0 + Math.random() * (pool.x1 - pool.x0), gy - 6,
                       "bubble", 1, { speed: 16, up: 74, scale: 0.75,
                                      grav: -90, life: 1.1, depth: 4,
                                      tints: [0xb8e878, 0x7ec850] });
        }
      }
      // Peristalsis pulse: soft bands travelling along the tunnel walls.
      const pg = this.peristalsis;
      pg.clear();
      const cam = this.cameras.main;
      const viewW = this.scale.width / cam.zoom;
      const x0 = Math.floor(cam.scrollX / 212) * 212 - 212;
      for (let x = x0; x < cam.scrollX + viewW + 212; x += 212) {
        const pulse = 0.5 + 0.5 * Math.sin(this.time_ * 2.6 - x * 0.012);
        pg.fillStyle(0xffb0b8, 0.05 + pulse * 0.09);
        pg.fillEllipse(x + 60, 96, 150 + pulse * 46, 210);
        pg.fillEllipse(x + 60, gy + 44, 160 + pulse * 50, 130);
        pg.fillStyle(0x5e1f2c, 0.05 + (1 - pulse) * 0.07);
        pg.fillEllipse(x + 166, 330, 92, 430);
      }
    } else if (level.id !== "level3" && level.id !== "level4") {
      this.peristalsis.clear();
    }

    // Neighbors bob + shake fist after a throw (Level 1).
    if (level.id === "level1") {
      for (const n of this.neighbors) {
        n.userData.shake = Math.max(0, n.userData.shake - dt);
        const sh = n.userData.shake > 0 ? Math.sin(this.time_ * 42) * 4 : 0;
        n.setPosition(n.userData.x + 6 + sh,
                      n.userData.baseY + Math.sin(this.time_ * 2.2 + n.userData.x) * 3);
        n.setRotation(sh * 0.012);
      }
    }

    // Rig state.
    let state = "idle";
    if (this.cut && this.cut.stage === "celebrate") state = "win";
    else if (this.cut && this.cut.kind === "poopdrop" &&
             (this.cut.stage === "slide")) state = "run";
    else if (this.cut && this.cut.kind === "poopdrop" &&
             this.cut.stage === "fall") state = "jump";
    else if (this.cut && this.cut.kind === "poopdrop" &&
             this.cut.stage === "plop") state = "crouch";
    else if (this.cut && this.cut.kind === "sea" &&
             this.cut.stage === "runout") state = "run";
    else if (this.cut && this.cut.kind === "sea" &&
             this.cut.stage === "fall") state = "jump";
    else if (this.cut && this.cut.kind === "sea") state = "win";
    else if (this.cut && this.cut.kind === "shore" &&
             ["ashore", "pull"].includes(this.cut.stage)) state = "run";
    else if (this.cut) state = "idle";
    else if (g.phase === "hit") state = "hit";
    else if (g.phase === "win") state = "win";
    else if (!p.grounded || p.crouchT > 0) state = "jump";
    else if (level.id === "level4" && g.phase === "playing") state = "swim";
    else if (p.crouchK > 0.25) state = "crouch";
    else if (this.skidT > 0 && Math.abs(p.vx) > 60) state = "skid";
    else if (p.moving) state = "run";
    this.rig.root.x = p.x;
    this.rig.update({
      state, t: this.time_, phaseTime: g.phaseTime, runPhase: p.runPhase,
      vx: p.vx, dir: p.dir, gasp: this.gaspT > 0,
      yOff: p.yOff,
      vy: this.cut && this.cut.stage === "fall" ? -420 : p.vy,
      crouch: p.crouchT > 0,
    }, dt);
    if (state === "swim") this.rig.root.y += 30; // body in the water, head up
    if (level.id === "level4" && !this.cut && !p.grounded)
      this.rig.root.rotation = Phaser.Math.Clamp(-p.vy / 1500, -0.42, 0.5); // dolphin arc
    else if (!this.cut) this.rig.root.rotation = 0;
    const swallowed = this.cut && this.cut.kind === "swallow" && this.cut.t >= 2.78;
    this.playerShadow.setVisible(!swallowed);
    this.playerShadow.setPosition(state === "hit" ? p.x - 95 : p.x,
                                  gy + (level.id === "level4" ? 30 : 8));
    const airK = Phaser.Math.Clamp(1 - p.yOff / 260, 0.45, 1);
    this.playerShadow.setScale(
      (state === "hit" ? 2.3 : state === "crouch" ? 1.85 : 1.55) * airK,
      1.25 * airK);
    this.applyCutsceneRig();
    this.playerShadow.setAlpha(state === "win" ? 0.75 : 0.55 + airK * 0.45);

    // Dizzy stars + bump / poop head once she is down. Fall head centre is
    // design (-236,-58) x rig SCALE 0.46 = (-109,-27) game px.
    if (g.phase === "hit" && g.phaseTime > 0.55) {
      const hx = p.x - 109, hy = gy - 27;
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

    // Airship (Levels 1 and 4).
    if (level.id === "level1" || level.id === "level4") {
      const ship = g.airship;
      if (ship.active && !(this.cut && this.cut.kind === "shore")) {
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
    } else {
      this.ship.setVisible(false);
      sound.airship(0);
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
    // During the cutscene, frame her + the monster.
    const cam = this.cameras.main;
    const viewW = this.scale.width / cam.zoom;
    const focusX = !this.cut ? p.x
      : this.cut.kind === "shore" ? 3440
      : this.cut.kind === "sea" ? 3460
      : this.cut.kind === "poopdrop" && this.level.id === "level3" ? 300
      : this.cut.px + 150;
    if (viewW >= level.world.w - 4) {
      cam.scrollX = (level.world.w - viewW) / 2;
    } else {
      const target = Phaser.Math.Clamp(focusX - viewW * 0.42, 0, level.world.w - viewW);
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
