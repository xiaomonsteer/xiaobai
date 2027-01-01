Round 2 correction. Images: 1=your round-1 fall rendered (top impact squash, mid, bottom settled; ground line is real y=0), 2=reference fall crop (TARGET).
Your pose direction worked: settled weight, ground contact, near arm limp on ground, legs extended asymmetric, X eyes/tongue read. Remaining faults in the RENDER:
1. HAIR still reads as 3 horizontal black blades/spikes pointing left, with gaps — not a pooled fan around the head. Reference: hair spreads in a wide fan AROUND head (above, behind, below chin), thick overlapping wavy locks lying on ground, tips curling, head nestled in it. Your locks are too long/thin/pointed and all aim left. Fix: shorter, much wider, more overlap, angles fanning from up-left through left to down-left/under-chin, strong S-curve (sc/bow), tips not needle points. Note strand() width profile: hw=w*0.5*(0.5+1.45s)*(1-s)^0.72, so width param is roughly max full width ~0.95w at s~0.4.
2. FAR ARM is buried: only a hand peeks from hair and an elbow arc humps over the head. Reference far arm flops visible behind/above head on the ground. Move elF/wrF so forearm+hand read clear of hair mass (hair draws after far arm, so hand must extend beyond hair silhouette or sit in a gap), still limp on ground.
3. SKIRT is a long white tube to the knees with vertical hem edge and horizontal stripe folds. Reference: skirt spread flat around hips, hem diagonal, thighs partly visible below hem, fold shadows radiating. Your hem x=64..130 too far right/long. Shorten: hem should end around mid-thigh, fan wider vertically (ground -8 to top -105), and dressHit shadow should not make horizontal stripes.
4. SASH TAILS spike BELOW ground line (red spikes under torso). skirtLag=26 makes tails hang down; in fall they must pool along ground. skirtLag sign/magnitude: ribbon dir = (-0.35-(lag/40)*0.85, 1-min(0.78,|lag|/40*0.78)) from waist-back knot; you cannot change ribbon code, only skirtLag value in pose — pick value that lays tails along ground toward head/left without ground penetration, or state if impossible and minimize.
5. Side lock spikes across neck/face; bow sits under chin. Minor: headAng tweak only if it helps.
Constraints unchanged: same keys/format, ground y=0 up negative, nothing below y=+2, segment lengths plausible, tasteful skirt coverage, SCALE 0.46.
Return ONLY labeled fenced js blocks, complete replacements: BLOCK hitSquash+hitFall, BLOCK fallenHair, BLOCK dressHit. Then CHANGES max 5 bullets.

CURRENT (your round 1, applied raw):
```js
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
    pelvis: P(-20, -46), chest: P(-138, -54), neck: P(-184, -58), head: P(-236, -56), headAng: -1.3,
    shN: P(-150, -62), elN: P(-86, -16), wrN: P(-2, -10), handN: 0.05, fistN: 0.15,
    shF: P(-150, -70), elF: P(-222, -112), wrF: P(-300, -84), handF: 2.85, fistF: 0.1,
    hipN: P(-6, -38), kneeN: P(118, -78), ankN: P(236, -24), footN: -0.7,
    hipF: P(-14, -52), kneeF: P(120, -40), ankF: P(250, -32), footF: -1.0,
    hem: [P(64, -14), P(110, -16), P(130, -46), P(112, -84), P(66, -98)],
    skirtLag: 26,
  },
```
```js
  const fallen = state === "hit" && phaseTime > 0.4;
  if (fallen) {
    const h = q.head;
    // [dx, dy, angleDeg, length, width, bow, fill, hi] — back locks first, fan pooled on ground
    const locks = [
      [-30, -26, 196, 140, 38, 10, HAIR.dark, false],
      [-36, -10, 188, 180, 44, -12, HAIR.base, true],
      [-34, 6, 180, 205, 48, 12, HAIR.dark, false],
      [-24, 22, 170, 190, 46, -14, HAIR.base, true],
      [-10, 30, 158, 150, 40, 12, HAIR.dark, false],
      [-16, 34, 128, 110, 34, -8, HAIR.base, true],
      [6, 26, 24, 120, 34, -10, HAIR.dark, false],
    ];
    for (let i = 0; i < locks.length; i++) {
      const L = locks[i];
      strand({ x: h.x + L[0], y: Math.min(h.y + L[1], -20) }, L[2] * D, L[3],
             L[4], L[5], 14, i * 1.7, L[6], L[7], -3);
    }
    return;
  }
```
```js
  if (state === "hit") {
    const gy = (v) => Math.min(v, -2);
    gd.fillStyle(DRESS.shadow, 0.55);
    gd.fillPoints(catmull([
      { x: waistC.x + 10, y: gy(waistC.y + 38) },
      { x: hem[0].x - 30, y: gy(hem[0].y + 8) },
      { x: hem[0].x, y: gy(hem[0].y + 6) },
      { x: hem[1].x, y: gy(hem[1].y + 4) },
      { x: hem[2].x - 14, y: gy(hem[2].y + 6) },
      { x: hem[1].x - 34, y: gy(hem[1].y - 22) },
      { x: waistC.x + 30, y: gy(waistC.y + 18) },
    ], true, 4), true);
  }
```
