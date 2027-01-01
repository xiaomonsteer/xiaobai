Directly edit modeling data. Images: 1=reference design sheet (TARGET), 2=current model sheet (hair/face already improved; focus dress+poses).
Gaps vs ref: dress bodice stiff tube, skirt hem has a front slit/notch exposing thigh, fold shadows weak, sash tails stiff red sticks; run poses upright, torso pitch too little, arms park low instead of pumping fists chest/hip, front thigh not horizontal in push, back leg not fully extended; idle legs straight together; skid/win/fall acceptable but can improve line of action.
Context: Phaser, design units ground y=0 crown y=-570 facing +x. Helpers lerp,lp,catmull,inkChain,drawMass(g,pts,fill,{shadow,shadowColor,shadowAlpha,hi,hiColor,hiAlpha,inkW,cx}). Palettes SKIN,DRESS{base,shadow,deep,hi},SASH,INK. Pose fields: pelvis,chest,neck,head,headAng,shN,elN,wrN,handN,fistN,shF,elF,wrF,handF,fistF,hipN,kneeN,ankN,footN,hipF,kneeF,ankF,footF,hem[5] back->front,skirtLag. P(x,y) helper exists. Contact ankle near y=-30 (sole ~0). Keep 5.7-6 heads, tasteful dress.
Return ONLY labeled fenced js blocks, complete replacements, valid JS:
- BLOCK drawDress (function drawDress(gd,q,state,t))
- BLOCK POSES (const POSES={...} idle,skid,hitSquash,hitFall,winCrouch,winJump)
- BLOCK RUN_KEYS (const RUN_KEYS=[6] contactN,passingN,pushN,contactF,passingF,pushF)
Then CHANGES max 6 bullets.

CURRENT drawDress:
```js
// Dress as cloth: fitted bodice, fold-lobe skirt, deep curved fold shadows,
// wavy hem streaming in run, long sash tails.
function drawDress(gd, q, state, t) {
  const axis = { x: q.neck.x - q.pelvis.x, y: q.neck.y - q.pelvis.y };
  const am = Math.hypot(axis.x, axis.y) || 1;
  const perp = { x: -axis.y / am, y: axis.x / am };
  const at = (center, frontW, backW) => ({
    front: { x: center.x + perp.x * frontW, y: center.y + perp.y * frontW },
    back: { x: center.x - perp.x * backW, y: center.y - perp.y * backW },
  });
  const waistC = lp(q.pelvis, q.chest, 0.44);
  const bustC = lp(q.chest, q.neck, 0.3);
  const shoulderC = lp(q.chest, q.neck, 0.74);
  const hip = at(q.pelvis, 46, 50);
  const waist = at(waistC, 29, 31);
  const bust = at(bustC, 44, 38);
  const shoulder = at(shoulderC, 36, 38);
  const run = state === "run";
  const hemDip = [16, -12, 20, -14, 10];
  const hem = q.hem.map((p, i) => ({
    x: q.pelvis.x + (p.x - q.pelvis.x) * 0.98 -
       q.skirtLag * (0.3 + 0.9 * Math.abs(i - 2) / 2),
    y: p.y + hemDip[i] - (run ? (2 - i) * 7 : 0) +
       Math.sin(t * (run ? 13 : 3.2) + i * 1.9) * (run ? 8 : 3),
  }));
  gd.fillStyle(0x6b4a34, 0.2);
  gd.fillPoints(catmull([
    ...hem, ...hem.slice().reverse().map((p) => ({ x: p.x, y: p.y + 30 })),
  ], true, 4), true);
  const skirtBackMid = {
    x: (hip.back.x + hem[0].x) / 2 + 24, y: (hip.back.y + hem[0].y) / 2,
  };
  const skirtFrontMid = {
    x: (hip.front.x + hem[4].x) / 2 - 20, y: (hip.front.y + hem[4].y) / 2,
  };
  const blade = { x: bust.back.x - perp.x * 6, y: bust.back.y + 4 };
  const lumbar = { x: waist.back.x + perp.x * 10, y: waist.back.y + 10 };
  const bustApex = { x: bustC.x + perp.x * 45, y: bustC.y + 12 };
  const underBust = { x: waistC.x + perp.x * 39, y: waistC.y - 32 };
  const dressPts = [
    shoulder.back, blade, lumbar, hip.back, skirtBackMid,
    ...hem, skirtFrontMid, hip.front, waist.front, underBust, bustApex,
    shoulder.front,
    lp(shoulder.front, shoulder.back, 0.32), lp(shoulder.back, shoulder.front, 0.3),
  ];
  const shadowPts = [
    shoulder.back, blade, lumbar, hip.back, skirtBackMid, hem[0],
    { x: hem[0].x + 34, y: hem[0].y - 12 },
    { x: hip.back.x + 16, y: hip.back.y },
    { x: waist.back.x + 15, y: waist.back.y },
    { x: bust.back.x + 14, y: bust.back.y },
  ];
  drawMass(gd, dressPts, DRESS.base, { inkW: 5.4, cx: q.pelvis.x,
    shadow: shadowPts, shadowAlpha: 0.5, shadowColor: DRESS.shadow });
  // deep fold wedges waist -> hem notches (cloth lobes)
  for (const i of [0, 1, 2, 3]) {
    const top = lp(waist.back, waist.front, 0.12 + i * 0.24);
    const notch = lp(hem[i], hem[i + 1], 0.5);
    gd.fillStyle(DRESS.shadow, 0.55);
    gd.fillPoints(catmull([
      { x: top.x, y: top.y + 22 },
      { x: (top.x + notch.x) / 2 + 14, y: (top.y + notch.y) / 2 },
      { x: notch.x, y: notch.y - 4 },
      { x: (top.x + notch.x) / 2 + 30, y: (top.y + notch.y) / 2 + 6 },
      { x: top.x + 20, y: top.y + 26 },
    ], true, 4), true);
    inkChain(gd, [{ x: top.x + 2, y: top.y + 24 },
                  { x: (top.x + notch.x) / 2 + 15, y: (top.y + notch.y) / 2 },
                  { x: notch.x, y: notch.y - 6 }], 3.8, 2.6, 0.55, DRESS.deep);
  }
  gd.fillStyle(DRESS.shadow, 0.6);
  gd.fillPoints(catmull([
    underBust, { x: bustApex.x - 6, y: bustApex.y + 16 },
    { x: waist.front.x + 4, y: waist.front.y - 20 },
    { x: waistC.x + 6, y: waistC.y - 26 },
  ], true, 4), true);
  gd.fillStyle(DRESS.deep, 0.4);
  gd.fillPoints(catmull([
    hem[2], hem[3], hem[4],
    { x: hem[4].x, y: hem[4].y - 15 }, { x: hem[3].x, y: hem[3].y - 16 },
    { x: hem[2].x, y: hem[2].y - 14 },
  ], true, 4), true);
  if (state === "hit") {
    gd.fillStyle(DRESS.shadow, 0.65);
    gd.fillPoints(catmull([
      hem[1], hem[2], hem[3],
      { x: hem[3].x - 22, y: hem[3].y - 36 },
      { x: waistC.x, y: waistC.y + 16 },
      { x: hem[1].x + 18, y: hem[1].y - 28 },
    ], true, 4), true);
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
  const scoopMid = { x: (scoopL.x + scoopR.x) / 2, y: (scoopL.y + scoopR.y) / 2 + 20 };
  gd.fillStyle(SKIN.base, 1);
  gd.fillPoints(catmull([scoopL, scoopR, scoopMid], true, 5), true);
  inkChain(gd, [scoopL, scoopMid, scoopR], 4, 4, 0.8);
  inkChain(gd, [{ x: shoulder.back.x + 6, y: shoulder.back.y - 4 },
                { x: scoopL.x, y: scoopL.y }], 10, 10, 1, DRESS.base);
  inkChain(gd, [{ x: shoulder.front.x - 6, y: shoulder.front.y - 4 },
                { x: scoopR.x, y: scoopR.y }], 10, 10, 1, DRESS.base);
  // sash + LONG flutter tails streaming opposite motion
  const sashTopB = { x: waist.back.x, y: waist.back.y - 14 };
  const sashTopF = { x: waist.front.x, y: waist.front.y - 12 };
  const sashBotF = { x: waist.front.x + 2, y: waist.front.y + 16 };
  const sashBotB = { x: waist.back.x - 2, y: waist.back.y + 18 };
  const sashMidT = { x: (sashTopB.x + sashTopF.x) / 2, y: (sashTopB.y + sashTopF.y) / 2 + 10 };
  const sashMidB = { x: (sashBotB.x + sashBotF.x) / 2, y: (sashBotB.y + sashBotF.y) / 2 + 10 };
  drawMass(gd, [sashTopB, sashMidT, sashTopF, sashBotF, sashMidB, sashBotB],
           SASH.base, { inkW: 4.2, cx: waistC.x,
             hi: [sashTopB, sashMidT, sashTopF,
                  { x: sashTopF.x, y: sashTopF.y + 9 },
                  { x: sashMidT.x, y: sashMidT.y + 9 },
                  { x: sashTopB.x, y: sashTopB.y + 9 }], hiAlpha: 0.8 });
  const knot = { x: waist.back.x + 2, y: waist.back.y + 2 };
  const tailLen = run ? 118 : 78;
  const tail1 = { x: knot.x - tailLen - q.skirtLag * 0.7,
                  y: knot.y + 26 + Math.sin(t * 9) * 10 };
  const tail2 = { x: knot.x - tailLen * 0.78 - q.skirtLag * 0.55,
                  y: knot.y + 58 + Math.cos(t * 8) * 10 };
  drawMass(gd, [knot, lp(knot, tail1, 0.55), tail1,
                { x: tail1.x + 8, y: tail1.y + 17 },
                { x: lp(knot, tail1, 0.5).x, y: lp(knot, tail1, 0.5).y + 16 }],
           SASH.deep, { inkW: 3.6, cx: knot.x });
  drawMass(gd, [knot, lp(knot, tail2, 0.55), tail2,
                { x: tail2.x + 16, y: tail2.y + 12 },
                { x: lp(knot, tail2, 0.5).x + 4, y: lp(knot, tail2, 0.5).y + 15 }],
           SASH.base, { inkW: 3.6, cx: knot.x });
  gd.fillStyle(SASH.deep, 1); gd.fillCircle(knot.x, knot.y, 11);
  gd.lineStyle(3.4, INK, 0.85); gd.strokeCircle(knot.x, knot.y, 11);
}


```
CURRENT poses:
```js
const POSES = {
  idle: {
    pelvis: P(-4, -282), chest: P(4, -398), neck: P(9, -442), head: P(16, -494), headAng: -0.04,
    shN: P(34, -426), elN: P(58, -344), wrN: P(40, -436), handN: -1.2, fistN: 0.55,
    shF: P(-24, -436), elF: P(-38, -350), wrF: P(24, -428), handF: -1.5, fistF: 0.55,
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


```
