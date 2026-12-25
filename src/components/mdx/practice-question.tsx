"use client";

import { useId, useState, type ReactNode } from "react";
import { Check, ChevronDown, HelpCircle, X } from "lucide-react";
import { Collapse } from "@/components/motion/collapse";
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
    <section className="my-5 rounded-xl border border-line bg-panel p-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-raised px-2 py-0.5 text-xs font-medium text-soft">
          <HelpCircle className="h-3.5 w-3.5 text-accent" />
          {number ? `Q${number} · ` : ""}
          {TYPE_LABELS[type] ?? "Practice Question"}
        </span>
        {difficulty ? (
          <span className="rounded-md border border-line px-2 py-0.5 text-[11px] font-medium capitalize text-muted">
            {difficulty}
          </span>
        ) : null}
      </div>

      {prompt ? (
        <p className="mb-3 text-sm font-medium leading-relaxed text-fg">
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
                  "flex w-full items-start gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition ease-out active:scale-[0.99] motion-reduce:active:scale-100",
                  !hasAnswered &&
                    "border-line bg-raised text-fg hover:border-line-strong hover:bg-hover",
                  showCorrect &&
                    "border-ok bg-ok/10 text-fg",
                  showWrong &&
                    "border-bad bg-bad/10 text-fg",
                  hasAnswered &&
                    !showCorrect &&
                    !showWrong &&
                    "border-line bg-panel text-muted",
                )}
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-xs font-medium">
                  {showCorrect ? (
                    <Check className="swap-in h-3.5 w-3.5" />
                  ) : showWrong ? (
                    <X className="swap-in h-3.5 w-3.5" />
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

      <div className="text-sm leading-relaxed text-soft [&>p:last-child]:mb-0">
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
    <div className="mt-3 rounded-lg border border-line bg-raised">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold text-fg transition hover:bg-hover"
      >
        <span>{title}</span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted transition-transform duration-200 ease-out motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </button>
      <Collapse id={panelId} open={open}>
        <div className="border-t border-line px-3.5 py-3 text-sm leading-relaxed text-soft [&>p:last-child]:mb-0 [&>p]:mb-2">
          {children}
        </div>
      </Collapse>
    </div>
  );
}
