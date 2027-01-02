// Level 3 critters, painted once to canvas textures: bat (two flap
// frames), rat (two scurry frames), seagull. Detailed cartoon, inked,
// fur shading — same anti-geometric technique as the food/monster art.
// Bats and rats travel LEFT (toward Xiaobai), so heads point left.

const INK = "rgba(36,24,20,0.9)";

function canvas(w, h) {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  return [cv, cv.getContext("2d")];
}
function tools(c, seed0) {
  let seed = seed0;
  const R = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
  const blob = (cx, cy, r, color, squash = 0.85, alpha = 1) => {
    c.beginPath();
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI * 2, rr = r * R(0.8, 1.14);
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * squash;
      if (i === 0) c.moveTo(x, y);
      else {
        const pa = ((i - 0.5) / 10) * Math.PI * 2;
        c.quadraticCurveTo(cx + Math.cos(pa) * r * 1.12, cy + Math.sin(pa) * r * 1.12 * squash, x, y);
      }
    }
    c.closePath(); c.globalAlpha = alpha; c.fillStyle = color; c.fill(); c.globalAlpha = 1;
  };
  const brush = (x0, y0, x1, y1, w, color, alpha = 0.5) => {
    c.strokeStyle = color; c.globalAlpha = alpha; c.lineWidth = w; c.lineCap = "round";
    c.beginPath(); c.moveTo(x0, y0);
    c.quadraticCurveTo((x0 + x1) / 2 + R(-6, 6), (y0 + y1) / 2 + R(-6, 6), x1, y1);
    c.stroke(); c.globalAlpha = 1;
  };
  return { R, blob, brush };
}

// Bat, head left. wingUp=true: wings raised; false: wings swept down.
// Canvas 260x190, body centre ~(118,96). In game scale ~0.62.
export function paintBat(wingUp) {
  const [cv, c] = canvas(260, 190);
  const { R, blob, brush } = tools(c, wingUp ? 777 : 778);
  const wing = (side, lift, dark) => {
    // side: -1 far wing (behind, up-left), +1 near wing (front, right)
    const sx = 118 + side * 16, sy = 84;
    const tipX = sx + side * 104, tipY = sy - lift;
    const mem = wingUp ? 34 : 58; // membrane scallop depth
    c.beginPath();
    c.moveTo(sx, sy - 8);
    c.quadraticCurveTo(sx + side * 52, sy - lift * 0.92, tipX, tipY);
    // scalloped trailing edge back to the body (finger bones)
    const fingers = 4;
    for (let i = 1; i <= fingers; i++) {
      const fx = tipX - side * (104 / fingers) * i;
      const fy = tipY + (sy + 26 - tipY) * (i / fingers);
      const mx = fx + side * 13, my = fy - mem * (1 - i / (fingers + 1));
      c.quadraticCurveTo(mx, my, fx, fy + 8);
    }
    c.quadraticCurveTo(sx + side * 8, sy + 30, sx, sy + 14);
    c.closePath();
    const g = c.createLinearGradient(sx, sy - lift, sx, sy + 44);
    g.addColorStop(0, dark ? "#4a3a52" : "#5d4a68");
    g.addColorStop(0.6, dark ? "#3a2c42" : "#4c3a58");
    g.addColorStop(1, dark ? "#2c2134" : "#382a44");
    c.fillStyle = g; c.fill();
    c.strokeStyle = INK; c.lineWidth = 3.6; c.stroke();
    // finger bones radiating from the shoulder
    for (let i = 0; i < 4; i++) {
      const fx = tipX - side * i * 26, fy = tipY + i * (wingUp ? 15 : 19);
      brush(sx, sy, fx, fy, 3.4, "rgba(24,16,30,0.65)", 0.9);
    }
    brush(sx + side * 10, sy - lift * 0.55, tipX - side * 16, tipY + 6, 6,
          "rgba(190,160,205,0.4)", 0.8);
  };
  wing(-1, wingUp ? 66 : -6, true); // far wing behind body
  // tail membrane + feet
  c.beginPath();
  c.moveTo(150, 104); c.quadraticCurveTo(186, 96, 196, 116);
  c.quadraticCurveTo(178, 122, 168, 132); c.quadraticCurveTo(156, 122, 148, 118);
  c.closePath(); c.fillStyle = "#453354"; c.fill();
  c.strokeStyle = INK; c.lineWidth = 3.2; c.stroke();
  brush(158, 124, 150, 140, 5, "#33253e", 1);
  brush(172, 122, 168, 138, 5, "#33253e", 1);
  // furry body: teardrop, chest fluff, belly shading
  const bg = c.createRadialGradient(96, 76, 12, 122, 96, 62);
  bg.addColorStop(0, "#7a6284"); bg.addColorStop(0.55, "#5a4666");
  bg.addColorStop(1, "#3c2c48");
  c.beginPath();
  c.moveTo(66, 84);
  c.bezierCurveTo(74, 58, 112, 48, 138, 60);
  c.bezierCurveTo(164, 72, 170, 100, 156, 120);
  c.bezierCurveTo(140, 140, 100, 142, 80, 124);
  c.bezierCurveTo(64, 110, 60, 98, 66, 84);
  c.closePath(); c.fillStyle = bg; c.fill();
  c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
  for (let i = 0; i < 46; i++) { // fur strokes
    const x = R(74, 156), y = R(62, 128);
    brush(x, y, x + R(6, 16), y + R(2, 9), 2.6,
          i % 3 ? "rgba(44,32,54,0.55)" : "rgba(170,140,185,0.5)", 0.85);
  }
  blob(104, 116, 26, "rgba(150,120,160,0.45)", 0.72); // pale belly
  brush(84, 66, 128, 56, 9, "rgba(215,190,225,0.55)", 0.9); // back sheen
  // ears: tall, pink inner
  const ear = (x, y, lean, s) => {
    c.beginPath();
    c.moveTo(x - 13 * s, y + 8);
    c.quadraticCurveTo(x - 12 * s + lean, y - 34 * s, x + 2 * s + lean, y - 44 * s);
    c.quadraticCurveTo(x + 13 * s + lean, y - 26 * s, x + 12 * s, y + 8);
    c.quadraticCurveTo(x, y + 14, x - 13 * s, y + 8);
    c.closePath(); c.fillStyle = "#4c3a58"; c.fill();
    c.strokeStyle = INK; c.lineWidth = 3.4; c.stroke();
    c.beginPath();
    c.moveTo(x - 6 * s, y + 4);
    c.quadraticCurveTo(x - 5 * s + lean, y - 24 * s, x + 2 * s + lean, y - 34 * s);
    c.quadraticCurveTo(x + 8 * s + lean, y - 16 * s, x + 6 * s, y + 4);
    c.closePath(); c.fillStyle = "#d88aa0"; c.fill();
  };
  ear(96, 62, -6, 0.92);
  ear(74, 66, -12, 1.05);
  // face: muzzle, nose, fangs, eyes (head points left)
  blob(70, 96, 21, "#8a7096", 0.82);
  blob(56, 90, 9, "#c46a82", 0.8); // nose
  blob(52, 86, 3.4, "rgba(255,220,225,0.85)", 0.8);
  c.beginPath(); // open mouth
  c.moveTo(52, 102); c.quadraticCurveTo(68, 118, 88, 110);
  c.quadraticCurveTo(76, 126, 58, 118); c.quadraticCurveTo(48, 112, 52, 102);
  c.closePath(); c.fillStyle = "#5e2432"; c.fill();
  c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
  blob(68, 116, 9, "#d86a7e", 0.55); // tongue
  for (const [fx, fl] of [[58, 15], [80, 12]]) { // fangs
    c.beginPath();
    c.moveTo(fx - 5, 106); c.lineTo(fx + 5, 105); c.lineTo(fx, 106 + fl);
    c.closePath(); c.fillStyle = "#fff8ea"; c.fill();
    c.strokeStyle = INK; c.lineWidth = 2.2; c.stroke();
  }
  const eye = (x, y, r) => {
    c.beginPath(); c.arc(x, y, r, 0, 7);
    c.fillStyle = "#f4c95d"; c.fill();
    c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
    c.beginPath(); c.arc(x - r * 0.25, y, r * 0.46, 0, 7);
    c.fillStyle = "#241a20"; c.fill();
    blob(x - r * 0.42, y - r * 0.4, r * 0.2, "rgba(255,255,255,0.9)", 0.9);
    brush(x - r, y - r - 3, x + r * 0.7, y - r - 7, 4.4, INK, 0.95); // brow
  };
  eye(82, 80, 10.5);
  eye(108, 76, 8.6);
  wing(1, wingUp ? 58 : -14, false); // near wing in front
  return cv;
}

// Rat, head left, scurrying. frame 0/1 swaps leg positions.
// Canvas 250x150, ground line ~132. In game scale ~0.66.
export function paintRat(frame) {
  const [cv, c] = canvas(250, 150);
  const { R, blob, brush } = tools(c, frame ? 31337 : 31338);
  // long naked tail whipping behind (right), segmented
  c.lineCap = "round";
  const tailPts = [[196, 96], [224, 84], [242, 62], [246, 38]];
  for (let i = 0; i < tailPts.length - 1; i++) {
    c.strokeStyle = i % 2 ? "#c98a92" : "#d99aa2";
    c.lineWidth = 9 - i * 2;
    c.beginPath(); c.moveTo(...tailPts[i]);
    c.quadraticCurveTo(tailPts[i][0] + 14, tailPts[i][1] - 4, ...tailPts[i + 1]);
    c.stroke();
  }
  brush(200, 92, 240, 44, 2.6, "rgba(140,80,90,0.6)", 0.8);
  // far legs (darker pink-grey)
  const leg = (x, y, bend, col, footCol) => {
    brush(x, y, x + bend, y + 20, 11, col, 1);
    brush(x + bend, y + 20, x + bend - 4, 128, 8, col, 1);
    // pink foot with toes
    c.beginPath();
    c.ellipse(x + bend - 12, 131, 15, 5.5, 0, 0, 7);
    c.fillStyle = footCol; c.fill();
    c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke();
    for (let i = 0; i < 3; i++)
      brush(x + bend - 24 + i * 3, 129, x + bend - 29 + i * 3, 133, 2, INK, 0.7);
  };
  const ph = frame ? 1 : -1;
  leg(178, 104, 14 * ph, "#6e5a58", "#c98a92");
  leg(92, 106, -13 * ph, "#6e5a58", "#c98a92");
  // body: hunched teardrop, grey-brown fur, pale belly
  const bg = c.createRadialGradient(118, 62, 16, 140, 88, 92);
  bg.addColorStop(0, "#9a8a80"); bg.addColorStop(0.55, "#7d6c62");
  bg.addColorStop(1, "#57463e");
  c.beginPath();
  c.moveTo(52, 88);
  c.bezierCurveTo(62, 52, 118, 34, 162, 46);
  c.bezierCurveTo(202, 57, 216, 84, 204, 106);
  c.bezierCurveTo(192, 126, 140, 132, 102, 124);
  c.bezierCurveTo(68, 117, 46, 106, 52, 88);
  c.closePath(); c.fillStyle = bg; c.fill();
  c.strokeStyle = INK; c.lineWidth = 4.2; c.stroke();
  for (let i = 0; i < 70; i++) { // fur strokes swept back
    const x = R(62, 200), y = R(48, 118);
    brush(x, y, x + R(10, 24), y + R(-2, 6), 2.8,
          i % 3 ? "rgba(70,54,46,0.5)" : "rgba(190,170,155,0.5)", 0.85);
  }
  blob(128, 114, 44, "rgba(205,190,175,0.5)", 0.5); // belly
  brush(86, 52, 168, 44, 10, "rgba(230,215,200,0.5)", 0.9); // back sheen
  // haunch bulge
  blob(182, 92, 30, "rgba(96,76,66,0.55)", 0.92);
  brush(160, 66, 196, 84, 5, "rgba(52,40,34,0.55)", 0.9);
  // near legs
  leg(168, 108, -15 * ph, "#7d6c62", "#e0a0a8");
  leg(84, 108, 14 * ph, "#7d6c62", "#e0a0a8");
  // head: pointed snout left, ear, eye, whiskers, teeth
  const hg = c.createRadialGradient(56, 72, 8, 70, 86, 48);
  hg.addColorStop(0, "#a89488"); hg.addColorStop(1, "#6e5a50");
  c.beginPath();
  c.moveTo(16, 96);
  c.bezierCurveTo(22, 76, 48, 60, 74, 62);
  c.bezierCurveTo(98, 64, 106, 84, 96, 102);
  c.bezierCurveTo(84, 118, 44, 118, 28, 108);
  c.bezierCurveTo(18, 103, 14, 101, 16, 96);
  c.closePath(); c.fillStyle = hg; c.fill();
  c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
  // ear: round, pink inner, notch
  c.beginPath(); c.arc(84, 58, 19, 0, 7);
  c.fillStyle = "#7d6c62"; c.fill(); c.strokeStyle = INK; c.lineWidth = 3.6; c.stroke();
  c.beginPath(); c.arc(83, 59, 11.5, 0, 7);
  c.fillStyle = "#e0a0a8"; c.fill();
  blob(80, 54, 5, "rgba(255,225,228,0.8)", 0.8);
  // nose + mouth + buck teeth
  blob(19, 95, 7.5, "#d86a7e", 0.85);
  blob(16, 92, 2.6, "rgba(255,230,232,0.9)", 0.8);
  brush(24, 106, 48, 110, 3.4, INK, 0.9);
  c.fillStyle = "#fff8ea"; c.strokeStyle = INK; c.lineWidth = 2.2;
  c.beginPath(); c.rect(30, 107, 7, 11); c.fill(); c.stroke();
  c.beginPath(); c.rect(38, 108, 6, 9); c.fill(); c.stroke();
  // eye: glossy black bead with highlight + brow
  c.beginPath(); c.arc(58, 82, 8.6, 0, 7);
  c.fillStyle = "#241a20"; c.fill();
  c.strokeStyle = INK; c.lineWidth = 2.8; c.stroke();
  blob(55, 78, 3, "rgba(255,255,255,0.95)", 0.9);
  brush(46, 70, 68, 66, 4.6, INK, 0.9);
  // whiskers sweeping forward
  for (let i = 0; i < 5; i++) {
    const y = 88 + i * 5;
    brush(34, y, 2, y - 14 + i * 8, 2, "rgba(245,240,230,0.85)", 0.95);
  }
  for (let i = 0; i < 26; i++) { // head fur
    const x = R(38, 96), y = R(64, 110);
    brush(x, y, x + R(8, 18), y + R(-2, 5), 2.4,
          i % 3 ? "rgba(70,54,46,0.45)" : "rgba(200,182,168,0.45)", 0.8);
  }
  return cv;
}

// Seagull for the sea finish. Canvas 190x120, head left.
export function paintSeagull() {
  const [cv, c] = canvas(190, 120);
  const { blob, brush } = tools(c, 999);
  // far wing raised
  c.beginPath();
  c.moveTo(96, 58);
  c.quadraticCurveTo(128, 12, 172, 8);
  c.quadraticCurveTo(140, 34, 122, 62);
  c.closePath(); c.fillStyle = "#c9d4dc"; c.fill();
  c.strokeStyle = INK; c.lineWidth = 3.2; c.stroke();
  brush(104, 52, 160, 16, 4, "rgba(120,140,155,0.6)", 0.9);
  // tail fan
  c.beginPath();
  c.moveTo(128, 72); c.lineTo(172, 62); c.lineTo(176, 78); c.lineTo(134, 86);
  c.closePath(); c.fillStyle = "#eef3f6"; c.fill();
  c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
  // body
  const bg = c.createRadialGradient(76, 58, 10, 96, 72, 58);
  bg.addColorStop(0, "#ffffff"); bg.addColorStop(0.7, "#e8eef2");
  bg.addColorStop(1, "#b9c8d2");
  c.beginPath();
  c.moveTo(40, 66);
  c.bezierCurveTo(52, 44, 96, 38, 124, 54);
  c.bezierCurveTo(144, 66, 142, 88, 118, 96);
  c.bezierCurveTo(88, 105, 48, 92, 40, 66);
  c.closePath(); c.fillStyle = bg; c.fill();
  c.strokeStyle = INK; c.lineWidth = 3.8; c.stroke();
  // near wing folded over body, grey with black tip
  c.beginPath();
  c.moveTo(66, 58);
  c.quadraticCurveTo(112, 46, 140, 74);
  c.quadraticCurveTo(108, 92, 72, 84);
  c.quadraticCurveTo(56, 72, 66, 58);
  c.closePath(); c.fillStyle = "#aebfc9"; c.fill();
  c.strokeStyle = INK; c.lineWidth = 3.2; c.stroke();
  blob(132, 72, 13, "#3a4650", 0.7);
  brush(74, 62, 124, 72, 5, "rgba(255,255,255,0.65)", 0.9);
  // head, beak, eye, legs trailing
  blob(44, 52, 21, "#ffffff", 0.95);
  c.beginPath();
  c.moveTo(28, 50); c.lineTo(2, 58); c.lineTo(27, 64);
  c.closePath(); c.fillStyle = "#f4a93c"; c.fill();
  c.strokeStyle = INK; c.lineWidth = 2.8; c.stroke();
  blob(12, 59, 3.4, "#d93826", 0.8);
  c.beginPath(); c.arc(42, 48, 4.6, 0, 7);
  c.fillStyle = "#241a20"; c.fill();
  blob(40, 46, 1.7, "rgba(255,255,255,0.95)", 0.9);
  brush(88, 98, 104, 112, 4.4, "#f4a93c", 1);
  brush(102, 96, 120, 108, 4.4, "#f4a93c", 1);
  return cv;
}

// Monster fish, head left, mouth open (chomp) or closed (cruise).
// Canvas 300x210, jaw centre ~(86,104). In game scale ~0.78.
export function paintMonsterFish(open) {
  const [cv, c] = canvas(300, 210);
  const { R, blob, brush } = tools(c, open ? 424242 : 424243);
  // tail fin, forked, translucent edge
  c.beginPath();
  c.moveTo(238, 96);
  c.quadraticCurveTo(282, 58, 294, 34);
  c.quadraticCurveTo(284, 82, 272, 104);
  c.quadraticCurveTo(286, 128, 292, 168);
  c.quadraticCurveTo(272, 142, 236, 118);
  c.closePath();
  const tg = c.createLinearGradient(230, 40, 296, 170);
  tg.addColorStop(0, "#3d7a8c"); tg.addColorStop(1, "#1f4a5e");
  c.fillStyle = tg; c.fill();
  c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
  for (let i = 0; i < 5; i++)
    brush(240, 100, 288, 46 + i * 28, 3.4, "rgba(16,44,56,0.6)", 0.9);
  // dorsal fin (the telegraph above the surface)
  c.beginPath();
  c.moveTo(140, 62);
  c.quadraticCurveTo(168, 8, 206, 2);
  c.quadraticCurveTo(198, 40, 214, 66);
  c.quadraticCurveTo(176, 52, 140, 62);
  c.closePath();
  const dg = c.createLinearGradient(0, 0, 0, 70);
  dg.addColorStop(0, "#2e6b7d"); dg.addColorStop(1, "#1d4a5e");
  c.fillStyle = dg; c.fill();
  c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
  for (let i = 0; i < 4; i++)
    brush(152 + i * 16, 58, 182 + i * 8, 14 + i * 8, 3.2, "rgba(14,40,52,0.65)", 0.9);
  brush(168, 16, 200, 8, 5, "rgba(190,230,235,0.55)", 0.9);
  // body: torpedo, steel-blue back, pale belly, scale arcs
  const bg = c.createRadialGradient(120, 66, 18, 160, 104, 128);
  bg.addColorStop(0, "#6fa8b8"); bg.addColorStop(0.45, "#3d7a8c");
  bg.addColorStop(0.8, "#26586e"); bg.addColorStop(1, "#173e52");
  c.beginPath();
  c.moveTo(38, 92);
  c.bezierCurveTo(66, 52, 150, 40, 206, 62);
  c.bezierCurveTo(244, 78, 252, 108, 232, 132);
  c.bezierCurveTo(204, 164, 118, 172, 74, 148);
  c.bezierCurveTo(46, 132, 30, 112, 38, 92);
  c.closePath(); c.fillStyle = bg; c.fill();
  c.strokeStyle = INK; c.lineWidth = 4.6; c.stroke();
  c.save();
  c.beginPath();
  c.moveTo(38, 92);
  c.bezierCurveTo(66, 52, 150, 40, 206, 62);
  c.bezierCurveTo(244, 78, 252, 108, 232, 132);
  c.bezierCurveTo(204, 164, 118, 172, 74, 148);
  c.bezierCurveTo(46, 132, 30, 112, 38, 92);
  c.closePath(); c.clip();
  blob(150, 158, 92, "rgba(214,232,230,0.75)", 0.5); // belly
  for (let row = 0; row < 5; row++) // scale arcs
    for (let i = 0; i < 9; i++) {
      const x = 76 + i * 20 + (row % 2) * 10, y = 66 + row * 19;
      c.beginPath(); c.arc(x, y, 12, 0.15, Math.PI - 0.15);
      c.strokeStyle = "rgba(18,52,68,0.45)"; c.lineWidth = 2.8; c.stroke();
    }
  brush(66, 62, 196, 52, 13, "rgba(220,245,248,0.6)", 0.95); // wet sheen
  for (let i = 0; i < 26; i++)
    blob(R(60, 236), R(56, 150), R(3, 9),
         i % 3 ? "rgba(20,58,74,0.5)" : "rgba(160,210,218,0.45)", 0.8);
  // gill slit + pectoral fin
  brush(112, 62, 96, 138, 6, "rgba(16,44,56,0.7)", 0.95);
  c.beginPath();
  c.moveTo(128, 118);
  c.quadraticCurveTo(168, 128, 178, 162);
  c.quadraticCurveTo(142, 160, 122, 140);
  c.closePath(); c.fillStyle = "#2e6b7d"; c.fill();
  c.strokeStyle = INK; c.lineWidth = 3.6; c.stroke();
  for (let i = 0; i < 4; i++)
    brush(130, 124, 168, 138 + i * 7, 3, "rgba(14,40,52,0.6)", 0.9);
  c.restore();
  // jaw: open chomp with rows of teeth, or closed grin
  if (open) {
    c.beginPath(); // mouth cavity
    c.moveTo(30, 84);
    c.quadraticCurveTo(66, 66, 104, 84);
    c.quadraticCurveTo(96, 118, 66, 130);
    c.quadraticCurveTo(38, 124, 28, 104);
    c.closePath(); c.fillStyle = "#6e2432"; c.fill();
    blob(64, 118, 20, "#a83a4a", 0.55); // tongue
    c.strokeStyle = INK; c.lineWidth = 4;
    c.beginPath();
    c.moveTo(30, 84); c.quadraticCurveTo(66, 66, 104, 84); c.stroke();
    // upper teeth pointing down, lower teeth up
    for (let i = 0; i < 6; i++) {
      const x = 38 + i * 12, len = 17 - Math.abs(i - 2) * 2;
      c.beginPath();
      c.moveTo(x - 5, 80 + i * 1.5); c.lineTo(x + 5, 79 + i * 1.5);
      c.lineTo(x, 80 + len); c.closePath();
      c.fillStyle = "#fff8ea"; c.fill();
      c.strokeStyle = INK; c.lineWidth = 2.2; c.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const x = 44 + i * 12, len = 13 - Math.abs(i - 2) * 1.6;
      c.beginPath();
      c.moveTo(x - 4.4, 126 - i); c.lineTo(x + 4.4, 125 - i);
      c.lineTo(x, 126 - len); c.closePath();
      c.fillStyle = "#fff8ea"; c.fill();
      c.strokeStyle = INK; c.lineWidth = 2.2; c.stroke();
    }
    // lower jaw mass
    c.beginPath();
    c.moveTo(28, 106);
    c.quadraticCurveTo(52, 146, 104, 140);
    c.quadraticCurveTo(76, 162, 44, 140);
    c.quadraticCurveTo(28, 126, 28, 106);
    c.closePath(); c.fillStyle = "#2e6b7d"; c.fill();
    c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
  } else {
    brush(32, 104, 104, 96, 5, INK, 0.95); // closed mouth line
    for (let i = 0; i < 5; i++) { // teeth peeking over the lip
      const x = 42 + i * 13;
      c.beginPath();
      c.moveTo(x - 4.4, 102 - i * 0.8); c.lineTo(x + 4.4, 101 - i * 0.8);
      c.lineTo(x, 114 - i * 0.8); c.closePath();
      c.fillStyle = "#fff8ea"; c.fill();
      c.strokeStyle = INK; c.lineWidth = 2.2; c.stroke();
    }
  }
  // angry eye under a heavy brow
  c.beginPath(); c.arc(88, 74, 13, 0, 7);
  c.fillStyle = "#f4e3c4"; c.fill();
  c.strokeStyle = INK; c.lineWidth = 3.6; c.stroke();
  c.beginPath(); c.arc(84, 75, 6.4, 0, 7);
  c.fillStyle = "#241a20"; c.fill();
  blob(81, 71, 2.6, "rgba(255,255,255,0.95)", 0.9);
  brush(68, 56, 104, 66, 8, "#173e52", 1); // brow ridge
  brush(70, 54, 102, 63, 3.4, INK, 0.9);
  // nostril + cheek scars
  blob(48, 72, 3.6, "rgba(16,44,56,0.8)", 0.85);
  brush(118, 84, 140, 96, 3.4, "rgba(220,235,235,0.55)", 0.9);
  brush(124, 96, 144, 106, 3, "rgba(220,235,235,0.45)", 0.9);
  return cv;
}

// Fierce boyfriend （凶男友）: tall, muscular, stern, office shirt + tie.
// Canvas 240x460, feet at y~446, head centre ~(118,64). Scale ~0.66.
export function paintBoyfriend() {
  const [cv, c] = canvas(240, 460);
  const { R, blob, brush } = tools(c, 60606);
  const SKIN = "#e8b48c", SKIN_D = "#c98a5e";
  // legs: suit trousers, shoes
  const leg = (x, bend, col) => {
    c.beginPath();
    c.moveTo(x - 21, 252);
    c.quadraticCurveTo(x - 17 + bend, 340, x - 14 + bend, 428);
    c.lineTo(x + 17 + bend, 428);
    c.quadraticCurveTo(x + 20 + bend, 340, x + 23, 252);
    c.closePath(); c.fillStyle = col; c.fill();
    c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
    brush(x + bend, 268, x + bend, 420, 4, "rgba(20,24,34,0.55)", 0.9);
    c.beginPath(); // shoe
    c.moveTo(x - 16 + bend, 428);
    c.quadraticCurveTo(x - 30 + bend, 442, x - 24 + bend, 448);
    c.lineTo(x + 26 + bend, 448);
    c.quadraticCurveTo(x + 30 + bend, 436, x + 17 + bend, 428);
    c.closePath(); c.fillStyle = "#2c2320"; c.fill();
    c.strokeStyle = INK; c.lineWidth = 3.4; c.stroke();
    brush(x - 8 + bend, 434, x + 14 + bend, 433, 4, "rgba(255,235,210,0.5)", 0.9);
  };
  leg(88, -6, "#333c4c");
  leg(152, 8, "#3d4759");
  // torso: broad shoulders, tapered waist, white shirt, tie, belt
  const tg = c.createLinearGradient(40, 110, 200, 270);
  tg.addColorStop(0, "#ffffff"); tg.addColorStop(0.6, "#eef1f6");
  tg.addColorStop(1, "#c9d2de");
  c.beginPath();
  c.moveTo(46, 128);
  c.bezierCurveTo(58, 106, 182, 106, 196, 128);
  c.bezierCurveTo(202, 176, 188, 232, 176, 262);
  c.lineTo(66, 262);
  c.bezierCurveTo(54, 230, 40, 176, 46, 128);
  c.closePath(); c.fillStyle = tg; c.fill();
  c.strokeStyle = INK; c.lineWidth = 4.6; c.stroke();
  // pec shading + shirt folds
  blob(86, 168, 34, "rgba(170,185,205,0.5)", 0.72);
  blob(156, 168, 34, "rgba(170,185,205,0.45)", 0.72);
  brush(64, 140, 74, 248, 4, "rgba(140,160,185,0.55)", 0.9);
  brush(178, 140, 168, 248, 4, "rgba(140,160,185,0.55)", 0.9);
  brush(96, 216, 146, 216, 3.6, "rgba(140,160,185,0.5)", 0.9);
  // collar + tie
  c.beginPath();
  c.moveTo(92, 108); c.lineTo(120, 140); c.lineTo(148, 108);
  c.lineTo(160, 122); c.lineTo(120, 162); c.lineTo(80, 122);
  c.closePath(); c.fillStyle = "#f7f9fc"; c.fill();
  c.strokeStyle = INK; c.lineWidth = 3.6; c.stroke();
  c.beginPath();
  c.moveTo(112, 128); c.lineTo(128, 128); c.lineTo(126, 146); c.lineTo(114, 146);
  c.closePath(); c.fillStyle = "#8c2434"; c.fill();
  c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
  c.beginPath();
  c.moveTo(114, 146); c.lineTo(126, 146); c.lineTo(132, 226);
  c.lineTo(120, 244); c.lineTo(108, 226);
  c.closePath(); c.fillStyle = "#a82c40"; c.fill();
  c.strokeStyle = INK; c.lineWidth = 3.4; c.stroke();
  brush(117, 154, 120, 228, 4, "rgba(255,190,190,0.5)", 0.9);
  // belt + buckle
  c.fillStyle = "#2c2320"; c.fillRect(64, 258, 114, 20);
  c.strokeStyle = INK; c.lineWidth = 3.4; c.strokeRect(64, 258, 114, 20);
  c.strokeStyle = "#c9a84c"; c.lineWidth = 5; c.strokeRect(108, 261, 26, 14);
  // arms: muscular, sleeves rolled; near arm reaching left (grabbing)
  const arm = (sx, sy, ex, ey, hx, hy, far) => {
    const skin = far ? SKIN_D : SKIN;
    // upper arm sleeve
    brush(sx, sy, ex, ey, 44, far ? "#d5dce6" : "#f2f5fa", 1);
    brush(sx, sy, ex, ey, 44, "rgba(0,0,0,0)", 0);
    c.beginPath(); c.arc(sx, sy, 19, 0, 7);
    c.fillStyle = far ? "#d5dce6" : "#f2f5fa"; c.fill();
    // forearm skin, thick
    brush(ex, ey, hx, hy, 34, skin, 1);
    brush(ex - 6, ey - 8, hx - 6, hy - 8, 10, "rgba(255,230,205,0.55)", 0.9);
    // rolled cuff
    brush(ex - 14, ey - 16, ex + 14, ey + 16, 15, "#e2e8f2", 1);
    // fist / grabbing hand
    blob(hx, hy, 19, skin, 0.92);
    for (let i = 0; i < 4; i++)
      brush(hx - 13 + i * 8, hy - 12, hx - 13 + i * 8, hy + 4, 3.4, INK, 0.75);
    brush(hx - 16, hy + 8, hx + 12, hy + 12, 3.4, INK, 0.7);
  };
  arm(192, 140, 216, 224, 206, 308, true); // far arm down, fist clenched
  arm(52, 140, 18, 216, -34, 252, false); // near arm reaching out to grab
  // neck + head: square jaw, stern
  c.fillStyle = SKIN_D; c.fillRect(102, 88, 36, 34);
  c.strokeStyle = INK; c.lineWidth = 3.4; c.strokeRect(102, 88, 36, 34);
  const hg = c.createRadialGradient(104, 44, 12, 120, 66, 58);
  hg.addColorStop(0, "#f4c49c"); hg.addColorStop(1, "#d89a6c");
  c.beginPath();
  c.moveTo(80, 34);
  c.bezierCurveTo(88, 8, 152, 8, 160, 34);
  c.bezierCurveTo(164, 66, 156, 96, 140, 108);
  c.quadraticCurveTo(120, 118, 100, 108);
  c.bezierCurveTo(84, 96, 76, 66, 80, 34);
  c.closePath(); c.fillStyle = hg; c.fill();
  c.strokeStyle = INK; c.lineWidth = 4.4; c.stroke();
  // ears
  blob(78, 66, 11, SKIN, 1.05); blob(162, 66, 11, SKIN, 1.05);
  // hair: slicked back, widow's peak
  c.beginPath();
  c.moveTo(78, 44);
  c.bezierCurveTo(82, 6, 158, 6, 162, 44);
  c.quadraticCurveTo(146, 26, 128, 34);
  c.quadraticCurveTo(120, 24, 112, 34);
  c.quadraticCurveTo(94, 26, 78, 44);
  c.closePath(); c.fillStyle = "#241c20"; c.fill();
  c.strokeStyle = INK; c.lineWidth = 3.6; c.stroke();
  for (let i = 0; i < 7; i++)
    brush(92 + i * 10, 30, 100 + i * 9, 12, 3.4, "rgba(150,130,140,0.55)", 0.9);
  // angry brows, narrow eyes, nose, tight mouth, stubble jaw
  brush(84, 52, 110, 62, 8, "#241c20", 1);
  brush(156, 52, 130, 62, 8, "#241c20", 1);
  const eye = (x) => {
    c.beginPath(); c.ellipse(x, 70, 11, 6, 0, 0, 7);
    c.fillStyle = "#ffffff"; c.fill();
    c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
    c.beginPath(); c.arc(x - 3, 70, 4.2, 0, 7);
    c.fillStyle = "#241a20"; c.fill();
  };
  eye(98); eye(142);
  brush(120, 72, 114, 90, 5, SKIN_D, 0.95);
  brush(108, 94, 124, 96, 4, SKIN_D, 0.9);
  brush(102, 104, 140, 102, 5.4, "#7e3a34", 1); // tight flat mouth
  brush(106, 110, 136, 109, 3, "rgba(126,58,52,0.55)", 0.9);
  for (let i = 0; i < 42; i++) // stubble
    blob(R(88, 154), R(92, 112), R(1.4, 2.8), "rgba(52,40,40,0.5)", 0.9);
  blob(88, 86, 10, "rgba(232,150,120,0.4)", 0.7);
  blob(152, 86, 10, "rgba(232,150,120,0.4)", 0.7);
  return cv;
}
