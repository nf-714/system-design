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
    <section className="my-6 rounded-xl border border-zinc-200 border-l-4 border-l-blue-600 bg-zinc-50/70 p-5 dark:border-zinc-800 dark:border-l-blue-500 dark:bg-zinc-900/40">
      <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
        <FlaskConical className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        <span>{title}</span>
      </div>
      <div className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-200 [&>p:last-child]:mb-0 [&>p]:mb-3">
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
    <section className="my-6 rounded-xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-2.5 dark:border-zinc-800">
        <div className="flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          <Calculator className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <span>{title}</span>
        </div>
        {summary ? (
          <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono text-xs font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
            {summary}
          </span>
        ) : null}
      </div>
      <div className="font-mono text-[13px] leading-relaxed tabular-nums text-zinc-800 dark:text-zinc-200 [&>p]:mb-2 [&>p:last-child]:mb-0 [&>ul]:space-y-1.5">
        {children}
      </div>
    </section>
  );
}
