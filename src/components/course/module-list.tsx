"use client";

import Link from "next/link";
import { useProgress } from "@/components/providers/progress-provider";
import type { NavModule } from "@/lib/types";
import { ModuleFolder } from "./file-glyphs";
import { percent, ProgressBar } from "./progress-bar";

interface ModuleListProps {
  modules: NavModule[];
  /** Route that module slugs hang off, e.g. "/modules". */
  basePath: string;
  /** Prefix for stored lesson ids, e.g. "system-design/". */
  idPrefix?: string;
}

export function ModuleList({
  modules,
  basePath,
  idPrefix = "",
}: ModuleListProps) {
  const { completedIds, hydrated } = useProgress();
  return (
    <section aria-labelledby="curriculum-heading">
      <h2
        id="curriculum-heading"
        className="text-xl font-semibold tracking-tight text-fg"
      >
        Curriculum
      </h2>

      <div
        aria-hidden="true"
        className="mt-6 flex items-center gap-5 border-b border-line pb-3 text-[13px] text-faint"
      >
        <span className="flex-1">Name</span>
        <span className="hidden w-16 sm:block">Lessons</span>
        <span className="hidden w-12 sm:block">Time</span>
        <span className="w-20 sm:w-28">Progress</span>
      </div>
      <ul>
        {modules.map((mod) => {
          const total = mod.lessons.length;
          const done = hydrated
            ? mod.lessons.filter((l) =>
                completedIds.has(`${idPrefix}${mod.slug}/${l.slug}`),
              ).length
            : 0;
          const pct = percent(done, total);

          return (
            <li
              key={mod.slug}
              className="group/row relative flex items-center gap-5 border-b border-line py-4 before:absolute before:-inset-x-3 before:inset-y-1 before:-z-10 before:rounded-xl before:transition-colors hover:before:bg-hover"
            >
              <div className="flex min-w-0 flex-1 items-center gap-4">
                <ModuleFolder slug={mod.slug} />
                <div className="min-w-0">
                  <h3 className="text-[15px] font-medium text-fg">
                    <Link
                      href={`${basePath}/${mod.slug}`}
                      className="after:absolute after:inset-0"
                    >
                      {mod.title}
                    </Link>
                  </h3>
                  <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-muted sm:line-clamp-1">
                    {mod.description}
                  </p>
                </div>
              </div>
              <span className="hidden w-16 font-mono text-[13px] tabular-nums text-muted sm:block">
                {total}
              </span>
              <span className="hidden w-12 font-mono text-[13px] tabular-nums text-muted sm:block">
                {mod.estimatedHours}h
              </span>
              <span className="flex w-20 items-center gap-2.5 font-mono text-[13px] tabular-nums text-muted sm:w-28">
                <ProgressBar value={pct} className="flex-1" />
                <span className="w-9 text-right">{pct}%</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
