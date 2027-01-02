// Sea background (Level 4), painted once to an offscreen canvas.
// Sunset sky, distant shore growing closer to the right, surface waves,
// underwater gradient with god rays / silhouettes / kelp, buoy + rock
// checkpoints, and the beach + glass office building at the far end
// where the fierce boyfriend waits. Animated surface sparkle, wake and
// splashes are overlaid in main.js. Waterline = level.world.groundY.

import { mulberry32 } from "../logic.js";

const INK = "rgba(30,36,44,0.88)";

export function paintSea(level) {
  const S = 1.25;
  const W = level.world.w;
  const GY = level.world.groundY; // waterline
  const cv = document.createElement("canvas");
  cv.width = W * S; cv.height = 720 * S;
  const c = cv.getContext("2d");
  c.scale(S, S);
  const rng = mulberry32(20270104);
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

  // ---- sky ----
  const sky = c.createLinearGradient(0, 0, 0, GY);
  sky.addColorStop(0, "#6fa8cf"); sky.addColorStop(0.42, "#a8c8dc");
  sky.addColorStop(0.72, "#f2c184"); sky.addColorStop(1, "#f49b5f");
  c.fillStyle = sky; c.fillRect(0, 0, W, GY + 4);
  const sun = c.createRadialGradient(2920, GY - 128, 10, 2920, GY - 128, 340);
  sun.addColorStop(0, "rgba(255,246,200,0.95)");
  sun.addColorStop(0.3, "rgba(255,214,130,0.65)");
  sun.addColorStop(1, "rgba(255,180,100,0)");
  c.fillStyle = sun; c.fillRect(2520, 60, 820, GY - 40);
  blob(2920, GY - 128, 54, "#fff3c4", 0.96);
  for (let i = 0; i < 34; i++) {
    const x = R(-60, W + 40), y = R(40, GY - 190), r = R(36, 104);
    blob(x, y, r, "rgba(255,232,205,0.72)", 0.4);
    blob(x + r * 0.42, y + r * 0.15, r * 0.68, "rgba(244,165,125,0.5)", 0.38);
    blob(x - r * 0.32, y - r * 0.15, r * 0.55, "rgba(255,250,238,0.8)", 0.4);
  }
  // distant gulls (painted silhouettes)
  for (let i = 0; i < 14; i++) {
    const x = R(80, W - 500), y = R(90, 330), s = R(0.6, 1.25);
    brush(x - 17 * s, y, x, y - 7 * s, 3.4 * s, "rgba(52,66,80,0.75)", 0.95);
    brush(x, y - 7 * s, x + 17 * s, y, 3.4 * s, "rgba(52,66,80,0.75)", 0.95);
  }

  // ---- distant shore: headland + city silhouette growing to the right ----
  const shore = (x0, h, col, alpha) => {
    c.beginPath();
    c.moveTo(x0, GY + 2);
    let x = x0;
    while (x < W + 60) {
      const bw = R(46, 96), bh = h * R(0.45, 1.15);
      c.lineTo(x, GY - bh);
      c.lineTo(x + bw, GY - bh);
      x += bw + R(4, 20);
    }
    c.lineTo(W + 60, GY + 2);
    c.closePath();
    c.globalAlpha = alpha; c.fillStyle = col; c.fill(); c.globalAlpha = 1;
  };
  shore(1500, 66, "#7d8aa0", 0.55);
  shore(2300, 104, "#5d6a7d", 0.75);
  // tiny lit windows in the far city
  for (let i = 0; i < 90; i++)
    blob(R(2360, W - 420), R(GY - 96, GY - 16), R(1.8, 3.2),
         "rgba(255,226,160,0.85)", 0.9);
  // headland left-mid with lighthouse
  c.beginPath();
  c.moveTo(1180, GY + 2);
  c.quadraticCurveTo(1330, GY - 74, 1470, GY - 44);
  c.quadraticCurveTo(1560, GY - 24, 1640, GY + 2);
  c.closePath(); c.fillStyle = "rgba(93,106,125,0.8)"; c.fill();
  c.fillStyle = "#e8e2d4";
  c.beginPath();
  c.moveTo(1386, GY - 58); c.lineTo(1396, GY - 118); c.lineTo(1414, GY - 118);
  c.lineTo(1422, GY - 58); c.closePath(); c.fill();
  c.fillStyle = "#c2453a"; c.fillRect(1392, GY - 92, 24, 12);
  blob(1405, GY - 126, 10, "#ffe9a8", 0.9);
  c.fillStyle = "#3d4654"; c.fillRect(1394, GY - 138, 22, 9);

  // ---- underwater ----
  const sea = c.createLinearGradient(0, GY, 0, 720);
  sea.addColorStop(0, "#4d96a4"); sea.addColorStop(0.3, "#2e7286");
  sea.addColorStop(0.72, "#1d5268"); sea.addColorStop(1, "#123a4e");
  c.fillStyle = sea; c.fillRect(0, GY, W, 720 - GY);
  // sun glitter path under the sun
  for (let i = 0; i < 90; i++) {
    const y = GY + R(6, 150);
    const spread = 40 + (y - GY) * 1.5;
    const x = 2920 + R(-spread, spread);
    brush(x, y, x + R(18, 58), y + R(-2, 2), R(2.6, 5),
          pick(["rgba(255,214,140,0.7)", "rgba(255,240,200,0.65)"]), 0.9);
  }
  // god rays slanting down
  for (let i = 0; i < 16; i++) {
    const x = R(-100, W - 300);
    c.beginPath();
    c.moveTo(x, GY);
    c.lineTo(x + R(46, 110), GY);
    c.lineTo(x + R(150, 260), 720);
    c.lineTo(x + R(40, 130), 720);
    c.closePath();
    c.fillStyle = "rgba(190,235,235,0.07)"; c.fill();
  }
  // fish silhouettes + bubbles + kelp + sandy bottom patches
  const fishSil = (x, y, s, col) => {
    c.beginPath();
    c.moveTo(x - 34 * s, y);
    c.quadraticCurveTo(x - 6 * s, y - 15 * s, x + 24 * s, y - 4 * s);
    c.lineTo(x + 40 * s, y - 16 * s); c.lineTo(x + 38 * s, y + 12 * s);
    c.quadraticCurveTo(x, y + 16 * s, x - 34 * s, y);
    c.closePath(); c.fillStyle = col; c.fill();
  };
  for (let i = 0; i < 30; i++)
    fishSil(R(40, W - 420), R(GY + 56, 692), R(0.5, 1.3),
            pick(["rgba(16,58,74,0.55)", "rgba(24,76,94,0.5)", "rgba(120,190,200,0.4)"]));
  for (let i = 0; i < 80; i++) {
    const x = R(20, W - 380), y = R(GY + 24, 706), r = R(2.4, 7);
    c.beginPath(); c.arc(x, y, r, 0, 7);
    c.fillStyle = "rgba(220,245,248,0.28)"; c.fill();
    c.strokeStyle = "rgba(220,245,248,0.5)"; c.lineWidth = 1.4; c.stroke();
  }
  for (let i = 0; i < 26; i++) { // kelp strands from the bottom
    const x = R(30, W - 460);
    let px = x, py = 722;
    for (let k = 0; k < 5; k++) {
      const nx = px + R(-16, 16), ny = py - R(16, 30);
      brush(px, py, nx, ny, 7 - k, "rgba(38,110,84,0.75)", 0.95);
      blob(nx, ny, R(5, 10), "rgba(62,140,96,0.6)", 1.3);
      px = nx; py = ny;
    }
  }
  for (let i = 0; i < 24; i++)
    blob(R(0, W - 420), R(688, 722), R(40, 110), "rgba(196,178,140,0.35)", 0.32);

  // ---- surface waves: layered crest strokes ----
  for (let row = 0; row < 4; row++) {
    const y = GY + row * 13;
    for (let x = -30 + row * 37; x < W - 330; x += R(86, 150)) {
      brush(x, y + R(-3, 3), x + R(44, 84), y + R(-4, 2), 4.4 - row * 0.6,
            row === 0 ? "rgba(255,248,235,0.9)" : "rgba(190,230,235,0.55)", 0.95);
    }
  }
  brush(0, GY, W - 330, GY, 5, "rgba(255,244,220,0.65)", 0.9);

  // ---- buoy checkpoints ----
  const buoy = (x) => {
    // chain down into the water
    for (let i = 0; i < 6; i++)
      blob(x + Math.sin(i * 1.4) * 7, GY + 26 + i * 17, 4.6, "rgba(40,52,60,0.8)", 0.9);
    // foam collar
    for (let i = 0; i < 8; i++)
      brush(x - 52 + i * 14, GY + 9 + Math.sin(i * 2.1) * 3,
            x - 38 + i * 14, GY + 11 + Math.sin(i * 2.1) * 3, 4.4,
            "rgba(240,250,248,0.85)", 0.95);
    // striped float body
    const bg = c.createLinearGradient(x - 40, GY - 58, x + 40, GY + 14);
    bg.addColorStop(0, "#f2604a"); bg.addColorStop(0.55, "#d93826");
    bg.addColorStop(1, "#9c2a1c");
    c.beginPath();
    c.moveTo(x - 38, GY + 8);
    c.bezierCurveTo(x - 42, GY - 34, x - 18, GY - 56, x, GY - 58);
    c.bezierCurveTo(x + 20, GY - 56, x + 42, GY - 32, x + 38, GY + 8);
    c.quadraticCurveTo(x, GY + 20, x - 38, GY + 8);
    c.closePath(); c.fillStyle = bg; c.fill();
    c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
    c.save();
    c.beginPath();
    c.moveTo(x - 38, GY + 8);
    c.bezierCurveTo(x - 42, GY - 34, x - 18, GY - 56, x, GY - 58);
    c.bezierCurveTo(x + 20, GY - 56, x + 42, GY - 32, x + 38, GY + 8);
    c.quadraticCurveTo(x, GY + 20, x - 38, GY + 8);
    c.closePath(); c.clip();
    c.fillStyle = "#fdf3e2"; c.fillRect(x - 44, GY - 34, 88, 17);
    blob(x - 16, GY - 44, 13, "rgba(255,235,220,0.75)", 0.7);
    for (let i = 0; i < 8; i++)
      blob(x + R(-34, 34), GY + R(-50, 8), R(3, 8), "rgba(120,40,28,0.5)", 0.8);
    c.restore();
    // mast + lamp + flag
    brush(x, GY - 56, x, GY - 108, 7, "#4a3d32", 1);
    blob(x, GY - 114, 11, "#ffe9a8", 0.92);
    c.strokeStyle = INK; c.lineWidth = 3;
    c.beginPath(); c.arc(x, GY - 114, 11, 0, 7); c.stroke();
    c.beginPath();
    c.moveTo(x, GY - 108); c.lineTo(x + 34, GY - 99); c.lineTo(x, GY - 88);
    c.closePath(); c.fillStyle = "#2bb3a3"; c.fill();
    c.strokeStyle = INK; c.lineWidth = 2.8; c.stroke();
  };
  for (const x of level.landmarks.buoys) buoy(x);

  // ---- rock islet checkpoint ----
  {
    const x = level.landmarks.rockX;
    for (let i = 0; i < 9; i++)
      brush(x - 86 + i * 20, GY + 10 + Math.sin(i * 1.9) * 3,
            x - 68 + i * 20, GY + 12 + Math.sin(i * 1.9) * 3, 4.6,
            "rgba(240,250,248,0.85)", 0.95);
    blob(x - 44, GY - 16, 52, "#5d707c", 0.72);
    blob(x + 30, GY - 26, 62, "#6e828e", 0.78);
    blob(x + 78, GY - 8, 40, "#4d606c", 0.7);
    blob(x + 8, GY - 52, 44, "#7d929e", 0.72);
    for (let i = 0; i < 18; i++)
      blob(x + R(-92, 104), GY + R(-66, 2), R(5, 15),
           pick(["rgba(52,68,78,0.55)", "rgba(160,182,192,0.5)", "rgba(84,140,110,0.5)"]), 0.75);
    brush(x - 60, GY - 44, x + 44, GY - 66, 7, "rgba(230,242,245,0.6)", 0.9);
    // little palm-ish tuft + starfish
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i - 2.5) * 0.42;
      brush(x + 22, GY - 78, x + 22 + Math.cos(a) * 44, GY - 78 + Math.sin(a) * 34,
            6, "rgba(62,140,84,0.95)", 1);
    }
    blob(x - 58, GY - 30, 11, "#e88a5a", 0.9);
    blob(x - 58, GY - 30, 4, "#f4b183", 0.9);
  }

  // ---- beach + office building (far right) ----
  const shoreX = level.landmarks.shoreX;
  // sand slope into the water
  c.beginPath();
  c.moveTo(shoreX - 130, GY + 34);
  c.quadraticCurveTo(shoreX + 60, GY - 6, shoreX + 210, GY - 26);
  c.lineTo(W + 20, GY - 26);
  c.lineTo(W + 20, 720);
  c.lineTo(shoreX - 60, 720);
  c.quadraticCurveTo(shoreX - 110, GY + 90, shoreX - 130, GY + 34);
  c.closePath();
  const sand = c.createLinearGradient(0, GY - 30, 0, 720);
  sand.addColorStop(0, "#f2d8a4"); sand.addColorStop(0.5, "#e4c184");
  sand.addColorStop(1, "#c9a468");
  c.fillStyle = sand; c.fill();
  for (let i = 0; i < 60; i++)
    blob(R(shoreX - 90, W), R(GY - 16, 712), R(4, 16),
         pick(["rgba(180,150,100,0.5)", "rgba(255,240,205,0.55)"]), 0.5);
  for (let i = 0; i < 10; i++) // foam edge where waves meet sand
    brush(shoreX - 122 + i * 13, GY + 30 - i * 3.4, shoreX - 96 + i * 13, GY + 27 - i * 3.4,
          5, "rgba(250,252,248,0.9)", 0.95);
  // palm trees on the beach
  const palm = (x, s, lean) => {
    let px = x, py = GY - 22;
    for (let i = 0; i < 6; i++) {
      const nx = px + lean * 9 * s, ny = py - 26 * s;
      brush(px, py, nx, ny, 13 * s - i, "#8a6a4a", 1);
      px = nx; py = ny;
    }
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + (i - 3.5) * 0.46;
      const ex = px + Math.cos(a) * 76 * s, ey = py + Math.sin(a) * 52 * s + 22 * s;
      brush(px, py, ex, ey, 7 * s, i % 2 ? "#3d8a52" : "#4da362", 1);
      brush(px, py, (px + ex) / 2, (py + ey) / 2 - 12 * s, 4 * s,
            "rgba(140,210,150,0.6)", 0.9);
    }
    blob(px - 8 * s, py + 8 * s, 8 * s, "#6e5136", 0.92);
    blob(px + 9 * s, py + 10 * s, 7 * s, "#7d5c3e", 0.92);
  };
  palm(W - 92, 1.18, 0.55);
  // office building: glass tower behind the beach, revolving door
  const bx = level.landmarks.doorX - 150, bw = 330, bTop = 64, bBot = GY - 22;
  const tower = c.createLinearGradient(bx, bTop, bx + bw, bBot);
  tower.addColorStop(0, "#8fb6c9"); tower.addColorStop(0.5, "#5d8aa5");
  tower.addColorStop(1, "#3d647e");
  c.fillStyle = tower;
  c.beginPath(); c.roundRect(bx, bTop, bw, bBot - bTop, 10); c.fill();
  c.strokeStyle = INK; c.lineWidth = 4.6; c.stroke();
  // window grid, lit + sky-reflecting panes
  for (let row = 0; row < 9; row++)
    for (let col = 0; col < 6; col++) {
      const x = bx + 18 + col * 51, y = bTop + 20 + row * 46;
      if (y > bBot - 96) continue;
      c.fillStyle = rng() < 0.34 ? "#ffe9a8"
        : pick(["#bfe0ee", "#8fc3dc", "#6fa8c4", "#d8eef6"]);
      c.globalAlpha = R(0.75, 1);
      c.beginPath(); c.roundRect(x, y, 40, 34, 4); c.fill();
      c.globalAlpha = 1;
      brush(x + 5, y + 26, x + 24, y + 6, 4, "rgba(255,255,255,0.55)", 0.9);
    }
  // diagonal glass sheen
  c.save();
  c.beginPath(); c.roundRect(bx, bTop, bw, bBot - bTop, 10); c.clip();
  c.beginPath();
  c.moveTo(bx + 40, bBot); c.lineTo(bx + 190, bTop); c.lineTo(bx + 262, bTop);
  c.lineTo(bx + 112, bBot); c.closePath();
  c.fillStyle = "rgba(255,244,220,0.28)"; c.fill();
  c.restore();
  // roof sign band (no text) + antenna
  c.fillStyle = "#2c4656"; c.fillRect(bx, bTop, bw, 26);
  for (let i = 0; i < 5; i++)
    blob(bx + 42 + i * 62, bTop + 13, 8, "#ffd23e", 0.9);
  brush(bx + bw - 44, bTop, bx + bw - 44, bTop - 44, 5, "#3d4654", 1);
  blob(bx + bw - 44, bTop - 50, 6, "#e4573d", 0.92);
  // entrance canopy + revolving door at doorX
  const dx = level.landmarks.doorX;
  c.fillStyle = "#2c4656";
  c.beginPath(); c.roundRect(dx - 96, bBot - 128, 192, 22, 8); c.fill();
  c.strokeStyle = INK; c.lineWidth = 3.6; c.stroke();
  for (let i = 0; i < 5; i++)
    blob(dx - 72 + i * 36, bBot - 117, 5.4, "#ffe9a8", 0.92);
  const doorG = c.createLinearGradient(dx - 62, 0, dx + 62, 0);
  doorG.addColorStop(0, "#274b5e"); doorG.addColorStop(0.5, "#7fb2c9");
  doorG.addColorStop(1, "#274b5e");
  c.fillStyle = doorG;
  c.beginPath(); c.roundRect(dx - 62, bBot - 106, 124, 106, 8); c.fill();
  c.strokeStyle = INK; c.lineWidth = 4.4; c.stroke();
  // revolving door wings
  brush(dx, bBot - 104, dx, bBot - 2, 7, "#2c4656", 1);
  brush(dx - 58, bBot - 104, dx - 30, bBot - 2, 5, "rgba(220,242,248,0.8)", 0.95);
  brush(dx + 58, bBot - 104, dx + 30, bBot - 2, 5, "rgba(220,242,248,0.8)", 0.95);
  brush(dx - 44, bBot - 96, dx - 18, bBot - 30, 6, "rgba(255,255,255,0.5)", 0.9);
  // planters flanking the door
  for (const px of [dx - 118, dx + 92]) {
    c.fillStyle = "#6e5136";
    c.beginPath(); c.roundRect(px, bBot - 34, 52, 34, 5); c.fill();
    c.strokeStyle = INK; c.lineWidth = 3.2; c.stroke();
    for (let i = 0; i < 7; i++)
      brush(px + 26, bBot - 32, px + 6 + i * 7, bBot - 66 - (i % 3) * 9,
            5.4, i % 2 ? "#3d8a52" : "#4da362", 1);
  }
  // path from beach to door
  c.beginPath();
  c.moveTo(dx - 84, bBot);
  c.lineTo(dx + 84, bBot);
  c.lineTo(dx + 130, 720);
  c.lineTo(dx - 150, 720);
  c.closePath(); c.fillStyle = "rgba(226,214,196,0.85)"; c.fill();
  for (let i = 0; i < 5; i++)
    brush(dx - 96 + i * 8, bBot + 24 + i * 32, dx + 96 - i * 4, bBot + 24 + i * 32,
          3.6, "rgba(160,146,124,0.6)", 0.9);

  // grain
  for (let i = 0; i < 2000; i++) {
    c.globalAlpha = R(0.03, 0.09);
    c.fillStyle = rng() < 0.5 ? "#000" : "#fff";
    c.fillRect(R(0, W), R(0, 720), R(1, 2.6), R(1, 2.6));
  }
  c.globalAlpha = 1;
  return cv;
}
