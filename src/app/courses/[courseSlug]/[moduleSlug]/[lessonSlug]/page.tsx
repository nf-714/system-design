import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ChevronRight, Clock, Tag } from "lucide-react";
import {
  getAllCourses,
  getAllLessons,
  getLessonBySlug,
  getLessonMap,
} from "@/lib/curriculum";
import { renderMdxContent } from "@/lib/mdx";
import { ReadingProgress } from "@/components/layout/reading-progress";
import { TableOfContents } from "@/components/layout/table-of-contents";
import { LessonActions } from "@/components/course/lesson-actions";
import { capitalize } from "@/lib/utils";

export function generateStaticParams() {
  return getAllCourses().flatMap((course) =>
    getAllLessons(course.slug).map((lesson) => ({
      courseSlug: course.slug,
      moduleSlug: lesson.moduleSlug,
      lessonSlug: lesson.slug,
    })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{
    courseSlug: string;
    moduleSlug: string;
    lessonSlug: string;
  }>;
}) {
  const { courseSlug, moduleSlug, lessonSlug } = await params;
  const record = getLessonBySlug(courseSlug, moduleSlug, lessonSlug);
  if (!record) return {};
  return {
    title: record.meta.title,
    description: record.meta.description,
  };
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{
    courseSlug: string;
    moduleSlug: string;
    lessonSlug: string;
  }>;
}) {
  const { courseSlug, moduleSlug, lessonSlug } = await params;
  const course = getAllCourses().find((c) => c.slug === courseSlug);
  if (!course) notFound();

  const record = getLessonBySlug(courseSlug, moduleSlug, lessonSlug);
  if (!record) notFound();

  const { meta, content, prevLesson, nextLesson } = record;
  const lessonMap = getLessonMap(courseSlug);
  const lessonId = `${courseSlug}/${meta.moduleSlug}/${meta.slug}`;

  const resolvedPrerequisites = meta.prerequisites
    .map((prereq) => ({
      key: prereq,
      lesson: lessonMap.get(prereq) ?? null,
    }))
    .filter((item) => item.key.trim().length > 0);

  const renderedMdx = await renderMdxContent(content);

  return (
    <>
      <ReadingProgress />
      <div className="mx-auto flex max-w-[1140px] gap-10 px-4 py-8 sm:px-8 sm:py-10">
        <article className="min-w-0 max-w-[760px] flex-1">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400"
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
            <Link
              href={`/courses/${courseSlug}/${meta.moduleSlug}`}
              className="hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:text-zinc-100"
            >
              Module {String(meta.moduleOrder).padStart(2, "0")}:{" "}
              {meta.moduleTitle}
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-zinc-900 dark:text-zinc-100">
              {meta.title}
            </span>
          </nav>

          <header className="space-y-4 border-b border-zinc-200 pb-7 dark:border-zinc-800">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                  M{String(meta.moduleOrder).padStart(2, "0")} · L
                  {String(meta.order).padStart(2, "0")}
                </span>
                <span className="rounded-md border border-zinc-200 px-2 py-0.5 font-medium text-zinc-700 dark:border-zinc-800 dark:text-zinc-300">
                  {capitalize(meta.difficulty)}
                </span>
                <span className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                  <Clock className="h-3.5 w-3.5" />
                  {meta.readingTime} min read
                </span>
                {meta.origin ? (
                  <span className="rounded-md border border-zinc-200/80 bg-zinc-50 px-2 py-0.5 text-[11px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                    {meta.origin}
                  </span>
                ) : null}
              </div>

              <LessonActions lessonId={lessonId} compact />
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
              {meta.title}
            </h1>

            <p className="text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
              {meta.description}
            </p>

            {resolvedPrerequisites.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <span className="font-medium text-zinc-500 dark:text-zinc-400">
                  Prerequisites:
                </span>
                {resolvedPrerequisites.map(({ key, lesson }) =>
                  lesson ? (
                    <Link
                      key={key}
                      href={lesson.href}
                      className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-zinc-700 transition hover:border-blue-400 hover:text-blue-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-blue-500 dark:hover:text-blue-400"
                    >
                      {lesson.title}
                    </Link>
                  ) : (
                    <span
                      key={key}
                      className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
                    >
                      {key}
                    </span>
                  ),
                )}
              </div>
            ) : null}

            {meta.tags.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <Tag className="h-3 w-3 text-zinc-400" />
                {meta.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </header>

          <div className="lesson-prose mt-7">{renderedMdx}</div>

          <footer className="mt-12 space-y-6 border-t border-zinc-200 pt-7 dark:border-zinc-800">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
              <div>
                <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  Finished studying this lesson?
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Track your progress locally across modules and courses.
                </p>
              </div>
              <LessonActions lessonId={lessonId} />
            </div>

            <nav
              aria-label="Lesson navigation"
              className="grid gap-3 sm:grid-cols-2"
            >
              {prevLesson ? (
                <Link
                  href={prevLesson.href}
                  className="group flex flex-col justify-between rounded-xl border border-zinc-200 p-4 transition hover:border-zinc-300 hover:bg-zinc-50/60 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-zinc-800 dark:hover:border-zinc-700 dark:hover:bg-zinc-900/40"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none" />
                    Previous
                  </span>
                  <span className="mt-1 text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                    {prevLesson.title}
                  </span>
                </Link>
              ) : (
                <div />
              )}

              {nextLesson ? (
                <Link
                  href={nextLesson.href}
                  className="group flex flex-col items-end justify-between rounded-xl border border-zinc-200 p-4 text-right transition hover:border-zinc-300 hover:bg-zinc-50/60 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-zinc-800 dark:hover:border-zinc-700 dark:hover:bg-zinc-900/40"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Next
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                  </span>
                  <span className="mt-1 text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                    {nextLesson.title}
                  </span>
                </Link>
              ) : (
                <div />
              )}
            </nav>
          </footer>
        </article>

        <aside className="hidden w-56 shrink-0 xl:block">
          <div className="sticky top-22 max-h-[calc(100vh-6.5rem)] overflow-y-auto">
            <TableOfContents headings={meta.headings} />
          </div>
        </aside>
      </div>
    </>
  );
}
