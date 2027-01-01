# gpt-6.1-sol round 1

## 1. VERDICT

**5/10 — partly illustrated, still visibly assembled from cutout parts.** The face and hair have drawn detail, but the body does not sustain that treatment.

The main offenders:
- **Dress:** a stiff white trapezoid with narrow triangular pleats. Its straight hem and rigid flare read as a paper skirt, particularly in the hit pose.
- **Arms:** pale tubular segments with abrupt elbow bends; hands appear attached rather than emerging from wrists. In the run frame, the overlapping hands become an unreadable beige knot.
- **Legs and feet:** nearly uniform-width limbs, hard joint changes, and flat, paddle-like feet. Barefoot anatomy is not convincing.
- **Hair:** long pointed ribbons with little volume, moving as separate blades rather than one heavy, flexible mass.
- **Torso:** the bodice, waist band, and skirt look stacked together instead of wrapping a rib cage and pelvis.

The hit frame exposes the construction most strongly: rotating rigid pieces is not squash-and-stretch.

## 2. TOP FIXES

### 1. Replace segmented limb outlines with continuous anatomical contours
Draw each shoulder–upper arm–elbow–forearm chain as **one closed Bézier silhouette**, using rig joints only as internal guides. Taper wrists and ankles; give elbows and knees slight asymmetric bulges. Add a thumb wedge and one grouped finger contour rather than tiny disconnected bumps. Feet need heel, arch, ball, and a short toe cluster—not a flat sole with a rounded end.

### 2. Make the dress cloth, not a triangle
Give the bodice curved side seams and a soft shadow beneath the bust. Connect the waist to a visible pelvic volume. Replace straight skirt edges with bowed curves; make the hem an irregular shallow wave. Use **three or four curved folds originating at the waist**, widening downward. During running, let the trailing hem lag; during impact, compress the waist and swing the skirt around the hips instead of rotating the entire trapezoid.

### 3. Give skin and hair coherent volume
Use a warm skin base, one broad translucent shadow shape, and restrained highlights. Shadow the far arm, underside of chin, inner thigh, and overlapping limbs consistently. Build hair from **one rounded crown and two or three broad flowing locks**, with curved interior strand lines. Remove most needle tips. Keep facial strokes thinner than the silhouette so the eyes do not overpower the head.

### 4. Break the background’s clean rectangle-and-polygon language
Windows, brick rows, boxes, and hanging flags are too orderly. Add uneven mortar, chipped plaster silhouettes, bent sign corners, stained awnings, and crooked frame edges. Desaturate the orange façade and foliage; reduce background outline contrast. The white dress should read immediately without competing against dozens of equally emphatic edges.

### 5. Redraw poses around weight and action
The run pose is an airborne hop, not a forceful sprint. Lean the chest forward, counter-rotate shoulders and hips, extend one rear leg, and clearly separate the arm silhouettes. For impact, bend the spine into a C-curve, buckle one knee, and let head and hair lag behind the torso.

## 3. TECHNIQUE

**Pose-driven Bézier envelope drawing:** retain the Phaser skeleton, but regenerate continuous body contours around its joints each frame. Move curve handles with bend angle, compression, and velocity. This preserves animation control while replacing rotating cutouts with deforming illustrated silhouettes.
