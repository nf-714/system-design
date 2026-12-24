"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckCircle2, ChevronDown, ChevronRight, Circle } from "lucide-react";
import type { NavCourse, NavModule } from "@/lib/types";
import { useProgress } from "@/components/providers/progress-provider";
import { cn } from "@/lib/utils";

interface SidebarNavProps {
  courses: NavCourse[];
  onNavigate?: () => void;
}

export function SidebarNav({ courses, onNavigate }: SidebarNavProps) {
  const pathname = usePathname();
  const { isCompleted, hydrated } = useProgress();

  const activeCourseSlug = courses.find((course) =>
    pathname.startsWith(`/courses/${course.slug}`),
  )?.slug;

  const [manualToggle, setManualToggle] = useState<
    Record<string, boolean>
  >({});

  function lessonId(course: NavCourse, lessonSlug: string, moduleSlug: string) {
    return `${course.slug}/${moduleSlug}/${lessonSlug}`;
  }

  function isModuleOpen(
    course: NavCourse,
    mod: NavModule,
  ): boolean {
    const key = `${course.slug}/${mod.slug}`;
    if (typeof manualToggle[key] === "boolean") {
      return manualToggle[key];
    }
    const isActiveModule = pathname.startsWith(
      `/courses/${course.slug}/${mod.slug}`,
    );
    const onCourseHome = pathname === `/courses/${course.slug}`;
    return (
      isActiveModule ||
      (onCourseHome && course.modules[0]?.slug === mod.slug) ||
      (!activeCourseSlug && course.order === 1 && mod.order === 1)
    );
  }

  function toggleModule(course: NavCourse, mod: NavModule) {
    const key = `${course.slug}/${mod.slug}`;
    const currentlyOpen = isModuleOpen(course, mod);
    setManualToggle((prev) => ({
      ...prev,
      [key]: !currentlyOpen,
    }));
  }

  return (
    <nav aria-label="Course curriculum" className="space-y-5 pb-12">
      {courses.map((course) => {
        const isCourseActive = activeCourseSlug === course.slug;
        const courseDone = hydrated
          ? course.modules.reduce(
              (sum, mod) =>
                sum +
                mod.lessons.filter((l) =>
                  isCompleted(lessonId(course, l.slug, mod.slug)),
                ).length,
              0,
            )
          : 0;
        const courseTotal = course.modules.reduce(
          (sum, mod) => sum + mod.lessons.length,
          0,
        );

        return (
          <section
            key={course.slug}
            aria-label={course.title}
            className="space-y-1.5"
          >
            <Link
              href={course.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold uppercase tracking-wide transition focus-visible:outline-2 focus-visible:outline-blue-600",
                isCourseActive
                  ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                  : "text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900",
              )}
            >
              <span className="min-w-0 truncate normal-case">
                {course.title}
              </span>
              <span className="shrink-0 font-mono text-[11px] font-normal text-zinc-500 dark:text-zinc-400">
                {courseDone}/{courseTotal}
              </span>
            </Link>

            {course.modules.map((mod) => {
              const isExpanded = isModuleOpen(course, mod);
              const isModuleOverviewActive =
                pathname === `/courses/${course.slug}/${mod.slug}`;
              const completedCount = hydrated
                ? mod.lessons.filter((l) =>
                    isCompleted(lessonId(course, l.slug, mod.slug)),
                  ).length
                : 0;
              const totalCount = mod.lessons.length;

              return (
                <div key={`${course.slug}/${mod.slug}`} className="rounded-lg">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={`module-panel-${course.slug}-${mod.slug}`}
                      onClick={() => toggleModule(course, mod)}
                      className="flex flex-1 items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-zinc-800 transition hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-zinc-200 dark:hover:bg-zinc-900"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {isExpanded ? (
                          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                        )}
                        <span className="font-mono text-[11px] text-zinc-400">
                          {String(mod.order).padStart(2, "0")}
                        </span>
                        <span className="truncate">{mod.shortTitle}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[11px] font-normal text-zinc-500 dark:text-zinc-400">
                        {completedCount}/{totalCount}
                      </span>
                    </button>
                  </div>

                  {isExpanded ? (
                    <div
                      id={`module-panel-${course.slug}-${mod.slug}`}
                      className="mt-0.5 ml-3.5 space-y-0.5 border-l border-zinc-200 pl-2.5 dark:border-zinc-800"
                    >
                      <Link
                        href={`/courses/${course.slug}/${mod.slug}`}
                        onClick={onNavigate}
                        className={cn(
                          "block rounded-md px-2.5 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-blue-600",
                          isModuleOverviewActive
                            ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                            : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100",
                        )}
                      >
                        Module Overview
                      </Link>

                      {mod.lessons.map((lesson) => {
                        const isActive = pathname === lesson.href;
                        const done =
                          hydrated &&
                          isCompleted(lessonId(course, lesson.slug, mod.slug));

                        return (
                          <Link
                            key={lesson.slug}
                            href={lesson.href}
                            onClick={onNavigate}
                            aria-current={isActive ? "page" : undefined}
                            className={cn(
                              "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] leading-snug transition focus-visible:outline-2 focus-visible:outline-blue-600",
                              isActive
                                ? "bg-blue-50 font-medium text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                                : "text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100",
                            )}
                          >
                            {done ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Circle className="h-3 w-3 shrink-0 text-zinc-300 dark:text-zinc-700" />
                            )}
                            <span className="line-clamp-2">{lesson.title}</span>
                          </Link>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </section>
        );
      })}
    </nav>
  );
}
