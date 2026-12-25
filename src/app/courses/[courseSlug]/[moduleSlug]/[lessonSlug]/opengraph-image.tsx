import { notFound } from "next/navigation";
import {
  getAllCourses,
  getAllLessons,
  getLessonBySlug,
} from "@/lib/curriculum";
import { ogSize, renderOgImage } from "@/lib/og-image";
import { capitalize } from "@/lib/utils";

export const alt = "Lesson overview";
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return getAllCourses().flatMap((course) =>
    getAllLessons(course.slug).map((lesson) => ({
      courseSlug: course.slug,
      moduleSlug: lesson.moduleSlug,
      lessonSlug: lesson.slug,
    })),
  );
}

export default async function Image({
  params,
}: {
  params: Promise<{
    courseSlug: string;
    moduleSlug: string;
    lessonSlug: string;
  }>;
}) {
  const { courseSlug, moduleSlug, lessonSlug } = await params;
  if (!getAllCourses().some((c) => c.slug === courseSlug)) notFound();
  const record = getLessonBySlug(courseSlug, moduleSlug, lessonSlug);
  if (!record) notFound();

  const { meta } = record;
  return renderOgImage({
    eyebrow: `${meta.courseTitle}, module ${meta.moduleOrder}`,
    title: meta.title,
    details: [
      meta.moduleTitle,
      capitalize(meta.difficulty),
      `${meta.readingTime} min read`,
    ],
  });
}
