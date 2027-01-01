# claude-fable-5-2 modeling-fable round 2

BLOCK drawHairMass
```js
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
      const hw = w * 0.5 * (0.6 + 1.3 * s) * Math.pow(1 - s, 0.75);
      spine.push(cl(c));
      left.push(cl({ x: c.x + nx * hw, y: c.y + ny * hw }));
      right.push(cl({ x: c.x - nx * hw, y: c.y - ny * hw }));
    }
    const pts = [];
    for (let j = 0; j < N; j++) pts.push(left[j]);
    pts.push(spine[N]);
    for (let j = N - 1; j >= 0; j--) pts.push(right[j]);
    drawMass(g, pts, fill, {
      inkW: 4.2, cx: root.x - 20,
      shadow: [spine[1], spine[3], spine[5], right[5], right[3], right[1]],
      shadowAlpha: 0.4,
    });
    if (hiOn) {
      inkChain(g, [lp(spine[2], left[2], 0.5), lp(spine[3], left[3], 0.5),
                   lp(spine[4], left[4], 0.5)], 7, 3, 0.5, HAIR.hi);
    }
    inkChain(g, [spine[2], spine[3], spine[4], spine[5], spine[6]],
             2.6, 1.6, 0.5, HAIR.deep);
  };

  const fallen = state === "hit" && phaseTime > 0.4;
  if (fallen) {
    const fa = [138, 156, 173, 190, 207];
    const fl = [200, 240, 255, 220, 165];
    const fc = [HAIR.dark, HAIR.base, HAIR.dark, HAIR.base, HAIR.base];
    for (let i = 0; i < 5; i++) {
      strand({ x: q.head.x - 16, y: q.head.y - 12 + i * 6 }, fa[i] * D, fl[i],
             40, i < 2 ? -10 : 12, 12, i * 1.3, fc[i], i >= 2, -3);
    }
    return;
  }

  const ang = q.headAng || 0, ca = Math.cos(ang), sa = Math.sin(ang);
  const R = (x, y) => ({ x: q.head.x + x * ca - y * sa, y: q.head.y + x * sa + y * ca });
  // roots: nape -> crown
  const roots = [R(-28, 16), R(-36, 0), R(-36, -16), R(-26, -32), R(-12, -42)];
  const SET = {
    idle: { a: [90, 99, 109, 120, 133], l: [200, 250, 235, 205, 150], bk: 1, sc: 12, f: 2.4, amp: 1.5 },
    run:  { a: [150, 163, 176, 189, 203], l: [190, 250, 262, 235, 180], bk: 1.6, sc: 20, f: 11, amp: 5 },
    skid: { a: [62, 78, 96, 116, 140], l: [190, 235, 240, 215, 165], bk: 1.3, sc: 16, f: 6, amp: 3 },
    win:  { a: [118, 136, 154, 172, 192], l: [200, 245, 240, 210, 160], bk: 1.3, sc: 16, f: 5, amp: 3 },
    hit:  { a: [40, 62, 84, 108, 135], l: [170, 215, 220, 195, 150], bk: 1.2, sc: 16, f: 8, amp: 3 },
  };
  const S = SET[state] || SET.idle;
  const bows = [-14, 10, 22, 30, 26];
  const widths = [38, 46, 46, 42, 34];
  const cols = [HAIR.deep, HAIR.dark, HAIR.base, HAIR.dark, HAIR.base];
  const lenK = state === "run" ? 1 + speedK * 0.08 : 1;
  for (let i = 0; i < 5; i++) {
    const a = S.a[i] * D + hairLag * 0.45 +
      Math.sin(t * S.f + i * 1.1) * S.amp * D;
    strand(roots[i], a, S.l[i] * lenK, widths[i], bows[i] * S.bk, S.sc,
           t * S.f * 0.5 + i * 1.3, cols[i], i >= 2);
  }
}
```

BLOCK drawHead
```js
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
    { x: -40, y: 20 }, { x: -50, y: -10 }, { x: -46, y: -36 }, { x: -28, y: -56 },
    { x: -2, y: -64 }, { x: 22, y: -58 }, { x: 38, y: -44 }, { x: 44, y: -26 },
    { x: 42, y: -8 }, { x: 34, y: -26 }, { x: 28, y: -12 }, { x: 20, y: -28 },
    { x: 12, y: -14 }, { x: 2, y: -30 }, { x: -6, y: -14 }, { x: -14, y: -26 },
    { x: -20, y: -6 }, { x: -24, y: 20 },
  ]), hairPal.base, { inkW: 4.6 * k, cx: center.x,
    shadow: TP([{ x: -50, y: -8 }, { x: -44, y: -30 }, { x: -30, y: -20 },
                { x: -30, y: 14 }, { x: -40, y: 20 }]), shadowAlpha: 0.55,
    hi: TP([{ x: -36, y: -40 }, { x: -12, y: -52 }, { x: 18, y: -50 }, { x: 36, y: -38 },
            { x: 20, y: -40 }, { x: -10, y: -42 }, { x: -32, y: -32 }]), hiAlpha: 0.5 });
  // bang strand lines from crown whorl
  const whorl = { x: -10, y: -56 };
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
  drawMass(g, TP([{ x: -28, y: -54 }, { x: -22, y: -76 }, { x: -8, y: -68 }, { x: -20, y: -50 }]),
           SASH.base, { inkW: 3.4 * k, cx: center.x });
  drawMass(g, TP([{ x: -34, y: -48 }, { x: -46, y: -30 }, { x: -38, y: -28 }, { x: -30, y: -44 }]),
           SASH.base, { inkW: 3 * k, cx: center.x });
  const knot = T(-30, -52);
  g.fillStyle(SASH.deep, 1); g.fillCircle(knot.x, knot.y, 6 * k);
  g.lineStyle(2.6 * k, INK, 0.85); g.strokeCircle(knot.x, knot.y, 6 * k);
}
```

CHANGES
- Not run or rendered here; the coordinates were checked by hand only, so expect a tuning pass once you see the sheet.
- Hair is now 5 independent ribbons, each with an S-curved spine, a fat middle and a pointed tip. Tips sit 10–20° apart, and each ribbon has its own shadow side, strand line and `HAIR.hi` band (front three only).
- Per-state angle tables replace the pelvis-anchored wedge: idle hangs at 90–133°, run streams back at 150–203°, skid surges forward at 62–140°, win lifts, and hit whips forward. The fallen state is a 5-strand ground fan clamped to y ≤ -3.
- Roots now rotate with `q.headAng`, and `hairLag` shifts the strand angle instead of sliding the tips.
- The face is a true 3/4: the near (back) eye is big with an outer flick, the far eye is small and squashed against the contour. The nose is only the contour bump plus a nostril tick, and the mouth and chin move forward to x≈24.
- The hair cap covers the whole back of the skull with swept sawtooth bangs, a long side lock crossing the jaw to y=72, and a small bow at the back of the crown (-30,-52). The ear is removed (hidden by hair), and brows are drawn over the bangs.
