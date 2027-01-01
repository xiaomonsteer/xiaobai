# Art iterations — external critique rounds

User verdict on v1 (2027-01-01): still wooden/geometric. Five rounds were
run: build -> screenshot (run/start/hit) -> both models critique the actual
screenshots -> apply. Full briefs/replies/usage/screenshots per round in
`roundN/`. Scores are the models' own "illustrated vs wooden" ratings.

## Round 1 — Phaser migration + SVG part rig (Opus 4/10, Sol 5/10)
Both: segmented tube limbs with seam caps, trapezoid dress, hair slab,
thin uniform outline, run reads as sliding. Both prescribed the same fix:
continuous per-frame bezier limb silhouettes around the joint chain.
Applied in round 2 (technique pivot, not shape nudging).

## Round 2 — continuous limb envelopes, dynamic skirt, spring hair locks (5/10, 6/10)
Better, still paper-doll: limbs too narrow/constant, skirt a pleated fan,
mitten hands, paddle feet, hair blade, background competing.
Applied: wider tapered radii, asymmetric scalloped hem with fading folds,
4 broad hair locks, character +15% scale, background desaturated/darkened,
neighbors varied, bottle motion ghosts, idle contrapposto.

## Round 3 — (Opus 4/10, Sol 5/10)
Sleeve-cap ovals pasted on, duck feet, bell skirt, hit = dropped puppet.
Applied: sleeve caps removed, feet shortened with concave arch, knee pinch
+ calf bulge offset, skirt hip bow, bottle 1.4x, lane darkened, dust cut.
Rejected: none outright; "contact shadow missing" was already present but
too faint — strengthened instead.

## Round 4 — (5/10, 6/10)
Skirt still triangular bell, head big on tiny torso, hair ribbon, idle
symmetrical. Applied: dress rebuilt as ONE dynamic shoulder-to-hem
silhouette with sash/knot/tails, head smaller, 3 hair masses, hand-on-hip
idle, speed lines, graffiti muted further.

## Round 5 — (5/10, 6/10)
Both agree: no longer a wooden mannequin; still jointed-paper in places —
run legs, dress bell, hair blade, busy background. Their prescribed
technique is the one already in use; remaining gap is finish level.
Final polish applied from this round: bottle scaled down, hair highlight
bands, curved fold strokes instead of wedges, stronger ground shadow,
background softened, run lean increased, hit skirt crumple.
Honest status: improved substantially over v1, not yet fully illustrated;
the user is the judge.

## External model cost (list price, no cache hits reported)

| Round | Model | Input tok | Output tok | Thinking tok | Cost |
|---|---|---|---|---|---|
| 1 | claude-opus-5-5 | 4080 | 2057 | 676 | $0.0575 |
| 1 | gpt-6.1-sol | 3582 | 720 | 0 | $0.0144 |
| 2 | claude-opus-5-5 | 4080 | 1806 | 258 | $0.0524 |
| 2 | gpt-6.1-sol | 3582 | 740 | 0 | $0.0146 |
| 3 | claude-opus-5-5 | 4080 | 1571 | 228 | $0.0477 |
| 3 | gpt-6.1-sol | 3582 | 715 | 0 | $0.0143 |
| 4 | claude-opus-5-5 | 4080 | 1627 | 311 | $0.0489 |
| 4 | gpt-6.1-sol | 3582 | 749 | 0 | $0.0147 |
| 5 | claude-opus-5-5 | 4080 | 1792 | 375 | $0.0522 |
| 5 | gpt-6.1-sol | 3582 | 697 | 0 | $0.0141 |
| **Total** | | | | | **$0.3308** |

Prices: claude-opus-5-5 $4/$20 per 1M in/out; gpt-6.1-sol $2/$10.
All 10 calls succeeded first attempt; no failed/truncated attempts.
