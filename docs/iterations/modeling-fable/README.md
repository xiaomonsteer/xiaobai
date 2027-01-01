# Modeling with reference images + Fable direct data edits (2027-01-01)

Status: DISCUSSION DRAFT ONLY. User: “建模效果讨论后在放入游戏” — not integrated
into the live game, not published, homepage untouched. Local js/rig.js holds the
draft; rig-before.js is the pre-round backup.

## References (Muse image model, inspected, all 3 chosen, none rejected)
- refs/ref-design-sheet.webp — 6 poses, primary target
- refs/ref-run-closeup.webp — sprint close-up
- refs/ref-scene.webp — in-scene look (background out of scope)
Target spec + ref flaws to ignore: TARGET.md. Before/after: sheet-before.png / sheet-after.png.

## Rounds
- Round 1 (Fable, whole rig.js, 9 blocks): FAILED. Non-streaming call disconnected
  after 272s (usage unknown, may have consumed credit); streaming retry thinking
  ate all 24000 output tokens, zero text, $1.2009. Lesson: Fable one block-set at
  a time, tight brief. I then did my own pass toward the refs (hair clumps,
  3/4 face, dress cloth, idle hands clasped) — round1/sheet-mine2.png.
- Round 2 (Fable drawHairMass + drawHead, $0.6814): 5 ribbon strands with
  per-state angle tables; true 3/4 face. Raw output read as tentacles/wings +
  grey cheek blotch. My fixes: shorter/narrower/fatter ribbons, underlying
  curtain mass filling gaps, and a real bug fix — drawMass passed the shadow/
  highlight POINTS ARRAY as fill color (grey blotches everywhere); now
  shadowColor/hiColor. round2/sheet.png -> sheet-tuned3.png.
- Round 3 (Fable drawDress + POSES + RUN_KEYS, $0.7676): bodice rib/bust/waist,
  closed scalloped skirt (front slit fixed), fold wedges, bow + wavy sash
  ribbons, run torso ~28deg pitch, arm pump, push thigh horizontal, idle
  contrapposto. Applied as-is + small hair top-strand trim. round3/sheet.png,
  final sheet-after.png.

## Fable cost (list $8/$40 per 1M, no cache hits)
| Round | In | Out | Think | Cost |
|---|---|---|---|---|
| 1 disconnect | ? | ? | ? | unknown |
| 1 streaming | 30116 | 24000 | 24000 | $1.2009 |
| 1 attempt2 killed | ? | ? | ? | unknown |
| 2 hair+head | 11201 | 14795 | 7078 | $0.6814 |
| 3 dress+poses | 11696 | 16850 | 6548 | $0.7676 |
| **Known total** | | | | **$2.6499** |

## Honest gap vs reference
Much closer: hair is now the big flowing mass, face is 3/4 profile, dress reads
as cloth with folds/sash bow, run poses have line of action. Still short of ref:
hair top still balloons and idle hair swallows the torso; hands still mitteny;
legs thinner/less elegant than ref; skirt bell a bit uniform; face eye very big.
My score vs ref sheet: before ~4/10, now ~6.5/10. Logic tests pass locally;
real-device unverified; live game unchanged.

## Round 4 — hair/hands/legs (user: “再磨一轮头发、手和腿”)
Fable chunked edits $0.3819 (1 attempt, success). Hair de-ballooned + layer
behind dress (idle torso readable), real separated fingers with curl morph,
leg taper + longer legs/foot. Detail: round4/applied.md,
round4/sheet-before.png -> round4/sheet-after.png. Still discussion draft,
not in game. Remaining: win hair mass still big, open-hand thumb long,
foot toe row subtle at game size, eye big, skirt bell hint.

## Fall pose + arms (user: “摔倒不对劲 干脆让贵模型做一个送回来” / “手臂还差一点”)
Fable authored hitSquash+hitFall ($0.52, two rounds, fall/), then fall arms
only ($0.2453, fall/arms/): far arm flops past head onto hair pool (drawn
after hair when fallen, layer restored on retry), near arm elbow grounded,
forearm draped on skirt, fingers loosely curled.

## Integrated (user approved 2027-01-01: “就这样，连同整个人物放入游戏”)
Discussion draft integrated as-is. Integration fix: dizzy stars/bump realigned
to fall head centre design (-236,-58) x SCALE 0.46 = player (-109,-27)px
(was -238px). Logic tests 11/11, bot playtest OK (blind 0/60, patient 60/60,
reactive 52/60), headless browser full flow desktop+phone OK, no console
errors. Published to xiaomonsteer/xiaobai; homepage card screenshot refreshed.
Real iPhone/iPad touch+sound still unverified.
