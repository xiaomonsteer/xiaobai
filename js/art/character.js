// Xiaobai character art: authored SVG parts with organic bezier silhouettes.
// Anti-wooden rules baked in here:
//  - limbs are tapered muscle silhouettes, never capsules; no joint circles
//  - ink is tapered filled slivers along contours, never a uniform stroke
//    ringing a part (that ring is what made v1 read as a mannequin)
//  - cel shadow + soft gradient + warm rim light on every part
//  - hair is a flowing clumped mass, dress is cloth with folds
// Parts are rasterised once to Phaser textures (see rig.js); pivots (ox,oy)
// are fractions of the part canvas where the joint sits.

const INK = "#332016";
const SKIN = { hi: "#fff0dc", mid: "#ffd9b4", lo: "#f0b183", sh: "#dd8f5f" };
const SKIN_FAR = { hi: "#f3d3ae", mid: "#eabd92", lo: "#d69c6c", sh: "#c07f52" };
const HAIR = { hi: "#8a5a5e", mid: "#4a2c34", lo: "#2e1a22", rim: "#ffb37a" };
const DRESS = { hi: "#fffdf6", mid: "#fdf3e2", lo: "#ecdcc4", sh: "#b7c2d4" };

let uid = 0;
function svg(w, h, inner, defs = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${inner}</svg>`;
}
function lin(id, stops, x1 = 0, y1 = 0, x2 = 1, y2 = 0) {
  const s = stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("");
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${s}</linearGradient>`;
}
// Tapered ink sliver along a contour: a filled path, thick in the middle.
function inkSliver(d, w = 3.2, op = 0.9) {
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
}

function thigh(pal, far) {
  const id = "th" + (++uid);
  const body = far
    ? "M24,2 C38,-3 56,3 60,18 C64,36 60,60 54,82 C51,96 50,106 45,113 C39,120 27,118 24,109 C19,94 16,68 16,42 C16,24 18,8 24,2 Z"
    : "M20,4 C35,-3 57,2 63,17 C69,35 65,60 58,82 C55,96 54,107 49,114 C43,121 29,120 25,110 C19,95 15,68 15,43 C15,25 15,10 20,4 Z";
  return svg(84, 126, `
    <path d="${body}" fill="url(#${id})"/>
    <path d="M22,10 C18,40 20,78 28,108 C22,80 21,40 27,12 Z" fill="${pal.sh}" opacity="0.55"/>
    <path d="M52,14 C60,34 58,66 50,96 C56,64 56,36 47,16 Z" fill="${pal.hi}" opacity="0.8"/>
    <path d="M30,104 C36,100 44,100 49,105 C43,112 34,112 30,104 Z" fill="${pal.lo}" opacity="0.7"/>
    ${inkSliver("M18,16 C14,48 17,84 26,110", 3.4)}
    ${inkSliver("M62,20 C67,46 62,82 52,108", 2.6, 0.75)}
    <path d="M60,26 C64,48 60,76 53,98" fill="none" stroke="#ffb37a" stroke-width="2.4" stroke-linecap="round" opacity="0.65"/>`,
    lin(id, [[0, pal.lo], [0.45, pal.mid], [1, pal.hi]]));
}

function shin(pal, far) {
  const id = "sh" + (++uid);
  return svg(104, 132, `
    <path d="M20,4 C33,-2 48,3 52,16 C55,29 49,42 45,58 C42,72 41,86 43,98 L34,104 C27,96 24,80 22,62 C19,40 16,16 20,4 Z" fill="url(#${id})"/>
    <path d="M24,12 C20,34 24,62 31,88 C25,60 24,34 29,14 Z" fill="${pal.sh}" opacity="0.6"/>
    <path d="M45,18 C50,34 44,58 41,82 C46,56 47,34 40,18 Z" fill="${pal.hi}" opacity="0.75"/>
    <path d="M27,96 C22,106 24,115 35,117 L74,117 C87,117 92,111 87,104 C81,97 64,95 52,93 C41,91 31,90 27,96 Z" fill="url(#${id})"/>
    <path d="M28,112 C44,116 70,116 86,110 C70,119 42,119 28,112 Z" fill="${pal.sh}" opacity="0.65"/>
    <path d="M66,96 C70,100 70,105 67,109 M76,97 C80,101 80,106 77,110 M84,100 C87,103 87,107 85,110" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity="0.55"/>
    <ellipse cx="71" cy="100" rx="3.4" ry="2.2" fill="#fff4e8" opacity="0.9" transform="rotate(-18 71 100)"/>
    <ellipse cx="81" cy="102" rx="3" ry="2" fill="#fff4e8" opacity="0.9" transform="rotate(-14 81 102)"/>
    <circle cx="36" cy="94" r="3.2" fill="${pal.lo}"/>
    ${inkSliver("M20,14 C16,44 22,78 30,100", 3.2)}
    ${inkSliver("M51,18 C54,40 46,70 43,94", 2.4, 0.7)}
    ${inkSliver("M30,116 C50,120 76,119 89,108", 2.8, 0.8)}`,
    lin(id, [[0, pal.lo], [0.5, pal.mid], [1, pal.hi]]));
}

function upperArm(pal) {
  const id = "ua" + (++uid);
  return svg(68, 100, `
    <path d="M22,8 C34,-2 52,4 55,20 C57,36 52,58 47,76 C44,87 40,94 33,94 C26,94 22,86 20,72 C17,50 15,22 22,8 Z" fill="url(#${id})"/>
    <path d="M24,14 C20,38 22,66 28,88 C22,64 21,36 28,16 Z" fill="${pal.sh}" opacity="0.55"/>
    <path d="M46,14 C52,32 48,58 42,80 C47,54 47,30 40,15 Z" fill="${pal.hi}" opacity="0.8"/>
    <path d="M18,26 C26,16 44,12 54,22 C46,30 28,32 18,26 Z" fill="#fff8ec"/>
    <path d="M18,26 C28,33 46,31 54,22 L52,30 C42,38 27,38 19,33 Z" fill="${DRESS.lo}"/>
    ${inkSliver("M20,30 C16,54 19,80 27,92", 3)}
    ${inkSliver("M54,24 C56,48 50,76 41,91", 2.4, 0.7)}`,
    lin(id, [[0, pal.lo], [0.5, pal.mid], [1, pal.hi]]));
}

function forearm(pal) {
  const id = "fa" + (++uid);
  // Relaxed running hand: palm + four tapered curled fingers + thumb.
  const fingers = [0, 1, 2, 3].map((i) => {
    const x = 30 + i * 7.5, len = [20, 24, 22, 16][i];
    return `<path d="M${x},78 C${x - 3},${78 + len * 0.55} ${x - 1},${78 + len} ${x + 3},${80 + len} C${x + 7},${80 + len} ${x + 7},${78 + len * 0.5} ${x + 6},78 Z" fill="${pal.mid}"/>
      <path d="M${x + 1},${80 + len * 0.55} C${x + 3},${82 + len * 0.55} ${x + 5},${82 + len * 0.55} ${x + 6},${80 + len * 0.55}" fill="none" stroke="${INK}" stroke-width="1.6" opacity="0.5"/>`;
  }).join("");
  return svg(76, 122, `
    <path d="M20,6 C31,0 45,5 48,18 C50,34 46,54 42,70 L28,74 C23,56 17,22 20,6 Z" fill="url(#${id})"/>
    <path d="M23,12 C20,34 24,56 29,70 C24,50 23,30 27,13 Z" fill="${pal.sh}" opacity="0.55"/>
    <path d="M42,14 C46,32 42,54 38,68 C42,48 42,28 36,14 Z" fill="${pal.hi}" opacity="0.8"/>
    <path d="M27,66 C24,78 26,88 33,91 L52,90 C58,86 58,74 52,68 C44,62 31,60 27,66 Z" fill="${pal.mid}"/>
    ${fingers}
    <path d="M28,74 C20,78 17,86 21,91 C25,95 31,92 32,86 C33,80 32,72 28,74 Z" fill="${pal.lo}"/>
    ${inkSliver("M20,14 C17,38 21,60 27,72", 3)}
    ${inkSliver("M47,20 C49,42 45,62 41,72", 2.3, 0.7)}
    ${inkSliver("M26,88 C34,94 48,94 55,87", 2.2, 0.55)}`,
    lin(id, [[0, pal.lo], [0.5, pal.mid], [1, pal.hi]]));
}

function torso() {
  const id = "to" + (++uid), id2 = "to2" + uid;
  return svg(156, 162, `
    <path d="M62,4 L94,4 L96,30 C84,40 70,40 60,30 Z" fill="${SKIN.mid}"/>
    <path d="M62,4 L78,4 L78,34 C70,32 64,24 62,12 Z" fill="${SKIN.sh}" opacity="0.6"/>
    <path d="M38,34 C50,22 66,18 78,20 C92,18 108,24 118,36 C124,58 118,84 106,104 C100,120 98,134 100,148 L54,148 C56,132 52,116 45,100 C35,78 31,54 38,34 Z" fill="url(#${id})"/>
    <path d="M40,40 C34,66 40,96 52,122 C44,92 42,62 48,40 Z" fill="${DRESS.sh}" opacity="0.55"/>
    <path d="M104,38 C114,60 110,92 99,118 C108,90 108,60 97,40 Z" fill="${DRESS.hi}"/>
    <path d="M58,44 C66,58 88,58 98,44 C92,66 64,66 58,44 Z" fill="${SKIN.mid}"/>
    <path d="M58,44 C66,58 88,58 98,44" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" opacity="0.7"/>
    <path d="M44,30 L58,46 M112,32 L99,46" stroke="#fff8ec" stroke-width="7" stroke-linecap="round"/>
    <path d="M52,118 C70,126 92,126 104,116 L106,134 C90,144 66,144 50,134 Z" fill="#e4573d"/>
    <path d="M52,118 C70,126 92,126 104,116 L105,124 C88,133 68,133 51,126 Z" fill="#f2785c"/>
    <path d="M100,124 C112,128 118,138 116,150 C108,146 102,136 100,124 Z" fill="#c9452f"/>
    <path d="M62,70 C60,88 62,104 66,116 M92,70 C94,88 92,104 88,116" fill="none" stroke="${DRESS.sh}" stroke-width="2.4" stroke-linecap="round" opacity="0.65"/>
    ${inkSliver("M39,38 C32,64 37,94 48,120", 3.4)}
    ${inkSliver("M117,40 C123,66 116,96 105,120", 2.8, 0.8)}`,
    lin(id, [[0, DRESS.lo], [0.45, DRESS.mid], [1, DRESS.hi]]) +
    lin(id2, [[0, "#fff"], [1, "#eee"]]));
}

function skirt() {
  const id = "sk" + (++uid);
  return svg(204, 128, `
    <path d="M58,6 C84,-2 122,-2 146,8 C162,30 176,58 186,88 C172,98 158,92 146,100 C134,90 120,102 106,94 C92,104 78,90 64,100 C50,90 36,100 22,90 C30,60 42,30 58,6 Z" fill="url(#${id})"/>
    <path d="M66,14 C54,40 44,66 36,90 C50,86 58,60 66,30 Z" fill="${DRESS.sh}" opacity="0.5"/>
    <path d="M102,10 C100,38 100,66 104,92 C112,64 112,36 108,12 Z" fill="${DRESS.sh}" opacity="0.4"/>
    <path d="M140,16 C152,42 162,66 172,86 C158,80 148,50 140,24 Z" fill="${DRESS.hi}"/>
    <path d="M80,16 C72,42 66,68 62,92 M124,14 C130,42 136,68 142,90" fill="none" stroke="${DRESS.sh}" stroke-width="2.6" stroke-linecap="round" opacity="0.7"/>
    <path d="M24,88 C44,100 62,88 78,98 C94,88 108,102 124,92 C140,102 156,90 184,86" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity="0.75"/>
    ${inkSliver("M56,10 C40,36 28,62 22,88", 3.2)}
    ${inkSliver("M148,12 C164,38 178,64 186,86", 2.8, 0.8)}`,
    lin(id, [[0, DRESS.lo], [0.4, DRESS.mid], [1, DRESS.hi]], 0, 0, 0, 1));
}

function hairBack() {
  const id = "hb" + (++uid);
  return svg(210, 300, `
    <path d="M128,8 C96,2 66,20 54,52 C40,86 44,122 34,156 C26,182 14,204 4,224 C22,224 34,214 42,200 C40,226 34,248 22,268 C44,262 58,246 64,226 C66,252 62,274 52,292 C74,278 86,256 88,232 C96,254 108,270 124,280 C124,252 118,228 122,204 C132,150 140,96 142,52 C142,28 138,12 128,8 Z" fill="url(#${id})"/>
    <path d="M118,22 C92,40 76,84 72,140 C70,180 62,220 48,254 C66,214 76,168 82,120 C88,76 100,42 124,26 Z" fill="${HAIR.hi}" opacity="0.55"/>
    <path d="M58,60 C48,104 48,150 36,196 M96,44 C84,96 84,150 92,206 M126,40 C124,92 120,148 126,200" fill="none" stroke="${HAIR.lo}" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
    <path d="M52,64 C44,106 44,148 34,190" fill="none" stroke="${HAIR.rim}" stroke-width="2.6" stroke-linecap="round" opacity="0.7"/>
    ${inkSliver("M56,48 C40,92 40,140 26,188 C18,206 10,218 4,224", 3.4, 0.85)}`,
    lin(id, [[0, HAIR.mid], [0.55, HAIR.lo], [1, "#1f1218"]], 0, 0, 0, 1));
}

function eye(cx, cy, s, pupilDx, pupilDy, wide = 1) {
  return `
    <path d="M${cx - 15 * s},${cy} C${cx - 8 * s},${cy - 13 * s * wide} ${cx + 9 * s},${cy - 13 * s * wide} ${cx + 16 * s},${cy - 2 * s} C${cx + 9 * s},${cy + 9 * s} ${cx - 8 * s},${cy + 10 * s} ${cx - 15 * s},${cy} Z" fill="#fffdf8"/>
    <circle cx="${cx + pupilDx}" cy="${cy + pupilDy}" r="${8.6 * s}" fill="#5a3421"/>
    <circle cx="${cx + pupilDx}" cy="${cy + pupilDy}" r="${4.6 * s}" fill="#241118"/>
    <circle cx="${cx + pupilDx - 3 * s}" cy="${cy + pupilDy - 3.4 * s}" r="${2.4 * s}" fill="#fff"/>
    <circle cx="${cx + pupilDx + 3.4 * s}" cy="${cy + pupilDy + 3 * s}" r="${1.4 * s}" fill="#ffe9c9"/>
    <path d="M${cx - 17 * s},${cy - 1 * s} C${cx - 8 * s},${cy - 15 * s * wide} ${cx + 10 * s},${cy - 15 * s * wide} ${cx + 19 * s},${cy - 4 * s} L${cx + 23 * s},${cy - 9 * s} C${cx + 12 * s},${cy - 10 * s} ${cx - 6 * s},${cy - 9 * s} ${cx - 13 * s},${cy + 2 * s} Z" fill="${INK}"/>
    <path d="M${cx - 11 * s},${cy + 9 * s} C${cx - 3 * s},${cy + 13 * s} ${cx + 7 * s},${cy + 12 * s} ${cx + 13 * s},${cy + 6 * s}" fill="none" stroke="#c97e56" stroke-width="${1.8 * s}" stroke-linecap="round" opacity="0.8"/>`;
}

function head(expr) {
  const id = "hd" + (++uid);
  const faces = {
    idle: `
      ${eye(66, 92, 0.92, 2, -4)} ${eye(112, 90, 1.05, 3, -4.5)}
      <path d="M50,68 C58,60 70,58 79,63 M96,62 C106,55 120,56 128,63" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="94" cy="132" rx="7" ry="9" fill="#8a3b34"/>
      <path d="M88,126 C92,123 97,123 100,127 C96,130 91,130 88,126 Z" fill="#fff"/>`,
    run: `
      ${eye(66, 92, 0.92, 4, -1)} ${eye(112, 90, 1.05, 5, -1)}
      <path d="M50,70 L80,64 M96,64 L128,68" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/>
      <path d="M76,124 C86,138 106,138 116,122 C104,130 88,130 76,124 Z" fill="#8a3b34"/>
      <path d="M79,125 C90,131 104,131 113,124 L110,132 C99,137 88,136 82,131 Z" fill="#fff"/>
      <path d="M92,128 L92,134 M102,128 L102,134" stroke="#d8c8b8" stroke-width="1.6"/>`,
    gasp: `
      ${eye(66, 92, 0.98, 2, -5, 1.2)} ${eye(112, 90, 1.12, 3, -5, 1.2)}
      <path d="M50,64 C58,55 71,53 80,59 M96,58 C107,50 121,52 129,60" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="95" cy="133" rx="9" ry="12" fill="#7c2f2c"/>
      <ellipse cx="95" cy="140" rx="5.5" ry="4" fill="#e2707a"/>`,
    hit: `
      <path d="M52,78 L80,104 M80,78 L52,104 M98,76 L128,104 M128,76 L98,104" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
      <path d="M50,66 C60,60 72,60 80,66 M98,64 C108,58 120,59 128,65" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round" opacity="0.8"/>
      <path d="M78,126 C88,134 104,134 114,125 C112,140 104,150 94,150 C84,150 78,139 78,126 Z" fill="#8a3b34"/>
      <path d="M88,140 C88,154 92,164 98,164 C105,164 107,152 104,141 C99,146 92,146 88,140 Z" fill="#e2707a"/>
      <path d="M96,148 L96,160" stroke="#c24e5c" stroke-width="2.2" stroke-linecap="round"/>`,
    win: `
      <path d="M50,94 C58,82 72,82 80,94 M97,92 C106,79 121,79 129,92" fill="none" stroke="${INK}" stroke-width="5.4" stroke-linecap="round"/>
      <path d="M48,68 C57,61 70,60 79,65 M97,63 C107,56 120,57 128,64" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
      <path d="M74,122 C84,140 108,140 118,120 C104,130 88,130 74,122 Z" fill="#8a3b34"/>
      <path d="M78,124 C90,131 104,131 114,123 L111,132 C99,138 87,137 81,131 Z" fill="#fff"/>
      <ellipse cx="96" cy="136" rx="8" ry="4.4" fill="#e2707a"/>`,
  };
  return svg(176, 204, `
    <path d="M70,150 L104,150 L102,188 C92,196 80,196 72,188 Z" fill="${SKIN.mid}"/>
    <path d="M70,150 L86,150 L86,192 C78,188 72,178 70,164 Z" fill="${SKIN.sh}" opacity="0.65"/>
    <path d="M38,58 C42,28 66,12 92,14 C120,16 140,36 142,66 C144,92 138,116 124,134 C112,149 96,157 80,153 C60,148 45,130 39,104 C35,88 35,72 38,58 Z" fill="url(#${id})"/>
    <path d="M42,64 C40,96 50,128 72,146 C52,124 46,92 50,62 Z" fill="${SKIN.lo}" opacity="0.55"/>
    <ellipse cx="128" cy="118" rx="13" ry="8" fill="#f6a58e" opacity="0.55" transform="rotate(-12 128 118)"/>
    <ellipse cx="52" cy="120" rx="10" ry="6.4" fill="#f6a58e" opacity="0.45" transform="rotate(10 52 120)"/>
    <path d="M34,92 C26,90 21,98 24,108 C27,118 36,122 41,116 C44,106 41,95 34,92 Z" fill="${SKIN.mid}"/>
    <path d="M29,99 C32,102 32,108 29,112" fill="none" stroke="#c97e56" stroke-width="2.2" stroke-linecap="round"/>
    ${faces[expr]}
    <path d="M96,102 C100,110 101,116 97,120 C94,122 90,121 89,118" fill="none" stroke="#c97e56" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M30,74 C26,34 52,6 92,4 C130,2 156,30 154,72 C146,52 134,40 120,36 C128,50 130,62 128,74 C116,52 98,42 80,44 C90,54 94,64 94,74 C80,54 60,48 46,56 C52,66 54,76 52,86 C42,76 34,76 30,74 Z" fill="${HAIR.mid}"/>
    <path d="M44,44 C62,24 92,16 118,26 C92,24 64,32 48,50 Z" fill="${HAIR.hi}" opacity="0.8"/>
    <path d="M30,70 C24,104 26,140 38,172 C44,140 44,104 40,74 Z" fill="${HAIR.mid}"/>
    <path d="M146,66 C154,96 152,128 142,154 C138,124 138,94 140,70 Z" fill="${HAIR.lo}"/>
    <path d="M36,84 C34,112 36,140 42,162" fill="none" stroke="${HAIR.hi}" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
    <path d="M120,18 C134,8 150,10 156,20 C146,28 132,28 122,24 Z M120,20 C108,8 92,6 84,14 C94,24 110,26 120,20 Z" fill="#e4573d"/>
    <circle cx="120" cy="20" r="7" fill="#c9452f"/>
    ${inkSliver("M140,72 C143,100 134,128 118,146", 2.8, 0.65)}
    ${inkSliver("M74,152 C88,157 104,152 116,140", 2.6, 0.6)}`,
    lin(id, [[0, SKIN.lo], [0.4, SKIN.mid], [1, SKIN.hi]]));
}

function bottle(kind) {
  const id = "bo" + (++uid);
  const glass = kind === "green"
    ? ["#1e6b3a", "#3fae5f", "#9fe0ae"] : ["#8a4a12", "#c47a24", "#f4c97a"];
  return svg(64, 168, `
    <path d="M26,14 L40,14 L41,34 C41,48 50,56 53,72 L55,146 C55,158 48,164 33,164 C18,164 11,158 11,146 L13,72 C16,56 25,48 25,34 Z" fill="url(#${id})"/>
    <path d="M24,8 L42,8 L43,20 L23,20 Z" fill="#d8b13c"/>
    <path d="M27,9 L27,19 M33,9 L33,19 M39,9 L39,19" stroke="#a37f1e" stroke-width="2.2"/>
    <path d="M17,66 C20,52 26,44 27,32 L31,32 C30,48 24,58 21,74 Z" fill="#ffffff" opacity="0.5"/>
    <path d="M18,84 L20,148 C21,154 25,157 29,158 L27,84 Z" fill="#ffffff" opacity="0.38"/>
    <path d="M46,80 L48,146 C48,152 45,156 41,158 L40,82 Z" fill="#0c2e18" opacity="0.28"/>
    <path d="M13,96 C26,90 42,90 54,96 L54,132 C41,138 25,138 12,132 Z" fill="#fdf3d8"/>
    <path d="M13,96 C26,90 42,90 54,96 L54,104 C41,98 25,98 13,104 Z" fill="#e4573d"/>
    <path d="M33,106 L37,116 L47,117 L39,123 L42,133 L33,127 L24,133 L27,123 L19,117 L29,116 Z" fill="#e8a13c"/>
    <path d="M40,20 C44,30 43,42 47,52 C42,50 39,40 40,30 Z" fill="#fff8ec" opacity="0.9"/>
    ${inkSliver("M14,74 C12,100 11,126 12,146", 3, 0.8)}
    ${inkSliver("M52,74 C54,100 55,126 54,146", 2.6, 0.7)}`,
    lin(id, [[0, glass[0]], [0.45, glass[1]], [0.72, glass[2]], [1, glass[0]]]));
}

function neighbor() {
  // Grumpy balcony thrower: head + shaking fist arm, peeking over a rail.
  return svg(150, 150, `
    <path d="M52,66 C50,38 68,20 92,22 C114,24 128,42 126,68 C124,90 112,104 94,106 C72,108 54,92 52,66 Z" fill="#e8a878"/>
    <path d="M50,52 C54,26 76,12 98,16 C118,20 130,38 128,56 C112,42 92,38 74,44 C62,48 54,52 50,52 Z" fill="#5a4a42"/>
    <path d="M64,66 L84,72 M104,70 L122,64" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="76" cy="80" r="4.6" fill="${INK}"/><circle cx="112" cy="78" r="4.6" fill="${INK}"/>
    <path d="M78,98 C88,92 102,92 110,99" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
    <path d="M124,84 C138,74 146,58 144,40 L128,34 C124,52 120,68 114,78 Z" fill="#e8a878"/>
    <circle cx="140" cy="32" r="13" fill="#e8a878"/>
    <path d="M132,24 C136,20 144,20 148,25 M131,33 C136,30 144,30 149,34" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" opacity="0.6"/>
    <path d="M38,150 C40,124 52,108 72,102 L108,102 C128,108 140,124 142,150 Z" fill="#7a4a52"/>
    <path d="M72,102 C82,114 98,114 108,102 L104,118 C94,126 84,126 76,118 Z" fill="#5e3a42"/>
    <path d="M52,96 C48,88 50,80 56,78 C60,86 60,94 56,100 Z M124,96 C128,88 126,80 120,78 C116,86 116,94 120,100 Z" fill="#e8a878"/>`);
}

export const PARTS = {
  thighNear: { svg: thigh(SKIN, false), w: 84, h: 126, ox: 0.5, oy: 0.1 },
  thighFar: { svg: thigh(SKIN_FAR, true), w: 84, h: 126, ox: 0.5, oy: 0.1 },
  shinNear: { svg: shin(SKIN, false), w: 104, h: 132, ox: 0.35, oy: 0.08 },
  shinFar: { svg: shin(SKIN_FAR, true), w: 104, h: 132, ox: 0.35, oy: 0.08 },
  armNear: { svg: upperArm(SKIN), w: 68, h: 100, ox: 0.5, oy: 0.14 },
  armFar: { svg: upperArm(SKIN_FAR), w: 68, h: 100, ox: 0.5, oy: 0.14 },
  foreNear: { svg: forearm(SKIN), w: 76, h: 122, ox: 0.44, oy: 0.08 },
  foreFar: { svg: forearm(SKIN_FAR), w: 76, h: 122, ox: 0.44, oy: 0.08 },
  torso: { svg: torso(), w: 156, h: 162, ox: 0.5, oy: 0.9 },
  skirt: { svg: skirt(), w: 204, h: 128, ox: 0.5, oy: 0.08 },
  hairBack: { svg: hairBack(), w: 210, h: 300, ox: 0.62, oy: 0.1 },
  headIdle: { svg: head("idle"), w: 176, h: 204, ox: 0.5, oy: 0.86 },
  headRun: { svg: head("run"), w: 176, h: 204, ox: 0.5, oy: 0.86 },
  headGasp: { svg: head("gasp"), w: 176, h: 204, ox: 0.5, oy: 0.86 },
  headHit: { svg: head("hit"), w: 176, h: 204, ox: 0.5, oy: 0.86 },
  headWin: { svg: head("win"), w: 176, h: 204, ox: 0.5, oy: 0.86 },
  bottleGreen: { svg: bottle("green"), w: 64, h: 168, ox: 0.5, oy: 0.5 },
  bottleAmber: { svg: bottle("amber"), w: 64, h: 168, ox: 0.5, oy: 0.5 },
  neighbor: { svg: neighbor(), w: 150, h: 150, ox: 0.5, oy: 0.5 },
};
