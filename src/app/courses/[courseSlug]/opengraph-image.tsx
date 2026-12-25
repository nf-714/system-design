import { notFound } from "next/navigation";
import { getAllCourses, getNavCourses } from "@/lib/curriculum";
import { ogSize, renderOgImage } from "@/lib/og-image";

export const alt = "Course overview";
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return getAllCourses().map((course) => ({ courseSlug: course.slug }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  const course = getNavCourses().find((c) => c.slug === courseSlug);
  if (!course) notFound();

  const lessons = course.modules.flatMap((mod) => mod.lessons);
  const hours = course.modules.reduce((sum, m) => sum + m.estimatedHours, 0);

  return renderOgImage({
    eyebrow: "Course",
    title: course.title,
    details: [
      `${course.modules.length} modules`,
      `${lessons.length} lessons`,
      `About ${hours} hours`,
    ],
  });
}
