import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Compass, Layers, Target } from "lucide-react";
import {
  getAllLessons,
  getCurriculumManifest,
  getNavModules,
} from "@/lib/curriculum";
import { HomeProgressSummary } from "@/components/course/home-progress-summary";

export default function HomePage() {
  const manifest = getCurriculumManifest();
  const modules = getNavModules();
  const allLessons = getAllLessons();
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

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="space-y-5 border-b border-zinc-200 pb-9 dark:border-zinc-800">
        <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
          <BookOpen className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          <span>Self-Hosted Engineering Curriculum</span>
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
            in-depth lessons &amp; case studies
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
          modules={modules}
          firstLesson={firstLesson}
          allLessons={navLessons}
        />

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
              <li>
                Reason from first principles about latency, throughput,
                bottlenecks, and back-of-the-envelope capacity math.
              </li>
              <li>
                Select appropriate networking protocols, storage engines,
                sharding keys, and caching topologies with explicit trade-offs.
              </li>
              <li>
                Design fault-tolerant distributed workflows using consensus,
                idempotency, backpressure, sagas, and event-driven patterns.
              </li>
              <li>
                Synthesize end-to-end architectures in 19 progressive real-world
                case studies and execute structured 45-minute interviews.
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              <Compass className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <h2>Recommended Learning Path</h2>
            </div>
            <ol className="space-y-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              <li>
                <strong className="font-medium text-zinc-900 dark:text-zinc-200">
                  1. Core Building Blocks (Modules 1–4):
                </strong>{" "}
                Establish capacity math, network transport, database internals,
                and caching layers.
              </li>
              <li>
                <strong className="font-medium text-zinc-900 dark:text-zinc-200">
                  2. Distributed Reliability (Modules 5–7):
                </strong>{" "}
                Master consistency guarantees, event-driven queues, security,
                observability, and incident operations.
              </li>
              <li>
                <strong className="font-medium text-zinc-900 dark:text-zinc-200">
                  3. Service Craft (Module 8):
                </strong>{" "}
                Connect high-level architecture to clean object-oriented low-level
                service design.
              </li>
              <li>
                <strong className="font-medium text-zinc-900 dark:text-zinc-200">
                  4. Synthesis &amp; Execution (Modules 9–10):
                </strong>{" "}
                Walk through 19 production-grade case studies and timed interview
                drills.
              </li>
            </ol>
          </div>
        </section>
      </div>
    </div>
  );
}
