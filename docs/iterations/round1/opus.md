# claude-opus-5-5 round 1

# Xiaobai, Round 1 Critique

## 1. Verdict: **4/10**. She still reads as a rigged paper doll.

These parts cause the wooden, geometric read:
- **Arms (start pose):** Upper arm, forearm and hand are separate rigid tubes with visible seam caps at shoulder and elbow. The elbow bend is a hinge, not a flex. The hands are lumps with no fingers.
- **Legs (hit pose):** The kicked leg is a straight cylinder with no knee, calf or ankle curve. The whole torso tilts as one plank.
- **Hair:** One flat dark slab hanging behind the body like a cape. There are no locks, no tip taper and no highlight, so it reads as a cutout layer.
- **Dress:** A trapezoid with a horizontal red band. The hem is a straight line with no flare, folds or overlap with the legs.
- **Line weight:** Her outline is thin and uniform. The background has fatter ink lines, so she looks pasted on.
- **Run frame:** She is ghosted and blurred, with feet together and an upright spine. It reads as sliding, not running.

## 2. Top Fixes

1. **Continuous limbs.** Kill the segment sprites.
   - Draw each arm and leg as one closed bezier path per frame from the bone points.
   - Shape: taper thigh to knee to calf bulge to thin ankle, and shoulder to forearm to wrist.
   - At bent joints, pinch the inside edge and round the outside so it flexes like an elbow, not a hinge.
   - Give hands a 3-lobe mitten with a separate thumb.

2. **Hair as 6–8 clumped locks.**
   - Each lock is a curved teardrop path ending in a sharp tip.
   - Vary lengths and overlap some in front of the shoulder.
   - Add one light crescent highlight band across the crown.
   - Drive tips with spring lag (velocity-based offset) so they trail during runs and whip on hits.

3. **Dress and shading pass.**
   - Flare the hem into a wavy, scalloped edge with 3–4 fold lines.
   - Drag the hem backward based on run speed, and let it lift and billow on the hit.
   - Add a 2-tone cel shadow (cool lavender on the white) under the chest, on the back side and under the skirt on the legs.
   - Add a warm sunset rim light on her leading edge to tie her to the sky.

4. **Ink line matching the background.**
   - Use a variable-width outline: thick (3–4px) on outer silhouette and underside edges, thin (1px) on interior lines.
   - Use dark warm brown, not black, to match the brick line work.
   - Add a soft contact shadow ellipse under her feet; right now she floats.

5. **Poses and composition.**
   - **Run:** 15° forward lean, opposite arms pumping, legs with clear contact, down and passing frames, and a bounce on the head. Remove the blur ghosting and replace it with 2–3 speed lines.
   - **Hit:** S-curve spine, head snapped back, hair whipping forward, knees buckling, with a squash on impact then a stretch.
   - **Background:** The bunting shields sit at her eye level in saturated teal, yellow and pink, at the same value as her, so they fight her silhouette. Desaturate them 30% and push them darker, or move them higher.
   - Slightly darken and desaturate the whole midground so her white dress is the brightest shape on screen.

## 3. Technique

**Skinned outline paths:** for each body part, compute left and right offset points along the bone chain using a width profile (an array of radii per segment). Join them into one smooth closed path with Catmull-Rom curves, then fill it and stroke it with a variable-width outline. The outline is the filled path drawn 2px larger underneath in brown.

This removes every joint seam and gives organic tapering. Redrawn each frame (or baked to a Phaser Mesh or RenderTexture), it lets squash-and-stretch deform the silhouette itself instead of rotating rigid pieces.
