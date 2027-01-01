# Target spec — from text-to-image references (2027-01-01)

Refs (Muse image model, all three inspected, all chosen):
- `refs/ref-design-sheet.webp` — 6 poses, consistent character. CHOSEN as primary target.
- `refs/ref-run-closeup.webp` — single sprint close-up. CHOSEN for run pose/hair/dress motion.
- `refs/ref-scene.webp` — in-scene street mock. CHOSEN for overall look only (background out of scope this round).

Reference flaws to IGNORE: ink is thinner/more anime than Hobo target (keep our bolder ink);
proportions ~6.5 heads (we stay ~5.7–6.0 for game readability, but move toward longer legs /
smaller head); dress straps/bust more revealing than canon (keep tasteful, straps ok);
design-sheet run poses 2 and 3 are near-duplicates; scene background far more painterly
than code-drawn game can match (not the target this round); hair in refs is brown, ours
dark plum-brown — keep ours, borrow the construction not the exact color.

## What the target actually is (gap vs current model sheet)
1. HAIR IS THE BIGGEST MASS. In refs hair is a huge flowing volume: crown height above
   skull, width ~1.6x head, length to waist/hip, built from 3–5 overlapping tapered
   strand-clumps with curved S-silhouettes, pointed separated tips, a bright top highlight
   band following the flow, and in run it streams horizontally well behind the body with
   wave undulation. Current: straight vertical slab with hooked bottom, no flow, no clumps.
2. FACE IS 3/4-PROFILE, NOT FRONTAL. Small pointed chin, tiny nose bump on the front
   contour, one big near eye + smaller far eye, brow line, mouth small near front edge.
   Current: round frontal face, both eyes equal, features centered — doll read.
3. DRESS IS CLOTH. Fitted bodice with soft bust curve, defined narrow waist with red sash
   + long fluttering sash tails, skirt flares in overlapping fold lobes with deep curved
   fold shadows, hem is a wavy scalloped edge that lifts/streams in run. Current: stiff
   A-line slab, hem points, sash tails tiny.
4. LEGS LONG AND TAPERED. Thigh full at top, smooth knee, calf belly, very narrow ankle,
   elongated bare foot with toe row. Legs ~half total height. Current: thin, bent-stick
   knees, feet short.
5. ARMS SLIM WITH REAL ELBOW. Upper arm soft, forearm taper, small hand; run arms pump
   with ~90° elbows, fists near chest/hip height. Current: arms hang/park, hands mitteny.
6. POSES HAVE LINE OF ACTION. Run: torso pitched ~25–30°, head forward of pelvis, front
   thigh near horizontal in push, back leg fully extended toe-off, hair/skirt/sash all
   streaming opposite. Idle: contrapposto, hands clasped at chin looking up. Skid: lean
   back, arms thrown up/back, hair surging forward. Fall: limp S-curve on ground, hair
   fanned. Win: airborne, arms up, legs tucked asymmetric.
7. SHADING: warm cel shadow on back/under masses, bright rim on front/top edges, hair
   highlight band, dress fold shadows warm grey-lavender. Ink bold but tapered, heavier
   on back/lower silhouette.

Success test: model sheet silhouette + masses recognizably approach ref-design-sheet
poses; hair/dress read as flowing cloth/hair, not slabs; face reads 3/4; no wooden/
geometric/paper-joint read at game size.
