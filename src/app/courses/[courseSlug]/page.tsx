import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, Clock, Compass, Layers, Target } from "lucide-react";
import {
  getAllCourses,
  getAllLessons,
  getCourseManifest,
  getNavModules,
} from "@/lib/curriculum";
import { HomeProgressSummary } from "@/components/course/home-progress-summary";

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
  return { title: course.title, description: course.subtitle };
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
  const navLessons = allLessons.map((lesson) => ({
    slug: lesson.slug,
    title: lesson.title,
    href: lesson.href,
    difficulty: lesson.difficulty,
    readingTime: lesson.readingTime,
    moduleSlug: lesson.moduleSlug,
  }));
  const firstLesson = navLessons[0] ?? null;

  const totalHours = modules.reduce((acc, mod) => acc + mod.estimatedHours, 0);
  const totalMinutes = allLessons.reduce(
    (acc, lesson) => acc + lesson.readingTime,
    0,
  );
  const formattedReadingHours =
    totalMinutes > 0 ? Math.round((totalMinutes / 60) * 10) / 10 : totalHours;

  const otherCourses = courses.filter((c) => c.slug !== courseSlug);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="space-y-5 border-b border-zinc-200 pb-9 dark:border-zinc-800">
        <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
          <BookOpen className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          <span>Course</span>
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
          {manifest.courseTitle}
        </h1>

        <p className="max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
          {manifest.courseSubtitle}
        </p>

        <div className="flex flex-wrap items-center gap-6 pt-1 text-sm text-zinc-600 dark:text-zinc-400">
          <span className="inline-flex items-center gap-2">
            <Layers className="h-4 w-4 text-zinc-400" />
            <strong className="font-semibold text-zinc-950 dark:text-zinc-100">
              {modules.length}
            </strong>{" "}
            progressive modules
          </span>
          <span className="inline-flex items-center gap-2">
            <Compass className="h-4 w-4 text-zinc-400" />
            <strong className="font-semibold text-zinc-950 dark:text-zinc-100">
              {allLessons.length}
            </strong>{" "}
            in-depth lessons
          </span>
          <span className="inline-flex items-center gap-2">
            <Clock className="h-4 w-4 text-zinc-400" />
            <strong className="font-semibold text-zinc-950 dark:text-zinc-100">
              ~{formattedReadingHours}h
            </strong>{" "}
            reading &amp; practice
          </span>
        </div>

        {firstLesson ? (
          <div className="pt-2">
            <Link
              href={firstLesson.href}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-500 dark:hover:bg-blue-400 dark:text-zinc-950"
            >
              <span>Begin Lesson 1: {firstLesson.title}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : null}
      </header>

      <div className="mt-9 space-y-10">
        <HomeProgressSummary
          courseSlug={courseSlug}
          modules={modules}
          firstLesson={firstLesson}
          allLessons={navLessons}
        />

        {otherCourses.length > 0 ? (
          <section
            aria-labelledby="linked-courses-heading"
            className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-5 dark:border-zinc-800 dark:bg-zinc-900/40"
          >
            <h2
              id="linked-courses-heading"
              className="flex items-center gap-2 text-sm font-semibold text-zinc-950 dark:text-zinc-50"
            >
              <Target className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Linked courses
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
              Continue with the next course in the curriculum.
            </p>
            <ul className="mt-3 space-y-2">
              {otherCourses.map((other) => (
                <li key={other.slug}>
                  <Link
                    href={`/courses/${other.slug}`}
                    className="group inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-medium text-zinc-800 transition hover:border-blue-400 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-blue-500 dark:hover:text-blue-400"
                  >
                    <span>{other.title}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {manifest.objectives && manifest.objectives.length > 0 &&
        manifest.learningPath &&
        manifest.learningPath.length > 0 ? (
          <section
            aria-labelledby="objectives-heading"
            className="grid gap-8 border-t border-zinc-200 pt-9 sm:grid-cols-2 dark:border-zinc-800"
          >
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                <Target className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <h2 id="objectives-heading">Learning Objectives</h2>
              </div>
              <ul className="space-y-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {manifest.objectives.map((objective) => (
                  <li key={objective}>{objective}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                <Compass className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <h2>Recommended Learning Path</h2>
              </div>
              <ol className="space-y-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {manifest.learningPath.map((step, idx) => (
                  <li key={step.title}>
                    <strong className="font-medium text-zinc-900 dark:text-zinc-200">
                      {idx + 1}. {step.title}:
                    </strong>{" "}
                    {step.description}
                  </li>
                ))}
              </ol>
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
