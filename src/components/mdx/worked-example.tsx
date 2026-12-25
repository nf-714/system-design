import type { ReactNode } from "react";
import { Calculator, FlaskConical } from "lucide-react";

export function WorkedExample({
  title = "Worked Example",
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <section className="my-6 rounded-xl bg-raised p-5">
      <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold tracking-tight text-fg">
        <FlaskConical className="h-4 w-4 text-accent" />
        <span>{title}</span>
      </div>
      <div className="text-sm leading-relaxed text-fg [&>p:last-child]:mb-0 [&>p]:mb-3">
        {children}
      </div>
    </section>
  );
}

export function Calculation({
  title = "Capacity & Latency Calculation",
  summary,
  children,
}: {
  title?: string;
  summary?: string;
  children: ReactNode;
}) {
  return (
    <section className="my-6 rounded-xl border border-line bg-panel p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
        <div className="flex items-center gap-2 text-sm font-semibold tracking-tight text-fg">
          <Calculator className="h-4 w-4 text-accent" />
          <span>{title}</span>
        </div>
        {summary ? (
          <span className="rounded-md bg-accent/10 px-2 py-0.5 font-mono text-xs font-medium text-accent">
            {summary}
          </span>
        ) : null}
      </div>
      <div className="font-mono text-[13px] leading-relaxed tabular-nums text-fg [&>p]:mb-2 [&>p:last-child]:mb-0 [&>ul]:space-y-1.5">
        {children}
      </div>
    </section>
  );
}
