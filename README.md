# Xiaobai

Level 1, now a 3x-longer road. Xiaobai steps out of her front door.
Bottles rain down from the fire escapes, and the grumpy neighbor's
airship flies over dropping poop. Watch the shadows, find the quiet
moment, dash stretch by stretch to the cafe. One bonk — or one splat —
and it is over, but Retry resumes at the last safe spot reached.

Play: https://xiaomonsteer.github.io/xiaobai/

Hold ▶ / → / Space to run, ◀ / ← to retreat. Release to stop.
The porch, the trees, the market stall, and the cafe awning are safe
(and are checkpoints).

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
