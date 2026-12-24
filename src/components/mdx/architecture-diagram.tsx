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
    <figure className="my-7 rounded-xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-950">
      {title ? (
        <div className="mb-3 flex items-center gap-2 border-b border-zinc-100 pb-2.5 dark:border-zinc-800/80">
          <Network className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <span className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            {title}
          </span>
        </div>
      ) : null}

      {chart ? <MermaidDiagram chart={chart} /> : children}

      {caption ? (
        <figcaption className="mt-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
