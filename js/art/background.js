// Painterly street background, painted once to an offscreen canvas and used
// as a Phaser texture. Anti-geometric technique: every shape is jittered,
// brush-stroked, multi-toned and grained — no clean vector primitives.
// Coordinates are world units (1280x720); canvas is painted at 1.25x.

import { mulberry32 } from "../logic.js";

const INK = "rgba(43,26,18,0.85)";

export function paintBackground(level) {
  const S = 1.25;
  const cv = document.createElement("canvas");
  cv.width = 1280 * S; cv.height = 720 * S;
  const c = cv.getContext("2d");
  c.scale(S, S);
  const rng = mulberry32(20270101);
  const R = (a, b) => a + rng() * (b - a);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];

  function jitterPoly(pts, j = 3) {
    c.beginPath();
    pts.forEach(([x, y], i) => {
      const px = x + R(-j, j), py = y + R(-j, j);
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    });
    c.closePath();
  }
  function blob(cx, cy, r, color, squash = 0.82) {
    c.beginPath();
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = r * R(0.72, 1.18);
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * squash;
      if (i === 0) c.moveTo(x, y);
      else {
        const pa = ((i - 0.5) / n) * Math.PI * 2;
        c.quadraticCurveTo(cx + Math.cos(pa) * r * 1.12, cy + Math.sin(pa) * r * 1.12 * squash, x, y);
      }
    }
    c.fillStyle = color; c.fill();
  }
  function brush(x0, y0, x1, y1, w, color, alpha = 0.5) {
    c.strokeStyle = color; c.globalAlpha = alpha;
    c.lineWidth = w; c.lineCap = "round";
    c.beginPath(); c.moveTo(x0, y0);
    c.quadraticCurveTo((x0 + x1) / 2 + R(-6, 6), (y0 + y1) / 2 + R(-6, 6), x1, y1);
    c.stroke(); c.globalAlpha = 1;
  }
  function inkLine(pts, w = 3, alpha = 0.8) {
    c.strokeStyle = INK; c.globalAlpha = alpha; c.lineWidth = w;
    c.lineJoin = "round"; c.lineCap = "round";
    c.beginPath();
    pts.forEach(([x, y], i) => i ? c.lineTo(x + R(-1.5, 1.5), y + R(-1.5, 1.5)) : c.moveTo(x, y));
    c.stroke(); c.globalAlpha = 1;
  }

  // ---- sky, sunset, rooftops ----
  const sky = c.createLinearGradient(0, 0, 0, 200);
  sky.addColorStop(0, level.theme.sky[0]);
  sky.addColorStop(0.55, level.theme.sky[1]);
  sky.addColorStop(1, level.theme.sky[2]);
  c.fillStyle = sky; c.fillRect(0, 0, 1280, 720);
  const sun = c.createRadialGradient(1120, 78, 8, 1120, 78, 190);
  sun.addColorStop(0, "rgba(255,240,200,0.95)");
  sun.addColorStop(0.25, "rgba(255,205,130,0.55)");
  sun.addColorStop(1, "rgba(255,180,110,0)");
  c.fillStyle = sun; c.fillRect(880, 0, 400, 300);
  blob(1120, 76, 40, "#fff3cf", 0.95);
  for (const [cx, cy, s] of [[180, 62, 1], [520, 44, 0.8], [840, 70, 0.9], [330, 96, 0.6]]) {
    for (let i = 0; i < 7; i++)
      blob(cx + R(-58, 58) * s, cy + R(-10, 12) * s, R(20, 38) * s,
           i % 3 ? "rgba(255,244,224,0.92)" : "rgba(246,196,168,0.85)");
    brush(cx - 60 * s, cy + 16 * s, cx + 64 * s, cy + 13 * s, 5, "#e8a58c", 0.5);
  }
  // distant roofs + water tower + antennas + wires + birds
  c.fillStyle = "#8a5a63";
  jitterPoly([[0, 132], [240, 132], [240, 108], [60, 108], [60, 96], [0, 96]]); c.fill();
  jitterPoly([[430, 132], [820, 132], [820, 104], [430, 104]]); c.fill();
  jitterPoly([[960, 132], [1280, 132], [1280, 112], [960, 112]]); c.fill();
  c.fillStyle = "#6e4550";
  jitterPoly([[648, 104], [656, 58], [692, 58], [700, 104]]); c.fill();
  jitterPoly([[642, 60], [674, 34], [706, 60]]); c.fill();
  inkLine([[656, 104], [650, 132]], 4); inkLine([[692, 104], [698, 132]], 4);
  for (const ax of [150, 380, 1010, 1200]) {
    inkLine([[ax, 112], [ax, 58]], 3);
    inkLine([[ax - 20, 72], [ax + 20, 72]], 2.4);
    inkLine([[ax - 14, 86], [ax + 14, 86]], 2.4);
  }
  c.strokeStyle = "rgba(43,26,18,0.55)"; c.lineWidth = 2;
  for (const [y0, sag] of [[66, 26], [86, 34]]) {
    c.beginPath(); c.moveTo(0, y0);
    c.quadraticCurveTo(640, y0 + sag * 2, 1280, y0 - 8); c.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const bx = R(120, 1160), by = R(40, 110), s = R(5, 9);
    inkLine([[bx - s, by], [bx, by - s * 0.55], [bx + s, by]], 2.2, 0.7);
  }

  // ---- main brick wall ----
  const wallGrad = c.createLinearGradient(0, 118, 0, 612);
  wallGrad.addColorStop(0, "#b06a4c"); wallGrad.addColorStop(1, "#8c4c36");
  c.fillStyle = wallGrad; c.fillRect(0, 118, 1280, 494);
  c.fillStyle = "rgba(255,190,130,0.16)"; c.fillRect(1010, 118, 270, 494); // sun side
  c.fillStyle = "rgba(70,40,60,0.18)"; c.fillRect(0, 118, 250, 494);      // shade side
  const brickTones = ["#a85b43", "#b46a4a", "#9c5138", "#bc7552", "#93503c", "#aa6248"];
  for (let y = 126; y < 606; y += 21) {
    const off = ((y / 21) | 0) % 2 ? 34 : 0;
    for (let x = -40 + off; x < 1280; x += 68) {
      c.fillStyle = pick(brickTones);
      c.globalAlpha = R(0.5, 0.95);
      const bx = x + R(-2, 2), by = y + R(-1.5, 1.5);
      c.beginPath();
      c.roundRect(bx, by, R(58, 66), R(15, 18), 3);
      c.fill();
      if (rng() < 0.3) brush(bx + 4, by + 13, bx + R(30, 58), by + 13, 2.4, "#7c3f2c", 0.35);
    }
  }
  c.globalAlpha = 1;
  // grime streaks + cracks
  for (let i = 0; i < 46; i++) {
    const x = R(10, 1270);
    brush(x, R(130, 300), x + R(-8, 8), R(380, 610), R(3, 9), "#5e3428", R(0.08, 0.22));
  }
  for (let i = 0; i < 12; i++) {
    let x = R(30, 1250), y = R(150, 420);
    const pts = [[x, y]];
    for (let k = 0; k < 5; k++) { x += R(-16, 16); y += R(14, 34); pts.push([x, y]); }
    inkLine(pts, 1.8, 0.4);
  }
  // cornice
  c.fillStyle = "#7c4634"; c.fillRect(0, 118, 1280, 14);
  c.fillStyle = "#c98a5e"; c.fillRect(0, 118, 1280, 4);
  for (let x = 8; x < 1280; x += 42) { c.fillStyle = "#8c5138"; c.fillRect(x, 132, 22, 9); }

  c.fillStyle = "rgba(96,54,44,0.2)"; c.fillRect(0, 118, 1280, 494);

  c.fillStyle = "rgba(70,40,48,0.16)"; c.fillRect(0, 340, 1280, 272);

  // ---- windows ----
  function window_(x, y, w, h, opts = {}) {
    const warm = opts.warm;
    c.fillStyle = "#5e3a2c";
    jitterPoly([[x - 7, y - 7], [x + w + 7, y - 7], [x + w + 7, y + h + 7], [x - 7, y + h + 7]], 2); c.fill();
    const g = c.createLinearGradient(x, y, x + w, y + h);
    if (warm) { g.addColorStop(0, "#ffd98f"); g.addColorStop(1, "#e8975a"); }
    else { g.addColorStop(0, "#bfe0ea"); g.addColorStop(0.6, "#7fb2c9"); g.addColorStop(1, "#5d8aa8"); }
    c.fillStyle = g; c.fillRect(x, y, w, h);
    // curtain folds
    for (let i = 0; i < 5; i++) {
      const cxp = x + (i / 4) * w;
      brush(cxp, y + 4, cxp + R(-7, 7), y + h - 4, R(6, 11),
            warm ? "#fff0d0" : "#eaf6fb", 0.4);
      brush(cxp + 6, y + 4, cxp + R(0, 12), y + h - 4, 3.4,
            warm ? "#c97a44" : "#4a7290", 0.35);
    }
    // diagonal reflection slash
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.fillStyle = "rgba(255,255,255,0.34)";
    jitterPoly([[x + w * 0.18, y + h], [x + w * 0.55, y], [x + w * 0.78, y], [x + w * 0.42, y + h]], 2);
    c.fill(); c.restore();
    if (opts.cat) { // cat silhouette sitting in window
      c.fillStyle = "#3a2a30";
      blob(x + w * 0.62, y + h * 0.74, w * 0.2, "#3a2a30", 1.15);
      blob(x + w * 0.62, y + h * 0.44, w * 0.14, "#3a2a30", 0.95);
      jitterPoly([[x + w * 0.52, y + h * 0.36], [x + w * 0.55, y + h * 0.22], [x + w * 0.62, y + h * 0.33]], 1); c.fill();
      jitterPoly([[x + w * 0.66, y + h * 0.33], [x + w * 0.74, y + h * 0.22], [x + w * 0.76, y + h * 0.37]], 1); c.fill();
      brush(x + w * 0.78, y + h * 0.9, x + w * 0.92, y + h * 0.62, 6, "#3a2a30", 0.95);
    }
    if (opts.crack) {
      const cxp = x + w * 0.6, cyp = y + h * 0.4;
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + R(-0.2, 0.2);
        inkLine([[cxp, cyp], [cxp + Math.cos(a) * w * R(0.2, 0.42), cyp + Math.sin(a) * h * R(0.2, 0.4)]], 1.6, 0.65);
      }
      blob(cxp, cyp, 4, "rgba(255,255,255,0.8)");
    }
    // frame cross + sill + plant
    inkLine([[x + w / 2, y], [x + w / 2, y + h]], 5, 0.75);
    inkLine([[x, y + h * 0.42], [x + w, y + h * 0.42]], 5, 0.75);
    c.fillStyle = "#6e4433"; c.fillRect(x - 11, y + h + 5, w + 22, 9);
    c.fillStyle = "#d8b490"; c.fillRect(x - 11, y + h + 5, w + 22, 3);
    if (opts.plant) {
      c.fillStyle = "#b45a38";
      jitterPoly([[x + 6, y + h - 16], [x + 34, y + h - 16], [x + 30, y + h + 4], [x + 10, y + h + 4]], 1.5); c.fill();
      for (let i = 0; i < 9; i++)
        blob(x + 20 + R(-17, 17), y + h - 24 + R(-9, 6), R(7, 13), pick(["#4d8a4a", "#5fa055", "#3c7340"]));
    }
  }
  window_(52, 158, 86, 128, { plant: true });
  window_(168, 158, 86, 128, { cat: true });
  window_(352, 152, 92, 132, { warm: true });
  window_(486, 152, 92, 132, { crack: true });
  window_(712, 152, 92, 132, {});
  window_(846, 152, 92, 132, { warm: true, plant: true });
  window_(1086, 158, 80, 122, { warm: true });
  window_(1186, 158, 72, 122, {});
  window_(52, 330, 80, 104, {});
  window_(352, 336, 92, 126, { plant: true });
  window_(846, 336, 92, 126, { crack: true });

  // ---- balconies / fire escapes (bottle sources) ----
  function balcony(cx) {
    const x0 = cx - 128, x1 = cx + 128, y = 252;
    // platform
    c.fillStyle = "#4a3436";
    jitterPoly([[x0, y], [x1, y], [x1 - 8, y + 13], [x0 + 8, y + 13]], 2); c.fill();
    for (let x = x0 + 8; x < x1 - 4; x += 16) inkLine([[x, y + 2], [x - 2, y + 11]], 2.4, 0.7);
    // rails
    inkLine([[x0, y - 58], [x1, y - 58]], 5, 0.9);
    inkLine([[x0, y - 30], [x1, y - 30]], 3.4, 0.85);
    for (let x = x0 + 4; x <= x1; x += 21) inkLine([[x, y - 58], [x + R(-2, 2), y]], 3, 0.85);
    inkLine([[x0, y - 58], [x0, y]], 5, 0.9); inkLine([[x1, y - 58], [x1, y]], 5, 0.9);
    // diagonal supports + ladder
    inkLine([[x0 + 14, y + 12], [x0 + 44, y + 46]], 4.4, 0.8);
    inkLine([[x1 - 14, y + 12], [x1 - 44, y + 46]], 4.4, 0.8);
    inkLine([[x1 - 22, y], [x1 - 22, y + 118]], 4, 0.8);
    inkLine([[x1 - 46, y], [x1 - 46, y + 118]], 4, 0.8);
    for (let ly = y + 16; ly < y + 116; ly += 19) inkLine([[x1 - 46, ly], [x1 - 22, ly]], 3.2, 0.8);
    // crate of bottles + plant on the balcony
    c.fillStyle = "#8a6238";
    jitterPoly([[cx + 52, y - 34], [cx + 108, y - 34], [cx + 104, y - 2], [cx + 56, y - 2]], 2); c.fill();
    inkLine([[cx + 54, y - 18], [cx + 106, y - 18]], 3, 0.7);
    for (let i = 0; i < 4; i++) {
      const bx = cx + 62 + i * 13;
      c.fillStyle = pick(["#2e7d46", "#b06a1e", "#2e7d46"]);
      jitterPoly([[bx, y - 52], [bx + 8, y - 52], [bx + 9, y - 30], [bx - 1, y - 30]], 1); c.fill();
    }
    c.fillStyle = "#b45a38";
    jitterPoly([[x0 + 12, y - 26], [x0 + 42, y - 26], [x0 + 38, y - 2], [x0 + 16, y - 2]], 1.5); c.fill();
    for (let i = 0; i < 8; i++)
      blob(x0 + 27 + R(-18, 18), y - 36 + R(-10, 4), R(8, 15), pick(["#4d8a4a", "#67a85c", "#3c7340"]));
    // pigeon
    const px = cx - 62, py = y - 62;
    blob(px, py, 11, "#9aa4b5", 0.8); blob(px + 10, py - 8, 6.4, "#7d8aa0");
    jitterPoly([[px - 9, py - 2], [px - 24, py + 3], [px - 8, py + 6]], 1);
    c.fillStyle = "#7d8aa0"; c.fill();
    c.fillStyle = INK; c.beginPath(); c.arc(px + 12, py - 9, 1.7, 0, 7); c.fill();
  }
  balcony(430); balcony(880);

  // laundry line
  c.strokeStyle = "rgba(43,26,18,0.6)"; c.lineWidth = 2.2;
  c.beginPath(); c.moveTo(272, 300); c.quadraticCurveTo(430, 330, 586, 302); c.stroke();
  const cloth = ["#f2e3c9", "#e4573d", "#7fb2c9", "#f4c95d"];
  [318, 386, 456, 522].forEach((x, i) => {
    const y = 310 + Math.sin((x - 272) / 314 * Math.PI) * 13;
    c.fillStyle = cloth[i];
    jitterPoly([[x, y], [x + 44, y + 2], [x + 40, y + 52], [x + 22, y + 44], [x + 4, y + 54]], 2.4); c.fill();
    brush(x + 10, y + 6, x + 12, y + 46, 4, "rgba(0,0,0,0.18)", 0.5);
  });

  // ---- home door + porch awning (left safe) ----
  c.fillStyle = "rgba(60,32,44,0.28)";
  jitterPoly([[36, 612], [268, 612], [248, 356], [30, 356]], 3); c.fill();
  c.fillStyle = "#175e63";
  jitterPoly([[66, 612], [66, 392], [88, 368], [168, 368], [188, 392], [188, 612]], 2); c.fill();
  const doorG = c.createLinearGradient(66, 0, 188, 0);
  doorG.addColorStop(0, "#1d767c"); doorG.addColorStop(0.6, "#2b969c"); doorG.addColorStop(1, "#155258");
  c.fillStyle = doorG;
  jitterPoly([[76, 612], [76, 396], [94, 378], [162, 378], [178, 396], [178, 612]], 2); c.fill();
  for (const py of [486, 548]) {
    c.strokeStyle = "rgba(10,40,44,0.75)"; c.lineWidth = 4;
    c.strokeRect(94, py, 66, 46);
    brush(98, py + 4, 156, py + 4, 3, "#7fd0d4", 0.5);
  }
  blob(127, 432, 30, "#ffd98f", 1);
  inkLine([[97, 432], [157, 432]], 4, 0.8); inkLine([[127, 402], [127, 462]], 4, 0.8);
  c.strokeStyle = INK; c.lineWidth = 4;
  c.beginPath(); c.arc(127, 432, 30, 0, 7); c.stroke();
  blob(166, 512, 6, "#f4c95d"); blob(164, 510, 2.4, "#fff3cf");
  inkLine([[58, 612], [58, 386], [86, 360], [170, 360], [196, 386], [196, 612]], 4.4, 0.85);
  // steps
  c.fillStyle = "#9b8d84"; c.fillRect(48, 600, 162, 12);
  c.fillStyle = "#b3a398"; c.fillRect(58, 588, 142, 12);
  // awning: striped cloth with scalloped hem
  function awning(x0, x1, y, colors) {
    const n = 9, w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      c.fillStyle = colors[i % colors.length];
      jitterPoly([[x0 + i * w, y], [x0 + (i + 1) * w, y],
                  [x0 + (i + 1) * w + 7, y + 40], [x0 + i * w - 4, y + 40]], 2);
      c.fill();
      c.beginPath();
      c.arc(x0 + i * w + w / 2 + 2, y + 40, w / 2 + 2, 0, Math.PI);
      c.fill();
      brush(x0 + i * w + 5, y + 4, x0 + i * w + 3, y + 38, 4, "rgba(0,0,0,0.16)", 0.55);
    }
    inkLine([[x0 - 4, y], [x1 + 6, y]], 4, 0.85);
    inkLine([[x0 + 4, y + 44], [x0 - 12, y + 84]], 3.4, 0.8);
    inkLine([[x1 - 2, y + 44], [x1 + 14, y + 84]], 3.4, 0.8);
  }
  awning(28, 252, 318, ["#1d767c", "#fdf3e2"]);
  // porch lamp + pots
  inkLine([[224, 392], [224, 416]], 3.4);
  blob(224, 428, 13, "#ffd98f"); blob(224, 428, 22, "rgba(255,205,120,0.3)");
  c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(224, 428, 13, 0, 7); c.stroke();
  for (const px of [36, 214]) {
    c.fillStyle = "#b45a38";
    jitterPoly([[px, 578], [px + 38, 578], [px + 33, 612], [px + 5, 612]], 1.6); c.fill();
    for (let i = 0; i < 8; i++)
      blob(px + 19 + R(-18, 18), 566 + R(-12, 6), R(7, 13), pick(["#4d8a4a", "#67a85c", "#e4573d", "#f4c95d"]));
  }

  // ---- cafe (right safe / goal) ----
  c.fillStyle = "rgba(255,190,120,0.20)"; c.fillRect(1028, 318, 252, 294);
  awning(1032, 1276, 318, ["#e4573d", "#fdf3e2"]);
  c.fillStyle = "#4a2e24";
  jitterPoly([[1048, 612], [1048, 392], [1264, 392], [1264, 612]], 2); c.fill();
  const cafeG = c.createLinearGradient(0, 392, 0, 612);
  cafeG.addColorStop(0, "#ffdf9e"); cafeG.addColorStop(1, "#e8975a");
  c.fillStyle = cafeG; c.fillRect(1060, 404, 192, 196);
  // interior: lamps, counter, patron silhouette, bottles shelf
  for (const lx of [1096, 1156, 1216]) {
    inkLine([[lx, 404], [lx, 436]], 3, 0.8);
    jitterPoly([[lx - 17, 458], [lx, 434], [lx + 17, 458]], 1.6);
    c.fillStyle = "#c9452f"; c.fill();
    blob(lx, 464, 7, "#fff3cf"); blob(lx, 464, 17, "rgba(255,220,150,0.4)");
  }
  c.fillStyle = "#7a4a34"; c.fillRect(1060, 540, 192, 60);
  c.fillStyle = "#9c6544"; c.fillRect(1060, 540, 192, 10);
  blob(1136, 508, 21, "#5e3a30", 1.1); blob(1136, 470, 14, "#5e3a30");
  brush(1152, 500, 1174, 524, 11, "#5e3a30", 0.95);
  blob(1182, 520, 8, "#fdf3e2");
  for (let i = 0; i < 5; i++) {
    c.fillStyle = pick(["#2e7d46", "#b06a1e", "#7a3b5e"]);
    const bx = 1196 + i * 12;
    jitterPoly([[bx, 502], [bx + 8, 502], [bx + 9, 538], [bx - 1, 538]], 1); c.fill();
  }
  c.save(); c.beginPath(); c.rect(1060, 404, 192, 196); c.clip();
  c.fillStyle = "rgba(255,255,255,0.26)";
  jitterPoly([[1086, 600], [1150, 404], [1186, 404], [1126, 600]], 2); c.fill();
  c.restore();
  inkLine([[1156, 404], [1156, 600]], 5, 0.8);
  inkLine([[1048, 612], [1048, 392], [1264, 392], [1264, 612]], 4.4, 0.9);
  // round cafe sign
  blob(1036, 356, 27, "#fdf3e2"); c.strokeStyle = INK; c.lineWidth = 3.6;
  c.beginPath(); c.arc(1036, 356, 27, 0, 7); c.stroke();
  c.fillStyle = "#e4573d";
  jitterPoly([[1024, 348], [1046, 348], [1044, 364], [1026, 364]], 1.4); c.fill();
  brush(1046, 352, 1054, 356, 3.4, "#e4573d", 0.95);
  brush(1028, 342, 1042, 338, 3, "#b7a894", 0.9);

  // ---- tree (mid safe) ----
  c.fillStyle = "rgba(50,70,40,0.30)";
  c.beginPath(); c.ellipse(640, 614, 96, 13, 0, 0, 7); c.fill();
  // trunk: tapered, leaning, bark strokes, roots
  const trunkG = c.createLinearGradient(606, 0, 676, 0);
  trunkG.addColorStop(0, "#5e4030"); trunkG.addColorStop(0.55, "#7d5740"); trunkG.addColorStop(1, "#4c3226");
  c.fillStyle = trunkG;
  jitterPoly([[618, 612], [626, 500], [622, 420], [636, 356], [652, 356], [660, 430], [656, 512], [668, 612],
              [648, 600], [640, 612], [630, 600]], 3); c.fill();
  for (let i = 0; i < 16; i++) {
    const x = R(624, 660);
    brush(x, R(380, 480), x + R(-7, 7), R(540, 606), R(2, 4.4), i % 3 ? "#3e281c" : "#9c7250", 0.55);
  }
  for (const [bx, by] of [[560, 300], [640, 262], [724, 302], [596, 276], [690, 272]]) {
    brush(644, 372, bx, by, 13, "#5e4030", 0.98);
    brush(644, 368, bx, by - 4, 5, "#8a6547", 0.8);
  }
  // foliage: many leaf clumps, dark core -> lit rim, oranges
  const greens = ["#27502e", "#316236", "#3e7340", "#52854c", "#65965a"];
  for (let i = 0; i < 130; i++) {
    const a = rng() * Math.PI * 2, rr = Math.pow(rng(), 0.6);
    const x = 640 + Math.cos(a) * rr * 168, y = 292 + Math.sin(a) * rr * 104;
    const lit = (x - 640) / 168 * 0.5 + (292 - y) / 104 * 0.5;
    const tone = greens[Math.max(0, Math.min(4, Math.floor(2 + lit * 2.4 + R(-1, 1))))];
    blob(x, y, R(17, 40), tone);
  }
  for (let i = 0; i < 90; i++) { // leaf strokes
    const a = rng() * Math.PI * 2, rr = Math.pow(rng(), 0.7);
    const x = 640 + Math.cos(a) * rr * 172, y = 292 + Math.sin(a) * rr * 108;
    brush(x, y, x + R(-16, 16), y + R(4, 15), R(2.4, 4.4),
          pick(["#2a5c30", "#8fce7c", "#5da355"]), 0.65);
  }
  for (let i = 0; i < 11; i++) {
    const x = 640 + R(-140, 140), y = 292 + R(-78, 78);
    blob(x, y, R(7, 10), "#f08c2e"); blob(x - 3, y - 3, 2.6, "#ffd9a0");
  }
  // dappled light under canopy
  for (let i = 0; i < 26; i++)
    blob(640 + R(-86, 86), 606 + R(-4, 8), R(6, 17), "rgba(255,226,160,0.30)", 0.32);

  // ---- graffiti + posters ----
  function graffiti(x, y, colors) {
    colors.forEach((col, i) => {
      const gx = x + i * 62, gy = y + Math.sin(i * 1.4) * 9;
      c.fillStyle = col;
      jitterPoly([[gx, gy], [gx + 52, gy - 8], [gx + 58, gy + 34], [gx + 40, gy + 52],
                  [gx + 8, gy + 48], [gx - 6, gy + 22]], 4); c.fill();
      c.strokeStyle = INK; c.lineWidth = 3.4; c.globalAlpha = 0.8; c.stroke(); c.globalAlpha = 1;
      blob(gx + 26, gy + 22, 11, "rgba(0,0,0,0.30)", 1.25);
      brush(gx + 8, gy + 6, gx + 40, gy, 5, "rgba(255,255,255,0.75)", 0.8);
      brush(gx + 18, gy + 50, gx + 17, gy + R(66, 86), 4.4, col, 0.85); // drip
    });
    // crown + arrow
    c.fillStyle = "#f4c95d";
    jitterPoly([[x + 6, y - 16], [x + 16, y - 34], [x + 26, y - 18], [x + 36, y - 36],
                [x + 44, y - 14], [x + 24, y - 8]], 2); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke();
    const ax = x + colors.length * 62 + 6;
    c.fillStyle = colors[colors.length - 1];
    jitterPoly([[ax, y + 14], [ax + 34, y + 22], [ax + 12, y + 34], [ax + 16, y + 24], [ax, y + 26]], 2); c.fill();
    c.stroke();
  }
  graffiti(288, 478, ["#46665f", "#93764a", "#85555f", "#46665f"]);
  graffiti(726, 486, ["#524870", "#46665f", "#93764a"]);
  function poster(x, y, rot) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.fillStyle = "#f2e7d2";
    jitterPoly([[-34, -48], [34, -48], [36, 30], [18, 48], [2, 34], [-16, 50], [-36, 32]], 2); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2.6; c.globalAlpha = 0.7; c.stroke(); c.globalAlpha = 1;
    blob(0, -18, 17, "#e4573d");
    for (let i = 0; i < 4; i++) brush(-22, 10 + i * 10, R(6, 24), 10 + i * 10, 4, "#8a7a68", 0.85);
    c.restore();
  }
  poster(982, 452, 0.05); poster(292, 392, -0.07);

  // ---- street props: bins, boxes, fallen bottles, puddles ----
  function bin(x) {
    const g = c.createLinearGradient(x, 0, x + 62, 0);
    g.addColorStop(0, "#6d7a86"); g.addColorStop(0.45, "#aeb9c2"); g.addColorStop(1, "#5d6873");
    c.fillStyle = g;
    jitterPoly([[x + 4, 532], [x + 58, 532], [x + 52, 612], [x + 10, 612]], 2); c.fill();
    for (let i = 0; i < 5; i++)
      brush(x + 12 + i * 10, 540, x + 11 + i * 10, 604, 3, "rgba(40,50,60,0.4)", 0.7);
    c.fillStyle = "#8d99a4";
    c.beginPath(); c.ellipse(x + 31, 530, 34, 9, 0, 0, 7); c.fill();
    c.strokeStyle = INK; c.lineWidth = 3; c.globalAlpha = 0.8; c.stroke(); c.globalAlpha = 1;
    blob(x + 18, 522, 10, "#e8dcc2", 0.7); blob(x + 42, 524, 8, "#c9b896", 0.7);
    brush(x + 44, 518, x + 56, 504, 5, "#f4c95d", 0.95); // banana peel
    brush(x + 48, 518, x + 40, 502, 5, "#f4c95d", 0.95);
  }
  bin(262); bin(946);
  function boxes(x, y) {
    for (const [dx, dy, w, h] of [[0, 0, 58, 46], [8, -42, 48, 42]]) {
      c.fillStyle = dy ? "#c49a68" : "#b08854";
      jitterPoly([[x + dx, y + dy], [x + dx + w, y + dy - 4], [x + dx + w, y + dy + h], [x + dx, y + dy + h]], 2);
      c.fill();
      c.strokeStyle = INK; c.lineWidth = 2.8; c.globalAlpha = 0.75; c.stroke(); c.globalAlpha = 1;
      brush(x + dx + w / 2, y + dy, x + dx + w / 2, y + dy + h, 7, "#e3c491", 0.85);
    }
  }
  boxes(700, 566); boxes(548, 572);
  function fallenBottle(x, y, col, flip) {
    c.save(); c.translate(x, y); c.scale(flip, 1); c.rotate(R(-0.06, 0.06));
    c.fillStyle = col;
    jitterPoly([[-30, 2], [-8, -7], [6, 0], [24, -5], [38, 3], [10, 7], [-18, 7]], 1.4); c.fill();
    brush(-24, -2, 30, -1, 3, "rgba(255,255,255,0.55)", 0.9);
    c.restore();
    for (let i = 0; i < 7; i++)
      blob(x + R(-52, 52), y + R(2, 12), R(2.4, 5.4), "rgba(190,230,205,0.75)", 0.5);
  }
  fallenBottle(330, 604, "#2e7d46", 1);
  fallenBottle(880, 606, "#b06a1e", -1);
  fallenBottle(500, 608, "#2e7d46", -1);

  // ---- sidewalk + road (perspective) ----
  const walk = c.createLinearGradient(0, 612, 0, 676);
  walk.addColorStop(0, "#c4b2a2"); walk.addColorStop(1, "#9a8878");
  c.fillStyle = walk; c.fillRect(0, 612, 1280, 64);
  for (let x = -60; x < 1400; x += 128) {
    inkLine([[x, 612], [x - 34, 676]], 3, 0.45);
    brush(x + 8, 620, x + R(50, 104), 622, 3, "rgba(255,244,224,0.5)", 0.6);
  }
  inkLine([[0, 644], [1280, 644]], 2.6, 0.35);
  for (let i = 0; i < 70; i++) // cracks, stains, gum spots
    brush(R(0, 1280), R(616, 670), R(0, 1280), R(616, 674), R(1.6, 3.4),
          pick(["rgba(90,70,58,0.5)", "rgba(70,54,46,0.45)"]), 0.4);
  // safe-zone ground shadows (porch / tree / cafe)
  c.fillStyle = "rgba(70,44,54,0.20)"; c.fillRect(0, 612, 252, 64);
  c.fillStyle = "rgba(255,190,120,0.16)"; c.fillRect(1028, 612, 252, 64);
  // puddles with sky reflection
  for (const [px, pw] of [[404, 120], [836, 132], [150, 84]]) {
    c.beginPath(); c.ellipse(px, 652, pw / 2, 11, 0, 0, 7);
    const pg = c.createLinearGradient(px - pw / 2, 0, px + pw / 2, 0);
    pg.addColorStop(0, "rgba(127,178,201,0.55)");
    pg.addColorStop(0.6, "rgba(247,200,140,0.65)");
    pg.addColorStop(1, "rgba(127,178,201,0.5)");
    c.fillStyle = pg; c.fill();
    brush(px - pw / 3, 649, px + pw / 4, 648, 2.6, "rgba(255,255,255,0.8)", 0.8);
  }
  c.fillStyle = "#6e5c52"; c.fillRect(0, 676, 1280, 10); // curb
  c.fillStyle = "#a08a76"; c.fillRect(0, 676, 1280, 3);
  const road = c.createLinearGradient(0, 686, 0, 720);
  road.addColorStop(0, "#4c4149"); road.addColorStop(1, "#332a33");
  c.fillStyle = road; c.fillRect(0, 686, 1280, 34);
  for (let x = 24; x < 1280; x += 118) {
    c.fillStyle = "rgba(244,201,93,0.85)";
    jitterPoly([[x, 700], [x + 58, 700], [x + 56, 707], [x + 2, 707]], 1.4); c.fill();
  }
  c.beginPath(); c.ellipse(640, 702, 42, 8, 0, 0, 7);
  c.fillStyle = "#3d333d"; c.fill();
  c.strokeStyle = "rgba(200,180,170,0.5)"; c.lineWidth = 2.4; c.stroke();

  c.fillStyle = "rgba(122,92,82,0.10)"; c.fillRect(0, 0, 1280, 720);

  // ---- warm light, vignette, grain ----
  const warm = c.createLinearGradient(1280, 0, 0, 720);
  warm.addColorStop(0, "rgba(255,170,90,0.20)");
  warm.addColorStop(0.55, "rgba(255,170,90,0)");
  warm.addColorStop(1, "rgba(70,40,80,0.16)");
  c.fillStyle = warm; c.fillRect(0, 0, 1280, 720);
  const vig = c.createRadialGradient(640, 360, 420, 640, 380, 920);
  vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(30,16,24,0.34)");
  c.fillStyle = vig; c.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 5200; i++) {
    c.fillStyle = rng() < 0.5 ? "rgba(255,246,230,0.05)" : "rgba(30,18,14,0.06)";
    c.fillRect(R(0, 1280), R(0, 720), R(1, 2.6), R(1, 2.2));
  }
  return cv;
}
