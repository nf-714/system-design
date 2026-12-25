"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import type { PixelScene, SceneStep, Tone } from "@/lib/pixel-scene";
import { cn } from "@/lib/utils";
import {
  drawScene,
  labelY,
  layoutScene,
  pointOn,
  type ActiveMove,
  type Layout,
  type Palette,
  type Point,
  type Rgb,
} from "./pixel-renderer";

const MOVE_MS = 950;
const FRAME_MS = 1000 / 20;
const REDUCED = "(prefers-reduced-motion: reduce)";

const TONE_TEXT: Record<Tone, string> = {
  none: "text-muted",
  accent: "text-accent",
  ok: "text-ok",
  warn: "text-warn",
  bad: "text-bad",
  off: "text-bad",
};

function readPalette(dark: boolean): Palette {
  const css = getComputedStyle(document.documentElement);
  const read = (name: string): Rgb => {
    const hex = css.getPropertyValue(name).trim().slice(1);
    const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
    return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb;
  };
  const ink = read("--fg");
  return {
    dark,
    bg: read("--well"),
    ink,
    tones: {
      none: read("--muted"),
      accent: read("--accent"),
      ok: read("--ok"),
      warn: read("--warn"),
      bad: read("--bad"),
      off: read("--faint"),
    },
  };
}

/** When each move starts, given that "together" moves share a start time. */
function moveStarts(step: SceneStep): number[] {
  let slot = -1;
  return step.moves.map((move) => (move.together ? slot : ++slot) * MOVE_MS);
}

/** Where along its line each move's tag sits, clear of labels and other tags. */
function placeChips(
  scene: PixelScene,
  layout: Layout,
  scale: number,
  step: SceneStep,
): Point[] {
  const starts = moveStarts(step);
  // Widths are estimates for 11px Geist Mono, 6.6px a character plus padding.
  const labels = scene.nodes.map((node) => {
    const { note } = step.states[node.id];
    const half = (Math.max(node.label.length, note.length) * 6.6 + 8) / 2;
    const x = layout.at[node.id].x * scale;
    const y = labelY(node, layout) * scale;
    return { x0: x - half, x1: x + half, y0: y - (note ? 28 : 14), y1: y };
  });
  const placed: ((typeof labels)[number] & { start: number })[] = [];
  return step.moves.map((move, i) => {
    const path = layout.paths[`${move.from}>${move.to}`];
    const half = (move.label.length * 6.6 + 14) / 2;
    const taken = [...labels, ...placed.filter((c) => c.start === starts[i])];
    let best = { cost: Infinity, x: 0, y: 0 };
    for (const t of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8]) {
      const p = pointOn(path, t);
      const x = p.x * scale;
      const y = p.y * scale;
      const cost = taken.reduce((sum, r) => {
        const w = Math.min(x + half, r.x1) - Math.max(x - half, r.x0);
        const h = Math.min(y + 36, r.y1) - Math.max(y + 16, r.y0);
        return sum + (w > 0 && h > 0 ? w * h : 0);
      }, 0);
      if (cost < best.cost) best = { cost, x, y };
    }
    placed.push({
      x0: best.x - half,
      x1: best.x + half,
      y0: best.y + 16,
      y1: best.y + 36,
      start: starts[i],
    });
    return { x: best.x, y: best.y };
  });
}

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.5, 2];
const SPEED_KEY = "gsd-diagram-speed";
const SPEED_EVENT = "gsd-diagram-speed-change";
/** Keeps the choice for this visit when storage is blocked. */
let sessionSpeed = 1;

function readSpeed(): number {
  try {
    const saved = Number(localStorage.getItem(SPEED_KEY));
    return SPEEDS.includes(saved) ? saved : sessionSpeed;
  } catch {
    return sessionSpeed;
  }
}

/** One speed for every diagram, so students set it once. */
function saveSpeed(speed: number) {
  sessionSpeed = speed;
  try {
    localStorage.setItem(SPEED_KEY, String(speed));
  } catch {}
  window.dispatchEvent(new Event(SPEED_EVENT));
}

function subscribeSpeed(onChange: () => void) {
  window.addEventListener(SPEED_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(SPEED_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function subscribeReduced(onChange: () => void) {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function PixelDiagram({ scene: source }: { scene: string }) {
  const scene = useMemo(() => JSON.parse(source) as PixelScene, [source]);
  const { theme } = useTheme();
  const reduced = useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );

  const speed = useSyncExternalStore(subscribeSpeed, readSpeed, () => 1);
  // Read inside the frame loop, so a new speed applies without restarting the step.
  const speedRef = useRef(speed);
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [frameWidth, setFrameWidth] = useState(0);
  const { layout, scale } = useMemo(() => {
    // Half steps keep every scene pixel the same size on screen.
    const fit = Math.floor((frameWidth / layoutScene(scene).width) * 2) / 2;
    const scale = Math.min(3, Math.max(2, fit));
    return { scale, layout: layoutScene(scene, frameWidth / scale) };
  }, [scene, frameWidth]);
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [slot, setSlot] = useState(0);

  const step = scene.steps[index];
  const last = index === scene.steps.length - 1;
  const autoplay = playing && !reduced;

  function goTo(next: number, keepPlaying = false) {
    setIndex(next);
    setSlot(0);
    setRun((n) => n + 1);
    setPlaying(keepPlaying);
  }

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const resize = new ResizeObserver(([entry]) =>
      setFrameWidth(entry.contentRect.width),
    );
    const view = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.45 },
    );
    resize.observe(frame);
    view.observe(frame);
    return () => {
      resize.disconnect();
      view.disconnect();
    };
  }, []);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const palette = readPalette(theme === "dark");
    const starts = moveStarts(step);
    const total = starts.length ? starts[starts.length - 1] + MOVE_MS : 0;

    const draw = (elapsed: number) => {
      const active: ActiveMove[] = [];
      step.moves.forEach((move, i) => {
        const t = (elapsed - starts[i]) / MOVE_MS;
        if (t > 0) active.push({ move, progress: Math.min(1, t * 1.15) });
      });
      drawScene(ctx, scene, layout, step.states, active, palette);
    };

    if (reduced || !visible) {
      draw(reduced ? total : 0);
      return;
    }

    let frame = 0;
    let previous = 0;
    let elapsed = 0;
    let drawn = -FRAME_MS;
    const tick = (now: number) => {
      elapsed += (now - (previous || now)) * speedRef.current;
      previous = now;
      if (elapsed - drawn >= FRAME_MS || elapsed >= total) {
        drawn = elapsed;
        draw(elapsed);
        setSlot(Math.min(Math.floor(elapsed / MOVE_MS), Math.max(0, total / MOVE_MS - 1)));
      }
      if (elapsed < total) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [scene, layout, step, run, visible, reduced, theme]);

  // Advance once the motion is done and there was time to read the caption.
  useEffect(() => {
    if (!autoplay || !visible) return;
    const starts = moveStarts(step);
    const motion = starts.length ? starts[starts.length - 1] + MOVE_MS : 0;
    const reading = 1200 + (step.title.length + step.text.length) * 50;
    const timer = setTimeout(
      () => {
        if (last) {
          setPlaying(false);
        } else {
          setIndex((i) => i + 1);
          setSlot(0);
        }
      },
      Math.max(motion + 900, reading) / speed,
    );
    return () => clearTimeout(timer);
  }, [autoplay, visible, step, last, run, speed]);

  const chips = placeChips(scene, layout, scale, step);
  const starts = moveStarts(step);
  const finalSlot = starts.length ? starts[starts.length - 1] / MOVE_MS : 0;
  const shownSlot = reduced ? finalSlot : slot;

  // On narrow screens the scene is wider than its frame, so follow the action.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || !visible || frame.scrollWidth <= frame.clientWidth) return;
    const begins = moveStarts(step);
    const before = scene.steps[index - 1]?.states;
    const moving = step.moves
      .filter((_, i) => begins[i] / MOVE_MS === shownSlot)
      .flatMap((move) => [move.from, move.to]);
    const ids = moving.length
      ? moving
      : scene.nodes
          .map((node) => node.id)
          .filter((id) => {
            const now = step.states[id];
            const old = before?.[id];
            return old && (old.tone !== now.tone || old.note !== now.note);
          });
    if (!ids.length) return;
    const xs = ids.map((id) => layout.at[id].x * scale);
    const center = (x: number) =>
      frame.scrollTo({
        left: x - frame.clientWidth / 2,
        behavior: reduced ? "auto" : "smooth",
      });
    const near = Math.min(...xs);
    const far = Math.max(...xs);
    if (moving.length !== 2 || far - near < frame.clientWidth - 90) {
      center((near + far) / 2);
      return;
    }
    // Too far apart to show both ends: start at the sender, then travel along.
    center(xs[0]);
    const timer = setTimeout(() => center(xs[1]), (MOVE_MS * 0.45) / speedRef.current);
    return () => clearTimeout(timer);
  }, [scene, layout, scale, step, index, shownSlot, visible, reduced]);

  return (
    <figure
      aria-label={`Animated diagram: ${scene.title}`}
      className="my-8 overflow-hidden rounded-xl border border-line bg-well"
    >
      <figcaption className="flex items-center justify-between gap-4 border-b border-line px-4 py-3 sm:px-5">
        <span className="font-display text-[15px] text-fg">{scene.title}</span>
        <span className="shrink-0 font-mono text-xs text-muted">
          {index + 1}/{scene.steps.length}
        </span>
      </figcaption>

      <div ref={frameRef} className="overflow-x-auto">
        <div
          className="relative mx-auto"
          style={{ width: layout.width * scale, height: layout.height * scale }}
        >
          <canvas
            ref={canvasRef}
            width={layout.width}
            height={layout.height}
            aria-hidden
            className="absolute inset-0 size-full [image-rendering:pixelated]"
          />
          {scene.nodes.map((node) => {
            const state = step.states[node.id];
            return (
              <div
                key={node.id}
                data-pixel-label
                className="absolute -translate-x-1/2 -translate-y-full text-center font-mono text-[11px] leading-[1.25] whitespace-nowrap"
                style={{
                  left: layout.at[node.id].x * scale,
                  top: labelY(node, layout) * scale,
                }}
              >
                <span className="block bg-well px-1 text-fg">{node.label}</span>
                {state.note ? (
                  <span className={cn("block bg-well px-1", TONE_TEXT[state.tone])}>
                    {state.note}
                  </span>
                ) : null}
              </div>
            );
          })}
          {step.moves.map((move, i) => {
            if (!move.label || starts[i] / MOVE_MS !== shownSlot) return null;
            return (
              <span
                key={`${index}-${run}-${i}`}
                data-pixel-chip
                className={cn(
                  "swap-in absolute -translate-x-1/2 translate-y-4 rounded-sm border border-line-strong bg-raised px-1.5 py-0.5 font-mono text-[11px] leading-tight whitespace-nowrap",
                  TONE_TEXT[move.tone],
                )}
                style={{ left: chips[i].x, top: chips[i].y }}
              >
                {move.label}
              </span>
            );
          })}
        </div>
      </div>

      <div className="border-t border-line px-4 pb-4 pt-4 sm:px-5">
        {/* Captions share one grid cell, so the page never jumps between steps. */}
        <div className="grid">
          {scene.steps.map((item, i) => (
            <div
              key={item.title}
              className={cn(
                "col-start-1 row-start-1 transition-opacity duration-200 ease-out",
                i === index ? "opacity-100" : "invisible opacity-0",
              )}
            >
              <p className="text-sm font-semibold text-fg">
                {i + 1}. {item.title}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-soft">
                {item.text}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-1">
          {reduced ? null : (
            <button
              type="button"
              className="icon-btn -ml-2"
              aria-label={
                playing ? "Pause diagram" : last ? "Replay diagram" : "Play diagram"
              }
              onClick={() => {
                if (playing) setPlaying(false);
                else goTo(last ? 0 : index, true);
              }}
            >
              {playing ? (
                <Pause className="size-4" />
              ) : last ? (
                <RotateCcw className="size-4" />
              ) : (
                <Play className="size-4" />
              )}
            </button>
          )}
          <div className="flex min-w-0 flex-1 gap-1.5 px-1">
            {scene.steps.map((item, i) => (
              <button
                key={item.title}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Step ${i + 1}: ${item.title}`}
                aria-current={i === index ? "step" : undefined}
                className="group/step flex h-9 max-w-16 flex-1 items-center"
              >
                <span
                  className={cn(
                    "h-1 w-full transition-colors",
                    i <= index
                      ? "bg-accent"
                      : "bg-line-strong group-hover/step:bg-muted",
                  )}
                />
              </button>
            ))}
          </div>
          {reduced ? null : (
            <select
              aria-label="Animation speed"
              title="Animation speed"
              value={speed}
              onChange={(event) => saveSpeed(Number(event.target.value))}
              className="h-8 shrink-0 cursor-pointer rounded-md border border-line bg-raised px-1.5 font-mono text-xs text-soft transition-colors hover:border-line-strong hover:text-fg"
            >
              {SPEEDS.map((value) => (
                <option key={value} value={value}>
                  {value}×
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            className="icon-btn"
            aria-label="Previous step"
            disabled={index === 0}
            onClick={() => goTo(index - 1)}
          >
            <ChevronLeft className={cn("size-4", index === 0 && "opacity-35")} />
          </button>
          <button
            type="button"
            className="icon-btn -mr-2"
            aria-label="Next step"
            disabled={last}
            onClick={() => goTo(index + 1)}
          >
            <ChevronRight className={cn("size-4", last && "opacity-35")} />
          </button>
        </div>
      </div>
    </figure>
  );
}
