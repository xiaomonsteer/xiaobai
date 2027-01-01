# claude-fable-5-2 modeling-fable round 3

```js
// BLOCK drawDress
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
```

```js
// BLOCK POSES
const POSES = {
  idle: {
    pelvis: P(-2, -282), chest: P(0, -398), neck: P(7, -442), head: P(18, -494), headAng: -0.1,
    shN: P(32, -426), elN: P(56, -346), wrN: P(42, -436), handN: -1.2, fistN: 0.55,
    shF: P(-26, -436), elF: P(-36, -352), wrF: P(26, -430), handF: -1.5, fistF: 0.55,
    hipN: P(12, -288), kneeN: P(22, -156), ankN: P(8, -30), footN: 0,
    hipF: P(-18, -274), kneeF: P(14, -158), ankF: P(-38, -44), footF: 0.6,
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
    pelvis: P(0, -252), chest: P(14, -360), neck: P(22, -402), head: P(30, -454), headAng: -0.16,
    shN: P(40, -392), elN: P(68, -328), wrN: P(52, -262), handN: 1.2, fistN: 0.5,
    shF: P(-14, -390), elF: P(-50, -330), wrF: P(-40, -266), handF: 1.8, fistF: 0.5,
    hipN: P(14, -256), kneeN: P(46, -148), ankN: P(24, -30), footN: 0,
    hipF: P(-14, -254), kneeF: P(-34, -150), ankF: P(-30, -32), footF: 0.1,
    hem: [P(-82, -190), P(-42, -178), P(2, -174), P(46, -180), P(86, -196)],
    skirtLag: 0,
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
```

```js
// BLOCK RUN_KEYS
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
```

CHANGES (not run or rendered here, so check against the sheet)
- **Bodice:** added a rib section, a rounded bust, a narrower waist and a wider hip, with an under-bust shadow and seam line, so it no longer reads as a tube.
- **Hem slit:** `skirtLag` now drags only the trailing side of the hem (it used to pull the front hem back and expose the thigh). The side seams bow outward and the hem is a nine-point scalloped curve.
- **Folds:** three deeper two-tone wedges run from the waist gather to the hem valleys, plus gather ticks under the sash, a front highlight panel and an under-hem band.
- **Sash:** the stick tails are replaced by two tapered, wavy ribbons with notched tips and a two-loop bow at the back knot. They hang when idle and stream with `skirtLag` in the run.
- **Run:** torso pitched about 28°. Arms pump with roughly 90° elbows, front fist at chin height and back fist at the hip. The push keys have the front thigh horizontal and the back leg fully extended; the contact keys have a heel strike ahead and the trailing heel kicked up. Hem points are re-authored to drape over the raised thigh.
- **Other poses:** idle has weight on the near leg with the far knee tucked in and the far foot back on its toe. Skid leans back with both arms flung wide and a braced front heel. `winJump` arches with both feet kicked behind and `winCrouch` leans slightly further forward; `hitSquash` and `hitFall` are unchanged.
