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
        "inline-flex items-center gap-2 rounded-full border font-medium transition ease-out press",
        compact ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm",
        completed
          ? "border-ok/30 bg-ok/10 text-ok hover:bg-ok/10"
          : "border-line bg-panel text-soft hover:border-line-strong hover:bg-hover",
      )}
    >
      {completed ? (
        <>
          <CheckCircle2 className="swap-in h-4 w-4 text-ok" />
          <span>Completed</span>
        </>
      ) : (
        <>
          <Circle className="swap-in h-4 w-4 text-faint" />
          <span>Mark as complete</span>
        </>
      )}
    </button>
  );
}
