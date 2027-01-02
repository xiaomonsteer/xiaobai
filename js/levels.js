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

export const LEVELS = [LEVEL1];
