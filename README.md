# Xiaobai

Four levels of slapstick. Level 1 is a 3x-longer road: Xiaobai steps out
of her front door, bottles rain down from the fire escapes, and the
grumpy neighbor's airship flies over dropping poop. Watch the shadows,
find the quiet moment, dash stretch by stretch to the cafe. She
celebrates — and then a big-mouth monster lunges in and swallows her
whole.

Level 2 is inside the monster's intestines. This time she must JUMP:
rolling meatballs, chili peppers and corn cobs tumble toward her, acid
puddles bubble on the floor, and the fleshy folds are safe checkpoints.
Reach the exit and she drops out together with the monster's big poop.

Level 3 is the sewer she lands in. CROUCH under the swooping bats, JUMP
over the scurrying rats; alcoves and grates are safe checkpoints. The
outflow pipe at the end drops her into the sea.

Level 4 is the sea. She swims at the surface and must LEAP in a dolphin
arc over man-eating monster fish — while the airship returns overhead
dropping poop, so leap for the fish but not into a falling poop. Buoys
and a rock islet are checkpoints. Reach the shore and her fierce
boyfriend grabs her hand and pulls her into the office building.
To be continued… Again restarts the whole game from Level 1.

Play: https://xiaomonsteer.github.io/xiaobai/

Hold ▶ / → to run or swim, ◀ / ← to retreat, release to stop. Tap
Jump / ↑ / W / Space to jump or leap. Hold Crouch / ↓ / S to crouch.
One bonk — or one splat, bite or chomp — and it is over, but Retry
resumes at the last safe spot reached. Tap or press a key to skip a
cutscene.

Built on Phaser 3.90 (MIT, vendored in `vendor/`, no CDN, no build step).
All art is code-drawn — continuous bezier silhouettes generated per frame
around a joint rig, painted canvas backdrops, authored SVG faces — and
every sound is synthesized with WebAudio. No image or audio assets.

Art direction: Hobo-style cartoon (bold ink, graffiti, slapstick
squash-and-stretch) with an illustrated Xiaobai. Five art iterations and
the character modeling were critiqued from screenshots by external
models; briefs, replies, usage and round logs are in `docs/iterations/`.

Architecture and how to add a level: see `ARCHITECTURE.md`.

```sh
npm test            # logic tests
npm run playtest    # bot playtest for all four levels
node tools/browser-test.mjs http://127.0.0.1:8791/ shots/local
```
