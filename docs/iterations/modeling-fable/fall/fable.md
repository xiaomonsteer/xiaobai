# claude-fable-5-2 modeling-fable round fall

**BLOCK hitSquash+hitFall**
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

**BLOCK fallenHair**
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

**BLOCK dressHit**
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

**CHANGES** (not run in the game; these are authored values, so check them on screen)
- **Ground contact:** pelvis, chest and head centres now sit at y≈-46..-56, so each mass (radius ~45–55) rests on y=0 instead of floating. The near elbow and wrist lie at -16 and -10, the ankles at -24 and -32, and nothing goes below +2.
- **Limp arms:** the near arm lies along the ground in front of the torso, palm down. The far arm flops bent around the top of the head with its hand resting on the hair pool, replacing the two raised "surrender" arms.
- **Legs:** both extend right and low. The far leg is straight; the near knee is softly bent (peak -78) with the heel down and toes flopped up, giving asymmetry without jacked-up knees. Lengths are about 130 for thighs and shins and about 83 for arm segments.
- **Head:** headAng -1.3 puts the crown to the left and turns the face up toward the viewer, so the X eyes and tongue read. No face tweak was needed.
- **Hair and skirt:** seven separate locks fan from the back of the skull across 128°–196°, plus one curling under the shoulder, all clamped at y=-3. The hem fans from the ground (-14) up to -98 at x≈64–130, covering the thighs to the knee, with a flat ground-fold shadow under the hips.
- **Squash and sash:** hitSquash is now a vertical compression with arms flung wide and knees splayed, centred rather than leaning forward, so the morph topples straight backward. I set skirtLag to 26 on a guess at how the sash tails use it; if the tails still cut through the body or ground, that is the value to tune.
