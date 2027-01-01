# Xiaobai

Level 1. Xiaobai steps out of her front door. Bottles rain down from the
fire escapes. Watch the shadows, find the quiet moment, dash to the cafe.
One bonk and it is over.

Play: https://xiaomonsteer.github.io/xiaobai/

Hold ▶ / → / Space to run, ◀ / ← to retreat. Release to stop.
The porch, the tree, and the cafe awning are safe.

Vanilla JS + Canvas, no build step, no image or audio assets — everything
is hand-drawn in code and every sound is synthesized with WebAudio.
Art direction: a polished Hobo-style street cartoon (bold ink, graffiti,
fire escapes, slapstick) with a fully shaded, jointed Xiaobai.

```sh
npm test            # logic tests
npm run playtest    # bot playtest: blind dash dies, patient dash passes
node tools/browser-test.mjs http://127.0.0.1:8791/ shots/local
```
