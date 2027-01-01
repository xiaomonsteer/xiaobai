// Data-driven level definitions. A new level is mostly a new entry here:
// geometry (safe zones / start / goal), hazard rhythm, and art theme.
// The engine (logic.js), rig (rig.js) and hazard system read only this data.

export const LEVEL1 = {
  id: "level1",
  name: "Bottle Street",
  world: { w: 1280, h: 720, groundY: 612 },
  startX: 165,
  goalX: 1065,
  minX: 118,
  maxX: 1135,
  safeZones: [
    { x0: 0, x1: 245, name: "porch" },
    { x0: 575, x1: 705, name: "tree" },
    { x0: 1025, x1: 1280, name: "cafe" },
  ],
  player: { height: 282, maxSpeed: 362, accel: 1650, decel: 2100, hitHalfWidth: 28 },
  hazard: {
    kind: "bottle",
    spawnY: 142,
    gravity: 1280,
    period: 6.2,
    // Quiet tail (4.2..6.4) is the dash window.
    pattern: [
      { t: 0.2, x: 430, kind: "green" },
      { t: 0.7, x: 850, kind: "amber" },
      { t: 1.2, x: 348, kind: "amber" },
      { t: 1.7, x: 952, kind: "green" },
      { t: 2.2, x: 520, kind: "amber" },
      { t: 2.7, x: 762, kind: "green" },
      { t: 3.2, x: 402, kind: "green" },
      { t: 3.7, x: 902, kind: "amber" },
      { t: 4.2, x: 482, kind: "amber" },
    ],
  },
  theme: {
    sky: ["#8fd0e8", "#f7c873", "#f49b5f"],
    wall: "#a85b43",
    time: "late-afternoon",
  },
  // Balcony throwers the bottles come from (art + spawn flavour).
  throwers: [{ x: 430 }, { x: 880 }],
};

export const LEVELS = [LEVEL1];
