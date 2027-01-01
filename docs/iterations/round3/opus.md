# claude-opus-5-5 round 3

## 1. VERDICT: 4/10. She still reads as a rigged paper doll, not an illustrated character.

The head and face are fine. Everything below the collar gives away the cutout rig:

- **Legs:** uniform-width tan tubes with no calf, knee, or ankle shape. They are stacked capsules with visible pivot seams at the knee. In r3-start they are two rigid parallel sticks ending in flat, splayed "duck" feet, a mannequin stance.
- **Arms:** thin constant-width tubes bent at a hard angle, like a paper-fastener joint. The hands are mitten blobs.
- **Dress:** a symmetric bell/trapezoid that doesn't react to the stride. In the run it hangs like a lampshade instead of flaring back.
- **Hair:** one flat dark slab with a single alpha gradient. There are no strands, rim light, or clumps.
- **Line weight:** the background uses bold dark ink outlines, but she has thin, faint, or no outline. She looks pasted on, a different art system.
- **r3-hit:** the torso folds at a hinge with one leg thrown out perfectly straight. It reads as a dropped puppet, not slapstick squash.

## 2. TOP FIXES

1. **Replace limb capsules with continuous tapered paths.** Draw each leg as one closed bezier outline per pose: thigh → knee pinch → calf bulge (back side) → thin ankle → foot with heel, arch, and toe. Deform or swap the path per frame instead of rotating rigid segments. This removes the visible pivot seams. Give arms a soft elbow and a wrist taper, and shape hands with a thumb and finger clusters.
2. **Match the ink line to the background.** Use a dark brown (#3a2218) outline at 3–4px, with variable width: thicker on the underside and outer contour, thinner inside. Add interior contact lines where fabric meets leg, at the knee crease, and where hair overlaps the face. This single change unifies her with the Hobo-style world.
3. **Give the dress and hair motion.** The skirt hem should be a wavy 5–7 point bezier that trails opposite the run direction. Push it 20–30° back in the run, and blow it up and open in the hit. Split the hair into 4–6 overlapping clump shapes with pointed tips, secondary motion lagging 2–3 frames, and one cool rim-light stroke.
4. **Push the poses with squash-and-stretch.** Run: a forward lean of about 15°, with the contact leg compressed and the trailing leg stretched 110%. Start: weight on one hip (contrapposto), toes pointing the same way, not splayed. Hit: squash the whole body 80% vertically on impact, then stretch on the recoil. Cross the eyes, flail the arms curved rather than straight, and cock the head back. Currently she is stiff in all three.
5. **Fix background contrast and readability.** The white dress sits on a beige and brick midtone, so she disappears. Darken or desaturate the background behind the play lane by about 15%, or add a soft dark vignette band at her height. Make the bottles bigger, about 1.5× the current size, with a green glass highlight and a motion trail. The threats are currently invisible, and the balcony guys read as static stickers. Also add a contact shadow ellipse under her feet; she floats.

## 3. TECHNIQUE

**Painted-shape layering on bezier silhouettes:**
1. Draw each body part as a single bezier outline.
2. Fill it with a flat base.
3. Clip a second, offset copy of the same path in a darker multiply tone to create the shadow side (a form shadow along one edge, not a gradient).
4. Add one light highlight stroke.
5. Finish with the variable-width ink stroke on top.

Because every part is an organic path with a one-sided shadow, the form reads as volume rather than geometry. This is the core difference between "illustrated" and "cutout," and it is fully doable in SVG or canvas.
