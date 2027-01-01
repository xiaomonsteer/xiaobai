# claude-opus-5-5 modeling round 1

# Xiaobai Model Review, Round 1

## 1. VERDICT: 3/10

She still reads as a **paper-jointed doll built from stacked sprites**.

- **Limbs:** Every limb is a separate overlapping slab with its own full ink outline. You can see doubled contours at both shoulders, at the elbow crossings in IDLE, and at the thigh-into-dress joint in RUN CONTACT and SKID. Those overlaps are the "paper joint."
- **Dress:** It is a flat cone hung from a stick torso. There is no ribcage, no waist pinch, and no hip shelf, so the sash floats across a triangle.
- **Hair:** A single dark wedge with brush-noise edges. It has no crown volume and no skull read, and it does not frame the face.
- **Head:** Too narrow and too tall (about 1:1.5), sitting on a neck 0.6 heads long.
- **Hands:** Mitten blobs.
- **Feet:** Pointed toe wedges with no heel.
- **Ground contact:** The run poses hover 10–20 px above the line, and the shadow is disconnected.
- **HIT/FALL:** The torso is straight, not curled, and the limbs splay like a dropped puppet.

## 2. MODELING BLUEPRINT

**Proportions.** Total height is 6.0 heads, measured from the crown (0) down:

| Landmark | Head units |
|---|---|
| Chin | 1.0 |
| Shoulder line | 1.3 |
| Bust apex | 1.75 |
| Waist (narrowest) | 2.3 |
| Hip widest | 2.85 |
| Crotch | 3.1 |
| Dress hem | 3.35 |
| Knee | 4.35 |
| Ankle | 5.7 |
| Sole | 6.0 |

**Widths (in head-widths; head width = 0.82 head height):**
- Shoulders 1.35
- Waist 0.85
- Hips 1.25

**Neck:** 0.3 heads visible, width 0.38 of head width. Tilt the neck forward, with the front contour flowing into the jaw.

**Head:**
- Rebuild as a cranium mass plus a jaw wedge, with no ellipse.
- Cheek bulge sits at 0.62 of head height.
- Eye line at 0.55 of head height, eyes 0.24 head-width tall.

**Torso and dress:**
- Author the body first as one bezier mass: ribcage → waist pinch → pelvis shelf.
- Then drape the dress as an offset of that mass (+3–6% outward).
- The sash wraps the waist pinch, curving down 4° at the far side.
- The skirt hangs from the hip shelf, not the armpit. Hem is 1.5× hip width, with 3 soft folds: an S-curve hem, never straight.
- **Ban:** any straight edge longer than 0.4 heads.

**Hair:**
1. A crown mass, offset 8% outside the skull.
2. 2–3 bangs locks.
3. 2 side locks in front of the ears.
4. A ponytail of 3 overlapping tapered locks from a tie point.

Each lock has a wide root, a belly at 40%, and a tip at 10% width.

**Limbs:**
- Legs (thigh:knee:calf:ankle) = 1.0 : 0.62 : 0.72 : 0.36.
- Calf belly sits on the back edge at 30% down the shin.
- Arms (upper arm:elbow:forearm belly:wrist) = 1.0 : 0.7 : 0.85 : 0.52.
- Each limb is one continuous contour from root to extremity.
- Ink only on the silhouette. Internal overlaps get a thin occlusion line that tapers to zero.

**Hands:**
- Palm is a trapezoid at 0.35 head height.
- Thumb is a separate tapered lobe.
- Fingers are grouped as 2 masses (index + rest), tapered, never rounded blobs.

**Feet:**
- Length is 0.9 head height.
- Rounded heel, instep arch, ball bulge, and a blunt toe row angled down 15°.

## 3. POSE FAULTS

**Run contact:**
- Plant the heel exactly on the ground line.
- Front knee at 10–15° flex, not locked.
- Pelvis drops 0.1 head, torso leans 12° forward.
- The line of action is one C-curve from the back toe through the spine to the head.
- The rear leg lifts from the toe, knee at 100°.

**Run passing:**
- The support foot is flat and the support knee bent 25°. This is the lowest body point.
- Swing foot tucked under the hips.

**Run push:**
- Body at its highest, 0.15 head up.
- The push leg is fully extended through the toe, which still touches the ground.

**Arms (all run keys):**
- Arms counter-swing the legs, with elbows at 80–90°.
- The near arm overlaps the torso and foreshortens by 20%.

**IDLE:**
- Weight on one leg, so hips tilt 6° and shoulders counter-tilt 4°.
- One hand at the hip, one hanging loose.
- No crossed forearms.

**FALL:**
- Back arched 30°, head snapped back, hair trailing opposite the motion.
- Knees bent asymmetrically (one 120°, one 60°).
- Contact at the shoulder blade plus the hip, resting on the ground.
- The squash key compresses the torso by 15% vertically.

## 4. CONSTRUCTION SPECS

Both specs use a 0–100 box.

### (a) Front leg, run contact

Box top is the hip and box bottom is the ground, at y = 100. List points clockwise.

**Front contour:**

| Point | Coordinates |
|---|---|
| Hip front | (38, 2) |
| Thigh bulge | (52, 18) |
| Knee top | (66, 44) |
| Kneecap bump | (70, 50) |
| Shin | (76, 70) |
| Ankle front | (84, 86) |
| Instep | (94, 88) |
| Toe tip | (99, 94) |
| Toe underside | (96, 98) |

**Back contour:**

| Point | Coordinates |
|---|---|
| Ball of foot | (88, 99) |
| Heel | (76, 100) |
| Heel back | (74, 93) |
| Achilles | (75, 84) |
| Calf belly | (66, 64) |
| Back of knee | (58, 52) |
| Hamstring | (44, 34) |
| Buttock root | (20, 10) |

**Widths, perpendicular to the bone:**
- Thigh root 20
- Knee 12
- Calf 14
- Ankle 7

### (b) Idle dress

The box top is the neckline. Weight is on the viewer's left leg.

**Left edge, top to bottom:**

| Point | Coordinates |
|---|---|
| Strap | (34, 0) |
| Armpit | (26, 12) |
| Bust | (27, 24) |
| Waist | (33, 40) |
| Hip shelf (raised side) | (22, 54) |
| Skirt | (14, 80) |
| Hem corner | (8, 96) |

**Right edge, top to bottom:**

| Point | Coordinates |
|---|---|
| Strap | (62, 0) |
| Armpit | (72, 13) |
| Bust | (71, 25) |
| Waist | (66, 42) |
| Hip (dropped side) | (76, 58) |
| Skirt | (84, 82) |
| Hem corner | (90, 92) |

**Hem, running right to left:**
- (90, 92) → (74, 100) → (58, 94) → (44, 100) → (26, 95) → (8, 96)
- This gives 2 fold dips. The back hem is visible at y = 90 between x = 40 and x = 60 as a darker inner shape.

**Sash:**
- Top edge runs from (33, 38) to (66, 41).
- Thickness is 6.
- Bow knot at (64, 44), with tails falling to (70, 60) and (62, 64).
