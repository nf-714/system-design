"use client";

import { useEffect } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { useProgress } from "@/components/providers/progress-provider";
import { cn } from "@/lib/utils";

interface LessonActionsProps {
  lessonId: string;
  compact?: boolean;
}

export function LessonActions({
  lessonId,
  compact = false,
}: LessonActionsProps) {
  const { isCompleted, toggleComplete, markVisited, hydrated } = useProgress();

  useEffect(() => {
    markVisited(lessonId);
  }, [lessonId, markVisited]);

  const completed = hydrated && isCompleted(lessonId);

  return (
    <button
      type="button"
      onClick={() => toggleComplete(lessonId)}
      aria-pressed={completed}
      className={cn(
        "inline-flex items-center gap-2 rounded-lg border font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
        compact ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm",
        completed
          ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-950/80"
          : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800",
      )}
    >
      {completed ? (
        <>
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span>Completed</span>
        </>
      ) : (
        <>
          <Circle className="h-4 w-4 text-zinc-400" />
          <span>Mark as complete</span>
        </>
      )}
    </button>
  );
}
