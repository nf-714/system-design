"use client";

import Link from "next/link";
import { useProgress } from "@/components/providers/progress-provider";
import type { NavCourse } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ModuleIcon } from "./module-meta";
import { percent, ProgressBar } from "./progress-bar";

/** Course tile with a glow cover showing the topics inside. */
export function CourseCard({
  course,
  variant,
}: {
  course: NavCourse;
  variant: "primary" | "secondary";
}) {
  const { completedIds, hydrated } = useProgress();

  const lessonIds = course.modules.flatMap((mod) =>
    mod.lessons.map((lesson) => `${course.slug}/${mod.slug}/${lesson.slug}`),
  );
  const done = hydrated
    ? lessonIds.filter((id) => completedIds.has(id)).length
    : 0;
  const pct = percent(done, lessonIds.length);
  const hours = course.modules.reduce((sum, m) => sum + m.estimatedHours, 0);

  return (
    <article className="group relative flex flex-col rounded-3xl bg-raised p-1.5 ring-1 ring-line transition-shadow hover:ring-line-strong">
      <div
        aria-hidden="true"
        className={cn(
          "glow relative h-36 overflow-hidden rounded-[18px]",
          variant === "secondary" && "glow-secondary",
        )}
      >
        <div className="absolute inset-0 z-10 grid grid-cols-6 place-items-center gap-y-1 px-6 py-5 text-fg/75">
          {course.modules.slice(0, 12).map((mod) => (
            <ModuleIcon key={mod.slug} slug={mod.slug} className="size-5" />
          ))}
        </div>
      </div>

      <div className="flex flex-1 flex-col px-4 pb-4 pt-5">
        <h3 className="text-lg font-semibold tracking-tight text-balance text-fg">
          <Link
            href={course.href}
            className="after:absolute after:inset-0 after:rounded-3xl"
          >
            {course.title}
          </Link>
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-pretty text-muted">
          {course.tagline ?? course.subtitle}
        </p>
        <p className="mt-3 text-[13px] text-muted">
          {course.modules.length} modules, {lessonIds.length} lessons, about{" "}
          {hours} hours
        </p>
        <div className="mt-auto flex items-center gap-3 pt-6 text-[13px] tabular-nums text-muted">
          <ProgressBar value={pct} className="flex-1" />
          <span className="font-mono">
            {done}/{lessonIds.length}
          </span>
        </div>
      </div>
    </article>
  );
}
