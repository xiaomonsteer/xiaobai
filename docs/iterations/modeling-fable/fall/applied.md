# Fall pose by Fable — discussion draft (2027-01-01)
User: “摔倒不对劲 干脆让贵模型做一个送回来”. Discussion gate: NOT integrated
into live game, NOT published, homepage untouched. Local js/rig.js only.
Other poses unchanged (diff vs rig-before.js touches hitSquash/hitFall,
fallen hair branch, dress hit snippet only). tools/fall-sheet.html added
(dev close-up), tools/model-sheet.html HIT panel offset/scale fixed,
tools/consult-fable.py accepts named output dir.

Faults in old fall: arms raised like surrender, body floating (hem -12),
hair two horizontal spikes, knees jacked in air, skirt tucked, no weight.

Fable claude-fable-5-2, small chunks, both attempts HTTP 200 end_turn, no cache:
- Round 1: in 7751 / out 6055 / think 4074 = $0.3042. Sent complete
  hitSquash+hitFall, fallenHair (7 locks), dressHit. Applied raw
  (fall-fable-raw.png): settled weight/contact/near arm/legs fixed, but
  hair still 3 blades, far arm buried, skirt long tube to knees,
  sash tails spiked below ground.
- Round 2: in 4733 / out 4362 / think 2437 = $0.2123. Sent rendered
  round-1 + ref crop; returned corrected blocks. Applied raw
  (fall-round2-raw.png), then my tuning: top hair lock 206/110/56 ->
  204/96/50, lowest lock 166/92/40 -> 157/104/46 (wider fan under head).
Total Fable $0.5165. Briefs/replies/usage in fall/ and fall/round2/.

Final: fall-closeup.png, fall-after.png (squash/mid/settled), sheet-after.png.
npm test 11/11 pass. Honest remaining: hair fan still compact/blade-ish at
tips vs reference pooled curls; sash bow/tails red mass under torso with a
tip at ground line; far arm raised above head reads slightly posed (but
limp flop, reference-like); bodice plain. Integration note: js/main.js
dizzy stars/bump positioned at p.x-238 while new head center is
-236 design units * 0.46 = -109 game px — stars/bump offset must be
re-aimed when integrating (not touched this round).
