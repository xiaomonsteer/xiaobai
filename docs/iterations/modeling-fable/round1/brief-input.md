You are a senior 2D character modeling / animation rigger. Your job: DIRECTLY EDIT the modeling data/code below so the code-drawn character approaches the attached reference images. Return ready-to-paste replacement code blocks, not prose advice.

ATTACHED IMAGES, in order:
1. Reference design sheet (TARGET): 6 poses of Xiaobai.
2. Reference run close-up (TARGET): sprint pose, hair/dress streaming.
3. Current model sheet (CURRENT, to be improved): idle/run contact/passing/push/skid/hit-fall/win + head/hand/foot close-ups. User verdict: still reads wooden/geometric/paper-jointed in places; modeling must change.

TARGET SPEC (from refs; ignore ref flaws: keep bolder ink than refs, stay ~5.7-6.0 heads not 6.5, keep dress tasteful, hair color stays dark plum-brown):
1. HAIR IS THE BIGGEST MASS: huge flowing volume, crown above skull, ~1.6x head width, to waist/hip, 3-5 overlapping tapered strand-clumps with S-silhouettes and pointed separated tips, bright highlight band following flow; in run streams horizontally behind body with wave undulation; skid surges forward; fall fans on ground. Current: straight vertical slab, hooked bottom.
2. FACE 3/4-PROFILE not frontal: small pointed chin, tiny nose bump on front contour, one big near eye + smaller far eye, mouth small near front edge, expressions idle/gasp/run/hit(X eyes+tongue)/win. Current: round frontal doll face.
3. DRESS IS CLOTH: fitted bodice, soft bust, narrow waist, red sash with LONG fluttering tails, skirt overlapping fold lobes, deep curved fold shadows, wavy scalloped hem that lifts/streams in run. Current: stiff A-line slab.
4. LEGS long/tapered: full thigh, smooth knee, calf belly, narrow ankle, elongated bare foot with toes. ARMS slim, real elbow, run pump ~90deg, fists chest/hip height.
5. POSES line of action: run torso pitched 25-30deg, head ahead of pelvis, push front thigh near horizontal + back leg extended toe-off; idle contrapposto hands clasped at chin looking up; skid lean back arms up/back; fall limp S-curve; win airborne arms up legs tucked asymmetric.
6. SHADING warm cel shadow back/under, rim front/top, hair highlight band, dress folds warm lavender-grey. Ink bold tapered, heavier back/lower.

CODE CONTEXT: Phaser 3 canvas, per-frame filled bezier contour masses (catmull-smoothed landmark polygons via drawMass), limb contours from stations, authored key poses morphed. Design units: ground y=0, crown y=-570, facing +x, SCALE 0.46 to game px. Helpers available in file scope: lerp, lp, smooth, catmull(pts,closed,seg), inkChain(g,pts,w0,w1,alpha,color), drawMass(g,pts,fill,{shadow,shadowAlpha,hi,hiAlpha,ink,inkW,cx}), drawLimb(g,stations,pal,{inkW}), along(a,b,t,side), palettes SKIN, SKIN_FAR, HAIR{base,dark,deep,hi,rim}, DRESS{base,shadow,deep,hi}, SASH{base,hi,deep}, INK. Pose object q fields: pelvis,chest,neck,head,headAng, shN,elN,wrN,handN,fistN, shF,elF,wrF,handF,fistF, hipN,kneeN,ankN,footN, hipF,kneeF,ankF,footF, hem[5] back->front, skirtLag. Graphics layers order: farArm, farLeg, nearLeg, dress, hair(over dress), head, nearArm.

RETURN FORMAT — exactly these labeled fenced js blocks, complete replacements, same signatures/fields, valid JS, no imports, no new dependencies:
- BLOCK legStations (function legStations(hip,knee,ankle,k=1))
- BLOCK armStations (function armStations(sh,el,wr,k=1))
- BLOCK drawHand (export function drawHand(g,wrist,angle,pal,k=1,fist=0))
- BLOCK drawFoot (export function drawFoot(g,ankle,angle,pal,k=1))
- BLOCK drawHead (function headOutline() + export function drawHead(g,center,angle,expr,k=1,hairPal=HAIR); expr in idle/gasp/run/hit/win; head local coords center origin ~84x100, you may change outline/feature layout)
- BLOCK POSES (const POSES = {...} keys idle,skid,hitSquash,hitFall,winCrouch,winJump, same fields)
- BLOCK RUN_KEYS (const RUN_KEYS = [6 keys contactN,passingN,pushN,contactF,passingF,pushF, same fields])
- BLOCK drawHairMass (NEW function drawHairMass(g,q,state,t,speedK,hairLag,phaseTime) replacing the inline hair section; must handle fallen fan, run streaming, skid surge, idle curtain; drawn on hair layer over dress, under head)
- BLOCK drawDress (NEW function drawDress(g,q,state,t) replacing inline dress section incl neck/scoop/sash/tails; drawn on dress layer under hair)
After blocks: CHANGES list, max 12 bullets, what each block does differently and why it closes gap to refs. No other prose. Keep total output focused; code quality over commentary. Double-check every coordinate sign (y negative up), hem order back->front, feet near y=0 in contact poses, head above neck, no NaN, all variables defined.

CURRENT CODE (js/rig.js, full file):
```js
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
    g.fillStyle(opts.shadow, opts.shadowAlpha ?? 0.5);
    g.fillPoints(catmull(opts.shadow, true, 4), true);
  }
  if (opts.hi) {
    g.fillStyle(opts.hi, opts.hiAlpha ?? 0.7);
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
    { p: hip, rf: 29 * k, rb: 29 * k },
    { p: along(hip, knee, 0.3, 3), rf: 30 * k, rb: 25 * k },
    { p: along(hip, knee, 0.62), rf: 23 * k, rb: 19 * k },
    { p: along(hip, knee, 0.88, 2), rf: 18 * k, rb: 14 * k },
    { p: knee, rf: 16 * k, rb: 13 * k },
    { p: along(knee, ankle, 0.3, -5), rf: 12 * k, rb: 21 * k },
    { p: along(knee, ankle, 0.62), rf: 9.5 * k, rb: 12 * k },
    { p: ankle, rf: 7.5 * k, rb: 8 * k },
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
  const curl = fist; // 0 open relaxed, 1 fist
  const fingerLen = lerp(30, 13, curl);
  const bend = lerp(4, 13, curl); // knuckle bend drops tips toward palm
  // far finger group (ring+pinky): shorter, knuckle slope, tapered
  drawMass(g, [
    P(6, -4), P(17, -9), P(17 + fingerLen * 0.62, -10),
    P(19 + fingerLen * 0.92, -6 + bend * 0.4), P(18 + fingerLen * 0.78, 0 + bend * 0.55),
    P(20, 4), P(8, 5),
  ], pal.base, { inkW: 4 * k, cx: wrist.x });
  // near finger group (index+middle): longer, two-segment bend
  drawMass(g, [
    P(8, 3), P(19, 2), P(19 + fingerLen * 0.66, 4),
    P(21 + fingerLen, 8 + bend * 0.45), P(19 + fingerLen * 0.82, 13 + bend * 0.6),
    P(11, 12),
  ], pal.base, { inkW: 4 * k, cx: wrist.x,
    shadow: [P(10, 11), P(17 + fingerLen * 0.7, 12), P(12, 7)], shadowAlpha: 0.4 });
  // wedge palm, longer than wide
  drawMass(g, [
    P(-8, -10), P(6, -13), P(22, -9), P(24, 4), P(15, 14), P(-2, 13), P(-10, 2),
  ], pal.base, { inkW: 4.4 * k, cx: wrist.x,
    shadow: [P(-6, -8), P(6, -11), P(9, -2), P(-1, 2)], shadowAlpha: 0.22 });
  // thumb from palm base at ~40 degrees, web notch
  drawMass(g, [
    P(0, 8), P(11, 14), P(21 - curl * 7, 21), P(24 - curl * 8, 26),
    P(15, 26), P(4, 17),
  ], pal.base, { inkW: 4 * k, cx: wrist.x });
  // knuckle creases
  inkChain(g, [P(16 + fingerLen * 0.55, -7), P(17 + fingerLen * 0.55, 1)], 2, 2, 0.45);
  inkChain(g, [P(17 + fingerLen * 0.5, 6), P(18 + fingerLen * 0.5, 12)], 2, 2, 0.45);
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
  // ankle at origin; sole ~30 below ankle when flat
  const pts = [
    P(-16, -14), P(-24, 2), P(-23, 18), P(-14, 28), // heel back -> heel pad
    P(2, 24), P(20, 22),                            // concave arch
    P(34, 27), P(46, 28),                           // ball
    P(58, 24), P(64, 16), P(62, 7),                 // short descending toe cluster
    P(48, 3), P(32, 0), P(14, -6), P(2, -13),       // instep slope to ankle front
  ];
  drawMass(g, pts, pal.base, { inkW: 4.6 * k, cx: ankle.x + 20,
    shadow: [P(-20, 6), P(-14, 27), P(6, 23), P(0, 8), P(-10, -2)], shadowAlpha: 0.25 });
  // toe separations + nails (short, descending)
  for (const [a, b] of [[44, 12], [53, 10], [59, 9]]) {
    inkChain(g, [P(a, b), P(a + 3, b + 11)], 2.2 * k, 2.2 * k, 0.5);
  }
  g.fillStyle(0xfff4e8, 0.9);
  g.fillEllipse(P(51, 9).x, P(51, 9).y, 8.5 * k, 5.2 * k);
  g.fillEllipse(P(59, 9).x, P(59, 9).y, 7 * k, 4.6 * k);
  // ankle bone hint
  inkChain(g, [P(-6, -4), P(-2, 3), P(3, 6)], 2.4 * k, 2 * k, 0.45);
}

// ---- Head: cranium + jaw wedge, 3/4 face, bangs locks, side lock, bow ----
// Local coords: center origin, head 84 wide x 100 tall, facing +x.
function headOutline() {
  return [
    { x: -6, y: -50 }, { x: 22, y: -46 }, { x: 38, y: -28 }, { x: 41, y: -4 },
    { x: 38, y: 16 }, { x: 28, y: 36 }, { x: 12, y: 47 }, { x: -4, y: 50 },
    { x: -20, y: 42 }, { x: -33, y: 26 }, { x: -40, y: 2 }, { x: -41, y: -24 },
    { x: -30, y: -43 },
  ];
}

export function drawHead(g, center, angle, expr, k = 1, hairPal = HAIR) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const T = (x, y) => ({
    x: center.x + (x * cos - y * sin) * k,
    y: center.y + (x * sin + y * cos) * k,
  });
  const TP = (pts) => pts.map((p) => T(p.x, p.y));

  // ear (back side)
  drawMass(g, TP([
    { x: -34, y: -2 }, { x: -44, y: 2 }, { x: -43, y: 16 }, { x: -34, y: 20 },
  ]), SKIN.base, { inkW: 3.6 * k, cx: center.x - 30 * k });
  inkChain(g, TP([{ x: -38, y: 5 }, { x: -35, y: 11 }, { x: -38, y: 15 }]), 2.2 * k, 2 * k, 0.5);

  // face mass
  const face = TP(headOutline());
  drawMass(g, face, SKIN.base, { inkW: 4.6 * k, cx: center.x,
    shadow: TP([{ x: -40, y: -20 }, { x: -38, y: 10 }, { x: -24, y: 38 },
                { x: -14, y: 30 }, { x: -22, y: 2 }, { x: -24, y: -26 }]),
    shadowAlpha: 0.42,
    hi: TP([{ x: 14, y: -34 }, { x: 34, y: -18 }, { x: 35, y: 8 },
            { x: 24, y: 2 }, { x: 22, y: -22 }]), hiAlpha: 0.55 });

  // blush cheeks
  g.fillStyle(0xf6a58e, 0.38);
  const bl1 = T(26, 24), bl2 = T(-20, 26);
  g.fillEllipse(bl1.x, bl1.y, 17 * k, 8 * k);
  g.fillEllipse(bl2.x, bl2.y, 13 * k, 7 * k);

  const eye = (cx, cy, s, lookX, lookY, wide = 1) => {
    // almond white
    drawMass(g, TP([
      { x: cx - 13 * s, y: cy }, { x: cx - 6 * s, y: cy - 10 * s * wide },
      { x: cx + 7 * s, y: cy - 10 * s * wide }, { x: cx + 14 * s, y: cy - 1 * s },
      { x: cx + 6 * s, y: cy + 8 * s }, { x: cx - 7 * s, y: cy + 8 * s },
    ]), 0xfffdf8, { ink: false });
    const iris = T(cx + lookX, cy + lookY);
    g.fillStyle(0x5a3421, 1); g.fillCircle(iris.x, iris.y, 7.4 * s * k);
    g.fillStyle(0x241118, 1); g.fillCircle(iris.x, iris.y, 3.9 * s * k);
    const hl = T(cx + lookX - 2.6 * s, cy + lookY - 3 * s);
    g.fillStyle(0xffffff, 1); g.fillCircle(hl.x, hl.y, 2.1 * s * k);
    const hl2 = T(cx + lookX + 3 * s, cy + lookY + 2.6 * s);
    g.fillStyle(0xffe9c9, 1); g.fillCircle(hl2.x, hl2.y, 1.3 * s * k);
    // thick tapered upper lash with outer flick
    inkChain(g, TP([
      { x: cx - 14 * s, y: cy + 1 * s }, { x: cx - 7 * s, y: cy - 11 * s * wide },
      { x: cx + 7 * s, y: cy - 11.5 * s * wide }, { x: cx + 15 * s, y: cy - 3 * s },
      { x: cx + 19 * s, y: cy - 8 * s },
    ]), 3 * k, 5.2 * k, 0.95);
    // lower lid line
    inkChain(g, TP([
      { x: cx - 9 * s, y: cy + 8 * s }, { x: cx, y: cy + 11 * s },
      { x: cx + 10 * s, y: cy + 6 * s },
    ]), 1.8 * k, 1.8 * k, 0.55, 0xc97e56);
  };
  const brow = (x0, y0, x1, y1, x2, y2) =>
    inkChain(g, TP([{ x: x0, y: y0 }, { x: x1, y: y1 }, { x: x2, y: y2 }]),
             3.4 * k, 4.6 * k, 0.9);

  if (expr === "hit") {
    inkChain(g, TP([{ x: -24, y: -6 }, { x: -2, y: 14 }]), 5 * k, 5 * k, 0.95);
    inkChain(g, TP([{ x: -2, y: -6 }, { x: -24, y: 14 }]), 5 * k, 5 * k, 0.95);
    inkChain(g, TP([{ x: 10, y: -8 }, { x: 34, y: 14 }]), 5.4 * k, 5.4 * k, 0.95);
    inkChain(g, TP([{ x: 34, y: -8 }, { x: 10, y: 14 }]), 5.4 * k, 5.4 * k, 0.95);
    brow(-26, -18, -14, -23, -2, -19);
    brow(8, -20, 22, -25, 36, -20);
  } else if (expr === "win") {
    inkChain(g, TP([{ x: -25, y: 6 }, { x: -13, y: -6 }, { x: -1, y: 6 }]), 4.6 * k, 4.6 * k, 0.95);
    inkChain(g, TP([{ x: 9, y: 5 }, { x: 22, y: -8 }, { x: 35, y: 5 }]), 5 * k, 5 * k, 0.95);
    brow(-26, -16, -14, -22, -2, -17);
    brow(8, -18, 22, -24, 36, -18);
  } else {
    const look = expr === "idle" ? { x: 2, y: -4.5 }
      : expr === "gasp" ? { x: 2, y: -5 } : { x: 4, y: -0.5 };
    const wide = expr === "gasp" ? 1.22 : 1;
    eye(-13, 3, 0.88, look.x, look.y, wide);
    eye(22, 1, 1.02, look.x, look.y, wide);
    if (expr === "run") {
      brow(-26, -12, -13, -17, 0, -14);
      brow(8, -15, 22, -19, 36, -13);
    } else {
      brow(-26, -16, -13, -22, 0, -18);
      brow(8, -19, 22, -25, 36, -19);
    }
  }
  // nose: small hook, front of center
  inkChain(g, TP([{ x: 17, y: 10 }, { x: 21, y: 18 }, { x: 18, y: 23 }, { x: 13, y: 22 }]),
           2.4 * k, 2.2 * k, 0.75, 0xc97e56);

  // mouths (front teeth near normal size)
  if (expr === "idle") {
    drawMass(g, TP([{ x: 6, y: 33 }, { x: 13, y: 30 }, { x: 18, y: 34 },
                    { x: 14, y: 41 }, { x: 8, y: 40 }]), 0x8a3b34,
             { inkW: 2.6 * k, cx: center.x });
    g.fillStyle(0xffffff, 1);
    g.fillPoints(catmull(TP([{ x: 8, y: 33 }, { x: 16, y: 33 }, { x: 14, y: 37 }, { x: 9, y: 37 }]), true, 3), true);
  } else if (expr === "gasp") {
    drawMass(g, TP([{ x: 4, y: 31 }, { x: 12, y: 27 }, { x: 20, y: 31 },
                    { x: 19, y: 42 }, { x: 11, y: 46 }, { x: 5, y: 41 }]), 0x7c2f2c,
             { inkW: 2.8 * k, cx: center.x });
    g.fillStyle(0xe2707a, 1);
    const tg = T(12, 41); g.fillEllipse(tg.x, tg.y, 13 * k, 8 * k);
  } else if (expr === "hit") {
    drawMass(g, TP([{ x: -2, y: 32 }, { x: 12, y: 28 }, { x: 24, y: 32 },
                    { x: 20, y: 44 }, { x: 8, y: 47 }, { x: 0, y: 42 }]), 0x8a3b34,
             { inkW: 2.8 * k, cx: center.x });
    // tongue lolling out
    drawMass(g, TP([{ x: 6, y: 42 }, { x: 16, y: 42 }, { x: 17, y: 58 },
                    { x: 11, y: 64 }, { x: 5, y: 57 }]), 0xe2707a,
             { inkW: 3 * k, cx: center.x });
    inkChain(g, TP([{ x: 11, y: 47 }, { x: 11, y: 59 }]), 2 * k, 2 * k, 0.6, 0xc24e5c);
  } else { // run grit / win grin
    drawMass(g, TP([{ x: -3, y: 30 }, { x: 12, y: 36 }, { x: 27, y: 28 },
                    { x: 24, y: 40 }, { x: 10, y: 45 }, { x: 0, y: 40 }]), 0x8a3b34,
             { inkW: 2.8 * k, cx: center.x });
    g.fillStyle(0xffffff, 1);
    g.fillPoints(catmull(TP([{ x: 1, y: 32 }, { x: 12, y: 37 }, { x: 24, y: 31 },
                             { x: 22, y: 37 }, { x: 11, y: 41 }, { x: 3, y: 37 }]), true, 3), true);
    inkChain(g, TP([{ x: 8, y: 35 }, { x: 8, y: 40 }]), 1.6 * k, 1.6 * k, 0.6, 0xd8c8b8);
    inkChain(g, TP([{ x: 16, y: 35 }, { x: 16, y: 40 }]), 1.6 * k, 1.6 * k, 0.6, 0xd8c8b8);
    if (expr === "win") {
      g.fillStyle(0xe2707a, 1);
      const tg = T(12, 41); g.fillEllipse(tg.x, tg.y, 16 * k, 8 * k);
    }
  }

  // ---- hair: crown mass + bangs locks + side lock (back locks drawn by rig)
  drawMass(g, TP([
    { x: -44, y: 6 }, { x: -46, y: -26 }, { x: -34, y: -48 }, { x: -8, y: -58 },
    { x: 22, y: -55 }, { x: 42, y: -40 }, { x: 47, y: -14 }, { x: 42, y: 4 },
    { x: 34, y: -16 }, { x: 26, y: -30 }, { x: 30, y: -12 }, { x: 18, y: -26 },
    { x: 8, y: -34 }, { x: 10, y: -16 }, { x: -2, y: -28 }, { x: -14, y: -32 },
    { x: -12, y: -14 }, { x: -26, y: -24 }, { x: -34, y: -10 },
  ]), hairPal.base, { inkW: 4.8 * k, cx: center.x,
    shadow: TP([{ x: -44, y: -20 }, { x: -34, y: -46 }, { x: -12, y: -54 },
                { x: -20, y: -34 }, { x: -30, y: -16 }]), shadowAlpha: 0.55,
    hi: TP([{ x: -16, y: -50 }, { x: 14, y: -52 }, { x: 30, y: -42 },
            { x: 8, y: -42 }, { x: -12, y: -42 }]), hiAlpha: 0.5 });
  // side lock in front of ear, tapered, separated tip
  drawMass(g, TP([
    { x: -40, y: -16 }, { x: -28, y: -20 }, { x: -26, y: 8 }, { x: -30, y: 38 },
    { x: -38, y: 58 }, { x: -44, y: 34 }, { x: -45, y: 4 },
  ]), hairPal.base, { inkW: 4.2 * k, cx: center.x - 30 * k,
    hi: TP([{ x: -38, y: -10 }, { x: -32, y: -12 }, { x: -33, y: 26 }, { x: -38, y: 40 }]),
    hiAlpha: 0.45 });
  // front wispy lock at temple
  drawMass(g, TP([
    { x: 40, y: -22 }, { x: 47, y: -8 }, { x: 44, y: 22 }, { x: 38, y: 40 },
    { x: 36, y: 12 }, { x: 37, y: -12 },
  ]), hairPal.dark, { inkW: 3.8 * k, cx: center.x + 30 * k });
  // bow on crown
  drawMass(g, TP([{ x: 2, y: -56 }, { x: -26, y: -70 }, { x: -30, y: -52 }, { x: -8, y: -46 }]),
           SASH.base, { inkW: 3.6 * k, cx: center.x });
  drawMass(g, TP([{ x: 6, y: -56 }, { x: 34, y: -72 }, { x: 38, y: -54 }, { x: 14, y: -46 }]),
           SASH.base, { inkW: 3.6 * k, cx: center.x });
  const knot = T(4, -55);
  g.fillStyle(SASH.deep, 1); g.fillCircle(knot.x, knot.y, 8.5 * k);
  g.lineStyle(3 * k, INK, 0.85); g.strokeCircle(knot.x, knot.y, 8.5 * k);
}

// ---- Authored key poses -------------------------------------------------
// Joint landmarks in design units (ground 0). hem = 5 dress hem points
// back->front. handAng/footAng in rad (0=+x flat, + = toe/fingers down).
const P = (x, y) => ({ x, y });
const POSES = {
  idle: {
    pelvis: P(-4, -282), chest: P(4, -398), neck: P(9, -442), head: P(16, -494), headAng: -0.04,
    shN: P(34, -426), elN: P(64, -356), wrN: P(36, -318), handN: 2.6, fistN: 0.3,
    shF: P(-24, -436), elF: P(-44, -354), wrF: P(-36, -280), handF: 1.35, fistF: 0.15,
    hipN: P(12, -290), kneeN: P(17, -154), ankN: P(13, -30), footN: 0,
    hipF: P(-18, -272), kneeF: P(-8, -156), ankF: P(6, -36), footF: 0.42,
    hem: [P(-74, -222), P(-38, -208), P(2, -204), P(42, -210), P(76, -228)],
    skirtLag: 0,
  },
  skid: {
    pelvis: P(-6, -276), chest: P(-42, -388), neck: P(-54, -432), head: P(-56, -486), headAng: -0.38,
    shN: P(-20, -426), elN: P(-82, -482), wrN: P(-118, -552), handN: -1.9, fistN: 0.2,
    shF: P(-64, -422), elF: P(-118, -384), wrF: P(-146, -306), handF: 2.0, fistF: 0.2,
    hipN: P(8, -280), kneeN: P(56, -164), ankN: P(92, -32), footN: -0.28,
    hipF: P(-20, -272), kneeF: P(-66, -186), ankF: P(-118, -96), footF: 0.85,
    hem: [P(-96, -206), P(-56, -196), P(-10, -194), P(38, -202), P(84, -220)],
    skirtLag: -30,
  },
  hitSquash: {
    pelvis: P(0, -238), chest: P(30, -330), neck: P(46, -368), head: P(62, -408), headAng: 0.5,
    shN: P(52, -360), elN: P(96, -420), wrN: P(128, -492), handN: -1.1, fistN: 0.4,
    shF: P(14, -356), elF: P(-44, -408), wrF: P(-86, -470), handF: -1.9, fistF: 0.4,
    hipN: P(14, -242), kneeN: P(52, -140), ankN: P(30, -30), footN: 0.1,
    hipF: P(-14, -240), kneeF: P(-40, -146), ankF: P(-58, -34), footF: -0.15,
    hem: [P(-88, -176), P(-44, -162), P(4, -158), P(52, -164), P(94, -184)],
    skirtLag: 0,
  },
  hitFall: {
    pelvis: P(-30, -58), chest: P(-122, -74), neck: P(-168, -80), head: P(-218, -76), headAng: -1.18,
    shN: P(-146, -98), elN: P(-188, -156), wrN: P(-226, -204), handN: -2.2, fistN: 0.2,
    shF: P(-136, -52), elF: P(-88, -104), wrF: P(-46, -142), handF: -0.8, fistF: 0.2,
    hipN: P(-18, -54), kneeN: P(38, -128), ankN: P(66, -34), footN: 0.15,
    hipF: P(-44, -44), kneeF: P(14, -36), ankF: P(88, -70), footF: 0.9,
    hem: [P(-116, -30), P(-76, -12), P(-24, -26), P(22, -96), P(56, -70)],
    skirtLag: 18,
  },
  winCrouch: {
    pelvis: P(0, -252), chest: P(10, -362), neck: P(16, -404), head: P(22, -456), headAng: -0.16,
    shN: P(34, -394), elN: P(66, -330), wrN: P(52, -262), handN: 1.2, fistN: 0.5,
    shF: P(-20, -392), elF: P(-52, -332), wrF: P(-40, -266), handF: 1.8, fistF: 0.5,
    hipN: P(14, -256), kneeN: P(44, -148), ankN: P(24, -30), footN: 0,
    hipF: P(-14, -254), kneeF: P(-36, -150), ankF: P(-30, -32), footF: 0.1,
    hem: [P(-82, -190), P(-42, -178), P(2, -174), P(46, -180), P(86, -196)],
    skirtLag: 0,
  },
  winJump: {
    pelvis: P(0, -336), chest: P(-4, -452), neck: P(-2, -496), head: P(2, -548), headAng: -0.14,
    shN: P(26, -488), elN: P(60, -566), wrN: P(70, -648), handN: -1.35, fistN: 0.1,
    shF: P(-30, -486), elF: P(-74, -544), wrF: P(-58, -618), handF: -1.15, fistF: 0.1,
    hipN: P(14, -340), kneeN: P(52, -248), ankN: P(16, -168), footN: 0.85,
    hipF: P(-14, -338), kneeF: P(-44, -262), ankF: P(-78, -196), footF: 1.05,
    hem: [P(-88, -262), P(-46, -246), P(0, -240), P(48, -248), P(90, -268)],
    skirtLag: 0,
  },
};
// 6-key run cycle: contactN, passingN, pushN/flight, contactF, passingF, pushF
const RUN_KEYS = [
  { // contact: near heel plants just ahead of pelvis, torso pitched 16deg
    pelvis: P(0, -268), chest: P(46, -386), neck: P(60, -430), head: P(70, -482), headAng: 0.08,
    shN: P(70, -422), elN: P(6, -348), wrN: P(30, -276), handN: 0.9, fistN: 0.9,
    shF: P(24, -420), elF: P(72, -366), wrF: P(108, -408), handF: -0.6, fistF: 0.9,
    hipN: P(12, -272), kneeN: P(66, -168), ankN: P(74, -34), footN: -0.2,
    hipF: P(-12, -266), kneeF: P(-58, -196), ankF: P(-112, -122), footF: 0.95,
    hem: [P(-92, -208), P(-50, -194), P(-2, -188), P(46, -196), P(86, -214)],
    skirtLag: 30,
  },
  { // passing: support foot under pelvis, knee flexed, swing knee drives fwd
    pelvis: P(2, -262), chest: P(48, -380), neck: P(62, -424), head: P(72, -476), headAng: 0.09,
    shN: P(72, -416), elN: P(30, -338), wrN: P(64, -278), handN: 0.6, fistN: 0.9,
    shF: P(26, -414), elF: P(58, -352), wrF: P(96, -330), handF: -0.3, fistF: 0.9,
    hipN: P(14, -266), kneeN: P(34, -148), ankN: P(10, -30), footN: 0.05,
    hipF: P(-10, -260), kneeF: P(62, -210), ankF: P(8, -132), footF: 0.7,
    hem: [P(-88, -202), P(-46, -188), P(0, -182), P(48, -190), P(88, -208)],
    skirtLag: 34,
  },
  { // push/flight: toe-off extended, front thigh near horizontal, highest
    pelvis: P(4, -290), chest: P(52, -406), neck: P(66, -450), head: P(76, -502), headAng: 0.07,
    shN: P(76, -442), elN: P(96, -368), wrN: P(134, -352), handN: -0.4, fistN: 0.9,
    shF: P(30, -440), elF: P(-16, -364), wrF: P(12, -294), handF: 0.95, fistF: 0.9,
    hipN: P(16, -294), kneeN: P(-28, -192), ankN: P(-74, -44), footN: 1.05,
    hipF: P(-8, -288), kneeF: P(78, -250), ankF: P(44, -148), footF: 0.5,
    hem: [P(-96, -224), P(-52, -208), P(-2, -200), P(50, -208), P(92, -228)],
    skirtLag: 40,
  },
  { // contact far
    pelvis: P(0, -268), chest: P(46, -386), neck: P(60, -430), head: P(70, -482), headAng: 0.08,
    shN: P(70, -422), elN: P(118, -366), wrN: P(152, -410), handN: -0.65, fistN: 0.9,
    shF: P(24, -420), elF: P(-36, -346), wrF: P(-2, -278), handF: 0.9, fistF: 0.9,
    hipN: P(12, -266), kneeN: P(-46, -198), ankN: P(-100, -124), footN: 0.95,
    hipF: P(-12, -272), kneeF: P(54, -170), ankF: P(62, -34), footF: -0.2,
    hem: [P(-92, -208), P(-50, -194), P(-2, -188), P(46, -196), P(86, -214)],
    skirtLag: 30,
  },
  { // passing far support
    pelvis: P(2, -262), chest: P(48, -380), neck: P(62, -424), head: P(72, -476), headAng: 0.09,
    shN: P(72, -416), elN: P(102, -352), wrN: P(140, -332), handN: -0.3, fistN: 0.9,
    shF: P(26, -414), elF: P(-16, -338), wrF: P(22, -280), handF: 0.65, fistF: 0.9,
    hipN: P(14, -260), kneeN: P(74, -212), ankN: P(22, -134), footN: 0.7,
    hipF: P(-10, -266), kneeF: P(22, -148), ankF: P(-2, -30), footF: 0.05,
    hem: [P(-88, -202), P(-46, -188), P(0, -182), P(48, -190), P(88, -208)],
    skirtLag: 34,
  },
  { // push far / flight
    pelvis: P(4, -290), chest: P(52, -406), neck: P(66, -450), head: P(76, -502), headAng: 0.07,
    shN: P(76, -442), elN: P(28, -364), wrN: P(58, -296), handN: 0.95, fistN: 0.9,
    shF: P(30, -440), elF: P(52, -366), wrF: P(92, -350), handF: -0.4, fistF: 0.9,
    hipN: P(16, -288), kneeN: P(90, -252), ankN: P(58, -150), footN: 0.5,
    hipF: P(-8, -294), kneeF: P(-40, -194), ankF: P(-86, -46), footF: 1.05,
    hem: [P(-96, -224), P(-52, -208), P(-2, -200), P(50, -208), P(92, -228)],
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
    this.body.add([this.gFarArm, this.gFarLeg, this.gNearLeg,
                   this.gDress, this.gHair, this.gHead, this.gNearArm]);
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
    const accel = (vx - this.prevVx) / Math.max(dt, 0.001);
    this.prevVx = vx;
    this.hairLag += ((accel * 0.00022) - this.hairLag) * Math.min(1, dt * 6);

    const rate = state === "run" ? 34 : state === "hit" ? 26 : 20;
    const a = 1 - Math.exp(-rate * dt);
    this.pose = morphPose(this.pose, target, a);
    const q = this.pose;

    this.root.y = this.groundY;
    this.body.setScale(SCALE * facing, SCALE);
    this.body.y = 0;

    const speedK = Math.min(1, Math.abs(vx) / 362);

    // ---- far arm + leg (darker, slightly thinner = depth) ----
    this.gFarArm.clear();
    drawLimb(this.gFarArm, armStations(q.shF, q.elF, q.wrF, 0.92), SKIN_FAR, { inkW: 4.8 });
    drawHand(this.gFarArm, q.wrF, q.handF, SKIN_FAR, 0.92, q.fistF);

    this.gFarLeg.clear();
    drawLimb(this.gFarLeg, legStations(q.hipF, q.kneeF, q.ankF, 0.94), SKIN_FAR, { inkW: 5 });
    drawFoot(this.gFarLeg, q.ankF, q.footF, SKIN_FAR, 0.94);

    // ---- hair: broad back curtain (crown -> hip) + 2 subordinate locks.
    // Round-2 critique: 3 equal locks read as tentacles/cape. Now one mass,
    // sections separate only in the lower third, blunt tapered ends, hair
    // ends at hip level, belly lags but roots stay attached to the skull.
    const g = this.gHair;
    g.clear();
    const fallen = state === "hit" && input.phaseTime > 0.4;
    const surge = state === "skid" ? 56 : 0; // hair surges forward on skid
    const sway = -speedK * 34 - this.hairLag * 110 + surge +
                 Math.sin(t * 2.4) * 5;
    if (fallen) {
      // hair splays in a fan of 3 masses on the ground behind her head
      for (let i = 0; i < 3; i++) {
        const tipX = q.head.x - 118 - i * 30;
        const tipY = -12 - i * 22;
        drawMass(g, [
          { x: q.head.x - 26, y: q.head.y - 30 + i * 16 },
          { x: (q.head.x + tipX) / 2 - 8, y: tipY - 22 },
          { x: tipX, y: tipY },
          { x: tipX + 26, y: tipY + 13 },
          { x: (q.head.x + tipX) / 2 + 6, y: tipY + 16 },
          { x: q.head.x - 18, y: q.head.y + 8 + i * 10 },
        ], i % 2 ? HAIR.dark : HAIR.base, { inkW: 4.4, cx: q.head.x - 60 });
      }
    } else {
      const crown = { x: q.head.x - 14, y: q.head.y - 52 };
      const nape = { x: q.head.x - 40, y: q.head.y + 34 };
      const hipBack = { x: q.pelvis.x - 26 + sway, y: q.pelvis.y - 34 };
      const curtain = [
        crown,
        { x: q.head.x - 46, y: q.head.y - 30 },
        { x: q.head.x - 56 + sway * 0.25, y: q.head.y + 52 },
        { x: q.chest.x - 48 + sway * 0.6, y: (q.chest.y + q.pelvis.y) / 2 },
        { x: hipBack.x - 8, y: hipBack.y - 38 },
        { x: hipBack.x - 2, y: hipBack.y + 22 },          // lobe 1 soft point
        { x: hipBack.x + 24, y: hipBack.y - 6 },          // notch
        { x: hipBack.x + 44, y: hipBack.y + 30 },         // lobe 2 longest
        { x: hipBack.x + 66, y: hipBack.y - 10 },         // notch
        { x: q.pelvis.x - 6 + sway * 0.8, y: q.pelvis.y + 2 },
        { x: q.chest.x - 30 + sway * 0.4, y: (q.chest.y + q.pelvis.y) / 2 + 6 },
        nape,
        { x: q.head.x - 30, y: q.head.y - 34 },
      ];
      drawMass(g, curtain, HAIR.base, { inkW: 5, cx: q.head.x - 24,
        shadow: [
          { x: q.head.x - 46, y: q.head.y - 30 },
          { x: q.head.x - 56 + sway * 0.25, y: q.head.y + 52 },
          { x: q.chest.x - 50 + sway * 0.6, y: (q.chest.y + q.pelvis.y) / 2 },
          { x: hipBack.x - 10, y: hipBack.y - 36 },
          { x: hipBack.x + 16, y: hipBack.y - 16 },
          { x: q.chest.x - 44 + sway * 0.5, y: (q.chest.y + q.pelvis.y) / 2 },
          { x: q.head.x - 34, y: q.head.y + 20 },
        ], shadowAlpha: 0.5 });
      // single highlight arc band (no parallel stripes)
      inkChain(g, [
        { x: q.head.x - 34, y: q.head.y - 38 },
        { x: q.head.x - 44 + sway * 0.3, y: q.head.y + 40 },
        { x: q.chest.x - 46 + sway * 0.6, y: (q.chest.y + q.pelvis.y) / 2 },
        { x: hipBack.x + 4, y: hipBack.y - 22 },
      ], 7, 4, 0.42, 0xa9746a);
    }

    // ---- near leg ----
    this.gNearLeg.clear();
    drawLimb(this.gNearLeg, legStations(q.hipN, q.kneeN, q.ankN, 1), SKIN, { inkW: 5.4 });
    drawFoot(this.gNearLeg, q.ankN, q.footN, SKIN, 1);

    // ---- dress draped over torso mass ----
    const gd = this.gDress;
    gd.clear();
    // spine axis pelvis->neck; front perpendicular
    const axis = { x: q.neck.x - q.pelvis.x, y: q.neck.y - q.pelvis.y };
    const am = Math.hypot(axis.x, axis.y) || 1;
    const perp = { x: -axis.y / am, y: axis.x / am }; // front side (+x upright)
    const at = (center, frontW, backW) => ({
      front: { x: center.x + perp.x * frontW, y: center.y + perp.y * frontW },
      back: { x: center.x - perp.x * backW, y: center.y - perp.y * backW },
    });
    const waistC = lp(q.pelvis, q.chest, 0.42);
    const bustC = lp(q.chest, q.neck, 0.28);
    const shoulderC = lp(q.chest, q.neck, 0.72);
    const hip = at(q.pelvis, 50, 54);
    const waist = at(waistC, 32, 34);
    const bust = at(bustC, 48, 42);
    const shoulder = at(shoulderC, 40, 42);
    // hem with cloth wave + lag (secondary motion)
    const hemDip = [11, -8, 14, -10, 8]; // unequal lobe heights, never an arc
    const hem = q.hem.map((p, i) => ({
      x: q.pelvis.x + (p.x - q.pelvis.x) * 0.88 -
         q.skirtLag * (0.25 + 0.75 * Math.abs(i - 2) / 2) * 0.55,
      y: p.y + hemDip[i] + Math.sin(t * (state === "run" ? 13 : 3.2) + i * 1.7) *
         (state === "run" ? 6 : 2.5),
    }));
    // occlusion shadow cast by skirt onto thighs
    gd.fillStyle(0x6b4a34, 0.2);
    gd.fillPoints(catmull([
      ...hem, ...hem.slice().reverse().map((p) => ({ x: p.x, y: p.y + 30 })),
    ], true, 4), true);
    // skirt back/front edges pause inward below the hip (no straight cone)
    const skirtBackMid = {
      x: (hip.back.x + hem[0].x) / 2 + 20, y: (hip.back.y + hem[0].y) / 2,
    };
    const skirtFrontMid = {
      x: (hip.front.x + hem[4].x) / 2 - 17, y: (hip.front.y + hem[4].y) / 2,
    };
    // torso contour landmarks: shoulder-blade bump + lumbar curve at back,
    // soft bust step + under-bust inset at front (dress drapes this mass)
    const blade = { x: bust.back.x - perp.x * 7, y: bust.back.y + 4 };
    const lumbar = { x: waist.back.x + perp.x * 9, y: waist.back.y + 10 };
    const bustApex = { x: bustC.x + perp.x * 48, y: bustC.y + 12 };
    const underBust = { x: waistC.x + perp.x * 43, y: waistC.y - 34 };
    const dressPts = [
      shoulder.back, blade, lumbar, hip.back, skirtBackMid,
      ...hem, skirtFrontMid, hip.front, waist.front, underBust, bustApex,
      shoulder.front,
      lp(shoulder.front, shoulder.back, 0.32), lp(shoulder.back, shoulder.front, 0.3),
    ];
    // shadow only: narrow back-edge band + under-bust + under-sash (warm)
    const shadowPts = [
      shoulder.back, blade, lumbar, hip.back, skirtBackMid, hem[0],
      { x: hem[0].x + 30, y: hem[0].y - 10 },
      { x: hip.back.x + 17, y: hip.back.y },
      { x: waist.back.x + 16, y: waist.back.y },
      { x: bust.back.x + 15, y: bust.back.y },
    ];
    drawMass(gd, dressPts, DRESS.base, { inkW: 5.4, cx: q.pelvis.x,
      shadow: shadowPts, shadowAlpha: 0.16 });
    gd.fillStyle(DRESS.shadow, 0.6);
    gd.fillPoints(catmull([
      underBust, { x: bustApex.x - 6, y: bustApex.y + 16 },
      { x: waist.front.x + 4, y: waist.front.y - 20 },
      { x: waistC.x + 6, y: waistC.y - 26 },
    ], true, 4), true);
    // underside only on the front hem lobes, warm and thin
    gd.fillStyle(DRESS.deep, 0.42);
    gd.fillPoints(catmull([
      hem[2], hem[3], hem[4],
      { x: hem[4].x, y: hem[4].y - 14 }, { x: hem[3].x, y: hem[3].y - 15 },
      { x: hem[2].x, y: hem[2].y - 13 },
    ], true, 4), true);
    if (state === "hit") {
      gd.fillStyle(DRESS.shadow, 0.65);
      gd.fillPoints(catmull([
        hem[1], hem[2], hem[3],
        { x: hem[3].x - 22, y: hem[3].y - 34 },
        { x: waistC.x, y: waistC.y + 16 },
        { x: hem[1].x + 18, y: hem[1].y - 26 },
      ], true, 4), true);
    }
    // fold-lobe separation curves from hip to hem notches
    for (const i of [1, 3]) {
      const top = lp(waist.back, waist.front, 0.2 + i * 0.16);
      inkChain(gd, [{ x: top.x, y: top.y + 26 },
                    { x: (top.x + hem[i].x) / 2 + 8, y: (top.y + hem[i].y) / 2 },
                    { x: hem[i].x, y: hem[i].y - 6 }], 3.6, 2.6, 0.5, DRESS.deep);
    }
    // cloth folds: waist -> hem, curved, shadow+highlight pairs, fading out
    for (let i = 0; i < 5; i++) {
      const top = lp(waist.back, waist.front, 0.14 + i * 0.18);
      top.y += 12;
      const end = { x: hem[i].x + (i - 2) * 4, y: hem[i].y - 20 };
      const midF = { x: (top.x + end.x) / 2 + 12 - i * 3, y: (top.y + end.y) / 2 };
      inkChain(gd, [top, midF, end], 4.2, 2.2, 0.3, DRESS.shadow);
      inkChain(gd, [{ x: top.x + 9, y: top.y }, { x: midF.x + 9, y: midF.y },
                    { x: end.x + 9, y: end.y }], 2.6, 1.6, 0.45, DRESS.hi);
    }
    // neck + neckline skin scoop + straps
    drawMass(gd, [
      { x: q.neck.x - 15, y: q.neck.y - 26 }, { x: q.neck.x + 15, y: q.neck.y - 26 },
      { x: q.neck.x + 17, y: q.neck.y + 16 }, { x: q.neck.x - 16, y: q.neck.y + 16 },
    ], SKIN.base, { ink: false,
      shadow: [{ x: q.neck.x - 15, y: q.neck.y - 26 }, { x: q.neck.x - 2, y: q.neck.y - 26 },
               { x: q.neck.x - 3, y: q.neck.y + 14 }, { x: q.neck.x - 16, y: q.neck.y + 14 }],
      shadowAlpha: 0.55 });
    const scoopL = lp(shoulder.back, shoulder.front, 0.3);
    const scoopR = lp(shoulder.back, shoulder.front, 0.7);
    const scoopMid = { x: (scoopL.x + scoopR.x) / 2, y: (scoopL.y + scoopR.y) / 2 + 20 };
    gd.fillStyle(SKIN.base, 1);
    gd.fillPoints(catmull([scoopL, scoopR, scoopMid], true, 5), true);
    inkChain(gd, [scoopL, scoopMid, scoopR], 4, 4, 0.8);
    inkChain(gd, [{ x: shoulder.back.x + 6, y: shoulder.back.y - 4 },
                  { x: scoopL.x, y: scoopL.y }], 11, 11, 1, DRESS.base);
    inkChain(gd, [{ x: shoulder.front.x - 6, y: shoulder.front.y - 4 },
                  { x: scoopR.x, y: scoopR.y }], 11, 11, 1, DRESS.base);
    // sash wrapping the waist pinch + knot + flutter tails
    const sashTopB = { x: waist.back.x, y: waist.back.y - 15 };
    const sashTopF = { x: waist.front.x, y: waist.front.y - 13 };
    const sashBotF = { x: waist.front.x + 2, y: waist.front.y + 17 };
    const sashBotB = { x: waist.back.x - 2, y: waist.back.y + 19 };
    const sashMidT = { x: (sashTopB.x + sashTopF.x) / 2, y: (sashTopB.y + sashTopF.y) / 2 + 11 };
    const sashMidB = { x: (sashBotB.x + sashBotF.x) / 2, y: (sashBotB.y + sashBotF.y) / 2 + 11 };
    drawMass(gd, [sashTopB, sashMidT, sashTopF, sashBotF, sashMidB, sashBotB],
             SASH.base, { inkW: 4.2, cx: waistC.x,
               hi: [sashTopB, sashMidT, sashTopF,
                    { x: sashTopF.x, y: sashTopF.y + 10 },
                    { x: sashMidT.x, y: sashMidT.y + 10 },
                    { x: sashTopB.x, y: sashTopB.y + 10 }], hiAlpha: 0.8 });
    const knot = { x: waist.front.x + 4, y: waist.front.y + 2 };
    const tail1 = { x: knot.x + 14 - q.skirtLag * 0.55, y: knot.y + 52 + Math.sin(t * 9) * 7 };
    const tail2 = { x: knot.x + 34 - q.skirtLag * 0.75, y: knot.y + 38 + Math.cos(t * 8) * 7 };
    drawMass(gd, [knot, tail1, { x: tail1.x - 16, y: tail1.y - 10 }], SASH.deep,
             { inkW: 3.6, cx: knot.x });
    drawMass(gd, [knot, tail2, { x: tail2.x - 6, y: tail2.y - 17 }], SASH.base,
             { inkW: 3.6, cx: knot.x });
    gd.fillStyle(SASH.deep, 1); gd.fillCircle(knot.x, knot.y, 11);
    gd.lineStyle(3.4, INK, 0.85); gd.strokeCircle(knot.x, knot.y, 11);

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

```
