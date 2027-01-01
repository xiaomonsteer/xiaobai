// Bot playtest: proves the level is passable with timing, punishes a
// blind dash, and that the safe spots are safe. Run: node tools/playtest.mjs
import { Game, PATTERN_PERIOD } from "../js/logic.js";

const DT = 1 / 240;
function run(policy, { seed = 1, jitter = true, max = 30 } = {}) {
  const g = new Game({ seed, jitter });
  g.start();
  for (let t = 0; t < max; t += DT) {
    g.step(policy(g, t), DT);
    if (g.phase === "hit" || g.phase === "win") return { phase: g.phase, t: g.time };
  }
  return { phase: g.phase, t: g.time };
}

let failures = 0;
const check = (name, ok, extra = "") => {
  console.log((ok ? "ok  " : "FAIL") + " " + name + (extra ? " — " + extra : ""));
  if (!ok) failures++;
};

// Blind dash: should (almost) always be bonked.
let blindWins = 0;
for (let seed = 1; seed <= 60; seed++) {
  if (run(() => ({ right: true }), { seed }).phase === "win") blindWins++;
}
check("blind immediate dash is punished", blindWins === 0, blindWins + "/60 wins");

// Patient dash in the quiet window: should always pass.
let patientWins = 0;
for (let seed = 1; seed <= 60; seed++) {
  if (run((g) => ({ right: g.time >= 4.35 }), { seed }).phase === "win") patientWins++;
}
check("waiting for the quiet window passes", patientWins === 60, patientWins + "/60 wins");

// A reactive bot with no pattern knowledge: run right, dodge away from
// any bottle about to land on her, pause before a shadow just ahead.
// This is what a first-time player does by watching the shadows.
function reactive(g) {
  const p = g.player;
  let threat = null;
  for (const b of g.bottles) {
    if (b.y > 235 && b.y < 580 && Math.abs(b.x - p.x) < 78) threat = b;
  }
  if (threat) return threat.x >= p.x ? { left: true } : { right: true };
  const ahead = g.bottles.some(
    (b) => b.x - p.x > 34 && b.x - p.x < 105 && b.y > 395);
  if (ahead) return {};
  return { right: true };
}
let reactiveWins = 0;
for (let seed = 1; seed <= 60; seed++) {
  if (run(reactive, { seed, max: 40 }).phase === "win") reactiveWins++;
}
check("reactive stop-and-go bot passes", reactiveWins >= 45, reactiveWins + "/60 wins");

// Standing in the open gets hit; porch and tree are safe.
for (const [x, want] of [[165, "playing"], [640, "playing"], [430, "hit"], [850, "hit"]]) {
  const r = run((g, t) => {
    if (t < DT) g.player.x = x;
    return {};
  }, { jitter: false, max: PATTERN_PERIOD * 2 });
  check("standing at x=" + x, r.phase === want, r.phase);
}

console.log(failures ? "PLAYTEST FAILED" : "PLAYTEST OK");
process.exit(failures ? 1 : 0);
