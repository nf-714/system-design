import { notFound } from "next/navigation";
import {
  getAllCourses,
  getModuleBySlug,
  getNavModules,
} from "@/lib/curriculum";
import { ogSize, renderOgImage } from "@/lib/og-image";

export const alt = "Module overview";
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return getAllCourses().flatMap((course) =>
    getNavModules(course.slug).map((mod) => ({
      courseSlug: course.slug,
      moduleSlug: mod.slug,
    })),
  );
}

export default async function Image({
  params,
}: {
  params: Promise<{ courseSlug: string; moduleSlug: string }>;
}) {
  const { courseSlug, moduleSlug } = await params;
  const course = getAllCourses().find((c) => c.slug === courseSlug);
  const mod = course ? getModuleBySlug(courseSlug, moduleSlug) : null;
  if (!course || !mod) notFound();

  return renderOgImage({
    eyebrow: `${course.title}, module ${mod.order}`,
    title: mod.title,
    details: [
      `${mod.lessons.length} lessons`,
      `About ${mod.estimatedHours} hours`,
    ],
  });
}
