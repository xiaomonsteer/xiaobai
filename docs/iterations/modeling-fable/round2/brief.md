Directly edit modeling code. Images: 1=reference design sheet (TARGET), 2=current model sheet.
Gap: hair still one dark wedge/cape (refs: separated flowing strand-clumps, S-curves, pointed tips spread apart, highlight band); face still frontal doll (refs: 3/4 profile, pointed chin, nose on contour, big near eye, small far eye, swept bangs, long side lock, small bow at back of crown).
Context: Phaser canvas, design units ground y=0 crown y=-570 facing +x. Helpers: lerp,lp,catmull,inkChain(g,pts,w0,w1,alpha,color),drawMass(g,pts,fill,{shadow,shadowAlpha,hi,hiAlpha,inkW,cx}). Palettes SKIN,HAIR{base,dark,deep,hi,rim},SASH,INK. Pose q: pelvis,chest,neck,head,headAng,hem[5],skirtLag + limb joints. Hair layer over dress under head.
Return ONLY two labeled fenced js blocks, complete replacements, valid JS, same signatures:
- BLOCK drawHairMass  (function drawHairMass(g,q,state,t,speedK,hairLag,phaseTime); states idle/run/skid/hit/win; fallen fan when hit+phaseTime>0.4; run streams back, skid surges forward)
- BLOCK drawHead (function headOutline() + export function drawHead(g,center,angle,expr,k=1,hairPal=HAIR); expr idle/gasp/run/hit/win; local coords center origin)
Then CHANGES max 6 bullets. Be decisive with coordinates; check signs (y negative up).

CURRENT drawHairMass:
```js
// Hair: 4 overlapping tapered strand-clumps (ref: hair is the biggest mass,
// S-curved clumps, pointed separated tips, highlight band following flow).
// Run: streams horizontally behind; skid: surges forward; fall: ground fan.
function drawHairMass(g, q, state, t, speedK, hairLag, phaseTime) {
  const fallen = state === "hit" && phaseTime > 0.4;
  if (fallen) {
    for (let i = 0; i < 4; i++) {
      const tipX = q.head.x - 130 - i * 34;
      const tipY = -10 - i * 20;
      drawMass(g, [
        { x: q.head.x - 24, y: q.head.y - 34 + i * 15 },
        { x: (q.head.x + tipX) / 2 - 10, y: tipY - 30 },
        { x: tipX, y: tipY },
        { x: tipX + 30, y: tipY + 15 },
        { x: (q.head.x + tipX) / 2 + 8, y: tipY + 18 },
        { x: q.head.x - 14, y: q.head.y + 10 + i * 9 },
      ], i % 2 ? HAIR.dark : HAIR.base, { inkW: 4.4, cx: q.head.x - 70 });
    }
    inkChain(g, [
      { x: q.head.x - 30, y: q.head.y - 30 },
      { x: q.head.x - 110, y: -52 }, { x: q.head.x - 190, y: -34 },
    ], 6, 3, 0.4, 0xa9746a);
    return;
  }
  const run = state === "run";
  const surge = state === "skid" ? 120 : 0;
  // stream: how far tips trail behind (-x) and lift
  const stream = run ? 92 + speedK * 55 : state === "win" ? 26 : 8;
  const sway = -stream - hairLag * 130 + surge + Math.sin(t * 2.4) * 6;
  const lift = run ? -30 - speedK * 18 : state === "skid" ? -24 : 0;
  const wave = Math.sin(t * (run ? 11 : 2.6));
  // clump definitions: root offset from head center, tip offset from pelvis,
  // width, color. Roots fan around crown/back of skull; tips separated.
  const clumps = [
    { rx: -4, ry: -58, tx: -44, ty: -44, w: 36, c: HAIR.base },
    { rx: -28, ry: -46, tx: -72, ty: -2, w: 42, c: HAIR.dark },
    { rx: -42, ry: -20, tx: -60, ty: 48, w: 40, c: HAIR.base },
    { rx: -38, ry: 10, tx: -26, ty: 96, w: 34, c: HAIR.dark },
  ];
  // draw back clumps first
  for (let i = clumps.length - 1; i >= 0; i--) {
    const c = clumps[i];
    const root = { x: q.head.x + c.rx, y: q.head.y + c.ry };
    const tip = {
      x: q.pelvis.x + c.tx + sway * (0.75 + i * 0.12),
      y: q.pelvis.y + c.ty + lift * (0.7 + i * 0.16) +
         wave * (run ? 10 + i * 5 : 3) * (i % 2 ? 1 : -1),
    };
    const mid1 = lp(root, tip, 0.34), mid2 = lp(root, tip, 0.68);
    const bow = run ? -38 - i * 8 : -18; // S-curve bow outward (back)
    const pts = [
      { x: root.x + 14, y: root.y - 6 },
      { x: mid1.x + bow, y: mid1.y - c.w * 0.52 },
      { x: mid2.x + bow * 0.7, y: mid2.y - c.w * 0.34 },
      tip,
      { x: mid2.x + c.w * 0.3, y: mid2.y + c.w * 0.3 },
      { x: mid1.x + c.w * 0.42, y: mid1.y + c.w * 0.4 },
      { x: root.x + 18, y: root.y + c.w * 0.55 },
    ];
    drawMass(g, pts, c.c, { inkW: 4.8, cx: root.x - 20,
      shadow: [pts[1], pts[2], { x: mid2.x, y: mid2.y },
               { x: mid1.x + 6, y: mid1.y }],
      shadowAlpha: i % 2 ? 0.35 : 0.45 });
  }
  // highlight band along the top clump flow
  const hRoot = { x: q.head.x - 18, y: q.head.y - 52 };
  const hTip = { x: q.pelvis.x - 66 + sway * 0.9, y: q.pelvis.y - 2 + lift };
  inkChain(g, [hRoot, lp(hRoot, hTip, 0.4), lp(hRoot, hTip, 0.75), hTip],
           9, 4, 0.45, 0xb98a72);
  for (let i = 0; i < 3; i++) {
    const y0 = q.head.y - 40 + i * 30;
    inkChain(g, [
      { x: q.head.x - 36, y: y0 },
      { x: q.chest.x - 62 + sway * 0.5, y: (q.chest.y + q.pelvis.y) / 2 - 34 + i * 36 },
      { x: q.pelvis.x - 58 + sway * 0.88, y: q.pelvis.y - 24 + i * 46 + lift * 0.85 },
    ], 3.6, 2.2, 0.65, HAIR.deep);
  }
  inkChain(g, [
    { x: q.head.x - 40, y: q.head.y - 26 },
    { x: q.chest.x - 58 + sway * 0.45, y: (q.chest.y + q.pelvis.y) / 2 },
    { x: q.pelvis.x - 70 + sway * 0.85, y: q.pelvis.y + 30 + lift * 0.8 },
  ], 6, 3, 0.32, 0x9a6a62);
}

```
CURRENT head:
```js
function headOutline() {
  // 3/4 profile: forehead -> nose bump -> lip recess -> pointed chin
  return [
    { x: -8, y: -52 }, { x: 18, y: -50 }, { x: 34, y: -36 }, { x: 40, y: -16 },
    { x: 39, y: 2 }, { x: 46, y: 15 }, { x: 40, y: 22 }, { x: 38, y: 30 },
    { x: 30, y: 42 }, { x: 16, y: 52 }, { x: 2, y: 50 },
    { x: -16, y: 42 }, { x: -30, y: 26 }, { x: -38, y: 2 }, { x: -39, y: -26 },
    { x: -28, y: -45 },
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
    eye(-11, 4, 0.78, look.x, look.y, wide);
    eye(23, 1, 1.06, look.x, look.y, wide);
    if (expr === "run") {
      brow(-26, -12, -13, -17, 0, -14);
      brow(8, -15, 22, -19, 36, -13);
    } else {
      brow(-26, -16, -13, -22, 0, -18);
      brow(8, -19, 22, -25, 36, -19);
    }
  }
  // nose: small hook, front of center
  inkChain(g, TP([{ x: 34, y: 8 }, { x: 42, y: 16 }, { x: 37, y: 21 }, { x: 32, y: 20 }]),
           2.4 * k, 2.2 * k, 0.75, 0xc97e56);

  // mouths (front teeth near normal size)
  if (expr === "idle") {
    drawMass(g, TP([{ x: 14, y: 34 }, { x: 21, y: 31 }, { x: 26, y: 35 },
                    { x: 22, y: 42 }, { x: 16, y: 41 }]), 0x8a3b34,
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
  drawMass(g, TP([{ x: -16, y: -54 }, { x: -40, y: -66 }, { x: -43, y: -50 }, { x: -24, y: -44 }]),
           SASH.base, { inkW: 3.6 * k, cx: center.x });
  drawMass(g, TP([{ x: -12, y: -54 }, { x: 8, y: -68 }, { x: 12, y: -52 }, { x: -4, y: -44 }]),
           SASH.base, { inkW: 3.6 * k, cx: center.x });
  const knot = T(-14, -53);
  g.fillStyle(SASH.deep, 1); g.fillCircle(knot.x, knot.y, 8.5 * k);
  g.lineStyle(3 * k, INK, 0.85); g.strokeCircle(knot.x, knot.y, 8.5 * k);
}

```
