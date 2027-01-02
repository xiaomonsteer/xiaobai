# Xiaobai

Two levels. Level 1 is a 3x-longer road: Xiaobai steps out of her front
door, bottles rain down from the fire escapes, and the grumpy neighbor's
airship flies over dropping poop. Watch the shadows, find the quiet
moment, dash stretch by stretch to the cafe. She celebrates — and then
a big-mouth monster lunges in and swallows her whole.

Level 2 is inside the monster's intestines. This time she must JUMP:
rolling meatballs, chili peppers and corn cobs tumble toward her, acid
puddles bubble on the floor, and the fleshy folds are safe checkpoints.
Reach the glowing exit and the monster sneezes her out. Again restarts
the whole game from Level 1.

Play: https://xiaomonsteer.github.io/xiaobai/

Hold ▶ / → to run, ◀ / ← to retreat, release to stop. Tap Jump /
↑ / W / Space to jump (while running or standing). One bonk — or one
splat — and it is over, but Retry resumes at the last safe spot reached:
porch, trees, market stall and cafe awning in Level 1; intestine folds
in Level 2. Tap or press a key to skip the swallow cutscene.

Built on Phaser 3.90 (MIT, vendored in `vendor/`, no CDN, no build step).
All art is code-drawn — continuous bezier silhouettes generated per frame
around a joint rig, a painted canvas street, authored SVG faces — and every
sound is synthesized with WebAudio. No image or audio assets.

Art direction: Hobo-style street cartoon (bold ink, graffiti, fire escapes,
slapstick squash-and-stretch) with an illustrated Xiaobai. Five art
iterations were critiqued from screenshots by two external models
(claude-opus-5-5 and gpt-6.1-sol); briefs, replies, usage and round logs
are in `docs/iterations/`.

Architecture and how to add a level: see `ARCHITECTURE.md`.

```sh
npm test            # logic tests
npm run playtest    # bot playtest: blind dash dies, patient dash passes
node tools/browser-test.mjs http://127.0.0.1:8791/ shots/local
```
