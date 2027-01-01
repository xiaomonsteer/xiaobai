# Round 4 applied — hair / hands / legs only (2027-01-01)
User chose: “再磨一轮头发、手和腿”. Discussion draft only, NOT in game, NOT published.

Fable (claude-fable-5-2, 1 attempt, HTTP 200, 82.9s): in 8203 / out 7907 /
think 2775 / cached 0 = $0.3819. Direct data edits for drawHairMass,
drawHand, legStations+drawFoot, applied as-is first (sheet-fable-raw.png),
then tuned by me (sheet-tuned.png -> sheet-after.png):
- Hair: Fable roots on back of skull, strands narrow at root, idle angles
  rotated back, curtain tightened. Mine: hair layer moved BEHIND near leg +
  dress (idle torso/dress now fully readable), hair cap flattened
  (crown -64 -> -57), bow lowered.
- Hands: Fable 4 separated tapered fingers + thumb, continuous curl morph
  (open splayed / clasped / fist). Mine: fan narrowed (57deg -> ~44deg),
  thumb splay reduced (62deg/30 -> 48deg/27), finger lengths trimmed.
- Legs: Fable thinner knee 12.5/10, calf belly back 20, ankle 5/5.6,
  foot lengthened to ~78 with stepped toes. Mine: leg lift +15 units
  upper body (ankles planted, hit/fall exempt) for longer legs ~5.9 heads,
  idle far leg straightened/foot flat/separated, foot arch raised,
  toe separations lengthened.
Tests: npm test pass. Live game + homepage untouched.
