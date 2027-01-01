# gpt-6.1-sol round 4

## 1. VERDICT

**6/10 — partially illustrated, but still visibly assembled from cutout parts.** The face and hair move beyond “wooden mannequin”; the body does not.

The biggest offenders:
- **White skirt:** a rigid triangular bell with a straight-looking hem, hard wedge-shaped gray shadows, and little relationship to the pelvis or motion.
- **Arms:** narrow tubes with abrupt bends; the extended hand reads as a mitten attached to a stick wrist.
- **Legs and feet:** sausage-like segments with rounded caps. In the run image, the supporting foot hangs like a hooked appendage rather than showing ankle, heel, arch, and toes.
- **Torso:** a small stiff white panel between head and skirt. The waist ribbon emphasizes the separate-piece construction.
- **Hair:** the long rear lock behaves like one thick, pointed ribbon. In the hit pose it becomes an angular plank.

The hit image exposes the rig most clearly: rotating disconnected-looking parts creates a fallen doll, not a body reacting to impact.

## 2. TOP FIXES — PRIORITY ORDER

### 1. Replace the skirt triangle with deforming cloth
Build the dress as a **single curved silhouette from shoulders through waist to hem**, not bodice plus cone. Narrow the waist asymmetrically; let the skirt bulge over one thigh and trail behind the other. Use a scalloped, shallow S-curve hem with three unequal folds. Replace gray triangles with curved, tapered fold shadows originating at the waist and compression points. During running, lift the trailing hem and compress the leading side.

### 2. Redraw limbs with anatomical transitions
Use closed Bézier contours with **unequal widths**: fuller upper thigh, narrower knee, calf bulge, tapered ankle; upper arm tapering into elbow and forearm. Make elbows and knees bends in the contour, not joints between capsules. Draw feet with a heel bump, concave arch, forefoot pad, and one grouped toe contour. Give hands a thumb notch and a curved finger group; eliminate the bulbous mitten tips.

### 3. Make head, neck, shoulders, and hair one coherent figure
The large head on the tiny torso reads doll-like. Slightly reduce the head or lengthen the ribcage; expose a short neck flowing into sloped shoulders. Keep the facial detail, but soften the jaw-to-chin transition. Split the rear hair into **three overlapping curved masses** with different lengths and delayed motion. Add a broad muted highlight following volume—not thin decorative stripes.

### 4. Rebuild the run and hit silhouettes
Run: tilt chest forward, rotate pelvis against shoulders, separate knees, and clearly distinguish a planted/pushing foot from a recovering foot.  
Hit: lead with a compressed shoulder and bent torso; lag the head, hair, and skirt behind. Bend one knee sharply and extend the other. Keep hands away from body contours so the fall reads instantly.

### 5. Reduce scenery competition
Bright crowned bins and arrow-like decorations compete with the actual bottle threat. Lower their saturation and outline contrast. Use fewer, larger grime patches near ground level. Give thrown bottles a readable bottle silhouette and short directional streak; don’t let the white impact puff be the only legible hazard.

## 3. TECHNIQUE

**Skeleton-driven continuous Bézier skinning.** Generate limb contours from joint positions and variable-width cross-sections, then join them with smooth tangents. Deform the dress and hair with secondary control points. Paint curved shadow shapes inside these silhouettes. This preserves code-based animation while replacing hinged polygons with continuous flesh, cloth, and hair.
