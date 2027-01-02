// Airship + poop art, painted once to canvas textures (no assets).
// Same anti-geometric rules as the street: jittered organic shapes,
// multi-tone shading, ink edges, grain. The pilot is the grumpy neighbor.

const INK = "rgba(43,26,18,0.88)";

function canvas(w, h) {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  return [cv, cv.getContext("2d")];
}

// Envelope + fins + ropes + gondola + pilot + banner. Nose points right
// (flight direction). Origin centre of the envelope.
export function paintAirship() {
  const [cv, c] = canvas(560, 300);
  c.translate(280, 108);
  let seed = 777;
  const R = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
  const blob = (cx, cy, r, color, squash = 0.85) => {
    c.beginPath();
    for (let i = 0; i <= 9; i++) {
      const a = (i / 9) * Math.PI * 2, rr = r * R(0.78, 1.14);
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * squash;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.closePath(); c.fillStyle = color; c.fill();
  };
  const line = (pts, w, color = INK, alpha = 0.85) => {
    c.strokeStyle = color; c.globalAlpha = alpha; c.lineWidth = w;
    c.lineJoin = "round"; c.lineCap = "round";
    c.beginPath();
    pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.stroke(); c.globalAlpha = 1;
  };

  // trailing banner (behind, left) with a poop emblem, no text
  c.fillStyle = "#c9452f";
  c.beginPath();
  c.moveTo(-196, 34);
  c.quadraticCurveTo(-248, 22, -274, 40);
  c.quadraticCurveTo(-252, 52, -272, 66);
  c.quadraticCurveTo(-240, 66, -198, 58);
  c.closePath(); c.fill();
  c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
  blob(-236, 52, 11, "#7a4a26", 0.7); blob(-236, 43, 8, "#8a5a30", 0.72); blob(-236, 36, 5, "#96683a", 0.75);

  // tail fins
  for (const s of [-1, 1]) {
    const g = c.createLinearGradient(-190, 0, -120, 0);
    g.addColorStop(0, "#a83a2c"); g.addColorStop(1, "#e4573d");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-128, s * 8);
    c.quadraticCurveTo(-186, s * 30, -204, s * 74);
    c.quadraticCurveTo(-168, s * 66, -146, s * 44);
    c.quadraticCurveTo(-132, s * 26, -128, s * 8);
    c.closePath(); c.fill();
    c.strokeStyle = INK; c.lineWidth = 3.4; c.stroke();
    line([[-140, s * 16], [-188, s * 62]], 3, "rgba(90,26,18,0.55)");
  }

  // envelope: paneled balloon, cream + red stripes, shaded belly
  const env = () => {
    c.beginPath();
    c.moveTo(-196, 0);
    c.bezierCurveTo(-196, -62, -110, -92, -6, -92);
    c.bezierCurveTo(112, -92, 198, -56, 206, -4);
    c.bezierCurveTo(198, 52, 108, 84, -4, 84);
    c.bezierCurveTo(-112, 84, -196, 58, -196, 0);
    c.closePath();
  };
  const base = c.createLinearGradient(0, -92, 0, 84);
  base.addColorStop(0, "#fff6e2"); base.addColorStop(0.45, "#f6dfba");
  base.addColorStop(0.8, "#dfa878"); base.addColorStop(1, "#c98a5e");
  env(); c.fillStyle = base; c.fill();
  c.save(); env(); c.clip();
  // vertical panels alternating red tint
  for (let i = 0; i < 9; i++) {
    if (i % 2) continue;
    const x = -196 + i * 46;
    const g = c.createLinearGradient(x, -92, x + 46, 84);
    g.addColorStop(0, "rgba(228,87,61,0.92)");
    g.addColorStop(0.55, "rgba(201,69,47,0.92)");
    g.addColorStop(1, "rgba(150,46,32,0.95)");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x, -96);
    c.quadraticCurveTo(x + 14, 0, x, 88);
    c.lineTo(x + 40, 88);
    c.quadraticCurveTo(x + 54, 0, x + 40, -96);
    c.closePath(); c.fill();
  }
  // panel seams + horizontal stitching
  for (let i = 0; i <= 9; i++) {
    const x = -196 + i * 46;
    line([[x, -94], [x + 12, 0], [x, 86]], 2.4, "rgba(90,44,30,0.5)");
  }
  for (const y of [-46, 34]) {
    c.strokeStyle = "rgba(90,44,30,0.4)"; c.lineWidth = 2.2;
    c.setLineDash([7, 6]);
    c.beginPath(); c.moveTo(-198, y);
    c.quadraticCurveTo(0, y + 16, 208, y - 4); c.stroke();
    c.setLineDash([]);
  }
  // top highlight + belly shade + patches
  const hi = c.createRadialGradient(40, -64, 10, 40, -64, 190);
  hi.addColorStop(0, "rgba(255,252,240,0.75)"); hi.addColorStop(1, "rgba(255,252,240,0)");
  c.fillStyle = hi; c.fillRect(-200, -96, 410, 130);
  const belly = c.createLinearGradient(0, 26, 0, 88);
  belly.addColorStop(0, "rgba(90,44,54,0)"); belly.addColorStop(1, "rgba(90,44,54,0.38)");
  c.fillStyle = belly; c.fillRect(-200, 20, 410, 70);
  for (const [px, py, col] of [[-118, 30, "#7fb2c9"], [96, -38, "#f4c95d"], [28, 48, "#a8c256"]]) {
    c.save(); c.translate(px, py); c.rotate(R(-0.2, 0.2));
    c.fillStyle = col; c.globalAlpha = 0.9;
    c.beginPath(); c.roundRect(-17, -13, 34, 26, 4); c.fill();
    c.globalAlpha = 1; c.strokeStyle = "rgba(43,26,18,0.65)"; c.lineWidth = 2;
    c.setLineDash([5, 4]); c.stroke(); c.setLineDash([]);
    c.restore();
  }
  c.restore();
  env(); c.strokeStyle = INK; c.lineWidth = 4.2; c.stroke();
  // nose cone + tail cap
  blob(202, -2, 13, "#c9a13c", 0.95); blob(198, -6, 5, "#ffe9a8", 0.9);
  blob(-194, 0, 10, "#8a6238", 0.95);

  // ropes to gondola
  for (const [x0, x1] of [[-120, -64], [-46, -34], [34, 30], [116, 62]])
    line([[x0, 72], [x1, 118]], 3, "rgba(70,48,32,0.9)");
  line([[-64, 118], [62, 118]], 3, "rgba(70,48,32,0.9)");

  // gondola: wooden boat hull with planks, rim, lantern, poop pile cargo
  const hull = c.createLinearGradient(0, 112, 0, 168);
  hull.addColorStop(0, "#a06a42"); hull.addColorStop(1, "#6e4430");
  c.fillStyle = hull;
  c.beginPath();
  c.moveTo(-78, 116);
  c.quadraticCurveTo(-70, 156, -30, 166);
  c.lineTo(38, 166);
  c.quadraticCurveTo(74, 154, 80, 116);
  c.closePath(); c.fill();
  c.strokeStyle = INK; c.lineWidth = 3.6; c.stroke();
  for (let i = 0; i < 4; i++)
    line([[-72 + i * 4, 128 + i * 11], [74 - i * 4, 128 + i * 11]], 2.4, "rgba(50,28,18,0.5)");
  c.fillStyle = "#c98a5e";
  c.beginPath(); c.roundRect(-84, 106, 170, 15, 7); c.fill();
  c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
  // cargo: a steaming pile at the stern
  blob(-48, 104, 17, "#7a4a26", 0.62); blob(-48, 94, 12, "#8a5a30", 0.66); blob(-48, 86, 7.5, "#96683a", 0.72);
  blob(-54, 92, 3.4, "#c99a68", 0.8);
  // lantern at bow
  line([[78, 112], [92, 96]], 3);
  blob(95, 90, 10, "#ffd98f"); blob(95, 90, 17, "rgba(255,205,120,0.32)");
  c.strokeStyle = INK; c.lineWidth = 2.6;
  c.beginPath(); c.arc(95, 90, 10, 0, 7); c.stroke();

  // pilot: grumpy neighbor leaning out, arm cocked to drop
  c.fillStyle = "#7a4a52";
  c.beginPath();
  c.moveTo(-2, 112); c.quadraticCurveTo(0, 82, 18, 76);
  c.lineTo(42, 78); c.quadraticCurveTo(54, 92, 52, 112);
  c.closePath(); c.fill();
  blob(28, 58, 24, "#e8a878", 1.02); // head
  c.fillStyle = "#5a4a42"; // hair cap
  c.beginPath();
  c.moveTo(6, 52); c.quadraticCurveTo(12, 32, 32, 33);
  c.quadraticCurveTo(50, 35, 51, 52); c.quadraticCurveTo(34, 42, 20, 46);
  c.quadraticCurveTo(10, 49, 6, 52); c.closePath(); c.fill();
  line([[14, 58], [26, 62]], 4); line([[36, 61], [47, 56]], 4); // angry brows
  blob(21, 66, 3.2, "#332016"); blob(41, 64, 3.2, "#332016");
  line([[24, 80], [38, 77]], 3.6); // flat grumpy mouth
  blob(30, 71, 4.6, "#d98f5f", 0.9); // nose
  // cocked arm holding a poop
  line([[46, 88], [72, 66]], 11, "#e8a878");
  line([[46, 88], [72, 66]], 11, "rgba(0,0,0,0)", 0);
  blob(76, 62, 8.5, "#e8a878");
  blob(80, 50, 10, "#7a4a26", 0.68); blob(80, 42, 7, "#8a5a30", 0.72); blob(80, 36, 4.4, "#96683a", 0.75);
  // scarf fluttering
  c.fillStyle = "#2bb3a3";
  c.beginPath();
  c.moveTo(8, 78); c.quadraticCurveTo(-22, 72, -38, 84);
  c.quadraticCurveTo(-20, 88, -26, 98); c.quadraticCurveTo(-6, 94, 10, 90);
  c.closePath(); c.fill();
  c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke();

  // grain
  for (let i = 0; i < 700; i++) {
    c.fillStyle = R(0, 1) < 0.5 ? "rgba(255,246,230,0.06)" : "rgba(30,18,14,0.07)";
    c.fillRect(R(-270, 270), R(-100, 180), R(1, 2.4), R(1, 2));
  }
  return cv;
}

// Spinning propeller (separate texture, rotated in main).
export function paintPropeller() {
  const [cv, c] = canvas(110, 110);
  c.translate(55, 55);
  for (let i = 0; i < 3; i++) {
    c.save(); c.rotate((i / 3) * Math.PI * 2);
    const g = c.createLinearGradient(0, 0, 0, -50);
    g.addColorStop(0, "#8a6238"); g.addColorStop(1, "#c49a68");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-6, -6);
    c.quadraticCurveTo(-13, -34, -4, -50);
    c.quadraticCurveTo(8, -52, 10, -36);
    c.quadraticCurveTo(10, -18, 6, -6);
    c.closePath(); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke();
    c.restore();
  }
  const hub = c.createRadialGradient(-3, -3, 2, 0, 0, 12);
  hub.addColorStop(0, "#ffe9a8"); hub.addColorStop(1, "#a37f1e");
  c.fillStyle = hub;
  c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill();
  c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke();
  return cv;
}

// Falling poop: classic swirl mound, glossy highlights.
export function paintPoop() {
  const [cv, c] = canvas(96, 84);
  c.translate(48, 46);
  const tiers = [
    [34, 22, "#6e4020"], [27, 8, "#7a4a26"], [19, -5, "#8a5a30"], [11, -16, "#96683a"],
  ];
  for (const [r, y, col] of tiers) {
    c.beginPath();
    c.ellipse(0, y, r, r * 0.52, 0, 0, 7);
    c.fillStyle = col; c.fill();
    c.strokeStyle = "rgba(43,26,18,0.75)"; c.lineWidth = 2.8; c.stroke();
  }
  // swirl tip curling
  c.beginPath();
  c.moveTo(-4, -20);
  c.quadraticCurveTo(2, -34, 13, -33);
  c.quadraticCurveTo(6, -26, 6, -19);
  c.closePath(); c.fillStyle = "#a5764a"; c.fill();
  c.strokeStyle = "rgba(43,26,18,0.75)"; c.lineWidth = 2.4; c.stroke();
  // glossy highlights + speckles
  c.fillStyle = "rgba(255,230,200,0.55)";
  c.beginPath(); c.ellipse(-14, 16, 11, 4.6, -0.4, 0, 7); c.fill();
  c.beginPath(); c.ellipse(-8, 2, 8, 3.6, -0.4, 0, 7); c.fill();
  c.fillStyle = "rgba(50,28,14,0.5)";
  for (const [x, y] of [[16, 24], [22, 10], [-24, 26], [8, -8]])
    { c.beginPath(); c.ellipse(x, y, 3.2, 2, 0.4, 0, 7); c.fill(); }
  return cv;
}

// Ground splat decal.
export function paintSplat() {
  const [cv, c] = canvas(170, 76);
  c.translate(85, 40);
  let seed = 4242;
  const R = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
  for (let i = 0; i < 16; i++) {
    const a = R(0, Math.PI * 2), d = R(8, 58);
    c.beginPath();
    c.ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.34, R(7, 20), R(4, 9), a, 0, 7);
    c.fillStyle = i % 3 ? "#7a4a26" : "#8a5a30";
    c.globalAlpha = R(0.75, 0.97); c.fill();
  }
  c.globalAlpha = 1;
  c.beginPath(); c.ellipse(0, 0, 34, 15, 0, 0, 7);
  c.fillStyle = "#6e4020"; c.fill();
  c.beginPath(); c.ellipse(-4, -5, 20, 9, -0.15, 0, 7);
  c.fillStyle = "#8a5a30"; c.fill();
  c.beginPath(); c.ellipse(-12, -8, 9, 3.6, -0.4, 0, 7);
  c.fillStyle = "rgba(255,230,200,0.5)"; c.fill();
  // little mound remnant in the middle
  c.beginPath(); c.ellipse(2, -12, 12, 7, 0, 0, 7); c.fillStyle = "#96683a"; c.fill();
  c.beginPath(); c.ellipse(3, -18, 7, 4.6, 0, 0, 7); c.fillStyle = "#a5764a"; c.fill();
  return cv;
}

// Tiny fly (body + wings), orbited around poop in main.
export function paintFly() {
  const [cv, c] = canvas(34, 26);
  c.translate(17, 14);
  c.fillStyle = "rgba(240,248,255,0.75)";
  c.beginPath(); c.ellipse(-6, -7, 8, 4, -0.7, 0, 7); c.fill();
  c.beginPath(); c.ellipse(7, -7, 8, 4, 0.7, 0, 7); c.fill();
  c.beginPath(); c.ellipse(0, 0, 8, 5.6, 0.3, 0, 7);
  c.fillStyle = "#3a3a44"; c.fill();
  c.beginPath(); c.arc(7, -2, 3.6, 0, 7); c.fillStyle = "#2a2a32"; c.fill();
  c.beginPath(); c.arc(8.4, -3, 1.7, 0, 7); c.fillStyle = "#c9452f"; c.fill();
  c.strokeStyle = "rgba(30,30,38,0.8)"; c.lineWidth = 1.6;
  for (const dx of [-4, 0, 4]) {
    c.beginPath(); c.moveTo(dx, 4); c.lineTo(dx - 2, 9); c.stroke();
  }
  return cv;
}
