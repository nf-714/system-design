/**
 * The illustrated floor behind every pixel diagram: isometric paving in a pool
 * of blue light, shaded only with ordered dithering so no patch looks flat.
 */

type Rgb = [number, number, number];

/** Floor dots are this many scene pixels wide, so they read as chunkier than the blocks. */
export const CELL = 2;
/** Width of one paving slab, in cells. Slabs are half as tall, like the blocks. */
const SLAB = 32;

export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** From unlit floor to the brightest part of the light. */
const NIGHT: Rgb[] = [[20, 20, 20], [27, 30, 38], [33, 43, 63], [40, 61, 99]];
const DAY: Rgb[] = [[250, 251, 253], [235, 240, 249], [216, 227, 245], [194, 211, 239]];

/** Steady pseudo-random number from 0 to 1 for a slab. */
function chance(a: number, b: number): number {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/** What is carved into a slab, as a change in brightness at one point of it. */
function carving(style: number, u: number, v: number): number {
  const edge = Math.min(u, v, SLAB - 1 - u, SLAB - 1 - v);
  // An inset square with a bright centre, like a lamp in the floor.
  if (style < 0.09) return edge >= 11 ? 1.7 : edge === 7 || edge === 8 ? 1.2 : 0;
  // A vent.
  if (style < 0.2) return edge > 6 && v % 6 < 2 ? -1.1 : 0;
  // A bolt in each corner.
  if (style < 0.42) {
    const near = (n: number) => (n > 4 && n < 8) || (n > SLAB - 9 && n < SLAB - 5);
    return near(u) && near(v) ? 1.2 : 0;
  }
  // A cross-cut slab.
  if (style < 0.56) return Math.abs(u - SLAB / 2) < 1 || Math.abs(v - SLAB / 2) < 1 ? -0.9 : 0;
  return 0;
}

export interface Light {
  /** Centre of the light and its reach, as shares of the width and height. */
  x: number;
  y: number;
  reachX: number;
  reachY: number;
}
const CENTRED: Light = { x: 0.5, y: 0.55, reachX: 0.62, reachY: 0.75 };

/** RGBA pixels for a floor of this size. */
export function paintBackdrop(
  width: number,
  height: number,
  dark: boolean,
  light: Light = CENTRED,
): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(width * height * 4);
  const shades = dark ? NIGHT : DAY;
  const midX = Math.round(width / CELL / 2);
  const midY = Math.round(height / CELL / 2);

  for (let y = 0; y < height; y++) {
    const cy = Math.floor(y / CELL);
    for (let x = 0; x < width; x++) {
      const cx = Math.floor(x / CELL);
      const along = cx - midX + 2 * (cy - midY);
      const across = 2 * (cy - midY) - (cx - midX);
      const a = Math.floor(along / SLAB);
      const b = Math.floor(across / SLAB);
      const u = along - a * SLAB;
      const v = across - b * SLAB;

      const reach = Math.hypot(
        ((cx * CELL) / width - light.x) / light.reachX,
        ((cy * CELL) / height - light.y) / light.reachY,
      );
      const glow = Math.max(0, 1.12 - reach) * 1.8;
      const style = chance(a, b);
      let level = 0.25 + glow + (chance(b + 7, a) - 0.5) * 0.8;
      // Carvings and seams fade out with the light.
      const depth = Math.min(1, 0.35 + glow * 0.6);
      if (u < 2 || v < 2) level -= 1.1 * depth;
      else if (u < 4 || v < 4) level += 0.45 * depth;
      else level += carving(style, u, v) * depth;

      level = Math.min(2.99, Math.max(0, level));
      const base = Math.floor(level);
      const blend = 0.12 + (level - base) * 0.76;
      const threshold = (BAYER[(cy & 3) * 4 + (cx & 3)] + 0.5) / 16;
      const [r, g, bl] = shades[base + (blend > threshold ? 1 : 0)];
      const i = (y * width + x) * 4;
      out[i] = r;
      out[i + 1] = g;
      out[i + 2] = bl;
      out[i + 3] = 255;
    }
  }
  return out;
}

let last: { key: string; pixels: Uint8ClampedArray<ArrayBuffer> } | null = null;

/** The same floor is needed for every frame of a scene, so the latest one is kept. */
export function backdropFor(width: number, height: number, dark: boolean) {
  const key = `${width}x${height}/${dark}`;
  if (last?.key !== key) last = { key, pixels: paintBackdrop(width, height, dark) };
  return last.pixels;
}
