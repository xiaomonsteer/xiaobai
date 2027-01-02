// Data-driven level definitions. A new level is mostly a new entry here:
// geometry (safe zones / start / goal), hazard rhythm, and art theme.
// The engine (logic.js), rig (rig.js) and hazard system read only this data.
//
// Level 1 is a 3x-length crossing (world 3200 wide, camera follows):
//   porch -> BOTTLES -> tree -> POOP (airship) -> market stall
//         -> MIXED -> tree -> MIXED finale -> cafe
// Safe zones double as checkpoints: Retry resumes at the last one reached.
// respawnOffset is the hazard-clock time a checkpoint retry starts at,
// chosen so a fair dash window opens almost immediately (no long wait).

export const LEVEL1 = {
  id: "level1",
  name: "Bottle Street",
  world: { w: 3200, h: 720, groundY: 612 },
  startX: 165,
  goalX: 2865,
  minX: 118,
  maxX: 3065,
  safeZones: [
    { x0: 0, x1: 245, name: "porch", respawnX: 165, respawnOffset: 4.5 },
    { x0: 830, x1: 970, name: "tree", respawnX: 900, respawnOffset: 4.5 },
    { x0: 1580, x1: 1740, name: "stall", respawnX: 1660, respawnOffset: 11.9 },
    { x0: 2320, x1: 2460, name: "tree", respawnX: 2390, respawnOffset: 11.9 },
    { x0: 2820, x1: 3200, name: "cafe", respawnX: 2865, respawnOffset: 0 },
  ],
  player: { height: 282, maxSpeed: 362, accel: 1650, decel: 2100, hitHalfWidth: 28 },
  hazard: {
    bottles: {
      spawnY: 142,
      gravity: 1280,
      period: 7.4,
      // Two bottles per slot, waves 0.2..4.47, then a quiet tail: dash
      // window opens ~4.7. Lanes keep >=80px from safe-zone edges
      // (jitter +-26, hit half 28), so safe spots are truly safe.
      pattern: [
        { t: 0.27, x: 1860, kind: "amber" },
        { t: 0.27, x: 430, kind: "amber" },
        { t: 0.5, x: 1120, kind: "amber" },
        { t: 0.57, x: 2560, kind: "green" },
        { t: 0.8, x: 1980, kind: "green" },
        { t: 0.87, x: 610, kind: "amber" },
        { t: 1.1, x: 2680, kind: "amber" },
        { t: 1.17, x: 1260, kind: "green" },
        { t: 1.47, x: 2100, kind: "amber" },
        { t: 1.47, x: 730, kind: "amber" },
        { t: 1.7, x: 1400, kind: "amber" },
        { t: 1.77, x: 2740, kind: "green" },
        { t: 2.0, x: 340, kind: "green" },
        { t: 2.0, x: 2220, kind: "green" },
        { t: 2.3, x: 2560, kind: "amber" },
        { t: 2.37, x: 1120, kind: "green" },
        { t: 2.6, x: 520, kind: "green" },
        { t: 2.67, x: 1860, kind: "amber" },
        { t: 2.9, x: 1260, kind: "amber" },
        { t: 2.97, x: 2680, kind: "green" },
        { t: 3.2, x: 700, kind: "green" },
        { t: 3.2, x: 1980, kind: "green" },
        { t: 3.5, x: 2740, kind: "amber" },
        { t: 3.57, x: 1400, kind: "green" },
        { t: 3.87, x: 2100, kind: "amber" },
        { t: 4.1, x: 1120, kind: "amber" },
        { t: 4.17, x: 2560, kind: "green" },
        { t: 3.8, x: 340, kind: "green" },
        { t: 4.4, x: 2220, kind: "green" },
        { t: 4.47, x: 430, kind: "amber" },
      ],
    },
    // The grumpy neighbor's airship. Period is exactly two bottle cycles
    // so the combined rhythm is learnable. It enters at enterT, flies
    // startX -> endX, dropping a poop at each lane it crosses; alternate
    // passes shift lanes by laneOffsetAlt so standing in the open under
    // the flight path eventually gets pooped, while the 150px lane grid
    // always leaves a readable gap to stand in / dash through.
    // Landing x = lane + poopVx * fallTime (~+45); lanes keep the landing
    // spot >=50px from safe-zone edges (poop hit half-width 40).
    airship: {
      period: 14.8,
      enterT: 0.6,
      startX: 650,
      endX: 3050,
      speed: 330,
      y: 124,
      dropY: 215,
      poopGravity: 650,
      poopVx: 45,
      poopHitHalfWidth: 40,
      laneOffsetAlt: 75,
      lanes: [
        1010, 1160, 1310, 1410, // poop stretch (tree -> stall)
        1790, 1940, 2090, 2150, // mixed stretch (stall -> tree)
        2490, 2580, 2650, // finale (tree -> cafe)
      ],
    },
  },
  theme: {
    sky: ["#8fd0e8", "#f7c873", "#f49b5f"],
    wall: "#a85b43",
    time: "late-afternoon",
  },
  // Balcony throwers the bottles come from (art + spawn flavour).
  throwers: [{ x: 470 }, { x: 1980 }, { x: 2640 }],
  // Background landmarks (safe-spot art), read by art/background.js.
  landmarks: { trees: [900, 2390], stallX: 1660 },
};

// Level 2: inside the big-mouth monster's intestines. The mechanic flips
// from stop-and-go timing to JUMPING: rolling food chunks trundle toward
// her from gates at the end of each stretch, acid puddles sit on the
// floor. Safe spots (flesh-fold alcoves) are checkpoints again; Retry
// resumes inside the intestine, never back on the street.
// Roller gates: spawn at gateX every `period`s (kinds cycle), roll left
// at `speed`, despawn at minX before the left safe zone, so checkpoints
// are truly safe and a fresh roller is always visible approaching.
export const LEVEL2 = {
  id: "level2",
  name: "The Intestine",
  world: { w: 3400, h: 720, groundY: 612 },
  startX: 190,
  goalX: 3130,
  minX: 110,
  maxX: 3280,
  safeZones: [
    { x0: 0, x1: 310, name: "fold", respawnX: 190, respawnOffset: 0 },
    { x0: 980, x1: 1150, name: "fold", respawnX: 1065, respawnOffset: 0 },
    { x0: 1730, x1: 1900, name: "fold", respawnX: 1815, respawnOffset: 0 },
    { x0: 2290, x1: 2730, name: "fold", respawnX: 2645, respawnOffset: 0 },
    { x0: 3090, x1: 3400, name: "exit", respawnX: 3130, respawnOffset: 0 },
  ],
  player: {
    height: 282, maxSpeed: 362, accel: 1650, decel: 2100, hitHalfWidth: 28,
    jumpVel: 815, jumpGravity: 1780, crouchTime: 0.045,
  },
  hazard: {
    rollers: [
      { gateX: 945, minX: 345, speed: 235, period: 3.4, offset: 0.4,
        kinds: ["meatball", "corn", "meatball", "chili"] },
      { gateX: 1695, minX: 1185, speed: 260, period: 3.2, offset: 1.35,
        kinds: ["chili", "meatball", "corn", "meatball"] },
      { gateX: 2255, minX: 1935, speed: 290, period: 3.0, offset: 0.2,
        kinds: ["corn", "chili", "meatball", "chili", "meatball"] },
      { gateX: 3055, minX: 2765, speed: 300, period: 2.9, offset: 0.9,
        kinds: ["chili", "corn", "meatball", "chili"] },
    ],
    // Acid puddles: jump them (running jump clears ~330px; widths < 200).
    acid: [
      { x0: 560, x1: 700 },
      { x0: 1240, x1: 1380 },
      { x0: 2010, x1: 2180 },
      { x0: 2810, x1: 2980 },
    ],
  },
  theme: { time: "inside" },
  throwers: [],
  landmarks: { folds: [190, 1065, 1815, 2645], exitX: 3205 },
};

export const LEVELS = [LEVEL1, LEVEL2];
