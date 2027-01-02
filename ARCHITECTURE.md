# Architecture

Framework: **Phaser 3.90** (MIT), vendored pinned in `vendor/phaser.min.js`
with `vendor/PHASER-LICENSE.md`. No CDN, no build step; ES modules served
as-is. Canvas renderer (the per-frame vector rig is faster there than WebGL
on software GPUs).

## Modules

| File | Role |
|---|---|
| `js/levels.js` | Data-driven level definitions: geometry, safe zones, hazard rhythm, theme, throwers. **A new level is mostly a new entry here.** |
| `js/logic.js` | Pure simulation (player, hazard spawner, collision, events). No DOM/Phaser; runs in Node for tests + bot playtest. `new Game({level})`. |
| `js/rig.js` | Xiaobai rig + animation state machine (idle/run/skid/hit/win/jump with crouch-rise-fall poses). Limbs/skirt/hair are continuous bezier envelopes redrawn per frame around FK joints — no segmented sprites. |
| `js/art/character.js` | Authored SVG textures: expression heads, bottles, balcony neighbor. |
| `js/art/background.js` | Painterly street painted once to a canvas texture (jittered shapes, brush strokes, grain), sized from `level.world.w`; trees/stall/cafe landmarks from level data. |
| `js/art/airship.js` | Painted canvas textures: airship (paneled envelope, gondola, pilot, banner), propeller, poop, splat, fly. |
| `js/sound.js` | WebAudio synth sound bank (whistle, shatter, bonk, win...). |
| `js/input.js` | Input abstraction: keyboard + hold/Jump buttons -> `{left, right, jump}`. |
| `js/art/monster.js` | Big-mouth monster as layered canvas textures (body / head-top / hinged jaw / gulp bulge / burp bubble) for the swallow cutscene. |
| `js/art/intestine.js` | Level 2 backdrop: fleshy tunnel, fold-arch checkpoints, glowing exit, painted from level data. |
| `js/art/food.js` | Rolling hazards (meatball, chili, corn) + acid puddle textures. |
| `js/main.js` | Phaser scenes (Boot -> Game), hazard sprites + telegraph shadows, particles, camera (full scene wide / follow-crop portrait), DOM overlay card. |
| `tools/consult.py` | Sends round screenshots to the two external critique models; saves brief/replies/usage under `docs/iterations/roundN/`. |
| `tools/playtest.mjs`, `tools/browser-test.mjs` | Bot fairness playtest; headless browser playtest + screenshots. |

## Levels and hazard types

`LEVELS = [LEVEL1, LEVEL2]` in `js/levels.js`. `Game.loadLevel(level)`
swaps the data and resets checkpoint/phase; `main.js` swaps the backdrop
texture, hazards and hint text. Hazard types are opt-in per level data:

- `hazard.bottles` + `hazard.airship` — falling hazards with shadows (L1).
- `hazard.rollers` — gates that spawn tumbling food rolling toward her;
  jump over them. Spawn is delayed if she is at the gate, skipped if she
  is already past it.
- `hazard.acid` — floor puddles; jump over them.
- Jump physics (`jumpVel`, `jumpGravity`, `crouchTime`) live in
  `level.player`; input buffering and landing events are in `logic.js`.

The Level 1 win runs a skippable swallow cutscene in `main.js`
(celebrate -> monster entrance -> chomp -> gulp -> burp -> fade ->
Level 2 card). `?level=2` starts at the Level 2 card for testing; it is
not exposed in the UI.

## Adding Level 3

1. Add a level object in `js/levels.js` (copy a level, change safe zones,
   hazards, theme) and append it to `LEVELS`.
2. If the backdrop differs, add a painter in `js/art/` and select it by
   `level.theme` in `main.js` Boot/`setupLevel`.
3. Wire the transition (cutscene or card) in `main.js`.
The sim, rig, jump, hazards, input, sound and UI carry over unchanged.
New hazard kinds: add a pattern `kind` + texture + spawn handling in
`main.js` `onEvent`; collision stays in `logic.js`. The airship is the
worked example: `hazard.airship` in level data (period synced to 2x the
bottle cycle, drop lanes with alternate-pass offset), schedule/drop/
collision in `logic.js`, sprite/sound/splat in `main.js`/`sound.js`.
Safe zones are checkpoints: `retry()` resumes at the last one reached,
at its `respawnOffset` hazard-clock time; `start()` is a full restart.

## Art technique (anti-wooden)

Segmented capsule limbs read as a mannequin (v1, user + both critique
models). The rig therefore draws each limb as **one closed silhouette per
frame**: joint chain + radius profile -> offset points -> Catmull-Rom
smoothing -> fill, cel-shadow band, rim highlight, tapered ink edges that
never ring the joints. Dress is one dynamic shoulder-to-hem silhouette;
hair is spring-driven tapered locks. Faces/bottles are authored SVG.
