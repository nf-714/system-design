"use client";

import { Check } from "lucide-react";
import { useProgress } from "@/components/providers/progress-provider";
import { cn } from "@/lib/utils";

export function LessonCheckbox({
  lessonId,
  title,
}: {
  lessonId: string;
  title: string;
}) {
  const { isCompleted, toggleComplete, hydrated } = useProgress();
  const done = hydrated && isCompleted(lessonId);

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={`Mark "${title}" as complete`}
      onClick={() => toggleComplete(lessonId)}
      className="group/check relative z-10 -m-2.5 shrink-0 p-2.5"
    >
      <span
        className={cn(
          "flex size-[18px] items-center justify-center rounded-[5px] border transition ease-out group-active/check:scale-90 motion-reduce:group-active/check:scale-100",
          done
            ? "border-accent bg-accent text-panel"
            : "border-line-strong bg-raised group-hover/check:border-muted",
        )}
      >
        {done ? <Check className="swap-in size-3" strokeWidth={3.5} /> : null}
      </span>
    </button>
  );
}
