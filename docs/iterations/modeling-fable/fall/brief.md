Directly author ONE replacement fall pose （被砸倒地） as modeling data. Images: 1=reference design sheet (TARGET, fall pose bottom-right area), 2=reference fall crop, 3=current model sheet, 4=current fall crop (WRONG, user said 摔倒不对劲）.

Why current fall reads wrong vs reference: both arms raised in the air like surrender/posing instead of limp on the ground; body floats (lowest hem y=-12, contact shadow disconnected); hair is two horizontal spikes/blades instead of a fan pooled around the head on the ground; knees jacked up in the air, feet dangling; skirt tiny/tucked, sash tails hang through the body; no settled weight, no ground contact, torso twisted like mid-air.
Reference fall: she lies settled on her back/side, head at LEFT resting on pooled hair fanned on the ground, face turned up to viewer with X eyes + tongue out, near arm limp along the ground in front of torso palm down, far arm flopped behind/above head on ground, dress skirt spread flat on ground around hips, legs extending RIGHT mostly straight and limp/asymmetric (one knee softly bent, feet relaxed/flopped), whole silhouette low and horizontal, everything touching ground y=0. Hobo slapstick but exquisite; tasteful (skirt spread must still cover).

Coordinate/format constraints (exact):
- Phaser canvas Graphics, design units, ground y=0, up is NEGATIVE y, facing +x, standing crown y~-570, SCALE 0.46 to game px. Pose = joint landmarks; morphPose lerps every key between hitSquash and hitFall, so hitFall must have EXACTLY the same keys as current (pelvis,chest,neck,head,headAng,shN,elN,wrN,handN,fistN,shF,elF,wrF,handF,fistF,hipN,kneeN,ankN,footN,hipF,kneeF,ankF,footF,hem[5] back->front,skirtLag). P(x,y) helper. handAng/footAng rad, 0=+x flat, +=toe/fingers down. fist 0=open splayed, 0.9=fist. Segment lengths must stay plausible vs standing: upper arm ~85, forearm ~85, thigh ~135, shin ~130, pelvis->chest ~120, chest->neck ~48, neck->head center ~55, head 84 wide x 100 tall local, headAng rotates head local (+x face dir) — fallen face should turn UP toward viewer.
- Nothing may go below y=+2 (ground). Body masses have radius: torso/dress ~45-55, thigh rf/rb ~29/28 at hip tapering to ankle 5, arm ~22 at shoulder to 6 wrist, head half-height ~50. So joint y values must keep masses resting ON ground, not sunk/floating: e.g. pelvis/chest center y around -40..-55, head center y around -45..-55, wrists/ankles near -12..-25.
- Draw order: far arm, far leg, hair, near leg, dress, head, near arm. Hair fallen branch draws BEFORE dress/head; strand(root,angleRad,length,width,bow,sCurve,phase,fill,hiOn,clampY) helper exists inside drawHairMass; angles deg in current code: 90=down, 180=straight back(-x), >180=up-back; clampY caps y (ground). HAIR palette {base,dark,deep,hi,rim}.
- Dress is auto-built from pelvis/chest/neck axis + hem[5]; hem points are fold valleys back->front, scallop lobes added below hem (+10 y). For ground-spread skirt, hem must fan wide and low around hips/legs. Sash tails auto-hang from waist back with dir from skirtLag.
- Face expr "hit" already draws X eyes + tongue in head local coords; you may adjust head/headAng only, or return a small face tweak block if truly needed.

Return ONLY labeled fenced js blocks, complete replacements, valid JS, no new helpers beyond tiny locals:
- BLOCK hitSquash+hitFall (both pose objects exactly as they sit in POSES, hitSquash = impact squash keyframe just before fall: crouched/compressed, arms flung, then morphs to hitFall over 0.55s; hitFall = your new settled fallen pose)
- BLOCK fallenHair (replacement for the `const fallen...return;` branch inside drawHairMass, using strand() helper; hair pooled/fanned on ground around head, separated locks, none below ground, not spikes)
- BLOCK dressHit (replacement for the `if (state === "hit") {...}` snippet inside drawDress, OR the single line `// none` if pose hem alone suffices; variables available: gd,q,state,t,hem,hemFine,waistC,waist,hip,perp,up,catmull,inkChain,drawMass,DRESS,SASH,INK,lp)
Then CHANGES max 6 bullets incl. ground-contact/weight reasoning. Priority: settled weight + ground contact first, limp asymmetry second, hair/skirt pooling third.

CURRENT hitSquash+hitFall:
```js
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
```
CURRENT fallen hair branch:
```js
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
```
CURRENT dress hit snippet:
```js
  if (state === "hit") {
    gd.fillStyle(DRESS.shadow, 0.65);
    gd.fillPoints(catmull([
      hem[1], hem[2], hem[3],
      { x: hem[3].x - 22, y: hem[3].y - 36 },
      { x: waistC.x, y: waistC.y + 16 },
      { x: hem[1].x + 18, y: hem[1].y - 28 },
    ], true, 4), true);
  }
```
