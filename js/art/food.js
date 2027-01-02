// Level 2 rolling food + acid art, painted once to canvas textures.
// Meatball (with bone), chili pepper, corn cob: detailed, glossy, inked —
// they tumble toward Xiaobai and she jumps them. Acid puddle: green goo.

const INK = "rgba(43,26,18,0.88)";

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

export function paintMeatball() {
  const [cv, c] = canvas(176, 176);
  const { R, blob, brush } = tools(c, 4242);
  c.translate(84, 92);
  // bone sticking out top-right, knobby ends
  c.save(); c.rotate(-0.6);
  const bg = c.createLinearGradient(0, -96, 0, -30);
  bg.addColorStop(0, "#fff6e2"); bg.addColorStop(1, "#e0cda6");
  c.fillStyle = bg;
  c.beginPath();
  c.moveTo(-9, -34); c.lineTo(-7, -78);
  c.bezierCurveTo(-22, -86, -20, -104, -6, -102);
  c.bezierCurveTo(-2, -112, 14, -110, 14, -98);
  c.bezierCurveTo(26, -94, 22, -78, 8, -76);
  c.lineTo(9, -34);
  c.closePath(); c.fill();
  c.strokeStyle = INK; c.lineWidth = 3.4; c.stroke();
  brush(-3, -92, -2, -44, 4, "rgba(190,160,110,0.7)", 0.9);
  c.restore();
  // meat mass: lumpy brown sphere, sauce sheen, herb flecks
  const g = c.createRadialGradient(-24, -30, 14, 0, 0, 78);
  g.addColorStop(0, "#c97a4a"); g.addColorStop(0.5, "#a85a34");
  g.addColorStop(0.82, "#7e3f22"); g.addColorStop(1, "#5e2c16");
  c.beginPath();
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI * 2, rr = 66 * R(0.9, 1.05);
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr * 0.96;
    if (i === 0) c.moveTo(x, y);
    else {
      const pa = ((i - 0.5) / 14) * Math.PI * 2;
      c.quadraticCurveTo(Math.cos(pa) * 70, Math.sin(pa) * 67, x, y);
    }
  }
  c.closePath(); c.fillStyle = g; c.fill();
  c.strokeStyle = INK; c.lineWidth = 4.4; c.stroke();
  for (let i = 0; i < 34; i++) { // browned lumps + pores
    const a = R(0, Math.PI * 2), d = R(6, 56);
    blob(Math.cos(a) * d, Math.sin(a) * d * 0.95, R(4, 11),
         i % 3 ? "rgba(94,44,22,0.55)" : "rgba(217,144,90,0.6)", 0.85);
  }
  for (let i = 0; i < 11; i++) // herb flecks
    brush(R(-52, 52), R(-50, 50), R(-46, 58), R(-44, 56), 3.2, "#4d8a3c", 0.9);
  // glossy sauce streaks + highlight
  brush(-44, -34, 18, -52, 11, "rgba(255,205,160,0.65)", 0.95);
  brush(-52, 6, -16, -16, 8, "rgba(255,190,140,0.45)", 0.9);
  blob(-30, -40, 13, "rgba(255,240,220,0.75)", 0.62);
  // sauce drip at the bottom
  blob(18, 60, 13, "#8c3a20", 0.8);
  brush(18, 58, 20, 76, 8, "#8c3a20", 0.95);
  return cv;
}

export function paintChili() {
  const [cv, c] = canvas(200, 150);
  const { R, blob, brush } = tools(c, 60606);
  c.translate(100, 78);
  // curved pepper body, fat shoulder tapering to a curled tip
  const body = () => {
    c.beginPath();
    c.moveTo(-72, -34);
    c.bezierCurveTo(-30, -58, 34, -52, 66, -18);
    c.bezierCurveTo(88, 4, 84, 34, 58, 48);
    c.bezierCurveTo(30, 62, -28, 58, -58, 34);
    c.bezierCurveTo(-82, 14, -88, -14, -72, -34);
    c.closePath();
  };
  const g = c.createLinearGradient(0, -58, 0, 62);
  g.addColorStop(0, "#f2604a"); g.addColorStop(0.45, "#d93826"); g.addColorStop(1, "#9c1e14");
  body(); c.fillStyle = g; c.fill();
  c.save(); body(); c.clip();
  // lengthwise ribs
  for (let i = 0; i < 5; i++)
    brush(-74, -26 + i * 20, 72, -8 + i * 15, 6,
          i % 2 ? "rgba(140,24,16,0.55)" : "rgba(255,150,120,0.5)", 0.9);
  brush(-58, -40, 44, -44, 13, "rgba(255,220,200,0.75)", 0.95); // hot shine
  blob(-40, -38, 15, "rgba(255,245,230,0.8)", 0.55);
  for (let i = 0; i < 16; i++)
    blob(R(-70, 70), R(-44, 48), R(2.4, 5), "rgba(120,18,12,0.5)", 0.85);
  c.restore();
  body(); c.strokeStyle = INK; c.lineWidth = 4.4; c.stroke();
  // curled tip
  brush(58, 44, 88, 58, 13, "#c22e1c", 1);
  brush(84, 56, 98, 46, 8, "#a82416", 1);
  // green calyx + stem at the shoulder
  c.fillStyle = "#3c7a34";
  c.beginPath();
  c.moveTo(-88, -18);
  c.quadraticCurveTo(-96, -46, -70, -52);
  c.quadraticCurveTo(-58, -64, -44, -50);
  c.quadraticCurveTo(-30, -58, -34, -38);
  c.quadraticCurveTo(-52, -24, -72, -28);
  c.quadraticCurveTo(-86, -30, -88, -18);
  c.closePath(); c.fill();
  c.strokeStyle = INK; c.lineWidth = 3.6; c.stroke();
  brush(-62, -48, -78, -74, 13, "#4d8a3c", 1);
  brush(-78, -72, -64, -84, 9, "#5da355", 1);
  blob(-62, -84, 7, "#6db364", 0.85);
  for (let i = 0; i < 7; i++)
    brush(-84 + i * 8, -30, -78 + i * 8, -46, 3, "rgba(30,70,26,0.6)", 0.9);
  return cv;
}

export function paintCorn() {
  const [cv, c] = canvas(196, 156);
  const { R, blob, brush } = tools(c, 12121);
  c.translate(98, 80);
  // husk leaves fanning from the base (left)
  for (const [ang, len, col] of [[-2.6, 86, "#5da355"], [-2.95, 96, "#4d8a3c"],
                                 [-2.25, 78, "#6db364"], [2.7, 84, "#4d8a3c"]]) {
    c.save(); c.rotate(ang);
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-34, 0);
    c.bezierCurveTo(6, -17, len * 0.7, -12, len, 0);
    c.bezierCurveTo(len * 0.7, 13, 6, 18, -34, 6);
    c.closePath(); c.fill();
    c.strokeStyle = INK; c.lineWidth = 3.2; c.stroke();
    brush(-26, 2, len - 12, 1, 3.4, "rgba(30,80,30,0.6)", 0.9);
    c.restore();
  }
  // cob: tapered capsule of kernel rows
  const cob = () => {
    c.beginPath();
    c.moveTo(-56, -34);
    c.bezierCurveTo(-20, -50, 44, -46, 72, -20);
    c.bezierCurveTo(88, -4, 86, 18, 68, 34);
    c.bezierCurveTo(38, 54, -24, 52, -52, 32);
    c.bezierCurveTo(-68, 18, -70, -18, -56, -34);
    c.closePath();
  };
  const g = c.createLinearGradient(0, -50, 0, 54);
  g.addColorStop(0, "#ffe28a"); g.addColorStop(0.5, "#f4c95d"); g.addColorStop(1, "#d99a2e");
  cob(); c.fillStyle = g; c.fill();
  c.save(); cob(); c.clip();
  // kernel grid: offset rows of plump kernels with shading
  for (let row = 0; row < 7; row++) {
    const y = -40 + row * 14;
    for (let colI = 0; colI < 9; colI++) {
      const x = -58 + colI * 16 + (row % 2) * 8;
      const kg = c.createRadialGradient(x - 3, y - 3, 2, x, y, 10);
      kg.addColorStop(0, "#fff3c4"); kg.addColorStop(0.65, "#f7cf6a"); kg.addColorStop(1, "#cf8f28");
      c.beginPath(); c.ellipse(x, y, 8.6, 7.6, 0.12, 0, 7);
      c.fillStyle = kg; c.fill();
      c.strokeStyle = "rgba(150,100,30,0.55)"; c.lineWidth = 1.7; c.stroke();
    }
  }
  brush(-46, -38, 52, -34, 10, "rgba(255,250,225,0.7)", 0.95);
  // butter pat melting on top
  blob(6, -44, 17, "#fff0b0", 0.62);
  brush(-4, -38, -2, -16, 8, "rgba(255,240,176,0.9)", 0.95);
  brush(16, -38, 20, -22, 6, "rgba(255,240,176,0.85)", 0.95);
  c.restore();
  cob(); c.strokeStyle = INK; c.lineWidth = 4.2; c.stroke();
  return cv;
}

// Acid puddle: glossy green goo, stretched to pool width in main.
export function paintAcid() {
  const [cv, c] = canvas(260, 84);
  const { R, blob, brush } = tools(c, 31415);
  c.translate(130, 44);
  for (let i = 0; i < 18; i++) {
    const a = R(0, Math.PI * 2), d = R(10, 104);
    c.beginPath();
    c.ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.2, R(14, 34), R(6, 13), a, 0, 7);
    c.fillStyle = i % 3 ? "#7ec850" : "#5da83c";
    c.globalAlpha = R(0.8, 0.97); c.fill();
  }
  c.globalAlpha = 1;
  const g = c.createRadialGradient(-30, -8, 16, 0, 0, 124);
  g.addColorStop(0, "#b8e878"); g.addColorStop(0.55, "#7ec850"); g.addColorStop(1, "#4d9434");
  c.beginPath(); c.ellipse(0, 0, 118, 27, 0, 0, 7);
  c.fillStyle = g; c.fill();
  c.strokeStyle = "rgba(38,80,30,0.8)"; c.lineWidth = 3.4; c.stroke();
  // bubbles + shine
  for (let i = 0; i < 16; i++) {
    const x = R(-104, 104), y = R(-16, 16), r = R(3.4, 9);
    c.beginPath(); c.arc(x, y, r, 0, 7);
    c.fillStyle = "rgba(220,250,190,0.75)"; c.fill();
    c.strokeStyle = "rgba(60,120,40,0.7)"; c.lineWidth = 1.8; c.stroke();
    blob(x - r * 0.34, y - r * 0.36, r * 0.3, "rgba(255,255,255,0.9)", 0.85);
  }
  brush(-86, -14, 30, -19, 7, "rgba(255,255,240,0.65)", 0.95);
  return cv;
}
