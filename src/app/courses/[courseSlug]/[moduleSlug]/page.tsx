import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronRight, Clock } from "lucide-react";
import {
  getAllCourses,
  getModuleBySlug,
  getModuleOverview,
  getNavModules,
} from "@/lib/curriculum";
import { renderMdxContent } from "@/lib/mdx";
import { LessonCompletionIndicator } from "@/components/course/module-progress-badge";
import { capitalize } from "@/lib/utils";

export function generateStaticParams() {
  return getAllCourses().flatMap((course) =>
    getNavModules(course.slug).map((mod) => ({
      courseSlug: course.slug,
      moduleSlug: mod.slug,
    })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ courseSlug: string; moduleSlug: string }>;
}) {
  const { courseSlug, moduleSlug } = await params;
  const mod = getModuleBySlug(courseSlug, moduleSlug);
  if (!mod) return {};
  return {
    title: `Module ${mod.order}: ${mod.title}`,
    description: mod.description,
  };
}

export default async function ModulePage({
  params,
}: {
  params: Promise<{ courseSlug: string; moduleSlug: string }>;
}) {
  const { courseSlug, moduleSlug } = await params;
  const course = getAllCourses().find((c) => c.slug === courseSlug);
  if (!course) notFound();

  const mod = getModuleBySlug(courseSlug, moduleSlug);
  if (!mod) notFound();

  const overview = getModuleOverview(courseSlug, moduleSlug);
  const renderedOverview = overview
    ? await renderMdxContent(overview.content)
    : null;
  const firstLesson = mod.lessonsMeta[0] ?? null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-10">
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400"
      >
        <Link
          href="/"
          className="hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:text-zinc-100"
        >
          Curriculum
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          href={`/courses/${courseSlug}`}
          className="hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:text-zinc-100"
        >
          {course.title}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-zinc-900 dark:text-zinc-100">
          Module {String(mod.order).padStart(2, "0")}: {mod.title}
        </span>
      </nav>

      <header className="space-y-4 border-b border-zinc-200 pb-8 dark:border-zinc-800">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-blue-600 dark:text-blue-400">
          <span>MODULE {String(mod.order).padStart(2, "0")}</span>
          <span className="text-zinc-300 dark:text-zinc-700">·</span>
          <span className="text-zinc-500 dark:text-zinc-400">
            {mod.lessonsMeta.length} lessons · ~{mod.estimatedHours}h
          </span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          {mod.title}
        </h1>
        <p className="text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
          {mod.description}
        </p>
        {firstLesson ? (
          <div className="pt-1">
            <Link
              href={firstLesson.href}
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-blue-600 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              <span>Start Module: {firstLesson.title}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : null}
      </header>

      {renderedOverview ? (
        <div className="lesson-prose mt-8 border-b border-zinc-200 pb-8 dark:border-zinc-800">
          {renderedOverview}
        </div>
      ) : null}

      <section aria-labelledby="module-lessons-heading" className="mt-8">
        <h2
          id="module-lessons-heading"
          className="mb-4 text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
        >
          Lessons in this module
        </h2>

        <div className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950">
          {mod.lessonsMeta.map((lesson, idx) => (
            <Link
              key={lesson.slug}
              href={lesson.href}
              className="flex items-start justify-between gap-4 p-4 transition hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-600 dark:hover:bg-zinc-900/50"
            >
              <div className="flex min-w-0 items-start gap-3">
                <div className="mt-1">
                  <LessonCompletionIndicator
                    lessonId={`${courseSlug}/${mod.slug}/${lesson.slug}`}
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-zinc-400">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                      {lesson.title}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {lesson.description}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="hidden rounded border border-zinc-200 px-2 py-0.5 sm:inline dark:border-zinc-800">
                  {capitalize(lesson.difficulty)}
                </span>
                <span className="inline-flex items-center gap-1 font-mono">
                  <Clock className="h-3 w-3" />
                  {lesson.readingTime}m
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
