"use client";

import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";
import { useProgress } from "@/components/providers/progress-provider";
import { percent, ProgressBar } from "./progress-bar";

export interface ContinueLesson {
  id: string;
  href: string;
  title: string;
  moduleTitle: string;
  readingTime: number;
}

interface ContinueCardProps {
  lessons: ContinueLesson[];
  resetMessage: string;
}

export function ContinueCard({ lessons, resetMessage }: ContinueCardProps) {
  const { completedIds, lastVisitedId, hydrated, resetProgress } =
    useProgress();

  const total = lessons.length;
  const done = hydrated
    ? lessons.filter((lesson) => completedIds.has(lesson.id)).length
    : 0;
  const pct = percent(done, total);

  const lastVisited = hydrated
    ? lessons.find((lesson) => lesson.id === lastVisitedId)
    : undefined;
  const nextIncomplete = hydrated
    ? lessons.find((lesson) => !completedIds.has(lesson.id))
    : undefined;
  const lesson = lastVisited ?? nextIncomplete ?? lessons[0];

  if (!lesson) return null;

  return (
    <section
      aria-label="Your progress"
      className="rounded-3xl bg-raised p-1.5 ring-1 ring-line"
    >
      <div className="flex flex-col gap-6 rounded-[18px] bg-well p-5 ring-1 ring-line sm:flex-row sm:items-end sm:justify-between sm:p-6">
        <div className="min-w-0">
          <p className="text-sm text-muted">
            {lastVisited ? "Pick up where you left off" : "Up next"}
          </p>
          <p className="mt-1.5 text-xl font-semibold tracking-tight text-balance text-fg">
            {lesson.title}
          </p>
          <p className="mt-1.5 text-sm text-muted">
            {lesson.moduleTitle}, {lesson.readingTime} min
          </p>
        </div>
        <Link href={lesson.href} className="btn-primary shrink-0 self-start sm:self-auto">
          {lastVisited ? "Continue" : "Start lesson"}
          <ArrowRight className="size-4" />
        </Link>
      </div>

      <div className="flex min-h-12 items-center gap-4 px-4 py-2 text-[13px] text-muted">
        <span className="shrink-0 tabular-nums">
          {done} of {total} lessons complete
        </span>
        <ProgressBar value={pct} className="flex-1" />
        <span className="font-mono tabular-nums">{pct}%</span>
        {done > 0 ? (
          <button
            type="button"
            onClick={() => {
              if (window.confirm(resetMessage)) resetProgress();
            }}
            aria-label="Reset progress"
            title="Reset progress"
            className="icon-btn -mr-2 size-8"
          >
            <RotateCcw className="size-3.5" />
          </button>
        ) : null}
      </div>
    </section>
  );
}
