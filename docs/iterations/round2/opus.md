# claude-opus-5-5 round 2

**1. VERDICT: 5/10. Better than a mannequin, but still reads as a rigged paper doll.**

The head, face and hair are now illustrated. Everything below the neck is still "segments on pivots." The specific culprits:

- **Arms:** uniform-width tubes with no elbow bend, no forearm taper, and mitten-blob hands with no thumb. This is the single worst offender. In the start pose, both arms stick out like a cutout's tabs.
- **Legs:** straight constant-width cylinders with a hard seam at the knee, and tiny wedge feet. In the hit frame, the legs visibly detach at the hem, which screams "separate sprite parts."
- **Dress:** a flat symmetric bell or trapezoid with evenly spaced pleat lines. It doesn't react to motion, with no lag, flare or wind. Its hem is a clean arc, which is geometric.
- **Line weight:** the girl's outline is thin and uniform. The background has heavier, wobblier ink. She looks pasted onto the scene, not part of it.
- **Hit pose:** the whole body is rigidly rotated about 30° as a unit. There's no squash or whip, and the hair and dress don't respond. Slapstick needs deformation, not rotation.
- **Shading:** flat fills, barely any form shadow. There's no core shadow on the skirt folds, limbs, or under the chin.

**2. TOP FIXES**

1. **Limbs as tapered, bent strokes, not tubes.**
   - Draw each arm and leg as a single path (upper plus lower) with a bezier control point at the joint. Width should be about 1.0× at the shoulder or hip, 0.6× at the wrist or ankle, with a calf and forearm bulge.
   - Replace the blob hands with a 4-point shape: palm, thumb notch, finger wedge.
   - Give the feet a heel, an arch curve and a toe bump, at about 1.5× the current length.
   - Never show a straight limb. Always use a slight S or C curve.

2. **Make the dress a secondary-motion cloth.**
   - Build the hem from 6–8 points driven by velocity. It should trail behind when she runs and flip up on a hit.
   - Fold lines should radiate from the waist sash, at uneven spacing.
   - Add a darker underside band (about 15% darker, multiply) inside the hem for volume.

3. **Shading and ink pass on the character.**
   - Use a 2-tone cel shade on every part, with the light from the upper-left matching the sunset: a core shadow on the back leg and arm, the skirt's right side, the neck, and under the bangs.
   - Use variable-width outlines: 3–4px on outer contours and at overlaps, 1.5px on interior lines.
   - Add a warm rim light on the right edge (orange, 30%).

4. **Real squash-and-stretch poses.**
   - **Hit:** compress the torso about 20% vertically. Snap the head back past the spine. Hair should whip forward as a separate flying mass, one leg kicked high, arms flailing at different angles.
   - **Run:** lean forward about 15°. The front knee should be high, the back leg fully extended with the toe pointed, and the arms opposing the legs.
   - **Idle/start:** contrapposto, with weight on one hip, one knee bent, and the hands doing something like clutching the sash.

5. **Background and composition.**
   - The two balcony men are identical mirrored copies. Vary their pose and size, and show one mid-throw with a visible bottle arc.
   - Bottles currently just lie on the ground. Make threats airborne and readable, with an outline plus a motion smear.
   - Knock the background down about 20% in saturation and contrast behind the play lane, or add a slight blur or haze so she pops.
   - Add a soft contact shadow ellipse under her feet.
   - Replace the grey circle dust with irregular puffs.
   - Scale her up about 15%.

**3. TECHNIQUE: variable-width brush strokes.**

Render each limb, hair lock and dress edge from a spine polyline of about 5–8 points along the rig bones. Extrude a variable-width ribbon along it using a width profile per part, for example a taper function of t. Fill it, then stroke the outline with a slightly jittered, pressure-varying width. Smooth with Catmull-Rom.

This eliminates every primitive (no circles, rects or ellipses) and gives organic taper, bent joints and ink-like lines automatically. It also lets you deform the spine for squash-and-stretch instead of rotating rigid parts.
