import { ContinueCard } from "@/components/course/continue-card";
import { CourseCard } from "@/components/course/course-card";
import { HeroGlow } from "@/components/layout/hero-glow";
import { getNavCourses } from "@/lib/curriculum";
import { pageMetadata, SITE_DESCRIPTION, SITE_NAME } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: SITE_NAME,
  context: "System Design and Data-Intensive Applications",
  description: SITE_DESCRIPTION,
  path: "/",
});

const LEARNING_PATH = [
  {
    title: "System design foundations and architecture",
    description:
      "Work through the system design course to build vocabulary, back-of-the-envelope math, database and caching internals, and 19 worked case studies.",
  },
  {
    title: "Data-intensive application internals",
    description:
      "Move to the data-intensive applications course to go under the hood: storage engines, replication, sharding, isolation levels, consensus, batch and stream processing.",
  },
  {
    title: "Cross-reference both courses",
    description:
      "Lessons link to each other across courses, so you can revisit the system design overview of a topic and then study its deep internals.",
  },
];

export default function HomePage() {
  const courses = getNavCourses();
  const lessons = courses.flatMap((course) =>
    course.modules.flatMap((mod) =>
      mod.lessons.map((lesson) => ({
        id: `${course.slug}/${mod.slug}/${lesson.slug}`,
        href: lesson.href,
        title: lesson.title,
        moduleTitle: mod.title,
        readingTime: lesson.readingTime,
      })),
    ),
  );
  const totalHours = courses.reduce(
    (sum, course) =>
      sum + course.modules.reduce((s, mod) => s + mod.estimatedHours, 0),
    0,
  );

  return (
    <>
      <HeroGlow />
      <div className="mx-auto max-w-4xl px-5 pb-20 pt-14 sm:px-8 sm:pt-24">
        <header className="enter">
          <h1 className="font-display text-4xl leading-[1.05] text-balance text-fg sm:text-5xl">
            Engineering Courses
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-pretty text-soft">
            Linked, first-principles courses that build on each other: start
            with system design fundamentals, then go deeper into the internals
            of data-intensive applications. Every lesson is written as a
            self-contained guide with worked examples, architecture diagrams,
            and practice questions.
          </p>
          <p className="mt-4 text-sm text-soft">
            {courses.length} linked courses, {lessons.length} lessons, about{" "}
            {Math.round(totalHours * 10) / 10} hours
          </p>
        </header>

        <div className="enter enter-delay-1 mt-10">
          <ContinueCard
            lessons={lessons}
            resetMessage="Reset your saved progress for all courses?"
          />
        </div>

        <section aria-labelledby="courses-heading" className="enter enter-delay-2 mt-16">
          <h2
            id="courses-heading"
            className="text-xl font-semibold tracking-tight text-fg"
          >
            Choose your course
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {courses.map((course, idx) => (
              <CourseCard
                key={course.slug}
                course={course}
                variant={idx % 2 === 0 ? "primary" : "secondary"}
              />
            ))}
          </div>
        </section>

        <section aria-labelledby="path-heading" className="mt-16">
          <h2
            id="path-heading"
            className="text-xl font-semibold tracking-tight text-fg"
          >
            Recommended learning path
          </h2>
          <ol className="mt-5 border-t border-line text-sm leading-relaxed">
            {LEARNING_PATH.map((step, idx) => (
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
      </div>
    </>
  );
}
