You are a character-design / animation modeling director. Round 1 of 5 polishing ONLY the character model of "Xiaobai" (background/gameplay are out of scope; the attached sheet isolates her on neutral ground: idle, run contact/passing/push, skid, hit/fall, win jump, head close-ups, same scale, ground line marked).

Character canon: slim fair-skinned girl, long dark hair, barefoot, white short dress with red sash/bow, big expressive eyes, front teeth near normal size, tasteful. Style: Hobo (Flash game) homage — bold ink, slapstick squash-and-stretch — but she must read as a polished illustrated character, NOT wooden mannequin, NOT geometric shapes, NOT paper-jointed doll. The user rejected earlier versions for exactly that and now says the modeling itself must change.
Technique constraints: all code-drawn in Phaser (per-frame filled bezier contour masses interpolated between authored key poses; cel shadow/rim/occlusion; variable-width ink). No raster illustration assets. Banned: capsule limbs, circle/ellipse primitives as final forms, uniform-width tubes, joint seam rings, mitten hands, paddle feet, bell/triangle skirt, blade hair, symmetrical idle.
Priorities, in order: 1) silhouette + proportions, 2) pose construction (weight, line of action), 3) face/hands/feet modeling, 4) shading/line finish.
Round notes (what changed / faults already seen):
Baseline sheet = current shipped model (continuous bezier limb envelopes +
SVG head texture + one-piece dynamic dress). Faults I already see: neck long
and thin, head elongated, dress reads as a bell/triangle with no torso/hip
mass inside, hair is one dark blade, arms thin tubes with mitten-ish hands,
legs lack thigh/calf volume change, feet pointy, idle arms tangled, run
poses float above ground line with no weight. This round: give me the
modeling blueprint to rebuild her proportions/masses, not surface tweaks.

Answer in English, 500-700 words max, priority order, blunt, no praise padding:
1. VERDICT + score 1-10 (10 = fully illustrated character model). Where exactly does she still read wooden/geometric/paper-jointed? Name the exact mass/contour/pose.
2. MODELING BLUEPRINT for the worst parts: proportions in head-units (state your target total height in heads and where waist/hip/knee/shoulder land), silhouette landmarks, and how torso/dress mass, hair mass, arms, legs, hands, feet, face should be constructed — shapes to use, shapes to ban, width ratios (e.g. thigh:calf:ankle).
3. POSE FAULTS: run cycle + fall — weight, line of action, limb overlap/foreshortening, ground contact. Concrete joint/angle corrections.
4. SKETCH IN WORDS: give a coordinate-level construction I can test in code for (a) one leg in run-contact pose and (b) the dress silhouette in idle — landmark points/widths in a 0-100 box, front/back edge asymmetry included. I will implement and screenshot-test it; be precise rather than poetic.

