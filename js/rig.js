// Xiaobai rig v3: pose-specific contour morphing.
// Modeling round 1 (Opus 5.5 + Sol 6.1, docs/iterations/modeling/round1)
// scored the v2 model 3/10: bobblehead on a long neck, dress = cone on a
// stick torso, hair = one blade, tube limbs, mitten hands, wedge feet,
// run poses floating. Their convergent blueprint, implemented here:
//  - 5.7 heads tall; neck 0.25 heads; waist 2.3, hip 2.85, knee 4.2 heads
//  - torso built as ribcage -> waist pinch -> pelvis shelf mass first,
//    dress draped as an offset of that mass; skirt hangs from the hip
//  - authored key poses (idle / 6-key run cycle / skid / hit / win) as
//    joint + contour landmark sets, interpolated (morphed) between keys
//  - limbs: continuous contours with asymmetric front/back width profiles
//    (thigh:knee:calf:ankle ~ 54:33:38:18), muscle-belly stations,
//    ink on silhouette only, occlusion shadow where masses overlap
//  - hair: crown mass + bangs locks + side lock + 3 separated back locks
//    (wide root, belly at 40%, tip 10%), spring tips for secondary motion
//  - hands: palm trapezoid + thumb lobe + 2 tapered finger masses;
//    feet: heel, concave arch, ball, blunt toe row
// Design units: ground y=0, crown y=-570, facing +x. SCALE maps to game px.

import { PARTS } from "./art/character.js";

const SCALE = 0.46;
const INK = 0x332016;
export const SKIN = { base: 0xffd9b4, shadow: 0xe09a6e, deep: 0xc47a4e, hi: 0xfff0dc };
export const SKIN_FAR = { base: 0xeabd92, shadow: 0xc07f52, deep: 0xa5683e, hi: 0xf3d3ae };
const HAIR = { base: 0x4a2c34, dark: 0x2e1a22, deep: 0x1f1218, hi: 0x9a6a62, rim: 0xffb37a };
const DRESS = { base: 0xfdf3e2, shadow: 0xd9cfe0, deep: 0xb9a8c4, hi: 0xfffdf6 };
const SASH = { base: 0xe4573d, hi: 0xf2785c, deep: 0xc9452f };

export function loadPartTextures(scene) {
  for (const [key, part] of Object.entries(PARTS)) {
    if (scene.textures.exists(key)) continue;
    const uri = "data:image/svg+xml;base64," +
      btoa(unescape(encodeURIComponent(part.svg)));
    scene.load.svg(key, uri, { width: part.w * 2, height: part.h * 2 });
  }
}

const lerp = (a, b, t) => a + (b - a) * t;
const lp = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
const smooth = (t) => t * t * (3 - 2 * t);

function catmull(pts, closed = false, seg = 6) {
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

// Tapered ink stroke along a point chain; width w0->w1, optional fade ends.
function inkChain(g, pts, w0, w1, alpha = 0.92, color = INK) {
  const sm = catmull(pts, false, 5);
  for (let i = 0; i < sm.length - 1; i++) {
    const k = i / (sm.length - 1);
    g.lineStyle(Math.max(0.6, lerp(w0, w1, k)), color, alpha);
    g.lineBetween(sm[i].x, sm[i].y, sm[i + 1].x, sm[i + 1].y);
  }
}

// Filled organic mass from outline landmarks + cel shadow + ink silhouette.
function drawMass(g, pts, fill, opts = {}) {
  const outline = catmull(pts, true, 5);
  g.fillStyle(fill, 1);
  g.fillPoints(outline, true);
  if (opts.shadow) {
    g.fillStyle(opts.shadowColor ?? 0xe09a6e, opts.shadowAlpha ?? 0.5);
    g.fillPoints(catmull(opts.shadow, true, 4), true);
  }
  if (opts.hi) {
    g.fillStyle(opts.hiColor ?? 0xfff0dc, opts.hiAlpha ?? 0.7);
    g.fillPoints(catmull(opts.hi, true, 4), true);
  }
  if (opts.ink !== false) {
    const w = opts.inkW ?? 5.2;
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i], b = outline[(i + 1) % outline.length];
      // ink heavier on the back/lower silhouette, lighter on lit front edge
      const front = (a.x + b.x) / 2 > (opts.cx ?? 0) + 6;
      g.lineStyle(front ? w * 0.62 : w, INK, 0.9);
      g.lineBetween(a.x, a.y, b.x, b.y);
    }
  }
  return outline;
}

// Continuous limb contour: stations {p, rf (front radius), rb (back radius)}.
// Front = +x side when the chain points down. No seam rings: ink fades at
// both ends of each edge and never crosses the caps.
function drawLimb(g, stations, pal, opts = {}) {
  const front = [], back = [], center = [];
  for (let i = 0; i < stations.length; i++) {
    const s = stations[i];
    const q = stations[Math.min(i + 1, stations.length - 1)].p;
    const o = stations[Math.max(i - 1, 0)].p;
    let dx = q.x - o.x, dy = q.y - o.y;
    const m = Math.hypot(dx, dy) || 1;
    dx /= m; dy /= m;
    const nx = dy, ny = -dx; // front normal
    front.push({ x: s.p.x + nx * s.rf, y: s.p.y + ny * s.rf });
    back.push({ x: s.p.x - nx * s.rb, y: s.p.y - ny * s.rb });
    center.push(s.p);
  }
  const outline = catmull([...front, ...back.reverse()], true, 4);
  g.fillStyle(pal.base, 1);
  g.fillPoints(outline, true);
  // cel shadow band along the back edge
  const shadowPts = catmull([
    ...back.slice().reverse(),
    ...center.map((p, i) => {
      const bp = back[back.length - 1 - i];
      return { x: p.x + (bp.x - p.x) * 0.34, y: p.y + (bp.y - p.y) * 0.34 };
    }),
  ], true, 3);
  g.fillStyle(pal.shadow, 0.55);
  g.fillPoints(shadowPts, true);
  // warm rim on the leading edge, middle stretch only
  const rimPts = front.slice(1, -1);
  if (rimPts.length > 1) inkChain(g, rimPts, 3.4, 2.2, 0.5, 0xffb37a);
  // silhouette ink, tapered toward the tip, fading at the root cap
  const inkW = opts.inkW ?? 5.4;
  inkChain(g, back.slice().reverse(), inkW * 0.55, inkW);
  inkChain(g, front, inkW * 0.45, inkW * 0.72);
  return { front, back: back.slice().reverse() };
}

const along = (a, b, t, side = 0) => {
  const p = lp(a, b, t);
  const dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy) || 1;
  return { x: p.x + (dy / m) * side, y: p.y + (-dx / m) * side };
};

// Leg stations with muscle landmarks: thigh bulge front, knee pinch,
// calf belly high on the back edge, narrow ankle.
function legStations(hip, knee, ankle, k = 1) {
  return [
    { p: hip, rf: 29 * k, rb: 28 * k },
    { p: along(hip, knee, 0.28, 4), rf: 29.5 * k, rb: 24 * k },
    { p: along(hip, knee, 0.6), rf: 21 * k, rb: 17.5 * k },
    { p: along(hip, knee, 0.88, 2), rf: 14 * k, rb: 11.5 * k },
    { p: knee, rf: 12.5 * k, rb: 10 * k },
    { p: along(knee, ankle, 0.28, -6), rf: 9.5 * k, rb: 20 * k },
    { p: along(knee, ankle, 0.66), rf: 7 * k, rb: 9 * k },
    { p: ankle, rf: 5 * k, rb: 5.6 * k },
  ];
}
function armStations(sh, el, wr, k = 1) {
  return [
    { p: sh, rf: 22 * k, rb: 23 * k },
    { p: along(sh, el, 0.3, 3), rf: 18 * k, rb: 16 * k },
    { p: along(sh, el, 0.66), rf: 14 * k, rb: 13 * k },
    { p: el, rf: 11.5 * k, rb: 12 * k },
    { p: along(el, wr, 0.3, -2), rf: 12 * k, rb: 15 * k },
    { p: along(el, wr, 0.68), rf: 9 * k, rb: 10 * k },
    { p: wr, rf: 6 * k, rb: 6.5 * k },
  ];
}

// Hand: palm trapezoid + thumb lobe + two tapered finger masses.
// angle = direction fingers point (rad, 0 = +x, PI/2 = down).
export function drawHand(g, wrist, angle, pal, k = 1, fist = 0) {
  const d = { x: Math.cos(angle), y: Math.sin(angle) };
  const n = { x: -d.y, y: d.x };
  const P = (alongD, side) => ({
    x: wrist.x + (d.x * alongD + n.x * side) * k,
    y: wrist.y + (d.y * alongD + n.y * side) * k,
  });
  const curl = Math.max(0, Math.min(1, fist));
  const DEG = Math.PI / 180;
  // one tapered digit from a local base, fanned by phi (rad, + = thumb side)
  const digit = (bx, by, phi, len, w, shade) => {
    const cx = Math.cos(phi), cy = Math.sin(phi), px = -cy, py = cx;
    const Q = (u, v) => P(bx + cx * u + px * v, by + cy * u + py * v);
    const h = w * 0.5;
    drawMass(g, [
      Q(0, -h), Q(len * 0.55, -h * 0.95), Q(len * 0.88, -h * 0.7), Q(len, 0),
      Q(len * 0.88, h * 0.7), Q(len * 0.55, h * 0.95), Q(0, h),
    ], pal.base, { inkW: 3.4 * k, cx: wrist.x,
      shadow: shade ? [Q(2, h), Q(len * 0.8, h * 0.7), Q(len * 0.5, 0)] : undefined,
      shadowAlpha: 0.35 });
    if (curl > 0.35) {
      inkChain(g, [Q(len * 0.45, -h * 0.7), Q(len * 0.45, h * 0.7)], 1.8 * k, 1.8 * k, 0.4);
    }
  };
  // pinky -> index: [base side, open fan deg, open length, width]
  const F = [
    [-10, -26, 23, 6.2],
    [-3.5, -10, 30, 6.8],
    [3, 4, 33, 7],
    [9.5, 18, 29, 6.8],
  ];
  const spread = 1 - 0.85 * curl;
  const lenK = 1 - 0.68 * curl;
  for (let i = 0; i < 4; i++) {
    const f = F[i];
    digit(17, f[0], (f[1] * spread + curl * 16) * DEG, f[2] * lenK,
          f[3] + curl * 1.2, i === 3);
  }
  // compact palm covers the finger roots
  drawMass(g, [
    P(-8, -9), P(8, -13), P(21, -13), P(25, -4), P(25, 6), P(21, 13),
    P(8, 13), P(-5, 11), P(-10, 1),
  ], pal.base, { inkW: 4.2 * k, cx: wrist.x,
    shadow: [P(-6, -7), P(6, -11), P(9, -2), P(-1, 2)], shadowAlpha: 0.22 });
  // thumb: splayed wide when open, wraps across the knuckles when fisted
  const tb = { u: 3, v: 9 };
  const tipU = lerp(3 + Math.cos(48 * DEG) * 27, 25, curl);
  const tipV = lerp(9 + Math.sin(48 * DEG) * 27, 5, curl);
  const tLen = Math.hypot(tipU - tb.u, tipV - tb.v);
  digit(tb.u, tb.v, Math.atan2(tipV - tb.v, tipU - tb.u), tLen, 8.2, false);
  // knuckle row reads as the fist forms
  if (curl > 0.5) {
    const a = (curl - 0.5) * 1.1;
    inkChain(g, [P(23, -11), P(25, -5), P(25, 2), P(23, 9)], 2 * k, 2 * k, a);
  }
}

// Foot: rounded heel, concave arch, ball bulge, blunt descending toe row.
// angle: 0 = flat on ground pointing +x; positive = toe down (plantarflex).
export function drawFoot(g, ankle, angle, pal, k = 1) {
  k *= 0.8;
  const d = { x: Math.cos(angle), y: Math.sin(angle) };
  const n = { x: -d.y, y: d.x }; // down-ish when flat
  const P = (alongD, down) => ({
    x: ankle.x + (d.x * alongD + n.x * down) * k,
    y: ankle.y + (d.y * alongD + n.y * down) * k,
  });
  // slim heel, high arch, long forefoot
  const pts = [
    P(-12, -13), P(-19, 1), P(-20, 14), P(-13, 24), // heel
    P(2, 17), P(20, 14),                            // arch
    P(38, 21), P(54, 24),                           // ball
    P(66, 24), P(75, 20), P(78, 13), P(74, 7),      // big toe tip
    P(60, 4), P(42, 0), P(22, -5), P(5, -12),       // long instep
  ];
  drawMass(g, pts, pal.base, { inkW: 4.2 * k, cx: ankle.x + 20,
    shadow: [P(-17, 6), P(-12, 24), P(6, 20), P(0, 8), P(-8, -2)], shadowAlpha: 0.25 });
  // toe row: small toes stepping back from the big toe
  const toes = [[57, 8, 7.5], [64, 9.5, 8], [70.5, 11.5, 9]];
  for (const [a, b, r] of toes) {
    const c = P(a, b);
    g.fillStyle(pal.base, 1);
    g.fillEllipse(c.x, c.y, r * k, r * 0.9 * k);
    inkChain(g, [P(a - r * 0.55, b - 4), P(a - r * 0.3, b + 11)], 2.4 * k, 1.8 * k, 0.65);
  }
  inkChain(g, [P(71, 7), P(74, 20)], 2.4 * k, 1.8 * k, 0.6);
  g.fillStyle(0xfff4e8, 0.9);
  g.fillEllipse(P(75, 12).x, P(75, 12).y, 6 * k, 4.4 * k);
  // ankle bone hint
  inkChain(g, [P(-5, -4), P(-1, 2), P(3, 5)], 2.2 * k, 1.8 * k, 0.45);
}

// ---- Head: cranium + jaw wedge, 3/4 face, bangs locks, side lock, bow ----
// Local coords: center origin, head 84 wide x 100 tall, facing +x.
function headOutline() {
  // 3/4 profile facing +x: forehead -> nose tip on contour -> lips -> pointed chin
  return [
    { x: -6, y: -54 }, { x: 16, y: -52 }, { x: 32, y: -40 }, { x: 40, y: -22 },
    { x: 40, y: -4 }, { x: 47, y: 10 }, { x: 40, y: 17 }, { x: 39, y: 26 },
    { x: 35, y: 36 }, { x: 27, y: 50 }, { x: 16, y: 54 }, { x: 2, y: 44 },
    { x: -14, y: 32 }, { x: -26, y: 18 }, { x: -36, y: 0 }, { x: -40, y: -24 },
    { x: -28, y: -44 },
  ];
}

export function drawHead(g, center, angle, expr, k = 1, hairPal = HAIR) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const T = (x, y) => ({
    x: center.x + (x * cos - y * sin) * k,
    y: center.y + (x * sin + y * cos) * k,
  });
  const TP = (pts) => pts.map((p) => T(p.x, p.y));

  // face mass
  drawMass(g, TP(headOutline()), SKIN.base, { inkW: 4.4 * k, cx: center.x,
    shadow: TP([{ x: -38, y: -10 }, { x: -30, y: 16 }, { x: -12, y: 34 },
                { x: -6, y: 26 }, { x: -18, y: 4 }, { x: -22, y: -20 }]),
    shadowAlpha: 0.42,
    hi: TP([{ x: 14, y: 12 }, { x: 26, y: 10 }, { x: 30, y: 22 },
            { x: 18, y: 30 }, { x: 10, y: 22 }]), hiAlpha: 0.4 });

  // blush: big under near eye, small sliver by far eye
  g.fillStyle(0xf6a58e, 0.4);
  const bl1 = T(6, 24), bl2 = T(32, 21);
  g.fillEllipse(bl1.x, bl1.y, 20 * k, 9 * k);
  g.fillEllipse(bl2.x, bl2.y, 9 * k, 6 * k);

  // eye: s = size, sx = horizontal squash (far eye foreshortened)
  const eye = (cx, cy, s, sx, lookX, lookY, wide, flick) => {
    const X = (v) => cx + v * s * sx;
    drawMass(g, TP([
      { x: X(-13), y: cy + 1 * s }, { x: X(-7), y: cy - 12 * s * wide },
      { x: X(6), y: cy - 13 * s * wide }, { x: X(14), y: cy - 3 * s },
      { x: X(8), y: cy + 9 * s }, { x: X(-6), y: cy + 10 * s },
    ]), 0xfffdf8, { ink: false });
    const iris = T(cx + lookX * sx, cy + lookY);
    g.fillStyle(0x5a3421, 1);
    g.fillEllipse(iris.x, iris.y, 17 * s * sx * k, 19 * s * k);
    g.fillStyle(0x241118, 1);
    g.fillEllipse(iris.x, iris.y, 8.5 * s * sx * k, 10.5 * s * k);
    const hl = T(cx + (lookX - 3 * s) * sx, cy + lookY - 4 * s);
    g.fillStyle(0xffffff, 1); g.fillCircle(hl.x, hl.y, 2.6 * s * k);
    const hl2 = T(cx + (lookX + 3 * s) * sx, cy + lookY + 4 * s);
    g.fillStyle(0xffe9c9, 1); g.fillCircle(hl2.x, hl2.y, 1.4 * s * k);
    // upper lash, thickening toward the outer (back) corner
    const lash = [
      { x: X(15), y: cy - 2 * s }, { x: X(6), y: cy - 13.5 * s * wide },
      { x: X(-7), y: cy - 12.5 * s * wide }, { x: X(-14), y: cy },
    ];
    if (flick) lash.push({ x: X(-19), y: cy - 5 * s });
    inkChain(g, TP(lash), 2.8 * k, 5.4 * k, 0.95);
    inkChain(g, TP([
      { x: X(-8), y: cy + 10 * s }, { x: X(0), y: cy + 12 * s }, { x: X(9), y: cy + 8 * s },
    ]), 1.8 * k, 1.8 * k, 0.55, 0xc97e56);
  };
  const brows = [];
  const brow = (x0, y0, x1, y1, x2, y2, w) =>
    brows.push([[{ x: x0, y: y0 }, { x: x1, y: y1 }, { x: x2, y: y2 }], w]);

  const NX = 5, NY = 2, FX = 31, FY = 0; // near eye (big), far eye (small, by contour)
  if (expr === "hit") {
    inkChain(g, TP([{ x: -8, y: -9 }, { x: 18, y: 13 }]), 5.4 * k, 5.4 * k, 0.95);
    inkChain(g, TP([{ x: 18, y: -9 }, { x: -8, y: 13 }]), 5.4 * k, 5.4 * k, 0.95);
    inkChain(g, TP([{ x: 26, y: -7 }, { x: 37, y: 9 }]), 4.2 * k, 4.2 * k, 0.95);
    inkChain(g, TP([{ x: 37, y: -7 }, { x: 26, y: 9 }]), 4.2 * k, 4.2 * k, 0.95);
    brow(-8, -20, 6, -25, 19, -21, 4.4);
    brow(27, -21, 33, -23, 39, -19, 3.4);
  } else if (expr === "win") {
    inkChain(g, TP([{ x: -9, y: 7 }, { x: 5, y: -7 }, { x: 19, y: 6 }]), 5 * k, 5 * k, 0.95);
    inkChain(g, TP([{ x: 25, y: 5 }, { x: 32, y: -6 }, { x: 38, y: 3 }]), 4 * k, 4 * k, 0.95);
    brow(-8, -18, 6, -25, 19, -21, 4.4);
    brow(27, -21, 33, -24, 39, -19, 3.4);
  } else {
    const look = expr === "idle" ? { x: 3, y: -3 }
      : expr === "gasp" ? { x: 3, y: -2 } : { x: 4, y: -1 };
    const wide = expr === "gasp" ? 1.18 : 1;
    eye(FX, FY, 0.8, 0.55, look.x, look.y, wide, false);
    eye(NX, NY, 1.15, 1, look.x, look.y, wide, true);
    if (expr === "run") { // determined: inner ends low
      brow(-8, -24, 6, -24, 19, -18, 4.4);
      brow(27, -18, 33, -21, 39, -20, 3.4);
    } else {              // worried: inner ends raised
      brow(-8, -17, 6, -23, 19, -25, 4.4);
      brow(27, -25, 33, -23, 39, -18, 3.4);
    }
  }
  // nose is the contour bump; only a nostril tick
  inkChain(g, TP([{ x: 37, y: 15 }, { x: 40, y: 17 }]), 2.2 * k, 2 * k, 0.7, 0xc97e56);

  // mouths sit toward the front of the face (x ~ 24)
  if (expr === "idle") {
    drawMass(g, TP([{ x: 18, y: 33 }, { x: 25, y: 31 }, { x: 32, y: 33 },
                    { x: 30, y: 39 }, { x: 24, y: 41 }, { x: 19, y: 38 }]), 0xffffff,
             { inkW: 2.4 * k, cx: center.x });
    inkChain(g, TP([{ x: 19, y: 36 }, { x: 31, y: 36 }]), 1.6 * k, 1.6 * k, 0.6);
  } else if (expr === "gasp") {
    drawMass(g, TP([{ x: 19, y: 31 }, { x: 26, y: 28 }, { x: 33, y: 31 },
                    { x: 32, y: 40 }, { x: 26, y: 45 }, { x: 20, y: 41 }]), 0x7c2f2c,
             { inkW: 2.8 * k, cx: center.x });
    g.fillStyle(0xe2707a, 1);
    const tg = T(26, 41); g.fillEllipse(tg.x, tg.y, 10 * k, 6 * k);
  } else if (expr === "hit") {
    drawMass(g, TP([{ x: 12, y: 32 }, { x: 24, y: 28 }, { x: 34, y: 31 },
                    { x: 31, y: 42 }, { x: 22, y: 47 }, { x: 14, y: 42 }]), 0x8a3b34,
             { inkW: 2.8 * k, cx: center.x });
    drawMass(g, TP([{ x: 18, y: 42 }, { x: 28, y: 42 }, { x: 29, y: 56 },
                    { x: 23, y: 62 }, { x: 17, y: 55 }]), 0xe2707a,
             { inkW: 3 * k, cx: center.x });
    inkChain(g, TP([{ x: 23, y: 46 }, { x: 23, y: 57 }]), 2 * k, 2 * k, 0.6, 0xc24e5c);
  } else { // run / win: open smile
    drawMass(g, TP([{ x: 10, y: 30 }, { x: 22, y: 34 }, { x: 34, y: 28 },
                    { x: 32, y: 39 }, { x: 22, y: 46 }, { x: 13, y: 40 }]), 0x8a3b34,
             { inkW: 2.8 * k, cx: center.x });
    g.fillStyle(0xffffff, 1);
    g.fillPoints(catmull(TP([{ x: 13, y: 32 }, { x: 22, y: 35 }, { x: 32, y: 31 },
                             { x: 31, y: 35 }, { x: 22, y: 38 }, { x: 14, y: 35 }]), true, 3), true);
    g.fillStyle(0xe2707a, 1);
    const tg = T(23, 42); g.fillEllipse(tg.x, tg.y, 12 * k, 6 * k);
  }

  // ---- hair cap: full back of skull + swept bangs with pointed tips
  drawMass(g, TP([
    { x: -40, y: 20 }, { x: -48, y: -8 }, { x: -44, y: -32 }, { x: -27, y: -50 },
    { x: -2, y: -57 }, { x: 22, y: -52 }, { x: 38, y: -40 }, { x: 44, y: -26 },
    { x: 42, y: -8 }, { x: 34, y: -26 }, { x: 28, y: -12 }, { x: 20, y: -28 },
    { x: 12, y: -14 }, { x: 2, y: -30 }, { x: -6, y: -14 }, { x: -14, y: -26 },
    { x: -20, y: -6 }, { x: -24, y: 20 },
  ]), hairPal.base, { inkW: 4.6 * k, cx: center.x,
    shadow: TP([{ x: -50, y: -8 }, { x: -44, y: -30 }, { x: -30, y: -20 },
                { x: -30, y: 14 }, { x: -40, y: 20 }]), shadowAlpha: 0.55, shadowColor: HAIR.deep,
    hi: TP([{ x: -35, y: -36 }, { x: -12, y: -47 }, { x: 18, y: -45 }, { x: 35, y: -34 },
            { x: 20, y: -36 }, { x: -10, y: -38 }, { x: -31, y: -28 }]), hiAlpha: 0.5 });
  // bang strand lines from crown whorl
  const whorl = { x: -10, y: -50 };
  [[34, -26, 18, -48], [20, -28, 8, -48], [2, -30, -4, -46], [-14, -26, -16, -44]]
    .forEach(([x, y, mx, my]) =>
      inkChain(g, TP([whorl, { x: mx, y: my }, { x, y }]), 1.6 * k, 2.6 * k, 0.5, hairPal.deep));
  // long side lock in front of ear, crossing the jaw, pointed tip
  drawMass(g, TP([
    { x: -24, y: -22 }, { x: -10, y: -24 }, { x: -8, y: 4 }, { x: -12, y: 34 },
    { x: -20, y: 72 }, { x: -24, y: 40 }, { x: -26, y: 8 },
  ]), hairPal.base, { inkW: 4 * k, cx: center.x - 20 * k,
    hi: TP([{ x: -16, y: -14 }, { x: -11, y: -14 }, { x: -12, y: 24 }, { x: -17, y: 40 }]),
    hiAlpha: 0.45 });
  // short front wisp over the forehead contour
  drawMass(g, TP([
    { x: 36, y: -42 }, { x: 46, y: -26 }, { x: 46, y: -10 }, { x: 42, y: -2 },
    { x: 40, y: -14 }, { x: 35, y: -26 },
  ]), hairPal.dark, { inkW: 3.6 * k, cx: center.x + 30 * k });

  // brows over the bangs
  brows.forEach(([pts, w]) => inkChain(g, TP(pts), w * 0.7 * k, w * k, 0.9));

  // small bow at back of crown
  drawMass(g, TP([{ x: -32, y: -52 }, { x: -52, y: -66 }, { x: -56, y: -46 }, { x: -38, y: -42 }]),
           SASH.base, { inkW: 3.4 * k, cx: center.x });
  drawMass(g, TP([{ x: -28, y: -50 }, { x: -23, y: -68 }, { x: -9, y: -61 }, { x: -20, y: -46 }]),
           SASH.base, { inkW: 3.4 * k, cx: center.x });
  drawMass(g, TP([{ x: -34, y: -48 }, { x: -46, y: -30 }, { x: -38, y: -28 }, { x: -30, y: -44 }]),
           SASH.base, { inkW: 3 * k, cx: center.x });
  const knot = T(-30, -52);
  g.fillStyle(SASH.deep, 1); g.fillCircle(knot.x, knot.y, 6 * k);
  g.lineStyle(2.6 * k, INK, 0.85); g.strokeCircle(knot.x, knot.y, 6 * k);
}

// ---- Authored key poses -------------------------------------------------
// Joint landmarks in design units (ground 0). hem = 5 dress hem points
// back->front. handAng/footAng in rad (0=+x flat, + = toe/fingers down).
const P = (x, y) => ({ x, y });
const POSES = {
  idle: {
    pelvis: P(-2, -282), chest: P(0, -398), neck: P(7, -442), head: P(18, -494), headAng: -0.1,
    shN: P(32, -426), elN: P(56, -346), wrN: P(42, -436), handN: -1.2, fistN: 0.55,
    shF: P(-26, -436), elF: P(-36, -352), wrF: P(26, -430), handF: -1.5, fistF: 0.55,
    hipN: P(12, -288), kneeN: P(17, -156), ankN: P(8, -30), footN: 0,
    hipF: P(-18, -276), kneeF: P(-12, -156), ankF: P(-38, -30), footF: 0.04,
    hem: [P(-76, -224), P(-40, -208), P(2, -202), P(44, -208), P(78, -226)],
    skirtLag: 0,
  },
  skid: {
    pelvis: P(-10, -270), chest: P(-50, -380), neck: P(-62, -423), head: P(-58, -476), headAng: -0.3,
    shN: P(-30, -418), elN: P(40, -466), wrN: P(104, -514), handN: -0.7, fistN: 0.1,
    shF: P(-74, -414), elF: P(-140, -464), wrF: P(-196, -520), handF: -2.4, fistF: 0.1,
    hipN: P(4, -274), kneeN: P(66, -160), ankN: P(110, -34), footN: -0.3,
    hipF: P(-22, -266), kneeF: P(-2, -146), ankF: P(-56, -34), footF: 0.1,
    hem: [P(-92, -204), P(-50, -192), P(-4, -188), P(46, -194), P(94, -214)],
    skirtLag: -30,
  },
  hitSquash: {
    pelvis: P(-4, -205), chest: P(4, -305), neck: P(10, -348), head: P(24, -388), headAng: 0.45,
    shN: P(26, -338), elN: P(94, -386), wrN: P(150, -446), handN: -1.0, fistN: 0.1,
    shF: P(-12, -336), elF: P(-82, -380), wrF: P(-136, -442), handF: -2.1, fistF: 0.1,
    hipN: P(12, -206), kneeN: P(70, -112), ankN: P(24, -24), footN: 0.1,
    hipF: P(-14, -204), kneeF: P(-52, -110), ankF: P(-70, -26), footF: -0.15,
    hem: [P(-96, -150), P(-48, -134), P(0, -130), P(50, -136), P(98, -156)],
    skirtLag: 0,
  },
  hitFall: {
    pelvis: P(-20, -48), chest: P(-138, -56), neck: P(-184, -60), head: P(-236, -58), headAng: -1.2,
    shN: P(-150, -62), elN: P(-82, -14), wrN: P(-20, -60), handN: 0.9, fistN: 0.45,
    shF: P(-150, -72), elF: P(-224, -34), wrF: P(-306, -28), handF: 2.9, fistF: 0.42,
    hipN: P(-6, -40), kneeN: P(118, -78), ankN: P(236, -24), footN: -0.7,
    hipF: P(-14, -54), kneeF: P(120, -40), ankF: P(250, -32), footF: -1.0,
    hem: [P(40, -8), P(66, -30), P(72, -58), P(58, -88), P(30, -105)],
    skirtLag: 44,
  },
  winCrouch: {
    pelvis: P(0, -252), chest: P(14, -360), neck: P(22, -402), head: P(30, -454), headAng: -0.16,
    shN: P(40, -392), elN: P(68, -328), wrN: P(52, -262), handN: 1.2, fistN: 0.5,
    shF: P(-14, -390), elF: P(-50, -330), wrF: P(-40, -266), handF: 1.8, fistF: 0.5,
    hipN: P(14, -256), kneeN: P(46, -148), ankN: P(24, -30), footN: 0,
    hipF: P(-14, -254), kneeF: P(-34, -150), ankF: P(-30, -32), footF: 0.1,
    hem: [P(-82, -190), P(-42, -178), P(2, -174), P(46, -180), P(86, -196)],
    skirtLag: 0,
  },
  jumpCrouch: {
    pelvis: P(-6, -238), chest: P(26, -344), neck: P(40, -386), head: P(52, -438), headAng: -0.05,
    shN: P(58, -376), elN: P(16, -316), wrN: P(-34, -268), handN: 2.2, fistN: 0.35,
    shF: P(6, -380), elF: P(-40, -326), wrF: P(-84, -282), handF: 2.5, fistF: 0.35,
    hipN: P(8, -242), kneeN: P(58, -138), ankN: P(26, -28), footN: 0,
    hipF: P(-18, -240), kneeF: P(-38, -140), ankF: P(-42, -30), footF: 0.08,
    hem: [P(-88, -182), P(-44, -168), P(0, -164), P(46, -170), P(88, -188)],
    skirtLag: 6,
  },
  jumpRise: {
    pelvis: P(2, -316), chest: P(34, -430), neck: P(50, -472), head: P(64, -524), headAng: -0.14,
    shN: P(66, -462), elN: P(116, -516), wrN: P(138, -592), handN: -1.2, fistN: 0.12,
    shF: P(14, -466), elF: P(-44, -508), wrF: P(-70, -580), handF: -1.9, fistF: 0.12,
    hipN: P(16, -320), kneeN: P(96, -252), ankN: P(44, -150), footN: 0.85,
    hipF: P(-12, -316), kneeF: P(-40, -200), ankF: P(-88, -96), footF: 1.25,
    hem: [P(-96, -238), P(-50, -216), P(0, -208), P(52, -212), P(100, -230)],
    skirtLag: 22,
  },
  jumpFall: {
    pelvis: P(2, -304), chest: P(38, -416), neck: P(56, -458), head: P(72, -508), headAng: 0.08,
    shN: P(72, -448), elN: P(132, -424), wrN: P(178, -470), handN: -0.5, fistN: 0.15,
    shF: P(22, -452), elF: P(-42, -430), wrF: P(-92, -472), handF: -2.6, fistF: 0.15,
    hipN: P(16, -308), kneeN: P(52, -196), ankN: P(38, -74), footN: 0.55,
    hipF: P(-12, -304), kneeF: P(-16, -192), ankF: P(-48, -82), footF: 0.7,
    hem: [P(-94, -230), P(-48, -208), P(2, -200), P(54, -204), P(102, -222)],
    skirtLag: 16,
  },
  // Crouch (Level 3, duck under bats): deep knee bend, torso pitched
  // forward, head down, hands braced on knees, dress pooled round her.
  // Crown ~-372 design units = ~171 game px, under the bat swoop.
  crouch: {
    pelvis: P(-16, -158), chest: P(34, -248), neck: P(58, -282), head: P(82, -322), headAng: 0.42,
    shN: P(66, -272), elN: P(98, -198), wrN: P(80, -126), handN: 1.15, fistN: 0.25,
    shF: P(28, -276), elF: P(54, -200), wrF: P(36, -124), handF: 1.3, fistF: 0.25,
    hipN: P(0, -164), kneeN: P(88, -118), ankN: P(44, -28), footN: 0,
    hipF: P(-30, -158), kneeF: P(30, -112), ankF: P(-36, -28), footF: 0.05,
    hem: [P(-94, -80), P(-48, -58), P(4, -52), P(56, -60), P(98, -86)],
    skirtLag: -6,
  },
  // Swim (Level 4): horizontal at the surface, head up, dress trailing
  // in the water; arms stroke and legs flutter in targetPose.
  swim: {
    pelvis: P(-30, -64), chest: P(62, -88), neck: P(104, -98), head: P(146, -126), headAng: -0.22,
    shN: P(84, -96), elN: P(142, -128), wrN: P(196, -96), handN: 0.5, fistN: 0.2,
    shF: P(58, -84), elF: P(104, -52), wrF: P(158, -40), handF: 0.4, fistF: 0.2,
    hipN: P(-44, -60), kneeN: P(-128, -44), ankN: P(-204, -66), footN: 1.35,
    hipF: P(-40, -74), kneeF: P(-122, -88), ankF: P(-198, -58), footF: 1.2,
    hem: [P(-148, -34), P(-104, -22), P(-58, -18), P(-14, -24), P(22, -40)],
    skirtLag: 46,
  },
  winJump: {
    pelvis: P(4, -336), chest: P(-4, -452), neck: P(-4, -496), head: P(-2, -548), headAng: -0.2,
    shN: P(24, -488), elN: P(64, -562), wrN: P(84, -640), handN: -1.3, fistN: 0.1,
    shF: P(-32, -486), elF: P(-80, -540), wrF: P(-76, -618), handF: -1.7, fistF: 0.1,
    hipN: P(18, -340), kneeN: P(46, -236), ankN: P(-28, -170), footN: 1.0,
    hipF: P(-10, -338), kneeF: P(-30, -248), ankF: P(-96, -206), footF: 1.15,
    hem: [P(-90, -270), P(-46, -250), P(2, -242), P(50, -248), P(92, -264)],
    skirtLag: 8,
  },
};
// 6-key run cycle: contactN, passingN, pushN/flight, contactF, passingF, pushF
// 6-key run cycle: contactN, passingN, pushN/flight, contactF, passingF, pushF
// Torso pitched ~28deg; arms pump fist-to-chin / fist-to-hip with ~90deg elbows.
const RUN_KEYS = [
  { // contact near: heel strikes ahead, far leg kicked up behind
    pelvis: P(0, -266), chest: P(56, -376), neck: P(76, -416), head: P(92, -466), headAng: 0.12,
    shN: P(86, -408), elN: P(16, -360), wrN: P(46, -286), handN: 1.0, fistN: 0.9,
    shF: P(40, -406), elF: P(92, -340), wrF: P(142, -402), handF: -0.8, fistF: 0.9,
    hipN: P(12, -270), kneeN: P(62, -156), ankN: P(96, -34), footN: -0.25,
    hipF: P(-12, -264), kneeF: P(-66, -160), ankF: P(-186, -196), footF: 1.1,
    hem: [P(-104, -214), P(-56, -192), P(-4, -184), P(48, -186), P(92, -204)],
    skirtLag: 30,
  },
  { // passing near: support under pelvis, far knee drives forward
    pelvis: P(2, -258), chest: P(60, -368), neck: P(80, -408), head: P(96, -458), headAng: 0.13,
    shN: P(90, -400), elN: P(50, -326), wrN: P(116, -286), handN: 0.5, fistN: 0.9,
    shF: P(44, -398), elF: P(54, -316), wrF: P(126, -346), handF: -0.4, fistF: 0.9,
    hipN: P(14, -262), kneeN: P(40, -142), ankN: P(6, -30), footN: 0.05,
    hipF: P(-10, -256), kneeF: P(90, -190), ankF: P(-4, -108), footF: 0.8,
    hem: [P(-98, -200), P(-52, -184), P(0, -176), P(54, -176), P(108, -196)],
    skirtLag: 34,
  },
  { // push near / flight: near leg fully extended back, far thigh horizontal
    pelvis: P(6, -288), chest: P(66, -396), neck: P(88, -435), head: P(106, -484), headAng: 0.1,
    shN: P(98, -427), elN: P(148, -359), wrN: P(194, -425), handN: -0.8, fistN: 0.9,
    shF: P(52, -425), elF: P(-20, -381), wrF: P(14, -309), handF: 1.0, fistF: 0.9,
    hipN: P(18, -292), kneeN: P(-48, -186), ankN: P(-120, -92), footN: 1.15,
    hipF: P(-6, -286), kneeF: P(116, -272), ankF: P(88, -150), footF: 0.45,
    hem: [P(-108, -232), P(-54, -210), P(4, -204), P(62, -214), P(120, -236)],
    skirtLag: 40,
  },
  { // contact far
    pelvis: P(0, -266), chest: P(56, -376), neck: P(76, -416), head: P(92, -466), headAng: 0.12,
    shN: P(86, -408), elN: P(138, -342), wrN: P(188, -404), handN: -0.8, fistN: 0.9,
    shF: P(40, -406), elF: P(-30, -358), wrF: P(0, -284), handF: 1.0, fistF: 0.9,
    hipN: P(12, -264), kneeN: P(-42, -160), ankN: P(-162, -196), footN: 1.1,
    hipF: P(-12, -270), kneeF: P(38, -156), ankF: P(72, -34), footF: -0.25,
    hem: [P(-104, -214), P(-56, -192), P(-4, -184), P(48, -186), P(92, -204)],
    skirtLag: 30,
  },
  { // passing far support: near knee drives forward
    pelvis: P(2, -258), chest: P(60, -368), neck: P(80, -408), head: P(96, -458), headAng: 0.13,
    shN: P(90, -400), elN: P(100, -318), wrN: P(172, -348), handN: -0.4, fistN: 0.9,
    shF: P(44, -398), elF: P(4, -324), wrF: P(70, -284), handF: 0.5, fistF: 0.9,
    hipN: P(14, -256), kneeN: P(114, -190), ankN: P(20, -108), footN: 0.8,
    hipF: P(-10, -262), kneeF: P(16, -142), ankF: P(-18, -30), footF: 0.05,
    hem: [P(-98, -200), P(-52, -184), P(0, -176), P(56, -176), P(118, -194)],
    skirtLag: 34,
  },
  { // push far / flight: far leg extended back, near thigh horizontal
    pelvis: P(6, -288), chest: P(66, -396), neck: P(88, -435), head: P(106, -484), headAng: 0.1,
    shN: P(98, -427), elN: P(26, -383), wrN: P(60, -311), handN: 1.0, fistN: 0.9,
    shF: P(52, -425), elF: P(102, -357), wrF: P(148, -423), handF: -0.8, fistF: 0.9,
    hipN: P(18, -286), kneeN: P(140, -272), ankN: P(112, -150), footN: 0.45,
    hipF: P(-6, -292), kneeF: P(-72, -186), ankF: P(-144, -92), footF: 1.15,
    hem: [P(-108, -232), P(-54, -210), P(4, -204), P(64, -214), P(136, -238)],
    skirtLag: 40,
  },
];


function morphPose(a, b, t) {
  const out = {};
  for (const k of Object.keys(a)) {
    const va = a[k], vb = b[k];
    if (Array.isArray(va)) out[k] = va.map((p, i) => lp(p, vb[i], t));
    else if (typeof va === "object") out[k] = lp(va, vb, t);
    else out[k] = lerp(va, vb, t);
  }
  return out;
}
const clonePose = (p) => morphPose(p, p, 0);

// Hair: 4 overlapping tapered strand-clumps (ref: hair is the biggest mass,
// S-curved clumps, pointed separated tips, highlight band following flow).
// Run: streams horizontally behind; skid: surges forward; fall: ground fan.
// Hair: 5 separate tapered strand-clumps rooted on the back of the skull.
// Each clump is a ribbon along an S-curved spine (angle + length from root),
// fat in the middle, pointed tip; tips are spread 10-20deg apart so they read
// as separate locks. Angles: 90 = straight down, 180 = straight back (-x).
function drawHairMass(g, q, state, t, speedK, hairLag, phaseTime) {
  const D = Math.PI / 180;
  const strand = (root, a, L, w, bow, sc, ph, fill, hiOn, clampY) => {
    const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
    const N = 7, left = [], right = [], spine = [];
    const cl = (p) => (clampY === undefined ? p : { x: p.x, y: Math.min(p.y, clampY) });
    for (let j = 0; j <= N; j++) {
      const s = j / N;
      const off = bow * Math.sin(Math.PI * s) + sc * s * Math.sin(2 * Math.PI * s + ph);
      const c = { x: root.x + dx * L * s + nx * off, y: root.y + dy * L * s + ny * off };
      // narrow at the skull, fullest ~40% down, pointed tip
      const hw = w * 0.5 * (0.5 + 1.45 * s) * Math.pow(1 - s, 0.72);
      spine.push(cl(c));
      left.push(cl({ x: c.x + nx * hw, y: c.y + ny * hw }));
      right.push(cl({ x: c.x - nx * hw, y: c.y - ny * hw }));
    }
    const pts = [];
    for (let j = 0; j < N; j++) pts.push(left[j]);
    pts.push(spine[N]);
    for (let j = N - 1; j >= 0; j--) pts.push(right[j]);
    drawMass(g, pts, fill, {
      inkW: 4, cx: root.x - 20,
      shadow: [spine[1], spine[3], spine[5], right[5], right[3], right[1]],
      shadowAlpha: 0.4, shadowColor: HAIR.deep,
    });
    if (hiOn) {
      inkChain(g, [lp(spine[2], left[2], 0.5), lp(spine[3], left[3], 0.5),
                   lp(spine[4], left[4], 0.5)], 6, 2.5, 0.5, HAIR.hi);
    }
    inkChain(g, [spine[2], spine[3], spine[4], spine[5], spine[6]],
             2.6, 1.6, 0.5, HAIR.deep);
  };

  const fallen = state === "hit" && phaseTime > 0.4;
  if (fallen) {
    const h = q.head;
    // [dx, dy, angleDeg, length, width, bow, fill, hi] — short, wide, overlapping fan pooled round the head
    const locks = [
      [-22, -20, 204, 96, 50, 20, HAIR.dark, false],
      [-30, -12, 196, 128, 64, -22, HAIR.base, true],
      [-34, 0, 187, 138, 66, 20, HAIR.dark, false],
      [-30, 10, 180, 132, 60, -18, HAIR.base, true],
      [-22, 16, 174, 118, 50, 14, HAIR.dark, false],
      [-10, 18, 157, 104, 46, -8, HAIR.base, true],
      [18, 28, 10, 78, 32, 8, HAIR.dark, false],
    ];
    for (let i = 0; i < locks.length; i++) {
      const L = locks[i];
      strand({ x: h.x + L[0], y: Math.min(h.y + L[1], -26) }, L[2] * D, L[3],
             L[4], L[5], 14, i * 1.7, L[6], L[7], -3);
    }
    return;
  }

  const ang = q.headAng || 0, ca = Math.cos(ang), sa = Math.sin(ang);
  const R = (x, y) => ({ x: q.head.x + x * ca - y * sa, y: q.head.y + x * sa + y * ca });
  // roots hug the skull: nape -> back of crown (none above the skull top)
  const roots = [R(-30, 18), R(-38, 4), R(-40, -10), R(-36, -24), R(-26, -34)];
  const SET = {
    idle: { a: [99, 105, 111, 118, 127], l: [180, 220, 212, 180, 130], bk: 1, sc: 9, f: 2.4, amp: 1.5 },
    run:  { a: [150, 158, 166, 173, 180], l: [150, 192, 200, 178, 128], bk: 0.55, sc: 15, f: 11, amp: 4 },
    skid: { a: [100, 112, 124, 136, 150], l: [160, 200, 205, 180, 135], bk: 0.8, sc: 14, f: 6, amp: 3 },
    win:  { a: [112, 124, 136, 148, 160], l: [170, 210, 205, 180, 135], bk: 0.8, sc: 14, f: 5, amp: 3 },
    hit:  { a: [60, 76, 92, 108, 126], l: [145, 185, 190, 170, 130], bk: 0.9, sc: 14, f: 8, amp: 3 },
    jump: { a: [118, 130, 142, 154, 166], l: [165, 205, 200, 175, 132], bk: 0.7, sc: 15, f: 7, amp: 3 },
    crouch: { a: [74, 82, 92, 102, 114], l: [150, 188, 182, 156, 116], bk: 0.8, sc: 11, f: 4, amp: 2 },
    swim: { a: [158, 166, 174, 182, 190], l: [150, 190, 198, 176, 128], bk: 0.5, sc: 13, f: 8, amp: 3 },
  };
  const S = SET[state] || SET.idle;
  const bows = [4, 10, 16, 16, 10];
  const widths = [46, 56, 56, 48, 38];
  const cols = [HAIR.deep, HAIR.dark, HAIR.base, HAIR.dark, HAIR.base];
  const lenK = state === "run" ? 1 + speedK * 0.08 : 1;
  const tipOf = (i, f) => {
    const a = S.a[i] * D;
    return { x: roots[i].x + Math.cos(a) * S.l[i] * lenK * f,
             y: roots[i].y + Math.sin(a) * S.l[i] * lenK * f };
  };
  // skull cap + curtain: follows the crown, stays behind the ear/neck line
  drawMass(g, [
    R(4, -47), R(-14, -48), R(-32, -40), tipOf(4, 0.5), tipOf(4, 0.9), tipOf(3, 0.92),
    tipOf(2, 0.92), tipOf(1, 0.92), tipOf(0, 0.9), tipOf(0, 0.45),
    R(-22, 24), R(-10, 8),
  ], HAIR.dark, { inkW: 4.4, cx: q.head.x - 30 });
  for (let i = 0; i < 5; i++) {
    const a = S.a[i] * D + hairLag * 0.45 +
      Math.sin(t * S.f + i * 1.1) * S.amp * D;
    strand(roots[i], a, S.l[i] * lenK, widths[i], bows[i] * S.bk, S.sc,
           t * S.f * 0.5 + i * 1.3, cols[i], i >= 2);
  }
}

// Dress as cloth: fitted bodice, fold-lobe skirt, deep curved fold shadows,
// wavy hem streaming in run, long sash tails.
// Dress as cloth: soft fitted bodice, closed bell skirt with scalloped hem,
// deep radiating folds, bow + wavy ribbon sash tails.
function drawDress(gd, q, state, t) {
  const axis = { x: q.neck.x - q.pelvis.x, y: q.neck.y - q.pelvis.y };
  const am = Math.hypot(axis.x, axis.y) || 1;
  const perp = { x: -axis.y / am, y: axis.x / am };
  const up = { x: axis.x / am, y: axis.y / am };
  const at = (center, frontW, backW) => ({
    front: { x: center.x + perp.x * frontW, y: center.y + perp.y * frontW },
    back: { x: center.x - perp.x * backW, y: center.y - perp.y * backW },
  });
  const waistC = lp(q.pelvis, q.chest, 0.46);
  const ribC = lp(q.pelvis, q.chest, 0.8);
  const bustC = lp(q.chest, q.neck, 0.22);
  const shoulderC = lp(q.chest, q.neck, 0.74);
  const hip = at(q.pelvis, 48, 52);
  const waist = at(waistC, 27, 28);
  const rib = at(ribC, 33, 33);
  const bust = at(bustC, 45, 37);
  const shoulder = at(shoulderC, 34, 36);
  const run = state === "run";
  const lag = q.skirtLag || 0;

  // hem: lag drags the trailing side only, so the front never opens into a slit
  const hem = q.hem.map((p, i) => {
    const w = lag >= 0 ? 1 - i * 0.2 : 0.2 + i * 0.2;
    return {
      x: p.x - lag * w,
      y: p.y - (run ? (4 - i) * 3 : 0) +
         Math.sin(t * (run ? 13 : 3.2) + i * 1.7) * (run ? 6 : 2.5),
    };
  });
  // scalloped hem: pose points are fold valleys, midpoints are rounded lobes
  const hemFine = [];
  for (let i = 0; i < 4; i++) {
    hemFine.push(hem[i]);
    hemFine.push({
      x: (hem[i].x + hem[i + 1].x) / 2,
      y: (hem[i].y + hem[i + 1].y) / 2 + 10 +
         Math.sin(t * (run ? 11 : 2.8) + i * 2.3) * (run ? 4 : 1.5),
    });
  }
  hemFine.push(hem[4]);

  // cast shadow of skirt on legs
  gd.fillStyle(0x6b4a34, 0.2);
  gd.fillPoints(catmull([
    ...hemFine, ...hemFine.slice().reverse().map((p) => ({ x: p.x, y: p.y + 20 })),
  ], true, 4), true);

  // bell flare: side seams bow outward (convex), never inward
  const skirtBackMid = {
    x: (hip.back.x + hem[0].x) / 2 - 8, y: (hip.back.y + hem[0].y) / 2 - 4,
  };
  const skirtFrontMid = {
    x: (hip.front.x + hem[4].x) / 2 + 9, y: (hip.front.y + hem[4].y) / 2 - 4,
  };
  const blade = { x: bust.back.x - perp.x * 3, y: bust.back.y - perp.y * 3 };
  const bustApex = { x: bust.front.x - up.x * 6, y: bust.front.y - up.y * 6 };
  const upperChest = lp(bust.front, shoulder.front, 0.6);
  const underBust = { x: rib.front.x + perp.x * 3, y: rib.front.y + perp.y * 3 };
  const dressPts = [
    shoulder.back, blade, rib.back, waist.back, hip.back, skirtBackMid,
    ...hemFine, skirtFrontMid, hip.front, waist.front, underBust, bustApex,
    upperChest, shoulder.front,
    lp(shoulder.front, shoulder.back, 0.32), lp(shoulder.back, shoulder.front, 0.3),
  ];
  const shadowPts = [
    shoulder.back, blade, rib.back, waist.back, hip.back, skirtBackMid, hem[0],
    hemFine[1],
    { x: hemFine[1].x + 10, y: hemFine[1].y - 26 },
    { x: hip.back.x + 22, y: hip.back.y },
    { x: waist.back.x + 14, y: waist.back.y },
    { x: rib.back.x + 15, y: rib.back.y },
    { x: bust.back.x + 15, y: bust.back.y },
  ];
  drawMass(gd, dressPts, DRESS.base, { inkW: 5.4, cx: q.pelvis.x,
    shadow: shadowPts, shadowAlpha: 0.55, shadowColor: DRESS.shadow });

  // front light panel on skirt
  gd.fillStyle(DRESS.hi, 0.55);
  gd.fillPoints(catmull([
    { x: hip.front.x - 14, y: hip.front.y + 8 },
    { x: skirtFrontMid.x - 10, y: skirtFrontMid.y },
    { x: hem[4].x - 10, y: hem[4].y - 12 },
    { x: hemFine[7].x, y: hemFine[7].y - 18 },
    { x: (hip.front.x + hem[3].x) / 2 + 6, y: (hip.front.y + hem[3].y) / 2 },
  ], true, 4), true);

  // deep radiating fold wedges: waist gather -> hem valleys
  for (const k of [1, 2, 3]) {
    const top0 = lp(waist.back, waist.front, 0.2 + (k - 1) * 0.3);
    const top = { x: top0.x, y: top0.y + 24 };
    const bot = hem[k];
    const mid = { x: (top.x + bot.x) / 2 + (k - 2) * 6, y: (top.y + bot.y) / 2 };
    const lobe = lp(hem[k], hemFine[2 * k - 1], 0.75);
    gd.fillStyle(DRESS.shadow, 0.7);
    gd.fillPoints(catmull([
      top, mid, { x: bot.x, y: bot.y - 2 },
      { x: lobe.x, y: lobe.y - 6 },
      { x: (mid.x + lobe.x) / 2 - 4, y: mid.y + 10 },
      { x: top.x - 5, y: top.y + 14 },
    ], true, 4), true);
    gd.fillStyle(DRESS.deep, 0.45);
    gd.fillPoints(catmull([
      mid, { x: bot.x, y: bot.y - 2 },
      { x: lp(bot, lobe, 0.45).x, y: lp(bot, lobe, 0.45).y - 4 },
      { x: mid.x - 7, y: mid.y + 16 },
    ], true, 4), true);
    inkChain(gd, [top, mid, { x: bot.x, y: bot.y - 3 }], 2.2, 4.2, 0.7, DRESS.deep);
  }
  // short gather ticks under the sash
  for (const f of [0.1, 0.38, 0.66, 0.9]) {
    const a = lp(waist.back, waist.front, f);
    inkChain(gd, [{ x: a.x, y: a.y + 18 },
                  { x: a.x + (f - 0.5) * 14, y: a.y + 40 }], 2.6, 1.2, 0.5, DRESS.deep);
  }
  // under-hem band (inside of skirt catching shadow)
  gd.fillStyle(DRESS.deep, 0.38);
  gd.fillPoints(catmull([
    ...hemFine,
    ...hemFine.slice().reverse().map((p) => ({ x: p.x, y: p.y - 11 })),
  ], true, 4), true);

  // bodice: soft under-bust shadow + side seam curve
  gd.fillStyle(DRESS.shadow, 0.6);
  gd.fillPoints(catmull([
    underBust,
    { x: bustApex.x - perp.x * 8 - up.x * 14, y: bustApex.y - perp.y * 8 - up.y * 14 },
    { x: bustC.x + perp.x * 14 - up.x * 20, y: bustC.y + perp.y * 14 - up.y * 20 },
    { x: ribC.x + perp.x * 8, y: ribC.y + perp.y * 8 },
    { x: waist.front.x - perp.x * 8 + up.x * 16, y: waist.front.y - perp.y * 8 + up.y * 16 },
  ], true, 4), true);
  inkChain(gd, [
    { x: bustApex.x - perp.x * 10 - up.x * 12, y: bustApex.y - perp.y * 10 - up.y * 12 },
    { x: bustC.x + perp.x * 18 - up.x * 20, y: bustC.y + perp.y * 18 - up.y * 20 },
    { x: bustC.x + perp.x * 4 - up.x * 16, y: bustC.y + perp.y * 4 - up.y * 16 },
  ], 3, 1.4, 0.5, DRESS.deep);

  if (state === "hit") {
    const gy = (v) => Math.min(v, -2);
    gd.fillStyle(DRESS.shadow, 0.4);
    // thin fold wedges radiating from the waist to each inner hem point
    for (let i = 1; i < hem.length - 1; i++) {
      const hx = hem[i].x, hy = hem[i].y;
      const dx = hx - waistC.x, dy = hy - waistC.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len, ny = dx / len;
      const w = 7 + (i % 2) * 3;
      gd.fillPoints([
        { x: waistC.x + dx * 0.3, y: gy(waistC.y + dy * 0.3) },
        { x: hx - dx * 0.04 + nx * w, y: gy(hy - dy * 0.04 + ny * w) },
        { x: hx - dx * 0.04 - nx * w, y: gy(hy - dy * 0.04 - ny * w) },
      ], true);
    }
  }

  // neck + scoop + straps
  drawMass(gd, [
    { x: q.neck.x - 13, y: q.neck.y - 28 }, { x: q.neck.x + 13, y: q.neck.y - 28 },
    { x: q.neck.x + 15, y: q.neck.y + 16 }, { x: q.neck.x - 14, y: q.neck.y + 16 },
  ], SKIN.base, { ink: false,
    shadow: [{ x: q.neck.x - 13, y: q.neck.y - 28 }, { x: q.neck.x - 2, y: q.neck.y - 28 },
             { x: q.neck.x - 3, y: q.neck.y + 14 }, { x: q.neck.x - 14, y: q.neck.y + 14 }],
    shadowAlpha: 0.55 });
  const scoopL = lp(shoulder.back, shoulder.front, 0.3);
  const scoopR = lp(shoulder.back, shoulder.front, 0.7);
  const scoopMid = {
    x: (scoopL.x + scoopR.x) / 2 - up.x * 20, y: (scoopL.y + scoopR.y) / 2 - up.y * 20,
  };
  gd.fillStyle(SKIN.base, 1);
  gd.fillPoints(catmull([scoopL, scoopR, scoopMid], true, 5), true);
  inkChain(gd, [scoopL, scoopMid, scoopR], 4, 4, 0.8);
  inkChain(gd, [{ x: shoulder.back.x + 6, y: shoulder.back.y - 4 },
                { x: scoopL.x, y: scoopL.y }], 9, 9, 1, DRESS.base);
  inkChain(gd, [{ x: shoulder.front.x - 6, y: shoulder.front.y - 4 },
                { x: scoopR.x, y: scoopR.y }], 9, 9, 1, DRESS.base);

  // sash band
  const sashTopB = { x: waist.back.x + up.x * 14, y: waist.back.y + up.y * 14 };
  const sashTopF = { x: waist.front.x + up.x * 13, y: waist.front.y + up.y * 13 };
  const sashBotF = { x: waist.front.x - up.x * 16 + perp.x * 2, y: waist.front.y - up.y * 16 + perp.y * 2 };
  const sashBotB = { x: waist.back.x - up.x * 17 - perp.x * 2, y: waist.back.y - up.y * 17 - perp.y * 2 };
  const sashMidT = { x: (sashTopB.x + sashTopF.x) / 2 - up.x * 8, y: (sashTopB.y + sashTopF.y) / 2 - up.y * 8 };
  const sashMidB = { x: (sashBotB.x + sashBotF.x) / 2 - up.x * 8, y: (sashBotB.y + sashBotF.y) / 2 - up.y * 8 };
  const knot = { x: waist.back.x + perp.x * 4, y: waist.back.y + perp.y * 4 };

  // ribbon tails: tapered wavy cloth strips with notched tips
  const dirX = -0.35 - (lag / 40) * 0.85;
  const dirY = 1 - Math.min(0.78, (Math.abs(lag) / 40) * 0.78);
  const ribbon = (dx, dy, len, ph, col, w0, w1) => {
    const dm = Math.hypot(dx, dy) || 1;
    const d = { x: dx / dm, y: dy / dm };
    const n = { x: -d.y, y: d.x };
    const L = [], R = [];
    const N = 6;
    let tip = knot;
    for (let i = 0; i <= N; i++) {
      const s = i / N;
      const wob = Math.sin(t * (run ? 11 : 2.6) - s * 4.2 + ph) * (run ? 15 : 6) * s;
      const cx = knot.x + d.x * len * s + n.x * wob;
      const cy = knot.y + d.y * len * s + n.y * wob + s * s * (run ? 24 : 6);
      const w = w0 + (w1 - w0) * s;
      L.push({ x: cx + n.x * w, y: cy + n.y * w });
      R.push({ x: cx - n.x * w, y: cy - n.y * w });
      if (i === N) tip = { x: cx - d.x * 13, y: cy - d.y * 13 };
    }
    drawMass(gd, [...L, tip, ...R.reverse()], col, { inkW: 3.4, cx: knot.x });
  };
  const tailLen = run ? 128 : 92;
  ribbon(dirX - 0.12, dirY + 0.22, tailLen * 0.82, 1.7, SASH.deep, 6, 13);
  ribbon(dirX, dirY - 0.08, tailLen, 0, SASH.base, 6, 15);

  drawMass(gd, [sashTopB, sashMidT, sashTopF, sashBotF, sashMidB, sashBotB],
           SASH.base, { inkW: 4.2, cx: waistC.x,
             hi: [sashTopB, sashMidT, sashTopF,
                  { x: sashTopF.x - up.x * 9, y: sashTopF.y - up.y * 9 },
                  { x: sashMidT.x - up.x * 9, y: sashMidT.y - up.y * 9 },
                  { x: sashTopB.x - up.x * 9, y: sashTopB.y - up.y * 9 }], hiAlpha: 0.8 });

  // bow loops + knot
  const bob = Math.sin(t * (run ? 12 : 3)) * (run ? 4 : 1.5);
  drawMass(gd, [
    knot, { x: knot.x - 22, y: knot.y - 26 + bob },
    { x: knot.x - 44, y: knot.y - 16 + bob }, { x: knot.x - 40, y: knot.y + 2 + bob },
    { x: knot.x - 18, y: knot.y + 4 },
  ], SASH.base, { inkW: 3.4, cx: knot.x });
  drawMass(gd, [
    knot, { x: knot.x - 14, y: knot.y + 8 },
    { x: knot.x - 34, y: knot.y + 24 - bob }, { x: knot.x - 22, y: knot.y + 36 - bob },
    { x: knot.x - 2, y: knot.y + 20 },
  ], SASH.deep, { inkW: 3.4, cx: knot.x });
  gd.fillStyle(SASH.deep, 1); gd.fillCircle(knot.x, knot.y, 10);
  gd.lineStyle(3.2, INK, 0.85); gd.strokeCircle(knot.x, knot.y, 10);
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
    this.gDress = scene.add.graphics();
    this.gHead = scene.add.graphics();
    this.gNearArm = scene.add.graphics();
    this.body.add([this.gFarArm, this.gFarLeg, this.gHair, this.gNearLeg,
                   this.gDress, this.gHead, this.gNearArm]);
    this.pose = clonePose(POSES.idle);
    this.expr = "idle";
    this.prevVx = 0;
    this.hairLag = 0;
    // 3 separated back locks: root/belly/tip widths, spring tips
    this.locks = [0, 1].map((i) => ({
      x: -70 - i * 22, y: -300 + i * 26, vx: 0, vy: 0,
      len: 86 - i * 20, width: 28 - i * 7, phase: i * 1.31,
    }));
  }

  targetPose(input) {
    const { state, t, phaseTime, runPhase, vx, gasp } = input;
    let pose, expr = "idle";
    if (state === "run") {
      const cyc = ((runPhase % 1) + 1) % 1;
      const f = cyc * RUN_KEYS.length;
      const i = Math.floor(f) % RUN_KEYS.length;
      const j = (i + 1) % RUN_KEYS.length;
      pose = morphPose(RUN_KEYS[i], RUN_KEYS[j], smooth(f - Math.floor(f)));
      const speedK = Math.min(1, Math.abs(vx) / 362);
      if (speedK < 0.85) pose = morphPose(POSES.idle, pose, 0.45 + 0.55 * speedK);
      expr = gasp ? "gasp" : "run";
    } else if (state === "jump") {
      if (input.crouch) pose = clonePose(POSES.jumpCrouch);
      else {
        // rise -> apex -> fall by vertical velocity
        const k = Math.max(0, Math.min(1, 0.5 - (input.vy || 0) / 1500));
        pose = morphPose(POSES.jumpRise, POSES.jumpFall, smooth(k));
      }
      expr = (input.vy || 0) > 120 ? "gasp" : "run";
    } else if (state === "swim") {
      pose = clonePose(POSES.swim);
      const st = t * 6.4;
      // freestyle stroke: near arm circles, far arm half a cycle behind
      pose.elN = { x: 92 + Math.cos(st) * 52, y: -104 + Math.sin(st) * 46 };
      pose.wrN = { x: 128 + Math.cos(st - 0.7) * 78, y: -92 + Math.sin(st - 0.7) * 58 };
      pose.handN = st * 0.2;
      pose.elF = { x: 70 + Math.cos(st + Math.PI) * 44, y: -84 + Math.sin(st + Math.PI) * 38 };
      pose.wrF = { x: 104 + Math.cos(st + Math.PI - 0.7) * 66, y: -72 + Math.sin(st + Math.PI - 0.7) * 48 };
      // flutter kick
      const kk = Math.sin(t * 13);
      pose.kneeN.y += kk * 17; pose.ankN.y += kk * 30;
      pose.kneeF.y -= kk * 17; pose.ankF.y -= kk * 30;
      pose.chest.y += Math.sin(st) * 4;
      pose.head.y += Math.sin(st) * 4.5;
      pose.pelvis.y += Math.sin(st * 0.5) * 3;
      expr = gasp ? "gasp" : "run";
    } else if (state === "crouch") {
      pose = clonePose(POSES.crouch);
      const br = Math.sin(t * 3.4);
      pose.chest.y += br * 2;
      pose.head.y += br * 2.4;
      pose.headAng += Math.sin(t * 1.7) * 0.03;
      expr = gasp ? "gasp" : "idle";
    } else if (state === "skid") {
      pose = clonePose(POSES.skid);
      const w = Math.sin(t * 16);
      pose.wrN = { x: pose.wrN.x + w * 16, y: pose.wrN.y + Math.cos(t * 16) * 10 };
      pose.wrF = { x: pose.wrF.x - w * 14, y: pose.wrF.y - Math.cos(t * 16) * 8 };
      expr = "gasp";
    } else if (state === "hit") {
      if (phaseTime < 0.16) pose = clonePose(POSES.hitSquash);
      else {
        const k = Math.min(1, (phaseTime - 0.16) / 0.55);
        pose = morphPose(POSES.hitSquash, POSES.hitFall, 1 - Math.pow(1 - k, 3));
      }
      expr = "hit";
    } else if (state === "win") {
      const jump = Math.abs(Math.sin(phaseTime * 5.2));
      pose = morphPose(POSES.winCrouch, POSES.winJump, smooth(jump));
      const wave = Math.sin(phaseTime * 10.4);
      pose.wrN.x += wave * 14; pose.wrF.x -= wave * 14;
      expr = "win";
    } else {
      pose = clonePose(POSES.idle);
      const br = Math.sin(t * 2.1);
      pose.chest.y += br * 2.2;
      pose.head.y += br * 2.6;
      pose.head.x += Math.sin(t * 0.9) * 3;
      pose.headAng += Math.sin(t * 0.9) * 0.045;
      pose.wrF.y += Math.sin(t * 3.1) * 3;
      expr = gasp ? "gasp" : "idle";
    }
    this.expr = expr;
    return pose;
  }

  update(input, dt) {
    const { state, t, vx, dir: facing } = input;
    const target = this.targetPose(input);
    // longer legs: upper body rises, ankles stay planted (hit/fall exempt)
    const lift = state === "hit" || state === "jump" || state === "crouch" || state === "swim" ? 0 : state === "skid" ? 10 : 15;
    if (lift) {
      for (const k of ["pelvis","chest","neck","head","shN","elN","wrN","shF","elF","wrF","hipN","hipF"])
        target[k] = { x: target[k].x, y: target[k].y - lift };
      target.kneeN = { x: target.kneeN.x, y: target.kneeN.y - lift * 0.45 };
      target.kneeF = { x: target.kneeF.x, y: target.kneeF.y - lift * 0.45 };
      target.hem = target.hem.map((p) => ({ x: p.x, y: p.y - lift * 0.82 }));
    }
    const accel = (vx - this.prevVx) / Math.max(dt, 0.001);
    this.prevVx = vx;
    this.hairLag += ((accel * 0.00022) - this.hairLag) * Math.min(1, dt * 6);

    const rate = state === "run" || state === "jump" ? 34 : state === "hit" || state === "crouch" ? 26 : 20;
    const a = 1 - Math.exp(-rate * dt);
    this.pose = morphPose(this.pose, target, a);
    const q = this.pose;

    this.root.y = this.groundY - (input.yOff || 0);
    this.body.setScale(SCALE * facing, SCALE);
    this.body.y = 0;

    const speedK = Math.min(1, Math.abs(vx) / 362);

    // ---- far arm + leg (darker, slightly thinner = depth) ----
    // Fallen only: far arm flops past the head onto the hair pool, so it
    // draws after hair (else the grounded arm is fully occluded).
    const drawFarArm = () => {
      this.gFarArm.clear();
      drawLimb(this.gFarArm, armStations(q.shF, q.elF, q.wrF, 0.92), SKIN_FAR, { inkW: 4.8 });
      drawHand(this.gFarArm, q.wrF, q.handF, SKIN_FAR, 0.92, q.fistF);
    };
    const fallen = state === "hit" && input.phaseTime > 0.4;
    if (fallen !== this.farArmLate) {
      this.farArmLate = fallen;
      this.body.moveTo(this.gFarArm, fallen ? 3 : 0);
    }
    if (!fallen) drawFarArm();

    this.gFarLeg.clear();
    drawLimb(this.gFarLeg, legStations(q.hipF, q.kneeF, q.ankF, 0.94), SKIN_FAR, { inkW: 5 });
    drawFoot(this.gFarLeg, q.ankF, q.footF, SKIN_FAR, 0.94);

    this.gHair.clear();
    drawHairMass(this.gHair, q, state, t, speedK, this.hairLag, input.phaseTime);
    if (fallen) drawFarArm();

    // ---- near leg ----
    this.gNearLeg.clear();
    drawLimb(this.gNearLeg, legStations(q.hipN, q.kneeN, q.ankN, 1), SKIN, { inkW: 5.4 });
    drawFoot(this.gNearLeg, q.ankN, q.footN, SKIN, 1);

    this.gDress.clear();
    drawDress(this.gDress, q, state, t);

    // ---- head ----
    this.gHead.clear();
    drawHead(this.gHead, q.head, q.headAng, this.expr, 1);

    // ---- near arm over dress; deltoid teardrop wraps the shoulder joint
    // and the dress armhole curve cuts over it (no paper-jointed strip) ----
    this.gNearArm.clear();
    const delt = (sh, el, pal, k) => {
      const dirv = { x: el.x - sh.x, y: el.y - sh.y };
      const m = Math.hypot(dirv.x, dirv.y) || 1;
      const d = { x: dirv.x / m, y: dirv.y / m };
      const n = { x: d.y, y: -d.x };
      const P2 = (a, b) => ({ x: sh.x + (d.x * a + n.x * b) * k,
                              y: sh.y + (d.y * a + n.y * b) * k });
      drawMass(this.gNearArm, [
        P2(-16, -14), P2(6, -24), P2(34, -20), P2(52, -4), P2(40, 14),
        P2(8, 20), P2(-14, 10),
      ], pal.base, { inkW: 4.6 * k, cx: sh.x,
        shadow: [P2(-14, -12), P2(8, -22), P2(20, -8), P2(2, 4), P2(-12, 2)],
        shadowAlpha: 0.22 });
      // armhole curve over the deltoid root
      inkChain(this.gNearArm, [P2(-18, -16), P2(-2, 2), P2(-14, 18)],
               4.4 * k, 4.4 * k, 0.85);
    };
    drawLimb(this.gNearArm, armStations(q.shN, q.elN, q.wrN, 1), SKIN, { inkW: 5.2 });
    drawHand(this.gNearArm, q.wrN, q.handN, SKIN, 1, q.fistN);
  }
}
