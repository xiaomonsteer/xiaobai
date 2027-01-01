# claude-opus-5-5 round 4

## 1. VERDICT: 5/10

She no longer reads as a stick figure, but she still reads as a **rigged paper doll**. The head and hair are now illustrated. The body below the neck is the problem.

What causes the read:
- **Limbs are constant-width tubes.** The arms especially are uniform sausages with no taper from shoulder to wrist, no elbow or knee definition, and no calf or forearm curve. The hands are flat paddles.
- **Visible pivot seams.** At the shoulder, hip and knee, the parts overlap like pinned cutouts. This is most obvious in the hit pose, where the thigh and shin rotate as separate rigid pieces.
- **The dress is a flat trapezoid.** It is a rigid bell with one fill, and it doesn't deform when she runs or gets hit. It rotates with the pelvis bone.
- **The start pose is dead frontal and symmetrical.** Arms hang, feet are flat and splayed, and weight is centered. It looks like a mannequin on a stand.
- **Line weight mismatch.** Her outline is thin and uniform, while the background has bolder, textured inking. She looks pasted on.
- **The motion-blur ghost blobs are grey shapes.** They read as geometric debris, not speed.

## 2. TOP FIXES

1. **Tapered, curved limb silhouettes.** Draw each limb as one closed Bézier path, not a rect or capsule. Taper shoulder to wrist at roughly 1.6:1. Add a bicep/forearm S-curve, a calf bulge, and narrow ankles. Use 2–3 finger shapes plus a thumb notch instead of a paddle. Rebuild the limb path per frame from the joint positions (mesh/skin), so elbows and knees bend as continuous contours with no seams.

2. **Deformable dress.** Make the skirt hem a path with 5–7 control points driven by velocity and a spring. It should trail behind when running, flip up on the hit, and squash on landing. Add 2–3 fold lines (darker strokes from waist to hem) and a shadow side fill (a cool grey-blue gradient on the far side).

3. **Volume shading on all skin and cloth.** Add one core-shadow shape per part, offset away from the warm sunset light (upper-left), using multiply blend at about 25%. Add a rim highlight on the right edges. Add a soft cast shadow ellipse on the pavement under her feet, which squashes with her height.

4. **Line treatment to match the background.** Use a 3–4px dark brown (not black) outline with variable width: thicker on the underside and outer contour, thinner at joints and interior. Drop interior lines where parts overlap so she reads as one body.

5. **Poses and composition.**
   - **Start:** contrapposto with the hip cocked, one knee bent, the weight foot turned 3/4, and a hand on the hip or waving. No symmetry.
   - **Run:** a strong forward lean of about 15°, with a full contact/passing/extension cycle. Replace the grey ghosts with 2–3 curved speed lines and dust puffs.
   - **Hit:** a smear frame, exaggerated squash on impact, then a stretch backward. Hair whips forward and the visible bottle shatters at the head.
   - **Background:** desaturate it about 15% and lower its contrast so she pops. Bottles and throwers need a readable windup pose.

## 3. TECHNIQUE

**Skinned-contour rendering:** compute each body region's outline every frame as one smoothed Catmull-Rom/Bézier path through offset points along the bone chain, with per-point width and a bend bulge. Fill it, then layer a clipped multiply shadow path and a variable-width stroke (outer offset path filled, not `stroke()`). This removes seams, tubes and rigid shapes in one move, and it is the single biggest step from "cutout" to "illustration".
