// Hand-drawn canvas art for Xiaobai Level 1.
// Direction: polished Hobo homage — bold ink outlines, grungy street,
// exaggerated slapstick — but Xiaobai herself is fully fleshed and shaded:
// flowing hair, fluttering white dress, jointed limbs, bare feet, big
// expressive eyes. Everything is drawn in code; no image assets.

import { WORLD, SAFE_ZONES } from "./logic.js";

const INK = "#2b1a12";
const GROUND = WORLD.groundY;

// Deterministic pseudo-random for texture so it does not boil.
function rnd(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ell(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}

function ink(ctx, w = 3.5) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = w;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();
}

// Tapered limb segment with ink outline and a soft top highlight:
// volume, not a stick.
function limb(ctx, x1, y1, x2, y2, w1, w2, fill, shade) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  ctx.beginPath();
  ctx.moveTo(x1 + nx * w1, y1 + ny * w1);
  ctx.quadraticCurveTo(
    (x1 + x2) / 2 + nx * (w1 + w2) * 0.62,
    (y1 + y2) / 2 + ny * (w1 + w2) * 0.62,
    x2 + nx * w2, y2 + ny * w2
  );
  ctx.arc(x2, y2, w2, Math.atan2(ny, nx), Math.atan2(-ny, -nx), false);
  ctx.quadraticCurveTo(
    (x1 + x2) / 2 - nx * (w1 + w2) * 0.62,
    (y1 + y2) / 2 - ny * (w1 + w2) * 0.62,
    x1 - nx * w1, y1 - ny * w1
  );
  ctx.arc(x1, y1, w1, Math.atan2(-ny, -nx), Math.atan2(ny, nx), false);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ink(ctx, 3.2);
  // highlight along the upper side
  ctx.beginPath();
  ctx.moveTo(x1 + nx * w1 * 0.45, y1 + ny * w1 * 0.45);
  ctx.quadraticCurveTo(
    (x1 + x2) / 2 + nx * w1 * 0.55, (y1 + y2) / 2 + ny * w1 * 0.55,
    x2 + nx * w2 * 0.4, y2 + ny * w2 * 0.4
  );
  ctx.strokeStyle = shade;
  ctx.lineWidth = Math.max(1.6, w1 * 0.3);
  ctx.lineCap = "round";
  ctx.stroke();
}

function joint(ctx, x, y, r, fill) {
  ell(ctx, x, y, r, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ik(ax, ay, bx, by, l1, l2, bend) {
  // Two-bone IK: returns the joint point. bend=+1 knee/elbow forward.
  let dx = bx - ax, dy = by - ay;
  let d = Math.hypot(dx, dy);
  const maxD = l1 + l2 - 0.5;
  if (d > maxD) { dx *= maxD / d; dy *= maxD / d; d = maxD; }
  if (d < 1) d = 1;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = dx / d, uy = dy / d;
  return { x: ax + ux * a - uy * h * bend, y: ay + uy * a + ux * h * bend };
}

/* ---------------- environment ---------------- */

function drawSky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 150);
  g.addColorStop(0, "#7ec8e3");
  g.addColorStop(0.55, "#f9d976");
  g.addColorStop(1, "#f7a65c");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD.w, 170);
  // sun, low and warm, top right
  const sg = ctx.createRadialGradient(1130, 52, 6, 1130, 52, 130);
  sg.addColorStop(0, "rgba(255,244,190,0.95)");
  sg.addColorStop(0.25, "rgba(255,214,120,0.55)");
  sg.addColorStop(1, "rgba(255,190,90,0)");
  ctx.fillStyle = sg;
  ctx.fillRect(980, 0, 300, 190);
  ell(ctx, 1130, 52, 34, 34);
  ctx.fillStyle = "#fff3c4"; ctx.fill(); ink(ctx, 3);
  // clouds, puffy with ink
  const cloud = (x, y, s, drift) => {
    const cx = x + Math.sin(t * 0.05 + drift) * 8;
    ctx.fillStyle = "rgba(255,250,240,0.96)";
    for (const [ox, oy, r] of [[0, 0, 26], [30, -8, 32], [64, 0, 24], [32, 8, 28]]) {
      ell(ctx, cx + ox * s, y + oy * s, r * s, r * 0.72 * s);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(cx + 32 * s, y + 6 * s, 58 * s, 20 * s, 0, 0.15 * Math.PI, 0.85 * Math.PI);
    ink(ctx, 2.6);
  };
  cloud(120, 44, 0.9, 0);
  cloud(520, 30, 0.7, 2);
  cloud(830, 58, 0.8, 4);
  // distant rooftops + water tower + antennas
  ctx.fillStyle = "#8a5a6b";
  ctx.beginPath();
  ctx.moveTo(0, 96);
  const roofs = [[0, 78], [150, 78], [150, 62], [330, 62], [330, 84], [560, 84],
    [560, 58], [760, 58], [760, 80], [980, 80], [980, 66], [1280, 66], [1280, 96]];
  for (const [x, y] of roofs) ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#754a5c";
  ctx.fillRect(640, 18, 44, 34); // water tower tank
  ctx.beginPath();
  ctx.moveTo(636, 18); ctx.lineTo(662, 2); ctx.lineTo(688, 18); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#754a5c"; ctx.lineWidth = 4;
  for (const x of [646, 678]) { ctx.beginPath(); ctx.moveTo(x, 52); ctx.lineTo(x - 4, 66); ctx.stroke(); }
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
  for (const x of [210, 900, 1180]) {
    ctx.beginPath(); ctx.moveTo(x, 66); ctx.lineTo(x, 26);
    ctx.moveTo(x - 14, 36); ctx.lineTo(x + 14, 36);
    ctx.moveTo(x - 10, 46); ctx.lineTo(x + 10, 46); ctx.stroke();
  }
  // birds
  ctx.strokeStyle = "rgba(43,26,18,0.75)"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const bx = 240 + i * 170 + Math.sin(t * 0.4 + i * 2) * 16;
    const by = 40 + (i % 2) * 22 + Math.cos(t * 0.9 + i) * 4;
    const flap = Math.sin(t * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }
}

function brickWall(ctx, x0, x1, y0, y1, base, seed) {
  ctx.fillStyle = base;
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  const r = rnd(seed);
  const bh = 17, bw = 52;
  for (let y = y0, row = 0; y < y1; y += bh, row++) {
    const off = row % 2 ? -bw / 2 : 0;
    for (let x = x0 + off; x < x1; x += bw) {
      const v = r();
      ctx.fillStyle = v < 0.14 ? "rgba(70,32,24,0.35)"
        : v < 0.3 ? "rgba(255,205,160,0.20)"
        : v < 0.42 ? "rgba(120,52,36,0.30)" : "rgba(0,0,0,0)";
      ctx.fillRect(Math.max(x, x0) + 1.5, y + 1.5, bw - 3, bh - 3);
    }
  }
  ctx.strokeStyle = "rgba(84,44,34,0.55)";
  ctx.lineWidth = 2;
  for (let y = y0; y <= y1; y += bh) {
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  }
  // grime streaks + cracks
  const r2 = rnd(seed + 9);
  for (let i = 0; i < 12; i++) {
    const gx = x0 + r2() * (x1 - x0);
    const gl = 40 + r2() * 130;
    const gg = ctx.createLinearGradient(0, y0, 0, y0 + gl);
    gg.addColorStop(0, "rgba(50,30,24,0.20)");
    gg.addColorStop(1, "rgba(50,30,24,0)");
    ctx.fillStyle = gg;
    ctx.fillRect(gx, y0, 8 + r2() * 22, gl);
  }
  ctx.strokeStyle = "rgba(60,32,24,0.5)"; ctx.lineWidth = 1.8;
  for (let i = 0; i < 5; i++) {
    let cx = x0 + r2() * (x1 - x0), cy = y0 + 60 + r2() * (y1 - y0 - 140);
    ctx.beginPath(); ctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) { cx += (r2() - 0.5) * 26; cy += 16 + r2() * 18; ctx.lineTo(cx, cy); }
    ctx.stroke();
  }
}

function windowUnit(ctx, x, y, w, h, opts = {}) {
  const { curtain = "#f3e2c7", lit = false, broken = false, plant = false, cat = false } = opts;
  // frame + sill
  rr(ctx, x - 5, y - 5, w + 10, h + 10, 5);
  ctx.fillStyle = "#e8dcc8"; ctx.fill(); ink(ctx, 3.2);
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  if (lit) { g.addColorStop(0, "#ffd98a"); g.addColorStop(1, "#f2a65a"); }
  else { g.addColorStop(0, "#bfe3ee"); g.addColorStop(0.5, "#7fb6c9"); g.addColorStop(1, "#5d8fa8"); }
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  // curtains
  ctx.fillStyle = curtain;
  for (const side of [0, 1]) {
    ctx.beginPath();
    const cx = side ? x + w : x;
    const dir = side ? -1 : 1;
    ctx.moveTo(cx, y);
    ctx.quadraticCurveTo(cx + dir * w * 0.30, y + h * 0.3, cx + dir * w * 0.16, y + h * 0.62);
    ctx.quadraticCurveTo(cx + dir * w * 0.26, y + h * 0.85, cx + dir * w * 0.20, y + h);
    ctx.lineTo(cx, y + h);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(43,26,18,0.35)"; ctx.lineWidth = 1.8; ctx.stroke();
  }
  // reflection slash
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.moveTo(x + w * 0.30, y + h); ctx.lineTo(x + w * 0.62, y);
  ctx.lineTo(x + w * 0.78, y); ctx.lineTo(x + w * 0.46, y + h);
  ctx.closePath(); ctx.fill();
  if (cat) {
    // cat silhouette sitting in the window, tail flicking is in the caller time
    ctx.fillStyle = "#3a2a33";
    ell(ctx, x + w / 2, y + h - 16, 15, 17); ctx.fill();
    ell(ctx, x + w / 2, y + h - 40, 11, 10); ctx.fill();
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + w / 2 + s * 9, y + h - 46);
      ctx.lineTo(x + w / 2 + s * 12, y + h - 58);
      ctx.lineTo(x + w / 2 + s * 3, y + h - 50);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = "#3a2a33"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x + w / 2 + 13, y + h - 8);
    ctx.quadraticCurveTo(x + w / 2 + 30, y + h - 16, x + w / 2 + 26, y + h - 34);
    ctx.stroke();
  }
  if (broken) {
    ctx.strokeStyle = "rgba(240,250,255,0.9)"; ctx.lineWidth = 2;
    const cx = x + w * 0.62, cy = y + h * 0.36;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.4;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * w * 0.34, cy + Math.sin(a) * h * 0.34); ctx.stroke();
    }
    ell(ctx, cx, cy, 7, 6); ctx.stroke();
  }
  // mullions
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();
  rr(ctx, x, y, w, h, 3); ink(ctx, 3.2);
  // sill
  rr(ctx, x - 9, y + h + 4, w + 18, 9, 4);
  ctx.fillStyle = "#d9c9ae"; ctx.fill(); ink(ctx, 2.8);
  if (plant) {
    rr(ctx, x + w * 0.55, y + h - 4, 30, 20, 4);
    ctx.fillStyle = "#c96f4a"; ctx.fill(); ink(ctx, 2.6);
    ctx.fillStyle = "#4e9a51";
    for (let i = 0; i < 7; i++) {
      ell(ctx, x + w * 0.55 + 4 + i * 4, y + h - 8 - (i % 3) * 5, 7, 5, i);
      ctx.fill();
    }
  }
}

function fireEscape(ctx, x0, x1, y, t) {
  // platform grating
  ctx.fillStyle = "#4a4038";
  ctx.fillRect(x0, y, x1 - x0, 9);
  ctx.strokeStyle = "rgba(20,14,10,0.8)"; ctx.lineWidth = 2;
  for (let x = x0 + 6; x < x1; x += 14) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 9); ctx.stroke();
  }
  rr(ctx, x0, y, x1 - x0, 9, 3); ink(ctx, 3);
  // railing
  ctx.strokeStyle = "#38302a"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x0, y - 52); ctx.lineTo(x1, y - 52); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x0, y - 27); ctx.lineTo(x1, y - 27); ctx.stroke();
  ctx.lineWidth = 2.6;
  for (let x = x0 + 4; x <= x1; x += 24) {
    ctx.beginPath(); ctx.moveTo(x, y - 52); ctx.lineTo(x, y); ctx.stroke();
  }
  // support brackets
  ctx.strokeStyle = "#38302a"; ctx.lineWidth = 5;
  for (let x = x0 + 30; x < x1; x += 90) {
    ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x - 26, y + 44); ctx.stroke();
  }
  // potted plant + crate of empties on the platform
  rr(ctx, x0 + 18, y - 22, 26, 22, 4);
  ctx.fillStyle = "#c96f4a"; ctx.fill(); ink(ctx, 2.6);
  ctx.fillStyle = "#57a05a";
  for (let i = 0; i < 6; i++) {
    ell(ctx, x0 + 24 + i * 4, y - 26 - (i % 3) * 6, 8, 5.5, i * 0.7); ctx.fill();
  }
  rr(ctx, x1 - 64, y - 30, 52, 30, 3);
  ctx.fillStyle = "#8a6a42"; ctx.fill(); ink(ctx, 2.8);
  ctx.strokeStyle = "rgba(43,26,18,0.6)"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(x1 - 64, y - 15); ctx.lineTo(x1 - 12, y - 15); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const bx = x1 - 56 + i * 13;
    ctx.fillStyle = i % 2 ? "#b06a28" : "#2e7d4f";
    rr(ctx, bx, y - 48, 9, 20, 3); ctx.fill(); ink(ctx, 2);
  }
  // pigeon strutting
  const px = x0 + 90 + Math.sin(t * 0.7 + x0) * 26;
  const bob = Math.abs(Math.sin(t * 9)) * 2.4;
  ctx.fillStyle = "#9aa3ad";
  ell(ctx, px, y - 12 + bob * 0.3, 13, 9, -0.25); ctx.fill(); ink(ctx, 2.4);
  ell(ctx, px + 12, y - 20 + bob, 6.5, 6); ctx.fill(); ink(ctx, 2.2);
  ctx.fillStyle = "#5d8fa8";
  ell(ctx, px + 9, y - 16 + bob, 5, 4.4); ctx.fill();
  ctx.fillStyle = "#e4572e";
  ctx.beginPath(); ctx.moveTo(px + 18, y - 20 + bob); ctx.lineTo(px + 25, y - 18 + bob);
  ctx.lineTo(px + 18, y - 16 + bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = INK;
  ell(ctx, px + 13.5, y - 21 + bob, 1.7, 1.7); ctx.fill();
  ctx.strokeStyle = "#c94f30"; ctx.lineWidth = 2.2;
  for (const s of [-4, 4]) {
    ctx.beginPath(); ctx.moveTo(px + s, y - 4); ctx.lineTo(px + s, y); ctx.stroke();
  }
}

function awning(ctx, x0, x1, y, c1, c2, t) {
  const drop = 34, sag = 10;
  const n = Math.max(5, Math.round((x1 - x0) / 34));
  const sw = (x1 - x0) / n;
  // shadow on wall
  ctx.fillStyle = "rgba(60,30,20,0.22)";
  ctx.beginPath();
  ctx.moveTo(x0, y + drop + 8);
  ctx.lineTo(x1, y + drop + 8);
  ctx.lineTo(x1 - 16, y + drop + 58);
  ctx.lineTo(x0 - 16, y + drop + 58);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < n; i++) {
    const x = x0 + i * sw;
    const wave = Math.sin(t * 2.2 + i * 1.3) * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + sw, y);
    ctx.lineTo(x + sw + 7, y + drop + wave);
    ctx.quadraticCurveTo(x + sw / 2 + 4, y + drop + sag + wave, x + 3, y + drop + wave);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? c2 : c1;
    ctx.fill();
    ctx.strokeStyle = "rgba(43,26,18,0.55)"; ctx.lineWidth = 2.2; ctx.stroke();
    // shade fold
    ctx.fillStyle = "rgba(90,40,20,0.13)";
    ctx.fillRect(x + sw * 0.62, y, sw * 0.38, drop - 2);
  }
  ctx.beginPath();
  ctx.moveTo(x0, y); ctx.lineTo(x1, y);
  ctx.lineTo(x1 + 7, y + drop);
  for (let i = n; i >= 0; i--) {
    const x = x0 + i * sw;
    ctx.quadraticCurveTo(x + sw / 2 + 4, y + drop + sag, x + 3, y + drop);
  }
  ctx.closePath(); ink(ctx, 3.4);
  // support rods
  ctx.strokeStyle = "#38302a"; ctx.lineWidth = 4; ctx.lineCap = "round";
  for (const x of [x0 + 8, x1 - 2]) {
    ctx.beginPath(); ctx.moveTo(x, y + drop - 2); ctx.lineTo(x - 4, y + drop + 66); ctx.stroke();
  }
}

function graffiti(ctx) {
  // flat bubble-letter band painted on the brick (abstract, no words)
  const band = (x, y, w, h, colors) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.02);
    const n = colors.length;
    const letter = (bx, bw, bh, dy, fill, shadow) => {
      ctx.beginPath();
      ctx.moveTo(bx + 8, dy - bh / 2);
      ctx.lineTo(bx + bw - 4, dy - bh / 2 + 4);
      ctx.quadraticCurveTo(bx + bw + 7, dy - bh / 2 + 10, bx + bw + 3, dy);
      ctx.quadraticCurveTo(bx + bw + 6, dy + bh / 2 - 8, bx + bw - 8, dy + bh / 2);
      ctx.lineTo(bx + 2, dy + bh / 2 - 3);
      ctx.quadraticCurveTo(bx - 7, dy + bh / 4, bx - 2, dy - 2);
      ctx.quadraticCurveTo(bx - 5, dy - bh / 2 + 6, bx + 8, dy - bh / 2);
      ctx.closePath();
      ctx.fillStyle = fill; ctx.fill();
      if (!shadow) ink(ctx, 3.4);
    };
    for (let i = 0; i < n; i++) {
      const bx = -w / 2 + (w / n) * i;
      letter(bx + 5, w / n + 8, h - (i % 2) * 7, (i % 2) * 5 + 6, "rgba(30,20,36,0.85)", true);
    }
    for (let i = 0; i < n; i++) {
      const bx = -w / 2 + (w / n) * i;
      const bh = h - (i % 2) * 7, dy = (i % 2) * 5;
      letter(bx, w / n + 8, bh, dy, colors[i], false);
      ell(ctx, bx + w / n * 0.56, dy + 1, w / n * 0.12, bh * 0.26, 0.35);
      ctx.fillStyle = "rgba(30,20,36,0.5)"; ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 4; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(bx + 9, dy - bh * 0.3);
      ctx.lineTo(bx + w / n * 0.52, dy - bh * 0.36);
      ctx.stroke();
    }
    // arrow shooting out of the last letter
    ctx.beginPath();
    ctx.moveTo(w / 2 + 2, -4);
    ctx.lineTo(w / 2 + 34, -12);
    ctx.lineTo(w / 2 + 28, -1);
    ctx.lineTo(w / 2 + 40, 3);
    ctx.lineTo(w / 2 + 24, 14);
    ctx.lineTo(w / 2 + 26, 4);
    ctx.lineTo(w / 2 + 2, 9);
    ctx.closePath();
    ctx.fillStyle = colors[n - 1]; ctx.fill(); ink(ctx, 3.2);
    // little crown over the first letter
    ctx.beginPath();
    const cx0 = -w / 2 + 6, cy0 = -h / 2 - 4;
    ctx.moveTo(cx0, cy0);
    ctx.lineTo(cx0 + 3, cy0 - 15); ctx.lineTo(cx0 + 12, cy0 - 6);
    ctx.lineTo(cx0 + 20, cy0 - 17); ctx.lineTo(cx0 + 27, cy0 - 5);
    ctx.lineTo(cx0 + 35, cy0 - 13); ctx.lineTo(cx0 + 36, cy0);
    ctx.closePath();
    ctx.fillStyle = "#ffcf4d"; ctx.fill(); ink(ctx, 2.8);
    ctx.restore();
  };
  band(398, 512, 196, 58, ["#2bb3a3", "#ffcf4d", "#e4577e", "#2bb3a3"]);
  band(838, 520, 176, 54, ["#7b5ea7", "#2bb3a3", "#ffcf4d"]);
  // spray drips
  ctx.strokeStyle = "rgba(43,179,163,0.85)"; ctx.lineWidth = 3.4; ctx.lineCap = "round";
  for (const [x, y, l] of [[330, 544, 24], [462, 542, 17], [790, 550, 20]]) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + l); ctx.stroke();
    ell(ctx, x, y + l + 3, 3, 4); ctx.fillStyle = "rgba(43,179,163,0.85)"; ctx.fill();
  }
  // marker tag scribbles
  ctx.strokeStyle = "rgba(30,24,40,0.85)"; ctx.lineWidth = 3;
  const tag = (x, y, s) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + 18 * s, y - 26 * s, x + 30 * s, y + 8 * s, x + 44 * s, y - 14 * s);
    ctx.bezierCurveTo(x + 56 * s, y - 30 * s, x + 62 * s, y + 6 * s, x + 82 * s, y - 6 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 8 * s, y + 12 * s); ctx.lineTo(x + 74 * s, y + 10 * s); ctx.stroke();
  };
  tag(500, 566, 0.85);
  tag(918, 574, 0.75);
  // torn poster
  ctx.save();
  ctx.translate(952, 442); ctx.rotate(-0.05);
  ctx.fillStyle = "#f3e2c7";
  ctx.beginPath();
  ctx.moveTo(-34, -46); ctx.lineTo(34, -46); ctx.lineTo(34, 30);
  ctx.lineTo(16, 46); ctx.lineTo(2, 32); ctx.lineTo(-18, 46); ctx.lineTo(-34, 34);
  ctx.closePath(); ctx.fill(); ink(ctx, 2.8);
  ell(ctx, 0, -16, 17, 17); ctx.fillStyle = "#e4572e"; ctx.fill(); ink(ctx, 2.6);
  ctx.fillStyle = "#8a6a52";
  for (let i = 0; i < 3; i++) ctx.fillRect(-22, 10 + i * 10, 44 - i * 9, 5);
  ctx.restore();
}

function trashCan(ctx, x, y, tilt = 0) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(tilt);
  const g = ctx.createLinearGradient(-26, 0, 26, 0);
  g.addColorStop(0, "#7d8894"); g.addColorStop(0.4, "#c3ccd4"); g.addColorStop(1, "#6b7681");
  ctx.beginPath();
  ctx.moveTo(-27, -78); ctx.lineTo(27, -78); ctx.lineTo(22, 0); ctx.lineTo(-22, 0);
  ctx.closePath(); ctx.fillStyle = g; ctx.fill(); ink(ctx, 3.4);
  ctx.strokeStyle = "rgba(43,26,18,0.4)"; ctx.lineWidth = 2.4;
  for (const yy of [-58, -38, -18]) {
    ctx.beginPath(); ctx.moveTo(-26 + (yy + 78) * 0.06, yy); ctx.lineTo(26 - (yy + 78) * 0.06, yy); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-14, -72); ctx.lineTo(-11, -8); ctx.stroke();
  // lid ajar with a banana peel
  ctx.save();
  ctx.translate(6, -84); ctx.rotate(-0.16);
  ell(ctx, 0, 0, 30, 9);
  ctx.fillStyle = "#9aa6b1"; ctx.fill(); ink(ctx, 3.2);
  rr(ctx, -8, -11, 16, 7, 3);
  ctx.fillStyle = "#7d8894"; ctx.fill(); ink(ctx, 2.6);
  ctx.restore();
  ctx.strokeStyle = "#f2c531"; ctx.lineWidth = 5; ctx.lineCap = "round";
  for (const a of [-0.9, -0.3, 0.4]) {
    ctx.beginPath(); ctx.moveTo(-16, -82);
    ctx.quadraticCurveTo(-16 + Math.sin(a) * 16, -96, -16 + Math.sin(a) * 24, -88);
    ctx.stroke();
  }
  ctx.restore();
}

function cardboard(ctx, x, y, w, h, rot) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  rr(ctx, -w / 2, -h, w, h, 3);
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, "#c79a63"); g.addColorStop(0.5, "#e0b57e"); g.addColorStop(1, "#b8895a");
  ctx.fillStyle = g; ctx.fill(); ink(ctx, 3.2);
  ctx.strokeStyle = "rgba(120,80,44,0.8)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(0, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-w / 2, -h + 12); ctx.lineTo(w / 2, -h + 12); ctx.stroke();
  ctx.fillStyle = "rgba(243,226,199,0.85)";
  ctx.fillRect(-7, -h, 14, h);
  ctx.strokeStyle = "rgba(43,26,18,0.35)"; ctx.lineWidth = 2;
  ctx.strokeRect(-7, -h, 14, h);
  ctx.restore();
}

function tree(ctx, t) {
  const x = 640;
  // dappled safe shadow
  ell(ctx, x, GROUND + 16, 108, 17);
  ctx.fillStyle = "rgba(46,80,44,0.30)"; ctx.fill();
  const r = rnd(77);
  for (let i = 0; i < 16; i++) {
    ell(ctx, x - 84 + r() * 168, GROUND + 6 + r() * 22, 9 + r() * 14, 3.6);
    ctx.fillStyle = "rgba(255,230,160,0.20)"; ctx.fill();
  }
  // gnarled trunk
  ctx.beginPath();
  ctx.moveTo(x - 24, GROUND + 4);
  ctx.bezierCurveTo(x - 16, GROUND - 90, x - 26, GROUND - 170, x - 12, GROUND - 248);
  ctx.lineTo(x + 16, GROUND - 248);
  ctx.bezierCurveTo(x + 22, GROUND - 160, x + 14, GROUND - 80, x + 26, GROUND + 4);
  ctx.quadraticCurveTo(x, GROUND + 12, x - 24, GROUND + 4);
  ctx.closePath();
  const g = ctx.createLinearGradient(x - 26, 0, x + 26, 0);
  g.addColorStop(0, "#6b4630"); g.addColorStop(0.45, "#96684a"); g.addColorStop(1, "#5d3b28");
  ctx.fillStyle = g; ctx.fill(); ink(ctx, 3.6);
  ctx.strokeStyle = "rgba(50,30,18,0.55)"; ctx.lineWidth = 2.6;
  for (const off of [-12, 0, 12]) {
    ctx.beginPath();
    ctx.moveTo(x + off, GROUND - 6);
    ctx.bezierCurveTo(x + off - 6, GROUND - 90, x + off + 5, GROUND - 170, x + off * 0.6, GROUND - 240);
    ctx.stroke();
  }
  ell(ctx, x - 6, GROUND - 150, 8, 12, 0.3);
  ctx.strokeStyle = "rgba(50,30,18,0.7)"; ctx.lineWidth = 2.6; ctx.stroke();
  // roots
  ctx.fillStyle = "#7a5238";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + s * 14, GROUND - 22);
    ctx.quadraticCurveTo(x + s * 44, GROUND - 8, x + s * 58, GROUND + 4);
    ctx.quadraticCurveTo(x + s * 30, GROUND + 8, x + s * 12, GROUND + 4);
    ctx.closePath(); ctx.fill(); ink(ctx, 2.8);
  }
  // branches into canopy
  ctx.strokeStyle = "#6b4630"; ctx.lineCap = "round";
  for (const [dx, dy, w] of [[-86, -330, 13], [-30, -356, 15], [44, -348, 14], [92, -318, 11]]) {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, GROUND - 238);
    ctx.quadraticCurveTo(x + dx * 0.4, GROUND - 292, x + dx, GROUND + dy + 40);
    ctx.stroke();
  }
  // canopy: layered leaf clusters, gently swaying
  const sway = Math.sin(t * 0.9) * 3;
  const clusters = [
    [-104, -318, 52], [-52, -356, 62], [8, -372, 68], [66, -352, 60], [112, -312, 48],
    [-78, -282, 48], [0, -312, 64], [82, -278, 46], [-24, -268, 44], [40, -262, 40],
  ];
  const greens = ["#3e7d3a", "#4e9a51", "#5fae57", "#35703a", "#6fbc63"];
  clusters.forEach(([dx, dy, rad], i) => {
    ell(ctx, x + dx + sway * (i % 3) * 0.5, GROUND + dy, rad, rad * 0.82);
    ctx.fillStyle = greens[i % greens.length]; ctx.fill();
  });
  clusters.forEach(([dx, dy, rad], i) => {
    ctx.beginPath();
    ctx.ellipse(x + dx + sway * (i % 3) * 0.5, GROUND + dy, rad, rad * 0.82, 0,
      Math.PI * 0.15, Math.PI * 0.95);
    ctx.strokeStyle = "rgba(30,60,30,0.65)"; ctx.lineWidth = 3.2; ctx.stroke();
  });
  // leaf sparkle + oranges
  const r2 = rnd(31);
  for (let i = 0; i < 46; i++) {
    const a = r2() * Math.PI * 2, d = Math.sqrt(r2());
    const lx = x + Math.cos(a) * d * 138 + sway, ly = GROUND - 318 + Math.sin(a) * d * 66;
    ell(ctx, lx, ly, 6 + r2() * 5, 3.6, a);
    ctx.fillStyle = r2() < 0.5 ? "rgba(150,220,120,0.75)" : "rgba(34,84,40,0.55)";
    ctx.fill();
  }
  for (const [dx, dy] of [[-88, -292], [-18, -338], [54, -300], [102, -330], [18, -272]]) {
    ell(ctx, x + dx + sway, GROUND + dy, 8, 8);
    ctx.fillStyle = "#f28c28"; ctx.fill(); ink(ctx, 2.4);
    ell(ctx, x + dx - 2.6 + sway, GROUND + dy - 2.6, 2.6, 2.6);
    ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.fill();
  }
}

function ground(ctx) {
  // sidewalk
  const g = ctx.createLinearGradient(0, GROUND, 0, GROUND + 58);
  g.addColorStop(0, "#cbb69a");
  g.addColorStop(1, "#a8906f");
  ctx.fillStyle = g;
  ctx.fillRect(0, GROUND, WORLD.w, 58);
  ctx.strokeStyle = INK; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(0, GROUND); ctx.lineTo(WORLD.w, GROUND); ctx.stroke();
  // paving slabs in slight perspective
  ctx.strokeStyle = "rgba(90,66,44,0.55)"; ctx.lineWidth = 2.4;
  for (let x = -40; x < WORLD.w + 80; x += 118) {
    ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.lineTo(x - 22, GROUND + 58); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, GROUND + 29); ctx.lineTo(WORLD.w, GROUND + 29); ctx.stroke();
  // cracks + gum spots + litter
  const r = rnd(1234);
  ctx.strokeStyle = "rgba(80,58,40,0.6)"; ctx.lineWidth = 1.8;
  for (let i = 0; i < 9; i++) {
    let cx = r() * WORLD.w, cy = GROUND + 8 + r() * 42;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    for (let s = 0; s < 4; s++) { cx += (r() - 0.3) * 34; cy += (r() - 0.5) * 10; ctx.lineTo(cx, cy); }
    ctx.stroke();
  }
  for (let i = 0; i < 26; i++) {
    ell(ctx, r() * WORLD.w, GROUND + 6 + r() * 48, 3 + r() * 4, 1.8);
    ctx.fillStyle = "rgba(70,52,40,0.35)"; ctx.fill();
  }
  // curb + street
  ctx.fillStyle = "#8d7a5f";
  ctx.fillRect(0, GROUND + 58, WORLD.w, 12);
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, GROUND + 58); ctx.lineTo(WORLD.w, GROUND + 58); ctx.stroke();
  const ag = ctx.createLinearGradient(0, GROUND + 70, 0, WORLD.h);
  ag.addColorStop(0, "#55504e"); ag.addColorStop(1, "#37333a");
  ctx.fillStyle = ag;
  ctx.fillRect(0, GROUND + 70, WORLD.w, WORLD.h - GROUND - 70);
  ctx.fillStyle = "rgba(255,214,110,0.85)";
  for (let x = 30; x < WORLD.w; x += 130) ctx.fillRect(x, GROUND + 92, 62, 7);
  // manhole
  ell(ctx, 470, GROUND + 88, 42, 11);
  ctx.fillStyle = "#45414a"; ctx.fill(); ink(ctx, 2.8);
  ell(ctx, 470, GROUND + 88, 30, 7.4);
  ctx.strokeStyle = "rgba(200,200,210,0.4)"; ctx.lineWidth = 2; ctx.stroke();
  // puddles with sky reflection
  const puddle = (x, y, w) => {
    ell(ctx, x, y, w, w * 0.16);
    const pg = ctx.createLinearGradient(x - w, y, x + w, y);
    pg.addColorStop(0, "rgba(126,200,227,0.75)");
    pg.addColorStop(0.5, "rgba(249,217,118,0.8)");
    pg.addColorStop(1, "rgba(126,200,227,0.75)");
    ctx.fillStyle = pg; ctx.fill();
    ctx.strokeStyle = "rgba(43,26,18,0.5)"; ctx.lineWidth = 2.2; ctx.stroke();
    ell(ctx, x - w * 0.3, y - 1, w * 0.34, w * 0.045);
    ctx.fillStyle = "rgba(255,255,255,0.65)"; ctx.fill();
  };
  puddle(392, GROUND + 40, 58);
  puddle(884, GROUND + 46, 70);
  puddle(1120, GROUND + 84, 52);
}

function homeAndCafe(ctx, t) {
  /* --- left: her front door under a striped awning --- */
  // door recess
  rr(ctx, 66, 356, 128, 256, 8);
  ctx.fillStyle = "#5d4034"; ctx.fill(); ink(ctx, 3.6);
  const dg = ctx.createLinearGradient(74, 364, 186, 364);
  dg.addColorStop(0, "#2e7d7b"); dg.addColorStop(0.5, "#3da39e"); dg.addColorStop(1, "#256664");
  rr(ctx, 76, 366, 108, 246, 6);
  ctx.fillStyle = dg; ctx.fill(); ink(ctx, 3.4);
  // door panels + round window
  for (const [py, ph] of [[452, 62], [528, 66]]) {
    rr(ctx, 90, py, 80, ph, 6);
    ctx.fillStyle = "rgba(0,0,0,0.14)"; ctx.fill();
    ctx.strokeStyle = "rgba(20,50,48,0.8)"; ctx.lineWidth = 3; ctx.stroke();
    rr(ctx, 98, py + 8, 64, ph - 16, 5);
    ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 2.4; ctx.stroke();
  }
  ell(ctx, 130, 408, 27, 27);
  const wg = ctx.createRadialGradient(120, 398, 4, 130, 408, 28);
  wg.addColorStop(0, "#ffe9b0"); wg.addColorStop(1, "#e8a24e");
  ctx.fillStyle = wg; ctx.fill(); ink(ctx, 3.6);
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(103, 408); ctx.lineTo(157, 408);
  ctx.moveTo(130, 381); ctx.lineTo(130, 435);
  ctx.stroke();
  ell(ctx, 168, 492, 7, 7);
  ctx.fillStyle = "#ffcf4d"; ctx.fill(); ink(ctx, 2.8);
  // steps + mat + potted flowers
  ctx.fillStyle = "#b49b78";
  rr(ctx, 52, GROUND - 14, 158, 16, 4); ctx.fill(); ink(ctx, 3);
  rr(ctx, 40, GROUND + 1, 182, 15, 4); ctx.fill(); ink(ctx, 3);
  rr(ctx, 92, GROUND - 13, 78, 9, 4);
  ctx.fillStyle = "#c94f30"; ctx.fill(); ink(ctx, 2.4);
  for (const px of [34, 212]) {
    rr(ctx, px, GROUND - 34, 34, 36, 5);
    ctx.fillStyle = "#c96f4a"; ctx.fill(); ink(ctx, 3);
    ctx.fillStyle = "#4e9a51";
    for (let i = 0; i < 6; i++) {
      ell(ctx, px + 5 + i * 5, GROUND - 40 - (i % 3) * 6, 8, 6, i); ctx.fill();
    }
    for (const [fx, fy, c] of [[8, -52, "#ff7d9c"], [20, -58, "#ffcf4d"], [28, -48, "#ff7d9c"]]) {
      ell(ctx, px + fx, GROUND + fy, 5.4, 5.4);
      ctx.fillStyle = c; ctx.fill(); ink(ctx, 2);
    }
  }
  // wall lamp, warm glow
  const lg = ctx.createRadialGradient(228, 402, 4, 228, 402, 64);
  lg.addColorStop(0, "rgba(255,220,140,0.75)");
  lg.addColorStop(1, "rgba(255,220,140,0)");
  ctx.fillStyle = lg; ctx.fillRect(160, 334, 136, 136);
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(238, 378); ctx.quadraticCurveTo(228, 378, 228, 390); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(214, 402); ctx.lineTo(242, 402); ctx.lineTo(234, 386); ctx.lineTo(222, 386);
  ctx.closePath(); ctx.fillStyle = "#38302a"; ctx.fill(); ink(ctx, 2.8);
  ell(ctx, 228, 406, 8, 9);
  ctx.fillStyle = "#ffe9b0"; ctx.fill(); ink(ctx, 2.6);
  awning(ctx, 26, 252, 318, "#2e8f86", "#fff3d6", t);

  /* --- right: cafe, the goal --- */
  // big warm window with interior
  rr(ctx, 1052, 368, 196, 198, 10);
  ctx.fillStyle = "#6b4630"; ctx.fill(); ink(ctx, 3.8);
  const cg = ctx.createLinearGradient(0, 376, 0, 558);
  cg.addColorStop(0, "#ffdf9e"); cg.addColorStop(1, "#e8913f");
  rr(ctx, 1062, 378, 176, 178, 7);
  ctx.fillStyle = cg; ctx.fill(); ink(ctx, 3.2);
  ctx.save();
  rr(ctx, 1062, 378, 176, 178, 7); ctx.clip();
  // hanging lamps
  for (const lx of [1104, 1150, 1196]) {
    ctx.strokeStyle = "#6b4630"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx, 378); ctx.lineTo(lx, 404); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx - 15, 422); ctx.lineTo(lx + 15, 422); ctx.lineTo(lx + 7, 404); ctx.lineTo(lx - 7, 404);
    ctx.closePath(); ctx.fillStyle = "#c94f30"; ctx.fill(); ink(ctx, 2.6);
    ell(ctx, lx, 426, 6, 6); ctx.fillStyle = "#fff3c4"; ctx.fill();
  }
  // counter + cake dome silhouettes
  ctx.fillStyle = "#8a5a34";
  ctx.fillRect(1062, 500, 176, 56);
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(1062, 500); ctx.lineTo(1238, 500); ctx.stroke();
  ell(ctx, 1112, 492, 30, 17);
  ctx.fillStyle = "rgba(255,250,238,0.75)"; ctx.fill(); ink(ctx, 2.6);
  ctx.fillStyle = "#e4577e";
  rr(ctx, 1092, 488, 40, 12, 4); ctx.fill(); ink(ctx, 2.4);
  for (const bx of [1176, 1196, 1216]) {
    rr(ctx, bx, 462, 11, 38, 4);
    ctx.fillStyle = bx === 1196 ? "#b06a28" : "#2e7d4f"; ctx.fill(); ink(ctx, 2.2);
  }
  // a customer silhouette, calmly sipping, oblivious
  ctx.fillStyle = "#7a4a3a";
  ell(ctx, 1146, 452, 15, 16); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1126, 500); ctx.quadraticCurveTo(1128, 466, 1146, 464);
  ctx.quadraticCurveTo(1164, 466, 1166, 500); ctx.closePath(); ctx.fill();
  rr(ctx, 1160, 458, 14, 11, 3);
  ctx.fillStyle = "#fff7ea"; ctx.fill(); ink(ctx, 2.2);
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(1150, 378); ctx.lineTo(1150, 556); ctx.stroke();
  // cafe steps + crate + menu board (abstract lines, no words)
  ctx.fillStyle = "#b49b78";
  rr(ctx, 1042, GROUND - 12, 216, 14, 4); ctx.fill(); ink(ctx, 3);
  ctx.save();
  ctx.translate(1018, GROUND + 2); ctx.rotate(0.06);
  rr(ctx, -24, -66, 48, 66, 5);
  ctx.fillStyle = "#3c4a42"; ctx.fill(); ink(ctx, 3.2);
  ctx.strokeStyle = "rgba(255,247,234,0.85)"; ctx.lineWidth = 3; ctx.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-15, -50 + i * 13);
    ctx.quadraticCurveTo(-4, -54 + i * 13, 6, -50 + i * 13);
    ctx.quadraticCurveTo(12, -48 + i * 13, 16, -50 + i * 13);
    ctx.stroke();
  }
  ctx.restore();
  awning(ctx, 1030, 1272, 322, "#e4572e", "#fff3d6", t + 2);
  // hanging cup sign
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(1044, 300); ctx.lineTo(1044, 272); ctx.lineTo(1012, 272); ctx.stroke();
  ell(ctx, 1044, 330, 27, 27);
  ctx.fillStyle = "#fff7ea"; ctx.fill(); ink(ctx, 3.6);
  rr(ctx, 1032, 320, 22, 16, 4);
  ctx.fillStyle = "#e4572e"; ctx.fill(); ink(ctx, 2.8);
  ctx.beginPath(); ctx.arc(1058, 328, 6, -1.2, 1.2);
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = "rgba(138,106,82,0.9)"; ctx.lineWidth = 2.6;
  for (const sx of [1039, 1048]) {
    ctx.beginPath();
    ctx.moveTo(sx, 314);
    ctx.quadraticCurveTo(sx - 3, 308, sx, 302);
    ctx.stroke();
  }
}

function buildings(ctx, t) {
  // three facade tints: home / middle brick / cafe
  brickWall(ctx, 0, 268, 84, GROUND, "#a9714f", 11);
  brickWall(ctx, 268, 1028, 84, GROUND, "#9a5a44", 23);
  brickWall(ctx, 1028, WORLD.w, 84, GROUND, "#b07a52", 37);
  // cornice line
  ctx.fillStyle = "#e8dcc8";
  ctx.fillRect(0, 78, WORLD.w, 12);
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 90); ctx.lineTo(WORLD.w, 90); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 78); ctx.lineTo(WORLD.w, 78); ctx.stroke();
  // drainpipes
  for (const px of [262, 1022]) {
    ctx.fillStyle = "#5d6a72";
    ctx.fillRect(px, 90, 13, GROUND - 90);
    ctx.strokeStyle = "rgba(43,26,18,0.6)"; ctx.lineWidth = 2.4;
    ctx.strokeRect(px, 90, 13, GROUND - 90);
    for (let y = 150; y < GROUND; y += 120) ctx.fillRect(px - 2, y, 17, 7);
  }
  // upper windows (above the fire escapes)
  windowUnit(ctx, 52, 116, 74, 104, { curtain: "#f7c8d8", plant: true });
  windowUnit(ctx, 164, 116, 74, 104, { curtain: "#bfe3ee", cat: true });
  windowUnit(ctx, 330, 108, 76, 108, { curtain: "#f3e2c7" });
  windowUnit(ctx, 472, 108, 76, 108, { curtain: "#c8e6c9", lit: true });
  windowUnit(ctx, 610, 108, 76, 108, { curtain: "#f7c8d8", broken: true });
  windowUnit(ctx, 748, 108, 76, 108, { curtain: "#ffe0b2" });
  windowUnit(ctx, 890, 108, 76, 108, { curtain: "#d1c4e9", plant: true });
  windowUnit(ctx, 1090, 116, 80, 104, { curtain: "#ffecb3", lit: true });
  windowUnit(ctx, 1196, 116, 62, 104, { curtain: "#bfe3ee" });
  // mid windows behind / beside fire escapes
  windowUnit(ctx, 330, 300, 76, 104, { curtain: "#d1c4e9" });
  windowUnit(ctx, 472, 300, 76, 104, { curtain: "#f7c8d8", lit: true });
  windowUnit(ctx, 748, 300, 76, 104, { curtain: "#c8e6c9" });
  windowUnit(ctx, 890, 300, 76, 104, { curtain: "#f3e2c7", broken: true });
  windowUnit(ctx, 52, 250, 60, 74, { curtain: "#ffe0b2" });
  // laundry line between mid windows, swaying
  ctx.strokeStyle = "rgba(43,26,18,0.8)"; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(548, 292);
  ctx.quadraticCurveTo(648, 312, 748, 292);
  ctx.stroke();
  const laundry = [["#ff7d9c", 576], ["#fff7ea", 616], ["#7ec8e3", 656], ["#ffcf4d", 694]];
  laundry.forEach(([c, lx], i) => {
    const ly = 300 + Math.sin((lx - 548) / 200 * Math.PI) * 10;
    const sway = Math.sin(t * 1.8 + i * 1.4) * 4;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + 30, ly + 2);
    ctx.quadraticCurveTo(lx + 30 + sway, ly + 30, lx + 15 + sway, ly + 34);
    ctx.quadraticCurveTo(lx + sway, ly + 30, lx, ly);
    ctx.closePath();
    ctx.fillStyle = c; ctx.fill(); ink(ctx, 2.6);
  });
  // air-conditioner boxes
  for (const [ax, ay] of [[420, 238], [838, 238]]) {
    rr(ctx, ax, ay, 52, 38, 4);
    ctx.fillStyle = "#c3ccd4"; ctx.fill(); ink(ctx, 3);
    ctx.strokeStyle = "rgba(43,26,18,0.5)"; ctx.lineWidth = 2.2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(ax + 6, ay + 8 + i * 8); ctx.lineTo(ax + 46, ay + 8 + i * 8); ctx.stroke();
    }
    ell(ctx, ax + 26, ay + 19, 11, 11); ctx.stroke();
  }
  graffiti(ctx);
  // fire escapes over both danger zones: bottles come from here
  fireEscape(ctx, 296, 566, 232, t);
  fireEscape(ctx, 716, 1006, 232, t + 3);
  // ladder down from the right platform
  ctx.strokeStyle = "#38302a"; ctx.lineWidth = 4; ctx.lineCap = "round";
  for (const lx of [976, 1000]) {
    ctx.beginPath(); ctx.moveTo(lx, 232); ctx.lineTo(lx, 356); ctx.stroke();
  }
  ctx.lineWidth = 3.2;
  for (let y = 248; y < 356; y += 18) {
    ctx.beginPath(); ctx.moveTo(976, y); ctx.lineTo(1000, y); ctx.stroke();
  }
}

/* ---------------- bottle ---------------- */

export function drawBottle(ctx, b, t) {
  const prog = Math.max(0, Math.min(1, (b.y - 188) / (GROUND - 188)));
  // telegraph shadow on the ground: grows and darkens as it falls
  ell(ctx, b.x, GROUND + 12, 9 + prog * 17, 3 + prog * 4.6);
  ctx.fillStyle = `rgba(40,22,16,${0.14 + prog * 0.34})`;
  ctx.fill();
  if (prog > 0.55) {
    ell(ctx, b.x, GROUND + 12, 5 + prog * 8, 2 + prog * 2.4);
    ctx.fillStyle = `rgba(40,22,16,${(prog - 0.55) * 0.7})`;
    ctx.fill();
  }
  ctx.save();
  ctx.translate(b.x, b.y);
  // motion streaks
  if (b.vy > 420) {
    ctx.strokeStyle = "rgba(255,250,238,0.65)";
    ctx.lineWidth = 3; ctx.lineCap = "round";
    for (const off of [-11, 0, 11]) {
      ctx.beginPath();
      ctx.moveTo(off, -34);
      ctx.lineTo(off, -34 - b.vy * 0.045);
      ctx.stroke();
    }
  }
  ctx.rotate(b.rot);
  const green = b.kind === "green";
  const g = ctx.createLinearGradient(-9, 0, 9, 0);
  if (green) { g.addColorStop(0, "#1d5c38"); g.addColorStop(0.35, "#3fae6a"); g.addColorStop(0.62, "#2e7d4f"); g.addColorStop(1, "#17452a"); }
  else { g.addColorStop(0, "#7a4416"); g.addColorStop(0.35, "#d98a34"); g.addColorStop(0.62, "#b06a28"); g.addColorStop(1, "#5f340f"); }
  // body: cap, neck, shoulder, barrel, base
  ctx.beginPath();
  ctx.moveTo(-4.5, -26);
  ctx.lineTo(4.5, -26);
  ctx.lineTo(5.5, -12);
  ctx.bezierCurveTo(6, -4, 9.5, 0, 9.5, 8);
  ctx.lineTo(9.5, 23);
  ctx.quadraticCurveTo(9.5, 28, 4, 28);
  ctx.lineTo(-4, 28);
  ctx.quadraticCurveTo(-9.5, 28, -9.5, 23);
  ctx.lineTo(-9.5, 8);
  ctx.bezierCurveTo(-9.5, 0, -6, -4, -5.5, -12);
  ctx.closePath();
  ctx.fillStyle = g; ctx.fill(); ink(ctx, 3);
  // foam in the neck
  ctx.fillStyle = "rgba(255,248,225,0.92)";
  ell(ctx, 0, -17, 4.2, 6.5); ctx.fill();
  ell(ctx, -1.6, -23, 2.4, 2.6); ctx.fill();
  ell(ctx, 2, -20, 1.9, 2.1); ctx.fill();
  // label
  rr(ctx, -9.5, 6, 19, 15, 2.5);
  ctx.fillStyle = "#fff3d6"; ctx.fill();
  ctx.strokeStyle = "rgba(43,26,18,0.75)"; ctx.lineWidth = 2; ctx.stroke();
  ell(ctx, 0, 13.5, 4.6, 4.6);
  ctx.fillStyle = green ? "#e4572e" : "#2e7d4f"; ctx.fill(); ink(ctx, 1.8);
  ctx.fillStyle = "rgba(138,106,82,0.9)";
  ctx.fillRect(-6.5, 8.6, 13, 2.2);
  // glass highlight + glint
  ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-5.6, -8); ctx.quadraticCurveTo(-7, 6, -6.2, 20); ctx.stroke();
  const glint = 0.5 + 0.5 * Math.sin(t * 14 + b.id * 2.3);
  if (glint > 0.72) {
    ctx.strokeStyle = `rgba(255,255,255,${glint})`; ctx.lineWidth = 2.2;
    const gx = 4.5, gy = -14;
    ctx.beginPath();
    ctx.moveTo(gx - 6, gy); ctx.lineTo(gx + 6, gy);
    ctx.moveTo(gx, gy - 6); ctx.lineTo(gx, gy + 6);
    ctx.stroke();
  }
  // cap
  rr(ctx, -6, -32, 12, 7.5, 2.4);
  ctx.fillStyle = "#ffcf4d"; ctx.fill(); ink(ctx, 2.6);
  ctx.strokeStyle = "rgba(43,26,18,0.55)"; ctx.lineWidth = 1.6;
  for (const cx of [-3, 0, 3]) {
    ctx.beginPath(); ctx.moveTo(cx, -31.4); ctx.lineTo(cx, -25.4); ctx.stroke();
  }
  ctx.restore();
}

function drawToss(ctx, toss) {
  // Grumpy neighbour leans over the fire-escape rail, arm just thrown.
  const a = toss.age;
  const rise = Math.min(1, a / 0.12);
  const sink = a > 0.55 ? Math.min(1, (a - 0.55) / 0.3) : 0;
  const lift = (rise - sink) * 30;
  if (lift <= 0.5) return;
  const x = toss.x, railY = 180;
  ctx.save();
  ctx.translate(x, railY - lift);
  // torso / shirt
  ctx.beginPath();
  ctx.moveTo(-24, 54);
  ctx.quadraticCurveTo(-26, 16, -8, 8);
  ctx.lineTo(20, 8);
  ctx.quadraticCurveTo(32, 20, 30, 54);
  ctx.closePath();
  ctx.fillStyle = "#7b5ea7"; ctx.fill(); ink(ctx, 3.2);
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.fillRect(-24, 30, 54, 7);
  // throwing arm, follow-through swing
  const swing = Math.min(1, a / 0.22);
  const handX = 26 + swing * 30, handY = 14 - Math.sin(swing * Math.PI) * 30 + swing * 20;
  limb(ctx, 18, 16, handX, handY, 9.5, 7.5, "#f2b98c", "rgba(255,227,200,0.8)");
  ell(ctx, handX, handY, 8.5, 8);
  ctx.fillStyle = "#f7c79b"; ctx.fill(); ink(ctx, 2.8);
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(handX + 4, handY - 4 + i * 4);
    ctx.lineTo(handX + 10, handY - 5 + i * 4.4);
    ctx.stroke();
  }
  // head: bald, big nose, angry brows, cap
  ell(ctx, 0, -14, 21, 22);
  const hg = ctx.createRadialGradient(-7, -24, 4, 0, -14, 26);
  hg.addColorStop(0, "#ffe3c8"); hg.addColorStop(1, "#eda878");
  ctx.fillStyle = hg; ctx.fill(); ink(ctx, 3.4);
  ell(ctx, 19, -8, 7, 5.4); // nose
  ctx.fillStyle = "#f2b98c"; ctx.fill(); ink(ctx, 2.6);
  ell(ctx, -20, -12, 5.4, 7);
  ctx.fillStyle = "#f2b98c"; ctx.fill(); ink(ctx, 2.4);
  // eyes glancing down at the street
  for (const ex of [2, 14]) {
    ell(ctx, ex, -16, 4.6, 5.4);
    ctx.fillStyle = "#fff"; ctx.fill(); ink(ctx, 2.2);
    ell(ctx, ex + 1, -13.4, 2.1, 2.1);
    ctx.fillStyle = INK; ctx.fill();
  }
  ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-4, -26); ctx.lineTo(6, -21); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(20, -25); ctx.lineTo(11, -20.6); ctx.stroke();
  // grumpy mouth + stubble
  ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.arc(9, 6, 7, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  ctx.fillStyle = "rgba(70,50,44,0.4)";
  const r = rnd(5);
  for (let i = 0; i < 22; i++) {
    ell(ctx, -12 + r() * 30, -2 + r() * 12, 1.1, 1.1); ctx.fill();
  }
  // flat cap
  ctx.beginPath();
  ctx.ellipse(-1, -32, 23, 10, -0.06, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = "#4a6741"; ctx.fill(); ink(ctx, 3);
  ell(ctx, 20, -31, 12, 4, 0.1);
  ctx.fillStyle = "#3c5636"; ctx.fill(); ink(ctx, 2.6);
  ctx.restore();
}

/* ---------------- Xiaobai ---------------- */

const SKIN = "#ffd9b8";
const SKIN_FAR = "#eda878";
const SKIN_HI = "rgba(255,240,220,0.85)";

function foot(ctx, x, y, angle, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // bare foot: heel, arch, toes
  ctx.beginPath();
  ctx.moveTo(-9, -7);
  ctx.quadraticCurveTo(-11, 0, -7, 1.6);
  ctx.quadraticCurveTo(2, 3.4, 12, 2.2);
  ctx.quadraticCurveTo(18.4, 1.4, 18.8, -1.6);
  ctx.quadraticCurveTo(18.9, -4.6, 14.6, -5.4);
  ctx.quadraticCurveTo(6, -7.6, -2, -8.6);
  ctx.quadraticCurveTo(-7, -9.4, -9, -7);
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ink(ctx, 3);
  // toes
  ctx.strokeStyle = "rgba(160,90,60,0.85)"; ctx.lineWidth = 2;
  for (const [tx, ty] of [[13.8, -4.6], [16.4, -3.4]]) {
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + 1.6, ty + 2.6, tx - 0.4, ty + 5);
    ctx.stroke();
  }
  ell(ctx, 17, -1.8, 2.1, 1.6);
  ctx.fillStyle = "rgba(255,190,200,0.9)"; ctx.fill();
  ctx.restore();
}

function hand(ctx, x, y, angle, fill, open = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ell(ctx, 0, 0, 8.6, 7.6);
  ctx.fillStyle = fill; ctx.fill(); ink(ctx, 2.9);
  ctx.strokeStyle = "rgba(160,90,60,0.9)"; ctx.lineWidth = 2; ctx.lineCap = "round";
  if (open) {
    for (let i = 0; i < 4; i++) {
      const a = -0.9 + i * 0.52;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
      ctx.lineTo(Math.cos(a) * 13.5, Math.sin(a) * 13.5);
      ctx.stroke();
    }
  } else {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(3.4, -3.4 + i * 3.6, 3.1, -1.1, 1.5);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawXiaobai(ctx, g, view) {
  const p = g.player;
  const t = view.t;
  const speed = Math.abs(p.vx);
  const speedFrac = Math.min(1, speed / 362);
  const running = g.phase === "playing" && speed > 40;
  const input = view.input || { left: false, right: false };
  const skidding = g.phase === "playing" && speed > 150 &&
    ((input.left && p.vx > 0) || (input.right && p.vx < 0) ||
     (!input.left && !input.right && speed > 270));

  // nearest falling bottle drives gaze + nerves
  let threat = null, threatD = 1e9;
  for (const b of g.bottles) {
    const d = Math.abs(b.x - p.x) + Math.max(0, b.y - (GROUND - 212)) * 0.4;
    if (b.y < GROUND - 60 && d < threatD) { threatD = d; threat = b; }
  }
  const scared = threat && Math.abs(threat.x - p.x) < 150;

  /* pose */
  let hipY = -98, lean = 0.04, bodyRot = 0, jumpY = 0;
  let squashX = 1, squashY = 1;
  let footNear = { x: 19, y: 0, a: 0 }, footFar = { x: -17, y: 0, a: 0 };
  let handNear = { x: 25, y: -88 }, handFar = { x: 18, y: -82 };
  let expr = "nervous", headTilt = -0.1, openHands = false;
  let gaze = { x: 0.5, y: -0.8 };
  if (threat) {
    gaze = {
      x: Math.max(-1, Math.min(1, (threat.x - p.x) / 160)) * p.dir,
      y: -1,
    };
  }

  if (g.phase === "ready" || (g.phase === "playing" && !running)) {
    // idle: weight shift, breathing, clasped hands, nervous look up
    const sway = Math.sin(t * 1.7) * 3.2;
    hipY = -101 + Math.sin(t * 2.3) * 1.6;
    lean = 0.03 + Math.sin(t * 1.7) * 0.02;
    footNear = { x: 19 + sway * 0.4, y: 0, a: Math.max(0, Math.sin(t * 3.4)) * -0.28 };
    footFar = { x: -17 + sway * 0.4, y: 0, a: 0 };
    handNear = { x: 25, y: -88 + Math.sin(t * 2.3) * 1.6 };
    handFar = { x: 18, y: -82 + Math.sin(t * 2.3) * 1.6 };
    headTilt = -0.16 + Math.sin(t * 0.9) * 0.05;
    expr = scared ? "gasp" : "nervous";
    if (g.phase === "ready") gaze = { x: 0.55, y: -0.85 };
  } else if (g.phase === "playing" && running) {
    const ph = p.runPhase;
    hipY = -102 + Math.sin(ph * 2 + 0.8) * 4.4;
    lean = 0.10 + speedFrac * 0.17;
    const legPose = (phase) => {
      const fx = Math.sin(phase) * (34 + speedFrac * 26);
      const lift = Math.max(0, Math.cos(phase)) * (16 + speedFrac * 26);
      const groundPush = Math.max(0, -Math.cos(phase));
      return { x: fx, y: -lift, a: -lift * 0.012 + groundPush * 0.5 * speedFrac - 0.08 };
    };
    footNear = legPose(ph);
    footFar = legPose(ph + Math.PI);
    const armSwing = 30 + speedFrac * 18;
    handNear = { x: Math.sin(ph + Math.PI) * armSwing + 10, y: -94 + Math.cos(ph) * 6 };
    handFar = { x: Math.sin(ph) * armSwing + 4, y: -90 - Math.cos(ph) * 6 };
    headTilt = 0.06;
    expr = scared ? "gasp" : "determined";
    gaze = threat ? gaze : { x: 0.9, y: -0.25 };
    if (skidding) {
      lean = -0.20;
      hipY = -94;
      footNear = { x: 38, y: 0, a: -0.35 };
      footFar = { x: -26, y: -3, a: 0.25 };
      handNear = { x: -36, y: -146 + Math.sin(t * 26) * 7 };
      handFar = { x: 42, y: -152 + Math.cos(t * 26) * 7 };
      expr = "gasp";
      openHands = true;
      headTilt = -0.14;
    }
    const stretch = Math.sin(ph * 2 + 0.8) * 0.03 * speedFrac;
    squashY = 1 + stretch;
    squashX = 1 - stretch * 0.7;
  } else if (g.phase === "hit") {
    const ft = g.phaseTime;
    const fall = Math.min(1, Math.max(0, (ft - 0.14) / 0.42));
    const ease = 1 - Math.pow(1 - fall, 3);
    bodyRot = -1.26 * ease;
    if (ft > 0.56 && ft < 0.85) bodyRot += Math.sin((ft - 0.56) / 0.29 * Math.PI) * 0.07;
    if (ft < 0.2) { squashY = 0.84; squashX = 1.13; }
    hipY = -96;
    lean = -0.08;
    footNear = { x: 30, y: -8, a: 0.7 };
    footFar = { x: -4, y: -30, a: 1.1 };
    handNear = { x: 44, y: -96 };
    handFar = { x: -38, y: -128 };
    expr = "dizzy";
    headTilt = 0.22;
    openHands = true;
  } else if (g.phase === "win") {
    const wt = g.phaseTime;
    jumpY = -Math.abs(Math.sin(wt * 6.4)) * 48;
    const air = Math.abs(Math.sin(wt * 6.4));
    squashY = 1 + (air - 0.5) * 0.07;
    squashX = 1 - (air - 0.5) * 0.05;
    hipY = -98;
    lean = 0.02;
    footNear = { x: 20, y: -16 - air * 14, a: 0.55 };
    footFar = { x: -16, y: -10 - (1 - air) * 16, a: 0.4 };
    handNear = { x: 40, y: -198 + Math.sin(wt * 12.8) * 5 };
    handFar = { x: -36, y: -194 + Math.cos(wt * 12.8) * 5 };
    expr = "happy";
    headTilt = -0.08;
    openHands = true;
    gaze = { x: 0, y: 0 };
  }

  /* contact shadow (world space, before body transform) */
  const airH = -jumpY + (g.phase === "hit" ? 0 : 0);
  ell(ctx, p.x, GROUND + 13, 52 - airH * 0.35, 9.5 - airH * 0.07);
  ctx.fillStyle = `rgba(50,28,18,${0.34 - airH * 0.003})`;
  ctx.fill();
  ell(ctx, p.x + 26, GROUND + 15, 66 - airH * 0.3, 7);
  ctx.fillStyle = "rgba(50,28,18,0.16)";
  ctx.fill();

  ctx.save();
  ctx.translate(p.x, GROUND + jumpY);
  ctx.rotate(bodyRot * p.dir);
  ctx.scale(p.dir * squashX, squashY);

  const hip = { x: 0, y: hipY };
  const rot = (pt, a) => ({
    x: hip.x + (pt.x - hip.x) * Math.cos(a) - (pt.y - hip.y) * Math.sin(a),
    y: hip.y + (pt.x - hip.x) * Math.sin(a) + (pt.y - hip.y) * Math.cos(a),
  });
  const shoulderC = rot({ x: 4, y: hipY - 50 }, lean);
  const neck = rot({ x: 6, y: hipY - 60 }, lean);
  const headC = rot({ x: 12, y: hipY - 86 }, lean);
  const waist = rot({ x: 2, y: hipY - 16 }, lean);
  const shoulderNear = { x: shoulderC.x + 10, y: shoulderC.y + 4 };
  const shoulderFar = { x: shoulderC.x - 10, y: shoulderC.y + 6 };
  const hipNear = { x: 6, y: hipY + 3 };
  const hipFar = { x: -7, y: hipY + 3 };

  const hairTrail = -p.vx * 0.095 * p.dir;
  const hairBounce = Math.sin(t * (running ? 11 : 2.4)) * (running ? 5 : 2);

  /* back hair mass, flowing behind her */
  ctx.beginPath();
  const hx = headC.x, hy = headC.y;
  ctx.moveTo(hx + 16, hy - 26);
  ctx.bezierCurveTo(hx - 24, hy - 40, hx - 42, hy - 8, hx - 39, hy + 30);
  ctx.bezierCurveTo(hx - 48 + hairTrail, hy + 64, hx - 38 + hairTrail * 1.4, hy + 96 + hairBounce,
    hx - 20 + hairTrail * 1.5, hy + 116 + hairBounce);
  ctx.quadraticCurveTo(hx - 10 + hairTrail, hy + 98, hx - 5 + hairTrail * 0.7, hy + 112 + hairBounce * 0.7);
  ctx.quadraticCurveTo(hx + 2, hy + 80, hx + 4, hy + 58);
  ctx.bezierCurveTo(hx + 8, hy + 30, hx + 22, hy + 6, hx + 24, hy - 12);
  ctx.quadraticCurveTo(hx + 24, hy - 24, hx + 16, hy - 26);
  ctx.closePath();
  const hairG = ctx.createLinearGradient(hx - 36, hy - 36, hx + 24, hy + 100);
  hairG.addColorStop(0, "#5d3a28");
  hairG.addColorStop(0.45, "#3a241c");
  hairG.addColorStop(1, "#2a1812");
  ctx.fillStyle = hairG; ctx.fill(); ink(ctx, 3.6);
  // hair strands + sheen
  ctx.strokeStyle = "rgba(154,106,74,0.85)"; ctx.lineCap = "round";
  for (let i = 0; i < 5; i++) {
    ctx.lineWidth = 2.6 - i * 0.25;
    ctx.beginPath();
    ctx.moveTo(hx - 8 - i * 5, hy - 30 + i * 3);
    ctx.bezierCurveTo(
      hx - 26 - i * 2, hy + 6, hx - 24 + hairTrail + i * 2, hy + 52,
      hx - 15 + hairTrail * 1.4 + i * 3, hy + 94 + hairBounce - i * 5
    );
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(255,214,170,0.5)"; ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(hx - 18, hy - 28);
  ctx.quadraticCurveTo(hx - 30, hy + 2, hx - 26 + hairTrail * 0.6, hy + 40);
  ctx.stroke();

  /* far arm + far leg (slightly deeper skin) */
  {
    const elbow = ik(shoulderFar.x, shoulderFar.y, handFar.x, handFar.y, 40, 38, 1);
    joint(ctx, elbow.x, elbow.y, 7.6, SKIN_FAR);
    joint(ctx, shoulderFar.x, shoulderFar.y, 9.4, SKIN_FAR);
    limb(ctx, shoulderFar.x, shoulderFar.y, elbow.x, elbow.y, 8.6, 7, SKIN_FAR, "rgba(255,220,190,0.55)");
    limb(ctx, elbow.x, elbow.y, handFar.x, handFar.y, 6.8, 5.4, SKIN_FAR, "rgba(255,220,190,0.55)");
    hand(ctx, handFar.x, handFar.y, 0.4, SKIN_FAR, openHands);
    const fsx = shoulderFar.x + (elbow.x - shoulderFar.x) * 0.36;
    const fsy = shoulderFar.y + (elbow.y - shoulderFar.y) * 0.36;
    limb(ctx, shoulderFar.x - 1, shoulderFar.y - 2, fsx, fsy, 10.4, 8.8, "#eef2f8", "rgba(190,210,235,0.65)");
  }
  {
    const knee = ik(hipFar.x, hipFar.y, footFar.x, footFar.y - 6, 52, 55, 1);
    joint(ctx, knee.x, knee.y, 10.6, SKIN_FAR);
    limb(ctx, hipFar.x, hipFar.y, knee.x, knee.y, 13.6, 9.8, SKIN_FAR, "rgba(255,220,190,0.5)");
    limb(ctx, knee.x, knee.y, footFar.x, footFar.y - 6, 9.4, 6, SKIN_FAR, "rgba(255,220,190,0.5)");
    foot(ctx, footFar.x, footFar.y, footFar.a, SKIN_FAR);
  }

  /* dress: torso + fluttering skirt */
  const flutter = running ? speedFrac : 0.25;
  const hemY = hipY + 40;
  const hemPts = [];
  const hemN = 7;
  for (let i = 0; i <= hemN; i++) {
    const f = i / hemN;
    const ex = -35 + f * 80 - (running ? speedFrac * 13 * (1 - f) : 0);
    const wave = Math.sin(t * (running ? 15 : 3.2) + f * 6.5) * (2.4 + flutter * 5.5);
    hemPts.push({ x: hip.x + ex, y: hemY + wave + Math.sin(f * Math.PI) * 3 });
  }
  ctx.beginPath();
  ctx.moveTo(shoulderFar.x - 3, shoulderFar.y - 2);
  ctx.quadraticCurveTo(shoulderC.x + 2, shoulderC.y - 9, shoulderNear.x + 5, shoulderNear.y - 1);
  ctx.bezierCurveTo(shoulderNear.x + 9, waist.y - 16, waist.x + 17, waist.y - 2, waist.x + 19, waist.y + 6);
  ctx.lineTo(hemPts[hemN].x, hemPts[hemN].y);
  for (let i = hemN; i > 0; i--) {
    const a = hemPts[i], b = hemPts[i - 1];
    ctx.quadraticCurveTo((a.x + b.x) / 2, Math.max(a.y, b.y) + 5.5, b.x, b.y);
  }
  ctx.bezierCurveTo(waist.x - 20, waist.y + 4, waist.x - 18, waist.y - 14, shoulderFar.x - 6, shoulderFar.y + 12);
  ctx.closePath();
  const dressG = ctx.createLinearGradient(-38, 0, 42, 0);
  dressG.addColorStop(0, "#cfdff0");
  dressG.addColorStop(0.38, "#ffffff");
  dressG.addColorStop(0.72, "#fdf6ec");
  dressG.addColorStop(1, "#e3d5c2");
  ctx.fillStyle = dressG; ctx.fill(); ink(ctx, 3.6);
  // skirt folds
  ctx.strokeStyle = "rgba(140,165,195,0.75)"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  for (let i = 1; i < hemN; i++) {
    const hp = hemPts[i];
    ctx.beginPath();
    ctx.moveTo(waist.x - 12 + i * 4.4, waist.y + 7);
    ctx.quadraticCurveTo((waist.x + hp.x) / 2, (waist.y + hp.y) / 2, hp.x, hp.y - 3);
    ctx.stroke();
  }
  // torso shading + neckline
  ctx.fillStyle = "rgba(160,185,215,0.20)";
  ctx.beginPath();
  ctx.moveTo(shoulderFar.x - 3, shoulderFar.y - 2);
  ctx.bezierCurveTo(waist.x - 18, waist.y - 14, waist.x - 20, waist.y + 4, hemPts[0].x, hemPts[0].y);
  ctx.lineTo(hemPts[1].x, hemPts[1].y);
  ctx.bezierCurveTo(waist.x - 8, waist.y, waist.x - 6, shoulderC.y + 8, shoulderC.x - 8, shoulderC.y - 4);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(neck.x - 9, neck.y + 2);
  ctx.quadraticCurveTo(neck.x + 3, neck.y + 12, neck.x + 13, neck.y + 1);
  ctx.quadraticCurveTo(neck.x + 3, neck.y + 7, neck.x - 9, neck.y + 2);
  ctx.closePath();
  ctx.fillStyle = "#f2e7d8"; ctx.fill();
  ctx.strokeStyle = "rgba(43,26,18,0.65)"; ctx.lineWidth = 2.4; ctx.stroke();
  // coral sash + bow at the back
  ctx.beginPath();
  ctx.moveTo(waist.x - 18, waist.y - 3);
  ctx.quadraticCurveTo(waist.x, waist.y + 3, waist.x + 19, waist.y - 3);
  ctx.lineTo(waist.x + 19, waist.y + 6);
  ctx.quadraticCurveTo(waist.x, waist.y + 12, waist.x - 18, waist.y + 6);
  ctx.closePath();
  ctx.fillStyle = "#ff7d6b"; ctx.fill(); ink(ctx, 2.8);
  ctx.fillStyle = "#ff9582";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(waist.x - 17, waist.y + 2);
    ctx.quadraticCurveTo(waist.x - 17 + s * 4 - 12, waist.y - 8 + s * 3, waist.x - 30, waist.y + s * 7);
    ctx.quadraticCurveTo(waist.x - 26, waist.y + 8, waist.x - 17, waist.y + 6);
    ctx.closePath(); ctx.fill(); ink(ctx, 2.4);
  }

  /* near leg */
  {
    const knee = ik(hipNear.x, hipNear.y, footNear.x, footNear.y - 6, 52, 55, 1);
    joint(ctx, knee.x, knee.y, 11.4, SKIN);
    limb(ctx, hipNear.x, hipNear.y, knee.x, knee.y, 14.6, 10.4, SKIN, SKIN_HI);
    ell(ctx, knee.x + 4, knee.y + 1, 3.6, 4.6);
    ctx.fillStyle = "rgba(255,170,150,0.35)"; ctx.fill();
    limb(ctx, knee.x, knee.y, footNear.x, footNear.y - 6, 10, 6.2, SKIN, SKIN_HI);
    foot(ctx, footNear.x, footNear.y, footNear.a, SKIN);
  }

  /* neck + head */
  limb(ctx, neck.x, neck.y + 8, headC.x - 2, headC.y + 22, 8.5, 8, SKIN, SKIN_HI);
  ctx.save();
  ctx.translate(headC.x, headC.y);
  ctx.rotate(headTilt);
  // face
  ell(ctx, 0, 0, 29, 32);
  const faceG = ctx.createRadialGradient(-9, -13, 6, 2, 2, 40);
  faceG.addColorStop(0, "#fff0dc");
  faceG.addColorStop(0.55, SKIN);
  faceG.addColorStop(1, "#f0af82");
  ctx.fillStyle = faceG; ctx.fill(); ink(ctx, 3.6);
  // ear
  ell(ctx, -24, 4, 6.4, 8.6);
  ctx.fillStyle = SKIN; ctx.fill(); ink(ctx, 2.8);
  ctx.strokeStyle = "rgba(170,100,70,0.9)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(-24, 4, 3.4, -1.2, 1.4); ctx.stroke();
  // blush
  ell(ctx, 19, 11, 7.6, 4.6);
  ctx.fillStyle = "rgba(255,140,150,0.5)"; ctx.fill();
  ell(ctx, -13, 12, 6, 4);
  ctx.fillStyle = "rgba(255,140,150,0.38)"; ctx.fill();

  const eye = (ex, ey, rx, ry) => {
    if (expr === "happy") {
      ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(ex, ey + 2, rx + 1.4, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      return;
    }
    if (expr === "dizzy") {
      ctx.strokeStyle = INK; ctx.lineWidth = 3.8; ctx.lineCap = "round";
      const s = rx + 1.6;
      ctx.beginPath();
      ctx.moveTo(ex - s, ey - s); ctx.lineTo(ex + s, ey + s);
      ctx.moveTo(ex + s, ey - s); ctx.lineTo(ex - s, ey + s);
      ctx.stroke();
      return;
    }
    ell(ctx, ex, ey, rx, ry);
    ctx.fillStyle = "#fff"; ctx.fill();
    ctx.strokeStyle = "rgba(43,26,18,0.85)"; ctx.lineWidth = 2.4; ctx.stroke();
    const ix = ex + gaze.x * rx * 0.42, iy = ey + gaze.y * ry * 0.4;
    ell(ctx, ix, iy, rx * 0.62, ry * 0.66);
    const irisG = ctx.createRadialGradient(ix - 2, iy - 3, 1, ix, iy, rx * 0.8);
    irisG.addColorStop(0, "#8a5a34"); irisG.addColorStop(0.6, "#4a2c1a"); irisG.addColorStop(1, "#241209");
    ctx.fillStyle = irisG; ctx.fill();
    ell(ctx, ix, iy, rx * 0.3, ry * 0.34);
    ctx.fillStyle = "#120806"; ctx.fill();
    ell(ctx, ix - rx * 0.24, iy - ry * 0.3, rx * 0.22, ry * 0.2);
    ctx.fillStyle = "#fff"; ctx.fill();
    ell(ctx, ix + rx * 0.26, iy + ry * 0.3, rx * 0.13, ry * 0.12);
    ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.fill();
    // upper lash line + flick
    ctx.strokeStyle = INK; ctx.lineWidth = 3.8; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.ellipse(ex, ey, rx + 0.8, ry + 0.8, 0, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ex + rx * 0.86, ey - ry * 0.62);
    ctx.quadraticCurveTo(ex + rx * 1.3, ey - ry * 0.92, ex + rx * 1.5, ey - ry * 0.66);
    ctx.stroke();
  };
  eye(-8, -3, 5.8, 8.2);
  eye(13, -2, 7, 9.8);

  // brows
  ctx.strokeStyle = "#4a2c1a"; ctx.lineWidth = 3.4; ctx.lineCap = "round";
  const brow = (x0, y0, x1, y1, lift) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - lift, x1, y1);
    ctx.stroke();
  };
  if (expr === "nervous" || expr === "gasp") {
    brow(-15, -15, -2, -18.5, 2.5);
    brow(5, -19.5, 20, -16, 2.5);
  } else if (expr === "determined") {
    brow(-15, -17.5, -2, -14.5, 1.6);
    brow(5, -14.5, 20, -17.5, 1.6);
  } else if (expr === "happy") {
    brow(-15, -15, -2, -16.5, 3.4);
    brow(5, -17, 20, -15.5, 3.4);
  }
  // nose
  ctx.strokeStyle = "rgba(170,100,70,0.95)"; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(21, 3);
  ctx.quadraticCurveTo(24.5, 7, 20.5, 9);
  ctx.stroke();
  // mouth
  const mx = 11, my = 17;
  if (expr === "gasp") {
    ell(ctx, mx, my + 2, 6.4, 8);
    ctx.fillStyle = "#7a2e2e"; ctx.fill(); ink(ctx, 2.8);
    rr(ctx, mx - 5, my - 5.4, 10, 5.4, 2);
    ctx.fillStyle = "#fff"; ctx.fill();
    ctx.strokeStyle = "rgba(43,26,18,0.6)"; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(mx, my - 5.4); ctx.lineTo(mx, my); ctx.stroke();
    ell(ctx, mx, my + 6.4, 4.2, 3);
    ctx.fillStyle = "#ff8fa0"; ctx.fill();
  } else if (expr === "happy") {
    ctx.beginPath();
    ctx.arc(mx, my - 3, 9.5, Math.PI * 0.12, Math.PI * 0.88);
    ctx.closePath();
    ctx.fillStyle = "#7a2e2e"; ctx.fill(); ink(ctx, 2.8);
    rr(ctx, mx - 6.4, my - 2.6, 12.8, 5.6, 2.2);
    ctx.fillStyle = "#fff"; ctx.fill();
    ctx.strokeStyle = "rgba(43,26,18,0.55)"; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(mx, my - 2.6); ctx.lineTo(mx, my + 3); ctx.stroke();
    ell(ctx, mx, my + 5.4, 5, 3.2);
    ctx.fillStyle = "#ff8fa0"; ctx.fill();
  } else if (expr === "dizzy") {
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(mx - 8, my);
    ctx.quadraticCurveTo(mx - 3, my - 4, mx + 1, my);
    ctx.quadraticCurveTo(mx + 5, my + 4, mx + 9, my - 1);
    ctx.stroke();
    // small tongue lolling out
    ctx.beginPath();
    ctx.moveTo(mx + 3, my + 2);
    ctx.quadraticCurveTo(mx + 12, my + 4, mx + 12, my + 12);
    ctx.quadraticCurveTo(mx + 12, my + 18, mx + 6, my + 17);
    ctx.quadraticCurveTo(mx + 1, my + 14, mx + 3, my + 2);
    ctx.closePath();
    ctx.fillStyle = "#ff8fa0"; ctx.fill(); ink(ctx, 2.6);
    ctx.strokeStyle = "rgba(190,80,100,0.9)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(mx + 7, my + 6); ctx.lineTo(mx + 7.4, my + 14); ctx.stroke();
  } else if (expr === "determined") {
    ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(mx - 7, my + 2);
    ctx.quadraticCurveTo(mx, my + 5.4, mx + 8, my + 1);
    ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(mx + 2, my + 4.6); ctx.lineTo(mx + 7.4, my + 2.4); ctx.stroke();
  } else {
    // nervous wavy mouth
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(mx - 7, my + 2);
    ctx.quadraticCurveTo(mx - 3, my - 1.6, mx + 1, my + 2);
    ctx.quadraticCurveTo(mx + 5, my + 5, mx + 8.4, my + 1.4);
    ctx.stroke();
  }
  // bump on the head after a bonk
  if (g.phase === "hit") {
    const bump = Math.min(1, g.phaseTime / 0.5);
    ell(ctx, 10, -30, 9 * bump + 2, 8 * bump + 2);
    ctx.fillStyle = "#f7b8a0"; ctx.fill(); ink(ctx, 2.8);
    ell(ctx, 7, -34, 3, 2.4);
    ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.fill();
  }
  // front hair: fringe scallops + side lock
  ctx.beginPath();
  ctx.moveTo(-29, -6);
  ctx.bezierCurveTo(-31, -30, -12, -40, 4, -38);
  ctx.bezierCurveTo(22, -36, 30, -24, 29, -8);
  ctx.quadraticCurveTo(24, -18, 17, -13);
  ctx.quadraticCurveTo(12, -21, 5, -15);
  ctx.quadraticCurveTo(-1, -22, -8, -15.5);
  ctx.quadraticCurveTo(-15, -21, -20, -13);
  ctx.quadraticCurveTo(-26, -17, -29, -6);
  ctx.closePath();
  const fringeG = ctx.createLinearGradient(0, -40, 0, -8);
  fringeG.addColorStop(0, "#66402c");
  fringeG.addColorStop(1, "#3a241c");
  ctx.fillStyle = fringeG; ctx.fill(); ink(ctx, 3.4);
  ctx.strokeStyle = "rgba(190,140,100,0.85)"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
  for (const [sx, sy, ex2, ey2] of [[-18, -32, -14, -17], [-4, -36, -2, -19], [11, -34, 12, -18], [22, -27, 21, -15]]) {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + ex2) / 2 + 2, (sy + ey2) / 2, ex2, ey2);
    ctx.stroke();
  }
  // side lock down the cheek
  ctx.beginPath();
  ctx.moveTo(-29, -10);
  ctx.bezierCurveTo(-33, 12, -30, 32, -23, 44);
  ctx.quadraticCurveTo(-18, 34, -19, 14);
  ctx.bezierCurveTo(-20, -2, -23, -8, -29, -10);
  ctx.closePath();
  ctx.fillStyle = "#3a241c"; ctx.fill(); ink(ctx, 3);
  ctx.strokeStyle = "rgba(154,106,74,0.8)"; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-27, -4);
  ctx.quadraticCurveTo(-30, 20, -23, 40);
  ctx.stroke();
  // coral bow
  ctx.save();
  ctx.translate(-19, -31);
  ctx.rotate(-0.3);
  ctx.fillStyle = "#ff7d6b";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(s * 15, -11, s * 19, -1);
    ctx.quadraticCurveTo(s * 15, 8, 0, 3);
    ctx.closePath(); ctx.fill(); ink(ctx, 2.6);
  }
  ell(ctx, 0, 1, 4.6, 4.6);
  ctx.fillStyle = "#ff9582"; ctx.fill(); ink(ctx, 2.4);
  ctx.restore();
  ctx.restore(); // head

  /* near arm over the dress, short sleeve along the upper arm */
  {
    const elbow = ik(shoulderNear.x, shoulderNear.y, handNear.x, handNear.y, 40, 38, 1);
    joint(ctx, elbow.x, elbow.y, 8.2, SKIN);
    joint(ctx, shoulderNear.x, shoulderNear.y, 10, SKIN);
    limb(ctx, shoulderNear.x, shoulderNear.y, elbow.x, elbow.y, 9.2, 7.4, SKIN, SKIN_HI);
    limb(ctx, elbow.x, elbow.y, handNear.x, handNear.y, 7.2, 5.6, SKIN, SKIN_HI);
    hand(ctx, handNear.x, handNear.y, 0.2, SKIN, openHands);
    const sx = shoulderNear.x + (elbow.x - shoulderNear.x) * 0.36;
    const sy = shoulderNear.y + (elbow.y - shoulderNear.y) * 0.36;
    limb(ctx, shoulderNear.x - 1, shoulderNear.y - 2, sx, sy, 11.2, 9.6, "#ffffff", "rgba(190,210,235,0.7)");
  }

  /* dizzy stars orbiting */
  if (g.phase === "hit" && g.phaseTime > 0.18) {
    for (let i = 0; i < 3; i++) {
      const a = t * 3.4 + i * (Math.PI * 2 / 3);
      const sx = headC.x + Math.cos(a) * 40;
      const sy = headC.y - 26 + Math.sin(a) * 12;
      drawStar(ctx, sx, sy, 9 + Math.sin(t * 9 + i) * 2, a);
    }
  }
  ctx.restore();
}

function drawStar(ctx, x, y, r, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rad = i % 2 ? r * 0.42 : r;
    const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = "#ffcf4d"; ctx.fill(); ink(ctx, 2.4);
  ctx.restore();
}

/* ---------------- particles / decals ---------------- */

function drawParticles(ctx, particles) {
  for (const pt of particles) {
    const f = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = Math.min(1, f * 1.6);
    ctx.translate(pt.x, pt.y);
    if (pt.type === "shard") {
      ctx.rotate(pt.rot);
      ctx.beginPath();
      ctx.moveTo(-pt.size, pt.size * 0.6);
      ctx.lineTo(pt.size * 0.4, -pt.size);
      ctx.lineTo(pt.size, pt.size * 0.7);
      ctx.closePath();
      ctx.fillStyle = pt.color; ctx.fill(); ink(ctx, 1.8);
    } else if (pt.type === "foam") {
      ell(ctx, 0, 0, pt.size, pt.size * 0.82);
      ctx.fillStyle = "rgba(255,248,225,0.95)"; ctx.fill();
      ctx.strokeStyle = "rgba(190,160,110,0.7)"; ctx.lineWidth = 1.6; ctx.stroke();
    } else if (pt.type === "dust") {
      const grow = 1 + (1 - f) * 1.7;
      ell(ctx, 0, 0, pt.size * grow, pt.size * 0.66 * grow);
      ctx.fillStyle = "rgba(216,190,155,0.55)"; ctx.fill();
    } else if (pt.type === "confetti") {
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size / 2, -pt.size / 4, pt.size, pt.size / 2);
      ctx.strokeStyle = "rgba(43,26,18,0.5)"; ctx.lineWidth = 1.2;
      ctx.strokeRect(-pt.size / 2, -pt.size / 4, pt.size, pt.size / 2);
    } else if (pt.type === "star") {
      drawStar(ctx, 0, 0, pt.size, pt.rot);
    } else if (pt.type === "sweat") {
      ctx.beginPath();
      ctx.moveTo(0, -pt.size);
      ctx.quadraticCurveTo(pt.size * 0.8, pt.size * 0.3, 0, pt.size * 0.8);
      ctx.quadraticCurveTo(-pt.size * 0.8, pt.size * 0.3, 0, -pt.size);
      ctx.closePath();
      ctx.fillStyle = "#7ec8e3"; ctx.fill(); ink(ctx, 1.8);
    } else if (pt.type === "leaf") {
      ctx.rotate(pt.rot);
      ell(ctx, 0, 0, pt.size, pt.size * 0.45);
      ctx.fillStyle = pt.color; ctx.fill();
      ctx.strokeStyle = "rgba(30,60,30,0.6)"; ctx.lineWidth = 1.4; ctx.stroke();
    } else if (pt.type === "spark") {
      ctx.rotate(pt.rot);
      ctx.strokeStyle = pt.color; ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-pt.size, 0); ctx.lineTo(pt.size, 0); ctx.stroke();
    }
    ctx.restore();
  }
}

function drawDecals(ctx, decals) {
  for (const d of decals) {
    const f = Math.max(0, d.life / d.maxLife);
    ctx.save();
    ctx.globalAlpha = f * 0.62;
    ell(ctx, d.x, GROUND + 13, d.size, d.size * 0.2);
    ctx.fillStyle = d.kind === "green" ? "rgba(46,125,79,0.4)" : "rgba(176,106,40,0.42)";
    ctx.fill();
    ell(ctx, d.x - d.size * 0.2, GROUND + 11, d.size * 0.55, d.size * 0.11);
    ctx.fillStyle = "rgba(255,248,225,0.75)";
    ctx.fill();
    const r = rnd(d.seed);
    for (let i = 0; i < 7; i++) {
      ell(ctx, d.x - d.size + r() * d.size * 2, GROUND + 9 + r() * 9, 2.6 + r() * 3.4, 2 + r() * 2);
      ctx.fillStyle = "rgba(255,248,225,0.9)";
      ctx.fill();
    }
    ctx.restore();
  }
}

/* ---------------- scene ---------------- */

export function drawScene(ctx, g, view) {
  const t = view.t;
  ctx.save();
  if (view.shakeX || view.shakeY) ctx.translate(view.shakeX, view.shakeY);
  drawSky(ctx, t);
  buildings(ctx, t);
  homeAndCafe(ctx, t);
  ground(ctx);
  // street props behind her
  trashCan(ctx, 292, GROUND + 8);
  trashCan(ctx, 1006, GROUND + 10, 0.04);
  cardboard(ctx, 556, GROUND + 8, 62, 48, -0.03);
  cardboard(ctx, 726, GROUND + 8, 54, 40, 0.05);
  cardboard(ctx, 726, GROUND - 30, 44, 34, -0.09);
  // fallen bottles litter near the wall
  for (const [lx, kind] of [[468, "green"], [862, "amber"], [330, "amber"]]) {
    drawBottle(ctx, { x: lx, y: GROUND - 2, vy: 0, rot: Math.PI / 2 - 0.12, kind, id: lx }, t);
  }
  tree(ctx, t);
  drawDecals(ctx, view.decals);
  for (const toss of view.tosses) drawToss(ctx, toss);
  // speed lines while dashing
  const p = g.player;
  if (g.phase === "playing" && Math.abs(p.vx) > 280) {
    ctx.strokeStyle = "rgba(255,250,238,0.55)";
    ctx.lineWidth = 3.4; ctx.lineCap = "round";
    const r = rnd(Math.floor(t * 18));
    for (let i = 0; i < 5; i++) {
      const ly = GROUND - 40 - r() * 150;
      const lx = p.x - p.dir * (46 + r() * 40);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx - p.dir * (34 + r() * 44), ly);
      ctx.stroke();
    }
  }
  drawXiaobai(ctx, g, view);
  for (const b of g.bottles) drawBottle(ctx, b, t);
  drawParticles(ctx, view.particles);
  ctx.restore();

  // warm vignette
  const vg = ctx.createRadialGradient(640, 340, 420, 640, 380, 880);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(46,20,16,0.30)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  const warm = ctx.createLinearGradient(0, 0, 0, WORLD.h);
  warm.addColorStop(0, "rgba(255,190,110,0.10)");
  warm.addColorStop(1, "rgba(90,40,60,0.10)");
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);
}

export { SAFE_ZONES };
