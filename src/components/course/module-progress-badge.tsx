"use client";

import { CheckCircle2, Circle } from "lucide-react";
import { useProgress } from "@/components/providers/progress-provider";

export function LessonCompletionIndicator({ lessonId }: { lessonId: string }) {
  const { isCompleted, hydrated } = useProgress();
  const done = hydrated && isCompleted(lessonId);

  if (done) {
    return (
      <CheckCircle2
        aria-label="Completed"
        className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
      />
    );
  }
  return (
    <Circle
      aria-label="Not completed"
      className="h-4 w-4 shrink-0 text-zinc-300 dark:text-zinc-700"
    />
  );
}
