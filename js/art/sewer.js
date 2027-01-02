// Sewer background (Level 3), painted once to an offscreen canvas.
// Arched brick tunnel with a side water channel, pipes, grates, moss,
// hanging lamps; alcove/grate checkpoints; drop pipe at the start where
// she falls in with the monster's poop; the tunnel ends at a big outflow
// pipe over a sunset sea. Same anti-geometric technique as the other
// backdrops: jittered masses, brush strokes, multi-tone, grain.
// Animated water streaks + drips are overlaid in main.js.

import { mulberry32 } from "../logic.js";

const INK = "rgba(18,26,24,0.88)";

export function paintSewer(level) {
  const S = 1.25;
  const W = level.world.w;
  const GY = level.world.groundY;
  const TUNNEL_END = 3320; // brick ends, sea begins
  const cv = document.createElement("canvas");
  cv.width = W * S; cv.height = 720 * S;
  const c = cv.getContext("2d");
  c.scale(S, S);
  const rng = mulberry32(20270103);
  const R = (a, b) => a + rng() * (b - a);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];

  function blob(cx, cy, r, color, squash = 0.82, alpha = 1) {
    c.beginPath();
    const n = 10;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2, rr = r * R(0.74, 1.16);
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * squash;
      if (i === 0) c.moveTo(x, y);
      else {
        const pa = ((i - 0.5) / n) * Math.PI * 2;
        c.quadraticCurveTo(cx + Math.cos(pa) * r * 1.13, cy + Math.sin(pa) * r * 1.13 * squash, x, y);
      }
    }
    c.closePath(); c.globalAlpha = alpha; c.fillStyle = color; c.fill(); c.globalAlpha = 1;
  }
  function brush(x0, y0, x1, y1, w, color, alpha = 0.5) {
    c.strokeStyle = color; c.globalAlpha = alpha; c.lineWidth = w; c.lineCap = "round";
    c.beginPath(); c.moveTo(x0, y0);
    c.quadraticCurveTo((x0 + x1) / 2 + R(-8, 8), (y0 + y1) / 2 + R(-8, 8), x1, y1);
    c.stroke(); c.globalAlpha = 1;
  }

  // ---- sea + sunset sky (right of the outflow) ----
  const sky = c.createLinearGradient(0, 0, 0, 470);
  sky.addColorStop(0, "#7fb2d9"); sky.addColorStop(0.45, "#f2c184");
  sky.addColorStop(0.8, "#f49b5f"); sky.addColorStop(1, "#e87a52");
  c.fillStyle = sky; c.fillRect(TUNNEL_END - 260, 0, W - TUNNEL_END + 260, 720);
  // sun low over the water
  const sun = c.createRadialGradient(3660, 428, 8, 3660, 428, 150);
  sun.addColorStop(0, "rgba(255,246,200,0.98)");
  sun.addColorStop(0.32, "rgba(255,214,130,0.9)");
  sun.addColorStop(1, "rgba(255,180,100,0)");
  c.fillStyle = sun; c.fillRect(3480, 250, 420, 360);
  blob(3660, 428, 52, "#fff3c4", 0.96);
  // clouds, warm-lit bellies
  for (let i = 0; i < 12; i++) {
    const x = R(TUNNEL_END + 60, W + 40), y = R(52, 300), r = R(34, 86);
    blob(x, y, r, "rgba(255,226,196,0.75)", 0.42);
    blob(x + r * 0.4, y + r * 0.16, r * 0.7, "rgba(244,160,120,0.55)", 0.4);
    blob(x - r * 0.3, y - r * 0.14, r * 0.55, "rgba(255,248,232,0.8)", 0.42);
  }
  // distant headland + lighthouse silhouette
  c.beginPath();
  c.moveTo(W - 330, 470);
  c.quadraticCurveTo(W - 210, 396, W - 96, 432);
  c.quadraticCurveTo(W - 30, 452, W + 10, 470);
  c.closePath(); c.fillStyle = "#5d6a7d"; c.fill();
  c.fillStyle = "#e8e2d4";
  c.beginPath();
  c.moveTo(W - 178, 430); c.lineTo(W - 166, 368); c.lineTo(W - 148, 368);
  c.lineTo(W - 140, 430); c.closePath(); c.fill();
  c.fillStyle = "#c2453a"; c.fillRect(W - 172, 398, 26, 13);
  blob(W - 157, 360, 11, "#ffe9a8", 0.9);
  c.fillStyle = "#3d4654"; c.fillRect(W - 168, 348, 22, 9);
  // sea: teal gradient, sun glitter path, wave strokes
  const sea = c.createLinearGradient(0, 462, 0, 720);
  sea.addColorStop(0, "#e8976a"); sea.addColorStop(0.16, "#4d8a96");
  sea.addColorStop(0.55, "#2e6b7d"); sea.addColorStop(1, "#1d4a5e");
  c.fillStyle = sea; c.fillRect(TUNNEL_END - 260, 462, W - TUNNEL_END + 260, 258);
  for (let i = 0; i < 130; i++) {
    const y = R(472, 706);
    const spread = 26 + (y - 462) * 0.55;
    const x = 3660 + R(-spread, spread) * R(0.2, 1.6);
    brush(x, y, x + R(16, 54), y + R(-2, 2), R(2.4, 4.6),
          pick(["rgba(255,214,140,0.75)", "rgba(255,240,200,0.7)", "rgba(244,155,95,0.6)"]), 0.9);
  }
  for (let i = 0; i < 110; i++) {
    const x = R(TUNNEL_END, W - 60), y = R(478, 706);
    brush(x, y, x + R(24, 74), y + R(-3, 3), R(2.2, 4.2),
          pick(["rgba(190,230,235,0.5)", "rgba(120,190,200,0.45)", "rgba(230,250,250,0.55)"]), 0.85);
  }
  // foam collars round rocks below the pipe
  for (const [x, y, r] of [[3408, 668, 44], [3520, 700, 58], [3790, 686, 66]]) {
    blob(x, y, r, "#42525e", 0.62);
    blob(x - r * 0.3, y - r * 0.3, r * 0.55, "#5d707c", 0.6);
    for (let i = 0; i < 8; i++)
      brush(x - r + i * r * 0.26, y + r * 0.34, x - r * 0.7 + i * r * 0.26, y + r * 0.42,
            4.4, "rgba(240,250,248,0.8)", 0.9);
  }

  // ---- tunnel back wall: dark teal-brown brick ----
  const wall = c.createLinearGradient(0, 0, 0, 720);
  wall.addColorStop(0, "#22332e"); wall.addColorStop(0.4, "#33463c");
  wall.addColorStop(0.78, "#2a3d34"); wall.addColorStop(1, "#18241f");
  c.fillStyle = wall; c.fillRect(0, 0, TUNNEL_END + 60, 720);
  // brick courses with per-brick tone variation + jitter
  const brickCols = ["#3d564a", "#466254", "#354e42", "#4d6656", "#2f463a", "#54685a"];
  for (let row = 0; row < 26; row++) {
    const y = 26 + row * 27;
    const off = (row % 2) * 46;
    for (let x = -60 + off; x < TUNNEL_END + 40; x += 92) {
      const jx = x + R(-3, 3), jy = y + R(-2, 2);
      c.fillStyle = pick(brickCols);
      c.globalAlpha = R(0.5, 0.92);
      c.beginPath();
      c.roundRect(jx, jy, 86, 21, 5);
      c.fill(); c.globalAlpha = 1;
      if (rng() < 0.3) // damp stain / chipped corner
        blob(jx + R(10, 76), jy + R(4, 17), R(4, 11),
             pick(["rgba(24,36,30,0.55)", "rgba(90,120,96,0.4)", "rgba(60,80,66,0.5)"]), 0.7);
    }
  }
  // mortar shadow lines
  for (let row = 0; row < 27; row++)
    brush(0, 24 + row * 27, TUNNEL_END, 24 + row * 27 + R(-4, 4), 2.4,
          "rgba(16,26,22,0.5)", 0.8);
  // big soft depth masses + damp streaks running down
  for (let i = 0; i < 70; i++)
    blob(R(-40, TUNNEL_END), R(40, 620), R(46, 140),
         pick(["rgba(24,40,34,0.42)", "rgba(74,102,86,0.34)", "rgba(16,28,24,0.46)"]), R(0.6, 1));
  for (let i = 0; i < 64; i++) {
    const x = R(20, TUNNEL_END - 20), y = R(60, 300);
    brush(x, y, x + R(-12, 12), y + R(90, 300), R(3, 8),
          pick(["rgba(20,34,28,0.5)", "rgba(96,132,104,0.36)"]), 0.85);
  }
  // moss patches, brighter near lamps/waterline
  for (let i = 0; i < 90; i++) {
    const x = R(0, TUNNEL_END), y = rng() < 0.55 ? R(430, 606) : R(80, 430);
    blob(x, y, R(9, 34),
         pick(["rgba(84,140,84,0.5)", "rgba(62,116,70,0.55)", "rgba(110,160,92,0.42)"]), 0.66);
  }

  // ---- arch ribs (perspective rings) every ~430px ----
  for (let x = 210; x < TUNNEL_END; x += 430) {
    const rib = (inset, col, alpha) => {
      c.beginPath();
      c.moveTo(x - 168 + inset, 720);
      c.bezierCurveTo(x - 178 + inset, 330, x - 118 + inset, 96, x, 58 + inset * 0.6);
      c.bezierCurveTo(x + 118 - inset, 96, x + 178 - inset, 330, x + 168 - inset, 720);
      c.lineTo(x + 128 - inset, 720);
      c.bezierCurveTo(x + 140 - inset, 350, x + 92 - inset, 138, x, 104 + inset * 0.6);
      c.bezierCurveTo(x - 92 + inset, 138, x - 140 + inset, 350, x - 128 + inset, 720);
      c.closePath();
      c.globalAlpha = alpha; c.fillStyle = col; c.fill(); c.globalAlpha = 1;
    };
    rib(0, "#1d2c26", 0.92);
    rib(15, "#3f5a4c", 0.95);
    rib(30, "#2c4238", 0.9);
    // rib brick ticks + wet sheen on the inner edge
    for (let i = 0; i < 15; i++) {
      const a = Math.PI * (0.08 + i * 0.06);
      const rx = x + Math.cos(a + Math.PI / 2) * -150;
      const ry = 392 - Math.sin(a) * 300;
      brush(rx, ry, rx + Math.cos(a) * 26, ry - Math.sin(a) * 10, 3.4,
            "rgba(16,26,22,0.55)", 0.85);
    }
    brush(x - 132, 560, x - 108, 210, 6, "rgba(170,210,185,0.34)", 0.85);
    brush(x + 132, 560, x + 108, 210, 5, "rgba(170,210,185,0.26)", 0.85);
  }

  // ---- pipes along the upper wall: joints, valves, drip stains ----
  const pipe = (y, r, colA, colB) => {
    const g = c.createLinearGradient(0, y - r, 0, y + r);
    g.addColorStop(0, colA); g.addColorStop(0.45, colB); g.addColorStop(1, "#1c2a24");
    c.fillStyle = g; c.fillRect(-10, y - r, TUNNEL_END + 30, r * 2);
    brush(0, y - r * 0.55, TUNNEL_END, y - r * 0.55, 4, "rgba(210,235,220,0.4)", 0.85);
    for (let x = 150; x < TUNNEL_END; x += 360) { // flange joints + bolts
      c.fillStyle = "#24382f";
      c.beginPath(); c.roundRect(x - 13, y - r - 7, 26, r * 2 + 14, 6); c.fill();
      c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
      for (const dy of [-r + 4, 0, r - 4]) blob(x, y + dy, 4.4, "#8fae9c", 0.9);
      brush(x + R(-6, 6), y + r + 6, x + R(-10, 10), y + r + R(50, 130), 5,
            "rgba(30,52,42,0.55)", 0.85); // drip stain
    }
  };
  pipe(118, 25, "#5d7a6a", "#3d564a");
  pipe(178, 15, "#6a5a4a", "#4a3d32");
  // valve wheels on the big pipe
  for (const x of [640, 1520, 2380, 3010]) {
    brush(x, 140, x, 176, 9, "#33463c", 1);
    c.beginPath(); c.arc(x, 192, 24, 0, 7);
    c.strokeStyle = "#b8523e"; c.lineWidth = 8; c.stroke();
    c.strokeStyle = INK; c.lineWidth = 2.4;
    c.beginPath(); c.arc(x, 192, 28, 0, 7); c.stroke();
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI / 3 + 0.4;
      brush(x - Math.cos(a) * 22, 192 - Math.sin(a) * 22,
            x + Math.cos(a) * 22, 192 + Math.sin(a) * 22, 6, "#b8523e", 1);
    }
    blob(x, 192, 7, "#7e3428", 0.9);
  }
  // hanging cables (catenary-ish) + junction boxes
  for (let x = 60; x < TUNNEL_END - 300; x += 430) {
    c.beginPath();
    c.moveTo(x, 66);
    c.quadraticCurveTo(x + 215, 168, x + 430, 66);
    c.strokeStyle = "rgba(14,20,18,0.9)"; c.lineWidth = 5; c.stroke();
    c.beginPath();
    c.moveTo(x, 80);
    c.quadraticCurveTo(x + 215, 176, x + 430, 80);
    c.strokeStyle = "rgba(14,20,18,0.55)"; c.lineWidth = 3; c.stroke();
  }

  // ---- wall grates + graffiti ----
  const grate = (x, y, w, h) => {
    c.fillStyle = "#141f1b";
    c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 12); c.fill();
    c.strokeStyle = "#4d6656"; c.lineWidth = 7; c.stroke();
    for (let i = 1; i < 6; i++)
      brush(x - w / 2 + (w / 6) * i, y - h / 2 + 8, x - w / 2 + (w / 6) * i, y + h / 2 - 8,
            6, "#5d7a6a", 0.95);
    for (let i = 1; i < 3; i++)
      brush(x - w / 2 + 8, y - h / 2 + (h / 3) * i, x + w / 2 - 8, y - h / 2 + (h / 3) * i,
            5, "#4d6656", 0.9);
    brush(x - w / 2 + 12, y + h / 2, x - w / 4, y + h / 2 + 74, 7,
          "rgba(30,52,42,0.55)", 0.85);
  };
  grate(1135, 330, 190, 210);
  grate(2665, 330, 190, 210);
  grate(720, 300, 140, 160);
  grate(2260, 300, 140, 160);
  // graffiti tags (angular strokes, no readable text)
  const tag = (x, y, col, s) => {
    c.strokeStyle = col; c.lineCap = "round";
    let px = x, py = y;
    for (let i = 0; i < 7; i++) {
      const nx = px + R(18, 42) * s, ny = y + R(-26, 26) * s;
      c.lineWidth = R(6, 11) * s; c.globalAlpha = 0.75;
      c.beginPath(); c.moveTo(px, py);
      c.quadraticCurveTo((px + nx) / 2, py - R(14, 40) * s, nx, ny);
      c.stroke(); px = nx; py = ny;
    }
    c.globalAlpha = 1;
    brush(x, y + 34 * s, px, y + 30 * s, 5 * s, col, 0.7);
  };
  tag(420, 420, "rgba(232,150,80,0.8)", 1);
  tag(1420, 400, "rgba(120,200,190,0.75)", 1.15);
  tag(2060, 430, "rgba(230,120,150,0.75)", 0.95);
  tag(2880, 410, "rgba(240,210,110,0.8)", 1.05);

  // ---- alcoves (checkpoints): arched niches with lamp glow ----
  const alcove = (x) => {
    const glow = c.createRadialGradient(x, 400, 20, x, 400, 300);
    glow.addColorStop(0, "rgba(255,214,140,0.5)");
    glow.addColorStop(1, "rgba(255,214,140,0)");
    c.fillStyle = glow; c.fillRect(x - 300, 110, 600, 560);
    c.beginPath();
    c.moveTo(x - 118, GY + 6);
    c.bezierCurveTo(x - 124, 380, x - 92, 252, x, 238);
    c.bezierCurveTo(x + 92, 252, x + 124, 380, x + 118, GY + 6);
    c.closePath();
    const ag = c.createLinearGradient(0, 240, 0, GY);
    ag.addColorStop(0, "rgba(38,58,48,0.62)"); ag.addColorStop(1, "rgba(24,40,34,0.72)");
    c.fillStyle = ag; c.fill();
    c.strokeStyle = "#7d9a86"; c.lineWidth = 9; c.stroke();
    c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
    for (let i = 0; i < 9; i++) { // niche brick arcs
      const a = Math.PI * (0.12 + i * 0.095);
      brush(x + Math.cos(a) * -104, 430 - Math.sin(a) * 176,
            x + Math.cos(a) * -84, 430 - Math.sin(a) * 150, 4,
            "rgba(24,40,34,0.6)", 0.9);
    }
    // hanging lamp in the niche
    brush(x, 244, x, 292, 5, "#141f1b", 1);
    c.beginPath();
    c.moveTo(x - 30, 322); c.quadraticCurveTo(x, 282, x + 30, 322);
    c.closePath(); c.fillStyle = "#2e6b5e"; c.fill();
    c.strokeStyle = INK; c.lineWidth = 3.4; c.stroke();
    blob(x, 330, 17, "#ffe9a8", 0.85);
    blob(x - 5, 324, 6, "rgba(255,255,240,0.95)", 0.85);
    // crates + bottle stash in the corner
    c.fillStyle = "#6e5136";
    c.beginPath(); c.roundRect(x + 52, GY - 52, 56, 52, 5); c.fill();
    c.strokeStyle = INK; c.lineWidth = 3.4; c.stroke();
    brush(x + 54, GY - 50, x + 106, GY - 4, 5, "rgba(52,36,22,0.7)", 0.9);
    brush(x + 106, GY - 50, x + 54, GY - 4, 5, "rgba(52,36,22,0.7)", 0.9);
    blob(x - 82, GY - 18, 13, "#3d7a52", 1.25);
    brush(x - 82, GY - 40, x - 80, GY - 56, 8, "#2e5e3e", 1);
  };
  for (const x of level.landmarks.alcoves) alcove(x);
  // grate checkpoints get a lamp too
  for (const x of level.landmarks.grates) {
    const glow = c.createRadialGradient(x, 360, 16, x, 360, 280);
    glow.addColorStop(0, "rgba(255,214,140,0.3)");
    glow.addColorStop(1, "rgba(255,214,140,0)");
    c.fillStyle = glow; c.fillRect(x - 280, 90, 560, 540);
    brush(x + 128, 250, x + 128, 292, 5, "#141f1b", 1);
    c.beginPath();
    c.moveTo(x + 100, 320); c.quadraticCurveTo(x + 128, 284, x + 156, 320);
    c.closePath(); c.fillStyle = "#2e6b5e"; c.fill();
    c.strokeStyle = INK; c.lineWidth = 3.4; c.stroke();
    blob(x + 128, 328, 15, "#ffe9a8", 0.85);
  }

  // ---- drop pipe at the start (she falls in from the monster) ----
  {
    const x = level.startX;
    const pg = c.createLinearGradient(x - 74, 0, x + 74, 0);
    pg.addColorStop(0, "#2c4238"); pg.addColorStop(0.4, "#5d7a6a");
    pg.addColorStop(0.62, "#466254"); pg.addColorStop(1, "#22332c");
    c.fillStyle = pg; c.fillRect(x - 66, -10, 132, 238);
    c.strokeStyle = INK; c.lineWidth = 4;
    c.strokeRect(x - 66, -10, 132, 238);
    for (const y of [52, 128]) {
      c.fillStyle = "#24382f";
      c.beginPath(); c.roundRect(x - 78, y, 156, 26, 7); c.fill();
      c.strokeStyle = INK; c.lineWidth = 3.4; c.stroke();
      for (const dx of [-56, -20, 20, 56]) blob(x + dx, y + 13, 5, "#8fae9c", 0.9);
    }
    // dark mouth with rim light + drips
    c.beginPath(); c.ellipse(x, 232, 72, 26, 0, 0, 7);
    c.fillStyle = "#0e1714"; c.fill();
    c.strokeStyle = "#7d9a86"; c.lineWidth = 8; c.stroke();
    c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
    brush(x - 40, 252, x - 38, 300, 5, "rgba(120,180,160,0.55)", 0.9);
    brush(x + 34, 254, x + 36, 286, 4, "rgba(120,180,160,0.45)", 0.9);
    for (let i = 0; i < 16; i++)
      blob(x + R(-60, 60), R(10, 210), R(4, 12),
           pick(["rgba(30,48,40,0.6)", "rgba(96,132,104,0.45)"]), 0.8);
  }

  // ---- walkway: stone slabs she runs on ----
  const walk = c.createLinearGradient(0, GY - 26, 0, 720);
  walk.addColorStop(0, "#5d6e60"); walk.addColorStop(0.24, "#46564a");
  walk.addColorStop(1, "#26332c");
  c.fillStyle = walk; c.fillRect(0, GY - 8, TUNNEL_END + 130, 720 - GY + 8);
  for (let x = -40; x < TUNNEL_END + 120; x += 148) { // slab joints + tone
    c.fillStyle = pick(["rgba(255,240,210,0.06)", "rgba(10,18,15,0.14)", "rgba(120,150,130,0.1)"]);
    c.fillRect(x, GY - 6, 142, 720 - GY);
    brush(x + R(-4, 4), GY - 4, x + R(-14, 14), 718, 4.4, "rgba(16,26,22,0.65)", 0.9);
    if (rng() < 0.6) // crack
      brush(x + R(16, 120), GY + R(8, 30), x + R(30, 140), GY + R(44, 92), 2.8,
            "rgba(18,28,24,0.6)", 0.85);
  }
  brush(0, GY - 6, TUNNEL_END + 120, GY - 6, 5, "rgba(210,230,210,0.4)", 0.9);
  // puddles with lamp reflections
  for (let i = 0; i < 26; i++) {
    const x = R(60, TUNNEL_END - 60), y = GY + R(16, 62), r = R(30, 86);
    blob(x, y, r, "rgba(52,96,104,0.75)", 0.3);
    blob(x - r * 0.3, y - 3, r * 0.42, "rgba(190,225,225,0.5)", 0.26);
    brush(x - r * 0.5, y + 2, x + r * 0.4, y + 3, 3.4, "rgba(255,214,140,0.4)", 0.85);
  }
  // scattered debris: cans, paper, bones
  for (let i = 0; i < 30; i++) {
    const x = R(50, TUNNEL_END - 40), y = GY + R(2, 44);
    if (rng() < 0.45) {
      blob(x, y, R(6, 11), pick(["#8fae9c", "#b8523e", "#c9a84c"]), 0.8);
      brush(x - 6, y - 4, x + 6, y - 5, 3, "rgba(240,245,240,0.6)", 0.9);
    } else if (rng() < 0.7) {
      blob(x, y, R(10, 20), "rgba(222,212,190,0.8)", 0.5);
    } else {
      brush(x - 14, y, x + 14, y - 3, 5, "#e8e0cc", 0.95);
      blob(x - 16, y, 6, "#e8e0cc", 0.9); blob(x + 16, y - 3, 6, "#e8e0cc", 0.9);
    }
  }

  // ---- side water channel (front strip, below walkway edge) ----
  const chan = c.createLinearGradient(0, 668, 0, 720);
  chan.addColorStop(0, "#2e5e5e"); chan.addColorStop(0.4, "#1f474c");
  chan.addColorStop(1, "#122e33");
  c.fillStyle = chan; c.fillRect(0, 670, TUNNEL_END + 130, 50);
  brush(0, 670, TUNNEL_END + 120, 670, 6, "rgba(190,230,220,0.5)", 0.95);
  for (let i = 0; i < 120; i++) {
    const x = R(0, TUNNEL_END), y = R(678, 714);
    brush(x, y, x + R(26, 90), y + R(-2, 2), R(2.2, 4.4),
          pick(["rgba(170,225,220,0.55)", "rgba(255,214,140,0.4)", "rgba(110,190,185,0.5)"]), 0.9);
  }
  for (let i = 0; i < 22; i++) // floating scum / foam flecks
    blob(R(0, TUNNEL_END), R(680, 712), R(4, 12),
         pick(["rgba(150,190,140,0.5)", "rgba(230,240,235,0.45)"]), 0.4);

  // ---- outflow pipe mouth (tunnel end) framing the sea ----
  {
    const x = level.landmarks.pipeX;
    // concrete headwall around the opening
    c.beginPath();
    c.moveTo(x - 190, 720);
    c.lineTo(x - 190, 120);
    c.quadraticCurveTo(x - 60, 30, x + 130, 66);
    c.quadraticCurveTo(x + 250, 96, x + 262, 240);
    c.lineTo(x + 262, 720);
    c.lineTo(x + 96, 720);
    c.lineTo(x + 96, 470);
    c.quadraticCurveTo(x + 96, 300, x - 6, 262);
    c.quadraticCurveTo(x - 96, 300, x - 96, 470);
    c.lineTo(x - 96, 720);
    c.closePath();
    const hg = c.createLinearGradient(x - 190, 0, x + 262, 0);
    hg.addColorStop(0, "#3d564a"); hg.addColorStop(0.55, "#5d7264");
    hg.addColorStop(1, "#7d8a76");
    c.fillStyle = hg; c.fill();
    c.strokeStyle = INK; c.lineWidth = 4.4; c.stroke();
    for (let i = 0; i < 46; i++)
      blob(x + R(-180, 250), R(70, 700), R(8, 30),
           pick(["rgba(30,48,40,0.4)", "rgba(120,150,130,0.35)", "rgba(84,140,84,0.4)"]), 0.75);
    // pipe rim: thick ring, rust + moss, light catching the lip
    c.beginPath();
    c.ellipse(x, 466, 104, 208, 0, 0, 7);
    c.strokeStyle = "#33463c"; c.lineWidth = 34; c.stroke();
    c.beginPath();
    c.ellipse(x, 466, 104, 208, 0, 0, 7);
    c.strokeStyle = "#5d7a6a"; c.lineWidth = 20; c.stroke();
    c.beginPath();
    c.ellipse(x, 466, 112, 216, 0, Math.PI * 0.7, Math.PI * 1.45);
    c.strokeStyle = "rgba(255,214,160,0.75)"; c.lineWidth = 7; c.stroke();
    for (let i = 0; i < 14; i++) {
      const a = R(0, Math.PI * 2);
      blob(x + Math.cos(a) * 104, 466 + Math.sin(a) * 208, R(6, 16),
           pick(["rgba(150,84,52,0.65)", "rgba(84,140,84,0.6)"]), 0.8);
    }
    // sea visible through the pipe mouth (tunnel wall painted over it)
    c.save();
    c.beginPath(); c.ellipse(x, 466, 88, 192, 0, 0, 7); c.clip();
    const psky = c.createLinearGradient(0, 260, 0, 720);
    psky.addColorStop(0, "#f2c184"); psky.addColorStop(0.42, "#f49b5f");
    psky.addColorStop(0.58, "#4d8a96"); psky.addColorStop(1, "#1d4a5e");
    c.fillStyle = psky; c.fillRect(x - 92, 262, 184, 458);
    blob(x + 26, 452, 34, "rgba(255,243,196,0.95)", 0.96);
    for (let i = 0; i < 46; i++) {
      const yy = R(486, 706);
      brush(x + R(-80, 40), yy, x + R(-20, 86), yy + R(-2, 2), R(2.2, 4.2),
            pick(["rgba(255,214,140,0.7)", "rgba(190,230,235,0.55)"]), 0.9);
    }
    for (let i = 0; i < 7; i++)
      blob(x + R(-70, 70), R(300, 420), R(18, 40), "rgba(255,226,196,0.7)", 0.42);
    c.restore();
    c.beginPath(); c.ellipse(x, 466, 88, 192, 0, 0, 7);
    c.strokeStyle = "rgba(18,26,24,0.65)"; c.lineWidth = 4; c.stroke();
    // trickle of water from the pipe lip into the sea
    for (let i = 0; i < 9; i++)
      brush(x - 60 + i * 15, 664, x - 66 + i * 16, 712, 4.4,
            "rgba(200,235,235,0.55)", 0.9);
  }

  // vignette: tunnel darkness at the very top
  const vig = c.createLinearGradient(0, 0, 0, 190);
  vig.addColorStop(0, "rgba(8,14,12,0.62)"); vig.addColorStop(1, "rgba(8,14,12,0)");
  c.fillStyle = vig; c.fillRect(0, 0, TUNNEL_END, 190);
  // grain
  for (let i = 0; i < 2600; i++) {
    c.globalAlpha = R(0.03, 0.1);
    c.fillStyle = rng() < 0.5 ? "#000" : "#fff";
    c.fillRect(R(0, W), R(0, 720), R(1, 2.6), R(1, 2.6));
  }
  c.globalAlpha = 1;
  return cv;
}
