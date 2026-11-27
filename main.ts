// news-image-20261126 — "The World in One Day"
// A deterministic newspaper front page summing up Thursday 26 November 2026.
//
// Lead story (verified from multiple day briefs, 26 Nov 2026):
//   An Iranian drone strike in Kuwait killed two Italian technicians
//   working for Rheinmetall Italia; Italy and Kuwait blame Iran,
//   which denies any role. Gulf tensions rose; oil edged up.
// Secondary stories on the page: the Macy's Thanksgiving Day Parade
// postponed for the first time in 100 years (nor'easter); the US
// unveiling new tariffs on 14 trading partners; Ebola cases in
// DR Congo passing 12,000.
//
// Rendering is fully deterministic: a seeded LCG (no Math.random),
// no network, no timestamps, pure-JS PNG encoder (zlib level 9).
// Same input always yields the same bytes.

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;
const img = new Uint8Array(W * H * 4);

// ---------- deterministic pseudo-random (fixed seed) ----------
let seed = 20261126;
function rnd(): number {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

// ---------- pixel helpers ----------
type RGB = [number, number, number];

function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 4;
  img[i] = c[0];
  img[i + 1] = c[1];
  img[i + 2] = c[2];
  img[i + 3] = 255;
}

function blendPx(x: number, y: number, c: RGB, a: number): void {
  if (x < 0 || x >= W || y < 0 || y >= H || a <= 0) return;
  if (a >= 1) {
    setPx(x, y, c);
    return;
  }
  const i = (y * W + x) * 4;
  img[i] = Math.round(img[i] * (1 - a) + c[0] * a);
  img[i + 1] = Math.round(img[i + 1] * (1 - a) + c[1] * a);
  img[i + 2] = Math.round(img[i + 2] * (1 - a) + c[2] * a);
  img[i + 3] = 255;
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) setPx(i, j, c);
  }
}

function fillCircle(cx: number, cy: number, r: number, c: RGB, a: number): void {
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) blendPx(x, y, c, a);
    }
  }
}

function hline(x0: number, x1: number, y: number, c: RGB, thick: number): void {
  for (let t = 0; t < thick; t++) {
    for (let x = x0; x <= x1; x++) setPx(x, y + t, c);
  }
}

function vline(x: number, y0: number, y1: number, c: RGB, thick: number): void {
  for (let t = 0; t < thick; t++) {
    for (let y = y0; y <= y1; y++) setPx(x + t, y, c);
  }
}

// Vertical gradient inside a rectangle.
function vgrad(x: number, y: number, w: number, h: number, c1: RGB, c2: RGB): void {
  for (let j = 0; j < h; j++) {
    const t = h <= 1 ? 0 : j / (h - 1);
    const c: RGB = [
      Math.round(c1[0] + (c2[0] - c1[0]) * t),
      Math.round(c1[1] + (c2[1] - c1[1]) * t),
      Math.round(c1[2] + (c2[2] - c1[2]) * t),
    ];
    for (let i = 0; i < w; i++) setPx(x + i, y + j, c);
  }
}

// ---------- 5x7 bitmap font ----------
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "\u2014": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
};

function textWidth(text: string, scale: number): number {
  return text.length * 6 * scale - scale;
}

function drawText(text: string, x: number, y: number, scale: number, c: RGB): void {
  let cx = x;
  for (const ch of text) {
    // The bitmap font holds capitals only; fold to upper case so body
    // copy never falls through to the "?" glyph.
    const glyph = FONT[ch.toUpperCase()] ?? FONT["?"];
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row][col] === "1") {
          fillRect(cx + col * scale, y + row * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}

function drawTextCentered(text: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(text, cx - Math.floor(textWidth(text, scale) / 2), y, scale, c);
}

function wrapText(text: string, maxW: number, scale: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur ? cur + " " + w : w;
    if (textWidth(trial, scale) <= maxW) {
      cur = trial;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---------- PNG encoder (deterministic) ----------
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0; // filter: none
    raw.set(img.subarray(y * W * 4, (y + 1) * W * 4), y * (1 + W * 4) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- palette ----------
const PAPER: RGB = [245, 240, 230];
const INK: RGB = [20, 20, 24];
const RED: RGB = [178, 34, 34];
const SKY_TOP: RGB = [35, 36, 71];
const SKY_LOW: RGB = [198, 90, 46];
const SEA: RGB = [16, 28, 42];
const SILH: RGB = [16, 16, 26];
const WIN: RGB = [255, 210, 122];

// ---------- draw the page ----------
// Paper
fillRect(0, 0, W, H, PAPER);
fillRect(0, 0, W, 10, INK);
fillRect(0, H - 10, W, 10, INK);

// Masthead
drawTextCentered("THE WORLD IN ONE DAY", W / 2, 34, 7, INK);
drawTextCentered("THURSDAY, 26 NOVEMBER 2026", W / 2, 108, 3, RED);
hline(48, 976, 142, INK, 3);
hline(48, 976, 150, INK, 1);

// Hero panel: dusk over the Gulf (x 48..976, y 170..600)
const PX = 48;
const PY = 170;
const PW = 928;
const PH = 430;
const HORIZON = PY + 350; // sea line
vgrad(PX, PY, PW, PH, SKY_TOP, SKY_LOW);
// low sun with glow
fillCircle(760, 470, 110, [246, 200, 120], 0.25);
fillCircle(760, 470, 70, [246, 200, 120], 0.35);
fillCircle(760, 470, 34, [246, 217, 160], 1);
// Kuwait Towers silhouette (right side)
for (const [tx, base, top, sr, sy] of [
  [846, 520, 392, 16, 420],
  [884, 520, 372, 19, 404],
  [922, 520, 398, 14, 424],
] as const) {
  fillRect(tx - 4, top, 8, base - top, SILH);
  fillCircle(tx, sy, sr, SILH, 1);
  fillCircle(tx, sy - sr - 12, 5, SILH, 1);
}
// skyline silhouettes (seeded)
let bx = PX + 8;
while (bx < PX + PW - 120) {
  const bw = 26 + Math.floor(rnd() * 42);
  const bh = 40 + Math.floor(rnd() * 78);
  const top = HORIZON - bh;
  fillRect(bx, top, bw, bh, SILH);
  // lit windows
  for (let wy = top + 8; wy < HORIZON - 10; wy += 14) {
    for (let wx = bx + 5; wx < bx + bw - 5; wx += 11) {
      if (rnd() < 0.28) fillRect(wx, wy, 4, 6, WIN);
    }
  }
  bx += bw + 6 + Math.floor(rnd() * 14);
}
// sea
fillRect(PX, HORIZON, PW, PY + PH - HORIZON, SEA);
for (let i = 0; i < 26; i++) {
  const wy = HORIZON + 8 + Math.floor(rnd() * 62);
  const wx = PX + 10 + Math.floor(rnd() * (PW - 160));
  const wl = 30 + Math.floor(rnd() * 90);
  hline(wx, Math.min(wx + wl, PX + PW - 10), wy, [44, 74, 99], 2);
}
// explosion glow at the air-defence site
fillCircle(300, 478, 96, [255, 122, 26], 0.35);
fillCircle(300, 478, 62, [255, 176, 58], 0.55);
fillCircle(300, 478, 34, [255, 224, 138], 0.9);
fillCircle(300, 478, 14, [255, 244, 200], 1);
// smoke rising, hugging the blast column
fillCircle(296, 432, 24, [107, 111, 120], 0.5);
fillCircle(286, 396, 28, [107, 111, 120], 0.45);
fillCircle(306, 360, 22, [120, 124, 133], 0.4);
fillCircle(294, 330, 16, [120, 124, 133], 0.35);
// drones in the sky
function drone(cx: number, cy: number): void {
  fillRect(cx - 13, cy - 4, 26, 8, [13, 13, 18]);
  hline(cx - 26, cx + 26, cy - 10, [13, 13, 18], 3);
  hline(cx - 22, cx + 22, cy + 12, [13, 13, 18], 3);
  vline(cx - 20, cy - 10, cy - 4, [13, 13, 18], 2);
  vline(cx + 20, cy - 10, cy - 4, [13, 13, 18], 2);
  fillCircle(cx + 16, cy, 3, [255, 60, 60], 1);
}
drone(180, 252);
drone(520, 214);
drone(690, 302);
// caption tag on the scene
drawText("KUWAIT CITY", PX + 14, PY + PH - 30, 2, [245, 240, 230]);
// panel frame
hline(PX, PX + PW, PY, INK, 4);
hline(PX, PX + PW, PY + PH, INK, 4);
vline(PX, PY, PY + PH, INK, 4);
vline(PX + PW, PY, PY + PH, INK, 4);

// Headline + deck
drawTextCentered("DRONES OVER KUWAIT", W / 2, 626, 9, INK);
drawTextCentered("TWO ITALIANS KILLED AS IRANIAN DRONES HIT KUWAIT", W / 2, 706, 3, INK);
drawTextCentered("TEHRAN DENIES ROLE AS GULF TENSIONS RISE", W / 2, 736, 3, RED);

// Bottom: three secondary stories
hline(48, 976, 778, INK, 3);
const COLS: { x: number; w: number; kick: string; body: string }[] = [
  {
    x: 48,
    w: 296,
    kick: "PARADE",
    body: "Macy's Thanksgiving parade postponed for the first time in 100 years as a nor'easter lashes the US East Coast.",
  },
  {
    x: 368,
    w: 288,
    kick: "TARIFFS",
    body: "US unveils new tariffs on 14 trading partners, citing overcapacity. China and Brazil push back.",
  },
  {
    x: 680,
    w: 296,
    kick: "EBOLA",
    body: "Ebola cases in DR Congo pass 12,000, the second-largest outbreak on record, as fighting hampers the response.",
  },
];
for (const col of COLS) {
  drawText(col.kick, col.x, 798, 3, RED);
  const lines = wrapText(col.body, col.w, 2);
  let ly = 832;
  for (const line of lines) {
    drawText(line, col.x, ly, 2, INK);
    ly += 20;
  }
}
vline(352, 792, 972, INK, 1);
vline(664, 792, 972, INK, 1);

// Footer
hline(48, 976, 986, INK, 1);
drawTextCentered("SUMMARY OF THE DAY'S WORLD NEWS", W / 2, 996, 2, INK);

// ---------- write ----------
mkdirSync("/output", { recursive: true });
const png = encodePNG();
writeFileSync("/output/entry.png", png);
console.log(`wrote /output/entry.png ${png.length} bytes ${W}x${H}`);
