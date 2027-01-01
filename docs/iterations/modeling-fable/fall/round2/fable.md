# claude-fable-5-2 modeling-fable round fall/round2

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
    pelvis: P(-20, -48), chest: P(-138, -56), neck: P(-184, -60), head: P(-236, -58), headAng: -1.2,
    shN: P(-150, -62), elN: P(-86, -16), wrN: P(-2, -10), handN: 0.05, fistN: 0.15,
    shF: P(-150, -72), elF: P(-206, -134), wrF: P(-282, -168), handF: 2.9, fistF: 0.1,
    hipN: P(-6, -40), kneeN: P(118, -78), ankN: P(236, -24), footN: -0.7,
    hipF: P(-14, -54), kneeF: P(120, -40), ankF: P(250, -32), footF: -1.0,
    hem: [P(40, -8), P(66, -30), P(72, -58), P(58, -88), P(30, -105)],
    skirtLag: 44,
  },
```

**BLOCK fallenHair**
```js
  const fallen = state === "hit" && phaseTime > 0.4;
  if (fallen) {
    const h = q.head;
    // [dx, dy, angleDeg, length, width, bow, fill, hi] — short, wide, overlapping fan pooled round the head
    const locks = [
      [-22, -20, 206, 110, 56, 20, HAIR.dark, false],
      [-30, -12, 196, 128, 64, -22, HAIR.base, true],
      [-34, 0, 187, 138, 66, 20, HAIR.dark, false],
      [-30, 10, 180, 132, 60, -18, HAIR.base, true],
      [-22, 16, 174, 118, 50, 14, HAIR.dark, false],
      [-10, 18, 166, 92, 40, -8, HAIR.base, true],
      [18, 28, 10, 78, 32, 8, HAIR.dark, false],
    ];
    for (let i = 0; i < locks.length; i++) {
      const L = locks[i];
      strand({ x: h.x + L[0], y: Math.min(h.y + L[1], -26) }, L[2] * D, L[3],
             L[4], L[5], 14, i * 1.7, L[6], L[7], -3);
    }
    return;
  }
```

**BLOCK dressHit**
```js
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
```

**CHANGES**
- **Hair:** locks are now about 80–140 long and 32–66 wide, overlapping, fanning from 206° (up-left) through 166° (down-left), plus a short under-chin lock at 10°. Bows are stronger and alternate; widths and origins are chosen so the low locks stay above y=0.
- **Far arm:** elbow and wrist are lifted above the hair fan (elF -206,-134; wrF -282,-168), so the forearm and hand flop behind and above the head, clear of the hair. Segment lengths stay about 83 each.
- **Skirt:** the hem is shortened to mid-thigh (x 30–72) and runs diagonally from y -8 to -105, leaving the thighs visible below it. The shadow is now radiating wedges from the waist instead of a horizontal band.
- **Sash tails:** `skirtLag` is 44, which puts the ribbon direction at its flattest (y component 0.22, the floor in the ribbon code) pointing left toward the head. Fully flat is impossible from the pose alone, so long tails may still dip slightly; I raised the pelvis and chest by 2 to add clearance.
- **Head:** `headAng` goes from -1.3 to -1.2 to pull the side lock and bow off the neck and chin.
