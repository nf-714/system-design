import type { Metadata } from "next";
import type { LessonMeta } from "./types";

export const SITE_NAME = "Engineering Curriculum";

export const SITE_DESCRIPTION =
  "Self-hosted, first-principles engineering courses: system design, distributed systems, and data-intensive application architecture with worked examples, diagrams, and practice questions.";

/** Public origin. Set NEXT_PUBLIC_SITE_URL when the site gets a domain. */
export const SITE_URL = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"),
);

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

/** Title, description, canonical URL and share-card tags for one page. */
export function pageMetadata({
  title,
  context,
  description,
  path,
  article,
}: {
  title: string;
  /** What the page belongs to, shown after the title in the browser tab. */
  context: string;
  description: string;
  path: string;
  article?: { section: string; tags: string[] };
}): Metadata {
  return {
    title: { absolute: `${title} | ${context}` },
    description,
    keywords: article?.tags,
    alternates: { canonical: path },
    openGraph: {
      siteName: SITE_NAME,
      locale: "en_US",
      title,
      description,
      url: path,
      ...(article ? { type: "article", ...article } : { type: "website" }),
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

type JsonLdNode = Record<string, unknown>;

const provider = {
  "@type": "Organization",
  name: SITE_NAME,
  url: absoluteUrl("/"),
};

export function breadcrumbJsonLd(
  crumbs: Array<{ name: string; path: string }>,
): JsonLdNode {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

export function courseJsonLd(course: {
  title: string;
  description: string;
  path: string;
  hours: number;
  objectives?: string[];
  modules: Array<{ title: string; description: string; hours: number }>;
}): JsonLdNode {
  const workload = isoDuration(course.hours * 60);
  return {
    "@type": "Course",
    name: course.title,
    description: course.description,
    url: absoluteUrl(course.path),
    inLanguage: "en",
    provider,
    teaches: course.objectives,
    timeRequired: workload,
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "Online",
      courseWorkload: workload,
    },
    syllabusSections: course.modules.map((mod) => ({
      "@type": "Syllabus",
      name: mod.title,
      description: mod.description,
      timeRequired: isoDuration(mod.hours * 60),
    })),
  };
}

export function lessonJsonLd(lesson: LessonMeta): JsonLdNode {
  return {
    "@type": "LearningResource",
    name: lesson.title,
    description: lesson.description,
    url: absoluteUrl(lesson.href),
    inLanguage: "en",
    learningResourceType: "Lesson",
    educationalLevel: lesson.difficulty,
    timeRequired: isoDuration(lesson.readingTime),
    keywords: lesson.tags,
    provider,
    isPartOf: {
      "@type": "Course",
      name: lesson.courseTitle,
      url: absoluteUrl(`/courses/${lesson.courseSlug}`),
    },
  };
}

function isoDuration(totalMinutes: number): string {
  const minutes = Math.round(totalMinutes);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `PT${hours ? `${hours}H` : ""}${rest || !hours ? `${rest}M` : ""}`;
}
