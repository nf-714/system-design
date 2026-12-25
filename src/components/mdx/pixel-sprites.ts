import type { NodeKind, Tone } from "@/lib/pixel-scene";

/**
 * The pixel art component set. Every sprite is drawn pixel by pixel with flat
 * colours: a light top, a mid left face, a dark right face, one dark outline.
 * Nothing here depends on the browser, so the same art can be exported.
 */

/** 0xRRGGBB, or EMPTY. */
type Color = number;
const EMPTY = -1;

/** Lit edge, top, left face, right face, outline. */
type Ramp = readonly [shine: Color, top: Color, left: Color, right: Color, line: Color];

const STEEL: Ramp = [0xe6eefa, 0xb4c3da, 0x8194b4, 0x566788, 0x151b2c];
const SLATE: Ramp = [0x7f90b3, 0x4d5b7c, 0x36425f, 0x262f47, 0x10141f];
const BLUE: Ramp = [0xd0ebff, 0x74bdff, 0x3f86e0, 0x2a5bb0, 0x101d40];
const TEAL: Ramp = [0xc9fff6, 0x5fdccf, 0x2ca8a4, 0x1c7480, 0x0a2b36];
const GREEN: Ramp = [0xd2ffe3, 0x6fe3a1, 0x35b377, 0x1f8061, 0x0b3029];
const AMBER: Ramp = [0xfff4c4, 0xffd060, 0xee9d35, 0xba6b27, 0x40200f];
const PINK: Ramp = [0xffe0f1, 0xff9bcb, 0xe0629f, 0xa54080, 0x381231];
const VIOLET: Ramp = [0xece4ff, 0xbda5ff, 0x8f70ea, 0x6248b8, 0x1f1748];
const RED: Ramp = [0xffdde0, 0xff8f97, 0xe5525f, 0xa8324d, 0x3d0f1f];
const PAPER: Ramp = [0xffffff, 0xf8f1e3, 0xe9dfcb, 0xb9ab95, 0x332b2b];

const SCREEN = 0x101a33;
const VOID = 0x0c101b;

const TONE_RAMP: Record<Exclude<Tone, "none" | "off">, Ramp> = {
  accent: BLUE,
  ok: GREEN,
  warn: AMBER,
  bad: RED,
};

const HOME_RAMP: Record<NodeKind, Ramp> = {
  box: TEAL,
  server: TEAL,
  db: GREEN,
  cache: AMBER,
  client: BLUE,
  phone: BLUE,
  user: BLUE,
  queue: PINK,
  log: PINK,
  stack: AMBER,
  bar: BLUE,
  doc: BLUE,
  gate: VIOLET,
  router: VIOLET,
  clock: AMBER,
  lock: AMBER,
  cloud: BLUE,
  globe: VIOLET,
};

const SIZE_X = 76;
const SIZE_Y = 104;
/** Where a node's position lands inside the sprite: the centre of its base. */
const ORIGIN_X = 38;
const ORIGIN_Y = 82;

export interface Sprite {
  width: number;
  height: number;
  originX: number;
  originY: number;
  /** Row by row, 0xRRGGBB or -1 for see-through. */
  pixels: Int32Array;
}

class Grid {
  readonly pixels = new Int32Array(SIZE_X * SIZE_Y).fill(EMPTY);

  /** Coordinates are relative to the centre of the base. */
  set(x: number, y: number, color: Color) {
    const gx = Math.round(x) + ORIGIN_X;
    const gy = Math.round(y) + ORIGIN_Y;
    if (color === EMPTY || gx < 0 || gy < 0 || gx >= SIZE_X || gy >= SIZE_Y) return;
    this.pixels[gy * SIZE_X + gx] = color;
  }

  /** Adds a one-pixel outline around everything drawn so far. */
  outline(color: Color) {
    const before = this.pixels.slice();
    const filled = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < SIZE_X && y < SIZE_Y && before[y * SIZE_X + x] !== EMPTY;
    for (let y = 0; y < SIZE_Y; y++) {
      for (let x = 0; x < SIZE_X; x++) {
        if (filled(x, y)) continue;
        if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) {
          this.pixels[y * SIZE_X + x] = color;
        }
      }
    }
    return this;
  }

  /** Puts another drawing on top. */
  stamp(other: Grid) {
    other.pixels.forEach((color, i) => {
      if (color !== EMPTY) this.pixels[i] = color;
    });
    return this;
  }

  art(rows: string[], left: number, top: number, colors: Record<string, Color>) {
    rows.forEach((row, y) =>
      [...row].forEach((key, x) => {
        if (key in colors) this.set(left + x, top + y, colors[key]);
      }),
    );
  }
}

type Face = (along: number, up: number) => Color | null;

interface Block {
  /** Centre of the base, and how far it floats above the ground. */
  x?: number;
  y?: number;
  z?: number;
  /** Width of the left and right faces on screen, and the height. */
  w: number;
  d: number;
  h: number;
  ramp: Ramp;
  /** Painted details; null keeps the plain face. */
  left?: Face;
  right?: Face;
  top?: Face;
}

/** An isometric block whose faces can carry flat pixel drawings. */
function block(grid: Grid, { x = 0, y = 0, z = 0, w, d, h, ramp, ...paint }: Block) {
  const [shine, top, left, right] = ramp;
  const fx = Math.round(x + (w - d) / 2);
  const fy = Math.round(y + (w + d) / 4 - z);

  for (let c = 0; c < w + d; c++) {
    const px = fx - w + c;
    const front = c < w ? fy - ((w - 1 - c) >> 1) : fy - ((c - w) >> 1);
    const leftY = fy - ((w - 1) >> 1);
    const back = c < d ? leftY - (c >> 1) : leftY - ((d - 1) >> 1) + ((c - d) >> 1);
    for (let py = back - h; py <= front - h; py++) {
      const up = fy - h - py;
      const across = px - fx + 0.5;
      const i = Math.floor(up - across / 2);
      const j = Math.floor(up + across / 2);
      grid.set(px, py, paint.top?.(i, j) ?? top);
    }
  }
  for (let u = 0; u < w; u++) {
    for (let v = 0; v < h; v++) {
      const plain = v === h - 1 ? shine : left;
      grid.set(fx - w + u, fy - ((w - 1 - u) >> 1) - v, paint.left?.(u, v) ?? plain);
    }
  }
  for (let u = 0; u < d; u++) {
    for (let v = 0; v < h; v++) {
      const plain = v === h - 1 ? top : right;
      grid.set(fx + u, fy - (u >> 1) - v, paint.right?.(u, v) ?? plain);
    }
  }
}

/** A round can, shaded in vertical bands. */
function can(grid: Grid, z: number, r: number, h: number, ramp: Ramp, stripe?: Color) {
  const [shine, top, left, right] = ramp;
  const rim = (x: number) => Math.round((r / 2) * Math.sqrt(Math.max(0, 1 - ((x + 0.5) / r) ** 2)));
  for (let x = -r; x < r; x++) {
    const turn = (x + r) / (2 * r);
    const side = turn < 0.1 ? right : turn < 0.2 ? left : turn < 0.3 ? shine : turn < 0.42 ? top : turn < 0.72 ? left : right;
    const e = rim(x);
    for (let v = 0; v < h; v++) {
      const color = v === h - 1 ? (turn < 0.72 ? shine : top) : v === 0 ? right : side;
      grid.set(x, e - z - v, stripe !== undefined && v === Math.floor(h / 2) && turn > 0.46 && turn < 0.66 ? stripe : color);
    }
    for (let y = -e; y < e; y++) grid.set(x, y - z - h + 1, top);
  }
}

function disc(grid: Grid, cx: number, cy: number, r: number, paint: (x: number, y: number, d: number) => Color) {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y);
      if (d <= r + 0.35) grid.set(cx + x, cy + y, paint(x, y, d));
    }
  }
}

const inside = (n: number, from: number, to: number) => n >= from && n <= to;

/** Reads a small drawing laid flat on a face, bottom-left at (u0, v0). */
function glyph(rows: string[], u0: number, v0: number) {
  return (u: number, v: number) => rows[rows.length - 1 - (v - v0)]?.[u - u0] === "#";
}

const BOLT = ["....##", "...##.", "..##..", ".#####", "...##.", "..##..", ".##...", ".#...."];
const KEYHOLE = [".##.", "####", ".##.", ".##.", ".##."];

const PERSON = [
  "....hhhhhhh....",
  "...hHHHhhhhh...",
  "..hHHhhhhhhhh..",
  "..hHhhhhhhhhh..",
  "..hhsssssshhh..",
  "..hsssssssshh..",
  "..hssesssesSh..",
  "..sssesssesSs..",
  "...ssssssssS...",
  "...sssmmmsSS...",
  "....sssssSS....",
  ".....sSSSS.....",
  "...BBBnnnbbd...",
  "..BBbbbnbbbdd..",
  ".BBbbbbbbbbbdd.",
  ".Bbdbbbbbbbdbd.",
  ".Bbdbbbbbbbdbd.",
  ".bbdbbbbbbbddd.",
  ".bbdbbbbbbbddd.",
  ".ssdbbbbbbddSS.",
  ".ss.ppppPPP.SS.",
  "....ppppPPP....",
  "....ppp.PPP....",
  "....ppp.PPP....",
  "....ppp.PPP....",
  "...www..wwww...",
  "...wwww.wwww...",
];

const CROSS = [
  "##.....##",
  "###...###",
  ".###.###.",
  "..#####..",
  "...###...",
  "..#####..",
  ".###.###.",
  "###...###",
  "##.....##",
];
const ARROWS = [
  "......#...",
  "......##..",
  "#########.",
  "......##..",
  "......#...",
  "...#......",
  "..##......",
  ".#########",
  "..##......",
  "...#......",
];

function body(kind: NodeKind, glow: Ramp, active: boolean, fill: number, capacity: number): Grid {
  const g = new Grid();
  /** Stands and feet, outlined on their own in a neutral colour. */
  const base = new Grid();
  const [shine, light, mid, deep] = glow;

  switch (kind) {
    case "server":
      block(g, {
        w: 22, d: 22, h: 30, ramp: STEEL,
        left: (u, v) => {
          if (u < 2 || u > 19 || v < 2 || v > 27) return null;
          const row = (v - 2) % 6;
          if (row === 5) return VOID;
          if (row === 4) return SLATE[1];
          if (row === 0) return SLATE[3];
          if (inside(u, 4, 5) && row === 2) return shine;
          if (inside(u, 7, 8) && row === 2) return Math.floor(v / 6) % 2 ? light : mid;
          if (u > 10 && u < 18 && u % 2 && row !== 0) return VOID;
          return SLATE[2];
        },
        right: (u, v) => (inside(u, 4, 17) && inside(v, 5, 24) && v % 3 === 0 ? STEEL[4] : null),
        top: (i, j) => {
          const edge = Math.min(i, j, 21 - i, 21 - j);
          return edge === 3 ? STEEL[2] : edge > 3 ? SLATE[1] : null;
        },
      });
      break;

    case "db":
      for (let i = 0; i < 3; i++) {
        can(g, i * 10, 20, 9, glow, shine);
        if (i < 2) can(g, i * 10 + 9, 18, 1, [deep, deep, deep, deep, deep]);
      }
      for (let x = -13; x < 13; x++) {
        const e = Math.round(6.5 * Math.sqrt(1 - ((x + 0.5) / 13) ** 2));
        for (let y = -e; y < e; y++) g.set(x, y - 28, y === -e || (y === -e + 1 && Math.abs(x) > 8) ? mid : shine);
      }
      break;

    case "cache": {
      const bolt = glyph(BOLT, 8, 5);
      for (let i = 0; i < 5; i++) {
        block(base, { x: -15 + i * 4, y: 4.5 + i * 2, w: 2, d: 3, h: 3, ramp: STEEL });
        block(base, { x: 15 - i * 4, y: 4.5 + i * 2, w: 3, d: 2, h: 3, ramp: STEEL });
      }
      block(base, { z: 2, w: 21, d: 21, h: 4, ramp: SLATE });
      block(g, {
        z: 6, w: 18, d: 18, h: 16, ramp: glow,
        left: (u, v) => (bolt(u, v) ? 0xffffff : null),
        right: (u, v) => (inside(u, 4, 13) && (v === 5 || v === 8 || v === 11) ? glow[4] : null),
        top: (i, j) => {
          const edge = Math.min(i, j, 17 - i, 17 - j);
          return edge === 3 ? mid : edge > 3 ? shine : null;
        },
      });
      break;
    }

    case "client":
      block(g, { x: 5, y: 5, w: 26, d: 11, h: 2, ramp: STEEL, top: (i, j) => (inside(j, 2, 8) && inside(i, 2, 23) ? (i % 3 === 0 || j % 3 === 0 ? STEEL[2] : SLATE[1]) : null) });
      block(g, { x: -1, y: -5, w: 10, d: 6, h: 5, ramp: SLATE });
      block(g, {
        x: -2, y: -5, z: 5, w: 34, d: 4, h: 25, ramp: STEEL,
        left: (u, v) => {
          if (u < 2 || u > 31 || v < 3 || v > 22) return null;
          if (v > 19) return u === 4 || u === 6 ? 0xffffff : mid;
          if (inside(u, 4, 11) && inside(v, 6, 16)) return v > 13 ? light : deep;
          if (inside(u, 14, 28) && v === 16) return shine;
          if (inside(u, 14, 25) && v === 13) return light;
          if (inside(u, 14, 27) && v === 10) return light;
          if (inside(u, 14, 20) && inside(v, 5, 7)) return AMBER[1];
          return SCREEN;
        },
      });
      break;

    case "phone":
      block(g, {
        w: 21, d: 5, h: 36, ramp: STEEL,
        left: (u, v) => {
          if (u < 2 || u > 18 || v < 3 || v > 33) return null;
          if (v > 30) return inside(u, 8, 12) && v === 32 ? VOID : mid;
          if (inside(u, 4, 12) && inside(v, 23, 28)) return light;
          if (inside(u, 8, 16) && inside(v, 15, 20)) return shine;
          if (inside(u, 4, 13) && inside(v, 7, 12)) return light;
          return SCREEN;
        },
      });
      break;

    case "user": {
      g.art(PERSON, -7, -20, {
        h: 0x5b3a4a, H: 0x8a5a62, s: 0xf0b88f, S: 0xcf8f70, e: 0x2a1c2c, m: 0xb0605a,
        n: 0xcf8f70, B: light, b: mid, d: deep, p: SLATE[1], P: SLATE[2], w: 0xe6eefa,
      });
      break;
    }

    case "queue":
    case "log": {
      const cells = Math.max(1, capacity || 6);
      const size = Math.min(9, Math.floor(46 / cells));
      const length = cells * size;
      const tape = kind === "log";
      block(g, {
        w: length + 4, d: 15, h: 7, ramp: active ? glow : STEEL,
        left: (u, v) => (inside(v, 1, 4) && u > 1 && u < length + 2 ? ((u - 2) % 6 < 4 ? (v === 4 ? SLATE[0] : SLATE[1]) : VOID) : null),
        top: (i, j) => (inside(j, 2, 12) ? (i % 4 === 0 ? SLATE[1] : SLATE[2]) : null),
      });
      for (let n = 0; n < fill; n++) {
        const along = -length / 2 + size / 2 + n * size;
        const newest = n === fill - 1;
        block(g, tape
          ? {
              x: along, y: along / 2, z: 7, w: size - 1, d: 11, h: 3, ramp: newest ? glow : PAPER,
              top: (i, j) => (inside(j, 3, 7) && i === Math.floor(size / 2) - 1 ? (newest ? deep : PAPER[3]) : null),
            }
          : {
              x: along, y: along / 2, z: 7, w: size - 1, d: 9, h: 8, ramp: glow,
              top: (_, j) => (inside(j, 3, 5) ? shine : null),
              right: (u, v) => (inside(u, 3, 5) && v > 4 ? light : null),
            });
      }
      break;
    }

    case "stack":
      block(base, { w: 19, d: 19, h: 3, ramp: SLATE });
      for (let n = 0; n < fill; n++) can(g, 3 + n * 4, 14, 4, glow);
      if (fill) {
        for (let x = -7; x < 7; x++) {
          const e = Math.round(3.5 * Math.sqrt(1 - ((x + 0.5) / 7) ** 2));
          for (let y = -e; y < e; y++) g.set(x, y - 6 - (fill - 1) * 4, shine);
        }
      }
      break;

    case "bar": {
      const tall = Math.max(1, capacity) * 4;
      block(base, { w: 18, d: 18, h: 4, ramp: SLATE });
      block(g, {
        z: 4, w: 14, d: 14, h: tall, ramp: SLATE,
        left: (u, v) => {
          if (v < fill * 4) return v === fill * 4 - 1 ? shine : u < 3 ? light : mid;
          return v === tall - 1 ? null : v % 4 === 3 && u > 8 ? SLATE[0] : SLATE[3];
        },
        right: (u, v) => {
          if (v < fill * 4) return v === fill * 4 - 1 ? light : deep;
          return v === tall - 1 ? null : VOID;
        },
        top: (i, j) => (Math.min(i, j, 13 - i, 13 - j) > 1 ? (fill >= capacity && capacity ? light : VOID) : null),
      });
      break;
    }

    case "doc":
      block(g, { x: 4, y: 2, w: 24, d: 4, h: 28, ramp: PAPER });
      block(g, {
        x: -3, y: 4, w: 24, d: 3, h: 32, ramp: PAPER,
        left: (u, v) => {
          if (u + v > 48) return u + v === 49 ? PAPER[3] : EMPTY;
          if (inside(u, 3, 11) && inside(v, 23, 26)) return mid;
          if (v % 4 === 3 && inside(v, 5, 20) && u > 2 && u < (v === 7 ? 13 : 21)) return v === 19 ? light : PAPER[3];
          return null;
        },
        right: (_, v) => (v > 24 ? EMPTY : null),
        top: () => EMPTY,
      });
      break;

    case "gate": {
      const arch = (u: number, v: number) =>
        inside(u, 6, 19) && v < 21 && !(v > 17 && (u < 9 || u > 16)) && !(v > 15 && (u < 7 || u > 18)) && !(v > 19 && (u < 11 || u > 14));
      block(g, {
        x: 2, y: 2, w: 26, d: 14, h: 28, ramp: glow,
        left: (u, v) => {
          if (arch(u, v)) {
            if (inside(u, 11, 14) && v < 15) return v % 4 < 2 ? shine : light;
            return VOID;
          }
          if (arch(u - 1, v) || arch(u + 1, v) || arch(u, v - 1)) return shine;
          if (v % 7 === 0 && v > 0) return deep;
          return null;
        },
        right: (u, v) => (v % 7 === 0 && v > 0 ? glow[4] : null),
      });
      for (const n of [-10, 0, 10]) {
        block(g, { x: 2 + n, y: 2 + n / 2, z: 28, w: 5, d: 14, h: 5, ramp: glow });
      }
      break;
    }

    case "router": {
      const arrows = glyph(ARROWS, 8, 3);
      for (const [ax, ay] of [[-13, -4], [11, -8]]) {
        block(g, { x: ax, y: ay, z: 14, w: 2, d: 2, h: 16, ramp: STEEL });
        disc(g, ax, ay - 31, 2, (x, y) => (x + y < 0 ? shine : mid));
      }
      block(g, {
        w: 25, d: 19, h: 16, ramp: glow,
        left: (u, v) => (arrows(u, v) ? 0xffffff : u === 3 && v > 3 && v < 12 && v % 3 !== 0 ? shine : null),
        right: (u, v) => (inside(v, 4, 8) && inside(u, 3, 15) && u % 5 !== 2 ? VOID : null),
        top: (i, j) => {
          const edge = Math.min(i, j, 24 - i, 18 - j);
          return edge === 3 ? mid : null;
        },
      });
      break;
    }

    case "clock": {
      block(base, { x: -7, y: 3, w: 5, d: 4, h: 3, ramp: SLATE });
      block(base, { x: 8, y: 3, w: 5, d: 4, h: 3, ramp: SLATE });
      disc(g, -9, -30, 5, (x, y) => (x + y < -3 ? shine : x > 1 ? mid : light));
      disc(g, 10, -30, 5, (x, y) => (x + y < -3 ? shine : x > 1 ? deep : mid));
      for (const s of [3, 2, 1]) disc(g, s, -16, 15, () => deep);
      disc(g, 0, -16, 15, (x, y, d) => {
        if (d > 11.6) return x + y < -8 ? shine : x + y > 10 ? mid : light;
        if (d > 10.6) return PAPER[3];
        if ((x === 0 && Math.abs(y) > 7) || (y === 0 && Math.abs(x) > 7)) return SLATE[2];
        if (inside(x, 0, 1) && inside(y, -7, 1)) return SLATE[4];
        if (inside(y, 0, 1) && inside(x, 0, 6)) return RED[2];
        return x + y > 6 ? PAPER[2] : PAPER[0];
      });
      break;
    }

    case "lock": {
      const hole = glyph(KEYHOLE, 10, 6);
      for (let deg = 180; deg <= 360; deg += 2) {
        const a = (deg * Math.PI) / 180;
        for (let r = 6; r <= 9.5; r += 0.5) {
          const color = r > 8.6 ? STEEL[0] : r > 7 ? STEEL[1] : STEEL[3];
          g.set(Math.cos(a) * r, -27 + Math.sin(a) * r, color);
        }
      }
      for (let y = -27; y < -12; y++) {
        for (const s of [-9, 6]) [0, 1, 2, 3].forEach((n) => g.set(s + n, y, STEEL[n === 0 ? 0 : n < 3 ? 1 : 3]));
      }
      block(g, {
        w: 24, d: 13, h: 20, ramp: glow,
        left: (u, v) => {
          if (hole(u, v)) return glow[4];
          if (v === 1 || (u === 1 && v < 19)) return light;
          return null;
        },
      });
      break;
    }

    case "cloud":
    case "globe":
      if (kind === "cloud") {
        const puffs = [[-12, -10, 9], [0, -17, 12], [12, -11, 9], [-4, -8, 9], [6, -8, 9]] as const;
        for (const [px, py, r] of puffs) disc(g, px, py, r, () => 0xe4effb);
        for (const [px, py, r] of puffs) disc(g, px - 1, py - 2, r - 2, () => 0xffffff);
        const base = g.pixels.slice();
        for (let y = -16; y <= 1; y++) {
          for (let x = -24; x <= 24; x++) {
            const at = (y + ORIGIN_Y) * SIZE_X + x + ORIGIN_X;
            if (base[at] === EMPTY) continue;
            const edge = Math.round(1.4 * Math.sin(x / 3));
            if (y + edge > -3) g.set(x, y, mid);
            else if (y + edge > -8) g.set(x, y, light);
          }
        }
        break;
      }
      block(base, { w: 16, d: 16, h: 3, ramp: SLATE });
      block(base, { z: 3, w: 6, d: 6, h: 4, ramp: STEEL });
      disc(g, 0, -20, 16, (x, y, d) => {
        const lon = x / Math.sqrt(Math.max(1, 256 - y * y));
        if (d > 15.2 && x + y > 6) return deep;
        if (Math.abs(y) < 0.5 || Math.abs(Math.abs(y) - 8) < 0.5) return shine;
        if (Math.abs(x) < 0.5 || Math.abs(Math.abs(lon) - 0.55) < 0.04) return shine;
        return x + y < -9 ? light : x + y > 9 ? deep : mid;
      });
      break;

    default:
      block(g, {
        w: 21, d: 21, h: 21, ramp: glow,
        left: (u, v) => {
          const edge = Math.min(u, v, 20 - u, 20 - v);
          if (edge === 3) return u === 3 || v === 17 ? deep : light;
          if (inside(u, 7, 13) && inside(v, 7, 13)) return v === 13 ? shine : light;
          return null;
        },
        right: (u, v) => (Math.min(u, v, 20 - u, 20 - v) === 3 ? glow[4] : null),
        top: (i, j) => {
          const edge = Math.min(i, j, 20 - i, 20 - j);
          return edge === 3 ? mid : edge > 6 ? shine : null;
        },
      });
  }
  const line =
    kind === "server" || kind === "client" || kind === "phone"
      ? STEEL[4]
      : kind === "cloud"
        ? BLUE[4]
        : kind === "doc"
          ? PAPER[4]
          : glow[4];
  return base.outline(SLATE[4]).stamp(g.outline(line));
}

function blend(a: Color, b: Color, t: number): Color {
  return [16, 8, 0].reduce((sum, bits) => {
    const x = (a >> bits) & 255;
    const y = (b >> bits) & 255;
    return sum + (Math.round(x + (y - x) * t) << bits);
  }, 0);
}

function gray(color: Color): Color {
  const level = Math.round(((color >> 16) & 255) * 0.3 + ((color >> 8) & 255) * 0.59 + (color & 255) * 0.11);
  return blend((level << 16) | (level << 8) | level, 0x2a3044, 0.45);
}

const cache = new Map<string, Sprite>();

export function spriteFor(kind: NodeKind, tone: Tone, fill = 0, capacity = 0): Sprite {
  const key = `${kind}/${tone}/${fill}/${capacity}`;
  const known = cache.get(key);
  if (known) return known;

  const active = tone !== "none" && tone !== "off";
  const glow = active ? TONE_RAMP[tone] : HOME_RAMP[kind];
  const art = body(kind, glow, active, fill, capacity);

  // Every component stands on a tile, which lights up in the colour of its state.
  // Conveyors are long and stand on the floor, so they light up themselves.
  const grid = new Grid();
  if (kind !== "queue" && kind !== "log") {
    const size = kind === "user" ? 20 : 25;
    block(grid, {
      z: -4, w: size, d: size, h: 4, ramp: active ? glow : SLATE,
      top: (i, j) => {
        const edge = Math.min(i, j, size - 1 - i, size - 1 - j);
        return edge < 2 ? null : active ? glow[3] : SLATE[2];
      },
    });
    grid.outline(active ? glow[4] : SLATE[4]);
  }
  grid.stamp(art);

  if (tone === "off") {
    grid.pixels.forEach((color, i) => {
      if (color !== EMPTY) grid.pixels[i] = gray(color);
    });
    const badge = new Grid();
    badge.art(CROSS, -4, -20, { "#": RED[2] });
    grid.stamp(badge.outline(0xffffff).outline(RED[4]));
  }

  const sprite = { width: SIZE_X, height: SIZE_Y, originX: ORIGIN_X, originY: ORIGIN_Y, pixels: grid.pixels };
  cache.set(key, sprite);
  return sprite;
}

const ENVELOPE = [
  "sttttttttts",
  "tsltttttlst",
  "ttslttttstt",
  "tttsltlsttt",
  "ttttsssttmm",
  "tttttttttmm",
  "ttmmmmmmmmm",
];

/** The little letter that travels along a line. */
export function parcel(tone: Tone): Sprite {
  const key = `parcel/${tone}`;
  const known = cache.get(key);
  if (known) return known;
  const ramp = tone === "none" || tone === "off" ? BLUE : TONE_RAMP[tone];
  const grid = new Grid();
  grid.art(ENVELOPE, -5, -6, { s: ramp[3], t: ramp[0], l: ramp[1], m: ramp[1] });
  const sprite = { width: SIZE_X, height: SIZE_Y, originX: ORIGIN_X, originY: ORIGIN_Y, pixels: grid.outline(ramp[4]).pixels };
  cache.set(key, sprite);
  return sprite;
}

const heights = new Map<string, number>();

/** How far a component reaches above its base, counting a full stack or bar. */
export function heightOf(kind: NodeKind, capacity: number): number {
  const key = `${kind}/${capacity}`;
  const known = heights.get(key);
  if (known !== undefined) return known;
  const { pixels } = spriteFor(kind, "none", capacity, capacity);
  const first = pixels.findIndex((color) => color !== EMPTY);
  const height = ORIGIN_Y - Math.floor(first / SIZE_X);
  heights.set(key, height);
  return height;
}
