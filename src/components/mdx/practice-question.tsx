"use client";

import { useId, useState, type ReactNode } from "react";
import { Check, ChevronDown, HelpCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";

type QuestionType =
  | "conceptual"
  | "mcq"
  | "scenario"
  | "exercise"
  | "design";

interface PracticeQuestionProps {
  number?: number;
  type?: QuestionType;
  difficulty?: "beginner" | "intermediate" | "advanced";
  prompt?: string;
  options?: string[];
  correctIndex?: number;
  children?: ReactNode;
}

const TYPE_LABELS: Record<QuestionType, string> = {
  conceptual: "Conceptual Check",
  mcq: "Multiple Choice",
  scenario: "Production Scenario",
  exercise: "Practical Exercise",
  design: "Mini Design Challenge",
};

export function PracticeQuestion({
  number,
  type = "conceptual",
  difficulty,
  prompt,
  options,
  correctIndex,
  children,
}: PracticeQuestionProps) {
  const [selected, setSelected] = useState<number | null>(null);

  return (
    <section className="my-5 rounded-xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
          <HelpCircle className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          {number ? `Q${number} · ` : ""}
          {TYPE_LABELS[type] ?? "Practice Question"}
        </span>
        {difficulty ? (
          <span className="rounded-md border border-zinc-200 px-2 py-0.5 text-[11px] font-medium capitalize text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
            {difficulty}
          </span>
        ) : null}
      </div>

      {prompt ? (
        <p className="mb-3 text-sm font-medium leading-relaxed text-zinc-950 dark:text-zinc-50">
          {prompt}
        </p>
      ) : null}

      {options && options.length > 0 ? (
        <div
          className="mb-4 space-y-2"
          role="radiogroup"
          aria-label={prompt ?? "Multiple choice options"}
        >
          {options.map((option, idx) => {
            const isSelected = selected === idx;
            const hasAnswered = selected !== null;
            const isCorrect =
              typeof correctIndex === "number" && idx === correctIndex;
            const showCorrect = hasAnswered && isCorrect;
            const showWrong = hasAnswered && isSelected && !isCorrect;

            return (
              <button
                key={idx}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setSelected(idx)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
                  !hasAnswered &&
                    "border-zinc-200 bg-zinc-50/50 text-zinc-800 hover:border-zinc-300 hover:bg-zinc-100/70 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:bg-zinc-900",
                  showCorrect &&
                    "border-emerald-500 bg-emerald-50/70 text-emerald-950 dark:border-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-100",
                  showWrong &&
                    "border-rose-400 bg-rose-50/70 text-rose-950 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-100",
                  hasAnswered &&
                    !showCorrect &&
                    !showWrong &&
                    "border-zinc-200 bg-white text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400",
                )}
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-xs font-medium">
                  {showCorrect ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : showWrong ? (
                    <X className="h-3.5 w-3.5" />
                  ) : (
                    String.fromCharCode(65 + idx)
                  )}
                </span>
                <span className="leading-relaxed">{option}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 [&>p:last-child]:mb-0">
        {children}
      </div>
    </section>
  );
}

export function ExpandableAnswer({
  title = "Show Answer & Reasoning",
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50/60 dark:border-zinc-800 dark:bg-zinc-900/40">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold text-zinc-800 transition hover:bg-zinc-100/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-zinc-200 dark:hover:bg-zinc-800/60"
      >
        <span>{title}</span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-150 motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </button>
      {open ? (
        <div
          id={panelId}
          className="border-t border-zinc-200 px-3.5 py-3 text-sm leading-relaxed text-zinc-700 dark:border-zinc-800 dark:text-zinc-300 [&>p:last-child]:mb-0 [&>p]:mb-2"
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
