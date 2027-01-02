// Intestine background (Level 2), painted once to an offscreen canvas.
// Organic tunnel: fleshy top wall with hanging folds + villi, glistening
// back wall with peristalsis rings and veins, fleshy floor she runs on,
// fold-arch checkpoints, glowing exit. Same anti-geometric technique as
// the street: jittered masses, brush strokes, multi-tone, grain.
// Animated peristalsis pulse + acid bubbles are overlaid in main.js.

import { mulberry32 } from "../logic.js";

const INK = "rgba(66,22,30,0.85)";

export function paintIntestine(level) {
  const S = 1.25;
  const W = level.world.w;
  const GY = level.world.groundY;
  const cv = document.createElement("canvas");
  cv.width = W * S; cv.height = 720 * S;
  const c = cv.getContext("2d");
  c.scale(S, S);
  const rng = mulberry32(20270102);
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

  // ---- back wall: deep red-pink gradient, darker at the ends ----
  const back = c.createLinearGradient(0, 0, 0, 720);
  back.addColorStop(0, "#7e2a38");
  back.addColorStop(0.42, "#a03a48");
  back.addColorStop(0.78, "#8c3040");
  back.addColorStop(1, "#5e1f2c");
  c.fillStyle = back; c.fillRect(0, 0, W, 720);
  // large soft depth masses
  for (let i = 0; i < 90; i++)
    blob(R(-60, W + 60), R(60, 640), R(50, 150),
         pick(["rgba(126,42,56,0.5)", "rgba(178,80,92,0.42)", "rgba(94,31,44,0.5)",
               "rgba(196,102,110,0.36)"]), R(0.6, 1));
  // peristalsis rings: vertical wavy bands, alternating light/shade
  for (let x = 40; x < W + 200; x += 212) {
    const wob = R(-26, 26);
    c.beginPath();
    c.moveTo(x + wob, -20);
    c.bezierCurveTo(x - 52, 170, x + 58, 330, x - 30, 500);
    c.bezierCurveTo(x - 58, 600, x - 10, 680, x + 18, 740);
    c.lineTo(x + 96, 740);
    c.bezierCurveTo(x + 66, 560, x + 118, 360, x + 76, 190);
    c.bezierCurveTo(x + 58, 110, x + 66, 40, x + 92, -20);
    c.closePath();
    const rg = c.createLinearGradient(x - 40, 0, x + 110, 0);
    rg.addColorStop(0, "rgba(70,20,30,0.42)");
    rg.addColorStop(0.5, "rgba(226,128,138,0.30)");
    rg.addColorStop(1, "rgba(70,20,30,0.42)");
    c.fillStyle = rg; c.fill();
    brush(x + 30, 30, x + 4, 660, 7, "rgba(255,190,190,0.34)", 0.8);
  }
  // veins: branching darker red/purple
  for (let i = 0; i < 26; i++) {
    let x = R(0, W), y = R(120, 560);
    const col = pick(["rgba(110,30,52,0.55)", "rgba(84,36,84,0.5)", "rgba(140,44,58,0.5)"]);
    for (let k = 0; k < 5; k++) {
      const nx = x + R(-90, 130), ny = y + R(-60, 60);
      brush(x, y, nx, ny, R(2.4, 5.4), col, 0.85);
      x = nx; y = ny;
    }
  }
  // glistening wet streaks on the back wall (short, local)
  for (let i = 0; i < 150; i++) {
    const x = R(0, W - 120), y = R(170, 580);
    brush(x, y, x + R(34, 110), y + R(-14, 14), R(2.2, 4.6),
          "rgba(255,205,205,0.4)", R(0.25, 0.6));
  }
  // floating bubbles in the tunnel air
  for (let i = 0; i < 60; i++) {
    const x = R(30, W - 30), y = R(210, 560), r = R(3, 11);
    c.beginPath(); c.arc(x, y, r, 0, 7);
    c.fillStyle = "rgba(255,220,220,0.20)"; c.fill();
    c.strokeStyle = "rgba(255,205,205,0.5)"; c.lineWidth = 1.6; c.stroke();
    blob(x - r * 0.36, y - r * 0.4, r * 0.3, "rgba(255,255,255,0.75)", 0.9);
  }

  // ---- entry ring (left) + exit glow (right) ----
  function ring(cx, cy, rx, ry, glow) {
    for (let i = 5; i >= 0; i--) {
      c.beginPath();
      c.ellipse(cx, cy, rx + i * 17, ry + i * 15, 0, 0, 7);
      c.fillStyle = glow
        ? ["#5e1f2c", "#7e2a38", "#a03a48", "#c45a66", "#e08a92", "#f2b8bc"][i]
        : ["#4a1824", "#65222f", "#7e2a38", "#9c3a48", "#b85260", "#cf7a84"][i];
      c.fill();
    }
    c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 7);
    const g = c.createRadialGradient(cx, cy, 12, cx, cy, rx);
    if (glow) {
      g.addColorStop(0, "#fff8dc"); g.addColorStop(0.55, "#ffe9a8");
      g.addColorStop(1, "#f2b880");
    } else {
      g.addColorStop(0, "#2e0e16"); g.addColorStop(0.7, "#4a1824");
      g.addColorStop(1, "#65222f");
    }
    c.fillStyle = g; c.fill();
    // fold wrinkles around the ring
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + R(-0.08, 0.08);
      brush(cx + Math.cos(a) * (rx + 8), cy + Math.sin(a) * (ry + 8),
            cx + Math.cos(a) * (rx + R(52, 86)), cy + Math.sin(a) * (ry + R(46, 78)),
            R(3.4, 6.4), "rgba(80,26,38,0.55)", 0.9);
      brush(cx + Math.cos(a) * (rx + 20), cy + Math.sin(a) * (ry + 18),
            cx + Math.cos(a) * (rx + 58), cy + Math.sin(a) * (ry + 52),
            3, "rgba(255,190,190,0.4)", 0.8);
    }
    c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 7);
    c.strokeStyle = INK; c.lineWidth = 4.4; c.globalAlpha = 0.75; c.stroke(); c.globalAlpha = 1;
  }
  ring(6, 392, 96, 196, false); // dark entry she dropped through
  // exit: bright opening with light spilling left
  const spill = c.createLinearGradient(W - 620, 0, W, 0);
  spill.addColorStop(0, "rgba(255,233,168,0)");
  spill.addColorStop(1, "rgba(255,233,168,0.42)");
  c.fillStyle = spill; c.fillRect(W - 620, 120, 620, 540);
  ring(level.landmarks.exitX + 120, 396, 104, 208, true);
  for (let i = 0; i < 9; i++) // light rays
    brush(level.landmarks.exitX + 60, 396, level.landmarks.exitX - R(180, 420),
          396 + R(-190, 190), R(4, 9), "rgba(255,240,200,0.4)", 0.8);

  // ---- checkpoint fold arches (safe alcoves) ----
  for (const fx of level.landmarks.folds) {
    // arch of flesh over the safe spot
    c.beginPath();
    c.ellipse(fx, GY + 6, 136, 262, 0, Math.PI, 0);
    c.ellipse(fx, GY + 6, 76, 196, 0, 0, Math.PI, true);
    c.closePath();
    const ag = c.createLinearGradient(fx - 118, 0, fx + 118, 0);
    ag.addColorStop(0, "#8c3040"); ag.addColorStop(0.5, "#c45a66"); ag.addColorStop(1, "#7e2a38");
    c.fillStyle = ag; c.fill();
    c.strokeStyle = INK; c.lineWidth = 4; c.globalAlpha = 0.7; c.stroke(); c.globalAlpha = 1;
    // arch wrinkles + villi bumps along it
    for (let i = 0; i < 15; i++) {
      const a = Math.PI + (i / 14) * Math.PI;
      const x = fx + Math.cos(a) * 106, y = GY + 6 + Math.sin(a) * 229;
      blob(x, y, R(11, 20), pick(["#d47884", "#b85260", "#e08a92"]), 0.9);
      brush(x, y, fx + Math.cos(a) * 74, GY + 6 + Math.sin(a) * 190, 4,
            "rgba(90,28,40,0.5)", 0.9);
    }
    brush(fx - 96, GY - 120, fx - 60, GY - 216, 8, "rgba(255,205,205,0.5)", 0.9);
    // polyp cluster at the base
    for (let i = 0; i < 7; i++)
      blob(fx + R(-96, 96), GY - R(2, 20), R(9, 19),
           pick(["#d47884", "#e08a92", "#c45a66"]), 0.82);
    // calm ground tint inside the alcove
    c.fillStyle = "rgba(255,214,190,0.14)";
    c.fillRect(fx - 92, GY, 184, 64);
  }

  // ---- top wall: hanging fleshy folds with villi ----
  {
    const topEdge = [];
    for (let x = -40; x <= W + 40; x += 92)
      topEdge.push([x, 148 + Math.sin(x * 0.011) * 42 + R(-16, 16)]);
    const tg = c.createLinearGradient(0, 0, 0, 230);
    tg.addColorStop(0, "#5e1f2c"); tg.addColorStop(0.55, "#93364a"); tg.addColorStop(1, "#c45a66");
    c.beginPath();
    c.moveTo(-40, -30); c.lineTo(W + 40, -30);
    for (let i = topEdge.length - 1; i >= 0; i--) {
      const [x, y] = topEdge[i];
      const [px, py] = topEdge[Math.max(0, i - 1)];
      c.quadraticCurveTo((x + px) / 2, Math.max(y, py) + 34, px, py);
    }
    c.closePath(); c.fillStyle = tg; c.fill();
    // fold lobes hanging from the edge
    for (let x = 10; x < W; x += R(52, 88)) {
      const y = 140 + Math.sin(x * 0.011) * 42;
      const len = R(24, 62);
      const lg = c.createLinearGradient(x, y - 30, x, y + len);
      lg.addColorStop(0, "#b85260"); lg.addColorStop(1, "#e08a92");
      c.fillStyle = lg;
      c.beginPath();
      c.moveTo(x - R(34, 52), y - 26);
      c.bezierCurveTo(x - 42, y + len * 0.5, x - 20, y + len, x, y + len + 6);
      c.bezierCurveTo(x + 22, y + len, x + 42, y + len * 0.45, x + R(34, 52), y - 26);
      c.closePath(); c.fill();
      c.strokeStyle = INK; c.lineWidth = 2.6; c.globalAlpha = 0.34; c.stroke(); c.globalAlpha = 1;
      brush(x - 14, y - 8, x - 6, y + len - 10, 7, "rgba(255,205,205,0.5)", 0.9);
      blob(x + R(-8, 8), y + len + 10, R(4, 7), "rgba(255,220,220,0.8)", 1.2); // drip
    }
    // villi: dense small bumps on the top wall
    for (let i = 0; i < 420; i++) {
      const x = R(0, W), y = R(6, 150 + Math.sin(x * 0.011) * 42);
      blob(x, y, R(4, 10), pick(["#d47884", "#c45a66", "#e8a0a8", "#a03a48"]), 0.9, 0.9);
    }
    for (let i = 0; i < 90; i++) {
      const x = R(0, W - 90), y = R(12, 126);
      brush(x, y, x + R(30, 86), y + R(-10, 12), R(2.4, 4.4),
            "rgba(255,205,205,0.45)", 0.7);
    }
  }

  // ---- floor: fleshy ground she runs on ----
  {
    const fg = c.createLinearGradient(0, GY - 26, 0, 720);
    fg.addColorStop(0, "#d47884"); fg.addColorStop(0.3, "#b85260");
    fg.addColorStop(0.75, "#8c3040"); fg.addColorStop(1, "#5e1f2c");
    c.beginPath();
    c.moveTo(-40, 720); c.lineTo(-40, GY + 16);
    for (let x = -40; x <= W + 40; x += 84) {
      const y = GY + Math.sin(x * 0.013 + 2) * 7 + R(-3, 3);
      c.quadraticCurveTo(x + 42, y - 13, x + 84, GY + Math.sin((x + 84) * 0.013 + 2) * 7);
    }
    c.lineTo(W + 40, 720); c.closePath();
    c.fillStyle = fg; c.fill();
    // floor fold ridges running across
    for (let x = 30; x < W; x += R(120, 190)) {
      brush(x, GY + 8, x + R(-24, 24), 716, R(9, 17), "rgba(90,28,40,0.4)", 0.85);
      brush(x + 16, GY + 6, x + R(-6, 30), 700, 6, "rgba(255,205,205,0.4)", 0.85);
    }
    // villi carpet bumps + wet shine along the running line
    for (let i = 0; i < 520; i++)
      blob(R(0, W), R(GY + 2, 714), R(3.4, 9),
           pick(["#e08a92", "#c45a66", "#d47884", "#93364a"]), 0.72, 0.92);
    for (let i = 0; i < 130; i++) {
      const x = R(0, W - 110), y = R(GY + 3, GY + 24);
      brush(x, y, x + R(36, 104), y + R(-3, 4),
            R(2.4, 4.6), "rgba(255,225,225,0.5)", R(0.3, 0.65));
    }
    // scattered food bits she is running past
    for (let i = 0; i < 26; i++) {
      const x = R(60, W - 60);
      blob(x, GY + R(10, 34), R(6, 14),
           pick(["#a85a34", "#f4c95d", "#7ec850", "#d93826"]), 0.72);
    }
  }

  // ---- warm centre light, vignette, grain ----
  const warm = c.createRadialGradient(W / 2, 380, 200, W / 2, 400, W * 0.58);
  warm.addColorStop(0, "rgba(255,180,170,0.16)");
  warm.addColorStop(0.6, "rgba(255,180,170,0)");
  warm.addColorStop(1, "rgba(30,8,16,0.4)");
  c.fillStyle = warm; c.fillRect(0, 0, W, 720);
  for (let i = 0; i < 11000; i++) {
    c.fillStyle = rng() < 0.5 ? "rgba(255,230,225,0.05)" : "rgba(30,10,16,0.07)";
    c.fillRect(R(0, W), R(0, 720), R(1, 2.6), R(1, 2.2));
  }
  return cv;
}
