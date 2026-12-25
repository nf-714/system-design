import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { JsonLd } from "@/components/json-ld";
import { LessonList } from "@/components/course/lesson-list";
import { ModuleIcon } from "@/components/course/module-meta";
import {
  getAllCourses,
  getModuleBySlug,
  getModuleOverview,
  getNavModules,
} from "@/lib/curriculum";
import { renderMdxContent } from "@/lib/mdx";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/metadata";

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
  const course = getAllCourses().find((c) => c.slug === courseSlug);
  const mod = course ? getModuleBySlug(courseSlug, moduleSlug) : null;
  if (!course || !mod) return {};
  return pageMetadata({
    title: `Module ${mod.order}: ${mod.title}`,
    context: course.title,
    description: mod.description,
    path: `/courses/${courseSlug}/${mod.slug}`,
  });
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
    <div className="mx-auto max-w-4xl px-5 pb-20 pt-10 sm:px-8 sm:pt-14">
      <JsonLd
        nodes={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: course.title, path: `/courses/${courseSlug}` },
            { name: mod.title, path: `/courses/${courseSlug}/${mod.slug}` },
          ]),
        ]}
      />
      <header className="enter">
        <div className="flex items-center gap-5">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-raised text-accent ring-1 ring-line">
            <ModuleIcon slug={mod.slug} className="size-5" />
          </span>
          <span aria-hidden="true" className="h-9 w-px shrink-0 bg-line" />
          <h1 className="font-display text-2xl text-balance text-fg sm:text-[32px] sm:leading-tight">
            {mod.title}
          </h1>
        </div>
        <p className="mt-6 max-w-2xl text-base leading-relaxed text-pretty text-soft">
          {mod.description}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          {firstLesson ? (
            <Link href={firstLesson.href} className="btn-primary">
              Start module
              <ArrowRight className="size-4" />
            </Link>
          ) : null}
          <span className="text-sm text-muted">
            Module {mod.order}, {mod.lessonsMeta.length} lessons, about{" "}
            {mod.estimatedHours} hours
          </span>
        </div>
      </header>

      <section aria-label="Lessons in this module" className="enter enter-delay-1 mt-12">
        <LessonList
          lessons={mod.lessonsMeta.map((lesson) => ({
            id: `${courseSlug}/${mod.slug}/${lesson.slug}`,
            href: lesson.href,
            title: lesson.title,
            description: lesson.description,
            difficulty: lesson.difficulty,
            readingTime: lesson.readingTime,
          }))}
        />
      </section>

      {renderedOverview ? (
        <div className="lesson-prose mt-12 max-w-[760px]">
          {renderedOverview}
        </div>
      ) : null}
    </div>
  );
}
