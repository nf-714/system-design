"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { Maximize2, Minimize2, AlertTriangle } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { usePresence } from "@/components/motion/use-presence";
import { colorizeDiagram } from "@/lib/mermaid-colors";
import { cn } from "@/lib/utils";

/** Mermaid needs concrete colours, so these mirror the tokens in globals.css. */
const DIAGRAM_COLORS = {
  dark: {
    background: "#242424",
    primaryColor: "#333333",
    primaryBorderColor: "#6a6a6a",
    primaryTextColor: "#f2f2f0",
    secondaryColor: "#2c2c2c",
    tertiaryColor: "#1f1f1f",
    lineColor: "#a3a3a0",
    textColor: "#cbcbc8",
    clusterBkg: "#1d1d1d",
    clusterBorder: "#444444",
    edgeLabelBackground: "#242424",
    noteBkgColor: "#3a3226",
    noteTextColor: "#f2f2f0",
    noteBorderColor: "#7a6540",
  },
  light: {
    background: "#f6f6f4",
    primaryColor: "#ffffff",
    primaryBorderColor: "#a5a5a0",
    primaryTextColor: "#171716",
    secondaryColor: "#efefed",
    tertiaryColor: "#fafaf9",
    lineColor: "#5c5c59",
    textColor: "#3b3b39",
    clusterBkg: "#ececea",
    clusterBorder: "#cfcfcb",
    edgeLabelBackground: "#f6f6f4",
    noteBkgColor: "#fdf3dc",
    noteTextColor: "#171716",
    noteBorderColor: "#d9bd80",
  },
};

/** Accent and amber, for bars and lines in charts. */
const CHART_COLORS = { dark: "#6aabff, #f0b04f", light: "#1d63d8, #a35200" };

/** Wide diagrams scroll instead of shrinking below this share of natural size. */
const MIN_SCALE = 0.75;

function naturalWidth(svg: string): number {
  const viewBox = /viewBox="[-\d.]+ [-\d.]+ ([\d.]+)/.exec(svg);
  return viewBox ? Number(viewBox[1]) : 0;
}

interface MermaidDiagramProps {
  chart: string;
  className?: string;
}

export function MermaidDiagram({ chart, className }: MermaidDiagramProps) {
  const rawId = useId();
  const safeId = `mmd-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const { theme } = useTheme();
  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const dialog = usePresence(expanded);

  useEffect(() => {
    let cancelled = false;

    async function renderDiagram() {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "loose",
          theme: "base",
          themeVariables: {
            darkMode: theme === "dark",
            ...DIAGRAM_COLORS[theme],
            xyChart: { plotColorPalette: CHART_COLORS[theme] },
          },
          fontFamily:
            'var(--font-sans), ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          flowchart: {
            useMaxWidth: true,
            curve: "basis",
          },
          sequence: {
            useMaxWidth: true,
          },
        });

        const cleanChart = chart.trim();
        const result = await mermaid.render(`${safeId}-${theme}`, cleanChart);
        if (!cancelled) {
          setSvg(colorizeDiagram(result.svg));
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to render Mermaid diagram",
          );
          setSvg("");
        }
      }
    }

    renderDiagram();
    return () => {
      cancelled = true;
    };
  }, [chart, safeId, theme]);

  useEffect(() => {
    if (!expanded) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setExpanded(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [expanded]);

  if (error) {
    return (
      <div
        role="alert"
        className="my-4 rounded-lg border border-warn/30 bg-warn/10 p-4 text-sm text-fg"
      >
        <div className="mb-2 flex items-center gap-2 font-medium">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>Diagram render warning: {error}</span>
        </div>
        <pre className="overflow-x-auto rounded bg-panel p-3 font-mono text-xs">
          {chart}
        </pre>
      </div>
    );
  }

  const diagramCanvas = (
    <div
      className={cn(
        "relative w-full rounded-2xl bg-raised p-4 pt-12",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-label={expanded ? "Close expanded diagram" : "Expand diagram"}
        className="press absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-md border border-line bg-panel px-2 py-1 text-xs font-medium text-muted transition hover:bg-hover hover:text-fg"
      >
        {expanded ? (
          <>
            <Minimize2 className="h-3.5 w-3.5" />
            <span>Close</span>
          </>
        ) : (
          <>
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Expand</span>
          </>
        )}
      </button>

      {svg ? (
        <div className="enter-fade overflow-x-auto">
          <div
            className="mermaid-svg flex justify-center [&_svg]:h-auto"
            style={{ minWidth: naturalWidth(svg) * MIN_SCALE }}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        </div>
      ) : (
        <div className="flex h-36 items-center justify-center text-xs text-muted">
          Rendering architecture diagram...
        </div>
      )}
    </div>
  );

  return (
    <>
      {diagramCanvas}
      {/* On the body, so the content panel cannot clip it behind the sidebar. */}
      {dialog.mounted ? createPortal(
        <div
          role="dialog"
          data-open={expanded}
          inert={!expanded}
          {...dialog.exitProps}
          aria-modal="true"
          aria-label="Expanded architecture diagram"
          className="overlay-fade fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setExpanded(false)}
        >
          <div
            className="overlay-modal relative max-h-[90vh] w-full max-w-6xl overflow-auto rounded-xl border border-line bg-panel p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-xs font-medium text-soft hover:bg-hover"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                <span>Close (Esc)</span>
              </button>
            </div>
            <div
              className="mermaid-svg flex justify-center [&_svg]:h-auto"
              style={{ minWidth: naturalWidth(svg) }}
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          </div>
        </div>,
        document.body,
      ) : null}
    </>
  );
}
