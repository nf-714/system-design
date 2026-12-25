import type { ReactNode } from "react";
import { Network } from "lucide-react";
import { MermaidDiagram } from "./mermaid-diagram";

interface ArchitectureDiagramProps {
  title?: string;
  caption?: string;
  chart?: string;
  children?: ReactNode;
}

export function ArchitectureDiagram({
  title,
  caption,
  chart,
  children,
}: ArchitectureDiagramProps) {
  return (
    <figure className="my-7 rounded-xl border border-line bg-panel p-4">
      {title ? (
        <div className="mb-3 flex items-center gap-2 border-b border-line pb-2.5">
          <Network className="h-4 w-4 text-accent" />
          <span className="text-sm font-semibold tracking-tight text-fg">
            {title}
          </span>
        </div>
      ) : null}

      {chart ? <MermaidDiagram chart={chart} /> : children}

      {caption ? (
        <figcaption className="mt-3 text-xs leading-relaxed text-muted">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
