# claude-fable-5-2 modeling-fable round 4

```js
// BLOCK drawHairMass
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
    const fa = [146, 160, 174, 188, 200];
    const fl = [155, 185, 195, 175, 135];
    const fc = [HAIR.dark, HAIR.base, HAIR.dark, HAIR.base, HAIR.base];
    for (let i = 0; i < 5; i++) {
      strand({ x: q.head.x - 16, y: q.head.y - 12 + i * 6 }, fa[i] * D, fl[i],
             50, i < 2 ? -10 : 12, 12, i * 1.3, fc[i], i >= 2, -3);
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
```

```js
// BLOCK drawHand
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
    [-10, -34, 25, 6.2],
    [-3.5, -13, 32, 6.8],
    [3, 5, 35, 7],
    [9.5, 23, 31, 6.8],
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
  const tipU = lerp(3 + Math.cos(62 * DEG) * 30, 25, curl);
  const tipV = lerp(9 + Math.sin(62 * DEG) * 30, 5, curl);
  const tLen = Math.hypot(tipU - tb.u, tipV - tb.v);
  digit(tb.u, tb.v, Math.atan2(tipV - tb.v, tipU - tb.u), tLen, 8.2, false);
  // knuckle row reads as the fist forms
  if (curl > 0.5) {
    const a = (curl - 0.5) * 1.1;
    inkChain(g, [P(23, -11), P(25, -5), P(25, 2), P(23, 9)], 2 * k, 2 * k, a);
  }
}
```

```js
// BLOCK legStations+drawFoot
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
    P(-12, -13), P(-19, 1), P(-20, 15), P(-12, 25), // heel
    P(4, 21), P(22, 18),                            // arch
    P(38, 23), P(54, 25),                           // ball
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
    inkChain(g, [P(a - r * 0.5, b - 2), P(a - r * 0.35, b + 9)], 2.2 * k, 1.8 * k, 0.6);
  }
  inkChain(g, [P(73, 10), P(75, 19)], 2.2 * k, 1.8 * k, 0.55);
  g.fillStyle(0xfff4e8, 0.9);
  g.fillEllipse(P(75, 12).x, P(75, 12).y, 6 * k, 4.4 * k);
  // ankle bone hint
  inkChain(g, [P(-5, -4), P(-1, 2), P(3, 5)], 2.2 * k, 1.8 * k, 0.45);
}
```

CHANGES (not run or rendered here; check against the sheet)
- Hair crown: roots moved onto the back of the skull, strands now start narrow at the root, and top-strand bows and widths are reduced, so the cap follows the skull instead of ballooning.
- Hair flow: idle angles rotated back (99–127°) and the forward nape bow removed, so the mass hangs behind the torso and dress. Run, skid and win fans are lowered to stream back and down; the curtain polygon is tightened to match.
- Hands: four separately inked tapered fingers plus a thumb, fanned about 57° across at open so the gaps read at 0.46 scale.
- Fist morph: one continuous curl shortens the fingers, closes the fan and swings the thumb across the knuckles. At 0.55 the fingers are still distinct; at 0.9 it is a compact fist with a knuckle line.
- Legs: same 8 stations, with thinner knee (12.5/10), a calf belly kept at the back (20), and a much narrower ankle (5/5.6).
- Foot: lengthened to about 78 units with a slimmer heel and higher arch, three stepped toe bumps with separations, and a big-toe nail. `pal.base` is assumed to be a numeric colour for the toe `fillStyle`.
