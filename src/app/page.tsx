import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Compass, Layers } from "lucide-react";
import { getNavCourses } from "@/lib/curriculum";
import { CourseProgressCard } from "@/components/course/course-progress-card";

export default function HomePage() {
  const courses = getNavCourses();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="space-y-5 border-b border-zinc-200 pb-9 dark:border-zinc-800">
        <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
          <BookOpen className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          <span>Self-Hosted Engineering Curriculum</span>
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
          Engineering Courses
        </h1>

        <p className="max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
          Linked, first-principles courses that build on each other: start with
          system design fundamentals, then go deeper into the internals of
          data-intensive applications. Every lesson is written as a
          self-contained guide with worked examples, architecture diagrams, and
          practice questions.
        </p>

        <div className="flex flex-wrap items-center gap-6 pt-1 text-sm text-zinc-600 dark:text-zinc-400">
          <span className="inline-flex items-center gap-2">
            <Layers className="h-4 w-4 text-zinc-400" />
            <strong className="font-semibold text-zinc-950 dark:text-zinc-100">
              {courses.length}
            </strong>{" "}
            linked courses
          </span>
          <span className="inline-flex items-center gap-2">
            <Compass className="h-4 w-4 text-zinc-400" />
            <strong className="font-semibold text-zinc-950 dark:text-zinc-100">
              {courses.reduce(
                (sum, c) => sum + c.modules.reduce((s, m) => s + m.lessons.length, 0),
                0,
              )}
            </strong>{" "}
            in-depth lessons
          </span>
          <span className="inline-flex items-center gap-2">
            <Clock className="h-4 w-4 text-zinc-400" />
            <strong className="font-semibold text-zinc-950 dark:text-zinc-100">
              ~
              {Math.round(
                courses.reduce(
                  (sum, c) =>
                    sum + c.modules.reduce((s, m) => s + m.estimatedHours, 0),
                  0,
                ) * 10,
              ) / 10}
              h
            </strong>{" "}
            reading &amp; practice
          </span>
        </div>
      </header>

      <section
        aria-labelledby="courses-heading"
        className="mt-9 space-y-6"
      >
        <h2
          id="courses-heading"
          className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
        >
          Choose your course
        </h2>

        <div className="space-y-5">
          {courses.map((course, idx) => {
            const lessonCount = course.modules.reduce(
              (sum, m) => sum + m.lessons.length,
              0,
            );
            const hours =
              Math.round(
                course.modules.reduce((s, m) => s + m.estimatedHours, 0) * 10,
              ) / 10;
            const firstLesson =
              course.modules.find((m) => m.lessons.length > 0)?.lessons[0] ??
              null;

            return (
              <article
                key={course.slug}
                className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6 transition hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 space-y-2">
                    <div className="flex items-center gap-2 font-mono text-xs font-medium text-blue-600 dark:text-blue-400">
                      <span>COURSE {String(idx + 1).padStart(2, "0")}</span>
                    </div>
                    <h3 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                      <Link
                        href={course.href}
                        className="hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:text-blue-400"
                      >
                        {course.title}
                      </Link>
                    </h3>
                    <p className="max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {course.tagline ?? course.subtitle}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {course.modules.length} modules · {lessonCount} lessons ·
                      ~{hours}h
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-3">
                    <CourseProgressCard
                      courseSlug={course.slug}
                      lessonKeys={course.modules.flatMap((m) =>
                        m.lessons.map((l) => `${m.slug}/${l.slug}`),
                      )}
                    />
                    <Link
                      href={course.href}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-500 dark:text-zinc-950 dark:hover:bg-blue-400"
                    >
                      <span>Open course</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>

                {firstLesson ? (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Start with{" "}
                    <Link
                      href={firstLesson.href}
                      className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {firstLesson.title}
                    </Link>
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      </section>

      <section
        aria-labelledby="path-heading"
        className="mt-10 border-t border-zinc-200 pt-9 dark:border-zinc-800"
      >
        <h2
          id="path-heading"
          className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
        >
          Recommended learning path
        </h2>
        <ol className="mt-4 space-y-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          <li>
            <strong className="font-medium text-zinc-900 dark:text-zinc-200">
              1. System design foundations and architecture:
            </strong>{" "}
            Work through the system design course to build vocabulary,
            back-of-the-envelope math, database and caching internals, and 19
            worked case studies.
          </li>
          <li>
            <strong className="font-medium text-zinc-900 dark:text-zinc-200">
              2. Data-intensive application internals:
            </strong>{" "}
            Move to the data-intensive applications course to go under the
            hood: storage engines, replication, sharding, isolation levels,
            consensus, batch and stream processing.
          </li>
          <li>
            <strong className="font-medium text-zinc-900 dark:text-zinc-200">
              3. Cross-reference both courses:
            </strong>{" "}
            Lessons link to each other across courses, so you can revisit the
            system design overview of a topic and then study its deep internals.
          </li>
        </ol>
      </section>
    </div>
  );
}
