// Xiaobai rig v2: pose-driven continuous silhouettes.
// Round-1 critique (Opus 5.5 + Sol 6.1, docs/iterations/round1): segmented
// limb sprites read as a paper doll. So limbs, skirt and hair are now drawn
// EVERY FRAME as single closed bezier envelopes around the joint chain
// (width-profile offset points, Catmull-Rom smoothed, tapered ink edges,
// cel shadow + rim highlight). Only head/torso remain authored SVG textures.
// States: idle / run / skid / hit / win (jump/duck slot in as new states).
// Sign convention: limbs point down; angle<0 swings a limb forward (+x);
// torso/head angle>0 leans the top toward +x. Design units, body scale 0.52.

import { PARTS } from "./art/character.js";

const SCALE = 0.58;
const INK = 0x332016;
const SKIN = { base: 0xffd9b4, shadow: 0xe09a6e, hi: 0xfff0dc };
const SKIN_FAR = { base: 0xeabd92, shadow: 0xc07f52, hi: 0xf3d3ae };
const HAIR = { base: 0x4a2c34, dark: 0x2e1a22, hi: 0x8a5a5e, rim: 0xffb37a };
const DRESS = { base: 0xfdf3e2, shadow: 0xb7c2d4, hi: 0xfffdf6, fold: 0xd8c6a8 };

export function loadPartTextures(scene) {
  for (const [key, part] of Object.entries(PARTS)) {
    if (scene.textures.exists(key)) continue;
    const uri = "data:image/svg+xml;base64," +
      btoa(unescape(encodeURIComponent(part.svg)));
    scene.load.svg(key, uri, { width: part.w * 2, height: part.h * 2 });
  }
}

function img(scene, key, x, y) {
  const part = PARTS[key];
  const im = scene.add.image(x, y, key);
  im.setOrigin(part.ox, part.oy);
  im.setScale(0.5);
  return im;
}

// Direction of a limb pointing down, rotated by angle a.
const dir = (a) => ({ x: -Math.sin(a), y: Math.cos(a) });
const add = (p, d, len) => ({ x: p.x + d.x * len, y: p.y + d.y * len });
const rot = (p, a) => ({
  x: p.x * Math.cos(a) - p.y * Math.sin(a),
  y: p.x * Math.sin(a) + p.y * Math.cos(a),
});

function catmull(pts, closed = false, seg = 7) {
  const out = [];
  const n = pts.length;
  const get = (i) => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    for (let j = 0; j < seg; j++) {
      const t = j / seg, t2 = t * t, t3 = t2 * t;
      out.push({
        x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

// One continuous limb: chain points + radius profile -> filled envelope,
// cel shadow along the back edge, rim highlight + tapered ink on both edges
// (never across the joint caps, so no seam rings).
function drawLimb(g, chain, radii, pal) {
  const left = [], right = [], center = [];
  for (let i = 0; i < chain.length; i++) {
    const p = chain[i];
    const q = chain[Math.min(i + 1, chain.length - 1)];
    const o = chain[Math.max(i - 1, 0)];
    let dx = q.x - o.x, dy = q.y - o.y;
    const m = Math.hypot(dx, dy) || 1;
    dx /= m; dy /= m;
    const nx = -dy, ny = dx; // normal; +n side faces backward (-x when vertical)
    const r = radii[i];
    left.push({ x: p.x + nx * r, y: p.y + ny * r });
    right.push({ x: p.x - nx * r, y: p.y - ny * r });
    center.push(p);
  }
  const outline = catmull([...left, ...right.reverse()], true, 4);
  g.fillStyle(pal.base, 1);
  g.fillPoints(outline, true);
  // cel shadow: back-edge band
  const shadowPts = catmull([
    ...left,
    ...center.slice().reverse().map((p, i) => {
      const lp = left[left.length - 1 - i];
      return { x: p.x + (lp.x - p.x) * 0.42, y: p.y + (lp.y - p.y) * 0.42 };
    }),
  ], true, 3);
  g.fillStyle(pal.shadow, 0.62);
  g.fillPoints(shadowPts, true);
  // rim highlight on the front (leading) edge
  const rim = catmull(right.slice().reverse(), false, 4);
  g.lineStyle(4.4, 0xffb37a, 0.55);
  g.strokePoints(rim, false);
  // tapered ink edges (segment strokes, thinner toward the tip)
  const inkEdge = (pts) => {
    const sm = catmull(pts, false, 4);
    for (let i = 0; i < sm.length - 1; i++) {
      const k = i / (sm.length - 1);
      g.lineStyle(8.6 - k * 4, INK, 0.92);
      g.lineBetween(sm[i].x, sm[i].y, sm[i + 1].x, sm[i + 1].y);
    }
  };
  inkEdge(left);
  inkEdge(right.slice().reverse());
  return outline;
}

function drawHand(g, wrist, angle, pal) {
  const d = dir(angle);
  const n = { x: -d.y, y: d.x };
  const palm = add(wrist, d, 14);
  const P = (along, side) => ({
    x: palm.x + d.x * along + n.x * side,
    y: palm.y + d.y * along + n.y * side,
  });
  // palm, thumb wedge on the front side with a notch, grouped fingers
  const pts = [P(-12,-9), P(-4,-14), P(8,-13), P(13,-6), P(9,0),
               P(20,4), P(26,12), P(22,20), P(10,24), P(0,22),
               P(-8,16), P(-13,5)];
  g.fillStyle(pal.base, 1);
  g.fillPoints(catmull(pts, true, 4), true);
  g.fillStyle(pal.shadow, 0.5);
  g.fillPoints(catmull([P(-12,-9), P(-4,-14), P(6,-12), P(2,2), P(-6,8)], true, 3), true);
  g.lineStyle(4.6, INK, 0.88);
  g.strokePoints(catmull(pts, true, 4), true);
  for (const side of [8, 15]) {
    const a = P(23, side), b = P(12, side - 2);
    g.lineStyle(2.6, INK, 0.55);
    g.lineBetween(a.x, a.y, b.x, b.y);
  }
}

function drawFoot(g, ankle, angle, pal, flatK) {
  // Foot direction blends shin direction with flat-forward on contact.
  const shinD = dir(angle);
  let fx = shinD.x * (1 - flatK) + 1 * flatK;
  let fy = shinD.y * (1 - flatK) + 0.06 * flatK;
  const m = Math.hypot(fx, fy); fx /= m; fy /= m;
  const n = { x: -fy, y: fx }; // up-ish normal
  const P = (along, up) => ({
    x: ankle.x + fx * along - n.x * up,
    y: ankle.y + fy * along - n.y * up,
  });
  // heel -> arch -> ball -> toe cluster -> top of foot -> ankle
  const pts = [
    P(-19, -16), P(-22, 0), P(-12, 6), P(6, -3), P(28, 1),
    P(46, -2), P(58, 0), P(64, -7), P(57, -14), P(47, -13),
    P(40, -17), P(26, -19), P(8, -22), P(-6, -26),
  ];
  g.fillStyle(pal.base, 1);
  g.fillPoints(catmull(pts, true, 5), true);
  g.fillStyle(pal.shadow, 0.62);
  g.fillPoints(catmull([P(-17, -13), P(-8, 7), P(14, 5), P(8, -8), P(-6, -14)], true, 4), true);
  g.lineStyle(4.4, INK, 0.88);
  g.strokePoints(catmull(pts, true, 5), true);
  // toe separations + nails
  for (const along of [42, 51, 59]) {
    const a = P(along, -13), b = P(along - 2, -4);
    g.lineStyle(2.4, INK, 0.55);
    g.lineBetween(a.x, a.y, b.x, b.y);
  }
}

export class XiaobaiRig {
  constructor(scene, x, groundY) {
    this.scene = scene;
    this.groundY = groundY;
    this.root = scene.add.container(x, groundY);
    this.body = scene.add.container(0, 0);
    this.root.add(this.body);

    this.gFarArm = scene.add.graphics();
    this.gFarLeg = scene.add.graphics();
    this.gHair = scene.add.graphics();
    this.gNearLeg = scene.add.graphics();
    this.gSkirt = scene.add.graphics();
    this.torso = img(scene, "torso", 0, -222);
    this.head = img(scene, "headIdle", 0, 0);
    this.head.setScale(0.43);
    this.gNearArm = scene.add.graphics();
    this.body.add([this.gFarArm, this.gFarLeg, this.gHair, this.gNearLeg,
                   this.gSkirt, this.torso, this.head, this.gNearArm]);

    this.pose = {};
    this.expr = "headIdle";
    this.prevVx = 0;
    this.hairLag = 0;
    // hair lock springs: each lock tip has velocity for whip/lag
    this.locks = Array.from({ length: 3 }, (_, i) => ({
      x: -30 - i * 7, y: -300 + i * 16, vx: 0, vy: 0,
      len: 236 - i * 34, width: 54 - i * 9, phase: i * 1.13,
    }));
  }

  setExpression(key) {
    if (this.expr !== key) { this.expr = key; this.head.setTexture(key); }
  }

  poseFor({ state, t, phaseTime, runPhase, vx, gasp }) {
    const P = {
      rootRot: 0, rootY: 0, squashX: 1, squashY: 1, bob: 0,
      torso: 0.03, head: -0.3, hipN: -0.07, kneeN: 0.1, hipF: 0.1, kneeF: 0.14,
      shN: -0.5, elN: -1.5, shF: -0.3, elF: -1.65, skirtLag: 0, skirtFlare: 1,
    };
    const speedK = Math.min(1, Math.abs(vx) / 362);
    if (state === "idle") {
      const br = Math.sin(t * 2.1);
      P.bob = br * 2.4;
      P.torso = 0.03 + br * 0.014;
      P.head = -0.36 + Math.sin(t * 0.9) * 0.07;
      P.hipN = -0.16; P.kneeN = 0.3; P.hipF = 0.14; P.kneeF = 0.08;
      P.torso = 0.07 + br * 0.014;
      P.shN = 0.62; P.elN = -1.95 + Math.sin(t * 3.1) * 0.04; // hand on hip
      P.shF = -0.34; P.elF = -1.5 + Math.sin(t * 3.1 + 1) * 0.04;
      this.setExpression(gasp ? "headGasp" : "headIdle");
    } else if (state === "run") {
      const ph = runPhase * Math.PI * 2;
      const s = Math.sin(ph), sF = -s;
      const amp = 0.6 + 0.45 * speedK;
      P.hipN = -1.02 * s * amp;
      P.hipF = -1.02 * sF * amp;
      // knee lifts hard in swing, nearly straight at rear extension
      P.kneeN = 0.14 + 1.72 * Math.pow(Math.max(0, Math.sin(ph - 1.25)), 1.4) * speedK;
      P.kneeF = 0.14 + 1.72 * Math.pow(Math.max(0, Math.sin(ph + Math.PI - 1.25)), 1.4) * speedK;
      P.shN = 0.92 * s * amp; P.shF = 0.92 * sF * amp;
      P.elN = -1.22 - 0.34 * Math.max(0, -s);
      P.elF = -1.22 - 0.34 * Math.max(0, -sF);
      P.torso = 0.06 + 0.32 * speedK;
      P.head = -0.13 + Math.sin(ph * 2) * 0.03;
      P.bob = -Math.abs(Math.cos(ph)) * 15 * speedK + 5;
      P.squashY = 1 + Math.sin(ph * 2) * 0.04 * speedK;
      P.squashX = 1 - Math.sin(ph * 2) * 0.028 * speedK;
      P.skirtLag = 34 * speedK;
      P.skirtFlare = 1 + 0.16 * speedK;
      this.setExpression(gasp ? "headGasp" : "headRun");
    } else if (state === "skid") {
      P.torso = -0.19; P.head = -0.34; P.bob = 7;
      P.hipN = -0.7; P.kneeN = 0.14; P.hipF = 0.5; P.kneeF = 0.85;
      const w = Math.sin(t * 17);
      P.shN = -2.0 + w * 0.55; P.elN = -0.45;
      P.shF = 1.0 - w * 0.55; P.elF = -0.95;
      P.skirtLag = -26;
      this.setExpression("headGasp");
    } else if (state === "hit") {
      if (phaseTime < 0.15) {
        P.squashY = 0.72; P.squashX = 1.22; P.bob = 15;
        P.torso = 0.32; P.head = 0.42;
        P.shN = -2.5; P.elN = -0.3; P.shF = 1.7; P.elF = -0.4;
        P.hipN = -0.3; P.kneeN = 0.95; P.hipF = 0.34; P.kneeF = 1.15;
        P.skirtFlare = 1.22;
      } else {
        const k = Math.min(1, (phaseTime - 0.15) / 0.5);
        const ease = 1 - Math.pow(1 - k, 3);
        P.rootRot = -1.44 * ease;
        P.rootY = -Math.sin(ease * Math.PI) * 30;
        P.torso = 0.3 - ease * 0.18;      // C-curve spine relaxing
        P.head = 0.44 - ease * 0.2;        // head lag
        P.hipN = -0.85; P.kneeN = 0.95; P.hipF = 0.3; P.kneeF = 1.55;
        P.shN = -2.75; P.elN = -0.3; P.shF = 1.35; P.elF = -0.6;
        P.skirtLag = 30 * ease; P.skirtFlare = 1.2;
      }
      this.setExpression("headHit");
    } else if (state === "win") {
      const jump = Math.abs(Math.sin(phaseTime * 5.2));
      P.rootY = -jump * 54;
      P.squashY = 1 + (jump - 0.5) * 0.08;
      P.squashX = 1 - (jump - 0.5) * 0.055;
      const wave = Math.sin(phaseTime * 10.4);
      P.shN = -2.9 + wave * 0.3; P.elN = -0.28;
      P.shF = -2.55 - wave * 0.3; P.elF = -0.42;
      P.hipN = -0.34 - jump * 0.3; P.kneeN = 0.62;
      P.hipF = 0.3; P.kneeF = 0.88 - jump * 0.34;
      P.torso = -0.06; P.head = -0.16;
      P.skirtFlare = 1 + jump * 0.14;
      this.setExpression("headWin");
    }
    return P;
  }

  update(input, dt) {
    const { state, t, vx, dir: facing } = input;
    const target = this.poseFor(input);
    const accel = (vx - this.prevVx) / Math.max(dt, 0.001);
    this.prevVx = vx;
    this.hairLag += ((accel * 0.00022) - this.hairLag) * Math.min(1, dt * 6);

    const rate = state === "hit" ? 30 : 22;
    const a = 1 - Math.exp(-rate * dt);
    for (const k of Object.keys(target)) {
      if (this.pose[k] === undefined) this.pose[k] = target[k];
      this.pose[k] += (target[k] - this.pose[k]) * a;
    }
    const q = this.pose;
    const bob = q.bob;
    this.root.rotation = q.rootRot;
    this.root.y = this.groundY + q.rootY;
    this.body.setScale(SCALE * q.squashX * facing, SCALE * q.squashY);
    this.body.y = bob;

    // --- FK skeleton (design units) ---
    const waist = { x: 0, y: -222 };
    const hipN = { x: 17, y: -226 }, hipF = { x: -16, y: -226 };
    const kneeN = add(hipN, dir(q.hipN), 112);
    const ankleN = add(kneeN, dir(q.hipN + q.kneeN), 116);
    const kneeF = add(hipF, dir(q.hipF), 112);
    const ankleF = add(kneeF, dir(q.hipF + q.kneeF), 116);
    const shoulderC = add(waist, rot({ x: 0, y: -112 }, q.torso), 1);
    const perp = rot({ x: 1, y: 0 }, q.torso);
    const shN = { x: shoulderC.x + perp.x * 33, y: shoulderC.y + perp.y * 33 };
    const shF = { x: shoulderC.x - perp.x * 31, y: shoulderC.y - perp.y * 31 };
    const elN = add(shN, dir(q.torso + q.shN), 82);
    const wrN = add(elN, dir(q.torso + q.shN + q.elN), 78);
    const elF = add(shF, dir(q.torso + q.shF), 82);
    const wrF = add(elF, dir(q.torso + q.shF + q.elF), 78);
    const neck = add(waist, rot({ x: 4, y: -140 }, q.torso), 1);
    const headPos = add(neck, rot({ x: 0, y: -6 }, q.head), 1);

    // torso + head textures follow the skeleton
    this.torso.setVisible(false); this.torso.setPosition(waist.x, waist.y);
    this.torso.setRotation(q.torso);
    this.head.setPosition(headPos.x, headPos.y);
    this.head.setRotation(q.head - q.torso * 0.35);

    // --- hair locks (spring tips, whip on hit, trail on run) ---
    const g = this.gHair;
    g.clear();
    const speedK = Math.min(1, Math.abs(vx) / 362);
    this.locks.forEach((lock, i) => {
      const attach = {
        x: headPos.x - 26 - i * 6 + Math.sin(i * 2.1) * 7,
        y: headPos.y - 138 + i * 17,
      };
      const rest = {
        x: attach.x - 34 - speedK * 88 - this.hairLag * 130 +
           Math.sin(t * 2.6 + lock.phase) * 9,
        y: attach.y + lock.len * (state === "win" ? 0.82 : 1),
      };
      const stiff = 26, damp = 6.2;
      lock.vx += ((rest.x - lock.x) * stiff - lock.vx * damp) * dt;
      lock.vy += ((rest.y - lock.y) * stiff - lock.vy * damp) * dt;
      lock.x += lock.vx * dt;
      lock.y += lock.vy * dt;
      const mid = {
        x: (attach.x + lock.x) / 2 - 16 - speedK * 26,
        y: (attach.y + lock.y) / 2 + Math.sin(t * 3.1 + lock.phase) * 6,
      };
      const chain = [attach,
        { x: attach.x + (mid.x - attach.x) * 0.55, y: attach.y + (mid.y - attach.y) * 0.55 },
        mid,
        { x: mid.x + (lock.x - mid.x) * 0.6, y: mid.y + (lock.y - mid.y) * 0.6 },
        { x: lock.x, y: lock.y }];
      const w = lock.width;
      drawLimb(g, chain, [w * 0.52, w * 0.58, w * 0.46, w * 0.28, 2.2],
               i % 2 ? { base: HAIR.dark, shadow: 0x1f1218, hi: HAIR.hi }
                     : { base: HAIR.base, shadow: HAIR.dark, hi: HAIR.hi });
      // glossy highlight band following the lock
      const hl = catmull(chain.map((p) => ({ x: p.x + w * 0.18, y: p.y })), false, 4);
      g.lineStyle(7 - i * 1.6, 0xa9746a, 0.55);
      g.strokePoints(hl, false);
    });

    // --- legs + feet ---
    const flatN = state === "run"
      ? Math.max(0, Math.cos(input.runPhase * Math.PI * 2)) : 0.85;
    const flatF = state === "run"
      ? Math.max(0, -Math.cos(input.runPhase * Math.PI * 2)) : 0.85;
    this.gFarLeg.clear();
    const calfF = add(kneeF, dir(q.hipF + q.kneeF), 46);
    calfF.x -= 9;
    drawLimb(this.gFarLeg,
      [hipF, add(hipF, dir(q.hipF), 56), kneeF, calfF, ankleF],
      [40, 32, 16, 25, 9], SKIN_FAR);
    drawFoot(this.gFarLeg, ankleF, q.hipF + q.kneeF, SKIN_FAR, flatF);

    this.gNearLeg.clear();
    const calfN = add(kneeN, dir(q.hipN + q.kneeN), 46);
    calfN.x -= 10;
    drawLimb(this.gNearLeg,
      [hipN, add(hipN, dir(q.hipN), 56), kneeN, calfN, ankleN],
      [42, 34, 17, 26, 9.5], SKIN);
    drawFoot(this.gNearLeg, ankleN, q.hipN + q.kneeN, SKIN, flatN);

    // --- unified dynamic dress: shoulders -> waist -> hem, one silhouette ---
    const gs = this.gSkirt;
    gs.clear();
    // speed lines behind her when running (instead of grey ghost blobs)
    if (state === "run" && Math.abs(vx) > 140) {
      gs.lineStyle(5, 0xfff3d6, 0.5);
      for (let i = 0; i < 3; i++) {
        const yy = -300 + i * 62 + Math.sin(t * 19 + i * 2.2) * 7;
        const len = 66 + Math.sin(t * 23 + i * 3.7) * 22;
        gs.beginPath();
        gs.arc(-38 - len / 2, yy, len / 2, Math.PI * 0.92, Math.PI * 1.08);
        gs.strokePath();
      }
    }
    const R = (x, y) => add(waist, rot({ x, y }, q.torso), 1);
    const hemY = waist.y + 106;
    const hem = [];
    const NH = 8;
    for (let i = 0; i <= NH; i++) {
      const k = i / NH;
      const spread = Math.sign(k - 0.5) * Math.pow(Math.abs(k - 0.5) * 2, 0.78) * 110 * q.skirtFlare;
      const scallop = Math.sin(k * Math.PI * 3 + 0.6) * 8;
      const wave = Math.sin(t * (state === "run" ? 13 : 3.4) + k * 6.2) *
                   (state === "run" ? 9 : 4);
      const lift = state === "run" ? -22 * k * k : state === "hit" ? -30 * k : -7 * k;
      hem.push({
        x: waist.x + spread - q.skirtLag * (0.3 + 0.7 * Math.abs(k - 0.5) * 2),
        y: hemY + scallop + wave + lift - Math.abs(k - 0.5) * 12 -
           (state === "win" ? 16 : 0),
      });
    }
    const dressPts = [
      R(-25, -130), R(-47, -117), R(-45, -84), R(-35, -34), R(-38, -8), R(-54, 22),
      ...hem,
      R(56, 18), R(38, -10), R(37, -36), R(47, -86), R(49, -115), R(27, -130),
      R(12, -112), R(-10, -112),
    ];
    gs.fillStyle(DRESS.base, 1);
    gs.fillPoints(catmull(dressPts, true, 4), true);
    // cel shadow: trailing side + under bust
    gs.fillStyle(DRESS.shadow, 0.42);
    gs.fillPoints(catmull([
      R(-40, -110), R(-45, -70), R(-36, -20), R(-52, 20), hem[0], hem[2], hem[4],
      R(-8, -30), R(-14, -84),
    ], true, 4), true);
    gs.fillStyle(DRESS.shadow, 0.35);
    gs.fillPoints(catmull([R(-30, -78), R(30, -80), R(24, -58), R(-24, -56)], true, 4), true);
    // underside band inside hem
    const under = hem.map((p) => ({ x: p.x, y: p.y - 18 }));
    gs.fillStyle(0x9fb0c4, 0.55);
    gs.fillPoints(catmull([...hem, ...under.reverse()], true, 4), true);
    // tapered fold wedges from waist, fading before hem
    for (let i = 1; i < NH; i += 2) {
      const top = { x: waist.x + (i / NH - 0.5) * 66, y: waist.y - 6 };
      const endL = { x: top.x + (hem[i].x - top.x) * 0.78, y: top.y + (hem[i].y - top.y) * 0.78 };
      const endR = { x: endL.x + 13, y: endL.y - 3 };
      const foldMid = { x: (top.x + endL.x) / 2 + 10, y: (top.y + endL.y) / 2 };
      gs.lineStyle(5, DRESS.shadow, 0.5);
      gs.strokePoints(catmull([top, foldMid, endL], false, 5), false);
      gs.lineStyle(3, DRESS.hi, 0.8);
      gs.strokePoints(catmull([{ x: top.x + 9, y: top.y }, { x: foldMid.x + 9, y: foldMid.y }, endR], false, 5), false);
    }
    // neckline skin scoop + straps
    gs.fillStyle(SKIN.base, 1);
    gs.fillPoints(catmull([R(-24, -128), R(26, -128), R(14, -104), R(-8, -102)], true, 4), true);
    gs.lineStyle(9, DRESS.base, 1);
    const strapL1 = R(-38, -122), strapL2 = R(-24, -104);
    const strapR1 = R(40, -120), strapR2 = R(25, -104);
    gs.lineBetween(strapL1.x, strapL1.y, strapL2.x, strapL2.y);
    gs.lineBetween(strapR1.x, strapR1.y, strapR2.x, strapR2.y);
    gs.lineStyle(4, INK, 0.75);
    gs.strokePoints(catmull([R(-24, -126), R(-8, -104), R(14, -104), R(26, -126)], false, 4), false);
    // curved sash + knot + fluttering tails
    gs.fillStyle(0xe4573d, 1);
    gs.fillPoints(catmull([
      R(-39, -30), R(0, -22), R(39, -32), R(38, -12), R(0, -4), R(-38, -10),
    ], true, 4), true);
    gs.fillStyle(0xf2785c, 1);
    gs.fillPoints(catmull([R(-39, -30), R(0, -22), R(39, -32), R(38, -24), R(0, -15), R(-38, -20)], true, 4), true);
    const knot = R(38, -20);
    gs.fillStyle(0xc9452f, 1);
    gs.fillCircle(knot.x, knot.y, 10);
    const tail1 = { x: knot.x + 16 - q.skirtLag * 0.5, y: knot.y + 42 + Math.sin(t * 9) * 6 };
    const tail2 = { x: knot.x + 30 - q.skirtLag * 0.7, y: knot.y + 30 + Math.cos(t * 8) * 6 };
    gs.fillPoints(catmull([knot, tail1, { x: tail1.x - 13, y: tail1.y - 8 }], true, 3), true);
    gs.fillPoints(catmull([knot, tail2, { x: tail2.x - 4, y: tail2.y - 14 }], true, 3), true);
    // ink: hem + side contours + rim light
    const hemSm = catmull(hem, false, 6);
    for (let i = 0; i < hemSm.length - 1; i++) {
      gs.lineStyle(6.8, INK, 0.9);
      gs.lineBetween(hemSm[i].x, hemSm[i].y, hemSm[i + 1].x, hemSm[i + 1].y);
    }
    gs.lineStyle(6, INK, 0.88);
    gs.strokePoints(catmull([R(-47, -117), R(-45, -84), R(-35, -34), R(-54, 22), hem[0]], false, 4), false);
    gs.strokePoints(catmull([hem[NH], R(56, 18), R(37, -36), R(47, -86), R(49, -115)], false, 4), false);
    gs.lineStyle(5, 0xffb37a, 0.6);
    gs.strokePoints(catmull([R(49, -115), R(47, -86), R(56, 18), hem[NH]], false, 4), false);

    // --- arms + hands ---
    this.gFarArm.clear();
    drawLimb(this.gFarArm,
      [shF, add(shF, dir(q.torso + q.shF), 42), elF,
       add(elF, dir(q.torso + q.shF + q.elF), 40), wrF],
      [24, 16, 10.5, 15.5, 7.2], SKIN_FAR);
    drawHand(this.gFarArm, wrF, q.torso + q.shF + q.elF, SKIN_FAR);

    this.gNearArm.clear();
    drawLimb(this.gNearArm,
      [shN, add(shN, dir(q.torso + q.shN), 42), elN,
       add(elN, dir(q.torso + q.shN + q.elN), 40), wrN],
      [25, 17, 11, 16, 7.6], SKIN);
    drawHand(this.gNearArm, wrN, q.torso + q.shN + q.elN, SKIN);
  }
}
