"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, RotateCcw } from "lucide-react";
import { useProgress } from "@/components/providers/progress-provider";
import type { NavLesson, NavModule } from "@/lib/types";

interface HomeProgressSummaryProps {
  courseSlug: string;
  modules: NavModule[];
  firstLesson: NavLesson | null;
  allLessons: Array<NavLesson & { moduleSlug: string }>;
}

export function HomeProgressSummary({
  courseSlug,
  modules,
  firstLesson,
  allLessons,
}: HomeProgressSummaryProps) {
  const { completedIds, lastVisitedId, hydrated, resetProgress } =
    useProgress();

  const totalLessons = allLessons.length;
  const completedCount = hydrated ? completedIds.size : 0;
  const pct =
    totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  const lastVisitedLesson =
    hydrated && lastVisitedId
      ? allLessons.find(
          (l) =>
            `${courseSlug}/${l.moduleSlug}/${l.slug}` === lastVisitedId,
        )
      : null;

  const nextIncompleteLesson = hydrated
    ? allLessons.find(
        (l) =>
          !completedIds.has(`${courseSlug}/${l.moduleSlug}/${l.slug}`),
      )
    : firstLesson;

  const continueLesson = lastVisitedLesson ?? nextIncompleteLesson ?? firstLesson;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-zinc-50/60 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-900/40">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Your Course Progress</span>
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono text-2xl font-semibold tabular-nums text-zinc-950 dark:text-zinc-50">
              {pct}%
            </span>
            <span className="text-sm text-zinc-600 dark:text-zinc-400">
              {completedCount} of {totalLessons} lessons completed
            </span>
          </div>
          <div className="h-2 w-full max-w-sm overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-300 motion-reduce:transition-none dark:bg-blue-400"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {continueLesson ? (
            <Link
              href={continueLesson.href}
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-950 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              <span>
                {lastVisitedLesson ? "Continue learning" : "Start learning"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : null}

          {hydrated && completedCount > 0 ? (
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    "Reset your saved course progress in local storage?",
                  )
                ) {
                  resetProgress();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          ) : null}
        </div>
      </div>

      <section aria-labelledby="curriculum-heading" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2
            id="curriculum-heading"
            className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
          >
            Curriculum Overview
          </h2>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {modules.length} modules · {totalLessons} lessons
          </span>
        </div>

        <div className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950">
          {modules.map((mod) => {
            const modDone = hydrated
              ? mod.lessons.filter((l) =>
                  completedIds.has(
                    `${courseSlug}/${mod.slug}/${l.slug}`,
                  ),
                ).length
              : 0;
            const modTotal = mod.lessons.length;
            const modPct =
              modTotal > 0 ? Math.round((modDone / modTotal) * 100) : 0;

            return (
              <div
                key={mod.slug}
                className="flex flex-col gap-3 p-5 transition hover:bg-zinc-50/60 sm:flex-row sm:items-center sm:justify-between dark:hover:bg-zinc-900/30"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-medium text-blue-600 dark:text-blue-400">
                      Module {String(mod.order).padStart(2, "0")}
                    </span>
                    <span className="text-zinc-300 dark:text-zinc-700">/</span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      {modTotal} lessons · ~{mod.estimatedHours}h
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                    <Link
                      href={`/courses/${courseSlug}/${mod.slug}`}
                      className="hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:text-blue-400"
                    >
                      {mod.title}
                    </Link>
                  </h3>
                  <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {mod.description}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:items-end sm:gap-2">
                  <div className="flex items-center gap-2 text-xs font-mono text-zinc-500 dark:text-zinc-400">
                    <span>
                      {modDone}/{modTotal}
                    </span>
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400"
                        style={{ width: `${modPct}%` }}
                      />
                    </div>
                  </div>
                  <Link
                    href={
                      mod.lessons[0]
                        ? mod.lessons[0].href
                        : `/courses/${courseSlug}/${mod.slug}`
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-blue-400"
                  >
                    <span>Explore module</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
