# claude-opus-5-5 round 5

# Round 5 Critique

## 1. Verdict: 5/10

Xiaobai is no longer a stick figure, but she still reads as a **rigged paper doll pinned onto a painted postcard**. The background is denser and more illustrated than she is, which exposes her further. These parts cause the wooden read:

- **Limbs are constant-width tubes.** The forearms, shins and thighs have no calf swell, knee or elbow mass, or ankle taper. In the run pose, the back leg is a straight peg ending in a blob foot.
- **Joints are visible.** In the hit pose, the thigh and hip and the shoulder and arm overlap as separate rigid plates that rotate instead of bending.
- **The dress is a rigid white trapezoid.** It has identical flat fill in all three poses, no folds reacting to motion, and the hem stays a clean arc even mid-fall.
- **The hair is a single flat black ribbon or blob.** It has no strand clumps, no highlight and no inner shapes. In the hit pose it turns into an inkblot.
- **Her line weight is thinner and more uniform than the background's.** She looks pasted in.
- **The torso doesn't deform.** Her chest and waist block stay upright while running. There is no lean, twist or squash.

## 2. Top Fixes

1. **Rebuild limbs as tapered, curved silhouettes drawn per-frame, not rotated rectangles.**
   - Draw each leg as one continuous bezier outline from hip to toe, with the calf bulge on the back side and a narrowed ankle.
   - Recompute the outline from the joint angles every frame so knees and elbows bend as curves with no seams.
   - Give the feet toe, arch and heel shapes, not ovals.
2. **Make the dress cloth, not a plate.**
   - Build the hem from 5–7 control points driven by velocity and a spring, so it lags behind the body, flares on the stride and crumples on the hit.
   - Add 2–3 fold lines radiating from the red sash.
   - Add a cool blue-grey shadow shape on the trailing side; the flat white currently merges with the pale sidewalk.
3. **Break the hair into clumps.**
   - Use 6–10 tapered strand-lock paths with a shared root and secondary follow-through delays.
   - Add one glossy highlight band and some lighter brown rim strands at the tips.
   - Let locks separate and whip during the hit.
4. **Match ink and shading to the background.**
   - Use variable-width outlines: 3–4px on the outer silhouette, 1px on interior lines, thicker under overlaps.
   - Add one cel-shadow layer on skin (under chin, inner arms, back leg) in warm sienna to match the sunset light, plus a rim light on the sky side.
   - Add a soft ground shadow ellipse under her. She currently floats.
5. **Push the poses and composition.**
   - **Run:** lean the torso about 15° forward, let the hips counter-rotate, and pump the arms with opposing swing.
   - **Hit:** squash the body on impact for 2–3 frames, then stretch it into the fall.
   - **Start:** use an S-curve contrapposto stance instead of a straight vertical.
   - **Background:** desaturate and soften it about 15%, lowering detail contrast in the sidewalk band behind her, so she becomes the highest-contrast element. The tree and trash clutter currently compete with her.
   - **Bottle:** scale it down about 30%; it reads larger than her head.

## 3. Technique

**Skinned outline paths instead of rotated sprites.** Keep the bone rig, but do not render parts as separate shapes. Each frame, generate one closed bezier silhouette per limb (or for the whole body) from offset points along the bones:

- Vary the width with a per-bone profile curve (thigh, knee, calf, ankle).
- Stroke it with a variable-width brush: render the outline as a filled polygon with width modulated by curvature and normal direction.
- Then clip a shading layer inside it.

This removes seams and rigid plates, allows true squash-and-stretch by scaling the width profile, and produces the tapered ink line that separates illustration from cutout.
