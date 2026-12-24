"use client";

import { useProgress } from "@/components/providers/progress-provider";

interface CourseProgressCardProps {
  courseSlug: string;
  /** Total lesson ids as `${moduleSlug}/${lessonSlug}` within the course. */
  lessonKeys: readonly string[];
}

export function CourseProgressCard({
  courseSlug,
  lessonKeys,
}: CourseProgressCardProps) {
  const { completedIds, hydrated } = useProgress();

  const total = lessonKeys.length;
  const completed = hydrated
    ? lessonKeys.filter((key) => completedIds.has(`${courseSlug}/${key}`))
        .length
    : 0;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div
      className="flex w-40 flex-col items-end gap-1"
      title={`${completed} of ${total} lessons completed`}
    >
      <span className="font-mono text-xs tabular-nums text-zinc-600 dark:text-zinc-300">
        {completed}/{total} · {pct}%
      </span>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
        <div
          className="h-full rounded-full bg-emerald-600 transition-all duration-300 motion-reduce:transition-none dark:bg-emerald-400"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
