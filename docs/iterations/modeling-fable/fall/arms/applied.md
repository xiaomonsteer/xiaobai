# Fall arms fix — discussion draft (2027-01-01)
User: “手臂还差一点” on the fall close-up. Discussion gate: NOT integrated
into live game, NOT published, homepage untouched. Local js/rig.js only.
Diff vs rig-before.js: hitFall arm lines + fallen-only far-arm layering.

Faults: far arm stiff diagonal hovering with splayed hand; near arm
triangular flap + straight bar forearm; no limp gravity.

Fable claude-fable-5-2, one small-chunk call, HTTP 200 end_turn, no cache:
in 2778 / out 5576 / think 4685 = $0.2453. Returned: near arm folded back
40° (elN -86,-13 wrN -167,-9 handN 3.35 fistN 0.5), far arm past head
grounded (elF -212,-18 wrF -302,-14 handF 2.75 fistF 0.4), plus optional
layering change (far arm after hair when fallen) — adopted, implemented via
container moveTo index 3 only in hit phaseTime>0.4, restored otherwise.
Applied raw first (fall-raw.png / fall-raw-closeup.png): far arm grounded
but mostly under hair; near hand crowded the jaw reading as clutching.

My tuning (deviations from Fable raw):
- Near arm: elbow stays grounded (-82,-14) but forearm drapes up over the
  skirt instead of folding to the chin: wrN -20,-60, handN 0.9, fistN 0.45
  (segments 83/77, elbow ~108°). Hand flops on skirt, fingers curled down.
- Far arm: raised onto the hair pool so forearm/hand read:
  elF -224,-34, wrF -306,-28, handF 2.9, fistF 0.42 (segments 83/82).
No second Fable round needed.

Final: fall-closeup.png, fall-after.png (squash/mid/settled),
sheet-after.png. npm test 11/11 pass. Honest remaining: near upper arm
still slightly triangular where it leaves the dress; far forearm partly
hidden behind head/bow (hand + wrist read clearly); palm up/down only
implied (no palm parameter in rig).
