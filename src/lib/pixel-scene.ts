/**
 * Parser for ```pixel blocks: animated, step-by-step diagrams in MDX.
 *
 *   title: Cache-aside read
 *   app = server 0,1 App server        id = kind col,row Label
 *   q = queue 1,1 Orders {2/8}         {filled/capacity} for queue, log, stack, bar
 *   app -- q                           link (use .. for a dashed link)
 *   # Headline | Caption for the step.
 *   app > q: enqueue !ok               message, with optional label and tone
 *   + app > db: write                  leading + sends it alongside the previous one
 *   @q warn "filling up" 6             node state: tone, "note", fill level
 *
 * Node state carries over to later steps until changed. `none` and "" reset it.
 * Tones: accent, ok, warn, bad, off (offline), none.
 */
export const NODE_KINDS = [
  "box",
  "server",
  "db",
  "cache",
  "client",
  "phone",
  "user",
  "queue",
  "log",
  "stack",
  "bar",
  "doc",
  "gate",
  "router",
  "clock",
  "lock",
  "cloud",
  "globe",
] as const;
export type NodeKind = (typeof NODE_KINDS)[number];

export const TONES = ["none", "accent", "ok", "warn", "bad", "off"] as const;
export type Tone = (typeof TONES)[number];

export interface SceneNode {
  id: string;
  kind: NodeKind;
  col: number;
  row: number;
  label: string;
  fill: number;
  capacity: number;
}

export interface SceneMove {
  from: string;
  to: string;
  label: string;
  tone: Tone;
  /** Starts together with the previous move instead of after it. */
  together: boolean;
}

export interface NodeState {
  tone: Tone;
  note: string;
  fill: number;
}

export interface SceneStep {
  title: string;
  text: string;
  moves: SceneMove[];
  /** Complete node states for this step, so any step can be shown directly. */
  states: Record<string, NodeState>;
}

export interface PixelScene {
  title: string;
  nodes: SceneNode[];
  links: Array<{ from: string; to: string; dashed: boolean }>;
  steps: SceneStep[];
}

const NODE = /^(\w+) = (\w+) (-?[\d.]+),(-?[\d.]+) (.+?)(?: \{(\d+)\/(\d+)\})?$/;
const LINK = /^(\w+) (--|\.\.) (\w+)$/;
const MOVE = /^(\+ )?(\w+) > (\w+)(?:: (.*?))?(?: !(\w+))?$/;
const STATE = /^@(\w+) (.+)$/;
const STEP = /^# (.+?) \| (.+)$/;

export function parsePixelScene(source: string): PixelScene {
  const scene: PixelScene = { title: "", nodes: [], links: [], steps: [] };
  let current: Record<string, NodeState> = {};

  const fail = (line: string, reason: string): never => {
    throw new Error(`pixel diagram "${scene.title}": ${reason} in "${line}"`);
  };
  const known = (id: string, line: string) => {
    if (!scene.nodes.some((node) => node.id === id)) {
      fail(line, `unknown node "${id}"`);
    }
    return id;
  };
  const tone = (value: string, line: string): Tone =>
    (TONES as readonly string[]).includes(value)
      ? (value as Tone)
      : fail(line, `unknown tone "${value}"`);

  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const step = scene.steps.at(-1);
    let match: RegExpExecArray | null;

    if (line.startsWith("title: ")) {
      scene.title = line.slice(7);
    } else if ((match = STEP.exec(line))) {
      const title = match[1];
      if (scene.steps.some((s) => s.title === title)) {
        fail(line, "duplicate step headline");
      }
      current = structuredClone(current);
      scene.steps.push({
        title,
        text: match[2],
        moves: [],
        states: current,
      });
    } else if ((match = STATE.exec(line))) {
      const state = current[known(match[1], line)];
      for (const token of match[2].match(/"[^"]*"|\S+/g) ?? []) {
        if (token.startsWith('"')) state.note = token.slice(1, -1);
        else if (/^\d+$/.test(token)) state.fill = Number(token);
        else state.tone = tone(token, line);
      }
    } else if ((match = NODE.exec(line))) {
      const [, id, kind, col, row, label, fill, capacity] = match;
      if (!(NODE_KINDS as readonly string[]).includes(kind)) {
        fail(line, `unknown kind "${kind}"`);
      }
      const node: SceneNode = {
        id,
        kind: kind as NodeKind,
        col: Number(col),
        row: Number(row),
        label,
        fill: Number(fill ?? 0),
        capacity: Number(capacity ?? 0),
      };
      scene.nodes.push(node);
      current[id] = { tone: "none", note: "", fill: node.fill };
    } else if ((match = LINK.exec(line))) {
      scene.links.push({
        from: known(match[1], line),
        to: known(match[3], line),
        dashed: match[2] === "..",
      });
    } else if (step && (match = MOVE.exec(line))) {
      step.moves.push({
        from: known(match[2], line),
        to: known(match[3], line),
        label: match[4] ?? "",
        tone: match[5] ? tone(match[5], line) : "accent",
        together: Boolean(match[1]) && step.moves.length > 0,
      });
    } else {
      fail(line, "cannot read line");
    }
  }

  if (!scene.title) throw new Error("pixel diagram: missing title");
  if (scene.nodes.length === 0 || scene.steps.length < 2) {
    fail(scene.title, "needs nodes and at least two steps");
  }
  return scene;
}
