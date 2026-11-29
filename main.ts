// "The World in One Day" — news-image-20261128
// Draws one 1024x1024 PNG summing up Saturday 28 November 2026's world news.
// Everything is drawn in code: framebuffer + 5x7 bitmap font + hand-written PNG
// encoder (zlib from Node stdlib). No network, no randomness, fully deterministic.
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";
import * as crypto from "node:crypto";

const W = 1024;
const H = 1024;

// ---------- palette ----------
const INK = [18, 24, 38]; // near-black blue
const PAPER = [250, 247, 238]; // warm newsprint
const NAVY = [15, 42, 74]; // masthead
const NAVY2 = [22, 58, 96];
const RED = [178, 34, 34]; // kicker red
const GOLD = [212, 160, 44];
const WHITE = [255, 255, 255];
const GREY = [90, 96, 110];
const LIGHT = [232, 228, 218];
const SKY1 = [58, 110, 165];
const SKY2 = [34, 68, 110];
const DUSK = [52, 44, 74];
const SAND = [214, 186, 138];
const GREEN = [46, 110, 72];
const TEAL = [24, 110, 118];

// ---------- 5x7 bitmap font (uppercase, digits, punctuation) ----------
// Each glyph: 7 rows of 5 pixels, "#" = on.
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
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "$": ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "€": ["00111", "01000", "10000", "11110", "10000", "01000", "00111"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "*": ["00000", "00100", "10101", "01110", "10101", "00100", "00000"],
  "<": ["00010", "00100", "01000", "10000", "01000", "00100", "00010"],
  ">": ["01000", "00100", "00010", "00001", "00010", "00100", "01000"],
};

// ---------- framebuffer ----------
const fb = new Uint8Array(W * H * 3);
function setPx(x: number, y: number, c: number[]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  fb[i] = c[0];
  fb[i + 1] = c[1];
  fb[i + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: number[]): void {
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) setPx(xx, yy, c);
}
function hline(x0: number, x1: number, y: number, c: number[]): void {
  for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) setPx(x, y, c);
}
function vline(x: number, y0: number, y1: number, c: number[]): void {
  for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) setPx(x, y, c);
}
function line(x0: number, y0: number, x1: number, y1: number, c: number[]): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    setPx(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}
function fillCircle(cx: number, cy: number, r: number, c: number[]): void {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r) setPx(cx + x, cy + y, c);
}
function ring(cx: number, cy: number, r: number, c: number[]): void {
  for (let a = 0; a < 360; a += 2) {
    const t = (a * Math.PI) / 180;
    setPx(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c);
  }
}
function fillTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: number[]): void {
  const minX = Math.min(x0, x1, x2);
  const maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2);
  const maxY = Math.max(y0, y1, y2);
  const d = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
  if (d === 0) return;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const a = ((x1 - x) * (y2 - y) - (y1 - y) * (x2 - x)) / d;
      const b = ((x2 - x) * (y0 - y) - (y2 - y) * (x0 - x)) / d;
      const g = 1 - a - b;
      if (a >= 0 && b >= 0 && g >= 0) setPx(x, y, c);
    }
  }
}
// Spiky burst (explosion / sun) centred at (cx,cy).
function burst(cx: number, cy: number, r0: number, r1: number, spikes: number, c: number[]): void {
  for (let s = 0; s < spikes; s++) {
    const a0 = (s * 2 * Math.PI) / spikes;
    const a1 = ((s + 0.5) * 2 * Math.PI) / spikes;
    const a2 = ((s + 1) * 2 * Math.PI) / spikes;
    fillTriangle(
      Math.round(cx + r0 * Math.cos(a0)), Math.round(cy + r0 * Math.sin(a0)),
      Math.round(cx + r1 * Math.cos(a1)), Math.round(cy + r1 * Math.sin(a1)),
      Math.round(cx + r0 * Math.cos(a2)), Math.round(cy + r0 * Math.sin(a2)),
      c
    );
  }
  fillCircle(cx, cy, r0, c);
}

// ---------- text ----------
function drawGlyph(x: number, y: number, ch: string, s: number, c: number[]): void {
  const g = FONT[ch] || FONT["?"];
  for (let r = 0; r < 7; r++)
    for (let col = 0; col < 5; col++)
      if (g[r][col] === "1") fillRect(x + col * s, y + r * s, s, s, c);
}
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawText(x: number, y: number, s: string, scale: number, c: number[]): void {
  const up = s.toUpperCase();
  for (let i = 0; i < up.length; i++) drawGlyph(x + i * 6 * scale, y, up[i], scale, c);
}
function drawTextCentred(cx: number, y: number, s: string, scale: number, c: number[]): void {
  drawText(cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, c);
}
// Wrap text into lines of at most maxChars characters (word boundaries).
function wrap(text: string, maxChars: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur === "") cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += " " + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}
function drawPara(x: number, y: number, text: string, scale: number, maxChars: number, c: number[], lineH: number): number {
  const lines = wrap(text, maxChars);
  for (let i = 0; i < lines.length; i++) drawText(x, y + i * lineH, lines[i], scale, c);
  return y + lines.length * lineH;
}

// ---------- PNG encoder (hand-written chunks; zlib from stdlib) ----------
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(fb.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- story illustrations (each draws inside ox,oy,w=237,h=190) ----------
function drawBlast(ox: number, oy: number): void {
  fillRect(ox, oy, 237, 190, DUSK);
  fillRect(ox, oy + 150, 237, 40, [96, 78, 58]);
  // school building
  fillRect(ox + 28, oy + 108, 96, 44, WHITE);
  fillTriangle(ox + 20, oy + 108, ox + 76, oy + 84, ox + 132, oy + 108, RED);
  fillRect(ox + 66, oy + 128, 20, 24, INK);
  fillRect(ox + 38, oy + 118, 14, 12, SKY1);
  fillRect(ox + 100, oy + 118, 14, 12, SKY1);
  // explosion burst
  burst(ox + 168, oy + 66, 16, 48, 10, [230, 90, 30]);
  burst(ox + 168, oy + 66, 10, 30, 10, GOLD);
  fillCircle(ox + 168, oy + 66, 12, [255, 224, 130]);
  // smoke
  fillCircle(ox + 120, oy + 40, 12, GREY);
  fillCircle(ox + 196, oy + 34, 10, GREY);
  fillCircle(ox + 210, oy + 96, 9, GREY);
}

function drawDrone(ox: number, oy: number): void {
  fillRect(ox, oy, 237, 190, SKY2);
  fillCircle(ox + 40, oy + 34, 14, WHITE);
  fillCircle(ox + 58, oy + 28, 11, WHITE);
  fillCircle(ox + 196, oy + 150, 12, WHITE);
  // dashed flight trail
  for (let i = 0; i < 8; i++) fillRect(ox + 12 + i * 12, oy + 120 - i * 6, 6, 3, WHITE);
  // drone body
  fillRect(ox + 92, oy + 78, 54, 18, INK);
  fillCircle(ox + 119, oy + 87, 7, RED);
  line(ox + 92, oy + 78, ox + 76, oy + 62, INK);
  line(ox + 146, oy + 78, ox + 162, oy + 62, INK);
  line(ox + 92, oy + 96, ox + 76, oy + 112, INK);
  line(ox + 146, oy + 96, ox + 162, oy + 112, INK);
  ring(ox + 74, oy + 60, 10, WHITE);
  ring(ox + 164, oy + 60, 10, WHITE);
  ring(ox + 74, oy + 114, 10, WHITE);
  ring(ox + 164, oy + 114, 10, WHITE);
  // far interception flash
  burst(ox + 204, oy + 44, 6, 20, 8, GOLD);
  fillCircle(ox + 204, oy + 44, 5, WHITE);
}

function drawIntercept(ox: number, oy: number): void {
  fillRect(ox, oy, 237, 190, DUSK);
  // skyline
  fillRect(ox + 8, oy + 110, 34, 80, INK);
  fillRect(ox + 48, oy + 92, 30, 98, INK);
  fillRect(ox + 84, oy + 122, 40, 68, INK);
  fillRect(ox + 130, oy + 100, 34, 90, INK);
  fillRect(ox + 170, oy + 118, 44, 72, INK);
  for (let i = 0; i < 10; i++) fillRect(ox + 14 + (i % 5) * 40, oy + 118 + Math.floor(i / 5) * 34, 6, 8, GOLD);
  // missile streaking up
  line(ox + 60, oy + 150, ox + 150, oy + 46, WHITE);
  line(ox + 62, oy + 152, ox + 152, oy + 48, WHITE);
  fillTriangle(ox + 150, oy + 46, ox + 142, oy + 56, ox + 158, oy + 52, [200, 40, 40]);
  burst(ox + 58, oy + 152, 5, 16, 7, [255, 140, 40]);
  // interception burst
  burst(ox + 178, oy + 56, 9, 28, 9, GOLD);
  fillCircle(ox + 178, oy + 56, 8, WHITE);
}

function drawClinic(ox: number, oy: number): void {
  fillRect(ox, oy, 237, 190, [198, 208, 220]);
  fillRect(ox, oy + 152, 237, 38, [120, 128, 132]);
  // clinic building
  fillRect(ox + 34, oy + 62, 150, 92, WHITE);
  fillRect(ox + 34, oy + 62, 150, 8, RED);
  fillRect(ox + 96, oy + 40, 26, 26, WHITE);
  fillRect(ox + 104, oy + 43, 10, 20, RED);
  fillRect(ox + 99, oy + 48, 20, 10, RED);
  fillRect(ox + 96, oy + 122, 26, 32, INK);
  fillRect(ox + 48, oy + 80, 18, 16, SKY1);
  fillRect(ox + 152, oy + 80, 18, 16, SKY1);
  // ambulance
  fillRect(ox + 156, oy + 128, 66, 26, WHITE);
  fillRect(ox + 178, oy + 133, 16, 16, RED);
  fillRect(ox + 184, oy + 135, 4, 12, WHITE);
  fillRect(ox + 181, oy + 138, 10, 4, WHITE);
  fillCircle(ox + 168, oy + 156, 7, INK);
  fillCircle(ox + 210, oy + 156, 7, INK);
}

function drawTaiwan(ox: number, oy: number): void {
  fillRect(ox, oy, 237, 190, SKY1);
  fillCircle(ox + 200, oy + 34, 18, GOLD);
  // jets
  fillTriangle(ox + 30, oy + 40, ox + 58, oy + 48, ox + 30, oy + 56, INK);
  fillTriangle(ox + 62, oy + 62, ox + 90, oy + 70, ox + 62, oy + 78, INK);
  line(ox + 28, oy + 48, ox + 8, oy + 52, WHITE);
  line(ox + 60, oy + 70, ox + 40, oy + 74, WHITE);
  // ballot box
  fillRect(ox + 84, oy + 104, 70, 66, NAVY);
  fillRect(ox + 84, oy + 104, 70, 10, RED);
  fillRect(ox + 108, oy + 88, 22, 18, WHITE);
  line(ox + 108, oy + 88, ox + 116, oy + 104, GREY);
  fillRect(ox + 96, oy + 132, 46, 8, WHITE);
  fillRect(ox + 96, oy + 146, 46, 8, WHITE);
  // ground
  fillRect(ox, oy + 170, 237, 20, GREEN);
}

function drawSpain(ox: number, oy: number): void {
  fillRect(ox, oy, 237, 190, SAND);
  // parliament
  fillRect(ox + 20, oy + 96, 120, 74, WHITE);
  fillTriangle(ox + 14, oy + 96, ox + 80, oy + 68, ox + 146, oy + 96, RED);
  fillRect(ox + 30, oy + 108, 12, 62, GREY);
  fillRect(ox + 60, oy + 108, 12, 62, GREY);
  fillRect(ox + 90, oy + 108, 12, 62, GREY);
  fillRect(ox + 118, oy + 108, 12, 62, GREY);
  fillRect(ox + 20, oy + 170, 120, 8, GREY);
  // ballot box
  fillRect(ox + 160, oy + 118, 56, 52, NAVY);
  fillRect(ox + 160, oy + 118, 56, 8, GOLD);
  fillRect(ox + 180, oy + 102, 16, 16, WHITE);
  // rising bars
  fillRect(ox + 168, oy + 78, 14, 24, GREY);
  fillRect(ox + 188, oy + 64, 14, 38, SKY1);
  fillRect(ox + 208, oy + 48, 14, 54, RED);
  line(ox + 164, oy + 80, ox + 222, oy + 42, INK);
}

function drawBudget(ox: number, oy: number): void {
  fillRect(ox, oy, 237, 190, NAVY2);
  // dome building
  fillRect(ox + 16, oy + 120, 110, 50, [210, 205, 190]);
  fillCircle(ox + 71, oy + 120, 34, [210, 205, 190]);
  fillRect(ox + 16, oy + 170, 110, 8, [210, 205, 190]);
  for (let i = 0; i < 4; i++) fillRect(ox + 26 + i * 26, oy + 130, 10, 40, INK);
  // big gold coin with euro sign
  fillCircle(ox + 178, oy + 92, 46, GOLD);
  ring(ox + 178, oy + 92, 40, [150, 108, 20]);
  drawGlyph(ox + 168, oy + 74, "€", 4, NAVY);
  // falling arrow (EU summit fails)
  line(ox + 150, oy + 158, ox + 196, oy + 178, RED);
  line(ox + 196, oy + 178, ox + 196, oy + 166, RED);
  line(ox + 196, oy + 178, ox + 184, oy + 178, RED);
  fillRect(ox + 140, oy + 178, 76, 4, RED);
}

function drawCourt(ox: number, oy: number): void {
  fillRect(ox, oy, 237, 190, [188, 178, 158]);
  // courthouse
  fillRect(ox + 44, oy + 96, 150, 74, WHITE);
  fillTriangle(ox + 38, oy + 96, ox + 119, oy + 66, ox + 200, oy + 96, NAVY);
  fillRect(ox + 56, oy + 108, 14, 62, GREY);
  fillRect(ox + 96, oy + 108, 14, 62, GREY);
  fillRect(ox + 136, oy + 108, 14, 62, GREY);
  fillRect(ox + 168, oy + 108, 14, 62, GREY);
  fillRect(ox + 44, oy + 170, 150, 8, GREY);
  // gavel
  fillRect(ox + 30, oy + 36, 44, 14, [120, 72, 32]);
  line(ox + 74, oy + 43, ox + 104, oy + 24, [120, 72, 32]);
  line(ox + 74, oy + 43, ox + 104, oy + 26, [120, 72, 32]);
  fillRect(ox + 96, oy + 52, 26, 8, [120, 72, 32]);
}

// ---------- stories ----------
type Story = {
  kicker: string;
  headline: string;
  body: string;
  draw: (ox: number, oy: number) => void;
};
const STORIES: Story[] = [
  {
    kicker: "AFGHANISTAN",
    headline: "BLAST BESIDE A SCHOOL IN KUNAR",
    body: "Mine depot blast kills 7 pupils, hurts up to 99.",
    draw: drawBlast,
  },
  {
    kicker: "UKRAINE WAR",
    headline: "RUSSIA CLAIMS RECORD 1,246 DRONES DOWNED",
    body: "Kyiv proposes a Black Sea ceasefire.",
    draw: drawDrone,
  },
  {
    kicker: "YEMEN / SAUDI",
    headline: "HOUTHI MISSILE AT RIYADH INTERCEPTED",
    body: "Saudi strikes kill 11 in Yemen.",
    draw: drawIntercept,
  },
  {
    kicker: "GAZA",
    headline: "ISRAELI STRIKE KILLS TWO MSF STAFF",
    body: "Attack outside a clinic in Gaza.",
    draw: drawClinic,
  },
  {
    kicker: "TAIWAN",
    headline: "TAIWAN VOTES UNDER CHINA'S SHADOW",
    body: "Local polls and a nuclear vote; 33 jets tracked.",
    draw: drawTaiwan,
  },
  {
    kicker: "SPAIN",
    headline: "SPAIN HEADS TO SNAP ELECTION",
    body: "Right leads in the polls on Sunday's vote.",
    draw: drawSpain,
  },
  {
    kicker: "GERMANY / EU",
    headline: "GERMANY PASSES RECORD 556BN BUDGET",
    body: "Bundestag backs a record 556bn euro budget for 2027. EU summit fails.",
    draw: drawBudget,
  },
  {
    kicker: "KENYA",
    headline: "CULT LEADER GUILTY OVER 123 DEATHS",
    body: "Paul Mackenzie convicted in Kenya.",
    draw: drawCourt,
  },
];

const FOOTER_BRIEFS: string[] = [
  "PERU HELICOPTER CRASH KILLS 8",
  "MYANMAR AIR STRIKE HITS WEDDING, ABOUT 20 DEAD",
  "CONSERVATIVES WIN BIG IN VICTORIA",
  "US DISABLES SHIP BREAKING IRAN BLOCKADE",
  "UGANDA STARTS FIRST AFRICAN MRNA EBOLA VACCINE TRIAL",
  "MARKETS REBOUND, S&P UP 1.6%",
];

// ---------- layout ----------
function drawMasthead(): void {
  fillRect(0, 0, W, 118, NAVY);
  drawTextCentred(512, 16, "THE WORLD IN ONE DAY", 5, WHITE);
  fillRect(312, 60, 400, 3, GOLD);
  drawTextCentred(512, 70, "SATURDAY, 28 NOVEMBER 2026", 3, WHITE);
  drawTextCentred(512, 96, "EIGHT STORIES FROM AROUND THE WORLD", 2, [196, 204, 216]);
}

function drawPanel(px: number, py: number, s: Story): void {
  // border + background
  fillRect(px, py, 241, 395, INK);
  fillRect(px + 2, py + 2, 237, 391, WHITE);
  // illustration
  s.draw(px + 2, py + 2);
  // kicker
  drawText(px + 10, py + 204, s.kicker, 2, RED);
  // headline (up to 3 lines)
  const headLines = wrap(s.headline, 18);
  for (let i = 0; i < Math.min(headLines.length, 3); i++)
    drawText(px + 10, py + 226 + i * 17, headLines[i], 2, INK);
  // rule
  fillRect(px + 10, py + 283, 221, 2, LIGHT);
  // body (up to 4 lines)
  const bodyLines = wrap(s.body, 18);
  for (let i = 0; i < Math.min(bodyLines.length, 4); i++)
    drawText(px + 10, py + 294 + i * 16, bodyLines[i], 2, [70, 76, 90]);
}

function drawFooter(): void {
  fillRect(0, 944, W, 80, NAVY);
  drawText(16, 954, "ALSO TODAY", 2, GOLD);
  const colX = [16, 350, 684];
  for (let i = 0; i < FOOTER_BRIEFS.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    drawText(colX[col], 978 + row * 18, FOOTER_BRIEFS[i], 1, WHITE);
  }
  drawTextCentred(512, 1012, "ALL FIGURES AS REPORTED ON 28 NOVEMBER 2026", 1, [170, 178, 190]);
}

function main(): void {
  fillRect(0, 0, W, H, PAPER);
  drawMasthead();
  const xs = [12, 265, 518, 771];
  const ys = [130, 537];
  for (let i = 0; i < STORIES.length; i++) {
    drawPanel(xs[i % 4], ys[Math.floor(i / 4)], STORIES[i]);
  }
  drawFooter();
  const png = encodePNG();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "entry.png");
  fs.writeFileSync(outPath, png);
  const hash = crypto.createHash("sha256").update(png).digest("hex");
  console.log(`wrote ${outPath} ${png.length} bytes sha256=${hash}`);
}

main();
