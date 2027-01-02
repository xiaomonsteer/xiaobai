// Big-mouth monster art, painted once to layered canvas textures.
// Layers share one 640x600 canvas so they register: body (belly, arms,
// feet, mouth cavity), headTop (skull, eye stalks, upper teeth/lip),
// jaw (lower jaw, tongue, lower teeth; rotated around the hinge in main).
// Monster faces LEFT (mouth toward Xiaobai at the cafe). Anti-geometric:
// jittered organic masses, warts/spots/hair, multi-tone shading, ink edges.

const INK = "rgba(38,20,26,0.9)";
export const MONSTER_W = 640;
export const MONSTER_H = 600;
export const MONSTER_HINGE = { x: 438, y: 288 };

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
      const a = (i / 10) * Math.PI * 2, rr = r * R(0.78, 1.16);
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * squash;
      if (i === 0) c.moveTo(x, y);
      else {
        const pa = ((i - 0.5) / 10) * Math.PI * 2;
        c.quadraticCurveTo(cx + Math.cos(pa) * r * 1.14, cy + Math.sin(pa) * r * 1.14 * squash, x, y);
      }
    }
    c.closePath(); c.globalAlpha = alpha; c.fillStyle = color; c.fill(); c.globalAlpha = 1;
  };
  const line = (pts, w, color = INK, alpha = 0.85) => {
    c.strokeStyle = color; c.globalAlpha = alpha; c.lineWidth = w;
    c.lineJoin = "round"; c.lineCap = "round";
    c.beginPath();
    pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.stroke(); c.globalAlpha = 1;
  };
  const brush = (x0, y0, x1, y1, w, color, alpha = 0.5) => {
    c.strokeStyle = color; c.globalAlpha = alpha; c.lineWidth = w; c.lineCap = "round";
    c.beginPath(); c.moveTo(x0, y0);
    c.quadraticCurveTo((x0 + x1) / 2 + R(-7, 7), (y0 + y1) / 2 + R(-7, 7), x1, y1);
    c.stroke(); c.globalAlpha = 1;
  };
  const grain = (n, x0, y0, x1, y1) => {
    for (let i = 0; i < n; i++) {
      c.fillStyle = R(0, 1) < 0.5 ? "rgba(255,246,230,0.06)" : "rgba(24,12,18,0.08)";
      c.fillRect(R(x0, x1), R(y0, y1), R(1, 2.6), R(1, 2.2));
    }
  };
  const warts = (spots, cols) => {
    for (const [x, y, r] of spots) {
      blob(x, y, r, cols[0], 0.88);
      blob(x - r * 0.3, y - r * 0.34, r * 0.42, cols[1], 0.85, 0.85);
      c.strokeStyle = INK; c.lineWidth = 2; c.globalAlpha = 0.45;
      c.beginPath(); c.arc(x, y, r * 0.92, 0.4, 2.6); c.stroke(); c.globalAlpha = 1;
    }
  };
  const hairTuft = (x, y, n, len, col = "#3d5a34") => {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + R(-0.75, 0.75);
      brush(x + R(-14, 14), y, x + Math.cos(a) * len * R(0.7, 1.15),
            y + Math.sin(a) * len * R(0.7, 1.15), R(3, 5.4), col, 0.92);
    }
  };
  return { R, blob, line, brush, grain, warts, hairTuft };
}

const SKIN = { hi: "#a8c256", mid: "#7fae4a", lo: "#5d8a3c", deep: "#40662c", belly: "#e8e3b0" };

export function paintMonsterBody() {
  const [cv, c] = canvas(MONSTER_W, MONSTER_H);
  const { R, blob, line, brush, grain, warts, hairTuft } = tools(c, 31337);

  // tail curling behind (right)
  c.fillStyle = SKIN.lo;
  c.beginPath();
  c.moveTo(540, 470);
  c.bezierCurveTo(620, 440, 632, 372, 598, 336);
  c.bezierCurveTo(584, 372, 596, 414, 556, 432);
  c.bezierCurveTo(528, 446, 522, 462, 540, 470);
  c.closePath(); c.fill();
  c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
  blob(598, 334, 17, SKIN.mid, 0.9);
  hairTuft(598, 322, 7, 30);

  // feet: big three-toed, planted at the bottom
  for (const fx of [368, 512]) {
    const g = c.createLinearGradient(fx - 60, 500, fx + 60, 590);
    g.addColorStop(0, SKIN.mid); g.addColorStop(1, SKIN.deep);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(fx - 52, 588);
    c.bezierCurveTo(fx - 66, 540, fx - 38, 508, fx, 504);
    c.bezierCurveTo(fx + 42, 508, fx + 62, 542, fx + 54, 588);
    c.closePath(); c.fill();
    c.strokeStyle = INK; c.lineWidth = 4.2; c.stroke();
    for (const dx of [-38, -4, 30]) { // toes with claws pointing left
      blob(fx + dx, 578, 19, SKIN.mid, 0.72);
      c.fillStyle = "#f2e7d2";
      c.beginPath();
      c.moveTo(fx + dx - 14, 570); c.lineTo(fx + dx - 34, 580); c.lineTo(fx + dx - 12, 588);
      c.closePath(); c.fill();
      c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke();
    }
  }

  // body: huge pear belly merging into the head mass
  const body = () => {
    c.beginPath();
    c.moveTo(330, 210);
    c.bezierCurveTo(420, 168, 548, 206, 588, 300);
    c.bezierCurveTo(622, 386, 596, 506, 512, 552);
    c.bezierCurveTo(430, 592, 318, 572, 282, 496);
    c.bezierCurveTo(252, 430, 258, 330, 292, 262);
    c.bezierCurveTo(304, 238, 316, 220, 330, 210);
    c.closePath();
  };
  const bg = c.createRadialGradient(420, 300, 60, 440, 390, 330);
  bg.addColorStop(0, SKIN.hi); bg.addColorStop(0.55, SKIN.mid); bg.addColorStop(1, SKIN.deep);
  body(); c.fillStyle = bg; c.fill();
  c.save(); body(); c.clip();
  // belly plate: pale, segmented arcs
  const belly = c.createRadialGradient(392, 420, 30, 410, 440, 190);
  belly.addColorStop(0, "#f4efc4"); belly.addColorStop(1, SKIN.belly);
  c.fillStyle = belly;
  c.beginPath(); c.ellipse(408, 438, 118, 132, -0.12, 0, 7); c.fill();
  for (let i = 0; i < 5; i++) {
    c.strokeStyle = "rgba(120,110,60,0.5)"; c.lineWidth = 4;
    c.beginPath();
    c.ellipse(408, 352 + i * 42, 104 - i * 7, 30, -0.1, 0.25, Math.PI - 0.25);
    c.stroke();
  }
  // side shading + spots
  const shade = c.createLinearGradient(520, 0, 630, 0);
  shade.addColorStop(0, "rgba(30,50,26,0)"); shade.addColorStop(1, "rgba(30,50,26,0.42)");
  c.fillStyle = shade; c.fillRect(500, 160, 140, 430);
  for (let i = 0; i < 26; i++)
    blob(R(300, 590), R(210, 540), R(7, 22), i % 3 ? "rgba(64,102,44,0.5)" : "rgba(168,194,86,0.55)", 0.85);
  c.restore();
  body(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke();
  warts([[548, 262, 15], [578, 340, 12], [330, 250, 11], [566, 448, 13], [316, 470, 10]],
        [SKIN.lo, SKIN.hi]);
  hairTuft(540, 214, 8, 36);
  hairTuft(330, 222, 6, 28);

  // far arm reaching left (behind mouth), stubby fingers
  brush(330, 392, 238, 448, 44, SKIN.lo, 1);
  brush(330, 384, 244, 438, 20, SKIN.mid, 0.9);
  blob(226, 454, 27, SKIN.mid, 0.9);
  for (const [dx, dy] of [[-26, -8], [-30, 8], [-18, 22]]) {
    brush(214, 452, 214 + dx, 452 + dy, 13, SKIN.mid, 1);
    blob(214 + dx, 452 + dy, 8.5, SKIN.hi, 0.9);
  }
  line([[330, 372], [252, 424]], 4, INK, 0.55);

  // near arm: pats the belly (drawn over belly, right side)
  brush(540, 360, 486, 452, 48, SKIN.mid, 1);
  brush(532, 352, 482, 440, 20, SKIN.hi, 0.85);
  blob(478, 462, 30, SKIN.mid, 0.92);
  for (const [dx, dy] of [[-24, 12], [-8, 24], [12, 22]]) {
    brush(470, 468, 470 + dx, 468 + dy, 14, SKIN.mid, 1);
    blob(470 + dx, 468 + dy, 9, SKIN.hi, 0.9);
  }
  line([[548, 338], [500, 428]], 4, INK, 0.5);
  warts([[536, 392, 10]], [SKIN.lo, SKIN.hi]);

  // mouth cavity: dark red maw behind teeth/jaw, throat going right-down
  const maw = () => {
    c.beginPath();
    c.moveTo(96, 262);
    c.bezierCurveTo(150, 206, 300, 192, 396, 224);
    c.bezierCurveTo(452, 244, 466, 288, 448, 332);
    c.bezierCurveTo(420, 398, 300, 430, 206, 414);
    c.bezierCurveTo(128, 400, 78, 340, 96, 262);
    c.closePath();
  };
  const mg = c.createRadialGradient(330, 310, 30, 270, 310, 230);
  mg.addColorStop(0, "#4a1016"); mg.addColorStop(0.6, "#6e1a22"); mg.addColorStop(1, "#8c2a30");
  maw(); c.fillStyle = mg; c.fill();
  c.save(); maw(); c.clip();
  // throat folds + glisten
  for (let i = 0; i < 6; i++)
    brush(150 + i * 46, 226, 140 + i * 50, 402, R(7, 13), "rgba(50,10,16,0.5)", 0.7);
  for (let i = 0; i < 12; i++)
    brush(R(120, 420), R(230, 400), R(150, 440), R(240, 410), R(2.4, 4.6),
          "rgba(255,190,180,0.5)", 0.7);
  blob(392, 322, 52, "rgba(30,6,10,0.85)", 1.05); // gullet darkness
  c.restore();

  grain(900, 60, 40, 630, 595);
  return cv;
}

export function paintMonsterHeadTop() {
  const [cv, c] = canvas(MONSTER_W, MONSTER_H);
  const { R, blob, line, brush, grain, warts, hairTuft } = tools(c, 90210);

  // eye stalks (behind skull top)
  for (const [sx, ex, ey, er] of [[300, 262, 66, 40], [392, 404, 48, 34]]) {
    brush(sx, 150, ex, ey + 16, 30, SKIN.lo, 1);
    brush(sx - 6, 146, ex - 6, ey + 18, 13, SKIN.mid, 0.95);
    // eyeball: cream, big iris looking left-down at Xiaobai
    const eg = c.createRadialGradient(ex - 10, ey - 12, 6, ex, ey, er);
    eg.addColorStop(0, "#fffdf2"); eg.addColorStop(0.75, "#f2e7c8"); eg.addColorStop(1, "#d8c49a");
    c.beginPath(); c.arc(ex, ey, er, 0, 7); c.fillStyle = eg; c.fill();
    c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
    // bloodshot veins
    for (let i = 0; i < 5; i++)
      brush(ex + R(-er, er) * 0.8, ey + R(-er, er) * 0.8, ex - 12, ey + 8, 1.8,
            "rgba(201,69,47,0.55)", 0.8);
    c.beginPath(); c.arc(ex - 13, ey + 9, er * 0.46, 0, 7);
    c.fillStyle = "#7a3b5e"; c.fill();
    c.beginPath(); c.arc(ex - 15, ey + 10, er * 0.24, 0, 7);
    c.fillStyle = "#22101c"; c.fill();
    blob(ex - 22, ey - 2, er * 0.14, "#ffffff", 0.95);
    blob(ex - 6, ey + 18, er * 0.08, "#ffe9c9", 0.95);
    // heavy lid over the top
    c.fillStyle = SKIN.mid;
    c.beginPath();
    c.moveTo(ex - er - 3, ey - er * 0.28);
    c.quadraticCurveTo(ex, ey - er * 1.28, ex + er + 3, ey - er * 0.3);
    c.quadraticCurveTo(ex, ey - er * 0.62, ex - er - 3, ey - er * 0.28);
    c.closePath(); c.fill();
    c.strokeStyle = INK; c.lineWidth = 3.6; c.stroke();
    hairTuft(ex, ey - er - 2, 5, 24);
  }

  // skull mass: brow shelf over the mouth, cheek bulge at hinge
  const skull = () => {
    c.beginPath();
    c.moveTo(84, 268);
    c.bezierCurveTo(78, 176, 150, 104, 262, 92);
    c.bezierCurveTo(380, 80, 478, 140, 492, 222);
    c.bezierCurveTo(498, 262, 478, 292, 440, 300);
    c.bezierCurveTo(340, 268, 190, 258, 84, 268);
    c.closePath();
  };
  const sg = c.createRadialGradient(250, 140, 50, 290, 210, 320);
  sg.addColorStop(0, SKIN.hi); sg.addColorStop(0.55, SKIN.mid); sg.addColorStop(1, SKIN.deep);
  skull(); c.fillStyle = sg; c.fill();
  c.save(); skull(); c.clip();
  for (let i = 0; i < 22; i++)
    blob(R(100, 480), R(96, 262), R(7, 20), i % 3 ? "rgba(64,102,44,0.5)" : "rgba(168,194,86,0.55)", 0.85);
  // brow ridge shadow + nostril bumps on the snout
  brush(110, 196, 300, 168, 26, "rgba(50,80,36,0.4)", 0.8);
  blob(128, 216, 17, SKIN.lo, 0.8); blob(176, 204, 14, SKIN.lo, 0.8);
  blob(124, 220, 7, "#2e4423", 0.75); blob(173, 208, 6, "#2e4423", 0.75);
  blob(120, 210, 4, SKIN.hi, 0.85); blob(169, 200, 3.4, SKIN.hi, 0.85);
  c.restore();
  skull(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke();
  warts([[452, 176, 14], [150, 128, 12], [330, 108, 10], [470, 240, 11]], [SKIN.lo, SKIN.hi]);
  hairTuft(210, 96, 9, 40);
  hairTuft(360, 92, 7, 32);

  // thick upper lip: glossy pink-green band along the mouth top edge
  c.beginPath();
  c.moveTo(80, 272);
  c.bezierCurveTo(190, 248, 350, 256, 446, 292);
  c.bezierCurveTo(448, 312, 430, 322, 402, 318);
  c.bezierCurveTo(300, 290, 180, 286, 96, 300);
  c.bezierCurveTo(76, 296, 70, 282, 80, 272);
  c.closePath();
  const lg = c.createLinearGradient(0, 248, 0, 322);
  lg.addColorStop(0, "#c96a72"); lg.addColorStop(0.5, "#b04a56"); lg.addColorStop(1, "#8c3644");
  c.fillStyle = lg; c.fill();
  c.strokeStyle = INK; c.lineWidth = 4.2; c.stroke();
  brush(120, 272, 380, 288, 7, "rgba(255,205,200,0.65)", 0.9);

  // upper teeth: uneven, two big fangs, hanging from the lip
  const teeth = [
    [104, 292, 30, 62], [146, 288, 24, 40], [184, 286, 27, 52], [224, 288, 22, 34],
    [258, 290, 26, 58], [298, 294, 22, 38], [332, 298, 25, 48], [370, 304, 21, 34],
    [402, 310, 23, 42],
  ];
  for (const [x, y, w, len] of teeth) {
    const g = c.createLinearGradient(x, y, x, y + len);
    g.addColorStop(0, "#fff6dc"); g.addColorStop(1, "#e3cf9e");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x - w / 2, y);
    c.quadraticCurveTo(x - w * 0.34, y + len * 0.7, x + R(-3, 3), y + len);
    c.quadraticCurveTo(x + w * 0.36, y + len * 0.66, x + w / 2, y);
    c.closePath(); c.fill();
    c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
    brush(x - w * 0.2, y + 8, x - w * 0.1, y + len * 0.6, 3.4, "rgba(190,160,105,0.7)", 0.9);
  }
  // drool strands from fangs
  for (const [x, y, len] of [[104, 354, 44], [258, 348, 34], [370, 338, 26]]) {
    brush(x, y, x + 3, y + len, 5, "rgba(190,235,220,0.75)", 0.9);
    blob(x + 3, y + len + 6, 7, "rgba(190,235,220,0.8)", 1.15);
    blob(x + 1, y + len + 3, 2.6, "rgba(255,255,255,0.9)", 0.95);
  }

  grain(700, 60, 20, 520, 380);
  return cv;
}

export function paintMonsterJaw() {
  const [cv, c] = canvas(MONSTER_W, MONSTER_H);
  const { R, blob, line, brush, grain, warts } = tools(c, 55501);

  // tongue: big glossy slab filling the jaw, tip curling at the front
  const tongue = () => {
    c.beginPath();
    c.moveTo(128, 372);
    c.bezierCurveTo(150, 322, 260, 304, 352, 322);
    c.bezierCurveTo(420, 336, 448, 366, 432, 394);
    c.bezierCurveTo(400, 438, 260, 452, 186, 430);
    c.bezierCurveTo(140, 416, 118, 398, 128, 372);
    c.closePath();
  };
  const tg = c.createRadialGradient(260, 340, 30, 280, 380, 210);
  tg.addColorStop(0, "#f08a96"); tg.addColorStop(0.6, "#d95f72"); tg.addColorStop(1, "#b03a4e");
  tongue(); c.fillStyle = tg; c.fill();
  c.save(); tongue(); c.clip();
  brush(160, 352, 400, 360, 13, "rgba(255,205,205,0.6)", 0.9); // wet shine
  brush(180, 392, 380, 404, 9, "rgba(140,40,58,0.5)", 0.8);
  for (let i = 0; i < 40; i++) // taste buds
    blob(R(150, 420), R(326, 430), R(2.4, 4.6), "rgba(255,170,180,0.65)", 0.85);
  line([[170, 378], [300, 372], [410, 388]], 4, "rgba(140,40,58,0.55)", 0.9); // centre groove
  c.restore();
  tongue(); c.strokeStyle = INK; c.lineWidth = 4.2; c.stroke();
  // drool pool at tongue tip
  blob(140, 402, 20, "rgba(190,235,220,0.55)", 0.5);
  brush(126, 410, 122, 446, 6, "rgba(190,235,220,0.7)", 0.9);
  blob(122, 452, 7.5, "rgba(190,235,220,0.8)", 1.15);

  // lower teeth poking up around the tongue
  const teeth = [
    [118, 398, 24, 46], [162, 410, 20, 32], [206, 418, 23, 42], [252, 422, 19, 30],
    [296, 422, 22, 40], [340, 418, 19, 30], [380, 408, 21, 38], [414, 396, 19, 30],
  ];
  for (const [x, y, w, len] of teeth) {
    const g = c.createLinearGradient(x, y, x, y - len);
    g.addColorStop(0, "#e3cf9e"); g.addColorStop(1, "#fff6dc");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x - w / 2, y);
    c.quadraticCurveTo(x - w * 0.32, y - len * 0.7, x + R(-3, 3), y - len);
    c.quadraticCurveTo(x + w * 0.34, y - len * 0.66, x + w / 2, y);
    c.closePath(); c.fill();
    c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
  }

  // jaw mass: chin + cheek sweeping back to the hinge, thick lower lip
  const jaw = () => {
    c.beginPath();
    c.moveTo(92, 392);
    c.bezierCurveTo(120, 452, 220, 492, 320, 488);
    c.bezierCurveTo(416, 484, 478, 424, 474, 352);
    c.bezierCurveTo(472, 312, 456, 292, 438, 288);
    c.bezierCurveTo(420, 330, 380, 366, 316, 384);
    c.bezierCurveTo(230, 406, 140, 408, 92, 392);
    c.closePath();
  };
  const jg = c.createRadialGradient(260, 420, 40, 290, 420, 260);
  jg.addColorStop(0, SKIN.mid); jg.addColorStop(0.65, SKIN.lo); jg.addColorStop(1, SKIN.deep);
  jaw(); c.fillStyle = jg; c.fill();
  c.save(); jaw(); c.clip();
  for (let i = 0; i < 16; i++)
    blob(R(120, 460), R(396, 486), R(7, 18), i % 3 ? "rgba(64,102,44,0.5)" : "rgba(168,194,86,0.5)", 0.85);
  // lower lip band along the top edge
  c.beginPath();
  c.moveTo(92, 392);
  c.bezierCurveTo(180, 412, 330, 404, 438, 300);
  c.lineTo(452, 330);
  c.bezierCurveTo(340, 434, 190, 442, 104, 418);
  c.closePath();
  const lg = c.createLinearGradient(0, 380, 0, 450);
  lg.addColorStop(0, "#b04a56"); lg.addColorStop(1, "#8c3644");
  c.fillStyle = lg; c.fill();
  brush(140, 410, 360, 404, 6, "rgba(255,205,200,0.55)", 0.9);
  // chin crease + stubble dots
  brush(170, 462, 300, 472, 5, "rgba(40,66,32,0.55)", 0.9);
  for (let i = 0; i < 30; i++)
    blob(R(150, 380), R(440, 484), 1.9, "rgba(38,56,30,0.7)", 0.9);
  c.restore();
  jaw(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke();
  warts([[448, 380, 12], [150, 452, 10]], [SKIN.lo, SKIN.hi]);

  grain(600, 80, 290, 500, 500);
  return cv;
}

// Gulp bulge: a lump that travels down the throat after the swallow.
export function paintGulpBulge() {
  const [cv, c] = canvas(150, 130);
  const { blob, brush } = tools(c, 777);
  const g = c.createRadialGradient(58, 44, 10, 75, 65, 72);
  g.addColorStop(0, "#c4d97e"); g.addColorStop(0.6, SKIN.mid); g.addColorStop(1, SKIN.lo);
  c.beginPath(); c.ellipse(75, 65, 66, 54, -0.25, 0, 7);
  c.fillStyle = g; c.fill();
  c.strokeStyle = INK; c.lineWidth = 4; c.globalAlpha = 0.75; c.stroke(); c.globalAlpha = 1;
  blob(52, 42, 17, "rgba(255,250,220,0.55)", 0.7);
  brush(40, 84, 104, 96, 6, "rgba(64,102,44,0.5)", 0.9);
  return cv;
}

// Burp bubble: green gas bubble with stink swirls.
export function paintBurpBubble() {
  const [cv, c] = canvas(120, 120);
  const { blob, brush } = tools(c, 888);
  const g = c.createRadialGradient(44, 40, 8, 60, 60, 56);
  g.addColorStop(0, "rgba(220,245,190,0.95)");
  g.addColorStop(0.7, "rgba(150,205,110,0.8)");
  g.addColorStop(1, "rgba(110,175,80,0.65)");
  c.beginPath(); c.arc(60, 60, 52, 0, 7); c.fillStyle = g; c.fill();
  c.strokeStyle = "rgba(64,102,44,0.8)"; c.lineWidth = 3.4; c.stroke();
  blob(40, 38, 13, "rgba(255,255,255,0.85)", 0.8);
  brush(38, 78, 82, 70, 5, "rgba(90,150,60,0.65)", 0.9);
  brush(46, 90, 76, 86, 4, "rgba(90,150,60,0.5)", 0.9);
  return cv;
}
