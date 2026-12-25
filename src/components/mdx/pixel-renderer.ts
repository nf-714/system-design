import type {
  NodeState,
  PixelScene,
  SceneMove,
  SceneNode,
  Tone,
} from "@/lib/pixel-scene";
import { backdropFor, BAYER, CELL } from "./pixel-backdrop";
import { heightOf, parcel, spriteFor, type Sprite } from "./pixel-sprites";

/** Everything here is in scene pixels; the canvas is scaled up afterwards. */
const COL = 58;
const ROW = 64;
const PAD_X = 32;
/** Room above a block for its label and a note. */
const PAD_LABEL = 14;
const PAD_BOTTOM = 20;

export type Rgb = [number, number, number];
export interface Palette {
  dark: boolean;
  bg: Rgb;
  ink: Rgb;
  tones: Record<Tone, Rgb>;
}
export interface Point {
  x: number;
  y: number;
}
export interface Layout {
  /** Line between two nodes, keyed `from>to`, in both directions. */
  paths: Record<string, Point[]>;
  width: number;
  height: number;
  at: Record<string, Point>;
}

/** How far a block's label sits above the centre of its base. */
function rise(node: SceneNode): number {
  return heightOf(node.kind, node.capacity) + 2;
}

/** `minWidth` lets the scene sit centred on a wider canvas. */
export function layoutScene(scene: PixelScene, minWidth = 0): Layout {
  const cols = scene.nodes.map((n) => n.col);
  const rows = scene.nodes.map((n) => n.row);
  const left = Math.min(...cols);
  const top = Math.min(...rows);
  const natural = Math.round((Math.max(...cols) - left) * COL + PAD_X * 2);
  const width = Math.max(natural, Math.floor(minWidth));
  const inset = Math.floor((width - natural) / 2) + PAD_X;
  const padTop = Math.max(
    ...scene.nodes.map((n) => rise(n) + PAD_LABEL - (n.row - top) * ROW),
  );
  const at: Layout["at"] = {};
  for (const node of scene.nodes) {
    at[node.id] = {
      x: Math.round(inset + (node.col - left) * COL),
      y: Math.round(padTop + (node.row - top) * ROW),
    };
  }
  const height = Math.round((Math.max(...rows) - top) * ROW + padTop + PAD_BOTTOM);
  const paths: Layout["paths"] = {};
  const pairs = [...scene.links, ...scene.steps.flatMap((s) => s.moves)];
  for (const { from, to } of pairs) {
    if (paths[`${from}>${to}`]) continue;
    const others = scene.nodes.filter((n) => n.id !== from && n.id !== to);
    const path = findPath(at[from], at[to], others, at, width, height);
    paths[`${from}>${to}`] = path;
    paths[`${to}>${from}`] = [...path].reverse();
  }
  return { width, height, at, paths };
}

export function labelY(node: SceneNode, layout: Layout): number {
  return layout.at[node.id].y - rise(node);
}

/** Lines that follow the isometric axes: 2:1 slopes, plus a vertical when needed. */
function candidates(a: Point, b: Point): Point[][] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const sign = Math.sign(dy) || 1;
  const out: Point[][] = [];
  if (Math.abs(dy) > dx / 2) {
    // Diagonal, vertical, diagonal. Some go past either end to get around a block.
    for (const mid of [b.x, a.x, a.x + dx / 2, b.x + 29, a.x - 29, b.x + 40, a.x - 40]) {
      const out1 = Math.abs(mid - a.x) / 2;
      const out2 = Math.abs(b.x - mid) / 2;
      out.push([a, { x: mid, y: a.y + sign * out1 }, { x: mid, y: b.y - sign * out2 }, b]);
    }
    return out;
  }
  const down = (dx / 2 + dy) / 2;
  const up = down - dy;
  for (const f of [1, 0, 0.5, 0.25, 0.75]) {
    const first = { x: a.x + down * f * 2, y: a.y + down * f };
    out.push([a, first, { x: first.x + up * 2, y: first.y - up }, b]);
  }
  for (const f of [0.5, 0.25, 0.75]) {
    const first = { x: a.x + up * f * 2, y: a.y - up * f };
    out.push([a, first, { x: first.x + down * 2, y: first.y + down }, b]);
  }
  return out;
}

/** The simplest line that does not seem to pass through an unrelated block. */
function findPath(
  a: Point,
  b: Point,
  others: SceneNode[],
  at: Layout["at"],
  width: number,
  height: number,
): Point[] {
  if (a.x > b.x || (a.x === b.x && a.y > b.y)) {
    return findPath(b, a, others, at, width, height).reverse();
  }
  let best: Point[] = [a, b];
  let lowest = Infinity;
  candidates(a, b).forEach((path, order) => {
    let cost = order * 0.5;
    for (let i = 0; i <= 80; i++) {
      const p = pointOn(path, i / 80);
      if (p.x < 2 || p.x > width - 2 || p.y < 2 || p.y > height - 2) cost += 5;
      for (const node of others) {
        const c = at[node.id];
        if (Math.abs(p.x - c.x) < 23 && p.y < c.y + 12 && p.y > c.y - rise(node)) {
          cost += 10;
        }
      }
    }
    if (cost < lowest) {
      lowest = cost;
      best = path;
    }
  });
  return best;
}

export function pointOn(path: Point[], t: number): Point {
  const lengths = path
    .slice(1)
    .map((p, i) => Math.hypot(p.x - path[i].x, p.y - path[i].y));
  let left = lengths.reduce((sum, l) => sum + l, 0) * t;
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i] || i === lengths.length - 1) {
      const f = lengths[i] ? Math.min(1, left / lengths[i]) : 0;
      return {
        x: path[i].x + (path[i + 1].x - path[i].x) * f,
        y: path[i].y + (path[i + 1].y - path[i].y) * f,
      };
    }
    left -= lengths[i];
  }
  return path[0];
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as Rgb;
}

class Pixels {
  readonly data: ImageData;
  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.data = new ImageData(width, height);
  }

  set(x: number, y: number, [r, g, b]: Rgb) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const i = (y * this.width + x) * 4;
    this.data.data[i] = r;
    this.data.data[i + 1] = g;
    this.data.data[i + 2] = b;
    this.data.data[i + 3] = 255;
  }

  /** Fills one background cell. */
  cell(cx: number, cy: number, color: Rgb) {
    for (let i = 0; i < CELL * CELL; i++) {
      this.set(cx * CELL + (i % CELL), cy * CELL + Math.floor(i / CELL), color);
    }
  }

  sprite({ width, originX, originY, pixels }: Sprite, x: number, y: number) {
    pixels.forEach((color, i) => {
      if (color < 0) return;
      this.set(x - originX + (i % width), y - originY + Math.floor(i / width), [
        color >> 16,
        (color >> 8) & 255,
        color & 255,
      ]);
    });
  }

  line(a: Point, b: Point, ink: Rgb, every = 1, offset = 0) {
    const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    for (let i = 0; i <= n; i++) {
      if ((i + offset) % every >= Math.max(1, every / 2)) continue;
      const t = n ? i / n : 0;
      // floor keeps 2:1 slopes as clean two-pixel stairs
      this.set(
        Math.round(a.x + (b.x - a.x) * t),
        Math.floor(a.y + (b.y - a.y) * t + 0.001),
        ink,
      );
    }
  }
}

export interface ActiveMove {
  move: SceneMove;
  /** 0 to 1 along the route. */
  progress: number;
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  scene: PixelScene,
  layout: Layout,
  states: Record<string, NodeState>,
  moves: ActiveMove[],
  palette: Palette,
) {
  const { width, height, at } = layout;
  const px = new Pixels(width, height);
  const { bg, ink } = palette;

  px.data.data.set(backdropFor(width, height, palette.dark));

  const lit = scene.nodes.filter(
    (n) => states[n.id].tone !== "none" && states[n.id].tone !== "off",
  );
  // Glow on the floor around blocks that changed colour.
  for (const node of lit) {
    const c = at[node.id];
    const glow = mix(bg, palette.tones[states[node.id].tone], 0.5);
    for (let cy = Math.floor((c.y - 18) / CELL); cy * CELL < c.y + 18; cy++) {
      for (let cx = Math.floor((c.x - 36) / CELL); cx * CELL < c.x + 36; cx++) {
        const d = Math.hypot((cx * CELL - c.x) / 36, (cy * CELL - c.y) / 18);
        const threshold = (BAYER[(cy & 3) * 4 + (cx & 3)] + 0.5) / 16;
        if ((1 - d) * 1.3 > threshold) px.cell(cx, cy, glow);
      }
    }
  }

  const wire = mix(bg, ink, 0.62);
  for (const link of scene.links) {
    const path = layout.paths[`${link.from}>${link.to}`];
    const every = link.dashed ? 8 : 1;
    const strokes: [number, Rgb][] = [[-1, bg], [2, bg], [0, wire], [1, wire]];
    for (const [dy, color] of strokes) {
      path.slice(1).forEach((p, i) =>
        px.line({ x: path[i].x, y: path[i].y + dy }, { x: p.x, y: p.y + dy }, color, every),
      );
    }
  }

  for (const { move, progress } of moves) {
    const path = layout.paths[`${move.from}>${move.to}`];
    const color = palette.tones[move.tone];
    // Two samples a pixel, so long lines have no gaps.
    const steps = path.slice(1).reduce((n, p, i) => n + 2 * Math.hypot(p.x - path[i].x, p.y - path[i].y), 0);
    for (let i = 0; i <= steps * progress; i++) {
      const p = pointOn(path, i / steps);
      px.set(p.x, Math.floor(p.y), color);
      px.set(p.x, Math.floor(p.y) + 1, color);
    }
  }

  for (const node of [...scene.nodes].sort((a, b) => a.row - b.row)) {
    const { tone, fill } = states[node.id];
    const { x, y } = at[node.id];
    px.sprite(spriteFor(node.kind, tone, fill, node.capacity), x, y);
  }

  for (const { move, progress } of moves) {
    if (progress >= 1) continue;
    const p = pointOn(layout.paths[`${move.from}>${move.to}`], progress);
    px.sprite(parcel(move.tone), Math.round(p.x), Math.round(p.y));
  }

  ctx.putImageData(px.data, 0, 0);
}
