Directly edit modeling data, THREE small chunks only. Images: 1=reference design sheet (TARGET), 2=current model sheet.
Focus ONLY hair, hands, legs. Known faults: hair top balloons above skull; idle hair mass swallows torso/dress (note: I will also move hair layer BEHIND dress myself); hands read mitten/连指, finger separations invisible; legs too uniform/thick, knee-calf-ankle taper weak, feet a bit blunt. Reference: crown follows skull with volume flowing back/down sides, idle torso+dress fully readable with hair behind, open hands show separated fingers+thumb, run hands are fists, legs long elegant taper thigh full -> narrow knee -> calf belly -> very narrow ankle, elongated bare foot with toe row.
Context: Phaser canvas Graphics, design units ground y=0 crown y~-570 facing +x, SCALE 0.46 to game px (finger gaps must read at that scale: exaggerate separations). Helpers: lerp,lp,catmull,inkChain(g,pts,w0,w1,alpha,color),drawMass(g,pts,fill,{shadow,shadowColor,shadowAlpha,hi,hiColor,hiAlpha,inkW,cx}),along(a,b,t,side). Palettes SKIN,HAIR{base,dark,deep,hi,rim},INK. Keep 5.7-6 heads. drawHand fist param 0=open splayed, 0.55=clasped idle, 0.9=run fist; angle=finger direction rad. legStations k=near1/far0.94.
Return ONLY labeled fenced js blocks, complete replacements, valid JS, no new helpers beyond tiny locals:
- BLOCK drawHairMass (same signature; you may adjust roots/SET/widths/bows/curtain/strand profile; keep fallen fan + secondary motion)
- BLOCK drawHand (same signature; real separated fingers + thumb, continuous fist morph, no mitten)
- BLOCK legStations+drawFoot (both functions, same signatures; stronger taper, longer foot/toes)
Then CHANGES max 6 bullets.

CURRENT drawHairMass:
```js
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
      const hw = w * 0.5 * (0.95 + 1.05 * s) * Math.pow(1 - s, 0.62);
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
      shadowAlpha: 0.4, shadowColor: HAIR.deep,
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
    const fa = [146, 160, 174, 188, 200];
    const fl = [155, 185, 195, 175, 135];
    const fc = [HAIR.dark, HAIR.base, HAIR.dark, HAIR.base, HAIR.base];
    for (let i = 0; i < 5; i++) {
      strand({ x: q.head.x - 16, y: q.head.y - 12 + i * 6 }, fa[i] * D, fl[i],
             54, i < 2 ? -10 : 12, 12, i * 1.3, fc[i], i >= 2, -3);
    }
    return;
  }

  const ang = q.headAng || 0, ca = Math.cos(ang), sa = Math.sin(ang);
  const R = (x, y) => ({ x: q.head.x + x * ca - y * sa, y: q.head.y + x * sa + y * ca });
  // roots: nape -> crown
  const roots = [R(-28, 16), R(-36, 0), R(-36, -16), R(-26, -32), R(-12, -42)];
  const SET = {
    idle: { a: [88, 96, 104, 113, 123], l: [175, 215, 205, 180, 135], bk: 1, sc: 10, f: 2.4, amp: 1.5 },
    run:  { a: [158, 167, 176, 185, 193], l: [150, 190, 198, 180, 132], bk: 1.4, sc: 16, f: 11, amp: 4 },
    skid: { a: [72, 86, 100, 114, 130], l: [160, 200, 205, 185, 145], bk: 1.2, sc: 14, f: 6, amp: 3 },
    win:  { a: [124, 140, 156, 170, 184], l: [170, 210, 205, 185, 145], bk: 1.2, sc: 14, f: 5, amp: 3 },
    hit:  { a: [52, 70, 88, 106, 126], l: [145, 185, 190, 170, 135], bk: 1.1, sc: 14, f: 8, amp: 3 },
  };
  const S = SET[state] || SET.idle;
  const bows = [-14, 10, 22, 30, 26];
  const widths = [54, 62, 62, 56, 46];
  const cols = [HAIR.deep, HAIR.dark, HAIR.base, HAIR.dark, HAIR.base];
  const lenK = state === "run" ? 1 + speedK * 0.08 : 1;
  // underlying curtain mass fills gaps between ribbons (no wing/feather read)
  const tipOf = (i) => {
    const a = S.a[i] * D;
    return { x: roots[i].x + Math.cos(a) * S.l[i] * lenK * 0.94,
             y: roots[i].y + Math.sin(a) * S.l[i] * lenK * 0.94 };
  };
  drawMass(g, [
    R(6, -48), R(-30, -44), tipOf(4), tipOf(3), tipOf(2), tipOf(1), tipOf(0),
    R(-16, 26), R(2, 10),
  ], HAIR.dark, { inkW: 4.6, cx: q.head.x - 30 });
  for (let i = 0; i < 5; i++) {
    const a = S.a[i] * D + hairLag * 0.45 +
      Math.sin(t * S.f + i * 1.1) * S.amp * D;
    strand(roots[i], a, S.l[i] * lenK, widths[i], bows[i] * S.bk, S.sc,
           t * S.f * 0.5 + i * 1.3, cols[i], i >= 2);
  }
}
```
CURRENT drawHand:
```js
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
```
CURRENT legStations:
```js
function legStations(hip, knee, ankle, k = 1) {
  return [
    { p: hip, rf: 31 * k, rb: 30 * k },
    { p: along(hip, knee, 0.28, 4), rf: 32 * k, rb: 26 * k },
    { p: along(hip, knee, 0.6), rf: 24 * k, rb: 20 * k },
    { p: along(hip, knee, 0.88, 2), rf: 17 * k, rb: 14 * k },
    { p: knee, rf: 15 * k, rb: 12.5 * k },
    { p: along(knee, ankle, 0.3, -6), rf: 11.5 * k, rb: 22 * k },
    { p: along(knee, ankle, 0.62), rf: 9 * k, rb: 11.5 * k },
    { p: ankle, rf: 6.5 * k, rb: 7 * k },
  ];
}
```
CURRENT drawFoot:
```js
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
```
