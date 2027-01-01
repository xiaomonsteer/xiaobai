# Commission: rewrite ONLY the two arms in the settled fall pose. Return data, not advice.

You are editing modeling data for a 2D cartoon rig (Phaser canvas, hand-drawn
contour masses). Images attached: (1) current settled fall close-up,
(2) reference design sheet (target style; its fall pose is the rightmost/
fallen figure). The user looked at image 1 and said the arms are still off.

## What reads wrong now
- Far arm: stiff straight diagonal raised in the air, hand splayed — posed,
  not limp. It hovers; nothing rests on the ground.
- Near arm: upper arm reads as a triangular flap over the sash, forearm a
  long straight bar along the ground. Elbow barely reads.
- No noodle-limp gravity in either arm; wrists/hands are stiff and splayed.

## Target
A truly knocked-out girl settled on the ground (X eyes, tongue out — face
unchanged). BOTH arms settle ON the ground plane. Elbows softly bent at
DIFFERENT angles (asymmetry), wrists flopped, fingers loosely curled (not
splayed stiff), palm orientation asymmetric between the two hands. Upper
arms emerge naturally from the shoulders/dress. Far arm may flop past/behind
the head resting on the ground or partly behind hair — but some readable
part (forearm/hand) should still show; it must not hover. Near arm should
read as a bent limp arm, not a flap + bar. Hobo-style slapstick, but gravity
wins: everything that can touch the ground, does.

## Coordinate system and format (exact)
Design units, ground y=0, up is negative y. Body landmarks in the settled
fall (DO NOT move these): pelvis(-20,-48) chest(-138,-56) neck(-184,-60)
head(-236,-58). Hair pools on the ground left of/around the head, tips
reaching about x=-400, bottom edge clamped at y=-3.
Current arm lines in POSES.hitFall (replace these two lines only):
    shN: P(-150, -62), elN: P(-86, -16), wrN: P(-2, -10), handN: 0.05, fistN: 0.15,
    shF: P(-150, -72), elF: P(-206, -134), wrF: P(-282, -168), handF: 2.9, fistF: 0.1,
P(x,y) is a point. sh/el/wr = shoulder/elbow/wrist. handN/handF = direction
fingers point, radians, 0 = +x (right), +PI/2 = down, PI = left.
fistN/fistF 0..1: 0 = fingers fully splayed open, ~0.4 = loosely curled,
0.9 = tight fist. Segment lengths in this rig: upper arm and forearm are
each ~80-92 units in every other pose — keep both segments in that range
for both arms (no stretching/shrinking limbs).
Rendering: each arm is a tapered contour mass through shoulder-elbow-wrist
stations (deltoid root radius ~22, elbow ~12, wrist ~6.5), hand drawn at
wrist along handAng. Draw order: far arm first, then hair, legs, dress,
head, then near arm on top of dress. So the far arm is occluded by the hair
pool and dress where they overlap; the near arm covers the dress/sash.
Wrist/hand resting on ground: wrist y around -8..-20 reads grounded given
hand size; fingers pointing down (+PI/2) will cross the ground line.

## Return exactly this, in priority order
1. The two replacement lines (shN..fistN and shF..fistF) in the exact format
   above, ready to paste. Nothing else in the pose changes.
2. Segment lengths you used (4 numbers) and elbow bend angles, so I can
   verify.
3. At most 6 short lines: where each arm rests, palm orientation, why it
   reads limp. Flag any assumption.
If and only if the far arm cannot read without it, you may additionally
propose ONE small layering change (e.g. draw far arm after hair in fallen
state) with exact placement — mark it OPTIONAL.
Keep the whole reply under ~350 words plus the data lines.
