# Character modeling iterations — external critique rounds

User verdict on the Phaser rework (2027-01-01): "感觉建模需要改" — the
character modeling itself needs changing; polish it separately with the
other two models. Five rounds: model sheet (dev page
`tools/model-sheet.html`, Xiaobai large on neutral ground, key poses +
head/hand/foot close-ups) -> both models critique the sheet -> apply.
Briefs/replies/usage/sheets per round in `roundN/`. Scores are the
models' own "illustrated vs wooden/paper" ratings. Before/after sheets:
`sheet-before.png`, `sheet-after.png`.

## Round 1 — baseline sheet (Opus 3/10, Sol 3/10)
Bobblehead on a long neck, dress = cone on stick torso, hair = one blade,
tube limbs, mitten hands, wedge feet, run poses floating. Convergent
blueprint: 5.5–6 heads, neck 0.22–0.3 heads, waist 2.3 / hip 2.85 /
knee 4.2 heads, torso mass first then dress draped over it, limb width
ratios, run-key weight corrections. Both gave coordinate-level leg +
dress constructions; tested in the rebuild (landmarks/widths adopted,
exact coordinates adapted to the pose-morph system).
Rejected: Opus ponytail — canon is loose long hair + bow.

## Round 2 — pose-contour morphing rebuild (4/10, 5/10)
New rig: authored key poses (idle, 6-key run, skid, hit, win) morphed,
5.7 heads, asymmetric limb profiles, crown/bangs/side lock + separated
back locks, wedge-palm hands, heel/arch/ball feet. Critique: hair locks =
cape/tentacles, dress shading grey, bodice cylinder, fall = plank.
Applied: hair = one back curtain to hip + 2 subordinate locks, warm
lavender shadow only in fold valleys, bust step + lumbar curve, run keys
re-posed (pitch, recoil, knee drive, elbows 90°), twisted fall settle.

## Round 3 — (5/10, 5/10)
Hair curtain wings out behind skirt ("second butt"), arms parked at sash,
knee = tube bend, grey band, fall dress = flat slab.
Applied: curtain narrowed inside body envelope, grey band deleted, chest
point removed, skirt narrower/curved, strict arm opposition, stronger leg
taper, skid arms back/up, fall skirt tent peak + hair fan gaps.
Rejected: Opus 6.5 heads vs Sol 5.5 — kept 5.7; proportion churn was not
fixing construction.

## Round 4 — (5/10, 6/10)
Hair still a detached slab at hip level (root cause found: the dress
layer covered the curtain's middle, leaving only the bottom wing visible),
shoulder paper-joints, rigid torso rectangle, idle mannequin.
Applied: hair layer moved OVER the dress back so crown->waist connects in
every pose, subordinate locks removed, deltoid teardrop + armhole curve,
waist pinch + dipping sash, idle contrapposto, push toe contact, skid
hand behind head, fall inner shadow.

## Round 5 — sheet + in-game (5/10, 6/10)
Hair connection fix confirmed by both. Remaining, priority order:
torso-pelvis-dress continuity, leg construction (knee notch, straight
shin), deltoid patch still reads separate, hair lower contour hooked,
hands/feet clusters. Final polish applied after this round: deltoid decal
removed (arm root contour widened instead), brown hand/heel blotches
faded, hair lobe tips unequal soft points, hem scallops strengthened.
Honest status: no longer wooden/geometric — proportions, neck, torso mass
and hair connection are fixed — but still paper-jointed in places
(shoulders, knees, hands, fall dress). The user is the judge.

## External model cost (list price, no cache hits reported)

| Round | Model | Input tok | Output tok | Thinking tok | Cost |
|---|---|---|---|---|---|
| 1 | claude-opus-5-5 | 2946 | 3444 | 661 | $0.0807 |
| 1 | gpt-6.1-sol | 2373 | 1164 | 49 | $0.0164 |
| 2 | claude-opus-5-5 | 2980 | 2781 | 273 | $0.0675 |
| 2 | gpt-6.1-sol | 2406 | 1044 | 0 | $0.0153 |
| 3 | claude-opus-5-5 | 2993 | 2564 | 301 | $0.0633 |
| 3 | gpt-6.1-sol | 2403 | 1052 | 13 | $0.0153 |
| 4 | claude-opus-5-5 | 3011 | 2555 | 360 | $0.0631 |
| 4 | gpt-6.1-sol | 2415 | 1112 | 51 | $0.0159 |
| 5 | claude-opus-5-5 | 4306 | 2795 | 553 | $0.0731 |
| 5 | gpt-6.1-sol | 3632 | 1052 | 15 | $0.0178 |
| **Total** | | | | | **$0.4284** |

Prices: claude-opus-5-5 $4/$20 per 1M in/out; gpt-6.1-sol $2/$10.
All 10 calls succeeded first attempt; no failed/truncated attempts.
