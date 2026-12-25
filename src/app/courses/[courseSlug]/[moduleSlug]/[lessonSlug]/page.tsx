import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock } from "lucide-react";
import {
  getAllCourses,
  getAllLessons,
  getLessonBySlug,
  getLessonMap,
} from "@/lib/curriculum";
import { renderMdxContent } from "@/lib/mdx";
import { breadcrumbJsonLd, lessonJsonLd, pageMetadata } from "@/lib/metadata";
import { JsonLd } from "@/components/json-ld";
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
  const { meta } = record;
  return pageMetadata({
    title: meta.title,
    context: meta.courseTitle,
    description: meta.description,
    path: meta.href,
    article: { section: meta.moduleTitle, tags: meta.tags },
  });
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
        <article className="enter-fade min-w-0 max-w-[760px] flex-1">
          <JsonLd
            nodes={[
              lessonJsonLd(meta),
              breadcrumbJsonLd([
                { name: "Home", path: "/" },
                { name: course.title, path: `/courses/${courseSlug}` },
                {
                  name: meta.moduleTitle,
                  path: `/courses/${courseSlug}/${meta.moduleSlug}`,
                },
                { name: meta.title, path: meta.href },
              ]),
            ]}
          />
          <header className="space-y-4 border-b border-line pb-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
                <span className="mr-1 text-fg">
                  Module {meta.moduleOrder}, lesson {meta.order}
                </span>
                <span className="rounded-full bg-hover px-2.5 py-1">
                  {capitalize(meta.difficulty)}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-hover px-2.5 py-1">
                  <Clock className="size-3.5" />
                  {meta.readingTime} min read
                </span>
                {meta.origin ? (
                  <span className="rounded-full bg-hover px-2.5 py-1">
                    {meta.origin}
                  </span>
                ) : null}
              </div>

              <LessonActions lessonId={lessonId} compact />
            </div>

            <h1 className="font-display text-3xl text-balance text-fg sm:text-[40px] sm:leading-[1.1]">
              {meta.title}
            </h1>

            <p className="text-base leading-relaxed text-muted">
              {meta.description}
            </p>

            {resolvedPrerequisites.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <span className="font-medium text-muted">
                  Prerequisites:
                </span>
                {resolvedPrerequisites.map(({ key, lesson }) =>
                  lesson ? (
                    <Link
                      key={key}
                      href={lesson.href}
                      className="rounded-full border border-line px-2.5 py-1 text-soft transition hover:border-accent hover:text-accent"
                    >
                      {lesson.title}
                    </Link>
                  ) : (
                    <span
                      key={key}
                      className="rounded-full border border-line px-2.5 py-1 text-muted"
                    >
                      {key}
                    </span>
                  ),
                )}
              </div>
            ) : null}

            {meta.tags.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {meta.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-hover px-2.5 py-1 text-xs text-muted"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </header>

          <div className="lesson-prose mt-7">{renderedMdx}</div>

          <footer className="mt-12 space-y-6 border-t border-line pt-7">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-raised p-5">
              <div>
                <p className="text-sm font-semibold text-fg">
                  Finished studying this lesson?
                </p>
                <p className="text-xs text-muted">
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
                  className="group flex flex-col justify-between rounded-2xl border border-line p-4 transition hover:border-line-strong hover:bg-hover"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                    <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none" />
                    Previous
                  </span>
                  <span className="mt-1 text-sm font-semibold text-fg">
                    {prevLesson.title}
                  </span>
                </Link>
              ) : (
                <div />
              )}

              {nextLesson ? (
                <Link
                  href={nextLesson.href}
                  className="group flex flex-col items-end justify-between rounded-2xl border border-line p-4 text-right transition hover:border-line-strong hover:bg-hover"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                    Next
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                  </span>
                  <span className="mt-1 text-sm font-semibold text-fg">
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
