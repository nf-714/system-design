import { Fragment } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import {
  getAllCourses,
  getAllLessons,
  getCourseManifest,
  getNavModules,
} from "@/lib/curriculum";
import {
  breadcrumbJsonLd,
  courseJsonLd,
  pageMetadata,
  SITE_NAME,
} from "@/lib/metadata";
import { ContinueCard } from "@/components/course/continue-card";
import { ModuleList } from "@/components/course/module-list";
import { JsonLd } from "@/components/json-ld";
import { HeroGlow } from "@/components/layout/hero-glow";

export function generateStaticParams() {
  return getAllCourses().map((course) => ({ courseSlug: course.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  const course = getAllCourses().find((c) => c.slug === courseSlug);
  if (!course) return {};
  return pageMetadata({
    title: course.title,
    context: SITE_NAME,
    description: course.subtitle,
    path: `/courses/${course.slug}`,
  });
}

export default async function CoursePage({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  const courses = getAllCourses();
  const course = courses.find((c) => c.slug === courseSlug);
  if (!course) notFound();

  const manifest = getCourseManifest(courseSlug);
  const modules = getNavModules(courseSlug);
  const allLessons = getAllLessons(courseSlug);

  const totalHours = modules.reduce((acc, mod) => acc + mod.estimatedHours, 0);

  const otherCourses = courses.filter((c) => c.slug !== courseSlug);

  return (
    <>
      <HeroGlow />
      <div className="mx-auto max-w-4xl px-5 pb-20 pt-14 sm:px-8 sm:pt-20">
        <JsonLd
          nodes={[
            courseJsonLd({
              title: course.title,
              description: course.subtitle,
              path: `/courses/${courseSlug}`,
              hours: totalHours,
              objectives: manifest.objectives,
              modules: modules.map((mod) => ({
                title: mod.title,
                description: mod.description,
                hours: mod.estimatedHours,
              })),
            }),
            breadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: course.title, path: `/courses/${courseSlug}` },
            ]),
          ]}
        />
        <header className="enter">
          <h1 className="font-display text-4xl leading-[1.05] text-balance text-fg sm:text-5xl">
            {/* Keep hyphenated words such as "Data-Intensive" on one line. */}
            {manifest.courseTitle.split(" ").map((word, idx) => (
              <Fragment key={idx}>
                {idx > 0 ? " " : null}
                <span className="whitespace-nowrap">{word}</span>
              </Fragment>
            ))}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-pretty text-soft">
            {manifest.courseSubtitle}
          </p>
          <p className="mt-4 text-sm text-soft">
            {modules.length} modules, {allLessons.length} lessons, about{" "}
            {totalHours} hours
          </p>
        </header>

        <div className="enter enter-delay-1 mt-10">
          <ContinueCard
            lessons={allLessons.map((lesson) => ({
              id: `${courseSlug}/${lesson.moduleSlug}/${lesson.slug}`,
              href: lesson.href,
              title: lesson.title,
              moduleTitle: lesson.moduleTitle,
              readingTime: lesson.readingTime,
            }))}
            resetMessage="Reset your saved progress? This clears every course, not just this one."
          />
        </div>

        <div className="enter enter-delay-2 mt-16">
          <ModuleList
            modules={modules}
            basePath={`/courses/${courseSlug}`}
            idPrefix={`${courseSlug}/`}
          />
        </div>

        {manifest.objectives && manifest.objectives.length > 0 ? (
          <section aria-labelledby="objectives-heading" className="mt-16">
            <h2
              id="objectives-heading"
              className="text-xl font-semibold tracking-tight text-fg"
            >
              Learning objectives
            </h2>
            <ul className="mt-5 grid gap-x-10 gap-y-4 text-sm leading-relaxed text-soft sm:grid-cols-2">
              {manifest.objectives.map((objective) => (
                <li key={objective}>{objective}</li>
              ))}
            </ul>
          </section>
        ) : null}

        {manifest.learningPath && manifest.learningPath.length > 0 ? (
          <section aria-labelledby="path-heading" className="mt-16">
            <h2
              id="path-heading"
              className="text-xl font-semibold tracking-tight text-fg"
            >
              Recommended learning path
            </h2>
            <ol className="mt-5 border-t border-line text-sm leading-relaxed">
              {manifest.learningPath.map((step, idx) => (
                <li
                  key={step.title}
                  className="grid gap-x-8 gap-y-1 border-b border-line py-4 sm:grid-cols-[15rem_1fr]"
                >
                  <span className="font-medium text-fg">
                    {idx + 1}. {step.title}
                  </span>
                  <span className="text-muted">{step.description}</span>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {otherCourses.length > 0 ? (
          <section aria-labelledby="linked-courses-heading" className="mt-16">
            <h2
              id="linked-courses-heading"
              className="text-xl font-semibold tracking-tight text-fg"
            >
              Linked courses
            </h2>
            <ul className="mt-5 flex flex-wrap gap-2">
              {otherCourses.map((other) => (
                <li key={other.slug}>
                  <Link
                    href={`/courses/${other.slug}`}
                    className="btn-quiet px-4 py-2 text-sm"
                  >
                    {other.title}
                    <ArrowRight className="size-4" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </>
  );
}
